import { Projects } from '../Content/Portfolio.ts';
import { ContactChannels } from '../Content/Contact.ts';
import { onSiteMotionReady } from './AnimationStartup.ts';

const websiteId = 'f8e5fefd-0f64-465c-ada2-aac286de953b';
const hostname = 'disketaa.github.io';
const path = '/Portfolio/';
type EventData = Record<string, string | number>;
type Tracker = { track: (payload: (base: Record<string, unknown>) => object) => unknown };
type FontPrankAction = 'shown' | 'changed' | 'restored' | 'dismissed';
const pendingFontPrank = new Set<FontPrankAction>();
let sendFontPrank: ((action: FontPrankAction) => void) | undefined;

export function recordFontPrank(action: FontPrankAction) {
  if (
    !import.meta.env.PROD ||
    document.hidden ||
    !analyticsAllowed(new URL(window.location.href), optedOut(), privacySignal())
  )
    return;
  if (sendFontPrank) sendFontPrank(action);
  else pendingFontPrank.add(action);
}

export function analyticsAllowed(url: URL, optedOut: boolean, privacySignal: boolean) {
  return (
    url.protocol === 'https:' &&
    url.hostname === hostname &&
    (url.pathname === path || url.pathname === path + 'index.html') &&
    !url.searchParams.has('debug') &&
    url.searchParams.get('analytics') !== 'off' &&
    !optedOut &&
    !privacySignal
  );
}

export function analyticsLocation(url: URL, referrer: string) {
  const campaign = new URLSearchParams();
  for (const key of ['utm_source', 'utm_medium', 'utm_campaign']) {
    const value = url.searchParams.get(key);
    if (value && /^[a-z0-9._-]{1,80}$/iu.test(value)) campaign.set(key, value);
  }
  let source = '';
  try {
    const origin = new URL(referrer);
    if (origin.protocol === 'https:' || origin.protocol === 'http:') source = origin.origin;
  } catch {
    // Direct visits have no referrer.
  }
  return { url: path + (campaign.size ? '?' + campaign.toString() : ''), referrer: source };
}

function privacySignal() {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  return nav.doNotTrack === '1' || nav.globalPrivacyControl === true;
}

function optedOut() {
  try {
    return Boolean(localStorage.getItem('umami.disabled'));
  } catch {
    return false;
  }
}

function collect(tracker: Tracker, initialUrl: URL) {
  const location = analyticsLocation(initialUrl, document.referrer);
  const once = new Set<string>();
  const cases = new Set(Projects.map(({ id }) => id));
  const channels = new Set<string>(ContactChannels.map(({ id }) => id));

  function send(name?: string, data?: EventData) {
    if (
      document.hidden ||
      !analyticsAllowed(new URL(window.location.href), optedOut(), privacySignal())
    )
      return;
    try {
      void Promise.resolve(
        tracker.track((base) => ({ ...base, ...location, ...(name ? { name, data } : {}) })),
      ).catch(() => undefined);
    } catch {
      // Analytics cannot interfere with the portfolio.
    }
  }

  function sendOnce(key: string, name: string, data: EventData) {
    if (once.has(key) || document.hidden) return;
    once.add(key);
    send(name, data);
  }

  if (document.hidden) {
    const firstView = () => {
      if (!document.hidden) {
        document.removeEventListener('visibilitychange', firstView);
        send();
      }
    };
    document.addEventListener('visibilitychange', firstView);
  } else send();
  sendFontPrank = (action) => {
    sendOnce('font-prank:' + action, 'font_prank', { action });
  };
  for (const action of pendingFontPrank) sendFontPrank(action);
  pendingFontPrank.clear();
  const seen = new Map<Element, number>();
  const visible = new Set<Element>();
  const observeCase = (element: Element) => {
    if (document.hidden || seen.has(element)) return;
    const timer = window.setTimeout(() => {
      seen.delete(element);
      const id = element.closest('.chapter')?.id;
      if (id && visible.has(element) && cases.has(id) && !document.hidden) {
        sendOnce('case:' + id, 'case_view', { case: id });
        observer.unobserve(element);
        visible.delete(element);
      }
    }, 750);
    seen.set(element, timer);
  };
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
          visible.add(entry.target);
          observeCase(entry.target);
        } else {
          visible.delete(entry.target);
          clearTimeout(seen.get(entry.target));
          seen.delete(entry.target);
        }
      }
    },
    { threshold: 0.5 },
  );
  for (const id of cases) {
    const title = document.getElementById(id)?.querySelector('h2');
    if (title) observer.observe(title);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      for (const timer of seen.values()) clearTimeout(timer);
      seen.clear();
    } else {
      for (const element of visible) observeCase(element);
    }
  });

  // One bounded, passive update after scrolling; never track individual positions.
  const milestones = [25, 50, 75, 100];
  let pending = 0;
  function depth() {
    pending = 0;
    if (document.hidden) return;
    const total = document.documentElement.scrollHeight;
    const bottom = window.scrollY + window.innerHeight;
    while (milestones.length && bottom >= (total * (milestones[0] ?? 100)) / 100 - 2) {
      const percent = milestones.shift();
      if (percent !== undefined) send('scroll_depth', { percent });
    }
    if (!milestones.length) window.removeEventListener('scroll', scroll);
  }
  function scroll() {
    if (!pending && !document.hidden) pending = window.setTimeout(depth, 180);
  }
  window.addEventListener('scroll', scroll, { passive: true });

  document.addEventListener(
    'click',
    (event) => {
      if (!(event.target instanceof Element)) return;
      const contact = event.target.closest<HTMLAnchorElement>('a[data-analytics-contact]');
      const channel = contact?.dataset.analyticsContact;
      if (channel && channels.has(channel)) send('contact_click', { channel });
    },
    { capture: true },
  );

  function video(event: Event) {
    if (!(event.target instanceof HTMLVideoElement)) return;
    const chapter = event.target.closest<HTMLElement>('.chapter');
    if (!chapter || !cases.has(chapter.id)) return;
    const index = Array.from(chapter.querySelectorAll('video')).indexOf(event.target) + 1;
    const name = event.type === 'ended' ? 'video_finish' : 'video_play';
    sendOnce(name + ':' + chapter.id + ':' + String(index), name, {
      case: chapter.id,
      video: index,
    });
  }
  document.addEventListener('play', video, true);
  document.addEventListener('ended', video, true);
}

export function startAnalytics() {
  const url = new URL(window.location.href);
  if (
    url.protocol === 'https:' &&
    url.hostname === hostname &&
    url.searchParams.get('analytics') === 'off'
  ) {
    try {
      localStorage.setItem('umami.disabled', '1');
    } catch {
      // The opt-out URL still suppresses this visit.
    }
  }
  if (!analyticsAllowed(url, optedOut(), privacySignal())) return;
  onSiteMotionReady(() => {
    if (!analyticsAllowed(new URL(window.location.href), optedOut(), privacySignal())) return;
    const script = document.createElement('script');
    script.src = 'https://cloud.umami.is/script.js';
    script.defer = true;
    script.async = true;
    script.dataset.websiteId = websiteId;
    script.dataset.domains = hostname;
    script.dataset.autoTrack = 'false';
    script.dataset.doNotTrack = 'true';
    script.dataset.excludeSearch = 'true';
    script.dataset.excludeHash = 'true';
    script.addEventListener(
      'load',
      () => {
        const tracker = (window as Window & { umami?: Tracker }).umami;
        if (tracker) collect(tracker, url);
      },
      { once: true },
    );
    document.head.append(script);
  });
}
