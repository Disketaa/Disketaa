const namespace = 'http://www.w3.org/2000/svg';
const slices = 4;
const noCleanup = () => undefined;

function shelfSettings(element: Element) {
  const style = getComputedStyle(element);
  const time = style.getPropertyValue('--motion-wordmark-duration').trim();
  const duration = Number.parseFloat(time);
  const distance = Number.parseFloat(style.getPropertyValue('--motion-wordmark-travel'));
  const skew = Number.parseFloat(style.getPropertyValue('--motion-wordmark-skew'));
  const easing = style.getPropertyValue('--motion-wordmark-easing').trim();
  if (![duration, distance, skew].every(Number.isFinite) || !easing) return null;
  return { milliseconds: time.endsWith('ms') ? duration : duration * 1000, distance, skew, easing };
}

function shelfFrames(travel: number, skew: number): Keyframe[] {
  return [
    { transform: `translateY(${String(travel)}px) skewX(${String(skew)}deg)` },
    { transform: 'translateY(0px) skewX(0deg)' },
  ];
}

export function startWordmarkMotion(): () => void {
  const root = document.querySelector<SVGSVGElement>('.hero h1 > svg.word');
  const original = root?.querySelector<SVGTextElement>('text[data-wordmark-solid]');
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!root || !original || media.matches || typeof root.animate !== 'function') return noCleanup;

  const settings = shelfSettings(root);
  if (!settings) return noCleanup;
  const { milliseconds, distance, skew, easing } = settings;

  const { x, width } = root.viewBox.baseVal;
  const y = Number(original.dataset.wordmarkTop);
  const height = Number(original.dataset.wordmarkHeight);
  const layer = document.createElementNS(namespace, 'g');
  const definitions = document.createElementNS(namespace, 'defs');
  const animationRoot = document.createElementNS(namespace, 'g');
  const animations: Animation[] = [];
  let disposed = false;
  const echo = root.querySelector<SVGGElement>('[data-wordmark-echo]');

  function cleanup() {
    if (disposed) return;
    disposed = true;
    media.removeEventListener('change', motionChanged);
    for (const animation of animations) animation.cancel();
    layer.remove();
    echo?.removeAttribute('visibility');
    original?.removeAttribute('visibility');
  }

  function motionChanged(event: MediaQueryListEvent) {
    if (event.matches) cleanup();
  }

  function finishReveal() {
    if (disposed || !echo || media.matches) {
      cleanup();
      return;
    }
    layer.remove();
    original?.removeAttribute('visibility');
    echo.removeAttribute('visibility');
    const echoes: Animation[] = [];
    try {
      for (const [index, outline] of [
        ...echo.querySelectorAll('[data-wordmark-echo-layer]'),
      ].entries()) {
        const animation = outline.animate(
          [
            { transform: 'translateY(-' + String(distance / 2) + 'px)', opacity: 0 },
            { transform: 'translateY(0px)', opacity: 1 },
          ],
          { duration: milliseconds, delay: ((2 - index) * milliseconds) / 8, easing, fill: 'both' },
        );
        echoes.push(animation);
        animations.push(animation);
      }
      void Promise.all(echoes.map((animation) => animation.finished)).then(cleanup, cleanup);
    } catch {
      cleanup();
    }
  }

  function clip(id: string, top: number, extent: number) {
    const mask = document.createElementNS(namespace, 'clipPath');
    mask.id = id;
    mask.setAttribute('clipPathUnits', 'userSpaceOnUse');
    const rectangle = document.createElementNS(namespace, 'rect');
    rectangle.setAttribute('x', String(x));
    rectangle.setAttribute('y', String(top));
    rectangle.setAttribute('width', String(width));
    rectangle.setAttribute('height', String(extent));
    mask.append(rectangle);
    definitions.append(mask);
    return 'url(#' + id + ')';
  }

  animationRoot.setAttribute('clip-path', clip('wordmark-motion-viewport', y, height));
  layer.append(definitions, animationRoot);
  const units: SVGGElement[] = [];

  // Preserve the approved shelf cuts; the first shelf also includes the top glyph allowance.
  const baselineTop = Math.max(0, y);
  const shelfHeight = (y + height - baselineTop) / slices;
  for (let index = 0; index < slices; index += 1) {
    const stage = document.createElementNS(namespace, 'g');
    const top = index === 0 ? y : baselineTop + index * shelfHeight;
    const bottom = baselineTop + (index + 1) * shelfHeight;
    stage.setAttribute(
      'clip-path',
      clip('wordmark-motion-slice-' + String(index), top, bottom - top),
    );
    const moving = document.createElementNS(namespace, 'g');
    moving.style.transformBox = 'view-box';
    moving.style.transformOrigin = 'center center';
    moving.append(original.cloneNode(true));
    stage.append(moving);
    animationRoot.append(stage);
    units.push(moving);
  }

  try {
    root.append(layer);
    for (const [index, unit] of units.entries()) {
      const travel = index % 2 === 0 ? distance : -distance;
      animations.push(
        unit.animate(shelfFrames(travel, skew), { duration: milliseconds, easing, fill: 'both' }),
      );
    }
    original.setAttribute('visibility', 'hidden');
    echo?.setAttribute('visibility', 'hidden');
    media.addEventListener('change', motionChanged);
    void Promise.all(animations.map((animation) => animation.finished)).then(finishReveal, cleanup);
  } catch {
    cleanup();
  }
  return cleanup;
}

