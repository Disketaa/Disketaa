import { createRoot, hydrateRoot } from 'react-dom/client';
import { Portfolio } from './Components/Portfolio.tsx';
const root = document.getElementById('root');
if (!root) throw new Error('Missing portfolio root.');
if (root.hasChildNodes()) hydrateRoot(root, <Portfolio />);
else createRoot(root).render(<Portfolio />);

if (import.meta.env.DEV && new URLSearchParams(location.search).has('debug')) {
  let disposed = false;
  let unmount: (() => void) | undefined;
  import.meta.hot?.dispose(() => {
    disposed = true;
    unmount?.();
  });
  void import('./Debug/Playground.tsx').then(({ Playground }) => {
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
  });
}
