import { isSiteMotionReady, onSiteMotionReady } from './AnimationStartup.ts';

const bayer = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
] as const;
const namespace = 'http://www.w3.org/2000/svg';
const thresholds = [2, 4, 8] as const;
const mod = (value: number, divisor: number) => ((value % divisor) + divisor) % divisor;

function color(value: string): [number, number, number] {
  const match = value
    .match(/\d+(?:\.\d+)?/g)
    ?.slice(0, 3)
    .map(Number);
  if (match?.length !== 3) throw new Error('Unresolved wordmark color');
  return [match[0] ?? 0, match[1] ?? 0, match[2] ?? 0];
}

export function startWordmarkDither(): () => void {
  const root = document.querySelector<SVGSVGElement>('.hero h1 > svg.word');
  if (!root) return () => undefined;
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return () => undefined;
  const atlas = document.createElement('canvas');
  const atlasContext = atlas.getContext('2d');
  if (!atlasContext) return () => undefined;
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  const animations: Animation[] = [];
  let visible = false;
  function syncPlayback() {
    for (const animation of animations) {
      if (media.matches) {
        animation.pause();
        animation.currentTime = 0;
      } else if (isSiteMotionReady() && visible && !document.hidden) animation.play();
      else animation.pause();
    }
  }
  let frame = 0;
  let disposed = false;
  let previousGeometry = '';
  function sync() {
    frame = 0;
    if (disposed || !root || !context || !atlasContext) return;
    const matrix = root.getScreenCTM();
    const bounds = root.getBoundingClientRect();
    const pitch = Number.parseFloat(getComputedStyle(root).getPropertyValue('--spacing-unit'));
    if (!matrix?.a || !matrix.d || !Number.isFinite(pitch) || pitch <= 0) return;
    const scanner = document.querySelector<HTMLCanvasElement>('canvas');
    const viewport = scanner?.getBoundingClientRect();
    const rx = scanner && viewport?.width ? scanner.width / viewport.width : 1;
    const ry = scanner && viewport?.height ? scanner.height / viewport.height : 1;
    const stepX = Math.max(1, Math.round(pitch * rx)) / rx;
    const stepY = Math.max(1, Math.round(pitch * ry)) / ry;
    const left = viewport?.left ?? 0;
    const bottom = viewport?.bottom ?? window.innerHeight;
    const col = Math.floor((bounds.left - left) / stepX);
    const row = Math.floor((bounds.top - bottom) / stepY);
    const originX = left + col * stepX;
    const originY = bottom + row * stepY;
    const width = Math.ceil((bounds.right - originX) / stepX);
    const height = Math.ceil((bounds.bottom - originY) / stepY);
    if (width <= 0 || height <= 0 || width * height > 250_000) return;
    const layers = [...root.querySelectorAll<SVGGElement>('[data-wordmark-echo-layer]')];
    const geometry = JSON.stringify([
      width,
      height,
      matrix.a,
      matrix.d,
      matrix.e - originX,
      matrix.f - originY,
      mod(col, 4),
      mod(row, 4),
      media.matches,
      ...layers.map((layer) => {
        const fill = layer.querySelector('.word-echo-fill');
        const ink = layer.querySelector('.word-echo-dither');
        if (!fill || !ink) return null;
        const style = getComputedStyle(fill);
        const color = getComputedStyle(ink);
        return [
          fill.textContent,
          fill.getAttribute('x'),
          fill.getAttribute('y'),
          fill.getAttribute('textLength'),
          style.font,
          style.letterSpacing,
          style.fill,
          color.fill,
          color.fillOpacity,
        ];
      }),
    ]);
    if (
      geometry === previousGeometry &&
      layers.every((layer) => layer.querySelector('[data-wordmark-raster]'))
    )
      return;
    previousGeometry = geometry;
    for (const animation of animations.splice(0)) animation.cancel();
    canvas.width = width;
    canvas.height = height;
    const durationToken = getComputedStyle(root)
      .getPropertyValue('--motion-wordmark-warp-duration')
      .trim();
    const duration = Number.parseFloat(durationToken) * (durationToken.endsWith('ms') ? 1 : 1000);
    for (const [index, layer] of layers.entries()) {
      const fill = layer.querySelector<SVGTextElement>('.word-echo-fill');
      const dither = layer.querySelector<SVGTextElement>('.word-echo-dither');
      if (!fill || !dither) continue;
      const style = getComputedStyle(fill);
      const ink = getComputedStyle(dither);
      const background = color(style.fill);
      const foreground = color(ink.fill);
      const coverage = Number.parseFloat(ink.fillOpacity);
      const mixed = foreground.map((channel, i) =>
        Math.round(channel * coverage + (background[i] ?? 0) * (1 - coverage)),
      );
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, width, height);
      context.setTransform(
        matrix.a / stepX,
        0,
        0,
        matrix.d / stepY,
        (matrix.e - originX) / stepX,
        (matrix.f - originY) / stepY,
      );
      context.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily;
      context.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing;
      context.textBaseline = 'alphabetic';
      const text = fill.textContent;
      const measured = context.measureText(text).width;
      const target = Number(fill.getAttribute('textLength'));
      if (!measured || !target) continue;
      context.translate(Number(fill.getAttribute('x')), Number(fill.getAttribute('y')));
      context.scale(target / measured, 1);
      context.fillStyle = '#fff';
      context.fillText(text, 0, 0);
      const pixels = context.getImageData(0, 0, width, height);
      const threshold = thresholds[index] ?? 0;
      // Classify the silhouette once, then crop transparent rows/columns.
      const mask = new Uint8Array(width * height);
      const inside = (x: number, y: number) =>
        x >= 0 &&
        x < width &&
        y >= 0 &&
        y < height &&
        (pixels.data[(y * width + x) * 4 + 3] ?? 0) >= 128;
      let minX = width,
        minY = height,
        maxX = -1,
        maxY = -1;
      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          const solid = inside(x, y);
          const near = inside(x - 1, y) || inside(x + 1, y) || inside(x, y - 1) || inside(x, y + 1);
          if (!solid && !near) continue;
          mask[y * width + x] = solid ? 1 : 3;
          minX = Math.min(minX, x);
          minY = Math.min(minY, y);
          maxX = Math.max(maxX, x);
          maxY = Math.max(maxY, y);
        }
      }
      if (maxX < minX || maxY < minY) continue;
      const rowColors = Array.from({ length: maxY - minY + 1 }, (_, index) => {
        const strength = Math.max(0, 1 - (2 * index) / Math.max(1, maxY - minY));
        return mixed.map((channel, i) =>
          Math.round((background[i] ?? 0) + (channel - (background[i] ?? 0)) * strength),
        );
      });
      minX = Math.max(0, minX - 1);
      maxX = Math.min(width - 1, maxX + 1);
      const frameWidth = maxX - minX + 1,
        frameHeight = maxY - minY + 1;
      const columns = Math.max(1, Math.min(8, Math.floor(8192 / frameWidth)));
      const maxRows = Math.max(
        1,
        Math.min(
          Math.floor(8192 / frameHeight),
          Math.floor(2_000_000 / (frameWidth * columns * frameHeight)),
        ),
      );
      const count = media.matches ? 1 : Math.min(48, columns * maxRows);
      const atlasColumns = Math.min(count, columns);
      atlas.width = frameWidth * atlasColumns;
      atlas.height = frameHeight * Math.ceil(count / atlasColumns);
      const output = atlasContext.createImageData(atlas.width, atlas.height);
      const packed = new Uint32Array(output.data.buffer);
      // Pack RGBA once per row using the same native typed-array byte order as ImageData.
      const palette = new Uint8ClampedArray((rowColors.length + 1) * 4);
      palette.set([...background, 255]);
      for (const [index, rgb] of rowColors.entries()) palette.set([...rgb, 255], (index + 1) * 4);
      const colors = new Uint32Array(palette.buffer);
      const backgroundPixel = colors[0] ?? 0;
      // Only three horizontal shifts can occur. Rasterize each row for those shifts once,
      // then assemble the same phases by copying complete packed rows.
      const shiftRows = [
        new Uint32Array(frameWidth * frameHeight),
        new Uint32Array(frameWidth * frameHeight),
        new Uint32Array(frameWidth * frameHeight),
      ] as const;
      for (const [shiftIndex, rows] of shiftRows.entries()) {
        const shift = shiftIndex - 1;
        for (let y = minY; y <= maxY; y += 1) {
          const patternRow = bayer[mod(-row - y - 1, 4)];
          const foregroundPixel = colors[y - minY + 1] ?? backgroundPixel;
          const dest = (y - minY) * frameWidth - minX;
          const source = y * width - shift;
          for (let x = minX; x <= maxX; x += 1) {
            const sourceX = x - shift;
            const value = sourceX >= 0 && sourceX < width ? mask[source + x] : 0;
            if (!value) continue;
            rows[dest + x] =
              value === 1 && (patternRow?.[mod(col + x, 4)] ?? 16) < threshold
                ? foregroundPixel
                : backgroundPixel;
          }
        }
      }
      for (let phase = 0; phase < count; phase += 1) {
        const angle = (phase * Math.PI * 2) / count;
        const tileX = (phase % atlasColumns) * frameWidth;
        const tileY = Math.floor(phase / atlasColumns) * frameHeight;
        for (let y = minY; y <= maxY; y += 1) {
          const shift = count === 1 ? 0 : Math.round(Math.sin(y / 12 + angle));
          const source = (y - minY) * frameWidth;
          const destination = (tileY + y - minY) * atlas.width + tileX;
          const rows = shiftRows[shift + 1] ?? shiftRows[1];
          packed.set(rows.subarray(source, source + frameWidth), destination);
        }
      }
      atlasContext.putImageData(output, 0, 0);
      let raster = layer.querySelector<SVGSVGElement>('svg[data-wordmark-raster]');
      if (!raster) {
        layer.querySelector('[data-wordmark-raster]')?.remove();
        raster = document.createElementNS(namespace, 'svg');
        raster.setAttribute('data-wordmark-raster', '');
        raster.setAttribute('preserveAspectRatio', 'none');
        raster.setAttribute('overflow', 'hidden');
        layer.append(raster);
      }
      let image = raster.querySelector('image');
      if (!image) {
        image = document.createElementNS(namespace, 'image');
        image.setAttribute('preserveAspectRatio', 'none');
        raster.append(image);
      }
      raster.setAttribute('x', String((originX + minX * stepX - matrix.e) / matrix.a));
      raster.setAttribute('y', String((originY + minY * stepY - matrix.f) / matrix.d));
      raster.setAttribute('width', String((frameWidth * stepX) / matrix.a));
      raster.setAttribute('height', String((frameHeight * stepY) / matrix.d));
      raster.setAttribute('viewBox', '0 0 ' + String(frameWidth) + ' ' + String(frameHeight));
      image.setAttribute('width', String(atlas.width));
      image.setAttribute('height', String(atlas.height));
      image.setAttribute('href', atlas.toDataURL('image/png'));
      if (count > 1 && Number.isFinite(duration) && duration > 0) {
        const frames = Array.from({ length: count + 1 }, (_, index) => {
          const phase = index % count;
          return {
            offset: index / count,
            easing: 'steps(1, end)',
            transform:
              'translate(' +
              String(-(phase % atlasColumns) * frameWidth) +
              'px, ' +
              String(-Math.floor(phase / atlasColumns) * frameHeight) +
              'px)',
          };
        });
        const animation = image.animate(frames, { duration, iterations: Infinity });
        animation.pause();
        animation.currentTime = 0;
        animations.push(animation);
      }
      fill.setAttribute('visibility', 'hidden');
      dither.setAttribute('visibility', 'hidden');
    }
    syncPlayback();
  }
  function schedule() {
    if (!disposed && !frame) frame = requestAnimationFrame(sync);
  }
  sync();
  const intersection =
    typeof IntersectionObserver === 'undefined'
      ? null
      : new IntersectionObserver(([entry]) => {
          visible = entry?.isIntersecting ?? false;
          syncPlayback();
        });
  intersection?.observe(root);
  document.addEventListener('visibilitychange', syncPlayback);
  const stopStartup = onSiteMotionReady(syncPlayback);
  media.addEventListener('change', schedule);
  const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule);
  resize?.observe(root);
  const mutations = new MutationObserver(() => {
    if (
      [...root.querySelectorAll('[data-wordmark-echo-layer]')].some(
        (layer) => !layer.querySelector('[data-wordmark-raster]'),
      )
    )
      schedule();
  });
  mutations.observe(root, { childList: true, subtree: true });
  return () => {
    disposed = true;
    stopStartup();
    if (frame) cancelAnimationFrame(frame);
    resize?.disconnect();
    intersection?.disconnect();
    document.removeEventListener('visibilitychange', syncPlayback);
    media.removeEventListener('change', schedule);
    for (const animation of animations.splice(0)) animation.cancel();
    mutations.disconnect();
    for (const image of root.querySelectorAll('[data-wordmark-raster]')) image.remove();
    for (const text of root.querySelectorAll('.word-echo-fill, .word-echo-dither'))
      text.removeAttribute('visibility');
  };
}
