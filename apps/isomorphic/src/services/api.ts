import axios from 'axios';
import { refresh, logout } from './authService';
const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  withCredentials: true,
});


let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: any) => void;
  reject: (error: any) => void;
}> = [];

const processQueue = (error: any, tokenValid: boolean = true) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (tokenValid) resolve();
    else reject(error);
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    // if the request already has no config (or is for auth endpoints), just reject
    const url = originalRequest?.url || '';
    const isAuthEndpoint = url.endsWith('/auth/refresh') || url.endsWith('/auth/login') || url.includes('/auth/');

    // IMPORTANT: don't try to refresh token for auth endpoints themselves (login/refresh)
    // otherwise a 401 from /auth/refresh will trigger the interceptor again and cause
    // an infinite refresh loop.
    if (isAuthEndpoint) {
      return Promise.reject(error);
    }

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then(() => api(originalRequest));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        await refresh();
        processQueue(null, true);
        return api(originalRequest);
      } catch (err) {
        processQueue(err, false);
        try {
          await logout();
        } catch (logoutErr) {
          console.error('Error during logout after refresh failure', logoutErr);
        } finally {
          if (typeof window !== 'undefined') {
            try {
              sessionStorage.clear();
              localStorage.clear();
            } catch (storageErr) {
              console.error('Error clearing storage after refresh failure', storageErr);
            }
            window.location.replace('/signin');
          }
        }
        return Promise.reject(err);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default api;