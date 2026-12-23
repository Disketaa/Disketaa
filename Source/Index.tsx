import { createRoot, hydrateRoot } from 'react-dom/client';
import { Portfolio } from './Components/Portfolio.tsx';
const root = document.getElementById('root');
if (!root) throw new Error('Missing portfolio root.');
if (root.hasChildNodes()) hydrateRoot(root, <Portfolio />);
else createRoot(root).render(<Portfolio />);
