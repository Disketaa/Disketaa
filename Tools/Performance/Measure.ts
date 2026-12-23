import { open } from 'node:fs/promises';
import type { CDPSession, Locator } from 'playwright';
import { counters, evidence, framesMetrics, installProbe, scenarioMetrics } from './Metrics.ts';
import type { ProbeWindow } from './Metrics.ts';
import {
  caseLink,
  inputAtTarget,
  interactionTarget,
  prepareTarget,
  repeatTarget,
  scroll,
  waitWindow,
} from './Scenarios.ts';
import type { Iteration, MeasureOptions, MetricMap, Scenario } from './Types.ts';

async function saveTrace(session: CDPSession, path: string) {
  const complete = new Promise<string>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('Timed out finishing Chrome trace'));
    }, 8000);
    session.once('Tracing.tracingComplete', (event) => {
      clearTimeout(timer);
      if (event.stream) resolve(event.stream);
      else reject(new Error('Chrome trace stream unavailable'));
    });
  });
  await session.send('Tracing.end');
  const handle = await complete;
  const file = await open(path, 'w');
  try {
    let eof = false;
    while (!eof) {
      const chunk = await session.send('IO.read', { handle, size: 262144 });
      await file.writeFile(Buffer.from(chunk.data, chunk.base64Encoded ? 'base64' : 'utf8'));
      eof = chunk.eof;
    }
  } finally {
    await file.close();
    await session.send('IO.close', { handle });
  }
}

