import { useEffect } from 'react';
import type { RefObject } from 'react';
import {
  alignHeldStepAnimationTimes,
  alignStepAnimationClocks,
  observeStepMotion,
} from './StepMotion.ts';
import { plateSideFill, projectPlate, quarterYawAt } from './PracticeDiagramGeometry.ts';

// The geometry is shared by all four plates, built once rather than four times.
function createGeometryFrames() {
  const offsets = [
    ...Array.from({ length: 4 }, (_, turn) =>
      Array.from({ length: 60 }, (_, frame) => (turn + frame / 200) / 4),
    ).flat(),
    1,
  ];
  const projections = offsets.map((offset) => ({ offset, ...projectPlate(quarterYawAt(offset)) }));
  const planeFrames = projections.map((frame) => ({
    transform: frame.plane,
    offset: frame.offset,
  }));
  const faceFrames = Array.from({ length: 4 }, (_, index) =>
    projections.map((frame) => {
      const face = frame.faces[index];
      if (!face) return { offset: frame.offset };
      return {
        d: 'path("' + face.path + '")',
        offset: frame.offset,
        opacity: face.opacity,
        fill: plateSideFill(face.tone),
      };
    }),
  );
  return { planeFrames, faceFrames };
}
let geometryFrames: ReturnType<typeof createGeometryFrames> | undefined;

function milliseconds(token: string) {
  return Number.parseFloat(token) * (token.endsWith('ms') ? 1 : 1000);
}

export function usePracticeDiagramMotion(ref: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const current = ref.current;
    if (!current) return;
    const diagram = current;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const mobile = matchMedia('(max-width: 680px)');
    const styles = getComputedStyle(document.documentElement);
    const duration = milliseconds(styles.getPropertyValue('--motion-step-cycle').trim());
    const easing = styles.getPropertyValue('--motion-wordmark-easing').trim() || 'ease-in-out';
    const count = diagram.querySelectorAll('[data-stack-index]').length;
    let visible = false;
    let ready = false;
    let animations: Animation[] = [];
    let clockOrigin: number | undefined;
    let heldTime: number | undefined;
    let clockFrame: number | undefined;
    const stepEffects =
      '.practice-callout, .practice-callout-name, .practice-diagram-layer, [data-practice-impact]';

    function animate(element: Element, frames: Keyframe[], delay: number, cycle = duration) {
      const animation = element.animate(frames, {
        duration: cycle,
        delay,
        iterations: Infinity,
        fill: 'both',
        easing: 'linear',
      });
      animation.pause();
      animation.currentTime = 0;
      animations.push(animation);
    }

    function cancel() {
      for (const animation of animations) animation.cancel();
      animations = [];
    }

    function ensureGeometry() {
      if (animations.length === 0 && !mobile.matches && Number.isFinite(duration) && duration > 0) {
        const { planeFrames, faceFrames } = (geometryFrames ??= createGeometryFrames());
        const rest = '0 0px';
        const shiftFrames = [
          { translate: rest, offset: 0, easing },
          { translate: '0 10px', offset: 0.13, easing },
          { translate: '0 -0.5px', offset: 0.267, easing },
          { translate: rest, offset: 0.295 },
          { translate: rest, offset: 1 },
        ];
        for (const layer of diagram.querySelectorAll<SVGGElement>('[data-stack-index]')) {
          const delay = (Number(layer.dataset.stackIndex) * duration) / count;
          for (const body of layer.querySelectorAll('.practice-layer-body'))
            animate(body, shiftFrames, delay);
          for (const face of layer.querySelectorAll<SVGPathElement>('[data-stack-face]')) {
            const frames = faceFrames[Number(face.dataset.stackFace)];
            if (frames) animate(face, frames, delay, duration * count);
          }
          for (const plane of layer.querySelectorAll('.practice-layer-plane'))
            animate(plane, planeFrames, delay, duration * count);
        }
      }
    }

    function getStepCssAnimations() {
      return diagram.getAnimations({ subtree: true }).filter((animation) => {
        const effect = animation.effect;
        return (
          'animationName' in animation &&
          effect instanceof KeyframeEffect &&
          effect.target instanceof Element &&
          effect.target.matches(stepEffects)
        );
      });
    }

    // CSS can recreate individual animations independently of the WAAPI geometry
    // (for example after a live style change). Use the existing native document-
    // timeline origin, not elapsed wall time, for every effect in this diagram.
    function syncClocks() {
      clockFrame = undefined;
      if (!ready || reduced.matches) return;
      const css = getStepCssAnimations();
      clockOrigin = alignStepAnimationClocks(animations, css, clockOrigin);
    }

    function scheduleClockSync() {
      if (ready && !reduced.matches && clockFrame === undefined)
        clockFrame = requestAnimationFrame(syncClocks);
    }

    function clearClock() {
      if (clockFrame !== undefined) cancelAnimationFrame(clockFrame);
      clockFrame = undefined;
      clockOrigin = undefined;
    }

    function onAnimationStart(event: AnimationEvent) {
      // The delegated event only schedules a single comparison; normal delayed
      // starts keep their original delay and do not restart an aligned clock.
      if (event.target instanceof Element && event.target.matches(stepEffects)) scheduleClockSync();
    }

    function sync(nextVisible: boolean, nextRunning: boolean) {
      const wasVisible = visible;
      const wasRunning = ready && !reduced.matches;
      if (wasRunning && !nextRunning && nextVisible) {
        const elapsed = (animations[0] ?? getStepCssAnimations()[0])?.currentTime;
        heldTime = typeof elapsed === 'number' ? elapsed : undefined;
      }
      visible = nextVisible;
      ready = nextRunning;
      const running = ready && !reduced.matches;
      if (running) {
        ensureGeometry();
        if (!wasRunning && wasVisible && visible) {
          // Recreated CSS may be paused at zero. Align its held elapsed time
          // before the CSS and WAAPI effects resume together.
          alignHeldStepAnimationTimes(animations, getStepCssAnimations(), heldTime);
          heldTime = undefined;
        }
      }
      if (!visible) heldTime = undefined;
      // Remove the shared CSS timeline and reset native geometry on viewport exit.
      if (!visible || reduced.matches) diagram.removeAttribute('data-practice-motion');
      else if (running) diagram.setAttribute('data-practice-motion', '');
      diagram.toggleAttribute('data-practice-paused', !running);
      for (const animation of animations) {
        if (running) animation.play();
        else animation.pause();
        if (wasVisible && !visible) animation.currentTime = 0;
      }
      if (running) scheduleClockSync();
      else clearClock();
    }

    function start() {
      heldTime = undefined;
      clearClock();
      cancel();
      // A breakpoint/reduced-motion change restarts the text and geometry together.
      diagram.removeAttribute('data-practice-motion');
      if (ready) diagram.getBoundingClientRect();

      sync(visible, ready);
    }

    diagram.addEventListener('animationstart', onAnimationStart);
    const stop = observeStepMotion(diagram, sync);
    reduced.addEventListener('change', start);
    mobile.addEventListener('change', start);
    // CSS HMR can replace an animation without replacing the native geometry clock.
    // Restart the pair after a hot update so the live design preview stays in phase.
    import.meta.hot?.on('vite:afterUpdate', start);
    start();
    return () => {
      clearClock();
      cancel();
      stop();
      diagram.removeEventListener('animationstart', onAnimationStart);
      reduced.removeEventListener('change', start);
      mobile.removeEventListener('change', start);
      import.meta.hot?.off('vite:afterUpdate', start);
      diagram.removeAttribute('data-practice-motion');
      diagram.removeAttribute('data-practice-paused');
    };
  }, [ref]);
}
