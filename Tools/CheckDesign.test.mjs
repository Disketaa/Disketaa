import { test } from 'node:test';
import assert from 'node:assert/strict';
import { violations, registryViolations, records } from './CheckDesign.mjs';
test('approved tokens pass', () =>
  assert.deepEqual(
    violations('.x{color:var(--red);margin:var(--space-32);font:var(--font-body)}', 'Layout.css'),
    [],
  ));
test('token sheet may define values', () =>
  assert.deepEqual(
    violations(':root{--red:#ff392d;--space-32:32px}', 'Source/Styles/Tokens.css'),
    [],
  ));
for (const [kind, css] of [
  ['color', '.x{color:#ff392d}'],
  ['color function', '.x{color:rgb(1 2 3)}'],
  ['spacing', '.x{padding:10px}'],
  ['font', '.x{font-weight:550}'],
  ['family', '.x{font-family:Arial}'],
  ['inline token', '.x{--accent:#f00}'],
  ['motion', '.x{transition:all 200ms}'],
])
  test('reject ' + kind, () => assert.ok(violations(css, 'Layout.css').length));

test('approved registry rejects new selectors, declarations and tokens', () => {
  const css = '.x{color:var(--red)}';
  const allowed = records(css, 'Layout.css');
  assert.deepEqual(registryViolations('.x{color:var(--paper)}', 'Layout.css', allowed), []);
  assert.ok(
    registryViolations('.x{color:var(--red);padding:var(--space-32)}', 'Layout.css', allowed)
      .length,
  );
  assert.ok(registryViolations('.y{color:var(--red)}', 'Layout.css', allowed).length);
  assert.ok(
    registryViolations(
      ':root{--surprise:1px}',
      'Tokens.css',
      records(':root{--space:32px}', 'Tokens.css'),
    ).length,
  );
});
