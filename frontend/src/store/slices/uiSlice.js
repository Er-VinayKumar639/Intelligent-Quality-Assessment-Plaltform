import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { analyticsApi } from '../../services/api';

// Async thunks for analytics operations (unchanged)
export const fetchDashboardData = createAsyncThunk(
  'analytics/fetchDashboardData',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await analyticsApi.getDashboard(params);
      return response;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const fetchTrends = createAsyncThunk(
  'analytics/fetchTrends',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await analyticsApi.getTrends(params);
      return response;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const fetchInsights = createAsyncThunk(
  'analytics/fetchInsights',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await analyticsApi.getInsights(params);
      return response;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const generateInsights = createAsyncThunk(
  'analytics/generateInsights',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await analyticsApi.getInsights({ ...params, generate: true });
      return response;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const fetchPerformance = createAsyncThunk(
  'analytics/fetchPerformance',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await analyticsApi.getPerformance(params);
      return response;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const generateForecast = createAsyncThunk(
  'analytics/generateForecast',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await analyticsApi.generateForecast(params);
      return response;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// Initial state with theme
const initialState = {
  // Theme (NEW)
  theme: 'light',
  loginLoading: false,
  user: null,
  error: null,
  // Dashboard data
  dashboardData: null,
  dashboardLoading: false,
  dashboardError: null,
  lastUpdated: null,

  // Trends data
  trends: null,
  trendsLoading: false,
  trendsError: null,

  // Insights data
  insights: null,
  insightsLoading: false,
  insightsError: null,

  // Performance data
  performance: null,
  performanceLoading: false,
  performanceError: null,

  // Forecast data
  forecast: null,
  forecastLoading: false,
  forecastError: null,

  // General loading and error states
  loading: false,
  error: null,

  // Filters and settings
  filters: {
    timeRange: '30',
    department: '',
    metric: 'score',
    period: 'daily'
  },

  // Cache settings
  cacheExpiry: 5 * 60 * 1000, // 5 minutes
  cachedData: {},

  // Real-time updates
  realTimeEnabled: true,
  autoRefresh: true,
  refreshInterval: 5 * 60 * 1000 // 5 minutes
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setLoginLoading: (state, action) => {
      state.loginLoading = action.payload;
    },
  },
});

// Declare selector AFTER initialState
export const selectLoginLoading = (state) => state.ui.loginLoading;
const analyticsSlice = createSlice({
  name: 'analytics',
  initialState,
  reducers: {
    // Theme toggling (NEW)
    toggleTheme: (state) => {
      state.theme = state.theme === 'light' ? 'dark' : 'light';
    },

    clearAnalytics: (state) => {
      state.dashboardData = null;
      state.trends = null;
      state.insights = null;
      state.performance = null;
      state.forecast = null;
      state.cachedData = {};
      state.lastUpdated = null;
    },

    clearError: (state) => {
      state.error = null;
      state.dashboardError = null;
      state.trendsError = null;
      state.insightsError = null;
      state.performanceError = null;
      state.forecastError = null;
    },

    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
    },

    clearFilters: (state) => {
      state.filters = initialState.filters;
    },

    setRealTimeEnabled: (state, action) => {
      state.realTimeEnabled = action.payload;
    },

    setAutoRefresh: (state, action) => {
      state.autoRefresh = action.payload;
    },

    setRefreshInterval: (state, action) => {
      state.refreshInterval = action.payload;
    },

    setCachedData: (state, action) => {
      const { key, data, expiry } = action.payload;
      state.cachedData[key] = {
        data,
        timestamp: Date.now(),
        expiry: expiry || state.cacheExpiry
      };
    },

    cleanupCache: (state) => {
      const now = Date.now();
      Object.keys(state.cachedData).forEach(key => {
        const cached = state.cachedData[key];
        if (cached && (now - cached.timestamp) > cached.expiry) {
          delete state.cachedData[key];
        }
      });
    },

    updateDashboardData: (state, action) => {
      if (state.dashboardData) {
        state.dashboardData = { ...state.dashboardData, ...action.payload };
        state.lastUpdated = new Date().toISOString();
      }
    },

    addInsight: (state, action) => {
      if (state.insights) {
        state.insights.unshift(action.payload);
      }
    },

    removeInsight: (state, action) => {
      if (state.insights) {
        state.insights = state.insights.filter(insight => insight.id !== action.payload);
      }
    },

    updateTrendData: (state, action) => {
      if (state.trends && state.trends.trends) {
        const { date, data } = action.payload;
        const index = state.trends.trends.findIndex(item => item._id === date);
        if (index !== -1) {
          state.trends.trends[index] = { ...state.trends.trends[index], ...data };
        } else {
          state.trends.trends.push({ _id: date, ...data });
        }
      }
    }
  },

  extraReducers: (builder) => {
    // (Unchanged: thunks handling)
    builder
      .addCase(fetchDashboardData.pending, (state) => {
        state.dashboardLoading = true;
        state.dashboardError = null;
      })
      .addCase(fetchDashboardData.fulfilled, (state, action) => {
        state.dashboardLoading = false;
        state.dashboardData = action.payload.data || action.payload;
        state.lastUpdated = new Date().toISOString();
        // Cache the data
        const cacheKey = `dashboard_${JSON.stringify(state.filters)}`;
        state.cachedData[cacheKey] = {
          data: state.dashboardData,
          timestamp: Date.now(),
          expiry: state.cacheExpiry
        };
      })
      .addCase(fetchDashboardData.rejected, (state, action) => {
        state.dashboardLoading = false;
        state.dashboardError = { message: action.payload };
      })

      .addCase(fetchTrends.pending, (state) => {
        state.trendsLoading = true;
        state.trendsError = null;
      })
      .addCase(fetchTrends.fulfilled, (state, action) => {
        state.trendsLoading = false;
        state.trends = action.payload.data || action.payload;
        // Cache the data
        const cacheKey = `trends_${JSON.stringify(state.filters)}`;
        state.cachedData[cacheKey] = {
          data: state.trends,
          timestamp: Date.now(),
          expiry: state.cacheExpiry
        };
      })
      .addCase(fetchTrends.rejected, (state, action) => {
        state.trendsLoading = false;
        state.trendsError = { message: action.payload };
      })

      .addCase(fetchInsights.pending, (state) => {
        state.insightsLoading = true;
        state.insightsError = null;
      })
      .addCase(fetchInsights.fulfilled, (state, action) => {
        state.insightsLoading = false;
        state.insights = action.payload.data || action.payload;
        // Cache the data
        const cacheKey = `insights_${JSON.stringify(state.filters)}`;
        state.cachedData[cacheKey] = {
          data: state.insights,
          timestamp: Date.now(),
          expiry: state.cacheExpiry
        };
      })
      .addCase(fetchInsights.rejected, (state, action) => {
        state.insightsLoading = false;
        state.insightsError = { message: action.payload };
      })

      .addCase(generateInsights.pending, (state) => {
        state.insightsLoading = true;
        state.insightsError = null;
      })
      .addCase(generateInsights.fulfilled, (state, action) => {
        state.insightsLoading = false;
        state.insights = action.payload.data || action.payload;
        // Clear cache for insights to force refresh
        Object.keys(state.cachedData).forEach(key => {
          if (key.startsWith('insights_')) {
            delete state.cachedData[key];
          }
        });
      })
      .addCase(generateInsights.rejected, (state, action) => {
        state.insightsLoading = false;
        state.insightsError = { message: action.payload };
      })

      .addCase(fetchPerformance.pending, (state) => {
        state.performanceLoading = true;
        state.performanceError = null;
      })
      .addCase(fetchPerformance.fulfilled, (state, action) => {
        state.performanceLoading = false;
        state.performance = action.payload.data || action.payload;
        // Cache the data
        const cacheKey = `performance_${JSON.stringify(state.filters)}`;
        state.cachedData[cacheKey] = {
          data: state.performance,
          timestamp: Date.now(),
          expiry: state.cacheExpiry
        };
      })
      .addCase(fetchPerformance.rejected, (state, action) => {
        state.performanceLoading = false;
        state.performanceError = { message: action.payload };
      })

      .addCase(generateForecast.pending, (state) => {
        state.forecastLoading = true;
        state.forecastError = null;
      })
      .addCase(generateForecast.fulfilled, (state, action) => {
        state.forecastLoading = false;
        state.forecast = action.payload.data || action.payload;
        // Cache the data
        const cacheKey = `forecast_${JSON.stringify(state.filters)}`;
        state.cachedData[cacheKey] = {
          data: state.forecast,
          timestamp: Date.now(),
          expiry: 10 * 60 * 1000 // 10 minutes for forecast
        };
      })
      .addCase(generateForecast.rejected, (state, action) => {
        state.forecastLoading = false;
        state.forecastError = { message: action.payload };
      });
  }
});

// Export actions - INCLUDE toggleTheme
export const {
  toggleTheme,
  clearAnalytics,
  clearError,
  setFilters,
  clearFilters,
  setRealTimeEnabled,
  setAutoRefresh,
  setRefreshInterval,
  setCachedData,
  cleanupCache,
  updateDashboardData,
  addInsight,
  removeInsight,
  updateTrendData
} = analyticsSlice.actions;

// ...Selectors remain unchanged

export default analyticsSlice.reducer;
