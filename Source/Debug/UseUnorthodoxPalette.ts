import { useState } from 'react';
import { colorTokens, normalizeColor } from './ColorTokens.ts';

const key = 'disketaa:unorthodox-color';
const defaultColor = '#f9f1dc';
const previousDefault = '#ffebb3';

const tones = [
  '--color-tone-red',
  '--color-tone-orange',
  '--color-tone-yellow',
  '--color-tone-green',
  '--color-tone-teal',
  '--color-tone-blue',
  '--color-tone-violet',
] as const;

export const caseColorNames = [
  ...colorTokens.map(({ name }) => name).filter((name) => name !== '--color-mask-opaque'),
  '--color-surface-subtle',
  '--color-section-caption',
  ...tones,
] as const;
type CaseColor = (typeof caseColorNames)[number];
type CaseColorValues = Record<CaseColor, string>;
type CaseColorSelection = Partial<CaseColorValues>;

function initialColor(): string {
  try {
    const saved = normalizeColor(localStorage.getItem(key) ?? defaultColor);
    return saved === previousDefault ? defaultColor : saved;
  } catch {
    return defaultColor;
  }
}

function luminance(hex: string): number {
  const channel = (index: number) => {
    const value = Number.parseInt(hex.slice(index, index + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

function contrast(left: string, right: string): number {
  const a = luminance(left) + 0.05;
  const b = luminance(right) + 0.05;
  return Math.max(a, b) / Math.min(a, b);
}

function mix(a: string, b: string, amount: number): string {
  return (
    '#' +
    [1, 3, 5]
      .map((index) => {
        const source = Number.parseInt(a.slice(index, index + 2), 16);
        const target = Number.parseInt(b.slice(index, index + 2), 16);
        return Math.round(source + (target - source) * amount)
          .toString(16)
          .padStart(2, '0');
      })
      .join('')
  );
}

function ensureContrast(value: string, backgrounds: string[], text: string): string {
  for (let step = 0; step < 10; step++) {
    const candidate = mix(value, text, step / 10);
    if (backgrounds.every((background) => contrast(background, candidate) >= 4.5)) {
      return candidate;
    }
  }
  return text;
}

export function previewColors(color: string, baseline: CaseColorValues) {
  const ink = '#212121';
  const cream = baseline['--color-foreground'];
  const targetLight = contrast(color, ink) > contrast(color, cream);
  const background = color;
  const surface = targetLight ? mix(color, ink, 0.08) : baseline['--color-surface-subtle'];
  const media = targetLight ? mix(color, ink, 0.14) : baseline['--color-media-placeholder'];
  const divider = targetLight ? mix(color, ink, 0.2) : baseline['--color-divider'];
  const paperBackground = mix(color, '#000000', 0.045);
  const backgrounds = [background, paperBackground, surface, media, divider];
  const minimum = (value: string) => Math.min(...backgrounds.map((bg) => contrast(bg, value)));
  const fallback = minimum(ink) > minimum(cream) ? ink : cream;
  const text =
    minimum(fallback) >= 4.5
      ? fallback
      : minimum('#000000') > minimum('#ffffff')
        ? '#000000'
        : '#ffffff';
  const light = luminance(text) < luminance(background);
  const readable = (value: string) => ensureContrast(value, backgrounds, text);
  const roles: CaseColorSelection = {
    '--color-background': background,
    '--color-foreground': text,
    '--color-muted': readable(baseline['--color-muted']),
    '--color-text-secondary': readable(baseline['--color-text-secondary']),
    '--color-accent': readable(baseline['--color-accent']),
    '--color-section-caption': readable(baseline['--color-section-caption']),
    '--color-surface-subtle': surface,
    '--color-media-placeholder': media,
    '--color-divider': divider,
  };
  for (const tone of tones) roles[tone] = readable(baseline[tone]);
  return { roles, light };
}

export function useUnorthodoxPalette() {
  const [color, setColor] = useState(initialColor);
  function choose(value: string) {
    const normalized = normalizeColor(value);
    setColor(normalized);
    try {
      localStorage.setItem(key, normalized);
    } catch {
      /* Optional preview preference. */
    }
  }
  return { color, choose };
}
