import { wordmarkFamily } from './Fonts.ts';

export type RoleSettings = {
  family: string;
  weight: number;
  scale: number;
  tracking: number;
  leading: number;
};

export type Selection = {
  heading: RoleSettings;
  body: RoleSettings;
};

const headingTokens = {
  family: ['--text-heading-family', '--text-display-family'],
  weight: ['--text-heading-weight', '--text-display-weight'],
  size: [
    '--text-heading-size',
    '--text-heading-index-size',
    '--text-heading-contact-size',
    '--text-heading-compact-size',
    '--text-display-size',
    '--text-display-section-size',
    '--text-display-contact-size',
    '--text-display-compact-size',
    '--text-display-contact-compact-size',
  ],
  tracking: [
    '--text-heading-letter-spacing',
    '--text-heading-index-letter-spacing',
    '--text-heading-contact-letter-spacing',
    '--text-display-letter-spacing',
    '--text-display-section-letter-spacing',
    '--text-display-contact-letter-spacing',
  ],
  leading: [
    '--text-heading-line-height',
    '--text-display-line-height',
    '--text-display-section-line-height',
    '--text-display-contact-line-height',
  ],
} as const;

const bodyTokens = {
  family: ['--text-body-family', '--text-body-answer-family'],
  weight: ['--text-body-weight', '--text-body-answer-weight'],
  size: [
    '--text-body-size',
    '--text-body-answer-size',
    '--text-body-intro-size',
    '--text-body-detail-size',
    '--text-body-practice-size',
    '--text-body-detail-compact-size',
  ],
  tracking: [
    '--text-body-letter-spacing',
    '--text-body-answer-letter-spacing',
    '--text-body-detail-letter-spacing',
    '--text-body-practice-letter-spacing',
  ],
  leading: [
    '--text-body-line-height',
    '--text-body-intro-line-height',
    '--text-body-detail-line-height',
    '--text-body-practice-line-height',
  ],
} as const;

type RoleTokens = {
  readonly [key in keyof typeof headingTokens]: readonly string[];
};

export type TypographyController = {
  apply(selection: Selection): void;
  reset(): void;
  css(selection: Selection): string;
};

function scaled(value: string, factor: number, pixelGrid = false) {
  const result = factor === 1 ? value : `calc(${value} * ${String(factor)})`;
  return pixelGrid ? `round(nearest, ${result}, 7px)` : result;
}

function tracked(value: string, offset: number) {
  if (offset === 0) return value;
  const baseline = value === 'normal' || value === '0' ? '0em' : value;
  return `calc(${baseline} + ${String(offset)}em)`;
}

function isPixelHeading(family: string) {
  return family === 'Site default' || family === 'Tinylorder';
}

export function createTypographyTokens(): TypographyController {
  const root = document.documentElement;
  const style = root.style;
  const computed = getComputedStyle(root);
  const names = [
    ...Object.values(headingTokens).flat(),
    ...Object.values(bodyTokens).flat(),
    '--text-wordmark-family',
    '--text-wordmark-weight',
    '--font-heading-index',
    '--font-heading-contact',
    '--font-display-contact',
  ];
  // CSSOM retains fluid custom-property expressions instead of freezing a pixel size.
  const baseline = new Map(names.map((name) => [name, computed.getPropertyValue(name).trim()]));
  const original = new Map(
    names.map((name) => [
      name,
      {
        value: style.getPropertyValue(name),
        priority: style.getPropertyPriority(name),
      },
    ]),
  );

  function read(name: string) {
    const value = baseline.get(name);
    if (!value) throw new Error(`Missing typography token: ${name}`);
    return value;
  }

  function declarations(selection: Selection) {
    const values = new Map<string, string>();
    function role(tokens: RoleTokens, settings: RoleSettings, pixelGrid = false) {
      const family =
        settings.family === wordmarkFamily
          ? read('--text-wordmark-family')
          : `${JSON.stringify(settings.family)}, sans-serif`;
      tokens.family.forEach((name) =>
        values.set(name, settings.family === 'Site default' ? read(name) : family),
      );
      tokens.weight.forEach((name) =>
        values.set(name, pixelGrid || settings.weight === 0 ? read(name) : String(settings.weight)),
      );
      tokens.size.forEach((name) =>
        values.set(name, scaled(read(name), settings.scale, pixelGrid)),
      );
      tokens.tracking.forEach((name) =>
        values.set(name, pixelGrid ? read(name) : tracked(read(name), settings.tracking)),
      );
      tokens.leading.forEach((name) => values.set(name, scaled(read(name), settings.leading)));
    }

    role(headingTokens, selection.heading, isPixelHeading(selection.heading.family));
    role(bodyTokens, selection.body);

    // An explicit Heading preview also previews the wordmark; default/reset preserves the original logo.
    const previewWordmark = selection.heading.family !== 'Site default';
    values.set(
      '--text-wordmark-family',
      previewWordmark
        ? (values.get('--text-heading-family') ?? read('--text-wordmark-family'))
        : read('--text-wordmark-family'),
    );
    values.set(
      '--text-wordmark-weight',
      previewWordmark
        ? (values.get('--text-heading-weight') ?? read('--text-wordmark-weight'))
        : read('--text-wordmark-weight'),
    );
    // Variants normally share body/wordmark values. Use the independent Heading choice
    // without changing the original relative typography rhythm.
    const headingLeading = scaled(read('--text-body-line-height'), selection.heading.leading);
    const contactWeight =
      selection.heading.weight === 0 ? read('--text-body-weight') : 'var(--text-heading-weight)';
    const displayContactWeight = 'var(--text-display-weight)';
    values.set(
      '--font-heading-index',
      `var(--text-heading-weight) var(--text-heading-index-size)/${headingLeading} var(--text-heading-family)`,
    );
    values.set(
      '--font-heading-contact',
      `${contactWeight} var(--text-heading-contact-size)/${headingLeading} var(--text-heading-family)`,
    );
    values.set(
      '--font-display-contact',
      `${displayContactWeight} var(--text-display-contact-size)/var(--text-display-contact-line-height) var(--text-display-family)`,
    );
    return values;
  }

  return {
    apply(selection) {
      for (const [name, value] of declarations(selection)) style.setProperty(name, value);
      root.toggleAttribute('data-debug-heading-plain', !isPixelHeading(selection.heading.family));
    },
    reset() {
      root.removeAttribute('data-debug-heading-plain');
      for (const [name, previous] of original) {
        if (previous.value) style.setProperty(name, previous.value, previous.priority);
        else style.removeProperty(name);
      }
    },
    css(selection) {
      const properties = Array.from(
        declarations(selection),
        ([name, value]) => `  ${name}: ${value};`,
      );
      return [':root {', ...properties, '}'].join('\n');
    },
  };
}
