import test from 'node:test';
import assert from 'node:assert/strict';
import { analyticsAllowed, analyticsLocation } from '../Source/Components/Analytics.ts';

test('analytics is limited to the public portfolio and honours debug and privacy opt-outs', () => {
  const publicUrl = new URL('https://disketaa.github.io/Portfolio/');
  assert.equal(analyticsAllowed(publicUrl, false, false), true);
  assert.equal(analyticsAllowed(publicUrl, true, false), false);
  assert.equal(analyticsAllowed(publicUrl, false, true), false);
  for (const url of [
    'http://localhost:5178/',
    'https://disketaa.github.io/Other/',
    'https://disketaa.github.io/Portfolio/?debug',
    'https://disketaa.github.io/Portfolio/?analytics=off',
  ])
    assert.equal(analyticsAllowed(new URL(url), false, false), false, url);
});

test('analytics keeps only safe campaign parameters and an origin-only referrer', () => {
  const value = analyticsLocation(
    new URL(
      'https://disketaa.github.io/Portfolio/?utm_source=hh&utm_medium=resume&utm_campaign=job-2026&email=private%40example.com&utm_term=private&utm_content=full#apricot',
    ),
    'https://example.com/private/path?secret=123',
  );
  assert.deepEqual(value, {
    url: '/Portfolio/?utm_source=hh&utm_medium=resume&utm_campaign=job-2026',
    referrer: 'https://example.com',
  });
  assert.deepEqual(
    analyticsLocation(
      new URL('https://disketaa.github.io/Portfolio/?utm_source=private%40example.com'),
      '',
    ),
    { url: '/Portfolio/', referrer: '' },
  );
});
