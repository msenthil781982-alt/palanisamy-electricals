import axios from 'axios';

const normalizeApiBase = (rawUrl) => {
  const trimmed = (rawUrl || '').trim().replace(/\/+$/, '');
  if (!trimmed) return '/api';
  if (trimmed === '/api' || trimmed.endsWith('/api')) return trimmed;
  return `${trimmed}/api`;
};

const API_BASE = normalizeApiBase(import.meta.env.VITE_API_URL);

const api = axios.create({
  baseURL: API_BASE,
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('pe_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const isAuthRequest =
      error.config?.url?.includes('/auth/login') ||
      error.config?.url?.includes('/auth/register');
    if (status === 401 && !isAuthRequest) {
      localStorage.removeItem('pe_token');
      localStorage.removeItem('pe_user');
      if (window.location.pathname !== '/login') {
        window.dispatchEvent(new Event('pe:unauthorized'));
      }
    }
    const serverMessage = error.response?.data?.message;
    let message = serverMessage || error.message || 'An unexpected error occurred. Please try again.';
    if (!serverMessage && status === 404) {
      message = `API endpoint not found (404): ${API_BASE}${error.config?.url || ''}. Verify backend deployment and API URL configuration.`;
    }
    error.friendlyMessage = message;
    return Promise.reject(error);
  }
);

export const ALLOWED_UNITS = [
  'piece',
  'meter',
  'box',
  'roll',
  'coil',
  'set',
  'pack',
  'pair',
  'kg',
  'bundle',
  'foot',
  'unit',
];

export const formatINR = (value) => {
  const num = Number(value) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: num % 1 === 0 ? 0 : 2,
  }).format(num);
};

export const formatNumber = (value) => {
  const num = Number(value) || 0;
  return new Intl.NumberFormat('en-IN').format(num);
};

export const formatDate = (value) => {
  if (!value) return '-';
  return new Date(value).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const formatDateTime = (value) => {
  if (!value) return '-';
  return new Date(value).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const getImageUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http') || path.startsWith('data:')) return path;
  const mediaOrigin = (import.meta.env.VITE_MEDIA_URL || '').trim().replace(/\/+$/, '');
  if (mediaOrigin) return `${mediaOrigin}${path}`;
  if (API_BASE.startsWith('http')) {
    return `${API_BASE.replace(/\/api$/, '')}${path}`;
  }
  return path;
};

export default api;

