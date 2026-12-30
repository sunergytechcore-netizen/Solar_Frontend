import axios from 'axios';
import {
  buildCacheKey,
  getCachedData,
  setCachedData,
  invalidateCacheByUrl,
  clearApiCache,
} from './apiCache';

const getApiBaseUrl = () => {
  const rawUrl = process.env.REACT_APP_API_URL || 'https://solar-backend-2-r6k9.onrender.com/api/v1';
  const cleanUrl = rawUrl.trim().replace(/\/+$/, '');
  return cleanUrl.endsWith('/api/v1') ? cleanUrl : `${cleanUrl}/api/v1`;
};

// Create axios instance
const axiosInstance = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor (auth token + GET cache lookup)
axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    const method = (config.method || 'get').toLowerCase();
    if (method === 'get' && !config.skipCache && !config.forceRefresh) {
      const key = buildCacheKey(config.url || '', config.params);
      const cached = getCachedData(key);
      if (cached !== null) {
        config.adapter = async () => ({
          data: cached,
          status: 200,
          statusText: 'OK (Cached)',
          headers: {},
          config,
          request: null,
        });
      } else {
        config._cacheKey = key;
      }
    } else if (method !== 'get') {
      config._invalidateUrl = config.url;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor (cache writes + mutation invalidation + token refresh)
axiosInstance.interceptors.response.use(
  (response) => {
    if (response.config?._cacheKey) {
      setCachedData(response.config._cacheKey, response.data, response.config.cacheTtlMs);
    }
    if (response.config?._invalidateUrl) {
      invalidateCacheByUrl(response.config._invalidateUrl);
    }
    return response;
  },
  async (error) => {
    const originalRequest = error.config;
    
    // If error is 401 (Unauthorized) and not already retrying
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      
      try {
        // Attempt to refresh token
        const refreshToken = localStorage.getItem('refreshToken');
        
        if (!refreshToken) {
          // No refresh token, logout user
          clearApiCache();
          localStorage.removeItem('token');
          localStorage.removeItem('authToken');
          localStorage.removeItem('accessToken');
          localStorage.removeItem('user');
          window.location.href = '/login';
          return Promise.reject(error);
        }
        
        const response = await axios.post('/auth/refresh', {
          refreshToken
        });
        
        const { token: newToken } = response.data;
        
        // Update stored token
        localStorage.setItem('token', newToken);
        
        // Update authorization header
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        
        // Retry the original request
        return axiosInstance(originalRequest);
        
      } catch (refreshError) {
        // Refresh failed, logout user
        localStorage.removeItem('token');
        localStorage.removeItem('authToken');
        localStorage.removeItem('accessToken');
        localStorage.removeItem('user');
        localStorage.removeItem('refreshToken');
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }
    
    return Promise.reject(error);
  }
);

export default axiosInstance;
