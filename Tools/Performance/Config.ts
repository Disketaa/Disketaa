import type { Profile, Settings } from './Types.ts';
export const protocol = 'disketaa-interactions-v1';
export const settings: Settings = { scenarioMs: 420, idleMs: 220 };
export const profiles: Profile[] = [
  { name: 'Desktop', width: 1440, height: 900, cpuRate: 1, mobile: false },
  { name: 'LowEnd', width: 1280, height: 720, cpuRate: 2, mobile: false },
  { name: 'Mobile', width: 390, height: 844, cpuRate: 4, mobile: true },
  { name: 'Stress', width: 360, height: 800, cpuRate: 6, mobile: true },
];
export const config = {
  quick: { names: ['Desktop', 'Mobile'], repeats: 2, warmups: 1 },
  full: { names: ['Desktop', 'LowEnd', 'Mobile', 'Stress'], repeats: 3, warmups: 1 },
  history: 6,
};
// A difference must exceed BOTH the absolute allowance and a fraction of baseline (and its observed noise).
export const thresholds: Record<
  string,
  { absolute: number; relative: number; lowerIsWorse?: boolean }
> = {
  fps: { absolute: 9, relative: 0.2, lowerIsWorse: true },
  frameP95Ms: { absolute: 12, relative: 0.45 },
  frameP99Ms: { absolute: 20, relative: 0.55 },
  framesOver33: { absolute: 3, relative: 0.65 },
  framesOver50: { absolute: 2, relative: 0.65 },
  longTasks: { absolute: 2, relative: 0.55 },
  longTaskMs: { absolute: 120, relative: 0.65 },
  scriptMs: { absolute: 90, relative: 0.55 },
  layoutMs: { absolute: 30, relative: 0.65 },
  styleMs: { absolute: 30, relative: 0.65 },
  paintMs: { absolute: 25, relative: 0.65 },
  compositeMs: { absolute: 25, relative: 0.65 },
  heapBytes: { absolute: 3 * 1024 * 1024, relative: 0.25 },
  domNodes: { absolute: 80, relative: 0.2 },
  loadMs: { absolute: 160, relative: 0.5 },
  jsBytes: { absolute: 16 * 1024, relative: 0.12 },
  cssBytes: { absolute: 2 * 1024, relative: 0.12 },
  jsGzipBytes: { absolute: 6 * 1024, relative: 0.12 },
  cssGzipBytes: { absolute: 768, relative: 0.12 },
};
