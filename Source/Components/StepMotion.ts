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
