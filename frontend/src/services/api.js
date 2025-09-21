import React from 'react'
import axios from 'axios';

// Base URL configuration
const BASE_URL = process.env.REACT_APP_API_URL || '/api';

// Create axios instance with default config
const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => {
    return response.data;
  },
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    
    const errorMessage = error.response?.data?.error || error.message || 'An error occurred';
    return Promise.reject({
      ...error,
      message: errorMessage,
      status: error.response?.status
    });
  }
);

// Authentication APIs
export const authApi = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  logout: () => api.post('/auth/logout'),
  refreshToken: () => api.post('/auth/refresh-token'),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (data) => api.post('/auth/reset-password', data),
  getProfile: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/me', data),
  changePassword: (data) => api.put('/auth/change-password', data)
};

// Assessment APIs
export const assessmentApi = {
  getAssessments: (params) => api.get('/assessments', { params }),
  getAssessment: (id) => api.get(`/assessments/${id}`),
  createAssessment: (data) => api.post('/assessments', data),
  updateAssessment: (id, data) => api.put(`/assessments/${id}`, data),
  deleteAssessment: (id) => api.delete(`/assessments/${id}`),
  analyzeAssessment: (id, data) => api.post(`/assessments/${id}/analyze`, data),
  addComment: (id, comment) => api.post(`/assessments/${id}/comments`, comment),
  getStats: (params) => api.get('/assessments/stats/overview', { params }),
  exportAssessments: (params) => api.get('/assessments/export/csv', { params }),
  bulkUpdateStatus: (data) => api.post('/assessments/bulk/update-status', data)
};

// Analytics APIs
export const analyticsApi = {
  getDashboard: (params) => api.get('/analytics/dashboard', { params }),
  getTrends: (params) => api.get('/analytics/trends', { params }),
  getInsights: (params) => api.get('/analytics/insights', { params }),
  getPerformance: (params) => api.get('/analytics/performance', { params }),
  generateForecast: (data) => api.post('/analytics/forecast', data)
};

// User Management APIs
export const userApi = {
  getUsers: (params) => api.get('/users', { params }),
  getUser: (id) => api.get(`/users/${id}`),
  createUser: (data) => api.post('/users', data),
  updateUser: (id, data) => api.put(`/users/${id}`, data),
  deleteUser: (id) => api.delete(`/users/${id}`),
  updateUserStatus: (id, isActive) => api.patch(`/users/${id}/status`, { isActive }),
  resetUserPassword: (id, newPassword) => api.post(`/users/${id}/reset-password`, { newPassword }),
  getUserActivity: (id, params) => api.get(`/users/${id}/activity`, { params }),
  getUserPerformance: (id, params) => api.get(`/users/${id}/performance`, { params }),
  exportUsers: (params) => api.get('/users/export/csv', { params }),
  bulkUpdateUsers: (data) => api.post('/users/bulk/update', data)
};

// File Upload APIs
export const uploadApi = {
  uploadFile: (file, onUploadProgress) => {
    const formData = new FormData();
    formData.append('file', file);
    
    return api.post('/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress
    });
  },
  
  uploadMultipleFiles: (files, onUploadProgress) => {
    const formData = new FormData();
    files.forEach(file => {
      formData.append('files', file);
    });
    
    return api.post('/upload/multiple', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress
    });
  },
  
  deleteFile: (fileId) => api.delete(`/upload/${fileId}`)
};

// Notification APIs
export const notificationApi = {
  getNotifications: (params) => api.get('/notifications', { params }),
  markAsRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllAsRead: () => api.patch('/notifications/mark-all-read'),
  deleteNotification: (id) => api.delete(`/notifications/${id}`),
  getUnreadCount: () => api.get('/notifications/unread-count')
};

// Search APIs
export const searchApi = {
  globalSearch: (query, filters) => api.get('/search', { 
    params: { q: query, ...filters } 
  }),
  searchAssessments: (query, filters) => api.get('/search/assessments', { 
    params: { q: query, ...filters } 
  }),
  searchUsers: (query, filters) => api.get('/search/users', { 
    params: { q: query, ...filters } 
  }),
  getSearchSuggestions: (query, type) => api.get('/search/suggestions', {
    params: { q: query, type }
  })
};

// Quality Metrics APIs
export const metricsApi = {
  getMetrics: (params) => api.get('/metrics', { params }),
  getMetric: (id) => api.get(`/metrics/${id}`),
  createMetric: (data) => api.post('/metrics', data),
  updateMetric: (id, data) => api.put(`/metrics/${id}`, data),
  deleteMetric: (id) => api.delete(`/metrics/${id}`),
  getMetricsByAssessment: (assessmentId) => api.get(`/metrics/assessment/${assessmentId}`),
  getMetricsTrends: (params) => api.get('/metrics/trends', { params }),
  getAnomalies: (params) => api.get('/metrics/anomalies', { params })
};

