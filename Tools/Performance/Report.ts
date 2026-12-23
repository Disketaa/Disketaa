import { lstat, mkdir, readdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { median } from './Compare.ts';
import { config, profiles } from './Config.ts';
import { output } from './Server.ts';
import type { Comparison, MetricMap, Run } from './Types.ts';

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const strings = (x: unknown): boolean =>
  Array.isArray(x) && x.every((v: unknown) => typeof v === 'string');
const metrics = (x: unknown): x is MetricMap =>
  isRecord(x) &&
  Object.values(x).every((v) => v === null || (typeof v === 'number' && Number.isFinite(v)));
function validIteration(v: unknown) {
  return (
    isRecord(v) &&
    metrics(v.metrics) &&
    strings(v.errors) &&
    Array.isArray(v.scenarios) &&
    v.scenarios.every(
      (s: unknown) =>
        isRecord(s) &&
        typeof s.name === 'string' &&
        (s.status === 'ok' || s.status === 'skipped') &&
        metrics(s.metrics),
    )
  );
}
function validRun(r: unknown): r is Run {
  if (
    !isRecord(r) ||
    r.schema !== 1 ||
    typeof r.protocol !== 'string' ||
    (r.mode !== 'full' && r.mode !== 'quick') ||
    typeof r.reusedDist !== 'boolean' ||
    typeof r.started !== 'string' ||
    typeof r.elapsedMs !== 'number' ||
    !isRecord(r.git) ||
    typeof r.git.commit !== 'string' ||
    typeof r.git.dirty !== 'boolean' ||
    !isRecord(r.environment) ||
    !Object.values(r.environment).every((v) => typeof v === 'string') ||
    !isRecord(r.settings) ||
    typeof r.settings.scenarioMs !== 'number' ||
    typeof r.settings.idleMs !== 'number' ||
    !metrics(r.assets) ||
    !Array.isArray(r.profiles)
  )
    return false;
  const mode = r.mode;
  return (
    r.profiles.length === config[mode].names.length &&
    config[mode].names.every((n) =>
      (r.profiles as unknown[]).some(
        (v) =>
          isRecord(v) &&
          isRecord(v.profile) &&
          v.profile.name === n &&
          profiles.some((p) => p.name === n) &&
          typeof v.profile.width === 'number' &&
          typeof v.profile.height === 'number' &&
          typeof v.profile.cpuRate === 'number' &&
          typeof v.profile.mobile === 'boolean' &&
          Array.isArray(v.iterations) &&
          v.iterations.length >= 2 &&
          v.iterations.every(validIteration),
      ),
    )
  );
}
export async function readRun(path: string): Promise<Run> {
  const data: unknown = JSON.parse(await readFile(path, 'utf8'));
  const r = isRecord(data) && 'run' in data ? data.run : data;
  if (!validRun(r)) throw new Error('Invalid/incomplete performance report: ' + path);
  return r;
}
export async function optionalRun(path: string) {
  try {
    return await readRun(path);
  } catch (e) {
    if (isRecord(e) && e.code === 'ENOENT') return undefined;
    throw e;
  }
}
const reportPattern = /^Run-[\dTZ-]+-[a-f\d]{8}\.json$/u;
const tracePattern = /^Trace-[\dTZ-]+-[a-f\d]{8}\.json$/u;
export function runId() {
  return new Date().toISOString().replaceAll(/[:.]/gu, '-') + '-' + randomUUID().slice(0, 8);
}
export async function outputDir() {
  await mkdir(output, { recursive: true });
  if (!(await lstat(output)).isDirectory()) throw new Error('PerfResults must be a real directory');
}
export async function recent(full = false) {
  await outputDir();
  const names = (await readdir(output))
    .filter((n) => reportPattern.test(n))
    .sort()
    .reverse();
  for (const name of names) {
    const path = join(output, name);
    const r = await readRun(path);
    if (!full || r.mode === 'full') return r;
  }
  throw new Error(
    full
      ? 'No full report: run npm run perf first.'
      : 'No saved report: run npm run perf:quick or npm run perf.',
  );
}
export async function saveJson(path: string, data: unknown) {
  const temp = path + '.' + randomUUID() + '.tmp';
  try {
    await writeFile(temp, JSON.stringify(data, null, 2) + '\n', { flag: 'wx' });
    await rename(temp, path);
  } finally {
    await unlink(temp).catch((e: unknown) => {
      if (!isRecord(e) || e.code !== 'ENOENT') throw e;
    });
  }
}
export async function prune() {
  const files = (await readdir(output, { withFileTypes: true }))
    .filter((f) => f.isFile())
    .map((f) => f.name);
  for (const pattern of [reportPattern, tracePattern]) {
    for (const old of files
      .filter((n) => pattern.test(n))
      .sort()
      .reverse()
      .slice(pattern === reportPattern ? config.history : 2))
      await unlink(join(output, old));
  }
}
function summary(maps: MetricMap[], key: string) {
  const v = maps.flatMap((m) => (typeof m[key] === 'number' ? [m[key]] : []));
  return v.length ? median(v) : null;
}
export function changes(run: Run, baseline?: Run) {
  return run.profiles.map((p) => {
    const ref = baseline?.profiles.find((x) => x.profile.name === p.profile.name);
    const before = (ref?.iterations ?? []).map((i) => i.metrics),
      after = p.iterations.map((i) => i.metrics);
    const metrics = Object.fromEntries(
      [...new Set(after.flatMap(Object.keys))].map((k) => {
        const current = summary(after, k),
          previous = summary(before, k);
        const delta = current !== null && previous !== null ? current - previous : null;
        return [
          k,
          {
            current,
            previous,
            delta,
            percent:
              delta !== null && previous !== null && previous !== 0
                ? (100 * delta) / previous
                : null,
          },
        ];
      }),
    );
    return { profile: p.profile.name, metrics };
  });
}
export function print(run: Run, c: Comparison, baseline?: Run) {
  const rows = changes(run, c.status === 'incompatible' ? undefined : baseline);
  const fmt = (n: number | null | undefined) =>
    n == null ? 'N/A' : String(Math.round(n * 10) / 10);
  console.table(
    rows.map(({ profile, metrics: m }) => ({
      profile,
      FPS: fmt(m.fps?.current),
      P50: fmt(m.frameP50Ms?.current),
      P95: fmt(m.frameP95Ms?.current),
      P99: fmt(m.frameP99Ms?.current),
      'ΔP95 ms/%': fmt(m.frameP95Ms?.delta) + ' / ' + fmt(m.frameP95Ms?.percent),
      '>33 ms': fmt(m.framesOver33?.current),
      '>50 ms': fmt(m.framesOver50?.current),
      longTasks: fmt(m.longTasks?.current),
      JSms: fmt(m.scriptMs?.current),
      loadMs: fmt(m.loadMs?.current),
    })),
  );
  console.log(
    'Production JS / CSS (raw bytes; gzip):',
    run.assets.jsBytes,
    run.assets.cssBytes,
    ';',
    run.assets.jsGzipBytes,
    run.assets.cssGzipBytes,
  );
  const skips = new Set(
    run.profiles.flatMap((p) =>
      p.iterations.flatMap((i) =>
        i.scenarios
          .filter((s) => s.status === 'skipped')
          .map((s) => p.profile.name + '/' + s.name + ': ' + (s.reason ?? 'unavailable')),
      ),
    ),
  );
  for (const s of skips) console.log('SKIP:', s);
  const errors = new Set(
    run.profiles.flatMap((p) =>
      p.iterations.flatMap((i) => i.errors.map((e) => p.profile.name + ': ' + e)),
    ),
  );
  for (const e of [...errors].slice(0, 6)) console.warn('BROWSER:', e);
  for (const n of c.notes) console.warn(n);
  const ordered = [...c.findings].sort(
    (a, b) =>
      Number(b.status === 'regression') - Number(a.status === 'regression') ||
      Math.abs(b.percent ?? 0) - Math.abs(a.percent ?? 0),
  );
  if (ordered.length)
    console.table(
      ordered.slice(0, 12).map((f) => ({
        status: f.status,
        profile: f.profile,
        scenario: f.scenario,
        metric: f.metric,
        absolute: fmt(f.change),
        percent: fmt(f.percent),
        repeats: String(f.breaches) + '/' + String(f.repeats),
      })),
    );
  console.log(
    c.status.toUpperCase(),
    '; elapsed',
    fmt(run.elapsedMs / 1000),
    'seconds; commit',
    run.git.commit.slice(0, 12),
    run.git.dirty ? '(dirty tree)' : '',
  );
}
