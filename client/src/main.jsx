import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';
import { FALLBACK_IMAGE } from './utils/api';

// Any picture that fails to load shows the stock photo instead of a broken icon.
document.addEventListener(
  'error',
  ({ target }) => {
    if (!(target instanceof HTMLImageElement) || target.src.endsWith(FALLBACK_IMAGE)) return;
    // An uploaded file may only have failed because the server was waking, so ask once more.
    const { src } = target;
    if (src.includes('/api/media/') && !src.includes('retry=1')) {
      setTimeout(() => {
        if (target.src === src) target.src = `${src}${src.includes('?') ? '&' : '?'}retry=1`;
      }, 3000);
      return;
    }
    console.warn('[Image] Could not load', src);
    target.src = FALLBACK_IMAGE;
  },
  true
);

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
