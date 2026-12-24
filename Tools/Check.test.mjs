import assert from 'node:assert/strict';
import {
  existsSync,
  mkdtempSync,
  realpathSync,
  readFileSync,
  writeFileSync,
  rmSync,
} from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { withSnapshot } from './CheckPush.mjs';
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

test('isolated snapshot checks the commit and preserves concurrent working changes', () => {
  const temp = realpathSync(tmpdir());
  const repository = mkdtempSync(join(temp, 'DisketaaPushTest-'));
  const git = (...args) => execFileSync('git', args, { cwd: repository, encoding: 'utf8' }).trim();
  try {
    git('init', '-q');
    writeFileSync(join(repository, 'Example.txt'), 'committed');
    git('add', 'Example.txt');
    git(
      '-c',
      'user.name=Fixture',
      '-c',
      'user.email=fixture@example.invalid',
      '-c',
      'core.hooksPath=' + join(repository, 'NoHooks'),
      'commit',
      '-qm',
      'Fixture',
    );
    const revision = git('rev-parse', 'HEAD');
    writeFileSync(join(repository, 'Example.txt'), 'other agent working');
    writeFileSync(join(repository, 'Untracked.txt'), 'keep');
    const code = withSnapshot(repository, revision, (checkout) => {
      assert.equal(readFileSync(join(checkout, 'Example.txt'), 'utf8'), 'committed');
      assert.equal(existsSync(join(checkout, 'Untracked.txt')), false);
      return 7;
    });
    assert.equal(code, 7);
    assert.equal(readFileSync(join(repository, 'Example.txt'), 'utf8'), 'other agent working');
    assert.equal(readFileSync(join(repository, 'Untracked.txt'), 'utf8'), 'keep');
    assert.equal(git('worktree', 'list', '--porcelain').match(/^worktree /gm)?.length, 1);
  } finally {
    if (dirname(realpathSync(repository)) === temp)
      rmSync(repository, { recursive: true, force: true });
  }
});
