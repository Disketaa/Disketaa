const readyAttribute = 'data-site-motion-ready';
const readyEvent = 'disketaa:motion-ready';

export function isSiteMotionReady(): boolean {
  return document.documentElement.hasAttribute(readyAttribute);
}

export function onSiteMotionReady(callback: () => void): () => void {
  if (isSiteMotionReady()) {
    callback();
    return () => undefined;
  }
  document.addEventListener(readyEvent, callback, { once: true });
  return () => {
    document.removeEventListener(readyEvent, callback);
  };
}

export function releaseSiteMotion(): void {
  if (isSiteMotionReady()) return;
  document.documentElement.setAttribute(readyAttribute, '');
  document.dispatchEvent(new Event(readyEvent));
}

export async function waitForInitialResources(): Promise<void> {
  let loaded: (() => void) | undefined;
  let debugLoaded: (() => void) | undefined;
  let timeout = 0;
  try {
    const page =
      document.readyState === 'complete'
        ? Promise.resolve()
        : new Promise<void>((resolve) => {
            loaded = () => {
              resolve();
            };
            window.addEventListener('load', loaded, { once: true });
          });
    const debug = document.documentElement.hasAttribute('data-debug-boot-pending')
      ? new Promise<void>((resolve) => {
          debugLoaded = () => {
            resolve();
          };
          document.addEventListener('disketaa:debug-ready', debugLoaded, { once: true });
        })
      : Promise.resolve();
    await Promise.race([
      Promise.all([page, document.fonts.ready, debug]),
      new Promise<void>((resolve) => {
        timeout = window.setTimeout(resolve, 2200);
      }),
    ]);
  } finally {
    window.clearTimeout(timeout);
    if (loaded) window.removeEventListener('load', loaded);
    if (debugLoaded) document.removeEventListener('disketaa:debug-ready', debugLoaded);
  }
}

export function afterPaint(): Promise<void> {
  return new Promise((resolve) =>
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        resolve();
      });
    }),
  );
}
