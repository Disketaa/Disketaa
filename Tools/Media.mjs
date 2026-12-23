import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { basename, extname, join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import ffmpeg from '@ffmpeg-installer/ffmpeg';
import ffprobe from '@ffprobe-installer/ffprobe';
import sharp from 'sharp';
import { optimize, VERSION as svgoVersion } from 'svgo';
import defaultConfig from './MediaConfig.mjs';

const execFileAsync = promisify(execFile);
const pipelineVersion = 1;
const imageFormats = new Set(['png', 'jpeg', 'webp', 'avif']);
const videoFormats = new Set(['webm', 'mp4']);
const videoExtensions = new Set(['.mp4', '.mov', '.webm', '.mkv', '.avi']);
const imageExtensions = new Set(['.png', '.jpg', '.jpeg', '.webp', '.avif']);
const documentationExtensions = new Set(['.md', '.txt', '.json']);
const svgPlugins = [
  { name: 'removeComments', active: true },
  { name: 'removeMetadata', active: true },
  { name: 'removeEditorsNSData', active: true },
  { name: 'removeXMLProcInst', active: true },
  { name: 'removeDoctype', active: true },
];

function slash(path) {
  return path.replaceAll('\\', '/');
}

function hash(value) {
  return createHash('sha256').update(value).digest('hex');
}

function fileInfo(path) {
  const data = readFileSync(path);
  return { bytes: data.length, sha256: hash(data) };
}

export function stableStringify(value) {
  if (value === undefined) return 'null';
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  return `{${Object.keys(value)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`)
    .join(',')}}`;
}

export function normalizeConfig(config = {}) {
  return {
    ...defaultConfig,
    ...config,
    video: {
      ...defaultConfig.video,
      ...config.video,
      poster: { ...defaultConfig.video.poster, ...config.video?.poster },
    },
    image: { ...defaultConfig.image, ...config.image },
    pixelArt: { ...defaultConfig.pixelArt, ...config.pixelArt },
    svg: { ...defaultConfig.svg, ...config.svg },
    assets: config.assets ?? defaultConfig.assets,
  };
}

function kindFor(path) {
  const extension = extname(path).toLowerCase();
  if (extension === '.svg') return 'svg';
  if (imageExtensions.has(extension)) return 'image';
  if (videoExtensions.has(extension)) return 'video';
  throw new Error(`Unsupported media original: ${path}`);
}

function listOriginals(folder) {
  if (!existsSync(folder)) return [];
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name.startsWith('.')) return [];
    const path = join(folder, entry.name);
    if (entry.isDirectory())
      return listOriginals(path).map((name) => slash(join(entry.name, name)));
    return documentationExtensions.has(extname(entry.name).toLowerCase()) ? [] : [entry.name];
  });
}

export function discoverAssets(config, originals) {
  originals = resolve(originals);
  const listed = config.assets.length
    ? config.assets
    : listOriginals(originals).map((input) => ({ input }));
  const seen = new Set();
  const assets = listed.map((entry) => {
    if (!entry.input) throw new Error('Every media asset needs an input path.');
    const input = slash(entry.input);
    const inputPath = resolve(originals, input);
    if (inputPath !== originals && !inputPath.startsWith(originals + sep))
      throw new Error(`Media input escapes Originals: ${input}`);
    if (seen.has(input)) throw new Error(`Duplicate media input: ${input}`);
    seen.add(input);
    return { ...entry, input, kind: entry.kind ?? kindFor(input) };
  });
  const outputs = new Set();
  for (const asset of assets)
    for (const output of expectedOutputs(asset, config)) {
      if (outputs.has(output.path)) throw new Error(`Media output collision: ${output.path}`);
      outputs.add(output.path);
    }
  return assets;
}

export function optionsFor(asset, config) {
  const base =
    asset.kind === 'video'
      ? config.video
      : asset.kind === 'image'
        ? asset.pixelArt
          ? config.pixelArt
          : config.image
        : config.svg;
  const overrides = { ...asset };
  delete overrides.input;
  delete overrides.kind;
  const options = { ...base, ...overrides };
  if (asset.kind === 'video') options.poster = { ...base.poster, ...asset.poster };
  return options;
}

function extensionFor(format) {
  if (format === 'jpeg') return 'jpg';
  if (imageFormats.has(format) || videoFormats.has(format)) return format;
  throw new Error(`Unsupported media output format: ${format}`);
}

function outputBase(asset) {
  const base = asset.output ?? basename(asset.input, extname(asset.input));
  if (!base || base === '.' || base === '..' || /[\\/]/.test(base))
    throw new Error(`Invalid media output name: ${base}`);
  return base;
}

export function expectedOutputs(asset, config) {
  const options = optionsFor(asset, config);
  const base = outputBase(asset);
  if (asset.kind === 'svg')
    return [{ path: `${base}.svg`, maxBytes: options.maxBytes, role: 'svg' }];
  if (asset.kind === 'image') {
    if (!Array.isArray(options.formats) || !options.formats.length)
      throw new Error(`No output formats configured for ${asset.input}`);
    if (options.formats.some((format) => !imageFormats.has(format)))
      throw new Error(`Invalid image output format for ${asset.input}`);
    if (new Set(options.formats).size !== options.formats.length)
      throw new Error(`Duplicate image output format for ${asset.input}`);
    if (options.pixelArt && options.formats.includes('jpeg'))
      throw new Error(`PixelArt ${asset.input} cannot use lossy JPEG output.`);
    return options.formats.map((format) => ({
      path: `${base}.${extensionFor(format)}`,
      maxBytes: options.maxBytes,
      role: 'image',
      format,
    }));
  }
  if (!Array.isArray(options.formats) || !options.formats.length)
    throw new Error(`No output formats configured for ${asset.input}`);
  if (options.formats.some((format) => !videoFormats.has(format)))
    throw new Error(`Invalid video output format for ${asset.input}`);
  if (new Set(options.formats).size !== options.formats.length)
    throw new Error(`Duplicate video output format for ${asset.input}`);
  const outputs = options.formats.map((format) => ({
    path: `${base}.${extensionFor(format)}`,
    maxBytes: options.maxBytes,
    role: 'video',
    format,
  }));
  if (options.poster !== false) {
    const poster = options.poster;
    if (!imageFormats.has(poster.format))
      throw new Error(`Invalid poster format for ${asset.input}`);
    outputs.push({
      path: `${base}.poster.${extensionFor(poster.format)}`,
      maxBytes: poster.maxBytes ?? options.maxBytes,
      role: 'poster',
      format: poster.format,
    });
  }
  return outputs;
}

function toolVersions() {
  return {
    pipeline: pipelineVersion,
    sharp: sharp.versions.sharp,
    svgo: svgoVersion,
    ffmpeg: process.env.FFMPEG_PATH || ffmpeg.path,
    ffprobe: process.env.FFPROBE_PATH || ffprobe.path,
  };
}

export function assetKey(inputHash, asset, config) {
  return hash(
    stableStringify({
      inputHash,
      options: optionsFor(asset, config),
      tools: toolVersions(),
    }),
  );
}

function cacheFile(paths) {
  return join(paths.cache, 'cache.json');
}

function readCache(paths) {
  const path = cacheFile(paths);
  if (!existsSync(path)) return { version: pipelineVersion, assets: {} };
  const cache = JSON.parse(readFileSync(path, 'utf8'));
  if (cache.version !== pipelineVersion || !cache.assets)
    throw new Error(`Unsupported media cache: ${path}`);
  return cache;
}

function writeCache(paths, cache) {
  mkdirSync(paths.cache, { recursive: true });
  const path = cacheFile(paths);
  const temporary = `${path}.tmp`;
  writeFileSync(temporary, stableStringify(cache) + '\n');
  copyFileSync(temporary, path);
  rmSync(temporary, { force: true });
}

function cachedOutput(paths, output, entry) {
  const path = join(paths.prepared, output.path);
  if (!existsSync(path)) return { ok: false, reason: 'missing' };
  const actual = fileInfo(path);
  const expected = entry?.outputs?.[output.path];
  if (!expected) return { ok: false, reason: 'not registered' };
  if (output.maxBytes !== null && actual.bytes > output.maxBytes)
    return { ok: false, reason: 'over weight limit' };
  if (actual.bytes !== expected.bytes || actual.sha256 !== expected.sha256)
    return { ok: false, reason: 'content changed' };
  return { ok: true, info: actual };
}

async function run(command, args) {
  try {
    return await execFileAsync(command, args, {
      maxBuffer: 16 * 1024 * 1024,
      windowsHide: true,
    });
  } catch (error) {
    const detail = error.stderr?.toString().trim() || error.message;
    throw new Error(`${basename(command)} failed (exit ${error.code ?? 1}): ${detail}`, {
      cause: error,
    });
  }
}

export async function probeVideo(path, binary = ffprobe.path) {
  const { stdout } = await run(binary, [
    '-v',
    'error',
    '-show_format',
    '-show_streams',
    '-of',
    'json',
    path,
  ]);
  return JSON.parse(stdout);
}

export function fitVideoDimensions(width, height, maxWidth, maxHeight) {
  if (![width, height, maxWidth, maxHeight].every((value) => value > 0))
    throw new Error('Video dimensions and limits must be positive numbers.');
  const ratio = Math.min(1, maxWidth / width, maxHeight / height);
  return {
    width: Math.max(2, Math.floor((width * ratio) / 2) * 2),
    height: Math.max(2, Math.floor((height * ratio) / 2) * 2),
  };
}

function videoStream(probe) {
  const stream = probe.streams?.find((item) => item.codec_type === 'video');
  if (!stream?.width || !stream?.height) throw new Error('Video stream has no dimensions.');
  return stream;
}

function scaleFilter(source, target) {
  return source.width === target.width && source.height === target.height
    ? []
    : ['-vf', `scale=${target.width}:${target.height}:flags=lanczos`];
}

export function videoArguments(input, output, format, options, source, target) {
  const args = ['-y', '-i', input, '-map', '0:v:0'];
  if (options.decorative) args.push('-an');
  else args.push('-map', '0:a?');
  args.push('-map_metadata', '-1', '-map_chapters', '-1', ...scaleFilter(source, target));
  if (options.maxDuration !== null && options.maxDuration !== undefined)
    args.push('-t', String(options.maxDuration));
  if (format === 'webm') {
    args.push('-c:v', 'libvpx-vp9', '-crf', String(options.quality), '-b:v', '0');
    if (!options.decorative) args.push('-c:a', 'libopus');
  } else {
    args.push(
      '-c:v',
      'libx264',
      '-preset',
      'medium',
      '-crf',
      String(options.quality),
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
    );
    if (!options.decorative) args.push('-c:a', 'aac');
  }
  args.push(output);
  return args;
}

function applyImageFormat(image, format, options) {
  if (format === 'png') return image.png({ compressionLevel: 9 });
  if (format === 'jpeg') {
    if (options.pixelArt) throw new Error('PixelArt cannot use lossy JPEG output.');
    return image.jpeg({ quality: options.quality, mozjpeg: true });
  }
  if (format === 'webp')
    return image.webp({
      quality: options.quality,
      lossless: Boolean(options.pixelArt),
      effort: options.pixelArt ? 4 : 6,
    });
  if (format === 'avif')
    return image.avif({
      quality: options.quality,
      lossless: Boolean(options.pixelArt),
      effort: options.pixelArt ? 4 : 6,
    });
  throw new Error(`Unsupported image format: ${format}`);
}

async function processImage(asset, input, temporary, options) {
  const source = readFileSync(input);
  const metadata = await sharp(source).metadata();
  if (options.pixelArt && ['jpeg', 'jpg'].includes(metadata.format))
    throw new Error(`PixelArt original must be lossless, not ${metadata.format}: ${asset.input}`);
  const base = outputBase(asset);
  for (const format of options.formats) {
    let image = sharp(source);
    const width = options.width ?? options.maxWidth;
    const height = options.height ?? options.maxHeight;
    if (width || height)
      image = image.resize({
        width,
        height,
        fit: 'inside',
        withoutEnlargement: !options.pixelArt || !(options.width || options.height),
        kernel: options.pixelArt ? sharp.kernel.nearest : sharp.kernel.lanczos3,
      });
    await applyImageFormat(image, format, options).toFile(
      join(temporary, `${base}.${extensionFor(format)}`),
    );
  }
}

async function processVideo(asset, input, temporary, options, binaries) {
  const probe = await probeVideo(input, binaries.ffprobe);
  const stream = videoStream(probe);
  const source = { width: stream.width, height: stream.height };
  const target = fitVideoDimensions(
    source.width,
    source.height,
    options.maxWidth,
    options.maxHeight,
  );
  const base = outputBase(asset);
  for (const format of options.formats) {
    const output = join(temporary, `${base}.${extensionFor(format)}`);
    await run(binaries.ffmpeg, videoArguments(input, output, format, options, source, target));
  }
  if (options.poster !== false) {
    const poster = options.poster;
    const frame = join(temporary, `${base}.poster.png`);
    const posterTarget = fitVideoDimensions(
      source.width,
      source.height,
      poster.maxWidth ?? target.width,
      poster.maxHeight ?? target.height,
    );
    const frameArgs = [
      '-y',
      '-ss',
      String(poster.posterTime ?? options.posterTime ?? 0),
      '-i',
      input,
      '-map',
      '0:v:0',
      '-frames:v',
      '1',
      '-an',
      ...scaleFilter(source, posterTarget),
      frame,
    ];
    await run(binaries.ffmpeg, frameArgs);
    let image = sharp(readFileSync(frame));
    if (poster.width || poster.height || poster.maxWidth || poster.maxHeight)
      image = image.resize({
        width: poster.width ?? poster.maxWidth ?? posterTarget.width,
        height: poster.height ?? poster.maxHeight ?? posterTarget.height,
        fit: 'inside',
        withoutEnlargement: true,
        kernel: sharp.kernel.lanczos3,
      });
    await applyImageFormat(image, poster.format, { ...poster, pixelArt: false }).toFile(
      join(temporary, `${base}.poster.${extensionFor(poster.format)}`),
    );
    rmSync(frame, { force: true });
  }
}

export function optimizeSvg(source) {
  const result = optimize(source, { plugins: svgPlugins });
  if (!result.data.includes('<svg')) throw new Error('SVGO returned invalid SVG.');
  return result.data;
}

async function processAsset(asset, input, paths, options, binaries) {
  const temporary = join(paths.cache, 'tmp', hash(asset.input + Date.now()));
  mkdirSync(temporary, { recursive: true });
  try {
    if (asset.kind === 'svg')
      writeFileSync(
        join(temporary, `${outputBase(asset)}.svg`),
        optimizeSvg(readFileSync(input, 'utf8')),
      );
    else if (asset.kind === 'image') await processImage(asset, input, temporary, options);
    else await processVideo(asset, input, temporary, options, binaries);
    const outputs = {};
    for (const output of expectedOutputs(asset, paths.config)) {
      const path = join(temporary, output.path);
      const info = fileInfo(path);
      if (output.maxBytes !== null && info.bytes > output.maxBytes)
        throw new Error(
          `${output.path} is ${info.bytes} bytes; limit is ${output.maxBytes}. Lower quality or dimensions.`,
        );
      outputs[output.path] = info;
    }
    mkdirSync(paths.prepared, { recursive: true });
    for (const output of expectedOutputs(asset, paths.config))
      copyFileSync(join(temporary, output.path), join(paths.prepared, output.path));
    return outputs;
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
}

function pathsFor(root, config) {
  return {
    originals: resolve(root, config.originals),
    prepared: resolve(root, config.prepared),
    cache: resolve(root, config.cache),
    config,
  };
}

export async function runMedia({
  root = resolve(import.meta.dirname, '..'),
  config = defaultConfig,
  logger = console,
} = {}) {
  const normalized = normalizeConfig(config);
  const paths = pathsFor(root, normalized);
  const assets = discoverAssets(normalized, paths.originals);
  const cache = readCache(paths);
  const binaries = {
    ffmpeg: process.env.FFMPEG_PATH || ffmpeg.path,
    ffprobe: process.env.FFPROBE_PATH || ffprobe.path,
  };
  const report = { processed: 0, skipped: 0, assets: assets.length };
  for (const asset of assets) {
    const input = join(paths.originals, asset.input);
    if (!existsSync(input)) throw new Error(`Missing media original: ${asset.input}`);
    const inputHash = hash(readFileSync(input));
    const key = assetKey(inputHash, asset, normalized);
    const previous = cache.assets[asset.input];
    const outputs = expectedOutputs(asset, normalized);
    const canSkip =
      previous?.key === key &&
      Object.keys(previous.outputs).length === outputs.length &&
      outputs.every((output) => cachedOutput(paths, output, previous).ok);
    if (canSkip) {
      report.skipped += 1;
      logger.log(`SKIP ${asset.input} (content and parameters unchanged)`);
      continue;
    }
    logger.log(`PROCESS ${asset.input}`);
    const processed = await processAsset(
      asset,
      input,
      paths,
      optionsFor(asset, normalized),
      binaries,
    );
    for (const oldPath of Object.keys(previous?.outputs ?? {}))
      if (!outputs.some((output) => output.path === oldPath))
        rmSync(join(paths.prepared, oldPath), { force: true });
    cache.assets[asset.input] = { key, inputHash, outputs: processed };
    writeCache(paths, cache);
    report.processed += 1;
  }
  return report;
}

async function validateOutput(output, path, options, input, ffprobeBinary) {
  if (output.role === 'svg') {
    const expected = optimizeSvg(readFileSync(input, 'utf8'));
    if (expected !== readFileSync(path, 'utf8')) return 'SVG differs from the optimized original';
    return null;
  }
  if (output.role === 'image' || output.role === 'poster') {
    const metadata = await sharp(readFileSync(path)).metadata();
    const actual =
      metadata.format === 'jpg' ? 'jpeg' : metadata.format === 'heif' ? 'avif' : metadata.format;
    if (actual !== output.format) return `expected ${output.format}, found ${actual}`;
    if (options.maxWidth && metadata.width > options.maxWidth) return 'width exceeds limit';
    if (options.maxHeight && metadata.height > options.maxHeight) return 'height exceeds limit';
    return null;
  }
  const probe = await probeVideo(path, ffprobeBinary);
  const streams = probe.streams ?? [];
  const stream = videoStream(probe);
  if (options.maxWidth && stream.width > options.maxWidth) return 'width exceeds limit';
  if (options.maxHeight && stream.height > options.maxHeight) return 'height exceeds limit';
  if (options.decorative && streams.some((item) => item.codec_type === 'audio'))
    return 'decorative video contains an audio stream';
  const duration = Number(probe.format?.duration);
  if (
    options.maxDuration !== null &&
    options.maxDuration !== undefined &&
    duration > options.maxDuration + 0.1
  )
    return `duration ${duration}s exceeds ${options.maxDuration}s`;
  return null;
}

export async function checkMedia({
  root = resolve(import.meta.dirname, '..'),
  config = defaultConfig,
} = {}) {
  const normalized = normalizeConfig(config);
  const paths = pathsFor(root, normalized);
  const assets = discoverAssets(normalized, paths.originals);
  const cache = readCache(paths);
  const problems = [];
  const expectedPaths = new Set();
  for (const asset of assets) {
    const input = join(paths.originals, asset.input);
    if (!existsSync(input)) {
      problems.push(`${asset.input}: missing original`);
      continue;
    }
    const options = optionsFor(asset, normalized);
    const key = assetKey(hash(readFileSync(input)), asset, normalized);
    const entry = cache.assets[asset.input];
    if (!entry) problems.push(`${asset.input}: no cache entry; run npm run media`);
    else if (entry.key !== key) problems.push(`${asset.input}: stale cache; run npm run media`);
    for (const output of expectedOutputs(asset, normalized)) {
      expectedPaths.add(output.path);
      const path = join(paths.prepared, output.path);
      const state = cachedOutput(paths, output, entry);
      if (!state.ok) {
        problems.push(`${output.path}: ${state.reason}`);
        continue;
      }
      if (output.maxBytes !== null && state.info.bytes > output.maxBytes)
        problems.push(`${output.path}: exceeds ${output.maxBytes} bytes`);
      try {
        const problem = await validateOutput(
          output,
          path,
          options,
          input,
          process.env.FFPROBE_PATH || ffprobe.path,
        );
        if (problem) problems.push(`${output.path}: ${problem}`);
      } catch (error) {
        problems.push(`${output.path}: ${error.message}`);
      }
    }
  }
  if (existsSync(paths.prepared))
    for (const path of listOriginals(paths.prepared))
      if (!expectedPaths.has(path)) problems.push(`${path}: unregistered prepared file`);
  return { ok: problems.length === 0, problems, assets: assets.length };
}

export async function main() {
  const args = process.argv.slice(2);
  if (args.some((arg) => arg !== '--check') || args.length > 1)
    throw new Error('Usage: node Tools/Media.mjs [--check]');
  if (args[0] === '--check') {
    const result = await checkMedia();
    if (!result.ok) {
      for (const problem of result.problems) console.error(`Media FAIL: ${problem}`);
      return 1;
    }
    console.log(`Media check PASS: ${result.assets} asset(s), no changes written.`);
    return 0;
  }
  const result = await runMedia();
  console.log(
    `Media PASS: ${result.processed} processed, ${result.skipped} cached, ${result.assets} total.`,
  );
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    process.exitCode = await main();
  } catch (error) {
    console.error(`Media FAIL: ${error instanceof Error ? error.message : error}`);
    process.exitCode = 1;
  }
}
