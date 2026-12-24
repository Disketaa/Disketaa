import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { performance } from 'node:perf_hooks';
import { pathToFileURL } from 'node:url';

const root = resolve(import.meta.dirname, '..');
const cacheDirectory = join(root, '.cache');
const cacheFiles = {
  eslint: join(cacheDirectory, 'eslint.cache'),
  prettier: join(cacheDirectory, 'prettier.cache'),
  stylelint: join(cacheDirectory, 'stylelint.cache'),
};
const fingerprintFile = join(cacheDirectory, 'inputs.sha256');
const tsBuildInfo = join(cacheDirectory, 'tsconfig.tsbuildinfo');
const textExtensions = new Set([
  '.css',
  '.html',
  '.js',
  '.json',
  '.mjs',
  '.md',
  '.py',
  '.ts',
  '.tsx',
  '.yaml',
  '.yml',
]);
const rootInputs = [
  '.jscpd-baseline.json',
  '.jscpd.json',
  '.prettierignore',
  '.prettierrc.json',
  '.size-limit.json',
  'eslint.config.mjs',
  'knip.json',
  'package-lock.json',
  'package.json',
  'stylelint.config.mjs',
  'tsconfig.json',
  'vite.config.ts',
];

function walk(folder) {
  if (!existsSync(folder)) return [];
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return walk(path);
    return textExtensions.has(entry.name.slice(entry.name.lastIndexOf('.'))) ? [path] : [];
  });
}

function inputFiles() {
  const files = rootInputs.map((path) => join(root, path)).filter(existsSync);
  for (const folder of ['Source', 'Tools', '.github']) files.push(...walk(join(root, folder)));
  return files.sort();
}

export function fingerprintInputs() {
  const hash = createHash('sha256');
  for (const path of inputFiles()) {
    hash.update(relative(root, path).split(sep).join('/'));
    hash.update('\0');
    hash.update(readFileSync(path));
    hash.update('\0');
  }
  return hash.digest('hex');
}

function prepareCaches() {
  mkdirSync(cacheDirectory, { recursive: true });
  const fingerprint = fingerprintInputs();
  const previous = existsSync(fingerprintFile) ? readFileSync(fingerprintFile, 'utf8') : '';
  if (previous !== fingerprint)
    for (const path of Object.values(cacheFiles)) rmSync(path, { force: true });
  return fingerprint;
}

export function resolveBinary(packageName, binName = packageName) {
  const manifestPath = join(root, 'node_modules', packageName, 'package.json');
  if (!existsSync(manifestPath))
    throw new Error(`Missing ${packageName}. Run npm ci before checks.`);
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const target = typeof manifest.bin === 'string' ? manifest.bin : manifest.bin?.[binName];
  if (!target) throw new Error(`Missing binary ${binName} in ${packageName}.`);
  return resolve(dirname(manifestPath), target);
}

function packageStage(name, packageName, binName, args = []) {
  return {
    name,
    command: process.execPath,
    args: [resolveBinary(packageName, binName), ...args],
  };
}

function nodeStage(name, args) {
  return { name, command: process.execPath, args };
}

