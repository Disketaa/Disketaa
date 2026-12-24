import { isSiteMotionReady, onSiteMotionReady } from '../Components/AnimationStartup.ts';
import { useEffect, useRef } from 'react';
import {
  getPixelScannerSettings,
  subscribePixelScannerSettings,
} from '../Components/PixelScannerStore.ts';
import floppy from '../Assets/Icons/FloppyDisk.svg?url';
import { makeProjectedSampler } from './FloppyPerspective.ts';

const placement = { x: 0.92, y: 0.5, size: 1.015, angle: -26 };
const config = { tilt: 15, depth: 35, duration: 8 };
const cache = new Map<string, Promise<HTMLImageElement>>();
function load(src: string) {
  let promise = cache.get(src);
  if (!promise) {
    promise = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        resolve(img);
      };
      img.onerror = reject;
      img.src = src;
    });
    cache.set(src, promise);
  }
  return promise;
}
function color(token: string, style: CSSStyleDeclaration) {
  const hex = style.getPropertyValue(token).trim();
  return [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
}
export function HeroFloppy() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current,
      clip = canvas?.parentElement,
      host = clip?.parentElement;
    if (!canvas || !clip || !host) return;
    const context = canvas.getContext('2d');
    if (!context) return;
    const tile = document.createElement('canvas'),
      temp = tile.getContext('2d', { willReadFrequently: true });
    if (!temp) return;
    const scanner = document.querySelector<HTMLCanvasElement>('[data-pixel-scanner] canvas');
    const mobile = matchMedia('(max-width:680px)');
    let img: HTMLImageElement | undefined,
      disposed = false,
      raf = 0,
      painted = '';
    let motion: Animation | undefined,
      visible = false;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    function syncMotion() {
      if (!motion) return;
      if (reduced.matches) {
        motion.pause();
        motion.currentTime = 0;
      } else if (visible && !document.hidden && !mobile.matches && isSiteMotionReady())
        motion.play();
      else motion.pause();
    }
    function sync() {
      raf = 0;
      if (!img || disposed || mobile.matches || !canvas || !host || !context || !temp) return;
      const bounds = host.getBoundingClientRect(),
        view = scanner?.getBoundingClientRect();
      if (bounds.bottom <= 0 || bounds.top >= innerHeight || !bounds.width) return;
      const pitch = getPixelScannerSettings().props.pixelSize;
      const rx = scanner && view?.width ? scanner.width / view.width : 1,
        ry = scanner && view?.height ? scanner.height / view.height : 1;
      const sx = Math.max(1, Math.round(pitch * rx)) / rx,
        sy = Math.max(1, Math.round(pitch * ry)) / ry;
      const left = view?.left ?? 0,
        bottom = view?.bottom ?? innerHeight;
      const col = Math.ceil((bounds.left - left) / sx),
        row = Math.ceil((bounds.top - bottom) / sy);
      const w = Math.max(1, Math.floor(bounds.width / sx) - 1),
        h = Math.max(1, Math.floor(bounds.height / sy) - 1);
      clip.style.width = String(w * sx) + 'px';
      clip.style.height = String(h * sy) + 'px';
      clip.style.left = String(left + col * sx - bounds.left) + 'px';
      clip.style.top = String(bottom + row * sy - bounds.top) + 'px';
      const geometry = JSON.stringify([w, h, sx, sy]);
      if (painted === geometry) return;
      painted = geometry;
      // 32 frames at the standard 4px grid; fewer on very fine grids to cap atlas memory.
      const count = config.tilt > 0 ? Math.max(1, Math.min(32, Math.floor(2400000 / (w * h)))) : 1;
      const columns = Math.min(8, count),
        rows = Math.ceil(count / columns);
      canvas.width = w * columns;
      canvas.height = h * rows;
      canvas.style.width = String(w * columns * sx) + 'px';
      canvas.style.height = String(h * rows * sy) + 'px';
      motion?.cancel();
      motion = undefined;
      const css = getComputedStyle(document.documentElement);
      const palette = [
        '--color-surface-subtle',
        '--color-media-placeholder',
        '--color-divider',
      ].map((token) => color(token, css));
      const image = img;
      const objects = [placement].map((spec) => {
        const renderW = Math.min(w * sx, h * sy) * spec.size;
        const renderH = (renderW * image.naturalHeight) / image.naturalWidth;
        const tw = Math.max(2, Math.ceil(renderW / sx)),
          th = Math.max(2, Math.ceil(renderH / sy));
        tile.width = tw;
        tile.height = th;
        temp.imageSmoothingEnabled = true;
        temp.drawImage(image, 0, 0, tw, th);
        const source = temp.getImageData(0, 0, tw, th).data;
        const samples = new Uint8Array(tw * th);
        for (let i = 0; i < samples.length; i++) {
          const offset = i * 4;
          if ((source[offset + 3] ?? 0) < 128) continue;
          samples[i] =
            1 +
            Math.round(
              ((0.2126 * (source[offset] ?? 0) +
                0.7152 * (source[offset + 1] ?? 0) +
                0.0722 * (source[offset + 2] ?? 0)) /
                255) *
                2,
            );
        }
        return { spec, renderW, renderH, tw, th, samples };
      });
      // Project each frame at the final raster resolution; all playback is native
      // integer-cell atlas translation. No transform ever warps pixels on screen.
      for (let frame = 0; frame < count; frame++) {
        const phase = (2 * Math.PI * frame) / count;
        const out = context.createImageData(w, h),
          pixels = out.data;
        for (const [index, obj] of objects.entries()) {
          const { spec, renderW, renderH, tw, th } = obj;
          const tilt = (config.tilt * Math.PI) / 180,
            offset = phase + index * 0.8;
          const yaw = count === 1 ? 0 : Math.sin(offset) * tilt,
            pitch3d = count === 1 ? 0 : Math.cos(offset) * tilt * 0.55;
          const focal = Math.max(renderW, renderH) * (4 - (2.65 * config.depth) / 100);
          const sample = makeProjectedSampler(yaw, pitch3d, (spec.angle * Math.PI) / 180, focal);
          const cx = spec.x * w * sx,
            cy = spec.y * h * sy;
          const mask = new Uint8Array(w * h);
          for (let y = 0; y < h; y++)
            for (let x = 0; x < w; x++) {
              const [u, v] = sample((x + 0.5) * sx - cx, (y + 0.5) * sy - cy);
              const tx = Math.floor((u / renderW + 0.5) * tw),
                ty = Math.floor((v / renderH + 0.5) * th);
              if (tx < 0 || tx >= tw || ty < 0 || ty >= th) continue;
              mask[y * w + x] = obj.samples[ty * tw + tx] ?? 0;
            }
          for (let y = 0; y < h; y++)
            for (let x = 0; x < w; x++) {
              const j = y * w + x;
              if (!mask[j]) continue;
              const level = mask[j] ?? 0;
              const leftCell = x > 0 ? (mask[j - 1] ?? 0) : 0;
              const rightCell = x < w - 1 ? (mask[j + 1] ?? 0) : 0;
              const upCell = y > 0 ? (mask[j - w] ?? 0) : 0;
              const downCell = y < h - 1 ? (mask[j + w] ?? 0) : 0;
              const edge = !leftCell || !rightCell || !upCell || !downCell;
              const line =
                edge ||
                leftCell !== level ||
                rightCell !== level ||
                upCell !== level ||
                downCell !== level;
              if (!line) continue;
              const ink = palette[edge ? 2 : 1] ?? [0, 0, 0];
              pixels[j * 4] = ink[0] ?? 0;
              pixels[j * 4 + 1] = ink[1] ?? 0;
              pixels[j * 4 + 2] = ink[2] ?? 0;
              pixels[j * 4 + 3] = 255;
            }
        }
        context.putImageData(out, (frame % columns) * w, Math.floor(frame / columns) * h);
      }
      if (count > 1) {
        const frames = Array.from({ length: count + 1 }, (_, i) => {
          const tile = i % count;
          return {
            offset: i / count,
            transform:
              'translate(' +
              String(-(tile % columns) * w * sx) +
              'px, ' +
              String(-Math.floor(tile / columns) * h * sy) +
              'px)',
            easing: 'steps(1,end)',
          };
        });
        motion = canvas.animate(frames, { duration: config.duration * 1000, iterations: Infinity });
        motion.pause();
        motion.currentTime = 0;
        syncMotion();
      }
    }
    function schedule() {
      if (!disposed && !raf) raf = requestAnimationFrame(sync);
    }
    const resize = new ResizeObserver(schedule);
    resize.observe(host);
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? false;
      syncMotion();
      if (visible) schedule();
    });
    intersection.observe(host);
    const stopStartup = onSiteMotionReady(syncMotion);
    document.addEventListener('visibilitychange', syncMotion);
    reduced.addEventListener('change', syncMotion);
    mobile.addEventListener('change', syncMotion);
    const mutation = new MutationObserver(schedule);
    if (scanner) {
      resize.observe(scanner);
      mutation.observe(scanner, { attributes: true, attributeFilter: ['width', 'height'] });
    }
    const unsubscribe = subscribePixelScannerSettings(schedule);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    mobile.addEventListener('change', schedule);
    void load(floppy)
      .then((loaded) => {
        if (!disposed) {
          img = loaded;
          schedule();
        }
      })
      .catch(() => {
        /* Decorative artwork is optional. */
      });
    return () => {
      disposed = true;
      motion?.cancel();
      stopStartup();
      intersection.disconnect();
      document.removeEventListener('visibilitychange', syncMotion);
      reduced.removeEventListener('change', syncMotion);
      mobile.removeEventListener('change', syncMotion);
      if (raf) cancelAnimationFrame(raf);
      resize.disconnect();
      mutation.disconnect();
      unsubscribe();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      mobile.removeEventListener('change', schedule);
    };
  }, []);
  return (
    <div className="hero-study-floppies" aria-hidden="true">
      <canvas ref={ref} />
    </div>
  );
}
