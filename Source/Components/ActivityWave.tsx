import { useEffect, useRef } from 'react';
import {
  observeScannerRaster,
  scannerRasterGrid,
  portraitPalette,
  ditherPortrait,
} from './PixelDitherRaster.ts';
import { activityWaveSettings } from '../Content/ActivityWaveSettings.ts';
import wave from '../Assets/ActivityWave.webp?url';

let loaded: Promise<HTMLImageElement> | undefined;
function loadWave() {
  loaded ??= new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve(img);
    };
    img.onerror = () => {
      loaded = undefined;
      reject(new Error('Wave image unavailable'));
    };
    img.src = wave;
  });
  return loaded;
}
export function ActivityWave() {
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
      const grid = scannerRasterGrid(bounds, scanner);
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
      const scale = Math.max(width / source.naturalWidth, height / source.naturalHeight);
      const w = source.naturalWidth * scale,
        h = source.naturalHeight * scale;
      sample.drawImage(source, (width - w) / 2, (height - h) / 2, w, h);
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
        activityWaveSettings,
      );
      context.putImageData(output, 0, 0);
      box.setAttribute('data-raster-ready', '');
    }
    function schedule() {
      if (!disposed && !frame) frame = requestAnimationFrame(sync);
    }
    const stopRaster = observeScannerRaster(box, scanner, schedule);
    const load = () => {
      void loadWave()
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
  }, []);
  return (
    <div ref={host} className="activity-wave-art">
      <canvas className="pixel-corner-mask-1" ref={raster} aria-hidden="true" />
    </div>
  );
}