export async function measureProfile({
  browser,
  profile,
  url,
  settings,
  tracePath,
}: MeasureOptions): Promise<Iteration> {
  const context = await browser.newContext({
    viewport: { width: profile.width, height: profile.height },
    isMobile: profile.mobile,
    hasTouch: profile.mobile,
    deviceScaleFactor: 1,
  });
  try {
    await context.addInitScript(installProbe);
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    page.setDefaultNavigationTimeout(8000);
    const errors: string[] = [];
    page.on('pageerror', (error) => {
      if (errors.length < 25)
        errors.push('pageerror: ' + (error.stack ?? error.message).slice(0, 1200));
    });
    const implicitFavicon = new URL('/favicon.ico', url).href;
    page.on('console', (message) => {
      if (message.type() === 'error' && errors.length < 25) {
        const { url, lineNumber, columnNumber } = message.location();
        errors.push(
          (url === implicitFavicon && /^Failed to load resource:.*404\b/.test(message.text())
            ? 'optional-favicon: '
            : 'console: ') +
            message.text().slice(0, 600) +
            ' @ ' +
            url +
            ':' +
            String(lineNumber) +
            ':' +
            String(columnNumber),
        );
      }
    });
    const cdp = await context.newCDPSession(page);
    await cdp.send('Performance.enable');
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: profile.cpuRate });
    if (tracePath)
      await cdp.send('Tracing.start', {
        categories:
          'devtools.timeline,v8,blink.user_timing,disabled-by-default-devtools.timeline.frame',
        transferMode: 'ReturnAsStream',
      });
    try {
      const scenarios: Scenario[] = [];
      const frames: { start: number; duration: number }[] = [];
      let navigation: MetricMap = {};
      const skipped = (name: string, reason: string) =>
        scenarios.push({ name, status: 'skipped', reason, metrics: {} });
      const run = async (name: string, action: () => Promise<boolean>, skipReason: string) => {
        const cold = name === 'cold-navigation';
        const before = await counters(cdp);
        if (!cold)
          await page.evaluate(() => {
            (window as unknown as ProbeWindow).__disketaaPerf.begin();
          });
        if (!(await action())) {
          skipped(name, skipReason);
          return;
        }
        const sample = await page.evaluate(() =>
          (window as unknown as ProbeWindow).__disketaaPerf.read(),
        );
        const after = await counters(cdp);
        frames.push(...sample.frames);
        const metrics = scenarioMetrics(sample, before, after);
        if (cold) Object.assign(metrics, navigation);
        if (name === 'resource-stabilization') {
          metrics.heapBeforeBytes = before.JSHeapUsedSize ?? null;
          metrics.domBeforeNodes = before.Nodes ?? null;
          metrics.heapChangeBytes =
            typeof metrics.heapBytes === 'number' && typeof metrics.heapBeforeBytes === 'number'
              ? metrics.heapBytes - metrics.heapBeforeBytes
              : null;
          metrics.domChangeNodes =
            typeof metrics.domNodes === 'number' && typeof metrics.domBeforeNodes === 'number'
              ? metrics.domNodes - metrics.domBeforeNodes
              : null;
        }
        scenarios.push({ name, status: 'ok', metrics, evidence: evidence(sample) });
      };
      await run(
        'cold-navigation',
        async () => {
          const response = await page.goto(url, { waitUntil: 'load' });
          if (!response?.ok())
            throw new Error(
              'Production URL returned ' + String(response?.status() ?? 'no response'),
            );
          await waitWindow(page, settings.scenarioMs);
          navigation = await page.evaluate(() => {
            const nav = performance.getEntriesByType('navigation')[0] as
              PerformanceNavigationTiming | undefined;
            return {
              loadMs: nav?.loadEventEnd ?? null,
              domContentLoadedMs: nav?.domContentLoadedEventEnd ?? null,
              ttfbMs: nav?.responseStart ?? null,
            };
          });
          return true;
        },
        '',
      );
      for (const phase of ['slow', 'fast', 'up'] as const) {
        await run(
          'scroll-' + phase,
          () => scroll(page, phase, settings.scenarioMs),
          'Document fits the viewport',
        );
      }
      const runInput = async (
        name: string,
        target: Locator | null,
        kind: 'tap' | 'hover' | 'click',
        reason: string,
      ) => {
        if (!target) {
          skipped(name + '-prepare', reason);
          skipped(name, reason);
          return;
        }
        await run(
          name + '-prepare',
          async () => {
            await prepareTarget(target);
            return true;
          },
          '',
        );
        await run(
          name,
          async () => {
            await inputAtTarget(page, target, kind);
            await waitWindow(page, settings.scenarioMs);
            return true;
          },
          '',
        );
      };
      await runInput(
        profile.mobile ? 'touch-interaction' : 'hover-interaction',
        await interactionTarget(page, profile.mobile),
        profile.mobile ? 'tap' : 'hover',
        profile.mobile ? 'No visible touch disclosure' : 'No visible navigation link',
      );
      const link = await caseLink(page);
      if (!link) {
        skipped('open-case-prepare', 'No separate case link');
        skipped(
          'open-case',
          'No same-origin, separate case URL in the work index/article; fragment links are not case navigation',
        );
        skipped('return-home', 'No separate case was opened');
      } else {
        await run(
          'open-case-prepare',
          async () => {
            await prepareTarget(link);
            return true;
          },
          '',
        );
        await run(
          'open-case',
          async () => {
            const home = new URL(url);
            await Promise.all([
              page.waitForURL(
                (u) =>
                  u.origin === home.origin &&
                  (u.pathname !== home.pathname || u.search !== home.search),
                { waitUntil: 'load' },
              ),
              inputAtTarget(page, link, profile.mobile ? 'tap' : 'click'),
            ]);
            await waitWindow(page, settings.scenarioMs);
            return true;
          },
          '',
        );
        await run(
          'return-home',
          async () => {
            await page.goBack({ waitUntil: 'load' });
            const home = new URL(url),
              landed = new URL(page.url());
            if (
              home.origin !== landed.origin ||
              home.pathname !== landed.pathname ||
              home.search !== landed.search
            )
              throw new Error('Return did not reach portfolio home');
            await waitWindow(page, settings.scenarioMs);
            return true;
          },
          '',
        );
      }
      // The first toggle can move layout. Reposition/settle independently before
      // the second toggle, rather than allowing an implicit auto-scroll.
      for (const step of [1, 2]) {
        await runInput(
          'repeat-interaction-' + String(step),
          await repeatTarget(page),
          profile.mobile ? 'tap' : 'click',
          'No visible native disclosure',
        );
      }
      await run(
        'resource-stabilization',
        async () => {
          await waitWindow(page, settings.idleMs);
          return true;
        },
        '',
      );
      const measured = scenarios.filter((s) => s.status === 'ok');
      const metrics: MetricMap = {
        ...framesMetrics(frames),
        ...navigation,
        paintMs: null,
        compositeMs: null,
      };
      for (const k of ['longTasks', 'longTaskMs', 'scriptMs', 'layoutMs', 'styleMs']) {
        const values = measured.map((s) => s.metrics[k]);
        metrics[k] = values.every((v): v is number => typeof v === 'number')
          ? values.reduce((sum, n) => sum + n, 0)
          : null;
      }
      const last = measured.at(-1)?.metrics;
      for (const k of ['heapBytes', 'domNodes', 'heapChangeBytes', 'domChangeNodes'])
        metrics[k] = last?.[k] ?? null;
      return { metrics, scenarios, errors };
    } finally {
      if (tracePath) await saveTrace(cdp, tracePath);
    }
  } finally {
    await context.close();
  }
}
