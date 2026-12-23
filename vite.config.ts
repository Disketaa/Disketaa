import { defineConfig } from 'vite';
import { renderPortfolio } from './Source/Components/Portfolio.ts';
export default defineConfig({
  base: './',
  plugins: [
    {
      name: 'portfolio-static-components',
      handleHotUpdate({ file, server }) {
        if (file.replaceAll('\\', '/').includes('/Source/Assets/') && file.endsWith('.svg')) {
          server.ws.send({ type: 'full-reload', path: '*' });
          return [];
        }
      },
      transformIndexHtml: {
        order: 'pre',
        handler(html) {
          return html.replace('<!-- Portfolio -->', renderPortfolio());
        },
      },
    },
  ],
});
