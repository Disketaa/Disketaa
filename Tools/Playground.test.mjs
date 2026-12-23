import assert from 'node:assert/strict';
import { test } from 'node:test';
import { families, weights, loadFont } from '../Source/Debug/Fonts.ts';

test('only approved local families and weights are offered', () => {
  assert.deepEqual(families, ['Onest', 'Silkscreen']);
  assert.deepEqual(weights('Silkscreen'), [400]);
  assert.deepEqual(weights('Onest'), [100, 200, 300, 400, 500, 600, 700, 800, 900]);
  assert.deepEqual(weights('Pixelify Sans'), []);
});

test('local font requests share pending and loaded promises; failures permit retry', async (t) => {
  const requests = [];
  const originalDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  t.after(() => {
    for (const [key, descriptor] of [
      ['document', originalDocument],
      ['window', originalWindow],
    ]) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
  });

  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: {
      fonts: {
        load(font) {
          return new Promise((resolve) => requests.push({ font, resolve }));
        },
      },
    },
  });
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: { setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout },
  });

  await assert.rejects(loadFont('Silkscreen', 700), /Unsupported/);
  assert.equal(requests.length, 0);

  const first = loadFont('Silkscreen', 400);
  assert.equal(loadFont('Silkscreen', 400), first);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].font, '400 16px "Silkscreen"');
  requests[0].resolve([{ status: 'loaded' }]);
  await first;
  assert.equal(loadFont('Silkscreen', 400), first);
  assert.equal(requests.length, 1);

  const failed = loadFont('Onest', 700);
  const rejection = assert.rejects(failed, /Could not load font/);
  requests[1].resolve([]);
  await rejection;

  const retry = loadFont('Onest', 700);
  assert.notEqual(retry, failed);
  assert.equal(requests.length, 3);
  assert.equal(requests[2].font, '700 16px "Onest"');
  requests[2].resolve([{ status: 'loaded' }]);
  await retry;
});
