import type { CDPSession } from 'playwright';
import type { MetricMap } from './Types.ts';

type Frame = { start: number; duration: number; scrollYAtEnd?: number };
type Script = {
  sourceURL?: string | null;
  sourceFunctionName?: string | null;
  sourceCharPosition?: number | null;
  duration?: number | null;
};
type Entry = PerformanceEntry & {
  attribution?: { name?: string; containerSrc?: string; containerId?: string }[];
  scripts?: Script[];
};
type Task = Frame & { name: string; containers: string[] };
type Animation = Frame & { scripts: Script[] };
type Sample = {
  origin: number;
  scrollYStart: number;
  scrollYEnd: number;
  path: string;
  start: number;
  end: number;
  frames: Frame[];
  tasks: Task[];
  animations: Animation[];
  longTasksSupported: boolean;
  animationTimingSupported: boolean;
};
type Probe = { begin(): void; read(): Sample };
export type ProbeWindow = Window & { __disketaaPerf: Probe };

// Serialized into a clean browser context: keep the function self-contained.
export function installProbe() {
  let start = performance.now();
  let scrollYStart = window.scrollY;
  let prev: number | undefined;
  let frames: Frame[] = [];
  let tasks: Task[] = [];
  let animations: Animation[] = [];
  const observers: {
    observer: PerformanceObserver;
    receive: (list: PerformanceEntry[]) => void;
  }[] = [];
  const supported = PerformanceObserver.supportedEntryTypes;
  function observe(type: string, receive: (list: PerformanceEntry[]) => void) {
    if (!supported.includes(type)) return;
    const observer = new PerformanceObserver((list) => {
      receive(list.getEntries());
    });
    observer.observe({ type, buffered: true });
    observers.push({ observer, receive });
  }
  observe('longtask', (events) => {
    for (const raw of events) {
      const entry = raw as Entry;
      if (entry.startTime < start) continue;
      tasks.push({
        start: entry.startTime,
        duration: entry.duration,
        name: entry.name,
        containers: (entry.attribution ?? [])
          .slice(0, 3)
          .map((a) => [a.containerSrc, a.containerId, a.name].find(Boolean) ?? 'unknown'),
      });
    }
  });
  observe('long-animation-frame', (events) => {
    for (const raw of events) {
      const entry = raw as Entry;
      if (entry.startTime < start) continue;
      animations.push({
        start: entry.startTime,
        duration: entry.duration,
        scripts: (entry.scripts ?? []).slice(0, 4).map((s) => ({
          sourceURL: s.sourceURL ?? null,
          sourceFunctionName: s.sourceFunctionName ?? null,
          sourceCharPosition: s.sourceCharPosition ?? null,
          duration: s.duration ?? null,
        })),
      });
    }
  });
  function tick(time: number) {
    if (prev !== undefined && time > prev) {
      const frame: Frame = { start: prev, duration: time - prev };
      if (frame.duration > 33.3) frame.scrollYAtEnd = window.scrollY;
      frames.push(frame);
    }
    prev = time >= start ? time : undefined;
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  (window as unknown as ProbeWindow).__disketaaPerf = {
    begin() {
      start = performance.now();
      scrollYStart = window.scrollY;
      prev = undefined;
      frames = [];
      tasks = [];
      animations = [];
      for (const { observer } of observers) observer.takeRecords();
    },
    read() {
      for (const { observer, receive } of observers) receive(observer.takeRecords());
      return {
        origin: performance.timeOrigin,
        scrollYStart,
        scrollYEnd: window.scrollY,
        path: location.pathname,
        start,
        end: performance.now(),
        frames,
        tasks,
        animations,
        longTasksSupported: supported.includes('longtask'),
        animationTimingSupported: supported.includes('long-animation-frame'),
      };
    },
  };
}

export async function counters(session: CDPSession): Promise<MetricMap> {
  const { metrics } = await session.send('Performance.getMetrics');
  return Object.fromEntries(metrics.map(({ name, value }) => [name, value]));
}

export function framesMetrics(frames: Frame[]): MetricMap {
  const sorted = frames.map((f) => f.duration).sort((a, b) => a - b);
  const sum = sorted.reduce((a, b) => a + b, 0);
  const percentile = (q: number) => sorted[Math.ceil(sorted.length * q) - 1] ?? null;
  return {
    fps: sum ? (frames.length * 1000) / sum : null,
    frameCount: frames.length,
    observedFrameMs: sum,
    frameP50Ms: percentile(0.5),
    frameP95Ms: percentile(0.95),
    frameP99Ms: percentile(0.99),
    maxFrameMs: percentile(1),
    framesOver33: sorted.filter((t) => t > 33.3).length,
    framesOver50: sorted.filter((t) => t > 50).length,
  };
}

export function scenarioMetrics(sample: Sample, a: MetricMap, b: MetricMap): MetricMap {
  function delta(key: string) {
    const from = a[key],
      to = b[key];
    return typeof from === 'number' && typeof to === 'number' && to >= from
      ? (to - from) * 1000
      : null;
  }
  return {
    ...framesMetrics(sample.frames),
    longTasks: sample.longTasksSupported ? sample.tasks.length : null,
    longTaskMs: sample.longTasksSupported ? sample.tasks.reduce((t, v) => t + v.duration, 0) : null,
    scriptMs: delta('ScriptDuration'),
    layoutMs: delta('LayoutDuration'),
    styleMs: delta('RecalcStyleDuration'),
    paintMs: null,
    compositeMs: null,
    heapBytes: b.JSHeapUsedSize ?? null,
    domNodes: b.Nodes ?? null,
    durationMs: sample.end - sample.start,
    loadMs: null,
  };
}

export function evidence(s: Sample) {
  function intersects(a: Frame, b: Frame) {
    return a.start < b.start + b.duration && b.start < a.start + a.duration;
  }
  return {
    path: s.path,
    timeOrigin: s.origin,
    startMs: s.start,
    endMs: s.end,
    scrollYStart: s.scrollYStart,
    scrollYEnd: s.scrollYEnd,
    animationTimingSupported: s.animationTimingSupported,
    longTasksSupported: s.longTasksSupported,
    stack: null,
    // Preserve bounded worst events, not just a page-wide total. Overlap is correlation, not causation.
    worstFrames: s.frames
      .filter((f) => f.duration > 33.3)
      .sort((a, b) => b.duration - a.duration)
      .slice(0, 5)
      .map((f) => ({
        ...f,
        overlappingLongTasks: s.tasks.filter((t) => intersects(f, t)).slice(0, 3),
        overlappingAnimations: s.animations.filter((t) => intersects(f, t)).slice(0, 3),
      })),
    longestTasks: [...s.tasks].sort((a, b) => b.duration - a.duration).slice(0, 4),
  };
}
