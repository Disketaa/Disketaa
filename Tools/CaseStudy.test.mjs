import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { caseStudies } from '../Source/Content/CaseStudies.ts';

test('planned case identities remain stable as content is added', () => {
  assert.deepEqual(
    caseStudies.map(({ title, slug }) => ({ title, slug })),
    [
      { title: 'Apricot', slug: 'apricot' },
      { title: 'Bezdna', slug: 'bezdna' },
      { title: 'Unorthodox', slug: 'unorthodox' },
      { title: 'English', slug: 'english' },
      { title: 'GeorgianWriter', slug: 'georgianwriter' },
    ],
  );
});

test('case blocks and optional sections render on the server', async () => {
  const vite = await createServer({
    configFile: false,
    cacheDir: '.cache/case-tests-vite',
    appType: 'custom',
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  try {
    const { CaseBlockView, CaseSections } = await vite.ssrLoadModule(
      '/Source/Components/CaseBlocks.tsx',
    );
    const render = (block) => renderToStaticMarkup(createElement(CaseBlockView, { block }));
    const image = (alt) => ({
      kind: 'image',
      source: { kind: 'raster', src: '/sample.webp', alt },
    });

    const text = render({ kind: 'text', label: 'Role', text: 'Example <content>' });
    assert.match(text, /class="detail"/);
    assert.match(text, /Role/);
    assert.match(text, /Example &lt;content&gt;/);
    assert.match(render({ kind: 'text', text: 'Body' }), /<p>Body<\/p>/);

    const picture = render({
      ...image('Screen preview'),
      caption: 'Image caption',
      note: 'Image note',
    });
    assert.match(picture, /alt="Screen preview"/);
    assert.match(picture, /<figcaption[^>]*>.*Image caption/);
    assert.match(picture, /Image note/);
    assert.doesNotMatch(render(image('Uncaptioned')), /<figcaption/);

    const video = render({
      kind: 'video',
      src: '/sample.mp4',
      label: 'Interaction demo',
      poster: '/poster.webp',
      width: 640,
      height: 360,
      caption: 'Video caption',
      captions: { src: '/sample.vtt', lang: 'en', label: 'English' },
    });
    assert.match(video, /<video\b[^>]*\bcontrols=""/);
    assert.match(video, /preload="metadata"/);
    assert.match(video, /poster="\/poster.webp"/);
    assert.match(video, /<track\b[^>]*kind="captions"/);
    assert.match(video, /Video caption/);
    assert.match(video, /Interaction demo/);
    assert.doesNotMatch(video, /autoplay/i);

    const gallery = render({
      kind: 'gallery',
      images: [image('Gallery one'), image('Gallery two')],
      caption: 'Gallery caption',
    });
    assert.match(gallery, /Gallery one[\s\S]*Gallery two/);
    assert.match(gallery, /Gallery caption/);
    const comparison = render({
      kind: 'beforeAfter',
      before: image('Original screenshot'),
      after: image('Updated screenshot'),
      caption: 'Comparison caption',
    });
    assert.match(comparison, /Original screenshot[\s\S]*Updated screenshot/);
    assert.match(comparison, /До/i);
    assert.match(comparison, /После/i);
    assert.match(comparison, /Comparison caption/);
    const metrics = render({
      kind: 'metrics',
      items: [{ label: 'Example measurement', value: '12 seconds', source: 'Example source' }],
      caption: 'Metric caption',
    });
    assert.match(metrics, /Example measurement/);
    assert.match(metrics, /12 seconds/);
    assert.match(metrics, /Example source/);
    assert.match(metrics, /Metric caption/);
    assert.match(render({ kind: 'caption', text: 'Standalone caption' }), /Standalone caption/);

    const sections = (value) =>
      renderToStaticMarkup(createElement(CaseSections, { sections: value }));
    assert.equal(sections(undefined), '');
    assert.equal(sections({ context: [] }), '');
    const body = sections({
      result: [{ kind: 'text', text: 'Result' }],
      context: [],
      problem: [{ kind: 'text', text: 'Problem statement' }],
    });
    assert.match(body, /Problem statement[\s\S]*Подтверждённый результат[\s\S]*>Result</i);
    assert.doesNotMatch(body, /<h\d[^>]*>Контекст<\/h\d>/i);
    const { Portfolio } = await vite.ssrLoadModule('/Source/Components/Portfolio.tsx');
    const portfolio = renderToStaticMarkup(createElement(Portfolio));
    assert.match(portfolio, /<svg[^>]*class="word"[^>]*viewBox="0 -156 768 334"/);
    assert.match(
      portfolio,
      /data-wordmark-solid="" data-wordmark-top="-12" data-wordmark-height="190"/,
    );
    assert.equal(portfolio.match(/data-wordmark-echo-layer=""/g)?.length, 3);
    assert.doesNotMatch(portfolio, /wordmark-motion-viewport|data-wordmark-raster/);
    assert.equal(portfolio.match(/id="pixel-crisp"/g)?.length, 1);
    assert.match(portfolio, /<feFuncA type="discrete" tableValues="0 1"/);
    assert.match(portfolio, /<h2 class="name pixel-text">Apricot<\/h2>/i);
    assert.match(portfolio, /<span class="index-title pixel-text">Apricot<\/span>/i);
    assert.doesNotMatch(portfolio, /<strong class="pixel-text"/);
    assert.match(
      portfolio,
      /<a class="contact-button motion-color"[^>]*href="https:\/\/t\.me\/Disketaa"/,
    );
    assert.match(
      portfolio,
      /<a class="contact-button motion-color"[^>]*href="mailto:duubknight@gmail\.com"/,
    );
    assert.match(
      portfolio,
      /<a class="contact-button motion-color"[^>]*href="https:\/\/github\.com\/Disketaa"/,
    );
    assert.match(portfolio, /<div class="contact-button motion-color"[^>]*aria-disabled="true"/);
    assert.equal((portfolio.match(/class="contact-button motion-color"/g) ?? []).length, 4);
    assert.match(portfolio, /class="contact-art"/);
    assert.doesNotMatch(portfolio, /class="footer-meta/);
    assert.doesNotMatch(portfolio, /<p class="[^"]*pixel-text/);
  } finally {
    await vite.close();
  }
});
