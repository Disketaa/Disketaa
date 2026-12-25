import { observeStepMotion } from './StepMotion.ts';

// Keep the existing CSS animation as the single source of phase. Only seek it
// during a gesture and its short coast; idle motion stays compositor-driven.
export function observeGalleryDrag(
  host: HTMLElement,
  track: HTMLElement,
  slider: HTMLInputElement,
) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 680px)');
  let running = false;
  let frame = 0;
  let sliderPointer: number | undefined;
  let sliderTimer = 0;
  let flow: Animation | undefined;
  let gesture:
    | {
        id: number;
        touch: boolean;
        x: number;
        y: number;
        time: number;
        displacement: number;
        velocity: number;
        animation?: Animation;
        initialTime: number;
        duration: number;
        timePerPixel: number;
      }
    | undefined;

  function getFlow() {
    if (!flow || flow.playState === 'idle') flow = track.getAnimations()[0];
    return flow;
  }
  function refreshSlider() {
    if (!compact.matches || sliderPointer !== undefined) return;
    const progress = getFlow()?.effect?.getComputedTiming().progress;
    if (typeof progress === 'number') slider.valueAsNumber = progress * Number(slider.max);
  }
  const sync = () => {
    track.toggleAttribute(
      'data-gallery-running',
      running && !reduced.matches && !gesture?.animation && !frame && sliderPointer === undefined,
    );
    // The only periodic UI update is the mobile thumb, five times per second
    // while the actual wall is visible. No React renders or geometry reads.
    const showSlider = running && compact.matches && !reduced.matches;
    if (showSlider && !sliderTimer) {
      refreshSlider();
      sliderTimer = window.setInterval(refreshSlider, 200);
    } else if (!showSlider && sliderTimer) {
      clearInterval(sliderTimer);
      sliderTimer = 0;
    }
  };
  const cancel = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    const id = gesture?.id;
    gesture = undefined;
    sliderPointer = undefined;
    host.removeAttribute('data-gallery-dragging');
    if (id !== undefined && host.hasPointerCapture(id)) host.releasePointerCapture(id);
    sync();
  };
  const stop = observeStepMotion(host, (_visible, active) => {
    running = active;
    if (!active) cancel();
    else sync();
  });
  const preferenceChanged = () => {
    if (reduced.matches || !compact.matches) cancel();
    else sync();
  };
  reduced.addEventListener('change', preferenceChanged);
  compact.addEventListener('change', preferenceChanged);

  function seek(animation: Animation, time: number, duration: number) {
    animation.currentTime = ((time % duration) + duration) % duration;
    refreshSlider();
  }
  function sliderDown(event: PointerEvent) {
    if (!running || reduced.matches || event.button !== 0 || !event.isPrimary) return;
    cancel();
    sliderPointer = event.pointerId;
    sync();
  }
  function sliderEnd(event: PointerEvent) {
    if (event.pointerId !== sliderPointer) return;
    sliderPointer = undefined;
    sync();
  }
  function sliderInput() {
    const animation = getFlow();
    const duration = animation?.effect?.getComputedTiming().duration;
    if (!animation || typeof duration !== 'number' || duration <= 0) return;
    cancelAnimationFrame(frame);
    frame = 0;
    seek(animation, (slider.valueAsNumber / Number(slider.max)) * duration, duration);
    sync();
  }
  function down(event: PointerEvent) {
    if (
      !running ||
      reduced.matches ||
      !event.isPrimary ||
      event.button !== 0 ||
      gesture ||
      sliderPointer !== undefined
    )
      return;
    cancelAnimationFrame(frame);
    frame = 0;
    sync();
    gesture = {
      id: event.pointerId,
      touch: event.pointerType === 'touch',
      x: event.clientX,
      y: event.clientY,
      time: event.timeStamp,
      displacement: 0,
      velocity: 0,
      initialTime: 0,
      duration: 0,
      timePerPixel: 0,
    };
  }
  function move(event: PointerEvent) {
    const drag = gesture;
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.animation) {
      if ((drag.touch ? Math.max(Math.abs(dx), Math.abs(dy)) : Math.abs(dy)) < 8) return;
      if (drag.touch && Math.abs(dx) <= Math.abs(dy)) {
        cancel();
        return;
      }
      const animation = getFlow();
      const duration = animation?.effect?.getComputedTiming().duration;
      const period =
        track.firstElementChild instanceof HTMLElement ? track.firstElementChild.offsetHeight : 0;
      if (!animation || typeof duration !== 'number' || duration <= 0 || !period) {
        cancel();
        return;
      }

      drag.animation = animation;
      drag.duration = duration;
      drag.timePerPixel = duration / period;
      drag.initialTime = typeof animation.currentTime === 'number' ? animation.currentTime : 0;
      host.setPointerCapture(event.pointerId);
      host.setAttribute('data-gallery-dragging', '');
      sync();
    }
    const displacement = drag.touch ? dx : dy;
    const delta = event.timeStamp - drag.time;
    if (delta > 0)
      drag.velocity = Math.max(-2, Math.min(2, (displacement - drag.displacement) / delta));
    drag.time = event.timeStamp;
    drag.displacement = displacement;
    seek(drag.animation, drag.initialTime + displacement * drag.timePerPixel, drag.duration);
  }
  function up(event: PointerEvent) {
    const drag = gesture;
    if (drag?.id !== event.pointerId) return;
    const animation = drag.animation;
    const velocity = event.timeStamp - drag.time < 100 ? drag.velocity : 0;
    if (!animation || !running || reduced.matches || Math.abs(velocity) < 0.02) {
      cancel();
      return;
    }
    const start = performance.now();
    const phase = typeof animation.currentTime === 'number' ? animation.currentTime : 0;
    const coast = 450;
    const { timePerPixel, duration } = drag;
    const tick = (now: number) => {
      const elapsed = Math.min(now - start, coast);
      const progress = elapsed / coast;
      const distance =
        elapsed + (velocity * timePerPixel - 1) * coast * (progress - (progress * progress) / 2);
      seek(animation, phase + distance, duration);
      if (elapsed < coast) frame = requestAnimationFrame(tick);
      else {
        frame = 0;
        sync();
      }
    };
    frame = requestAnimationFrame(tick);
    gesture = undefined;
    host.removeAttribute('data-gallery-dragging');
    if (host.hasPointerCapture(event.pointerId)) host.releasePointerCapture(event.pointerId);
    sync();
  }
  function abort(event: PointerEvent) {
    if (event.type === 'lostpointercapture' && event.target !== host) return;
    if (gesture?.id === event.pointerId) cancel();
  }
  function leave(event: PointerEvent) {
    if (gesture?.id === event.pointerId && !gesture.animation) cancel();
  }
  host.addEventListener('pointerdown', down);
  host.addEventListener('pointermove', move);
  host.addEventListener('pointerup', up);
  host.addEventListener('pointercancel', abort);
  host.addEventListener('lostpointercapture', abort);
  host.addEventListener('pointerleave', leave);
  slider.addEventListener('pointerdown', sliderDown);
  slider.addEventListener('input', sliderInput);
  window.addEventListener('pointerup', sliderEnd);
  window.addEventListener('pointercancel', sliderEnd);
  return () => {
    stop();
    running = false;
    cancel();
    reduced.removeEventListener('change', preferenceChanged);
    compact.removeEventListener('change', preferenceChanged);
    host.removeEventListener('pointerdown', down);
    host.removeEventListener('pointermove', move);
    host.removeEventListener('pointerup', up);
    host.removeEventListener('pointercancel', abort);
    host.removeEventListener('lostpointercapture', abort);
    host.removeEventListener('pointerleave', leave);
    slider.removeEventListener('pointerdown', sliderDown);
    slider.removeEventListener('input', sliderInput);
    window.removeEventListener('pointerup', sliderEnd);
    window.removeEventListener('pointercancel', sliderEnd);
  };
}
