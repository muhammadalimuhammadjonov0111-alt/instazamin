import { createRoot } from 'react-dom/client';
import App from './App';
import './styles/global.css';
import './styles/animations.css';
import './styles/effects.css';
import './styles/neon.css';
import './styles/layers.css';

const savedTheme = localStorage.getItem('theme');
document.body.dataset.theme = savedTheme === 'light' ? 'light' : savedTheme === 'gold' ? 'gold' : savedTheme === 'cyber' ? 'cyber' : 'cosmic';

createRoot(document.getElementById('root')!).render(<App />);
