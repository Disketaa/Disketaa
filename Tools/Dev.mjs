import { spawn, execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, realpathSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const root = realpathSync(resolve(dirname(fileURLToPath(import.meta.url)), '..'));
const config = join(root, 'vite.config.ts');
const lockDirectory = join(root, 'node_modules', '.vite', 'lock');
const vite = join(root, 'node_modules', 'vite', 'bin', 'vite.js');
const args = process.argv.slice(2);

function normalize(path) {
  const full = resolve(path);
  return process.platform === 'win32' ? full.toLowerCase() : full;
}

function readLocks() {
  let filenames;
  try {
    filenames = readdirSync(lockDirectory);
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
  return filenames
    .filter((file) => file.endsWith('.json'))
    .flatMap((file) => {
      try {
        return [JSON.parse(readFileSync(join(lockDirectory, file), 'utf8'))];
      } catch (error) {
        // Vite can republish a lock while we read it.
        if (error.code === 'ENOENT' || error instanceof SyntaxError) return [];
        throw error;
      }
    });
}

function isAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    if (error.code === 'ESRCH') return false;
    throw error;
  }
}

function stopWindows(record) {
  if (!/^win32:\d+$/.test(record.startTime ?? '')) {
    throw new Error('Missing Vite process creation time; stop the previous dev terminal manually.');
  }
  const ticks = record.startTime.slice('win32:'.length);
  // Open the process handle, check its real creation time and executable, and use that
  // same process object for shutdown. Never stop a process solely by the numeric PID.
  const quotedNode = "'" + process.execPath.replaceAll("'", "''") + "'";
  const script =
    "\n$ErrorActionPreference = 'Stop'\n$p = Get-Process -Id __PID__ -ErrorAction SilentlyContinue\nif ($null -eq $p) { 'stale'; exit 0 }\n$null = $p.Handle\nif ($p.StartTime.ToUniversalTime().Ticks -ne [long]'__TICKS__') { 'stale'; exit 0 }\nif ($p.Path -ne __NODE__) { throw 'Vite executable mismatch' }\n$info = Get-CimInstance Win32_Process -Filter 'ProcessId = __PID__'\nif ($null -eq $info -or $info.CommandLine -notmatch '(?i)[\\\\/]vite[\\\\/]bin[\\\\/]vite\\.js(?:[\"\\s]|$)') { throw 'Vite command line mismatch' }\nif ($p.HasExited) { 'stale'; exit 0 }\nif ($p.CloseMainWindow() -and $p.WaitForExit(1500)) { 'stopped'; exit 0 }\n$p.Kill()\nif (-not $p.WaitForExit(3000)) { throw 'Previous Vite process did not exit' }\n'stopped'\n"
      .replaceAll('__PID__', String(record.pid))
      .replace('__TICKS__', ticks)
      .replace('__NODE__', quotedNode);
  const result = execFileSync(
    'powershell.exe',
    ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', script],
    {
      encoding: 'utf8',
      windowsHide: true,
      timeout: 10000,
    },
  ).trim();
  if (result === 'stopped')
    console.log('Stopped previous Disketaa Vite dev server PID ' + record.pid);
  else if (result !== 'stale')
    throw new Error('Cannot verify the previous Vite process; exit it manually.');
  return result === 'stopped';
}

async function stopExisting() {
  const seen = new Set();
  for (const record of readLocks()) {
    if (
      record?.command !== 'dev' ||
      typeof record.root !== 'string' ||
      typeof record.configFile !== 'string' ||
      normalize(record.root) !== normalize(root) ||
      normalize(record.configFile) !== normalize(config) ||
      !Number.isSafeInteger(record.pid) ||
      record.pid <= 0 ||
      record.pid === process.pid ||
      seen.has(record.pid) ||
      !isAlive(record.pid)
    )
      continue;
    seen.add(record.pid);
    if (process.platform !== 'win32') {
      throw new Error('A Disketaa Vite dev server is already active. Close its terminal first.');
    }
    const stopped = stopWindows(record);
    if (!stopped) continue; // Stale record belongs to a different process generation; Vite cleans it.
    for (let attempt = 0; attempt < 20 && isAlive(record.pid); attempt++) await delay(100);
    if (isAlive(record.pid))
      throw new Error('Previous Vite PID has not exited; retry after it closes.');
  }
}

try {
  if (!args.some((arg) => ['--help', '-h', '--version', '-v'].includes(arg))) await stopExisting();
  // Preserve Vite's normal command lock, HMR, argument parsing, terminal output and exit status.
  const child = spawn(process.execPath, [vite, ...args], { cwd: root, stdio: 'inherit' });
  let stopping = false;
  function forward(signal) {
    if (stopping) return;
    stopping = true;
    if (process.platform !== 'win32') child.kill(signal);
    // On Windows a console Ctrl+C reaches both processes. Give Vite time to exit.
    void delay(2000).then(() => {
      if (child.exitCode === null && child.signalCode === null) child.kill();
    });
  }
  process.on('SIGINT', () => forward('SIGINT'));
  process.on('SIGTERM', () => forward('SIGTERM'));
  child.on('error', (error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
  child.on('exit', (code, signal) => {
    process.removeAllListeners('SIGINT');
    process.removeAllListeners('SIGTERM');
    process.exitCode = code ?? (signal === 'SIGINT' ? 130 : 1);
  });
} catch (error) {
  console.error('Disketaa dev: ' + error.message);
  process.exitCode = 1;
}
