import { isSiteMotionReady, onSiteMotionReady } from './AnimationStartup.ts';

/** A shared visibility/startup gate for the two four-step editorial timelines. */
export function observeStepMotion(
  element: Element,
  sync: (visible: boolean, running: boolean) => void,
): () => void {
  if (typeof IntersectionObserver === 'undefined') return () => undefined;
  let visible = false;
  const update = () => {
    sync(visible, visible && !document.hidden && isSiteMotionReady());
  };
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false;
    update();
  });
  observer.observe(element);
  document.addEventListener('visibilitychange', update);
  const stopStartup = onSiteMotionReady(update);
  return () => {
    stopStartup();
    observer.disconnect();
    document.removeEventListener('visibilitychange', update);
  };
}

/** Align independent CSS/WAAPI effects to an existing native timeline origin.
 * Preserve animation delay and do not write to already aligned or paused effects.
 */
export function alignStepAnimationClocks(
  native: readonly Animation[],
  css: readonly Animation[],
  previousOrigin?: number,
): number | undefined {
  const nativeOrigin = native.find(
    (animation) => typeof animation.startTime === 'number',
  )?.startTime;
  const cssOrigin = css.find((animation) => typeof animation.startTime === 'number')?.startTime;
  const origin = typeof nativeOrigin === 'number' ? nativeOrigin : (previousOrigin ?? cssOrigin);
  if (typeof origin !== 'number') return;
  for (const animation of [...native, ...css]) {
    if (animation.playState !== 'running') continue;
    if (typeof animation.startTime !== 'number' || Math.abs(animation.startTime - origin) > 0.5)
      animation.startTime = origin;
  }
  return origin;
}

/** Preserve the held native phase when CSS is recreated while the tab is paused. */
export function alignHeldStepAnimationTimes(
  native: readonly Animation[],
  css: readonly Animation[],
  previousTime?: number,
): void {
  const nativeTime = native.find(
    (animation) => typeof animation.currentTime === 'number',
  )?.currentTime;
  const elapsed = typeof nativeTime === 'number' ? nativeTime : previousTime;
  if (typeof elapsed !== 'number') return;
  for (const animation of [...native, ...css]) {
    if (
      typeof animation.currentTime !== 'number' ||
      Math.abs(animation.currentTime - elapsed) > 0.5
    )
      animation.currentTime = elapsed;
  }
}
