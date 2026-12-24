import '../Styles/ScrollTimeline.css';

const iconFiles = import.meta.glob<string>('../Assets/Icons/*.svg', {
  eager: true,
  import: 'default',
  query: '?url',
});
const icons = new Map(
  Object.entries(iconFiles).map(([path, url]) => [
    normalizeIconName(
      path
        .split('/')
        .pop()
        ?.replace(/\.svg$/i, '') ?? '',
    ),
    url,
  ]),
);

function normalizeIconName(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '');
}

type Entry = {
  element: HTMLElement;
  id: string;
  label: string;
  icon: string | undefined;
  link: HTMLAnchorElement;
  text: HTMLSpanElement;
  iconElement: HTMLSpanElement | undefined;
  start: number;
};

function discover(main: HTMLElement) {
  return Array.from(main.children).flatMap((element) => {
    if (!(element instanceof HTMLElement) || !element.matches('section, footer')) return [];
    const hero = element.classList.contains('hero');
    const id = hero ? main.id : element.id;
    const label = [
      element.dataset.timelineLabel,
      element.getAttribute('aria-label'),
      element.querySelector('h2, h1')?.textContent.trim(),
      id,
    ].find(Boolean);
    const icon =
      element.dataset.timelineIcon ??
      icons.get(normalizeIconName(hero ? 'Intro' : id)) ??
      icons.get(normalizeIconName(label ?? ''));
    return id && label ? [{ element, id, label, icon }] : [];
  });
}

function createEntry(item: ReturnType<typeof discover>[number]): Entry {
  const link = document.createElement('a');
  link.className = 'scroll-timeline-segment motion-color';
  link.href = '#' + encodeURIComponent(item.id);
  link.title = item.label;
  link.setAttribute('aria-label', item.label);
  const content = document.createElement('span');
  content.className = 'scroll-timeline-content';
  link.append(content);
  const text = document.createElement('span');
  text.className = 'scroll-timeline-label';
  text.textContent = item.label;
  content.append(text);
  let iconElement: HTMLSpanElement | undefined;
  if (item.icon) {
    iconElement = document.createElement('span');
    iconElement.className = 'scroll-timeline-icon';
    iconElement.setAttribute('aria-hidden', 'true');
    iconElement.style.maskImage = 'url(' + JSON.stringify(item.icon) + ')';
    content.append(iconElement);
  }
  return { ...item, link, text, iconElement, start: 0 };
}

function compact(label: string) {
  const words = label.trim().split(/\s+/);
  return words.length > 1
    ? words
        .map((word) => word.slice(0, 1))
        .join('')
        .toUpperCase()
    : label.slice(0, 3).toUpperCase();
}

function findActive(entries: readonly Entry[], position: number) {
  let low = 0;
  let high = entries.length;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    const entry = entries[mid];
    if (entry && entry.start <= position) low = mid + 1;
    else high = mid;
  }
  return Math.max(0, low - 1);
}

