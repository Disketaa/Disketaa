const namespace = 'http://www.w3.org/2000/svg';
const slices = 4;
const noCleanup = () => undefined;

export function startWordmarkMotion(): () => void {
  const root = document.querySelector<SVGSVGElement>('.hero h1 > svg.word');
  const original = root?.querySelector<SVGTextElement>('text');
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!root || !original || media.matches || typeof root.animate !== 'function') return noCleanup;

  const style = getComputedStyle(root);
  const duration = Number.parseFloat(style.getPropertyValue('--motion-wordmark-duration'));
  const distance = Number.parseFloat(style.getPropertyValue('--motion-wordmark-travel'));
  const skew = Number.parseFloat(style.getPropertyValue('--motion-wordmark-skew'));
  const easing = style.getPropertyValue('--motion-wordmark-easing').trim();
  if (![duration, distance, skew].every(Number.isFinite) || !easing) return noCleanup;
  const milliseconds = style.getPropertyValue('--motion-wordmark-duration').trim().endsWith('ms')
    ? duration
    : duration * 1000;

  const { x, y, width, height } = root.viewBox.baseVal;
  const layer = document.createElementNS(namespace, 'g');
  const definitions = document.createElementNS(namespace, 'defs');
  const animationRoot = document.createElementNS(namespace, 'g');
  const animations: Animation[] = [];
  let disposed = false;

  function cleanup() {
    if (disposed) return;
    disposed = true;
    media.removeEventListener('change', motionChanged);
    for (const animation of animations) animation.cancel();
    layer.remove();
    original?.removeAttribute('visibility');
  }

  function motionChanged(event: MediaQueryListEvent) {
    if (event.matches) cleanup();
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
        unit.animate(
          [
            { transform: `translateY(${String(travel)}px) skewX(${String(skew)}deg)` },
            { transform: 'translateY(0px) skewX(0deg)' },
          ],
          { duration: milliseconds, easing, fill: 'both' },
        ),
      );
    }
    original.setAttribute('visibility', 'hidden');
    media.addEventListener('change', motionChanged);
    void Promise.all(animations.map((animation) => animation.finished)).then(cleanup, cleanup);
  } catch {
    cleanup();
  }
  return cleanup;
}
