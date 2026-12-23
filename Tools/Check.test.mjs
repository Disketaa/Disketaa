import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { resolveBinary, runStages } from './Check.mjs';

test('runner resolves every local CLI without shell wrappers', () => {
  const binaries = [
    ['eslint', 'eslint'],
    ['prettier', 'prettier'],
    ['stylelint', 'stylelint'],
    ['typescript', 'tsc'],
    ['vite', 'vite'],
    ['size-limit', 'size-limit'],
    ['knip', 'knip'],
    ['jscpd', 'jscpd'],
  ];
  for (const [packageName, binName] of binaries)
    assert.ok(existsSync(resolveBinary(packageName, binName)), packageName);
});

test('runner preserves a failing exit code while waiting for parallel stages', async () => {
  const results = await runStages([
    {
      name: 'expected failure',
      command: process.execPath,
      args: ['-e', 'setTimeout(() => process.exit(7), 30)'],
    },
    {
      name: 'expected success',
      command: process.execPath,
      args: ['-e', 'setTimeout(() => {}, 10)'],
    },
  ]);
  assert.equal(results[0].ok, false);
  assert.equal(results[0].code, 7);
  assert.equal(results[1].ok, true);
});
