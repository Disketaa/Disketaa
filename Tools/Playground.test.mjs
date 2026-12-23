import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  presets,
  families,
  pixelFamilies,
  otherFamilies,
  weights,
  loadFont,
} from '../Source/Debug/Fonts.ts';

test('all ten presets use supported family/weight pairs', () => {
  assert.deepEqual(
    presets.map(({ name }) => name),
    [
      'Pixel',
      'Digital',
      'Editorial',
      'Geometric',
      'Swiss',
      'Expressive',
      'Bitmap',
      'Terminal',
      'Fashion',
      'Brutalist',
    ],
  );
  assert.equal(pixelFamilies.length, 10);
  assert.equal(new Set([...pixelFamilies, ...otherFamilies]).size, families.length);
  for (const family of pixelFamilies) {
    assert.ok(families.includes(family));
    assert.ok(!otherFamilies.includes(family));
    assert.ok(weights(family).includes(400));
  }
  for (const { heading, headingWeight, body, bodyWeight } of presets) {
    for (const [family, weight] of [
      [heading, headingWeight],
      [body, bodyWeight],
    ]) {
      assert.ok(families.includes(family));
      assert.ok(weights(family).includes(weight));
    }
  }
});

test('font requests share pending and loaded promises; failures permit retry', async (t) => {
  const links = [];
  const fontLoads = [];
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
      createElement(tag) {
        assert.equal(tag, 'link');
        const events = new Map();
        return {
          removed: false,
          addEventListener(name, callback) {
            events.set(name, callback);
          },
          emit(name) {
            events.get(name)?.();
          },
          remove() {
            this.removed = true;
          },
        };
      },
      head: {
        append(link) {
          links.push(link);
        },
      },
      fonts: {
        load(font) {
          fontLoads.push(font);
          return Promise.resolve([{ status: 'loaded' }]);
        },
      },
    },
  });
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: { setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout },
  });

  await assert.rejects(loadFont('Archivo Black', 700), /Unsupported/);
  assert.equal(links.length, 0);

  const first = loadFont('Archivo Black', 400);
  assert.equal(loadFont('Archivo Black', 400), first);
  assert.equal(links.length, 1);
  assert.equal(
    links[0].href,
    'https://fonts.googleapis.com/css2?family=Archivo+Black:wght@400&display=swap',
  );
  links[0].emit('load');
  await first;
  assert.equal(loadFont('Archivo Black', 400), first);
  assert.equal(links.length, 1);
  assert.deepEqual(fontLoads, ['400 16px "Archivo Black"']);

  const failed = loadFont('Space Mono', 700);
  const rejection = assert.rejects(failed, /Could not load stylesheet/);
  links[1].emit('error');
  await rejection;
  assert.equal(links[1].removed, true);

  const retry = loadFont('Space Mono', 700);
  assert.notEqual(retry, failed);
  assert.equal(links.length, 3);
  links[2].emit('load');
  await retry;
  assert.equal(links[2].removed, false);
});
