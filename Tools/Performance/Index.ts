import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpus, hostname, release, totalmem } from 'node:os';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { blockingErrors, compare } from './Compare.ts';
import { config, profiles, protocol, settings } from './Config.ts';
import { measureProfile } from './Measure.ts';
import {
  changes,
  optionalRun,
  outputDir,
  print,
  prune,
  readRun,
  recent,
  runId,
  saveJson,
} from './Report.ts';
import { baselinePath, build, bundle, output, root, server } from './Server.ts';
import type { Run } from './Types.ts';

const args = process.argv.slice(2);
const mode = args.shift();
const resultOption = args.indexOf('--result'),
  baseOption = args.indexOf('--baseline');
function readPath(index: number) {
  if (index < 0) return undefined;
  const path = args[index + 1];
  if (!path || path.startsWith('--')) throw new Error('Missing input path');
  return resolve(path);
}
function revision() {
  const git = (...args: string[]) =>
    execFileSync('git', ['-c', 'safe.directory=' + root.replaceAll('\\', '/'), ...args], {
      cwd: root,
      encoding: 'utf8',
    }).trim();
  return { commit: git('rev-parse', 'HEAD'), dirty: git('status', '--porcelain').length > 0 };
}
async function run() {
  if (!['quick', 'full', 'baseline', 'compare'].includes(mode ?? ''))
    throw new Error(
      'Usage: quick|full|baseline|compare [--result FILE] [--baseline FILE] [--trace]',
    );
  const requested = readPath(resultOption),
    baselineInput = readPath(baseOption);
  const known = new Set<number>();
  for (const i of [resultOption, baseOption])
    if (i >= 0) {
      known.add(i);
      known.add(i + 1);
    }
  if (args.some((s, i) => !known.has(i) && s !== '--trace' && s !== '--reuse-dist'))
    throw new Error('Unknown option: ' + args.join(' '));
  if ((requested || baselineInput) && (mode === 'full' || mode === 'quick'))
    throw new Error('Input files apply to saved-result commands only');
  if (baselineInput && mode === 'baseline') throw new Error('Baseline destination is fixed');
  if (mode === 'baseline' || mode === 'compare') {
    const result = requested ? await readRun(requested) : await recent(mode === 'baseline');
    if (mode === 'baseline') {
      if (
        result.mode !== 'full' ||
        result.reusedDist ||
        result.git.dirty ||
        result.profiles.some(
          (p) =>
            p.iterations.length < config.full.repeats ||
            p.iterations.some((i) => blockingErrors(i.errors).length),
        )
      )
        throw new Error(
          'Only a clean, freshly built, error-free, complete full report can become a baseline; inspect the saved report.',
        );
      if (
        result.protocol !== protocol ||
        result.settings.scenarioMs !== settings.scenarioMs ||
        result.settings.idleMs !== settings.idleMs
      )
        throw new Error('Measurement protocol/timing no longer matches.');
      const compact: Run = {
        ...result,
        profiles: result.profiles.map((p) => ({
          ...p,
          iterations: p.iterations.map((i) => ({
            ...i,
            scenarios: i.scenarios.map((s) => ({
              name: s.name,
              status: s.status,
              metrics: s.metrics,
              ...(s.reason ? { reason: s.reason } : {}),
            })),
          })),
        })),
      };
      await saveJson(baselinePath, compact);
      console.log('Approved full baseline:', baselinePath, 'from', result.started, result.git);
    } else {
      const baseline = baselineInput
        ? await readRun(baselineInput)
        : await optionalRun(baselinePath);
      if (!baseline)
        throw new Error(
          'No approved baseline for the current measurement protocol. Run a clean full benchmark and explicitly approve it with perf:baseline.',
        );
      const c = compare(result, baseline);
      print(result, c, baseline);
      process.exitCode = c.status === 'regression' ? 1 : c.status === 'incompatible' ? 2 : 0;
    }
    return;
  }
  if (mode !== 'quick' && mode !== 'full') throw new Error('Invalid run mode');
  const started = Date.now(),
    id = runId();
  await outputDir();
  const git = revision(),
    baseline = await optionalRun(baselinePath);
  const reusedDist = args.includes('--reuse-dist');
  if (reusedDist) console.warn('DIAGNOSTIC: reusing dist, result cannot become a baseline.');
  else build();
  const assets = await bundle(),
    preview = await server();
  try {
    const channel =
      process.env.PERF_BROWSER_CHANNEL ?? (process.platform === 'win32' ? 'msedge' : 'chromium');
    const browser = await chromium.launch({ channel, headless: true });
    try {
      const pkg: unknown = JSON.parse(
        await readFile(createRequire(import.meta.url).resolve('playwright/package.json'), 'utf8'),
      );
      const playwrightVersion =
        pkg !== null &&
        typeof pkg === 'object' &&
        'version' in pkg &&
        typeof pkg.version === 'string'
          ? pkg.version
          : 'unknown';
      const cpu = cpus();
      const session = await browser.newBrowserCDPSession();
      let gpu = 'N/A';
      try {
        const { gpu: info } = await session.send('SystemInfo.getInfo');
        gpu = JSON.stringify(
          info.devices.map((d) => [d.vendorId, d.deviceId, d.driverVersion, d.deviceString]),
        );
      } finally {
        await session.detach();
      }
      const result: Run = {
        schema: 1,
        protocol,
        mode,
        reusedDist,
        started: new Date(started).toISOString(),
        elapsedMs: 0,
        git,
        environment: {
          host: createHash('sha256').update(hostname()).digest('hex').slice(0, 12),
          os: process.platform + ' ' + release() + ' ' + process.arch,
          cpu: cpu[0]?.model ?? 'unknown',
          logicalCpu: String(cpu.length),
          ram: String(totalmem()),
          gpu,
          browser: channel + ' ' + browser.version(),
          node: process.version,
          playwright: playwrightVersion,
        },
        settings,
        assets,
        profiles: [],
      };
      for (const profile of profiles.filter((p) => config[mode].names.includes(p.name))) {
        console.log(
          profile.name +
            ': warmup ' +
            String(config[mode].warmups) +
            ', measured ' +
            String(config[mode].repeats),
        );
        const options = { browser, profile, url: preview.url, settings };
        for (let i = 0; i < config[mode].warmups; i++) await measureProfile(options);
        const iterations = [];
        for (let i = 0; i < config[mode].repeats; i++)
          iterations.push(await measureProfile(options));
        result.profiles.push({ profile, iterations });
      }
      result.elapsedMs = Date.now() - started;
      const c = compare(result, baseline);
      const report = join(output, 'Run-' + id + '.json');
      const traceProfile = c.findings.find(
        (f) => f.status === 'regression' && f.profile !== 'Bundle',
      )?.profile;
      const profile =
        result.profiles.find((p) => p.profile.name === traceProfile)?.profile ??
        result.profiles[0]?.profile;
      const tracePath =
        profile && (traceProfile || args.includes('--trace'))
          ? join(output, 'Trace-' + id + '.json')
          : undefined;
      const save = () =>
        saveJson(report, {
          run: result,
          comparison: c,
          changes: changes(result, c.status === 'incompatible' ? undefined : baseline),
          trace: tracePath ?? null,
        });
      await save();
      print(result, c, baseline);
      console.log('JSON:', report);
      if (tracePath && profile) {
        console.log('Diagnostic trace (extra iteration, excluded from comparison):', tracePath);
        await measureProfile({ browser, profile, url: preview.url, settings, tracePath });
      }
      await prune();
      process.exitCode = c.status === 'regression' ? 1 : c.status === 'incompatible' ? 2 : 0;
    } finally {
      await browser.close();
    }
  } finally {
    await preview.close();
  }
}
await run().catch((e: unknown) => {
  console.error('Benchmark infrastructure:', e instanceof Error ? e.message : String(e));
  process.exitCode = 2;
});
