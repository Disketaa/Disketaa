import type { CSSProperties } from 'react';

export type TagTone = 'red' | 'orange' | 'yellow' | 'green' | 'teal' | 'blue' | 'violet';
type ToneStyle = CSSProperties & { '--color-tag-tone': string };
const toneStyles = {
  red: { '--color-tag-tone': 'var(--color-tone-red)' },
  orange: { '--color-tag-tone': 'var(--color-tone-orange)' },
  yellow: { '--color-tag-tone': 'var(--color-tone-yellow)' },
  green: { '--color-tag-tone': 'var(--color-tone-green)' },
  teal: { '--color-tag-tone': 'var(--color-tone-teal)' },
  blue: { '--color-tag-tone': 'var(--color-tone-blue)' },
  violet: { '--color-tag-tone': 'var(--color-tone-violet)' },
} satisfies Record<TagTone, ToneStyle>;

export function getTagToneStyle(tone?: TagTone): ToneStyle | undefined {
  return tone ? toneStyles[tone] : undefined;
}
