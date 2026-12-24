import { useEffect, useRef } from 'react';
import atlas from '../Assets/HeroPortrait.webp?url';
import {
  observeScannerRaster,
  scannerRasterGrid,
  portraitPalette,
  ditherPortrait,
} from './PixelDitherRaster.ts';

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
export function HeroPortrait() {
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
      const bounds = box.getBoundingClientRect();
      if (bounds.bottom <= 0 || bounds.top >= window.innerHeight || !bounds.width) return;
      const grid = scannerRasterGrid(bounds, scanner);
      const { width, height, stepX, stepY } = grid;
      const phase = (stablePhase ??= grid.phase);
      // Keep the Bayer pattern anchored to the portrait while the clip stays grid-aligned.
      const geometry = JSON.stringify([width, height]);
      canvas.style.width = String(width * 4 * stepX) + 'px';
      canvas.style.height = String(height * stepY) + 'px';
      const clip = canvas.parentElement;
      if (!clip) return;
      clip.style.cssText =
        'position:absolute;overflow:hidden;left:' +
        String(grid.left) +
        'px;top:' +
        String(grid.top) +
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
      const palette = portraitPalette(style);
      canvas.width = source.width;
      canvas.height = height;
      const output = context.createImageData(canvas.width, canvas.height);
      ditherPortrait(sourcePixels, output, width, phase, palette);
      context.putImageData(output, 0, 0);
      box.dataset.rasterReady = '';
    }
    function schedule() {
      if (!disposed && !raf) raf = requestAnimationFrame(sync);
    }
    const stopRaster = observeScannerRaster(box, scanner, schedule);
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
      stopRaster();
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
