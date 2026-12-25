import type { FocusEvent, PointerEvent } from 'react';

const pulses = new WeakMap<HTMLElement, Animation>();

/** One short, interruptible text pulse, sharing the site's motion tokens. */
export function pulseHoverBlur(container: HTMLElement) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const styles = getComputedStyle(document.documentElement);
  const durationToken = styles.getPropertyValue('--motion-text-blur-duration').trim();
  const duration = Number.parseFloat(durationToken) * (durationToken.endsWith('ms') ? 1 : 1000);
  const radius = Number.parseFloat(styles.getPropertyValue('--motion-text-blur-radius')) / 2;
  if (!Number.isFinite(duration) || !Number.isFinite(radius) || duration <= 0) return;
  for (const element of container.querySelectorAll<HTMLElement>('[data-hover-blur]')) {
    if (typeof element.animate !== 'function') continue;
    const start = getComputedStyle(element).filter;
    pulses.get(element)?.cancel();
    const animation = element.animate(
      [
        { filter: start, offset: 0 },
        { filter: 'blur(' + String(radius) + 'px)', offset: 0.3 },
        { filter: 'none', offset: 1 },
      ],
      { duration, easing: 'ease-out' },
    );
    pulses.set(element, animation);
  }
}

export function clearHoverBlur(container: HTMLElement) {
  for (const element of container.querySelectorAll<HTMLElement>('[data-hover-blur]')) {
    pulses.get(element)?.cancel();
    pulses.delete(element);
  }
}

function enter(event: PointerEvent<HTMLElement> | FocusEvent<HTMLElement>) {
  if ('pointerType' in event && event.pointerType === 'touch') return;
  pulseHoverBlur(event.currentTarget);
}
function leave(event: PointerEvent<HTMLElement> | FocusEvent<HTMLElement>) {
  clearHoverBlur(event.currentTarget);
}
export const hoverBlurEvents = {
  onPointerEnter: enter,
  onPointerLeave: leave,
  onFocus: enter,
  onBlur: leave,
};
