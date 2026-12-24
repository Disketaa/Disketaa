const supportedWeights = new Map<string, readonly number[]>([
  ['Onest', [100, 200, 300, 400, 500, 600, 700, 800, 900]],
  ['Tinylorder', [400]],
]);

export const wordmarkFamily = 'Wordmark (Arial)';

// Only the development playground imports this catalog. Assets are registered on demand.
const previews = new Map<string, { source: string; min: number; max: number }>([
  [
    'Manrope',
    { source: new URL('./FontSamples/Manrope.woff2', import.meta.url).href, min: 200, max: 800 },
  ],
  [
    'Golos Text',
    { source: new URL('./FontSamples/GolosText.woff2', import.meta.url).href, min: 400, max: 900 },
  ],
  [
    'Inter',
    { source: new URL('./FontSamples/Inter.woff2', import.meta.url).href, min: 100, max: 900 },
  ],
  [
    'IBM Plex Sans',
    { source: new URL('./FontSamples/IBMPlexSans.ttf', import.meta.url).href, min: 100, max: 700 },
  ],
  [
    'Noto Sans',
    { source: new URL('./FontSamples/NotoSans.woff2', import.meta.url).href, min: 100, max: 900 },
  ],
  [
    'Roboto',
    { source: new URL('./FontSamples/Roboto.woff2', import.meta.url).href, min: 100, max: 900 },
  ],
  [
    'Geologica',
    { source: new URL('./FontSamples/Geologica.woff2', import.meta.url).href, min: 100, max: 900 },
  ],
  [
    'Commissioner',
    {
      source: new URL('./FontSamples/Commissioner.woff2', import.meta.url).href,
      min: 100,
      max: 900,
    },
  ],
  [
    'Rubik',
    { source: new URL('./FontSamples/Rubik.woff2', import.meta.url).href, min: 300, max: 900 },
  ],
  [
    'Literata',
    { source: new URL('./FontSamples/Literata.woff2', import.meta.url).href, min: 200, max: 900 },
  ],
]);

export const bodyFamilies: readonly string[] = [...supportedWeights.keys(), ...previews.keys()];
export const families: readonly string[] = [
  ...supportedWeights.keys(),
  wordmarkFamily,
  ...previews.keys(),
];

export function weights(family: string): readonly number[] {
  if (family === wordmarkFamily) return [400, 700];
  const preview = previews.get(family);
  return preview
    ? Array.from(
        { length: (preview.max - preview.min) / 100 + 1 },
        (_, index) => preview.min + index * 100,
      )
    : (supportedWeights.get(family) ?? []);
}

const loaded = new Map<string, Promise<void>>();
const loadTimeoutMs = 15000;

async function requestFont(family: string, weight: number): Promise<void> {
  let timeout = 0;
  try {
    const preview = previews.get(family);
    const request = preview
      ? new FontFace(family, `url("${preview.source}")`, {
          weight: `${String(preview.min)} ${String(preview.max)}`,
          style: 'normal',
        }).load()
      : document.fonts
          .load(`${String(weight)} 16px "${family}"`, 'AaАаЁё0123456789')
          .then((faces) => {
            if (faces.length === 0 || faces.some((face) => face.status !== 'loaded')) {
              throw new Error(`Could not load font: ${family}`);
            }
            return null;
          });
    const face = await Promise.race([
      request,
      new Promise<never>((_, reject) => {
        timeout = window.setTimeout(() => {
          reject(new Error(`Font loading timed out: ${family}`));
        }, loadTimeoutMs);
      }),
    ]);
    if (face) document.fonts.add(face);
  } finally {
    window.clearTimeout(timeout);
  }
}

export function loadFont(family: string, weight: number): Promise<void> {
  if (!weights(family).includes(weight)) {
    return Promise.reject(new Error('Unsupported font family or weight.'));
  }
  // The wordmark uses the existing installed system font stack, not a webfont.
  if (family === wordmarkFamily) return Promise.resolve();
  // One variable face covers every offered weight; do not download it again on weight change.
  const key = previews.has(family) ? family : `${family}:${String(weight)}`;
  const existing = loaded.get(key);
  if (existing) return existing;
  const request = requestFont(family, weight).catch((error: unknown) => {
    loaded.delete(key);
    throw error;
  });
  loaded.set(key, request);
  return request;
}