function runStage(stage) {
  const start = performance.now();
  return new Promise((resolveResult) => {
    const child = spawn(stage.command, stage.args ?? [], {
      cwd: root,
      env: { ...process.env, FORCE_COLOR: '0' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      resolveResult({
        ...result,
        name: stage.name,
        duration: Math.round(performance.now() - start),
      });
    };
    child.stdout?.setEncoding('utf8');
    child.stderr?.setEncoding('utf8');
    child.stdout?.on('data', (chunk) => (stdout += chunk));
    child.stderr?.on('data', (chunk) => (stderr += chunk));
    child.on('error', (error) =>
      finish({ ok: false, code: 1, stdout, stderr: stderr + error.message }),
    );
    child.on('close', (code, signal) =>
      finish({ ok: code === 0, code: code ?? 1, signal, stdout, stderr }),
    );
  });
}

export async function runStages(stages) {
  const results = await Promise.all(stages.map(runStage));
  for (const result of results) {
    console.log(
      `${result.ok ? 'PASS' : 'FAIL'} ${result.name}: ${result.duration} ms${
        result.ok ? '' : ` (exit ${result.code})`
      }`,
    );
    if (!result.ok || process.env.CHECK_VERBOSE === '1') {
      if (result.stdout) process.stderr.write(result.stdout);
      if (result.stderr) process.stderr.write(result.stderr);
    }
  }
  return results;
}

function failure(results) {
  return results.find((result) => !result.ok);
}

function overallFailure(result, started) {
  console.error(
    `Overall FAIL: ${result.name} (exit ${result.code || 1}); ${Math.round(
      performance.now() - started,
    )} ms`,
  );
  return result.code || 1;
}

async function main() {
  const mode = (process.argv[2] ?? 'check').replace(/^--/, '');
  if (!['check', 'fast', 'static', 'push'].includes(mode))
    throw new Error(`Unknown check mode: ${mode}`);
  const started = performance.now();
  const fingerprint = prepareCaches();
  const stages = [
    packageStage('format', 'prettier', 'prettier', [
      '--check',
      '.',
      '--cache',
      '--cache-location',
      cacheFiles.prettier,
      '--cache-strategy',
      'content',
    ]),
    packageStage('eslint', 'eslint', 'eslint', [
      '.',
      '--max-warnings',
      '0',
      '--cache',
      '--cache-location',
      cacheFiles.eslint,
      '--cache-strategy',
      'content',
    ]),
    packageStage('stylelint', 'stylelint', 'stylelint', [
      'Source/**/*.css',
      '--max-warnings',
      '0',
      '--cache',
      '--cache-location',
      cacheFiles.stylelint,
      '--cache-strategy',
      'content',
    ]),
    nodeStage('names', [join(root, 'Tools/PascalCheck.mjs')]),
    nodeStage('design', [join(root, 'Tools/CheckDesign.mjs')]),
    packageStage('typecheck', 'typescript', 'tsc', [
      '--noEmit',
      '--incremental',
      '--tsBuildInfoFile',
      tsBuildInfo,
    ]),
  ];
  if (mode !== 'static')
    stages.push(
      nodeStage('tests', [
        '--test',
        'Tools/CheckDesign.test.mjs',
        'Tools/CheckCommitMessage.test.mjs',
        'Tools/PascalCheck.test.mjs',
        'Tools/Fonts.test.mjs',
        'Tools/Media.test.mjs',
        'Tools/Check.test.mjs',
        'Tools/Playground.test.mjs',
        'Tools/CaseStudy.test.mjs',
        'Tools/PixelCorner.test.mjs',
        'Tools/StepMotion.test.mjs',
      ]),
    );
  if (mode === 'push') {
    stages.push(packageStage('knip', 'knip', 'knip'));
    stages.push(
      packageStage('duplicates', 'jscpd', 'jscpd', [
        'Source',
        'Tools',
        'vite.config.ts',
        '--baseline',
        '.jscpd-baseline.json',
        '--fail-on-new-clones',
        '--fail-on-empty',
      ]),
    );
  }

  const results = await runStages(stages);
  const failed = failure(results);
  if (failed) return overallFailure(failed, started);

  if (mode === 'check' || mode === 'push') {
    for (const stage of [
      packageStage('build', 'vite', 'vite', ['build']),
      nodeStage('prerender', [join(root, 'Tools/Prerender.mjs')]),
      packageStage('size', 'size-limit', 'size-limit'),
    ]) {
      const [result] = await runStages([stage]);
      if (!result.ok) return overallFailure(result, started);
    }
  }

  writeFileSync(fingerprintFile, fingerprint, 'utf8');
  console.log(`Overall PASS: ${Math.round(performance.now() - started)} ms`);
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    process.exitCode = await main();
  } catch (error) {
    console.error(`Overall FAIL: ${error instanceof Error ? error.message : error}`);
    process.exitCode = 1;
  }
}
