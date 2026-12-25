import { createRoot, hydrateRoot } from 'react-dom/client';
import { Portfolio } from './Components/Portfolio.tsx';
import { startAnalytics } from './Components/Analytics.ts';
const debug = import.meta.env.DEV && new URLSearchParams(location.search).has('debug');
if (debug) document.documentElement.setAttribute('data-debug-boot-pending', '');
const root = document.getElementById('root');
if (!root) throw new Error('Missing portfolio root.');
if (root.hasChildNodes()) hydrateRoot(root, <Portfolio />);
else createRoot(root).render(<Portfolio />);
if (import.meta.env.PROD) startAnalytics();

if (debug) {
  let disposed = false;
  let unmount: (() => void) | undefined;
  import.meta.hot?.dispose(() => {
    disposed = true;
    unmount?.();
  });
  void import('./Debug/Playground.tsx')
    .then(({ Playground }) => {
      if (disposed) return;
      const host = document.createElement('div');
      host.id = 'design-playground';
      document.body.append(host);
      const playground = createRoot(host);
      playground.render(<Playground />);
      unmount = () => {
        playground.unmount();
        host.remove();
      };
    })
    .catch((error: unknown) => {
      document.documentElement.removeAttribute('data-debug-boot-pending');
      document.dispatchEvent(new Event('disketaa:debug-ready'));
      console.error(error);
    });
}
