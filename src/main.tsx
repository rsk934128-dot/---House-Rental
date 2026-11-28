import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Register PWA Service Worker for offline support & PWABuilder compliance
registerSW({
  immediate: true,
  onOfflineReady() {
    console.info('App ready to work offline (PWA Service Worker active).');
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
