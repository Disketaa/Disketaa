import { useEffect, useRef } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';

type Position = { x: number; y: number };
const storageKey = 'disketaa:playground-position';
function loadPosition(): Position | undefined {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
    if (
      typeof value === 'object' &&
      value !== null &&
      'x' in value &&
      'y' in value &&
      typeof value.x === 'number' &&
      typeof value.y === 'number' &&
      Number.isFinite(value.x) &&
      Number.isFinite(value.y)
    )
      return { x: value.x, y: value.y };
  } catch {
    /* default */
  }
  return undefined;
}
function savePosition(position: Position | undefined) {
  try {
    if (position) localStorage.setItem(storageKey, JSON.stringify(position));
    else localStorage.removeItem(storageKey);
  } catch {
    /* optional */
  }
}
export function usePlaygroundDrag() {
  const panel = useRef<HTMLElement>(null);
  const position = useRef<Position | undefined>(undefined);
  const gesture = useRef<
    { pointerId: number; startX: number; startY: number; origin: Position } | undefined
  >(undefined);
  const dimensions = useRef({ width: 0, height: 0 });
  function measure() {
    const rect = panel.current?.getBoundingClientRect();
    if (rect) dimensions.current = { width: rect.width, height: rect.height };
  }
  function place(next: Position) {
    const element = panel.current;
    if (!element) return;
    const x = Math.round(Math.max(0, Math.min(innerWidth - dimensions.current.width, next.x)));
    const y = Math.round(Math.max(0, Math.min(innerHeight - dimensions.current.height, next.y)));
    position.current = { x, y };
    element.setAttribute('data-floating', '');
    element.style.transform = 'translate3d(' + String(x) + 'px,' + String(y) + 'px,0)';
  }
  function reset() {
    const element = panel.current;
    if (!element) return;
    gesture.current = undefined;
    position.current = undefined;
    element.removeAttribute('data-floating');
    element.removeAttribute('data-dragging');
    element.style.removeProperty('transform');
    savePosition(undefined);
  }
  useEffect(() => {
    const element = panel.current;
    if (!element) return;
    const existing = loadPosition();
    if (existing) {
      element.setAttribute('data-floating', '');
      measure();
      place(existing);
    }
    const reconcile = () => {
      measure();
      if (position.current) {
        place(position.current);
        savePosition(position.current);
      }
    };
    const observer = new ResizeObserver(reconcile);
    observer.observe(element);
    window.addEventListener('resize', reconcile);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', reconcile);
    };
  }, []);
  function start(event: PointerEvent<HTMLSpanElement>) {
    if (event.button !== 0 || !event.isPrimary) return;
    const element = panel.current;
    if (!element) return;
    const rect = element.getBoundingClientRect();
    element.setAttribute('data-floating', '');
    measure();
    place({ x: rect.left, y: rect.top });
    gesture.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      origin: position.current ?? { x: rect.left, y: rect.top },
    };
    element.setAttribute('data-dragging', '');
    event.currentTarget.setPointerCapture(event.pointerId);
    event.preventDefault();
  }
  function move(event: PointerEvent<HTMLSpanElement>) {
    const drag = gesture.current;
    if (drag?.pointerId !== event.pointerId) return;
    place({
      x: drag.origin.x + event.clientX - drag.startX,
      y: drag.origin.y + event.clientY - drag.startY,
    });
  }
  function end(event: PointerEvent<HTMLSpanElement>) {
    if (gesture.current?.pointerId !== event.pointerId) return;
    gesture.current = undefined;
    panel.current?.removeAttribute('data-dragging');
    savePosition(position.current);
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
  }
  function keyboard(event: KeyboardEvent<HTMLSpanElement>) {
    if (event.key === 'Home' || event.key === 'Escape') {
      event.preventDefault();
      reset();
      return;
    }
    const deltas: Record<string, readonly [number, number]> = {
      ArrowLeft: [-16, 0],
      ArrowRight: [16, 0],
      ArrowUp: [0, -16],
      ArrowDown: [0, 16],
    };
    const delta = deltas[event.key];
    if (!delta) return;
    event.preventDefault();
    const rect = panel.current?.getBoundingClientRect();
    if (!rect) return;
    measure();
    place({ x: rect.left + delta[0], y: rect.top + delta[1] });
    savePosition(position.current);
  }
  return { panel, start, move, end, reset, keyboard };
}
