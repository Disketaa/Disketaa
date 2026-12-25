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

const contactToneStyles = {
  blue: { ...toneStyles.blue, '--color-contact-hover': 'var(--color-tone-blue-hover)' },
  yellow: { ...toneStyles.yellow, '--color-contact-hover': 'var(--color-tone-yellow-hover)' },
  violet: { ...toneStyles.violet, '--color-contact-hover': 'var(--color-tone-violet-hover)' },
  green: { ...toneStyles.green, '--color-contact-hover': 'var(--color-tone-green-hover)' },
} satisfies Record<string, ToneStyle & { '--color-contact-hover': string }>;
export type ContactTone = keyof typeof contactToneStyles;
export function getContactToneStyle(
  tone: ContactTone,
): ToneStyle & { '--color-contact-hover': string } {
  return contactToneStyles[tone];
}
