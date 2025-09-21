import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { notificationApi } from '../../services/api';

// Async thunks for notification operations
export const fetchNotifications = createAsyncThunk(
  'notifications/fetchNotifications',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await notificationApi.getNotifications(params);
      return response;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const markAsRead = createAsyncThunk(
  'notifications/markAsRead',
  async (notificationId, { rejectWithValue }) => {
    try {
      await notificationApi.markAsRead(notificationId);
      return notificationId;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const markAllAsRead = createAsyncThunk(
  'notifications/markAllAsRead',
  async (_, { rejectWithValue }) => {
    try {
      await notificationApi.markAllAsRead();
      return null;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const deleteNotification = createAsyncThunk(
  'notifications/deleteNotification',
  async (notificationId, { rejectWithValue }) => {
    try {
      await notificationApi.deleteNotification(notificationId);
      return notificationId;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const getUnreadCount = createAsyncThunk(
  'notifications/getUnreadCount',
  async (_, { rejectWithValue }) => {
    try {
      const response = await notificationApi.getUnreadCount();
      return response.count || 0;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// Initial state
const initialState = {
  // Notification list
  notifications: [],
  totalNotifications: 0,
  unreadCount: 0,
  
  // Loading states
  loading: false,
  markingAsRead: false,
  deleting: false,
  
  // Error state
  error: null,
  
  // Pagination
  currentPage: 1,
  totalPages: 1,
  hasMore: true,
  
  // Filters
  filters: {
    read: null, // null = all, true = read, false = unread
    type: '', // '', 'system', 'assessment', 'user', etc.
    priority: '', // '', 'low', 'medium', 'high', 'urgent'
    dateFrom: null,
    dateTo: null
  },
  
  // Settings
  settings: {
    emailNotifications: true,
    pushNotifications: true,
    desktopNotifications: true,
    soundEnabled: true,
    autoMarkAsRead: false,
    groupSimilar: true
  },
  
  // Real-time notifications (temporary, not persisted)
  liveNotifications: [],
  
  // Last updated timestamp
  lastUpdated: null
};

// Notification slice
const notificationSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {
    // Add a new live notification (from WebSocket)
    addLiveNotification: (state, action) => {
      const notification = {
        ...action.payload,
        id: action.payload.id || Date.now() + Math.random(),
        timestamp: new Date().toISOString(),
        read: false,
        live: true
      };
      
      state.liveNotifications.unshift(notification);
      state.unreadCount += 1;
      
      // Limit live notifications to prevent memory issues
      if (state.liveNotifications.length > 10) {
        state.liveNotifications = state.liveNotifications.slice(0, 10);
      }
    },
    
    // Remove live notification
    removeLiveNotification: (state, action) => {
      const id = action.payload;
      state.liveNotifications = state.liveNotifications.filter(n => n.id !== id);
    },
    
    // Clear all live notifications
    clearLiveNotifications: (state) => {
      state.liveNotifications = [];
    },
    
    // Mark notification as read (optimistic update)
    markNotificationAsRead: (state, action) => {
      const id = action.payload;
      
      // Update in main notifications
      const notification = state.notifications.find(n => n.id === id);
      if (notification && !notification.read) {
        notification.read = true;
        notification.readAt = new Date().toISOString();
        state.unreadCount = Math.max(0, state.unreadCount - 1);
      }
      
      // Update in live notifications
      const liveNotification = state.liveNotifications.find(n => n.id === id);
      if (liveNotification && !liveNotification.read) {
        liveNotification.read = true;
        liveNotification.readAt = new Date().toISOString();
      }
    },
    
    // Mark all notifications as read (optimistic update)
    markAllNotificationsAsRead: (state) => {
      state.notifications.forEach(notification => {
        if (!notification.read) {
          notification.read = true;
          notification.readAt = new Date().toISOString();
        }
      });
      
      state.liveNotifications.forEach(notification => {
        if (!notification.read) {
          notification.read = true;
          notification.readAt = new Date().toISOString();
        }
      });
      
      state.unreadCount = 0;
    },
    
    // Remove notification (optimistic update)
    removeNotification: (state, action) => {
      const id = action.payload;
      
      // Remove from main notifications
      const index = state.notifications.findIndex(n => n.id === id);
      if (index !== -1) {
        const notification = state.notifications[index];
        if (!notification.read) {
          state.unreadCount = Math.max(0, state.unreadCount - 1);
        }
        state.notifications.splice(index, 1);
        state.totalNotifications = Math.max(0, state.totalNotifications - 1);
      }
      
      // Remove from live notifications
      state.liveNotifications = state.liveNotifications.filter(n => n.id !== id);
    },
    
    // Update notification settings
    updateSettings: (state, action) => {
      state.settings = { ...state.settings, ...action.payload };
    },
    
    // Set filters
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
      state.currentPage = 1; // Reset pagination when filtering
    },
    
    // Clear filters
    clearFilters: (state) => {
      state.filters = initialState.filters;
      state.currentPage = 1;
    },
    
    // Clear error
    clearError: (state) => {
      state.error = null;
    },
    
    // Update unread count
    setUnreadCount: (state, action) => {
      state.unreadCount = action.payload;
    },
    
    // Reset notifications state
    resetNotifications: (state) => {
      state.notifications = [];
      state.liveNotifications = [];
      state.totalNotifications = 0;
      state.unreadCount = 0;
      state.currentPage = 1;
      state.totalPages = 1;
      state.hasMore = true;
      state.error = null;
    }
  },
  
  extraReducers: (builder) => {
    // Fetch notifications
    builder
      .addCase(fetchNotifications.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchNotifications.fulfilled, (state, action) => {
        state.loading = false;
        const response = action.payload;
        
        if (state.currentPage === 1) {
          // First page - replace notifications
          state.notifications = response.docs || response.data || [];
        } else {
          // Subsequent pages - append notifications
          const newNotifications = response.docs || response.data || [];
          state.notifications = [...state.notifications, ...newNotifications];
        }
        
        state.totalNotifications = response.totalDocs || response.total || 0;
        state.totalPages = response.totalPages || 1;
        state.currentPage = response.page || 1;
        state.hasMore = response.hasNextPage !== false;
        state.unreadCount = response.unreadCount || 0;
        state.lastUpdated = new Date().toISOString();
      })
      .addCase(fetchNotifications.rejected, (state, action) => {
        state.loading = false;
        state.error = { message: action.payload };
      })
      
    // Mark as read
      .addCase(markAsRead.pending, (state) => {
        state.markingAsRead = true;
      })
      .addCase(markAsRead.fulfilled, (state, action) => {
        state.markingAsRead = false;
        // Optimistic update already handled in reducer
      })
      .addCase(markAsRead.rejected, (state, action) => {
        state.markingAsRead = false;
        state.error = { message: action.payload };
        // Could revert optimistic update here if needed
      })
      
    // Mark all as read
      .addCase(markAllAsRead.pending, (state) => {
        state.markingAsRead = true;
      })
      .addCase(markAllAsRead.fulfilled, (state) => {
        state.markingAsRead = false;
        // Optimistic update already handled in reducer
      })
      .addCase(markAllAsRead.rejected, (state, action) => {
        state.markingAsRead = false;
        state.error = { message: action.payload };
        // Could revert optimistic update here if needed
      })
      
    // Delete notification
      .addCase(deleteNotification.pending, (state) => {
        state.deleting = true;
      })
      .addCase(deleteNotification.fulfilled, (state) => {
        state.deleting = false;
        // Optimistic update already handled in reducer
      })
      .addCase(deleteNotification.rejected, (state, action) => {
        state.deleting = false;
        state.error = { message: action.payload };
        // Could revert optimistic update here if needed
      })
      
    // Get unread count
      .addCase(getUnreadCount.fulfilled, (state, action) => {
        state.unreadCount = action.payload;
      });
  }
});

// Export actions
export const {
  addLiveNotification,
  removeLiveNotification,
  clearLiveNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  removeNotification,
  updateSettings,
  setFilters,
  clearFilters,
  clearError,
  setUnreadCount,
  resetNotifications
} = notificationSlice.actions;

// Selectors
export const selectNotifications = (state) => state.notifications.notifications;
export const selectLiveNotifications = (state) => state.notifications.liveNotifications;
export const selectAllNotifications = (state) => [
  ...state.notifications.liveNotifications,
  ...state.notifications.notifications
];
export const selectUnreadCount = (state) => state.notifications.unreadCount;
export const selectNotificationLoading = (state) => state.notifications.loading;
export const selectNotificationError = (state) => state.notifications.error;
export const selectNotificationSettings = (state) => state.notifications.settings;
export const selectNotificationFilters = (state) => state.notifications.filters;
export const selectHasMoreNotifications = (state) => state.notifications.hasMore;

// Complex selectors
export const selectUnreadNotifications = (state) => {
  const all = selectAllNotifications(state);
  return all.filter(notification => !notification.read);
};

export const selectNotificationsByType = (type) => (state) => {
  const all = selectAllNotifications(state);
  return all.filter(notification => notification.type === type);
};

export const selectRecentNotifications = (limit = 5) => (state) => {
  const all = selectAllNotifications(state);
  return all
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, limit);
};

export const selectNotificationsPagination = (state) => ({
  currentPage: state.notifications.currentPage,
  totalPages: state.notifications.totalPages,
  totalNotifications: state.notifications.totalNotifications,
  hasMore: state.notifications.hasMore
});

// Export reducer
export default notificationSlice.reducer;