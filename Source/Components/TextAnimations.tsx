import { useEffect } from 'react';
import { createTextAnimationController } from './TextAnimationController.ts';
import { startHeadingShelves, startWordmarkMotion } from './WordmarkMotion.ts';
import { startWordmarkDither } from './WordmarkDither.ts';

export function TextAnimations() {
  useEffect(() => {
    const controller = createTextAnimationController();
    let disposed = false;
    let cleanupWordmark: (() => void) | undefined;
    let cleanupHeadings: (() => void) | undefined;
    let cleanupDither: (() => void) | undefined;
    // Split only after the actual local fonts have resolved, not their fallback metrics.
    void document.fonts.ready.then(() => {
      if (disposed) return;
      try {
        cleanupDither = startWordmarkDither();
        if (document.documentElement.hasAttribute('data-text-motion-pending')) {
          cleanupWordmark = startWordmarkMotion();
        }
        cleanupHeadings = startHeadingShelves();
        controller.apply();
      } finally {
        document.documentElement.removeAttribute('data-text-motion-pending');
      }
    });
    return () => {
      disposed = true;
      controller.destroy();
      cleanupWordmark?.();
      cleanupHeadings?.();
      cleanupDither?.();
    };
  }, []);
  return null;
}
