type Role = 'pixel' | 'onest';

type Timing = { duration: number; stagger: number; distance: number; blur: number };
type Template = Record<Role, Timing>;

type Unit = { element: HTMLElement; index: number };

type AnimationRecord = {
  element: HTMLElement;
  role: Role;
  timing: Timing;
  originalChildren: Node[];
  generatedChildren: Node[] | null;
  generatedLabel: string | null;
  units: Unit[];
  animations: Animation[];
  timers: number[];
};

const targetSelector = 'main h2.pixel-text, main h3, main p';
const excludedSelector =
  'a, button, summary, nav, .scroll-timeline, figcaption, .mono, .label, .eyebrow, .footer-meta, .skip, svg, video, img, [data-shelves-reveal]';
const maxUnits = 48;
const maxAnimationTime = 1800;

function roleFor(element: HTMLElement): Role {
  const family = getComputedStyle(element).fontFamily;
  return /(?:tinylorder|silkscreen)/i.test(family) ||
    (!family && element.classList.contains('pixel-text'))
    ? 'pixel'
    : 'onest';
}

function milliseconds(value: string): number {
  const normalized = value.trim();
  if (normalized.endsWith('ms')) return Number.parseFloat(normalized);
  if (normalized.endsWith('s')) return Number.parseFloat(normalized) * 1000;
  return 0;
}

function pixels(value: string): number {
  return Number.parseFloat(value) || 0;
}

function readTemplate(): Template {
  const root = getComputedStyle(document.documentElement);
  return {
    pixel: {
      duration: milliseconds(root.getPropertyValue('--motion-text-split-duration')),
      stagger: milliseconds(root.getPropertyValue('--motion-text-split-stagger')),
      distance: pixels(root.getPropertyValue('--spacing-2')),
      blur: 0,
    },
    onest: {
      duration: milliseconds(root.getPropertyValue('--motion-text-blur-duration')),
      stagger: milliseconds(root.getPropertyValue('--motion-text-blur-stagger')),
      distance: pixels(root.getPropertyValue('--spacing-2')),
      blur: pixels(root.getPropertyValue('--motion-text-blur-radius')),
    },
  };
}

function restoreRecord(record: AnimationRecord): void {
  for (const animation of record.animations) animation.cancel();
  for (const timer of record.timers) window.clearTimeout(timer);
  record.animations = [];
  record.timers = [];
  const generated = record.generatedChildren;
  if (generated) {
    const current = Array.from(record.element.childNodes);
    if (
      current.length === generated.length &&
      current.every((node, index) => node === generated[index])
    ) {
      record.element.replaceChildren(...record.originalChildren);
      if (
        record.generatedLabel !== null &&
        record.element.getAttribute('aria-label') === record.generatedLabel
      ) {
        record.element.removeAttribute('aria-label');
      }
    }
  }
}

function makeUnits(element: HTMLElement, role: Role, timing: Timing): Unit[] | null {
  const originalChildren = Array.from(element.childNodes);
  const text = element.textContent;
  const words = text.match(/[^\s]+/gu) ?? [];
  const count = role === 'pixel' ? Array.from(text.replace(/\s/gu, '')).length : words.length;
  if (count === 0 || count > maxUnits) return null;
  const estimated = (count - 1) * timing.stagger + timing.duration;
  if (estimated > maxAnimationTime) return null;

  const units: Unit[] = [];
  const fragment = document.createDocumentFragment();
  let index = 0;
  for (const node of originalChildren) {
    if (node.nodeType !== 3) {
      fragment.append(node.cloneNode(true));
      continue;
    }
    for (const part of (node.textContent ?? '').split(/(\s+)/u)) {
      if (!part) continue;
      if (/^\s+$/u.test(part)) {
        fragment.append(document.createTextNode(part));
        continue;
      }
      if (role === 'pixel') {
        const word = document.createElement('span');
        word.style.display = 'inline-block';
        for (const character of Array.from(part)) {
          const unit = document.createElement('span');
          unit.style.display = 'inline-block';
          unit.textContent = character;
          word.append(unit);
          units.push({ element: unit, index });
          index += 1;
        }
        fragment.append(word);
      } else {
        const unit = document.createElement('span');
        // Blur and opacity work on inline text; inline-block changes line breaking.
        unit.textContent = part;
        fragment.append(unit);
        units.push({ element: unit, index });
        index += 1;
      }
    }
  }
  element.replaceChildren(fragment);
  return units;
}

