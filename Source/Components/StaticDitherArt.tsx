import { useEffect, useRef } from 'react';
import {
  loadRasterImage,
  observeScannerRaster,
  scannerRasterGrid,
  portraitPalette,
  ditherPortrait,
} from './PixelDitherRaster.ts';
import type { PortraitDitherSettings } from './PixelDitherRaster.ts';

export function StaticDitherArt({
  url,
  settings,
  zoom = 1,
  x = 0.5,
  y = 0.5,
}: {
  url: string;
  settings: PortraitDitherSettings;
  zoom?: number;
  x?: number;
  y?: number;
}) {
  const host = useRef<HTMLDivElement>(null);
  const raster = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const box = host.current,
      canvas = raster.current;
    if (!box || !canvas) return;
    const context = canvas.getContext('2d');
    const sampleCanvas = document.createElement('canvas'),
      sample = sampleCanvas.getContext('2d', { willReadFrequently: true });
    if (!context || !sample) return;
    const scanner = document.querySelector<HTMLCanvasElement>('[data-pixel-scanner] canvas');
    let source: HTMLImageElement | undefined,
      frame = 0,
      painted = '',
      phase: number | undefined,
      disposed = false;
    function sync() {
      frame = 0;
      if (!box || !canvas || !context || !sample || !source || disposed) return;
      const bounds = box.getBoundingClientRect();
      if (!bounds.width || bounds.bottom <= 0 || bounds.top >= innerHeight) return;
      // Mobile browser chrome changes the viewport grid while scrolling. Keep art in its own cell grid.
      const local = matchMedia('(max-width:680px)').matches;
      const grid = scannerRasterGrid(bounds, scanner, local);
      // On mobile, the host clips the last partial cell and owns its exact corner mask.
      box.classList.toggle('pixel-corner-mask-1', local);
      canvas.classList.toggle('pixel-corner-mask-1', !local);
      const { width, height, stepX, stepY } = grid;
      phase ??= grid.phase;
      canvas.style.width = String(width * stepX) + 'px';
      canvas.style.height = String(height * stepY) + 'px';
      canvas.style.left = String(grid.left) + 'px';
      canvas.style.top = String(grid.top) + 'px';
      const size = String(width) + 'x' + String(height);
      if (painted === size) return;
      painted = size;
      sampleCanvas.width = width;
      sampleCanvas.height = height;
      const scale = Math.max(width / source.naturalWidth, height / source.naturalHeight) * zoom;
      const w = source.naturalWidth * scale,
        h = source.naturalHeight * scale;
      sample.drawImage(source, (width - w) * x, (height - h) * y, w, h);
      const samplePixels = sample.getImageData(0, 0, width, height).data;
      canvas.width = width;
      canvas.height = height;
      const output = context.createImageData(width, height);
      ditherPortrait(
        samplePixels,
        output,
        width,
        phase,
        portraitPalette(getComputedStyle(document.documentElement)),
        settings,
      );
      context.putImageData(output, 0, 0);
      box.setAttribute('data-raster-ready', '');
    }
    function schedule() {
      if (!disposed && !frame) frame = requestAnimationFrame(sync);
    }
    const stopRaster = observeScannerRaster(box, scanner, schedule);
    const load = () => {
      void loadRasterImage(url)
        .then((img) => {
          if (!disposed) {
            source = img;
            schedule();
          }
        })
        .catch(() => {
          /* Keep decorative art empty on failure. */
        });
    };
    const visibility = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          load();
          visibility.disconnect();
        }
      },
      { rootMargin: '240px' },
    );
    visibility.observe(box);
    return () => {
      visibility.disconnect();
      disposed = true;
      if (frame) cancelAnimationFrame(frame);
      stopRaster();
    };
  }, [url, settings, zoom, x, y]);
  return (
    <div ref={host} className="static-dither-art">
      <canvas className="pixel-corner-mask-1" ref={raster} aria-hidden="true" />
    </div>
  );
}
