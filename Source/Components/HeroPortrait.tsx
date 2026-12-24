import { useEffect, useRef } from 'react';
import {
  getPixelScannerSettings,
  subscribePixelScannerSettings,
} from '../Components/PixelScannerStore.ts';
import atlas from '../Assets/HeroPortrait.webp?url';

const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const mod = (n: number, d: number) => ((n % d) + d) % d;
let loaded: Promise<HTMLImageElement> | undefined;
function original() {
  loaded ??= new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve(img);
    };
    img.onerror = () => {
      loaded = undefined;
      reject(new Error('Portrait atlas unavailable'));
    };
    img.src = atlas;
  });
  return loaded;
}
function rgb(token: string, style: CSSStyleDeclaration) {
  const hex = style.getPropertyValue(token).trim();
  return [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
}
export function HeroPortrait() {
  const contrast = 180;
  const host = useRef<HTMLDivElement>(null),
    raster = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const box = host.current,
      canvas = raster.current;
    if (!box || !canvas) return;
    const context = canvas.getContext('2d');
    if (!context) return;
    const source = document.createElement('canvas'),
      sample = source.getContext('2d', { willReadFrequently: true });
    if (!sample) return;
    let input: HTMLImageElement | undefined,
      disposed = false,
      raf = 0,
      painted = '';
    let stablePhase: number | undefined;
    const scanner = document.querySelector<HTMLCanvasElement>('[data-pixel-scanner] canvas');
    function sync() {
      raf = 0;
      if (!input || !box || !canvas || !context || !sample || disposed) return;
      const bounds = box.getBoundingClientRect(),
        view = scanner?.getBoundingClientRect();
      if (bounds.bottom <= 0 || bounds.top >= window.innerHeight || !bounds.width) return;
      const pitch = getPixelScannerSettings().props.pixelSize;
      const rx = scanner && view?.width ? scanner.width / view.width : 1;
      const ry = scanner && view?.height ? scanner.height / view.height : 1;
      const stepX = Math.max(1, Math.round(pitch * rx)) / rx,
        stepY = Math.max(1, Math.round(pitch * ry)) / ry;
      const left = view?.left ?? 0,
        bottom = view?.bottom ?? window.innerHeight;
      const col = Math.ceil((bounds.left - left) / stepX),
        row = Math.ceil((bounds.top - bottom) / stepY);
      const width = Math.max(1, Math.floor(bounds.width / stepX) - 1),
        height = Math.max(1, Math.floor(bounds.height / stepY) - 1);
      const phase = (stablePhase ??= mod(-row - 1, 4) * 4 + mod(col, 4));
      // Keep the Bayer pattern anchored to the portrait while the clip stays grid-aligned.
      const geometry = JSON.stringify([width, height]);
      canvas.style.width = String(width * 4 * stepX) + 'px';
      canvas.style.height = String(height * stepY) + 'px';
      const clip = canvas.parentElement;
      if (!clip) return;
      clip.style.cssText =
        'position:absolute;overflow:hidden;left:' +
        String(left + col * stepX - bounds.left) +
        'px;top:' +
        String(bottom + row * stepY - bounds.top) +
        'px;width:' +
        String(width * stepX) +
        'px;height:' +
        String(height * stepY) +
        'px';
      canvas.style.left = '0px';
      canvas.style.top = '0px';
      if (painted === geometry) return;
      painted = geometry;
      source.width = width * 4;
      source.height = height;
      sample.drawImage(input, 0, 0, source.width, height);
      const sourcePixels = sample.getImageData(0, 0, source.width, height).data;
      const style = getComputedStyle(document.documentElement);
      const palette = [
        '--color-media-placeholder',
        '--color-divider',
        '--color-muted',
        '--color-foreground',
      ].map((t) => rgb(t, style));
      canvas.width = source.width;
      canvas.height = height;
      const output = context.createImageData(canvas.width, canvas.height),
        d = output.data;
      // Colour/alpha and ordered phase are rasterized onto the same physical cell
      // coordinates as the scanner. All four blink poses share the exact phase.
      for (let y = 0; y < height; y++)
        for (let x = 0; x < source.width; x++) {
          const i = 4 * (y * source.width + x);
          if ((sourcePixels[i + 3] ?? 0) < 128) continue;
          const px = x % width;
          const l = Math.max(
            0,
            Math.min(
              1,
              (((0.2126 * (sourcePixels[i] ?? 0) +
                0.7152 * (sourcePixels[i + 1] ?? 0) +
                0.0722 * (sourcePixels[i + 2] ?? 0)) /
                255 -
                0.42) *
                contrast) /
                100 +
                0.48,
            ),
          );
          {
            const base = phase;
            let level = l * 3;
            level +=
              ((bayer[mod(Math.floor(base / 4) - y, 4) * 4 + mod((base % 4) + px, 4)] ?? 0) + 0.5) /
                16 -
              0.5;
            const ink = palette[Math.max(0, Math.min(3, Math.round(level)))] ?? [0, 0, 0];
            const dest = i;
            for (let k = 0; k < 3; k++) d[dest + k] = ink[k] ?? 0;
            d[dest + 3] = 255;
          }
        }
      context.putImageData(output, 0, 0);
      box.dataset.rasterReady = '';
    }
    function schedule() {
      if (!disposed && !raf) raf = requestAnimationFrame(sync);
    }
    const resize = new ResizeObserver(schedule);
    resize.observe(box);
    if (scanner) resize.observe(scanner);
    const scannerResize = new MutationObserver(schedule);
    if (scanner)
      scannerResize.observe(scanner, { attributes: true, attributeFilter: ['width', 'height'] });
    const unsubscribe = subscribePixelScannerSettings(schedule);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    void original()
      .then((img) => {
        if (!disposed) {
          input = img;
          schedule();
        }
      })
      .catch(() => {
        /* Keep the fallback visible. */
      });
    document.fonts.ready.then(schedule).catch(() => {
      /* Keep the fallback visible. */
    });
    return () => {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      resize.disconnect();
      scannerResize.disconnect();
      unsubscribe();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);
  return (
    <div
      ref={host}
      className="hero-study-portrait"
      data-pose="live"
      role="img"
      aria-label="Рисованный портрет Disketaa"
    >
      <img
        alt=""
        src={atlas}
        width="2592"
        height="742"
        draggable={false}
        className="hero-study-portrait-fallback"
      />
      <div>
        <canvas ref={raster} aria-hidden="true" />
      </div>
    </div>
  );
}
