import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { analyticsApi } from '../../services/api';

// Async thunks for analytics operations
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

// Initial state
const initialState = {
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

// Analytics slice
const analyticsSlice = createSlice({
  name: 'analytics',
  initialState,
  reducers: {
    // Clear all analytics data
    clearAnalytics: (state) => {
      state.dashboardData = null;
      state.trends = null;
      state.insights = null;
      state.performance = null;
      state.forecast = null;
      state.cachedData = {};
      state.lastUpdated = null;
    },
    
    // Clear errors
    clearError: (state) => {
      state.error = null;
      state.dashboardError = null;
      state.trendsError = null;
      state.insightsError = null;
      state.performanceError = null;
      state.forecastError = null;
    },
    
    // Update filters
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    
    // Clear filters
    clearFilters: (state) => {
      state.filters = initialState.filters;
    },
    
    // Set real-time updates
    setRealTimeEnabled: (state, action) => {
      state.realTimeEnabled = action.payload;
    },
    
    // Set auto refresh
    setAutoRefresh: (state, action) => {
      state.autoRefresh = action.payload;
    },
    
    // Update refresh interval
    setRefreshInterval: (state, action) => {
      state.refreshInterval = action.payload;
    },
    
    // Cache data with expiry
    setCachedData: (state, action) => {
      const { key, data, expiry } = action.payload;
      state.cachedData[key] = {
        data,
        timestamp: Date.now(),
        expiry: expiry || state.cacheExpiry
      };
    },
    
    // Remove expired cache entries
    cleanupCache: (state) => {
      const now = Date.now();
      Object.keys(state.cachedData).forEach(key => {
        const cached = state.cachedData[key];
        if (cached && (now - cached.timestamp) > cached.expiry) {
          delete state.cachedData[key];
        }
      });
    },
    
    // Update dashboard data (for real-time updates)
    updateDashboardData: (state, action) => {
      if (state.dashboardData) {
        state.dashboardData = { ...state.dashboardData, ...action.payload };
        state.lastUpdated = new Date().toISOString();
      }
    },
    
    // Add new insight
    addInsight: (state, action) => {
      if (state.insights) {
        state.insights.unshift(action.payload);
      }
    },
    
    // Remove insight
    removeInsight: (state, action) => {
      if (state.insights) {
        state.insights = state.insights.filter(insight => insight.id !== action.payload);
      }
    },
    
    // Update trend data point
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
    // Fetch dashboard data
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
      
    // Fetch trends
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
      
    // Fetch insights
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
      
    // Generate insights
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
      
    // Fetch performance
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
      
    // Generate forecast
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

// Export actions
export const {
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

// Selectors
export const selectDashboardData = (state) => state.analytics.dashboardData;
export const selectDashboardLoading = (state) => state.analytics.dashboardLoading;
export const selectDashboardError = (state) => state.analytics.dashboardError;

export const selectTrends = (state) => state.analytics.trends;
export const selectTrendsLoading = (state) => state.analytics.trendsLoading;
export const selectTrendsError = (state) => state.analytics.trendsError;

export const selectInsights = (state) => state.analytics.insights;
export const selectInsightsLoading = (state) => state.analytics.insightsLoading;
export const selectInsightsError = (state) => state.analytics.insightsError;

export const selectPerformance = (state) => state.analytics.performance;
export const selectPerformanceLoading = (state) => state.analytics.performanceLoading;
export const selectPerformanceError = (state) => state.analytics.performanceError;

export const selectForecast = (state) => state.analytics.forecast;
export const selectForecastLoading = (state) => state.analytics.forecastLoading;
export const selectForecastError = (state) => state.analytics.forecastError;

export const selectAnalyticsFilters = (state) => state.analytics.filters;
export const selectLastUpdated = (state) => state.analytics.lastUpdated;
export const selectRealTimeEnabled = (state) => state.analytics.realTimeEnabled;
export const selectAutoRefresh = (state) => state.analytics.autoRefresh;

// Complex selectors
export const selectCachedData = (key) => (state) => {
  const cached = state.analytics.cachedData[key];
  if (!cached) return null;
  
  const now = Date.now();
  if ((now - cached.timestamp) > cached.expiry) {
    return null; // Expired
  }
  
  return cached.data;
};

export const selectOverviewMetrics = (state) => {
  const dashboard = state.analytics.dashboardData;
  if (!dashboard || !dashboard.overview) return null;
  
  return {
    totalAssessments: dashboard.overview.totalAssessments || 0,
    completionRate: dashboard.overview.completionRate || 0,
    averageScore: dashboard.overview.averageScore || 0,
    overdueCount: dashboard.overview.overdueCount || 0,
    trends: dashboard.trends || {}
  };
};

export const selectTopInsights = (limit = 5) => (state) => {
  const insights = state.analytics.insights;
  if (!insights || !Array.isArray(insights)) return [];
  
  return insights
    .filter(insight => insight.type === 'positive' || insight.type === 'warning')
    .slice(0, limit);
};

export const selectQualityTrends = (state) => {
  const trends = state.analytics.trends;
  if (!trends || !trends.trends) return [];
  
  return trends.trends.map(item => ({
    date: item._id,
    score: item.averageScore || 0,
    count: item.count || 0,
    anomalies: item.anomalies || 0
  }));
};

export const selectDepartmentPerformance = (state) => {
  const dashboard = state.analytics.dashboardData;
  if (!dashboard || !dashboard.distributions || !dashboard.distributions.departments) {
    return [];
  }
  
  return dashboard.distributions.departments.map(dept => ({
    department: dept._id,
    averageScore: dept.averageScore || 0,
    totalAssessments: dept.totalAssessments || 0,
    completionRate: dept.completionRate || 0
  }));
};

// Export reducer
export default analyticsSlice.reducer;