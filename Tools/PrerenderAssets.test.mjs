import assert from 'node:assert/strict';
import test from 'node:test';
import { resolvePrerenderAssets } from './PrerenderAssets.mjs';

test('prerender refers to the built hashed asset relative to a nested Pages path', () => {
  const manifest = {
    'Source/Assets/HeroPortrait.webp': { file: 'assets/HeroPortrait-a1b2c3.webp' },
  };
  const html =
    '<link rel="preload" href="/Source/Assets/HeroPortrait.webp"/><img src="/Source/Assets/HeroPortrait.webp"/><a href="#profile">Profile</a>';
  const actual = resolvePrerenderAssets(html, manifest);
  assert.equal(
    actual,
    '<link rel="preload" href="./assets/HeroPortrait-a1b2c3.webp"/><img src="./assets/HeroPortrait-a1b2c3.webp"/><a href="#profile">Profile</a>',
  );
  assert.throws(() => resolvePrerenderAssets(html, {}), /Missing built asset for prerender/);
});
