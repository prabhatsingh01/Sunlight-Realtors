import axios from 'axios';

const rawApiBase = (import.meta.env.VITE_API_URL || '').trim();
const isBrowserLocalhost =
  typeof window !== 'undefined' &&
  ['localhost', '127.0.0.1'].includes(window.location.hostname);
const API_BASE =
  !rawApiBase || (!isBrowserLocalhost && rawApiBase.includes('localhost'))
    ? '/api'
    : `${rawApiBase.replace(/\/+$/, '').replace(/\/api$/, '')}/api`; // the server only answers under /api

// Empty when the API shares the website's origin.
const API_ORIGIN = API_BASE.replace(/\/api$/, '');

export const TOKEN_KEY = 'sunlight_admin_token';
export const SIGNED_OUT_EVENT = 'sunlight-admin-signed-out';
export const FALLBACK_IMAGE = '/images/hero-home.jpg';

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    // The server answers 503 while its database wakes up; reading again is safe.
    const config = error.config;
    if (error.response?.status === 503 && config?.method === 'get' && !config.retried) {
      config.retried = true;
      await new Promise((resolve) => setTimeout(resolve, 2500));
      return api(config);
    }
    const reqUrl = error.config?.url || '';
    // Only a rejected token ends the session. Network or server trouble never signs anyone out.
    if (error.response?.status === 401 && !reqUrl.includes('/auth/login') && !reqUrl.includes('/auth/verify-otp')) {
      if (localStorage.getItem(TOKEN_KEY)) {
        localStorage.removeItem(TOKEN_KEY);
        window.dispatchEvent(new Event(SIGNED_OUT_EVENT));
      }
    }
    return Promise.reject(error);
  }
);

export const errorMessage = (error, fallback) => error?.response?.data?.message || fallback;

// Reads every page of the listing API.
export const fetchAllProperties = async (params = {}) => {
  const first = await api.get('/properties', { params: { ...params, limit: 100, page: 1 } });
  const all = [...(first.data.properties || [])];
  for (let page = 2; page <= (first.data.totalPages || 1); page += 1) {
    const res = await api.get('/properties', { params: { ...params, limit: 100, page } });
    all.push(...(res.data.properties || []));
  }
  return all;
};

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
  if (!url) return FALLBACK_IMAGE;
  if (/^https?:\/\//i.test(url)) return url;
  const path = url.startsWith('/') ? url : `/${url}`;
  // Uploaded files are served by the API, which may be on another host than the website.
  return path.startsWith('/api/media/') || path.startsWith('/uploads/') ? `${API_ORIGIN}${path}` : path;
};
