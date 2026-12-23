import { createRoot } from 'react-dom/client';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import './styles/global.css';
import './styles/animations.css';
import './styles/effects.css';
import './styles/neon.css';
import './styles/layers.css';
import './styles/luxury-theme.css';
import './styles/new-year-2027.css';
import './styles/royal-winter.css';
import './styles/royal-luxury.css';

const savedTheme = localStorage.getItem('theme');
// PWA service worker - faqat productionda (dev'da kesh muammolari bo'lmasligi uchun)
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

document.body.dataset.theme = savedTheme === 'light' ? 'light' : savedTheme === 'gold' ? 'gold' : savedTheme === 'cyber' ? 'cyber' : 'cosmic';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
