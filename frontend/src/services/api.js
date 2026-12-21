import axios from 'axios';

// Default to deployed Render backend URL when VITE_API_BASE_URL is not set
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://neuroml-studio-backend.onrender.com';

const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  timeout: 60000, // 60s timeout for heavy ML operations
  withCredentials: true, // Send and receive HTTP-only cookies
  headers: {
    'Content-Type': 'application/json',
  },
});

const emitColdStart = (waking) => {
  try {
    window.dispatchEvent(new CustomEvent('neuroml:cold-start', { detail: { waking } }));
  } catch (e) {}
};

let inFlightRequests = 0;

// Request interceptor: Attach JWT Bearer token if present in localStorage
api.interceptors.request.use(
  (config) => {
    try {
      const token = localStorage.getItem('neuroml_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (e) {
      // localStorage may fail in restricted iframes
    }
    inFlightRequests += 1;
    config._slowTimer = setTimeout(() => {
      emitColdStart(true);
    }, 3500);
    return config;
  },
  (error) => Promise.reject(error)
);

const clearSlowTimer = (config) => {
  if (config?._slowTimer) {
    clearTimeout(config._slowTimer);
    config._slowTimer = null;
  }
  inFlightRequests = Math.max(0, inFlightRequests - 1);
  if (inFlightRequests === 0) {
    emitColdStart(false);
  }
};

// Response interceptor
api.interceptors.response.use(
  (response) => {
    clearSlowTimer(response.config);
    return response.data;
  },
  async (error) => {
    const config = error.config;
    clearSlowTimer(config);

    // Auto-retry once after 3s if Render is waking up from cold start (502/503/504 or Network Error)
    const status = error.response?.status;
    const isColdStartTransient =
      !error.response || status === 502 || status === 503 || status === 504;
    const method = (config?.method || 'get').toLowerCase();
    const isSafeToRetry = method === 'get' || (config?.url || '').includes('/auth/');

    if (config && !config._retried && isColdStartTransient && isSafeToRetry) {
      config._retried = true;
      emitColdStart(true);
      await new Promise((resolve) => setTimeout(resolve, 3000));
      return api.request(config);
    }

    // If 401 Unauthorized on an authenticated request, clear stored token and notify AuthContext
    if (status === 401) {
      try {
        localStorage.removeItem('neuroml_token');
        localStorage.removeItem('neuroml_user');
      } catch (e) {}
      const reqUrl = config?.url || '';
      if (!reqUrl.includes('/auth/login') && !reqUrl.includes('/auth/register')) {
        window.dispatchEvent(new Event('neuroml:unauthorized'));
      }
    }

    let message =
      error.response?.data?.detail ||
      error.response?.data?.message ||
      error.message ||
      'An unexpected server error occurred';

    if (!error.response) {
      if (error.code === 'ECONNABORTED') {
        message = 'Request timed out. The backend may be waking up or processing a large dataset—please retry.';
      } else if (error.message === 'Network Error') {
        message = 'Network Error: Could not reach the backend server (it may be waking up, restarting, or overloaded).';
      }
    }

    const customError = {
      message,
      status,
      data: error.response?.data,
    };
    return Promise.reject(customError);
  }
);

export const checkBackendHealth = async (timeoutMs = 45000) => {
  try {
    const res = await axios.get(`${API_BASE_URL}/health`, { timeout: timeoutMs });
    return { online: true, data: res.data };
  } catch (err) {
    return { online: false, message: 'Backend unreachable or waking up from sleep.' };
  }
};

export default api;
