import type { Browser } from 'playwright';
export type ProfileName = 'Desktop' | 'LowEnd' | 'Mobile' | 'Stress';
export type Profile = {
  name: ProfileName;
  width: number;
  height: number;
  cpuRate: number;
  mobile: boolean;
};
export type Settings = { scenarioMs: number; idleMs: number };
export type MeasureOptions = {
  browser: Browser;
  url: string;
  profile: Profile;
  settings: Settings;
  tracePath?: string;
};
export type MetricMap = Record<string, number | null>;
export type Scenario = {
  name: string;
  status: 'ok' | 'skipped';
  reason?: string;
  metrics: MetricMap;
  evidence?: unknown;
};
export type Iteration = { metrics: MetricMap; scenarios: Scenario[]; errors: string[] };
export type Run = {
  schema: 1;
  protocol: string;
  mode: 'quick' | 'full';
  reusedDist: boolean;
  started: string;
  elapsedMs: number;
  git: { commit: string; dirty: boolean };
  environment: Record<string, string>;
  settings: Settings;
  assets: MetricMap;
  profiles: { profile: Profile; iterations: Iteration[] }[];
};
export type Finding = {
  profile: string;
  scenario: string;
  metric: string;
  baseline: number;
  current: number;
  change: number;
  percent: number | null;
  breaches: number;
  repeats: number;
  status: 'regression' | 'warning';
};
export type Comparison = {
  status: 'no-baseline' | 'incompatible' | 'pass' | 'warning' | 'regression';
  notes: string[];
  findings: Finding[];
};