// Report APIs
export const reportApi = {
  generateReport: (type, params) => api.post('/reports/generate', { type, ...params }),
  getReports: (params) => api.get('/reports', { params }),
  getReport: (id) => api.get(`/reports/${id}`),
  deleteReport: (id) => api.delete(`/reports/${id}`),
  downloadReport: (id) => api.get(`/reports/${id}/download`, { responseType: 'blob' }),
  scheduleReport: (data) => api.post('/reports/schedule', data),
  getScheduledReports: () => api.get('/reports/scheduled')
};

// System APIs
export const systemApi = {
  getHealth: () => api.get('/health'),
  getVersion: () => api.get('/version'),
  getStats: () => api.get('/system/stats'),
  getLogs: (params) => api.get('/system/logs', { params }),
  exportLogs: (params) => api.get('/system/logs/export', { params })
};

// Utility functions
export const apiUtils = {
  // Handle API errors consistently
  handleError: (error) => {
    console.error('API Error:', error);
    
    if (error.status === 401) {
      return 'Authentication failed. Please log in again.';
    } else if (error.status === 403) {
      return 'You do not have permission to perform this action.';
    } else if (error.status === 404) {
      return 'The requested resource was not found.';
    } else if (error.status === 429) {
      return 'Too many requests. Please try again later.';
    } else if (error.status >= 500) {
      return 'Server error. Please try again later.';
    }
    
    return error.message || 'An unexpected error occurred.';
  },

  // Retry failed requests
  retryRequest: async (requestFn, maxRetries = 3, delay = 1000) => {
    let lastError;
    
    for (let i = 0; i < maxRetries; i++) {
      try {
        return await requestFn();
      } catch (error) {
        lastError = error;
        
        // Don't retry client errors (4xx)
        if (error.status >= 400 && error.status < 500) {
          throw error;
        }
        
        // Wait before retrying
        if (i < maxRetries - 1) {
          await new Promise(resolve => setTimeout(resolve, delay * Math.pow(2, i)));
        }
      }
    }
    
    throw lastError;
  },

  // Build query string from parameters
  buildQueryString: (params) => {
    const filtered = Object.entries(params)
      .filter(([key, value]) => value !== null && value !== undefined && value !== '')
      .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
      .join('&');
    
    return filtered ? `?${filtered}` : '';
  },

  // Download file from API response
  downloadFile: (response, filename) => {
    const url = window.URL.createObjectURL(new Blob([response]));
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Format API response for consistent handling
  formatResponse: (response) => {
    if (response.success) {
      return {
        success: true,
        data: response.data,
        message: response.message
      };
    } else {
      throw new Error(response.error || 'Request failed');
    }
  },

  // Check if request should be retried based on error
  shouldRetry: (error) => {
    // Don't retry on client errors
    if (error.status >= 400 && error.status < 500) {
      return false;
    }
    
    // Retry on network errors or server errors
    return !error.status || error.status >= 500;
  }
};

// Request queue for handling concurrent requests
class RequestQueue {
  constructor(maxConcurrent = 5) {
    this.maxConcurrent = maxConcurrent;
    this.running = 0;
    this.queue = [];
  }

  async add(requestFn) {
    return new Promise((resolve, reject) => {
      this.queue.push({ requestFn, resolve, reject });
      this.process();
    });
  }

  async process() {
    if (this.running >= this.maxConcurrent || this.queue.length === 0) {
      return;
    }

    this.running++;
    const { requestFn, resolve, reject } = this.queue.shift();

    try {
      const result = await requestFn();
      resolve(result);
    } catch (error) {
      reject(error);
    } finally {
      this.running--;
      this.process();
    }
  }
}

// Create a global request queue
export const requestQueue = new RequestQueue();

// Cache for API responses
class ApiCache {
  constructor(ttl = 5 * 60 * 1000) { // 5 minutes default TTL
    this.cache = new Map();
    this.ttl = ttl;
  }

  set(key, data) {
    this.cache.set(key, {
      data,
      timestamp: Date.now()
    });
  }

  get(key) {
    const item = this.cache.get(key);
    if (!item) return null;

    if (Date.now() - item.timestamp > this.ttl) {
      this.cache.delete(key);
      return null;
    }

    return item.data;
  }

  clear() {
    this.cache.clear();
  }

  delete(key) {
    this.cache.delete(key);
  }

  has(key) {
    const item = this.cache.get(key);
    if (!item) return false;

    if (Date.now() - item.timestamp > this.ttl) {
      this.cache.delete(key);
      return false;
    }

    return true;
  }
}

// Create global cache instance
export const apiCache = new ApiCache();

// Cached API wrapper
export const cachedApi = {
  get: async (url, options = {}) => {
    const cacheKey = `${url}${apiUtils.buildQueryString(options.params || {})}`;
    
    if (!options.skipCache) {
      const cached = apiCache.get(cacheKey);
      if (cached) return cached;
    }

    const response = await api.get(url, options);
    
    if (!options.skipCache && response) {
      apiCache.set(cacheKey, response);
    }

    return response;
  }
};

export default api;