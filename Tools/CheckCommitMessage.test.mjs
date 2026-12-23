import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validate } from './CheckCommitMessage.mjs';
test('valid subjects', () => {
  for (const subject of ['Add portfolio', 'PascalCase component', 'Добавить проект'])
    assert.equal(validate(subject), null);
});
test('invalid subjects', () => {
  for (const subject of [
    '',
    'add portfolio',
    'feat: Add portfolio',
    'Fix: Update',
    'refactor(foo)!: Rename',
    'Add portfolio\nDescription',
  ])
    assert.ok(validate(subject));
});
