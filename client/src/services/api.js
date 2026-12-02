import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = window.localStorage.getItem('wv_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const requestUrl = error.config?.url || '';
      const isAuthBootstrapRequest = /\/auth\/(?:login|me)(?:$|[?#])/.test(requestUrl);
      if (!isAuthBootstrapRequest) {
        window.localStorage.removeItem('wv_token');
      }
    }

    return Promise.reject(error);
  },
);

export default api;
