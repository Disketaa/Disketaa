import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import {
  effectivePixelRadius,
  pixelBlockToken,
  pixelBorderToken,
} from '../Source/Components/PixelCornerGeometry.ts';

test('pixel radius falls back only when the inset shape no longer fits', () => {
  for (const block of [1, 2, 4, 8]) {
    for (const [radius, extent] of [
      [1, 1],
      [2, 2],
      [3, 4],
    ]) {
      const limit = 2 * extent * block;
      assert.equal(effectivePixelRadius(radius, block, limit, limit), radius);
      assert.equal(effectivePixelRadius(radius, block, limit - 1, limit), radius - 1);
      assert.equal(effectivePixelRadius(radius, block, limit, limit - 1), radius - 1);
    }
    assert.equal(effectivePixelRadius(0, block, 100, 100), 0);
    assert.equal(effectivePixelRadius(3, block, 0, 100), 0);
    assert.equal(effectivePixelRadius(3, block, NaN, 100), 0);
    assert.match(pixelBlockToken(block), /^var\(--/);
  }
  assert.equal(pixelBorderToken(0), 'var(--pixel-corner-border-none)');
  for (const border of [1, 2, 4]) assert.equal(pixelBorderToken(border), pixelBlockToken(border));
});

test('supported opt-in renderer preserves square SSR and native button semantics', async () => {
  const vite = await createServer({
    configFile: false,
    cacheDir: '.cache/pixel-corner-tests-vite',
    appType: 'custom',
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  try {
    const { PixelCorner } = await vite.ssrLoadModule('/Source/Components/PixelCorner.tsx');
    const html = renderToStaticMarkup(
      createElement(PixelCorner, { radius: 3 }, createElement('div', null, 'block content')),
    );
    assert.match(html, /data-radius="3" data-effective-radius="0"/);
    assert.match(html, /--pixel-corner-block:var\(--spacing-unit\)/);
    assert.match(html, /--pixel-corner-border:var\(--pixel-corner-border-none\)/);
    assert.match(
      html,
      /<div class="pixel-corner-outer"><div class="pixel-corner-surface"><div>block content<\/div>/,
    );
    const button = renderToStaticMarkup(
      createElement(PixelCorner, { radius: 1, as: 'button', ariaLabel: 'Preview' }, 'example'),
    );
    assert.match(button, /<button type="button" aria-label="Preview"/);
    assert.match(
      button,
      /<span class="pixel-corner-outer"><span class="pixel-corner-surface">example<\/span>/,
    );
  } finally {
    await vite.close();
  }
});
