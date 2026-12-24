import { useEffect } from 'react';
import type { RefObject } from 'react';
import { observeStepMotion } from './StepMotion.ts';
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

    function sync(nextVisible: boolean, nextRunning: boolean) {
      const wasVisible = visible;
      visible = nextVisible;
      ready = nextRunning;
      const running = ready && !reduced.matches;
      if (running) ensureGeometry();
      // Remove the shared CSS timeline and reset native geometry on viewport exit.
      if (!visible || reduced.matches) diagram.removeAttribute('data-practice-motion');
      else if (running) diagram.setAttribute('data-practice-motion', '');
      diagram.toggleAttribute('data-practice-paused', !running);
      for (const animation of animations) {
        if (running) animation.play();
        else animation.pause();
        if (wasVisible && !visible) animation.currentTime = 0;
      }
    }

    function start() {
      cancel();
      // A breakpoint/reduced-motion change restarts the text and geometry together.
      diagram.removeAttribute('data-practice-motion');
      if (ready) diagram.getBoundingClientRect();

      sync(visible, ready);
    }

    const stop = observeStepMotion(diagram, sync);
    reduced.addEventListener('change', start);
    mobile.addEventListener('change', start);
    // CSS HMR can replace an animation without replacing the native geometry clock.
    // Restart the pair after a hot update so the live design preview stays in phase.
    import.meta.hot?.on('vite:afterUpdate', start);
    start();
    return () => {
      cancel();
      stop();
      reduced.removeEventListener('change', start);
      mobile.removeEventListener('change', start);
      import.meta.hot?.off('vite:afterUpdate', start);
      diagram.removeAttribute('data-practice-motion');
      diagram.removeAttribute('data-practice-paused');
    };
  }, [ref]);
}
