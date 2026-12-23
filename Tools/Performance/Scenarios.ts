import type { Locator, Page } from 'playwright';

export async function scroll(page: Page, phase: 'slow' | 'fast' | 'up', ms: number) {
  return page.evaluate(
    async ({ phase, ms }) => {
      const root = document.scrollingElement;
      if (!root || root.scrollHeight <= root.clientHeight) return false;
      const max = root.scrollHeight - root.clientHeight;
      const from = root.scrollTop;
      const to =
        phase === 'slow'
          ? Math.min(max * 0.45, from + root.clientHeight * 0.85)
          : phase === 'fast'
            ? max
            : 0;
      const duration = phase === 'slow' ? ms * 1.5 : ms;
      // Real document scrolling in the browser each animation tick (not hardware wheel latency).
      await new Promise<void>((resolve) => {
        let start: number | undefined;
        const frame = (now: number) => {
          start ??= now;
          const t = Math.min(1, (now - start) / duration);
          window.scrollTo({ top: from + (to - from) * t, behavior: 'instant' });
          if (t < 1) requestAnimationFrame(frame);
          else
            requestAnimationFrame(() => {
              resolve();
            });
        };
        requestAnimationFrame(frame);
      });
      return true;
    },
    { phase, ms },
  );
}

// A fragment opens an existing chapter; that is not separate case navigation.
// Explicit hooks or semantic article/work-region links allow future cases without a title table.
export async function caseLink(page: Page): Promise<Locator | null> {
  const links = page.locator(
    'a[data-perf-case][href], article a[href], main [aria-label="Index"] a[href], main [data-perf-cases] a[href]',
  );
  const index = await links.evaluateAll((nodes) =>
    nodes.findIndex((node) => {
      if (
        !(node instanceof HTMLAnchorElement) ||
        node.download ||
        (node.target && node.target !== '_self')
      )
        return false;
      const target = new URL(node.href);
      return (
        node.getClientRects().length > 0 &&
        target.origin === location.origin &&
        (target.pathname !== location.pathname || target.search !== location.search)
      );
    }),
  );
  return index < 0 ? null : links.nth(index);
}

export async function waitWindow(page: Page, ms: number) {
  await page.evaluate((duration) => new Promise<void>((done) => setTimeout(done, duration)), ms);
}

export async function hoverOrTap(page: Page, mobile: boolean): Promise<boolean> {
  const target = mobile
    ? page.locator('main details > summary:visible').first()
    : page
        .locator('main [aria-label="Index"] a[href]:visible, main details > summary:visible')
        .first();
  if (!(await target.count())) return false;
  if (mobile) await target.tap({ timeout: 1800 });
  else await target.hover({ timeout: 1800 });
  return true;
}

export async function repeatInteraction(page: Page): Promise<boolean> {
  const summary = page.locator('main details > summary:visible').first();
  if (!(await summary.count())) return false;
  // Paired toggles restore the initial disclosure state.
  await summary.click({ timeout: 1800 });
  await summary.click({ timeout: 1800 });
  return true;
}
