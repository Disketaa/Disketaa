import { copyFile, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';
import { resolvePrerenderAssets } from './PrerenderAssets.mjs';

// Use the same Vite TSX/asset transforms and component tree as the browser.
const vite = await createServer({
  // The SSR-only dependency optimizer must not replace the live browser dependency cache.
  cacheDir: '.cache/prerender-vite',
  appType: 'custom',
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
});
try {
  const { Portfolio } = await vite.ssrLoadModule('/Source/Components/Portfolio.tsx');
  const path = new URL('../dist/Index.html', import.meta.url);
  const html = await readFile(path, 'utf8');
  const manifest = JSON.parse(
    await readFile(new URL('../dist/.vite/manifest.json', import.meta.url), 'utf8'),
  );
  const rendered = resolvePrerenderAssets(renderToString(createElement(Portfolio)), manifest);
  const empty = '<div id="root"></div>';
  if (!html.includes(empty))
    throw new Error('Production template is missing its empty React root.');
  await writeFile(
    path,
    html.replace(empty, () => '<div id="root">' + rendered + '</div>'),
  );
  // Use a distinct intermediate name so case-only renames work on Windows too.
  const temporary = new URL('../dist/PrerenderEntry.tmp', import.meta.url);
  await rename(path, temporary);
  await rename(temporary, new URL('../dist/index.html', import.meta.url));
  // Stable crawler-facing files are deliberately not imported by the application.
  for (const [source, output] of [
    ['Assets/SocialPreview.png', 'SocialPreview.png'],
    ['Content/Robots.txt', 'robots.txt'],
    ['Content/Sitemap.xml', 'sitemap.xml'],
  ]) {
    await copyFile(
      new URL('../Source/' + source, import.meta.url),
      new URL('../dist/' + output, import.meta.url),
    );
  }
  const licenses = new URL('../dist/licenses/', import.meta.url);
  await mkdir(licenses, { recursive: true });
  for (const name of ['LICENSES.md', 'OnestOFL.txt', 'GreatVibesOFL.txt']) {
    await copyFile(
      new URL('../Source/Assets/Fonts/' + name, import.meta.url),
      new URL(name, licenses),
    );
  }
  await copyFile(
    new URL('../Source/Components/ReactBits.LICENSE.md', import.meta.url),
    new URL('ReactBits.LICENSE.md', licenses),
  );
} finally {
  await vite.close();
}
