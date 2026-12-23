import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkNames } from './PascalCheck.mjs';

test('PascalCheck accepts exact tool exceptions and rejects actual non-Pascal file names', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'Disketaa-PascalCheck-'));
  const directory = join(root, 'Source');
  mkdirSync(directory);
  const files = [
    join(root, 'Index.html'),
    join(root, 'package.json'),
    join(root, '.jscpd-baseline.json'),
    join(root, '.jscpd.json'),
    join(root, 'knip.json'),
    join(directory, 'Example.test.ts'),
  ];
  const invalid = join(directory, 'wrongName.ts');
  const lowercase = join(root, 'index.html');
  t.after(() => {
    for (const path of [lowercase, invalid, ...files]) {
      try {
        unlinkSync(path);
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }
    }
    rmdirSync(directory);
    rmdirSync(root);
  });
  for (const path of files) writeFileSync(path, '');
  assert.deepEqual(checkNames(root), []);
  writeFileSync(invalid, '');
  assert.ok(checkNames(root).includes(invalid));
  // Delete uppercase first so the fixture works even on case-insensitive Windows.
  unlinkSync(files[0]);
  writeFileSync(lowercase, '');
  assert.ok(
    checkNames(root).some((problem) => problem.includes('Missing exact entry point Index.html')),
  );
});
