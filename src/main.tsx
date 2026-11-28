import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/ui/App';
import '@/ui/foundation.css';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('CIRN root element is missing.');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>
);
