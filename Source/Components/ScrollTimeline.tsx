import { useEffect, useRef, useSyncExternalStore } from 'react';

const desktopQuery = '(min-width: 1000px)';

function subscribeDesktop(notify: () => void) {
  const view = window.matchMedia(desktopQuery);
  view.addEventListener('change', notify);
  return () => {
    view.removeEventListener('change', notify);
  };
}

function isDesktop() {
  return window.matchMedia(desktopQuery).matches;
}

function serverDesktop() {
  return false;
}

function DesktopTimeline() {
  const nav = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const element = nav.current;
    if (!element) return;
    let cancelled = false;
    let detach: (() => void) | undefined;
    void import('./ScrollTimelineController.ts').then(({ attachScrollTimeline }) => {
      if (!cancelled) detach = attachScrollTimeline(element);
    });
    return () => {
      cancelled = true;
      detach?.();
    };
  }, []);
  return <nav className="scroll-timeline" aria-label="Разделы страницы" ref={nav} />;
}

export function ScrollTimeline() {
  const enabled = useSyncExternalStore(subscribeDesktop, isDesktop, serverDesktop);
  return enabled ? <DesktopTimeline /> : null;
}