export function attachScrollTimeline(nav: HTMLElement): () => void {
  const found = document.querySelector<HTMLElement>('main.frame');
  if (!found) return () => undefined;
  const main = found;
  const page = document.documentElement;
  let entries: Entry[] = [];
  let active = -1;
  let raf = 0;
  let structureDirty = true;
  let layoutDirty = true;
  let maxScroll = 0;
  let disposed = false;

  function schedule() {
    if (!disposed && !raf) raf = requestAnimationFrame(update);
  }

  function invalidateLayout() {
    layoutDirty = true;
    schedule();
  }

  const resize = new ResizeObserver(invalidateLayout);
  resize.observe(main);
  resize.observe(nav);

  function reconcile() {
    const discovered = discover(main);
    if (
      discovered.length === entries.length &&
      discovered.every((item, index) => {
        const previous = entries[index];
        return (
          previous?.element === item.element &&
          previous.id === item.id &&
          previous.label === item.label &&
          previous.icon === item.icon
        );
      })
    )
      return;

    entries.forEach((entry) => {
      resize.unobserve(entry.element);
    });
    const previous = new Map(entries.map((entry) => [entry.element, entry]));
    entries = discovered.map((item) => {
      const existing = previous.get(item.element);
      return existing?.label === item.label &&
        existing.id === item.id &&
        existing.icon === item.icon
        ? existing
        : createEntry(item);
    });
    entries.forEach((entry) => {
      entry.link.removeAttribute('aria-current');
      resize.observe(entry.element);
    });
    nav.replaceChildren(...entries.map((entry) => entry.link));
    active = -1;
  }

  function measure() {
    const height = page.scrollHeight;
    maxScroll = Math.max(0, height - page.clientHeight);
    const padding = Number.parseFloat(getComputedStyle(page).scrollPaddingTop) || 0;
    const y = window.scrollY;
    const tops = entries.map((entry, index) =>
      index === 0 ? 0 : entry.element.getBoundingClientRect().top + y,
    );
    entries.forEach((entry, index) => {
      const top = tops[index] ?? 0;
      const next = tops[index + 1] ?? height;
      entry.start = Math.max(0, Math.min(maxScroll, top - padding));
      entry.link.style.flexGrow = String(Math.max(1, next - top));
      entry.text.textContent = entry.label;
      if (entry.iconElement) entry.iconElement.hidden = false;
      delete entry.link.dataset.timelineCompact;
    });
    // These measurements run only after layout/content changes, never during scrolling.
    const short = entries.map(
      (entry) =>
        entry.text.scrollHeight > Math.min(entry.text.clientHeight, entry.link.clientHeight),
    );
    entries.forEach((entry, index) => {
      if (short[index]) {
        entry.text.textContent = compact(entry.label);
        entry.link.dataset.timelineCompact = 'true';
      }
      entry.link.removeAttribute('aria-current');
    });
    // Try a single readable initial before giving up an existing icon.
    const tiny = entries.map(
      (entry) => entry.iconElement && entry.text.scrollHeight > entry.text.clientHeight,
    );
    entries.forEach((entry, index) => {
      if (tiny[index]) entry.text.textContent = entry.label.trim().slice(0, 1).toUpperCase();
    });
    // Re-check compact labels against the remaining slot; hide only an icon that
    // cannot coexist with readable text, without changing proportional layout.
    const hideIcon = entries.map(
      (entry) => entry.iconElement && entry.text.scrollHeight > entry.text.clientHeight,
    );
    entries.forEach((entry, index) => {
      if (entry.iconElement && hideIcon[index]) entry.iconElement.hidden = true;
    });
    active = -1;
  }

  function render() {
    if (!entries.length) return;
    const position = Math.max(0, Math.min(maxScroll, window.scrollY));
    // Native hash scrolling snaps fractional targets to the nearest pixel.
    const next =
      position >= maxScroll && maxScroll > 0
        ? entries.length - 1
        : findActive(entries, position + 0.5);
    if (active !== next) {
      entries[active]?.link.removeAttribute('aria-current');
      entries[next]?.link.setAttribute('aria-current', 'location');
      active = next;
    }
  }

  function update() {
    raf = 0;
    if (structureDirty) {
      reconcile();
      structureDirty = false;
      layoutDirty = true;
    }
    if (layoutDirty) {
      measure();
      layoutDirty = false;
    }
    render();
  }

  const mutation = new MutationObserver(() => {
    structureDirty = true;
    invalidateLayout();
  });
  mutation.observe(main, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['id', 'aria-label', 'data-timeline-label', 'data-timeline-icon'],
  });
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', invalidateLayout, { passive: true });
  main.addEventListener('load', invalidateLayout, true);
  document.fonts.addEventListener('loadingdone', invalidateLayout);
  schedule();

  return () => {
    disposed = true;
    if (raf) cancelAnimationFrame(raf);
    resize.disconnect();
    mutation.disconnect();
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', invalidateLayout);
    main.removeEventListener('load', invalidateLayout, true);
    document.fonts.removeEventListener('loadingdone', invalidateLayout);
    nav.replaceChildren();
  };
}
