import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import sharp from 'sharp';
import {
  assetKey,
  checkMedia,
  discoverAssets,
  expectedOutputs,
  fitVideoDimensions,
  normalizeConfig,
  optimizeSvg,
  runMedia,
  stableStringify,
  videoArguments,
} from './Media.mjs';

const quiet = { log() {} };

test('media cache keys depend on content and processing parameters', () => {
  const config = normalizeConfig();
  const asset = { input: 'Pixel.png', kind: 'image', pixelArt: true };
  assert.equal(stableStringify({ b: 1, a: 2 }), stableStringify({ a: 2, b: 1 }));
  assert.equal(assetKey('one', asset, config), assetKey('one', { ...asset }, config));
  assert.notEqual(assetKey('one', asset, config), assetKey('two', asset, config));
  assert.notEqual(
    assetKey('one', asset, config),
    assetKey('one', { ...asset, quality: 90 }, config),
  );
});

test('output planning rejects lossy PixelArt and invalid video formats', () => {
  const config = normalizeConfig();
  assert.throws(
    () =>
      expectedOutputs(
        { input: 'Pixel.png', kind: 'image', pixelArt: true, formats: ['jpeg'] },
        config,
      ),
    /lossy JPEG/,
  );
  assert.throws(
    () => expectedOutputs({ input: 'Demo.mov', kind: 'video', formats: ['png'] }, config),
    /Invalid video output format/,
  );
  assert.deepEqual(fitVideoDimensions(1920, 1080, 1280, 720), { width: 1280, height: 720 });
  assert.deepEqual(fitVideoDimensions(640, 360, 1280, 720), { width: 640, height: 360 });
  assert.throws(
    () =>
      discoverAssets(
        normalizeConfig({
          assets: [
            { input: 'Same.png', kind: 'image', formats: ['webp'] },
            { input: 'Same.jpg', kind: 'image', formats: ['webp'] },
          ],
        }),
        '/Originals',
      ),
    /output collision/,
  );
});

test('video arguments remove decorative audio and bound loop duration', () => {
  const args = videoArguments(
    'input.mov',
    'output.webm',
    'webm',
    { decorative: true, quality: 30, maxDuration: 5 },
    { width: 1920, height: 1080 },
    { width: 1280, height: 720 },
  );
  assert.ok(args.includes('-an'));
  assert.ok(!args.includes('0:a?'));
  assert.ok(args.includes('libvpx-vp9'));
  assert.deepEqual(args.slice(args.indexOf('-t'), args.indexOf('-t') + 2), ['-t', '5']);
});

test('SVG optimization preserves identifiers and geometry', () => {
  const source =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><!-- remove --><defs><linearGradient id="Gradient"><stop offset="0" stop-color="red"/></linearGradient></defs><rect id="Box" width="10" height="10" fill="url(#Gradient)"/></svg>';
  const result = optimizeSvg(source);
  assert.match(result, /id="Gradient"/);
  assert.match(result, /id="Box"/);
  assert.match(result, /viewBox="0 0 10 10"/);
  assert.match(result, /<rect/);
  assert.doesNotMatch(result, /remove/);
});

test('media pipeline caches content and detects modified outputs without writing', async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'disketaa-media-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const originals = join(root, 'Originals');
  mkdirSync(originals);
  const input = join(originals, 'Pixel.png');
  const pixels = Buffer.from([255, 0, 0, 255, 0, 0, 255, 255]);
  await sharp(pixels, { raw: { width: 2, height: 1, channels: 4 } })
    .png()
    .toFile(input);
  const original = readFileSync(input);
  const config = normalizeConfig({
    originals: 'Originals',
    prepared: 'Prepared',
    cache: 'Cache',
    assets: [
      {
        input: 'Pixel.png',
        kind: 'image',
        pixelArt: true,
        formats: ['png', 'webp', 'avif'],
        width: 4,
        height: 2,
        maxBytes: 10000,
      },
    ],
  });
  const first = await runMedia({ root, config, logger: quiet });
  assert.equal(first.processed, 1);
  assert.deepEqual(readFileSync(input), original);
  const png = join(root, 'Prepared', 'Pixel.png');
  const webp = join(root, 'Prepared', 'Pixel.webp');
  const avif = join(root, 'Prepared', 'Pixel.avif');
  const { data, info } = await sharp(readFileSync(png)).raw().toBuffer({ resolveWithObject: true });
  assert.equal(info.width, 4);
  assert.equal(info.height, 2);
  assert.deepEqual([...data.subarray(0, 4)], [255, 0, 0, 255]);
  assert.deepEqual([...data.subarray(8, 12)], [0, 0, 255, 255]);
  for (const output of [webp, avif])
    assert.deepEqual(
      await sharp(readFileSync(output)).ensureAlpha().raw().toBuffer(),
      await sharp(readFileSync(png)).ensureAlpha().raw().toBuffer(),
    );
  const modified = statSync(webp).mtimeMs;
  const second = await runMedia({ root, config, logger: quiet });
  assert.equal(second.skipped, 1);
  assert.equal(statSync(webp).mtimeMs, modified);
  const cache = readFileSync(join(root, 'Cache', 'cache.json'), 'utf8');
  const checked = await checkMedia({ root, config });
  assert.equal(checked.ok, true, checked.problems.join('\n'));
  assert.equal(readFileSync(join(root, 'Cache', 'cache.json'), 'utf8'), cache);
  const changedConfig = normalizeConfig({
    ...config,
    assets: [{ ...config.assets[0], quality: 90 }],
  });
  const stale = await checkMedia({ root, config: changedConfig });
  assert.equal(stale.ok, false);
  assert.ok(stale.problems.some((problem) => problem.includes('stale cache')));
  const tampered = 'not an image';
  writeFileSync(webp, tampered);
  const failed = await checkMedia({ root, config });
  assert.equal(failed.ok, false);
  assert.ok(failed.problems.some((problem) => problem.includes('content changed')));
  assert.equal(readFileSync(webp, 'utf8'), tampered);
});
