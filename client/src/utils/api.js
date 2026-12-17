import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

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
    if (error.response?.status === 401 && !reqUrl.includes('/auth/login')) {
      localStorage.removeItem('sunlight_admin_token');
    }
    return Promise.reject(error);
  }
);

export const trackEvent = async (eventType, payload = {}) => {
  try {
    await api.post('/analytics/track', {
      eventType,
      path: window.location.pathname,
      ...payload,
    });
  } catch {
    // Non-blocking telemetry
  }
};

export const getMediaUrl = (url) => {
  if (!url) return '/images/hero-home.jpg';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('/')) {
    return url;
  }
  return `/${url}`;
};
