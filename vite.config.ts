import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    {
      name: 'uppercase-portfolio-entry',
      configureServer(server) {
        server.middlewares.use((request, _response, next) => {
          // Rewrite the conventional website entry point before Vite's HTML middleware.
          // This works on a case-sensitive filesystem as well as Windows.
          if (request.url && /^\/(?:index\.html)?(?:\?|$)/.test(request.url)) {
            request.url = request.url.replace(/^\/(?:index\.html)?/, '/Index.html');
          }
          next();
        });
      },
    },
  ],
  server: { host: '127.0.0.1', port: 5178, strictPort: true },
  build: {
    manifest: true,
    rolldownOptions: { input: fileURLToPath(new URL('./Index.html', import.meta.url)) },
  },
});
