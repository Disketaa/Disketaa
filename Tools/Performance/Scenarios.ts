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

export async function interactionTarget(page: Page, mobile: boolean): Promise<Locator | null> {
  const target = mobile
    ? page.locator('main details > summary:visible').first()
    : page
        .locator('main [aria-label="Index"] a[href]:visible, main details > summary:visible')
        .first();
  return (await target.count()) ? target : null;
}

export async function repeatTarget(page: Page): Promise<Locator | null> {
  const target = page.locator('main details > summary:visible').first();
  return (await target.count()) ? target : null;
}

async function actionablePoint(target: Locator) {
  return target.evaluate(
    (node) => {
      const rect = node.getBoundingClientRect();
      const left = Math.max(0, rect.left);
      const top = Math.max(0, rect.top);
      const right = Math.min(window.innerWidth, rect.right);
      const bottom = Math.min(window.innerHeight, rect.bottom);
      if (
        !node.isConnected ||
        right <= left ||
        bottom <= top ||
        getComputedStyle(node).visibility !== 'visible' ||
        node.matches(':disabled,[aria-disabled="true"]')
      ) {
        throw new Error('Interaction target is not actionable in viewport');
      }
      const x = (left + right) / 2,
        y = (top + bottom) / 2;
      const hit = document.elementFromPoint(x, y);
      if (!hit || !node.contains(hit)) throw new Error('Interaction target is intercepted');
      return { x, y };
    },
    undefined,
    { timeout: 1800 },
  );
}

export async function prepareTarget(target: Locator) {
  await target.scrollIntoViewIfNeeded({ timeout: 1800 });
  // Scroll positioning and ensuing layout are a separate measurement from input.
  // Wait for successive stable animation frames, allowing smooth scrolling to settle.
  await target.evaluate(async (node) => {
    await new Promise<void>((resolve, reject) => {
      let previous: number[] | undefined;
      let stable = 0;
      let raf = 0;
      const timer = setTimeout(() => {
        cancelAnimationFrame(raf);
        reject(new Error('Interaction target did not settle'));
      }, 1800);
      const tick = () => {
        if (!node.isConnected) {
          clearTimeout(timer);
          reject(new Error('Prepared interaction target disappeared'));
          return;
        }
        const rect = node.getBoundingClientRect();
        const position = [rect.x, rect.y, rect.width, rect.height, scrollX, scrollY];
        stable =
          previous && position.every((v, i) => Math.abs(v - (previous?.[i] ?? Infinity)) < 0.1)
            ? stable + 1
            : 0;
        previous = position;
        if (stable >= 2) {
          clearTimeout(timer);
          resolve();
        } else raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
  });
  await actionablePoint(target);
}

export async function inputAtTarget(
  page: Page,
  target: Locator,
  action: 'tap' | 'hover' | 'click',
) {
  // Recheck the semantic target immediately before input. Direct input sends no
  // hidden Playwright scrolling; an intercepted or displaced target fails loudly.
  const { x, y } = await actionablePoint(target);
  if (action === 'tap') await page.touchscreen.tap(x, y);
  else if (action === 'hover') await page.mouse.move(x, y);
  else await page.mouse.click(x, y);
}
