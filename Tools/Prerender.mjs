import { readFile, writeFile } from 'node:fs/promises';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';

// Use the same Vite TSX/asset transforms and component tree as the browser.
const vite = await createServer({
  appType: 'custom',
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
});
try {
  const { Portfolio } = await vite.ssrLoadModule('/Source/Components/Portfolio.tsx');
  const path = new URL('../dist/index.html', import.meta.url);
  const html = await readFile(path, 'utf8');
  const empty = '<div id="root"></div>';
  if (!html.includes(empty))
    throw new Error('Production template is missing its empty React root.');
  await writeFile(
    path,
    html.replace(
      empty,
      () => '<div id="root">' + renderToString(createElement(Portfolio)) + '</div>',
    ),
  );
} finally {
  await vite.close();
}
