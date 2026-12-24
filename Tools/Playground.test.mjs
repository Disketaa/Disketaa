import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  bodyFamilies,
  families,
  weights,
  loadFont,
  wordmarkFamily,
} from '../Source/Debug/Fonts.ts';
import { normalizeColor, resolveColor } from '../Source/Debug/ColorTokens.ts';
import { validColorSelection } from '../Source/Debug/UseColors.ts';
import { defaultRole } from '../Source/Debug/TypographyTokens.ts';
import { parseTypographySelection } from '../Source/Debug/UseTypography.ts';
import {
  defaultPixelScannerSettings,
  isPixelSize,
  pixelSizes,
} from '../Source/Components/PixelScannerStore.ts';
import {
  configuration,
  defaultSettings,
  loadState,
  persistState,
  validState,
} from '../Source/Debug/PixelScannerState.ts';

test('heading offers wordmark and body offers ten local Cyrillic previews', async () => {
  assert.deepEqual(families, ['Onest', 'Tinylorder', wordmarkFamily, ...bodyFamilies.slice(2)]);
  assert.deepEqual(weights(wordmarkFamily), [400, 700]);
  assert.ok(!bodyFamilies.includes(wordmarkFamily));
  await loadFont(wordmarkFamily, 700);
  assert.deepEqual(weights('Tinylorder'), [400]);
  assert.deepEqual(weights('Onest'), [100, 200, 300, 400, 500, 600, 700, 800, 900]);
  assert.deepEqual(weights('Pixelify Sans'), []);
  assert.equal(bodyFamilies.length, 12);
  assert.equal(new Set(bodyFamilies).size, bodyFamilies.length);
  for (const family of bodyFamilies.slice(2)) assert.ok(weights(family).includes(400));
  assert.deepEqual(weights('Golos Text'), [400, 500, 600, 700, 800, 900]);
  assert.deepEqual(weights('IBM Plex Sans'), [100, 200, 300, 400, 500, 600, 700]);
});

test('typography restores an independent wordmark and migrates two-role previews', () => {
  const heading = { ...defaultRole, family: 'Inter', weight: 600, scale: 1.2 };
  const body = { ...defaultRole, family: 'Manrope', weight: 400 };
  const wordmark = { ...defaultRole, family: 'Literata', weight: 700, scale: 0.9, tracking: 0.02 };
  assert.deepEqual(parseTypographySelection({ heading, body, wordmark }), {
    heading,
    body,
    wordmark,
  });
  assert.deepEqual(parseTypographySelection({ heading, body }), {
    heading,
    body,
    wordmark: { ...defaultRole, family: 'Inter', weight: 600 },
  });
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

  await assert.rejects(loadFont('Tinylorder', 700), /Unsupported/);
  assert.equal(requests.length, 0);

  const first = loadFont('Tinylorder', 400);
  assert.equal(loadFont('Tinylorder', 400), first);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].font, '400 16px "Tinylorder"');
  requests[0].resolve([{ status: 'loaded' }]);
  await first;
  assert.equal(loadFont('Tinylorder', 400), first);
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

test('color preview resolves semantic variables and validates hex selections', () => {
  const values = new Map([
    ['--color-accent', 'var(--primitive-color-gold)'],
    ['--primitive-color-gold', '#ffd22e'],
  ]);
  const computed = { getPropertyValue: (name) => values.get(name) ?? '' };
  assert.equal(resolveColor(computed, '--color-accent'), '#ffd22e');
  assert.equal(normalizeColor('#000'), '#000000');
  assert.equal(validColorSelection({ '--color-accent': '#12abef' }), true);
  assert.equal(validColorSelection({ '--color-unknown': '#12abef' }), false);
  assert.equal(validColorSelection({ '--color-accent': 'red' }), false);
});

function mockDesignTokens(t) {
  const descriptors = [
    ['document', Object.getOwnPropertyDescriptor(globalThis, 'document')],
    ['getComputedStyle', Object.getOwnPropertyDescriptor(globalThis, 'getComputedStyle')],
  ];
  t.after(() => {
    for (const [key, descriptor] of descriptors) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
  });
  const values = new Map([
    ['--color-foreground', '#f7e9ca'],
    ['--color-accent', '#ffd22e'],
    ['--color-background', '#111110'],
    ['--color-muted', '#917f5f'],
    ['--color-divider', '#2d2b25'],
    ['--color-surface-subtle', '#1b1a18'],
    ['--color-media-placeholder', '#272623'],
  ]);
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { documentElement: {} },
  });
  Object.defineProperty(globalThis, 'getComputedStyle', {
    configurable: true,
    value: () => ({ getPropertyValue: (name) => values.get(name) ?? '' }),
  });
}

test('pixel scanner production defaults use semantic colors and approved pixel sizes', () => {
  const settings = defaultSettings();
  assert.equal(settings.opacity, 0.12);
  assert.equal(settings.props.speed, 0.1);
  assert.equal(settings.props.sweepSpeed, 0.06);
  assert.equal(settings.props.bandDensity, 12);
  assert.equal(settings.paused, false);
  assert.equal(settings.props.pixelSize, 4);
  assert.equal(settings.props.color1, 'var(--color-surface-subtle)');
  assert.equal(settings.props.color2, 'var(--color-divider)');
  assert.equal(settings.props.color3, 'var(--color-media-placeholder)');
  assert.equal(defaultPixelScannerSettings.props.dpr, 1.5);
  assert.deepEqual(pixelSizes, [1, 2, 4, 8, 16, 32]);
  for (const size of pixelSizes) assert.equal(isPixelSize(size), true);
  assert.equal(isPixelSize(3), false);
});

test('pixel scanner state validation rejects invalid values', () => {
  const valid = { version: 1, ...defaultSettings() };
  assert.equal(validState(valid), true);
  assert.equal(validState({ ...valid, opacity: 2 }), false);
  assert.equal(validState({ ...valid, props: { ...valid.props, pixelSize: 3 } }), false);
  assert.equal(
    validState({ ...valid, props: { ...valid.props, scanDirection: 'missing' } }),
    false,
  );
});

test('pixel scanner export resolves semantic colors to hex', (t) => {
  mockDesignTokens(t);
  const exported = configuration(defaultSettings());
  assert.equal(exported.props.color1, '#1b1a18');
  assert.equal(exported.props.color2, '#2d2b25');
  assert.equal(exported.props.color3, '#272623');
});

test('scanner debug rebases changed defaults without resetting unrelated choices', (t) => {
  const descriptors = ['window', 'localStorage'].map((key) => [
    key,
    Object.getOwnPropertyDescriptor(globalThis, key),
  ]);
  t.after(() => {
    for (const [key, descriptor] of descriptors) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
  });
  const records = new Map();
  Object.defineProperty(globalThis, 'window', { configurable: true, value: {} });
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key) => records.get(key) ?? null,
      setItem: (key, value) => records.set(key, value),
    },
  });
  const defaults = defaultSettings();
  const old = { ...defaults, opacity: 0.3, props: { ...defaults.props, speed: 0.3 } };
  persistState(defaults);
  const key = [...records.keys()][0];
  records.set(
    key,
    JSON.stringify({ ...old, props: { ...old.props, pixelSize: 8 }, version: 1, defaults: old }),
  );
  const migrated = loadState();
  assert.equal(migrated.opacity, defaults.opacity);
  assert.equal(migrated.props.speed, defaults.props.speed);
  assert.equal(migrated.props.pixelSize, 8);
  persistState({ ...migrated, opacity: 0.2 });
  assert.equal(loadState().opacity, 0.2);
});
