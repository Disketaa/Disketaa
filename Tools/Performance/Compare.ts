import { thresholds } from './Config.ts';
import type { Comparison, Finding, MetricMap, Run } from './Types.ts';

export const blockingErrors = (errors: string[]) =>
  errors.filter((e) => !e.startsWith('optional-favicon: '));
export function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  if (!sorted.length) throw new Error('Empty sample');
  const end = Math.floor(sorted.length / 2);
  return ((sorted[end] ?? 0) + (sorted[Math.floor((sorted.length - 1) / 2)] ?? 0)) / 2;
}
function samples(list: MetricMap[], key: string): number[] {
  return list.flatMap((m) => {
    const n = m[key];
    return typeof n === 'number' && Number.isFinite(n) ? [n] : [];
  });
}
function scan(
  profile: string,
  scenario: string,
  base: MetricMap[],
  now: MetricMap[],
  findings: Finding[],
  deterministic = false,
) {
  for (const [metric, limit] of Object.entries(thresholds)) {
    const a = samples(base, metric),
      b = samples(now, metric);
    if (!a.length || !b.length) continue;
    const baseline = median(a),
      current = median(b);
    const noise = median(a.map((n) => Math.abs(n - baseline)));
    const allowance = Math.max(limit.absolute, Math.abs(baseline) * limit.relative, noise * 3);
    const sign = limit.lowerIsWorse ? -1 : 1;
    const breaches = b.filter((n) => (n - baseline) * sign > allowance).length;
    if (!breaches) continue;
    const enough = deterministic || (a.length >= 2 && b.length >= 2 && breaches > now.length / 2);
    const regression = enough && (current - baseline) * sign > allowance;
    // A baseline's own tail is not a changed outlier. Only warn about samples
    // worse than both the normal allowance and the worst observed baseline sample.
    // The median/majority regression rule above is intentionally unchanged.
    const baselineTail = sign * Math.max(...a.map((n) => n * sign));
    const currentTail = sign * Math.max(...b.map((n) => n * sign));
    const newSpikes = b.filter(
      (n) => (n - baseline) * sign > allowance && (n - baselineTail) * sign > 0,
    ).length;
    if (!regression && !newSpikes) continue;
    const before = regression ? baseline : baselineTail;
    const after = regression ? current : currentTail;
    const change = after - before;
    findings.push({
      profile,
      scenario,
      metric,
      baseline: before,
      current: after,
      change,
      percent: before === 0 ? null : (change / before) * 100,
      breaches: regression ? breaches : newSpikes,
      repeats: now.length,
      status: regression ? 'regression' : 'warning',
    });
  }
}
export function compare(run: Run, baseline?: Run): Comparison {
  if (!baseline)
    return {
      status: 'no-baseline',
      notes: ['No approved baseline. Run full, review it, then perf:baseline.'],
      findings: [],
    };
  const notes: string[] = [];
  if (
    run.protocol !== baseline.protocol ||
    run.settings.scenarioMs !== baseline.settings.scenarioMs ||
    run.settings.idleMs !== baseline.settings.idleMs
  )
    notes.push('Measurement protocol or timing changed.');
  for (const key of new Set([
    ...Object.keys(run.environment),
    ...Object.keys(baseline.environment),
  ])) {
    if (run.environment[key] !== baseline.environment[key])
      notes.push('Environment mismatch: ' + key);
  }
  for (const { profile } of run.profiles) {
    const ref = baseline.profiles.find((r) => r.profile.name === profile.name)?.profile;
    if (
      ref?.width !== profile.width ||
      ref.height !== profile.height ||
      ref.cpuRate !== profile.cpuRate ||
      ref.mobile !== profile.mobile
    )
      notes.push('Profile mismatch: ' + profile.name);
  }
  if (notes.length) return { status: 'incompatible', notes, findings: [] };
  const findings: Finding[] = [];
  scan('Bundle', 'Production', [baseline.assets], [run.assets], findings, true);
  for (const { profile, iterations } of run.profiles) {
    const ref = baseline.profiles.find((r) => r.profile.name === profile.name);
    if (!ref) continue;
    scan(
      profile.name,
      'All',
      ref.iterations.map((i) => i.metrics),
      iterations.map((i) => i.metrics),
      findings,
    );
    const names = new Set(
      [...ref.iterations, ...iterations].flatMap((i) => i.scenarios.map((s) => s.name)),
    );
    for (const name of names) {
      const a = ref.iterations.flatMap((i) =>
        i.scenarios.filter((s) => s.name === name && s.status === 'ok').map((s) => s.metrics),
      );
      const b = iterations.flatMap((i) =>
        i.scenarios.filter((s) => s.name === name && s.status === 'ok').map((s) => s.metrics),
      );
      if (a.length && b.length !== iterations.length) {
        notes.push(profile.name + '/' + name + ': some expected measurements are unavailable');
        continue;
      }
      scan(profile.name, name, a, b, findings);
    }
    const errorRuns = iterations.filter((i) => blockingErrors(i.errors).length).length,
      baseErrorRuns = ref.iterations.filter((i) => blockingErrors(i.errors).length).length;
    if (errorRuns && baseErrorRuns === 0) {
      findings.push({
        profile: profile.name,
        scenario: 'Page',
        metric: 'runsWithErrors',
        baseline: 0,
        current: errorRuns,
        change: errorRuns,
        percent: null,
        breaches: errorRuns,
        repeats: iterations.length,
        status: errorRuns > iterations.length / 2 && errorRuns >= 2 ? 'regression' : 'warning',
      });
    }
  }
  return {
    status: findings.some((f) => f.status === 'regression')
      ? 'regression'
      : notes.length || findings.length
        ? 'warning'
        : 'pass',
    findings,
    notes,
  };
}
