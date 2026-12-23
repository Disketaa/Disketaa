export const presets = [
  { name: 'Pixel', heading: 'Pixelify Sans', headingWeight: 700, body: 'Manrope', bodyWeight: 400 },
  { name: 'Digital', heading: 'Doto', headingWeight: 900, body: 'Geist', bodyWeight: 400 },
  { name: 'Editorial', heading: 'Syne', headingWeight: 800, body: 'Onest', bodyWeight: 400 },
  {
    name: 'Geometric',
    heading: 'Unbounded',
    headingWeight: 700,
    body: 'Golos Text',
    bodyWeight: 400,
  },
  {
    name: 'Swiss',
    heading: 'Space Grotesk',
    headingWeight: 700,
    body: 'IBM Plex Sans',
    bodyWeight: 400,
  },
  {
    name: 'Expressive',
    heading: 'Bricolage Grotesque',
    headingWeight: 800,
    body: 'DM Sans',
    bodyWeight: 400,
  },
  { name: 'Bitmap', heading: 'Silkscreen', headingWeight: 700, body: 'Inter', bodyWeight: 400 },
  { name: 'Terminal', heading: 'Space Mono', headingWeight: 700, body: 'Geist', bodyWeight: 400 },
  { name: 'Fashion', heading: 'Bodoni Moda', headingWeight: 700, body: 'Manrope', bodyWeight: 400 },
  {
    name: 'Brutalist',
    heading: 'Archivo Black',
    headingWeight: 400,
    body: 'IBM Plex Sans',
    bodyWeight: 400,
  },
] as const;

const supportedWeights = new Map<string, readonly number[]>([
  ['Pixelify Sans', [400, 500, 600, 700]],
  ['Manrope', [200, 300, 400, 500, 600, 700, 800]],
  ['Doto', [100, 200, 300, 400, 500, 600, 700, 800, 900]],
  ['Geist', [100, 200, 300, 400, 500, 600, 700, 800, 900]],
  ['Syne', [400, 500, 600, 700, 800]],
  ['Onest', [100, 200, 300, 400, 500, 600, 700, 800, 900]],
  ['Unbounded', [200, 300, 400, 500, 600, 700, 800, 900]],
  ['Golos Text', [400, 500, 600, 700, 800, 900]],
  ['Space Grotesk', [300, 400, 500, 600, 700]],
  ['IBM Plex Sans', [100, 200, 300, 400, 500, 600, 700]],
  ['Bricolage Grotesque', [200, 300, 400, 500, 600, 700, 800]],
  ['DM Sans', [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000]],
  ['Silkscreen', [400, 700]],
  ['Inter', [100, 200, 300, 400, 500, 600, 700, 800, 900]],
  ['Space Mono', [400, 700]],
  ['Bodoni Moda', [400, 500, 600, 700, 800, 900]],
  ['Archivo Black', [400]],
  ['Press Start 2P', [400]],
  ['VT323', [400]],
  ['Tiny5', [400]],
  ['Micro 5', [400]],
  ['DotGothic16', [400]],
  ['Jersey 10', [400]],
  ['Handjet', [100, 200, 300, 400, 500, 600, 700, 800, 900]],
  ['Jacquard 12', [400]],
]);

export const families: readonly string[] = [...supportedWeights.keys()].sort();

export const pixelFamilies: readonly string[] = [
  'Pixelify Sans',
  'Silkscreen',
  'Press Start 2P',
  'VT323',
  'Tiny5',
  'Micro 5',
  'DotGothic16',
  'Jersey 10',
  'Handjet',
  'Jacquard 12',
].sort();
export const otherFamilies = families.filter((family) => !pixelFamilies.includes(family));

export function weights(family: string): readonly number[] {
  return supportedWeights.get(family) ?? [];
}

// Only imported by the dev playground. Successful stylesheets stay available in
// the document; pending requests are shared and failures can be retried.
const loaded = new Map<string, Promise<void>>();
const loadTimeoutMs = 15000;

async function requestFont(family: string, weight: number): Promise<void> {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  const query = encodeURIComponent(family).replaceAll('%20', '+');
  link.href = `https://fonts.googleapis.com/css2?family=${query}:wght@${String(weight)}&display=swap`;
  let timeout = 0;
  try {
    await Promise.race([
      new Promise<void>((resolve, reject) => {
        link.addEventListener(
          'load',
          () => {
            resolve();
          },
          { once: true },
        );
        link.addEventListener(
          'error',
          () => {
            reject(new Error(`Could not load stylesheet: ${family}`));
          },
          { once: true },
        );
        document.head.append(link);
      }).then(async () => {
        const font = `${String(weight)} 16px "${family}"`;
        const faces = await document.fonts.load(font, 'Aa0123456789');
        if (faces.length === 0 || faces.some((face) => face.status !== 'loaded')) {
          throw new Error(`Could not load font: ${family}`);
        }
      }),
      new Promise<never>((_, reject) => {
        timeout = window.setTimeout(() => {
          reject(new Error(`Font loading timed out: ${family}`));
        }, loadTimeoutMs);
      }),
    ]);
  } catch (error) {
    link.remove();
    throw error;
  } finally {
    window.clearTimeout(timeout);
  }
}

export function loadFont(family: string, weight: number): Promise<void> {
  if (!weights(family).includes(weight)) {
    return Promise.reject(new Error('Unsupported font family or weight.'));
  }
  const key = `${family}:${String(weight)}`;
  const existing = loaded.get(key);
  if (existing) return existing;
  const request = requestFont(family, weight).catch((error: unknown) => {
    loaded.delete(key);
    throw error;
  });
  loaded.set(key, request);
  return request;
}
