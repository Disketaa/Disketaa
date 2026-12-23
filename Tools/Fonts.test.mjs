import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fontOutputName, requiredUnicodeRanges, sourceFiles, usedCharacters } from './Fonts.mjs';

test('usedCharacters keeps Cyrillic, Latin, digits and interface symbols', () => {
  assert.deepEqual(usedCharacters(['A7 Я🙂', 'A!']), [' ', '!', '7', 'A', 'Я', '🙂']);
  assert.ok(requiredUnicodeRanges.includes('U+0400-04FF'));
  assert.ok(requiredUnicodeRanges.includes('U+0020-007E'));
});

test('sourceFiles reads text sources and skips binary assets', () => {
  const folder = mkdtempSync(join(tmpdir(), 'disketaa-fonts-'));
  mkdirSync(join(folder, 'Nested'));
  writeFileSync(join(folder, 'Nested/Component.tsx'), 'export const Label = "Привет";');
  writeFileSync(join(folder, 'Nested/asset.png'), 'not text');
  assert.deepEqual(sourceFiles(folder), [join(folder, 'Nested/Component.tsx')]);
});

test('fontOutputName writes WOFF2 beside Prepared, never over the original', () => {
  assert.equal(fontOutputName('Originals/Body.ttf'), 'Originals/Body.woff2');
  assert.throws(() => fontOutputName('Originals/Body.woff2'), /Unsupported font original/);
});
