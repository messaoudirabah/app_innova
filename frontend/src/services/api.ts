import axios from 'axios';

const DEFAULT_API_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

export function getApiBaseUrl(): string {
  return localStorage.getItem('innova_api_url') || DEFAULT_API_URL;
}

export function setApiBaseUrl(url: string): void {
  const cleaned = url.trim().replace(/\/+$/, '');
  if (cleaned) {
    localStorage.setItem('innova_api_url', cleaned);
    api.defaults.baseURL = cleaned;
  } else {
    localStorage.removeItem('innova_api_url');
    api.defaults.baseURL = DEFAULT_API_URL;
  }
}

export const api = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('innova_access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !window.location.hash.includes('/login')) {
      localStorage.removeItem('innova_access_token');
      localStorage.removeItem('innova_user');
      window.location.hash = '#/login';
    }
    return Promise.reject(error);
  }
);

