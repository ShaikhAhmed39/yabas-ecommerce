import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { installLinkHandler } from './lib/router';

installLinkHandler();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

// Offline helper (production only, so it never confuses local development)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => { void navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(() => undefined); });
}

// the page loaded properly, so the self-heal in index.html may act again next time
window.setTimeout(() => { try { sessionStorage.removeItem('yabas:heal'); } catch { /* ignore */ } }, 8000);
