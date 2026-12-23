import { execFileSync } from 'node:child_process';
import { readdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { preview } from 'vite';
import type { MetricMap } from './Types.ts';
export const root = resolve(import.meta.dirname, '../..');
export const output = join(root, 'PerfResults');
export const baselinePath = join(import.meta.dirname, 'Baseline.json');
export function build() {
  // npm.cmd is a shell script. Only invoke a static command, without arguments from the user.
  if (process.platform === 'win32')
    execFileSync('cmd.exe', ['/d', '/c', 'npm.cmd run build'], { cwd: root, stdio: 'inherit' });
  else execFileSync('npm', ['run', 'build'], { cwd: root, stdio: 'inherit' });
}
export async function server() {
  const s = await preview({
    root,
    configFile: false,
    logLevel: 'error',
    preview: { host: '127.0.0.1', port: 0, strictPort: true, open: false },
  });
  try {
    const address = s.httpServer.address();
    if (!address || typeof address === 'string') throw new Error('No preview port');
    const url = 'http://127.0.0.1:' + String(address.port) + '/';
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!response.ok || !(await response.text()).includes('<html'))
      throw new Error('Production preview has no HTML entry');
    return { url, close: () => s.close() };
  } catch (e) {
    await s.close();
    throw e;
  }
}
export async function bundle(): Promise<MetricMap> {
  const dir = join(root, 'dist');
  const assets = { jsBytes: 0, cssBytes: 0, jsGzipBytes: 0, cssGzipBytes: 0 };
  for (const path of await readdir(dir, { recursive: true })) {
    const kind = path.endsWith('.js') ? 'js' : path.endsWith('.css') ? 'css' : null;
    if (!kind) continue;
    const bytes = await readFile(join(dir, path));
    assets[kind === 'js' ? 'jsBytes' : 'cssBytes'] += bytes.length;
    assets[kind === 'js' ? 'jsGzipBytes' : 'cssGzipBytes'] += gzipSync(bytes, { level: 9 }).length;
  }
  if (!assets.jsBytes || !assets.cssBytes) throw new Error('Missing production JS or CSS');
  return assets;
}
