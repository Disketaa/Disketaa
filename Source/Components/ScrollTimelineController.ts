import '../Styles/ScrollTimeline.css';
import { pixelBlockToken } from './PixelCornerGeometry.ts';

import { getIconUrl } from './IconAssets.ts';

type Entry = {
  element: HTMLElement;
  id: string;
  label: string;
  icon: string | undefined;
  link: HTMLAnchorElement;
  content: HTMLSpanElement;
  text: HTMLSpanElement;
  start: number;
};

function discover(main: HTMLElement) {
  return Array.from(main.children).flatMap((element) => {
    if (!(element instanceof HTMLElement) || !element.matches('section')) return [];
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
      getIconUrl(hero ? 'Intro' : id === 'work' ? 'Index' : id) ??
      getIconUrl(label ?? '');
    return id && label ? [{ element, id, label, icon }] : [];
  });
}

function createEntry(item: ReturnType<typeof discover>[number]): Entry {
  const link = document.createElement('a');
  link.className = 'scroll-timeline-segment motion-color';
  link.href = '#' + encodeURIComponent(item.id);
  link.dataset.project = item.id;
  link.title = item.label;
  link.setAttribute('aria-label', item.label);
  const content = document.createElement('span');
  content.className = 'scroll-timeline-content pixel-plate pixel-corner-mask-1 motion-color';
  content.style.setProperty('--pixel-corner-block', pixelBlockToken(2));
  content.style.setProperty('--pixel-corner-block-right', 'var(--pixel-corner-cut-none)');
  link.append(content);
  const text = document.createElement('span');
  text.className = 'scroll-timeline-label pixel-text';
  text.textContent = item.label;
  content.append(text);
  if (item.icon) {
    const iconElement = document.createElement('span');
    iconElement.className = 'scroll-timeline-icon pixel-icon';
    iconElement.setAttribute('aria-hidden', 'true');
    iconElement.style.maskImage = 'url(' + JSON.stringify(item.icon) + ')';
    content.append(iconElement);
  }
  return {
    ...item,
    link,
    content,
    text,
    start: 0,
  };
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
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const style = getComputedStyle(page);
  const pulseDistance = style.getPropertyValue('--spacing-unit').trim();
  const duration = style.getPropertyValue('--motion-duration-fast').trim();
  const pulseDuration = Number.parseFloat(duration) * (duration.endsWith('ms') ? 1 : 1000);
  const pulses = new Map<HTMLSpanElement, Animation>();
  let entries: Entry[] = [];
  let active = -1;
  let pendingId: string | null = null;
  let settledPosition: number | null = null;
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
    const retained = new Set(entries.map((entry) => entry.content));
    for (const [content, animation] of pulses) {
      if (!retained.has(content)) {
        animation.cancel();
        pulses.delete(content);
      }
    }
    nav.replaceChildren(...entries.map((entry) => entry.link));
    active = -1;
  }

  function fitLabels() {
    const first = entries[0];
    if (!first) return;
    const gap = Number.parseFloat(style.getPropertyValue('--spacing-2')) || 0;
    const compactGap = Number.parseFloat(style.getPropertyValue('--spacing-unit')) || 0;
    const labelHeights = entries.map((entry) => entry.text.scrollHeight).sort((a, b) => a - b);
    const chrome = entries.map((entry) => {
      const contentStyle = getComputedStyle(entry.content);
      const icon = entry.content.querySelector<HTMLElement>('.scroll-timeline-icon');
      const padding =
        Number.parseFloat(contentStyle.paddingTop) + Number.parseFloat(contentStyle.paddingBottom);
      return padding + (icon ? icon.offsetHeight + gap : 0);
    });
    const available =
      nav.clientHeight - gap * (entries.length - 1) - chrome.reduce((a, b) => a + b, 0);
    // Water-fill: leave shorter labels intact and cap only the labels that need shrinking.
    let remaining = Math.max(0, available);
    let cap = remaining / entries.length;
    for (let i = 0; i < labelHeights.length; i++) {
      const natural = labelHeights[i] ?? 0;
      if (natural > cap) break;
      remaining -= natural;
      const count = labelHeights.length - i - 1;
      if (count > 0) cap = remaining / count;
      else cap = natural;
    }
    const minimumReadable = Number.parseFloat(getComputedStyle(first.text).fontSize) * 2;
    const iconOnly = cap < minimumReadable;
    nav.style.setProperty('--timeline-label-max', String(Math.floor(Math.max(0, cap))) + 'px');
    for (const entry of entries)
      entry.link.toggleAttribute('data-icon-only', iconOnly && !!entry.icon);
    const iconMinimum = chrome.reduce((a, b) => a + b - gap, 0) + gap * (entries.length - 1);
    nav.toggleAttribute(
      'data-compact-gap',
      iconOnly && iconMinimum > nav.clientHeight && compactGap < gap,
    );
  }

  function measure() {
    fitLabels();
    const height = page.scrollHeight;
    maxScroll = Math.max(0, height - page.clientHeight);
    const padding = Number.parseFloat(getComputedStyle(page).scrollPaddingTop) || 0;
    const y = window.scrollY;
    entries.forEach((entry, index) => {
      const top = index === 0 ? 0 : entry.element.getBoundingClientRect().top + y;
      entry.start = Math.max(0, Math.min(maxScroll, top - padding));
    });
  }

  function pulse(entry: Entry) {
    const content = entry.content;
    for (const [other, animation] of pulses) {
      if (other !== content) {
        animation.cancel();
        pulses.delete(other);
      }
    }
    const previous = pulses.get(content);
    if (
      motion.matches ||
      !pulseDistance ||
      !(pulseDuration > 0) ||
      typeof content.animate !== 'function'
    ) {
      previous?.cancel();
      pulses.delete(content);
      return;
    }
    // A rapid repeat starts from the actual transform; each tab owns at most one impulse.
    const from = previous ? getComputedStyle(content).transform : 'translateX(0)';
    previous?.cancel();
    const animation = content.animate(
      [
        { transform: from },
        { transform: `translateX(${pulseDistance})`, offset: 0.4 },
        { transform: 'translateX(0)' },
      ],
      { duration: pulseDuration, easing: 'ease-out' },
    );
    pulses.set(content, animation);
    animation.onfinish = () => {
      if (pulses.get(content) === animation) pulses.delete(content);
    };
  }

  function setActive(next: number) {
    if (active === next) return;
    entries[active]?.link.removeAttribute('aria-current');
    const current = entries[next];
    current?.link.setAttribute('aria-current', 'location');
    active = next;
    if (current) pulse(current);
  }

  function cancelPending() {
    if (pendingId === null) return;
    pendingId = null;
    settledPosition = null;
    schedule();
  }

  function selectNavigation(event: MouseEvent) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    const link =
      event.target instanceof Element ? event.target.closest('a.scroll-timeline-segment') : null;
    const index = entries.findIndex((entry) => entry.link === link);
    const entry = entries[index];
    if (!entry) return;
    // Keep native hash navigation, but announce and highlight its destination immediately.
    pendingId = entry.id;
    settledPosition = Math.abs(window.scrollY - entry.start) <= 1 ? window.scrollY : null;
    if (active === index) pulse(entry);
    else setActive(index);
    schedule();
  }

  function cancelOnScrollKey(event: KeyboardEvent) {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key))
      cancelPending();
  }

  function cancelOnPointer(event: Event) {
    // A second tab's pointerdown must not expose the old in-between scroll position.
    if (!(event.target instanceof Node) || !nav.contains(event.target)) cancelPending();
  }

  function markNavigationSettled() {
    if (pendingId === null) return;
    const target = entries.find((entry) => entry.id === pendingId);
    // An old scrollend can arrive after a newer click. Only accept the current destination.
    if (target && Math.abs(window.scrollY - target.start) <= 1) settledPosition = window.scrollY;
  }

  function cancelOnHashChange() {
    if (pendingId !== null && location.hash !== '#' + encodeURIComponent(pendingId))
      cancelPending();
  }

  function render() {
    if (!entries.length) return;
    const position = Math.max(0, Math.min(maxScroll, window.scrollY));
    if (settledPosition !== null && Math.abs(position - settledPosition) > 1) {
      pendingId = null;
      settledPosition = null;
    }
    if (pendingId !== null) {
      const index = entries.findIndex((entry) => entry.id === pendingId);
      const target = entries[index];
      if (target) {
        setActive(index);
        return;
      }
      pendingId = null;
      settledPosition = null;
    }
    // Native hash scrolling snaps fractional targets to the nearest pixel.
    const next =
      position >= maxScroll && maxScroll > 0
        ? entries.length - 1
        : findActive(entries, position + 0.5);
    setActive(next);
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
  nav.addEventListener('click', selectNavigation);
  document.addEventListener('scrollend', markNavigationSettled);
  window.addEventListener('hashchange', cancelOnHashChange);
  window.addEventListener('wheel', cancelPending, { passive: true });
  window.addEventListener('touchstart', cancelOnPointer, { passive: true });
  window.addEventListener('pointerdown', cancelOnPointer, { passive: true });
  window.addEventListener('keydown', cancelOnScrollKey);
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
    for (const animation of pulses.values()) animation.cancel();
    pulses.clear();
    nav.removeEventListener('click', selectNavigation);
    document.removeEventListener('scrollend', markNavigationSettled);
    window.removeEventListener('hashchange', cancelOnHashChange);
    window.removeEventListener('wheel', cancelPending);
    window.removeEventListener('touchstart', cancelOnPointer);
    window.removeEventListener('pointerdown', cancelOnPointer);
    window.removeEventListener('keydown', cancelOnScrollKey);
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', invalidateLayout);
    main.removeEventListener('load', invalidateLayout, true);
    document.fonts.removeEventListener('loadingdone', invalidateLayout);
    nav.replaceChildren();
  };
}
