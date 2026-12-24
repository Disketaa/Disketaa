import { useEffect } from 'react';
import { createTextAnimationController } from './TextAnimationController.ts';
import { startWordmarkMotion } from './WordmarkMotion.ts';

export function TextAnimations() {
  useEffect(() => {
    const controller = createTextAnimationController();
    let disposed = false;
    let cleanupWordmark: (() => void) | undefined;
    // Split only after the actual local fonts have resolved, not their fallback metrics.
    void document.fonts.ready.then(() => {
      if (disposed) return;
      try {
        if (document.documentElement.hasAttribute('data-text-motion-pending')) {
          cleanupWordmark = startWordmarkMotion();
        }
        controller.apply();
      } finally {
        document.documentElement.removeAttribute('data-text-motion-pending');
      }
    });
    return () => {
      disposed = true;
      controller.destroy();
      cleanupWordmark?.();
    };
  }, []);
  return null;
}
