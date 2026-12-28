import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';
import { FALLBACK_IMAGE } from './utils/api';

// Any picture that fails to load shows the stock photo instead of a broken icon.
document.addEventListener(
  'error',
  ({ target }) => {
    if (target instanceof HTMLImageElement && !target.dataset.fallback) {
      target.dataset.fallback = 'true';
      target.src = FALLBACK_IMAGE;
    }
  },
  true
);

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
