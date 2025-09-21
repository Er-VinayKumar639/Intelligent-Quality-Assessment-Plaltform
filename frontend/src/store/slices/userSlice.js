import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { authApi } from '../../services/api';
import authService from '../../services/auth';

// Async thunks for user operations
export const login = createAsyncThunk(
  'user/login',
  async (credentials, { rejectWithValue }) => {
    try {
      const result = await authService.login(credentials);
      if (result.success) {
        return result.user;
      } else {
        return rejectWithValue(result.error);
      }
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const register = createAsyncThunk(
  'user/register',
  async (userData, { rejectWithValue }) => {
    try {
      const result = await authService.register(userData);
      if (result.success) {
        return result.user;
      } else {
        return rejectWithValue(result.error);
      }
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const logout = createAsyncThunk(
  'user/logout',
  async (_, { rejectWithValue }) => {
    try {
      await authService.logout();
      return null;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const getProfile = createAsyncThunk(
  'user/getProfile',
  async (_, { rejectWithValue }) => {
    try {
      const result = await authService.getProfile();
      if (result.success) {
        return result.user;
      } else {
        return rejectWithValue(result.error);
      }
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const updateProfile = createAsyncThunk(
  'user/updateProfile',
  async (userData, { rejectWithValue }) => {
    try {
      const result = await authService.updateProfile(userData);
      if (result.success) {
        return result.user;
      } else {
        return rejectWithValue(result.error);
      }
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const changePassword = createAsyncThunk(
  'user/changePassword',
  async (passwordData, { rejectWithValue }) => {
    try {
      const result = await authService.changePassword(passwordData);
      if (result.success) {
        return result.message;
      } else {
        return rejectWithValue(result.error);
      }
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const forgotPassword = createAsyncThunk(
  'user/forgotPassword',
  async (email, { rejectWithValue }) => {
    try {
      const result = await authService.forgotPassword(email);
      if (result.success) {
        return result.message;
      } else {
        return rejectWithValue(result.error);
      }
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const resetPassword = createAsyncThunk(
  'user/resetPassword',
  async (resetData, { rejectWithValue }) => {
    try {
      const result = await authService.resetPassword(resetData);
      if (result.success) {
        return result.message;
      } else {
        return rejectWithValue(result.error);
      }
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// Initial state
const initialState = {
  // User data
  user: null,
  isAuthenticated: false,
  
  // Loading states
  loading: false,
  loginLoading: false,
  registerLoading: false,
  profileLoading: false,
  passwordLoading: false,
  
  // Error states
  error: null,
  loginError: null,
  registerError: null,
  profileError: null,
  passwordError: null,
  
  // Success messages
  successMessage: null,
  passwordChangeSuccess: null,
  
  // Session info
  lastActivity: null,
  sessionExpiry: null,
  
  // Preferences
  preferences: {
    theme: 'light',
    language: 'en',
    notifications: {
      email: true,
      push: true,
      desktop: true
    },
    dashboard: {
      defaultView: 'grid',
      autoRefresh: true,
      refreshInterval: 300000 // 5 minutes
    }
  }
};

// User slice
const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    // Clear errors
    clearError: (state) => {
      state.error = null;
      state.loginError = null;
      state.registerError = null;
      state.profileError = null;
      state.passwordError = null;
    },
    
    // Clear success messages
    clearSuccess: (state) => {
      state.successMessage = null;
      state.passwordChangeSuccess = null;
    },
    
    // Update user data
    updateUser: (state, action) => {
      if (state.user) {
        state.user = { ...state.user, ...action.payload };
      }
    },
    
    // Update preferences
    updatePreferences: (state, action) => {
      state.preferences = { ...state.preferences, ...action.payload };
      if (state.user) {
        state.user.preferences = state.preferences;
      }
    },
    
    // Set authentication status
    setAuthenticated: (state, action) => {
      state.isAuthenticated = action.payload;
    },
    
    // Update last activity
    updateLastActivity: (state) => {
      state.lastActivity = new Date().toISOString();
    },
    
    // Set session expiry
    setSessionExpiry: (state, action) => {
      state.sessionExpiry = action.payload;
    },
    
    // Initialize user from stored auth
    initializeUser: (state, action) => {
      const user = action.payload;
      if (user) {
        state.user = user;
        state.isAuthenticated = true;
        state.preferences = { ...state.preferences, ...user.preferences };
      }
    },
    
    // Reset user state
    resetUserState: (state) => {
      state.user = null;
      state.isAuthenticated = false;
      state.error = null;
      state.loginError = null;
      state.registerError = null;
      state.profileError = null;
      state.passwordError = null;
      state.successMessage = null;
      state.passwordChangeSuccess = null;
      state.lastActivity = null;
      state.sessionExpiry = null;
    }
  },
  
  extraReducers: (builder) => {
    // Login
    builder
      .addCase(login.pending, (state) => {
        state.loginLoading = true;
        state.loginError = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.loginLoading = false;
        state.user = action.payload;
        state.isAuthenticated = true;
        state.lastActivity = new Date().toISOString();
        state.preferences = { ...state.preferences, ...action.payload.preferences };
      })
      .addCase(login.rejected, (state, action) => {
        state.loginLoading = false;
        state.loginError = action.payload;
        state.user = null;
        state.isAuthenticated = false;
      })
      
    // Register
      .addCase(register.pending, (state) => {
        state.registerLoading = true;
        state.registerError = null;
      })
      .addCase(register.fulfilled, (state, action) => {
        state.registerLoading = false;
        state.user = action.payload;
        state.isAuthenticated = true;
        state.lastActivity = new Date().toISOString();
        state.successMessage = 'Registration successful! Welcome to the platform.';
      })
      .addCase(register.rejected, (state, action) => {
        state.registerLoading = false;
        state.registerError = action.payload;
        state.user = null;
        state.isAuthenticated = false;
      })
      
    // Logout
      .addCase(logout.pending, (state) => {
        state.loading = true;
      })
      .addCase(logout.fulfilled, (state) => {
        state.loading = false;
        state.user = null;
        state.isAuthenticated = false;
        state.error = null;
        state.loginError = null;
        state.registerError = null;
        state.profileError = null;
        state.passwordError = null;
        state.successMessage = null;
        state.passwordChangeSuccess = null;
        state.lastActivity = null;
        state.sessionExpiry = null;
      })
      .addCase(logout.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        // Still clear user data even on error
        state.user = null;
        state.isAuthenticated = false;
      })
      
    // Get profile
      .addCase(getProfile.pending, (state) => {
        state.profileLoading = true;
        state.profileError = null;
      })
      .addCase(getProfile.fulfilled, (state, action) => {
        state.profileLoading = false;
        state.user = action.payload;
        state.isAuthenticated = true;
        state.lastActivity = new Date().toISOString();
        state.preferences = { ...state.preferences, ...action.payload.preferences };
      })
      .addCase(getProfile.rejected, (state, action) => {
        state.profileLoading = false;
        state.profileError = action.payload;
        // Don't clear user on profile fetch error unless it's auth related
        if (action.payload.includes('401') || action.payload.includes('unauthorized')) {
          state.user = null;
          state.isAuthenticated = false;
        }
      })
      
    // Update profile
      .addCase(updateProfile.pending, (state) => {
        state.profileLoading = true;
        state.profileError = null;
      })
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.profileLoading = false;
        state.user = action.payload;
        state.preferences = { ...state.preferences, ...action.payload.preferences };
        state.successMessage = 'Profile updated successfully!';
      })
      .addCase(updateProfile.rejected, (state, action) => {
        state.profileLoading = false;
        state.profileError = action.payload;
      })
      
    // Change password
      .addCase(changePassword.pending, (state) => {
        state.passwordLoading = true;
        state.passwordError = null;
      })
      .addCase(changePassword.fulfilled, (state, action) => {
        state.passwordLoading = false;
        state.passwordChangeSuccess = action.payload;
      })
      .addCase(changePassword.rejected, (state, action) => {
        state.passwordLoading = false;
        state.passwordError = action.payload;
      })
      
    // Forgot password
      .addCase(forgotPassword.pending, (state) => {
        state.passwordLoading = true;
        state.passwordError = null;
      })
      .addCase(forgotPassword.fulfilled, (state, action) => {
        state.passwordLoading = false;
        state.successMessage = action.payload;
      })
      .addCase(forgotPassword.rejected, (state, action) => {
        state.passwordLoading = false;
        state.passwordError = action.payload;
      })
      
    // Reset password
      .addCase(resetPassword.pending, (state) => {
        state.passwordLoading = true;
        state.passwordError = null;
      })
      .addCase(resetPassword.fulfilled, (state, action) => {
        state.passwordLoading = false;
        state.successMessage = action.payload;
      })
      .addCase(resetPassword.rejected, (state, action) => {
        state.passwordLoading = false;
        state.passwordError = action.payload;
      });
  }
});

// Export actions
export const {
  clearError,
  clearSuccess,
  updateUser,
  updatePreferences,
  setAuthenticated,
  updateLastActivity,
  setSessionExpiry,
  initializeUser,
  resetUserState
} = userSlice.actions;

// Selectors
export const selectUser = (state) => state.user.user;
export const selectIsAuthenticated = (state) => state.user.isAuthenticated;
export const selectUserLoading = (state) => state.user.loading;
export const selectLoginLoading = (state) => state.user.loginLoading;
export const selectRegisterLoading = (state) => state.user.registerLoading;
export const selectProfileLoading = (state) => state.user.profileLoading;
export const selectPasswordLoading = (state) => state.user.passwordLoading;
export const selectUserError = (state) => state.user.error;
export const selectLoginError = (state) => state.user.loginError;
export const selectRegisterError = (state) => state.user.registerError;
export const selectProfileError = (state) => state.user.profileError;
export const selectPasswordError = (state) => state.user.passwordError;
export const selectSuccessMessage = (state) => state.user.successMessage;
export const selectPasswordChangeSuccess = (state) => state.user.passwordChangeSuccess;
export const selectUserPreferences = (state) => state.user.preferences;
export const selectLastActivity = (state) => state.user.lastActivity;
export const selectSessionExpiry = (state) => state.user.sessionExpiry;

// Complex selectors
export const selectUserRole = (state) => state.user.user?.role;
export const selectUserDepartment = (state) => state.user.user?.department;
export const selectUserPermissions = (state) => {
  const user = state.user.user;
  if (!user) return [];
  
  // Define permissions based on role
  const rolePermissions = {
    admin: ['*'], // All permissions
    manager: [
      'read:all_assessments',
      'create:assessment',
      'update:assessment',
      'delete:assessment',
      'read:users',
      'read:analytics',
      'manage:department'
    ],
    analyst: [
      'read:assessments',
      'create:assessment',
      'update:own_assessment',
      'read:analytics',
      'analyze:data'
    ],
    user: [
      'read:own_assessments',
      'create:assessment',
      'update:own_assessment',
      'read:profile'
    ]
  };
  
  return rolePermissions[user.role] || [];
};

export const selectCanAccess = (permission) => (state) => {
  const permissions = selectUserPermissions(state);
  return permissions.includes('*') || permissions.includes(permission);
};

export const selectUserDisplayName = (state) => {
  const user = state.user.user;
  if (!user) return '';
  
  if (user.profile?.firstName && user.profile?.lastName) {
    return `${user.profile.firstName} ${user.profile.lastName}`;
  }
  
  return user.name || user.email || '';
};

export const selectUserInitials = (state) => {
  const user = state.user.user;
  if (!user) return '';
  
  const displayName = selectUserDisplayName(state);
  const names = displayName.split(' ');
  
  if (names.length >= 2) {
    return `${names[0].charAt(0)}${names[names.length - 1].charAt(0)}`.toUpperCase();
  }
  
  return displayName.charAt(0).toUpperCase();
};

// Export reducer
export default userSlice.reducer;