function createRecord(element: HTMLElement, role: Role, timing: Timing): AnimationRecord | null {
  const originalChildren = Array.from(element.childNodes);
  const originalText = element.textContent;
  if (!originalText.trim()) return null;
  const complex = Array.from(element.children).some((child) => child.tagName !== 'BR');
  const record: AnimationRecord = {
    element,
    role,
    timing,
    originalChildren,
    generatedChildren: null,
    generatedLabel: null,
    units: [],
    animations: [],
    timers: [],
  };
  try {
    record.units =
      !complex && originalText.length <= 180
        ? (makeUnits(element, role, timing) ?? [{ element, index: 0 }])
        : [{ element, index: 0 }];
    if (record.units[0]?.element !== element) {
      record.generatedChildren = Array.from(element.childNodes);
      // A heading's accessible name must not become one separated word per glyph.
      if (
        role === 'pixel' &&
        /^H[1-6]$/u.test(element.tagName) &&
        !element.hasAttribute('aria-label') &&
        !element.hasAttribute('aria-labelledby')
      ) {
        record.generatedLabel = originalChildren
          .map((node) => (node.nodeName === 'BR' ? ' ' : node.textContent))
          .join('')
          .replace(/\s+/gu, ' ')
          .trim();
        element.setAttribute('aria-label', record.generatedLabel);
      }
      if (role === 'pixel' && /^H[1-6]$/u.test(element.tagName)) {
        for (const child of element.children) child.setAttribute('aria-hidden', 'true');
      }
    }
    return record;
  } catch {
    restoreRecord(record);
    return null;
  }
}

function keyframes(record: AnimationRecord): Keyframe[] {
  if (record.role === 'pixel') {
    const distance = Math.round(record.timing.distance);
    return [
      { opacity: 0, transform: `translate(0, -${String(distance)}px)` },
      { opacity: 1, transform: 'translate(0, 0)' },
    ];
  }
  return [
    { opacity: 0, filter: `blur(${String(record.timing.blur)}px)` },
    { opacity: 1, filter: 'blur(0px)' },
  ];
}

export type TextAnimationController = {
  apply(): void;
  replay(): void;
  destroy(): void;
};

export function createTextAnimationController(): TextAnimationController {
  const records = new Set<AnimationRecord>();
  let observer: IntersectionObserver | null = null;
  let media: MediaQueryList | null = null;

  function completeRecord(record: AnimationRecord): void {
    if (!records.delete(record)) return;
    restoreRecord(record);
  }

  function startElement(element: HTMLElement, template: Template): void {
    observer?.unobserve(element);
    const role = roleFor(element);
    const timing = template[role];
    if (typeof element.animate !== 'function' || timing.duration <= 0) return;
    const record = createRecord(element, role, timing);
    if (!record) return;
    records.add(record);
    try {
      const easing =
        role === 'pixel'
          ? `steps(${String(Math.max(1, Math.round(timing.distance)))}, end)`
          : 'ease-out';
      const lastIndex = Math.max(0, ...record.units.map((unit) => unit.index));
      const sharedBlur = role === 'onest' && record.units.length > 1;
      // Preserve the per-word reveal but rasterize just one blur layer for the block.
      const frames = sharedBlur ? [{ opacity: 0 }, { opacity: 1 }] : keyframes(record);
      if (sharedBlur) {
        record.animations.push(
          element.animate([{ filter: `blur(${String(timing.blur)}px)` }, { filter: 'blur(0px)' }], {
            duration: lastIndex * timing.stagger + timing.duration,
            easing,
            fill: 'both',
          }),
        );
      }
      for (const unit of record.units) {
        record.animations.push(
          unit.element.animate(frames, {
            duration: timing.duration,
            delay: unit.index * timing.stagger,
            easing,
            fill: 'both',
          }),
        );
      }
      const timer = window.setTimeout(
        () => {
          completeRecord(record);
        },
        lastIndex * timing.stagger + timing.duration + 80,
      );
      record.timers.push(timer);
    } catch {
      completeRecord(record);
    }
  }

  function clearRecords(): void {
    observer?.disconnect();
    observer = null;
    for (const record of records) restoreRecord(record);
    records.clear();
    media?.removeEventListener('change', motionChanged);
    media = null;
  }

  function motionChanged(): void {
    apply();
  }

  function apply(): void {
    clearRecords();
    media = window.matchMedia('(prefers-reduced-motion: reduce)');
    media.addEventListener('change', motionChanged);
    if (media.matches || typeof IntersectionObserver === 'undefined') return;

    const template = readTemplate();
    const elements = Array.from(document.querySelectorAll<HTMLElement>(targetSelector)).filter(
      (element) => !element.closest(excludedSelector),
    );
    // Offscreen text remains native and readable. Split it only when approaching the viewport.
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const element = entry.target as HTMLElement;
          if (entry.isIntersecting) startElement(element, template);
        }
      },
      { threshold: 0.01, rootMargin: '120px 0px 120px 0px' },
    );
    // The initial hero is concealed before hydration. Start it synchronously so
    // removing that gate never reveals the finished text for an intermediate frame.
    const heroPending = document.documentElement.hasAttribute('data-text-motion-pending');
    const initialHero = new Set(
      elements.filter((element) => {
        if (!element.closest('.hero-introduction')) return false;
        const bounds = element.getBoundingClientRect();
        return bounds.bottom >= 0 && bounds.top <= window.innerHeight;
      }),
    );
    for (const element of elements) {
      if (initialHero.has(element)) {
        // If the boot gate expired, leave visible text alone rather than flashing it.
        if (heroPending) startElement(element, template);
      } else {
        observer.observe(element);
      }
    }
  }

  return {
    apply,
    replay: apply,
    destroy() {
      clearRecords();
    },
  };
}