// The HTML variant keeps the actual accessible heading and line breaks in place.
// Four transient clipped layers reuse the wordmark timing, skew and travel proportion.
export function startHeadingShelves(
  headings = [
    ...document.querySelectorAll<HTMLElement>(
      '[data-shelves-reveal]:not([data-shelves-reveal=manual])',
    ),
  ],
): () => void {
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');

  if (media.matches || !headings.length || typeof IntersectionObserver === 'undefined')
    return noCleanup;
  const pending = new Map<HTMLElement, { color: string; originalColor: string }>();
  const running = new Set<() => void>();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting || !(entry.target instanceof HTMLElement)) continue;
        const heading = entry.target;
        const saved = pending.get(heading);
        if (!saved) continue;
        const { originalColor } = saved;
        pending.delete(heading);
        observer.unobserve(heading);
        const settings = shelfSettings(heading);
        if (!settings || typeof heading.animate !== 'function') {
          heading.style.color = originalColor;
          heading.removeAttribute('data-shelves-hidden');
          continue;
        }
        const originalPosition = heading.style.position;
        if (getComputedStyle(heading).position === 'static') heading.style.position = 'relative';
        const layer = document.createElement('span');
        layer.setAttribute('aria-hidden', 'true');
        layer.style.cssText = 'position:absolute;inset:0;pointer-events:none;color:' + saved.color;
        const animations: Animation[] = [];
        const distance = (settings.distance / 190) * heading.getBoundingClientRect().height;
        let disposed = false;
        function cleanup() {
          if (disposed) return;
          disposed = true;
          for (const animation of animations) animation.cancel();
          layer.remove();
          heading.style.color = originalColor;
          heading.removeAttribute('data-shelves-hidden');
          heading.style.position = originalPosition;
          running.delete(cleanup);
        }
        try {
          const content = [...heading.childNodes];
          for (let index = 0; index < slices; index += 1) {
            const stage = document.createElement('span');
            const moving = document.createElement('span');
            const top = index === 0 ? '-0.2em' : String((index * 100) / slices) + '%';
            const bottom =
              index === slices - 1 ? '-0.2em' : String(((slices - index - 1) * 100) / slices) + '%';
            stage.style.cssText =
              'position:absolute;inset:0;clip-path:inset(' + top + ' -0.2em ' + bottom + ' -0.2em)';
            moving.style.cssText = 'display:block;width:100%;transform-origin:center center';
            moving.append(...content.map((child) => child.cloneNode(true)));
            stage.append(moving);
            layer.append(stage);
            const travel = index % 2 === 0 ? distance : -distance;
            animations.push(
              moving.animate(shelfFrames(travel, settings.skew), {
                duration: settings.milliseconds,
                easing: settings.easing,
                fill: 'both',
              }),
            );
          }
          heading.append(layer);
          running.add(cleanup);
          void Promise.all(animations.map((animation) => animation.finished)).then(
            cleanup,
            cleanup,
          );
        } catch {
          cleanup();
        }
      }
    },
    { rootMargin: '0px 0px 10% 0px' },
  );
  for (const heading of headings) {
    pending.set(heading, {
      color: getComputedStyle(heading).color,
      originalColor: heading.style.color,
    });
    heading.style.color = 'transparent';
    heading.setAttribute('data-shelves-hidden', '');
    observer.observe(heading);
  }
  function stop() {
    observer.disconnect();
    media.removeEventListener('change', motionChanged);
    for (const [heading, saved] of pending) {
      heading.style.color = saved.originalColor;
      heading.removeAttribute('data-shelves-hidden');
    }
    pending.clear();
    for (const cleanup of running) cleanup();
  }
  function motionChanged(event: MediaQueryListEvent) {
    if (event.matches) stop();
  }
  media.addEventListener('change', motionChanged);
  return stop;
}
