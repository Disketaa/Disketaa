const supportedWeights = new Map<string, readonly number[]>([
  ['Onest', [100, 200, 300, 400, 500, 600, 700, 800, 900]],
  ['Silkscreen', [400]],
]);

export const families: readonly string[] = [...supportedWeights.keys()];

export function weights(family: string): readonly number[] {
  return supportedWeights.get(family) ?? [];
}

// Production CSS owns the prepared local font faces. The playground only
// waits for a selected face; it never creates an external stylesheet.
const loaded = new Map<string, Promise<void>>();
const loadTimeoutMs = 15000;

async function requestFont(family: string, weight: number): Promise<void> {
  let timeout = 0;
  try {
    await Promise.race([
      document.fonts.load(`${String(weight)} 16px "${family}"`, 'Aa0123456789').then((faces) => {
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
