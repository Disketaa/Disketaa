import { useEffect } from 'react';
import { createTextAnimationController } from './TextAnimationController.ts';

export function TextAnimations() {
  useEffect(() => {
    const controller = createTextAnimationController();
    let disposed = false;
    // Split only after the actual local fonts have resolved, not their fallback metrics.
    void document.fonts.ready.then(() => {
      if (disposed) return;
      try {
        controller.apply();
      } finally {
        document.documentElement.removeAttribute('data-text-motion-pending');
      }
    });
    return () => {
      disposed = true;
      controller.destroy();
    };
  }, []);
  return null;
}
