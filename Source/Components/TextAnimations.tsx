import { useEffect } from 'react';
import { createTextAnimationController } from './TextAnimationController.ts';
import { startHeadingShelves, startWordmarkMotion } from './WordmarkMotion.ts';
import { startWordmarkDither } from './WordmarkDither.ts';
import { afterPaint, releaseSiteMotion, waitForInitialResources } from './AnimationStartup.ts';

export function TextAnimations() {
  useEffect(() => {
    const controller = createTextAnimationController();
    let disposed = false;
    const isDisposed = () => disposed;
    let cleanupWordmark: (() => void) | undefined;
    let cleanupHeadings: (() => void) | undefined;
    let cleanupDither: (() => void) | undefined;
    // Prepare the expensive resources before releasing the animation clocks.
    void waitForInitialResources()
      .then(async () => {
        if (isDisposed()) return;
        try {
          cleanupDither = startWordmarkDither();
          await afterPaint();
          if (isDisposed()) return;
          if (document.documentElement.hasAttribute('data-text-motion-pending')) {
            cleanupWordmark = startWordmarkMotion();
          }
          cleanupHeadings = startHeadingShelves();
          controller.apply();
        } finally {
          if (!isDisposed()) {
            document.documentElement.removeAttribute('data-text-motion-pending');
            releaseSiteMotion();
          }
        }
      })
      .catch(() => {
        if (!isDisposed()) {
          document.documentElement.removeAttribute('data-text-motion-pending');
          releaseSiteMotion();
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
