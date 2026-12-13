import axios from 'axios';
import { isNativeMobile } from '../mobile/utils/platform';

const DEFAULT_MOBILE_API_URL = 'https://ace-server-2yme.onrender.com/api';

function resolveApiBaseUrl() {
  const envApiUrl = import.meta.env.VITE_API_URL;
  if (isNativeMobile()) {
    const mobileEnvUrl = import.meta.env.VITE_MOBILE_API_URL;
    if (mobileEnvUrl) return mobileEnvUrl;
    if (envApiUrl && !/localhost|127\.0\.0\.1/i.test(envApiUrl)) {
      return envApiUrl;
    }
    return DEFAULT_MOBILE_API_URL;
  }
  return envApiUrl || '/api';
}

const api = axios.create({
  baseURL: resolveApiBaseUrl(),
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

// Attach JWT to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('ace_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('ace_token');
      const currentPath = window.location.pathname;
      if (currentPath.startsWith('/admin')) {
        if (!currentPath.includes('/admin/login')) {
          window.location.href = '/admin/login';
        }
      } else if (isNativeMobile()) {
        if (
          currentPath !== '/' &&
          !currentPath.startsWith('/mobile') &&
          !currentPath.includes('/login')
        ) {
          window.location.href = '/mobile/login';
        }
      } else if (!currentPath.includes('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;

