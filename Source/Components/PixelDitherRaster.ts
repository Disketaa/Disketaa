import { getPixelScannerSettings, subscribePixelScannerSettings } from './PixelScannerStore.ts';

import { bayer4 } from './PixelBayer.ts';
const mod = (n: number, d: number) => ((n % d) + d) % d;
export type PortraitDitherSettings = {
  contrast: number;
  brightness: number;
  threshold: number;
  dither: number;
};
const portraitDitherDefaults: PortraitDitherSettings = {
  contrast: 180,
  brightness: 0,
  threshold: 0.42,
  dither: 1,
};
export function scannerRasterGrid(
  bounds: DOMRect,
  scanner: HTMLCanvasElement | null,
  local = false,
) {
  const view = scanner?.getBoundingClientRect();
  const pitch = getPixelScannerSettings().props.pixelSize;
  const rx = scanner && view?.width ? scanner.width / view.width : 1;
  const ry = scanner && view?.height ? scanner.height / view.height : 1;
  const stepX = local ? pitch : Math.max(1, Math.round(pitch * rx)) / rx;
  const stepY = local ? pitch : Math.max(1, Math.round(pitch * ry)) / ry;
  const left = view?.left ?? 0;
  const bottom = view?.bottom ?? window.innerHeight;
  const col = Math.ceil((bounds.left - left) / stepX);
  const row = Math.ceil((bounds.top - bottom) / stepY);
  return {
    stepX,
    stepY,
    width: Math.max(
      1,
      local ? Math.ceil(bounds.width / stepX) : Math.floor(bounds.width / stepX) - 1,
    ),
    height: Math.max(
      1,
      local ? Math.ceil(bounds.height / stepY) : Math.floor(bounds.height / stepY) - 1,
    ),
    phase: local ? 0 : mod(-row - 1, 4) * 4 + mod(col, 4),
    left: local ? 0 : left + col * stepX - bounds.left,
    top: local ? 0 : bottom + row * stepY - bounds.top,
  };
}

export function semanticRgb(token: string, style: CSSStyleDeclaration) {
  const hex = style.getPropertyValue(token).trim();
  return [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
}
export function portraitPalette(style: CSSStyleDeclaration) {
  return [
    '--color-media-placeholder',
    '--color-divider',
    '--color-muted',
    '--color-foreground',
  ].map((t) => semanticRgb(t, style));
}
export function ditherPortrait(
  source: Uint8ClampedArray,
  output: ImageData,
  frameWidth: number,
  phase: number,
  palette: readonly number[][],
  settings = portraitDitherDefaults,
) {
  const { width, height, data } = output;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = 4 * (y * width + x);
      if ((source[i + 3] ?? 0) < 128) continue;
      const l = Math.max(
        0,
        Math.min(
          1,
          (((0.2126 * (source[i] ?? 0) +
            0.7152 * (source[i + 1] ?? 0) +
            0.0722 * (source[i + 2] ?? 0)) /
            255 -
            settings.threshold) *
            settings.contrast) /
            100 +
            0.48 +
            settings.brightness,
        ),
      );
      const px = x % frameWidth;
      const level =
        l * 3 +
        (((bayer4[mod(Math.floor(phase / 4) - y, 4) * 4 + mod((phase % 4) + px, 4)] ?? 0) + 0.5) /
          16 -
          0.5) *
          settings.dither;
      const ink = palette[Math.max(0, Math.min(3, Math.round(level)))] ?? [0, 0, 0];
      for (let k = 0; k < 3; k++) data[i + k] = ink[k] ?? 0;
      data[i + 3] = 255;
    }
}

/** Shared resize/alignment notifications for raster art on the scanner cell grid. */
export function observeScannerRaster(
  host: HTMLElement,
  scanner: HTMLCanvasElement | null,
  schedule: () => void,
): () => void {
  const resize = new ResizeObserver(schedule);
  resize.observe(host);
  if (scanner) resize.observe(scanner);
  const scannerResize = new MutationObserver(schedule);
  if (scanner)
    scannerResize.observe(scanner, { attributes: true, attributeFilter: ['width', 'height'] });
  const unsubscribe = subscribePixelScannerSettings(schedule);
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  return () => {
    resize.disconnect();
    scannerResize.disconnect();
    unsubscribe();
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', schedule);
  };
}

const images = new Map<string, Promise<HTMLImageElement>>();
export function loadRasterImage(url: string) {
  const cached = images.get(url);
  if (cached) return cached;
  const loaded = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve(img);
    };
    img.onerror = () => {
      images.delete(url);
      reject(new Error('Raster image unavailable'));
    };
    img.src = url;
  });
  images.set(url, loaded);
  return loaded;
}
