import axios from 'axios';

const rawApiBase = (import.meta.env.VITE_API_URL || '').trim();
const isBrowserLocalhost =
  typeof window !== 'undefined' &&
  ['localhost', '127.0.0.1'].includes(window.location.hostname);
const API_BASE =
  !rawApiBase || (!isBrowserLocalhost && rawApiBase.includes('localhost'))
    ? '/api'
    : `${rawApiBase.replace(/\/+$/, '').replace(/\/api$/, '')}/api`; // the server only answers under /api

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('sunlight_admin_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const reqUrl = error.config?.url || '';
    if (error.response?.status === 401 && !reqUrl.includes('/auth/login') && !reqUrl.includes('/auth/verify-otp')) {
      localStorage.removeItem('sunlight_admin_token');
    }
    return Promise.reject(error);
  }
);

export const trackEvent = (eventType, payload = {}) => {
  const send = () => {
    api
      .post('/analytics/track', {
        eventType,
        path: window.location.pathname,
        ...payload,
      })
      .catch(() => {
        // Non-blocking telemetry
      });
  };

  if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(send, { timeout: 1500 });
  } else {
    setTimeout(send, 500);
  }
};

export const getMediaUrl = (url) => {
  if (!url) return '/images/hero-home.jpg';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('/')) {
    return url;
  }
  return `/${url}`;
};
