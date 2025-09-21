import React from 'react';
import { authApi } from './api';

// Constants
const TOKEN_KEY = 'authToken';
const USER_KEY = 'user';
const REFRESH_TOKEN_KEY = 'refreshToken';
const TOKEN_EXPIRY_KEY = 'tokenExpiry';

class AuthService {
  constructor() {
    this.isInitialized = false;
    this.user = null;
    this.token = null;
    this.refreshTokenTimeout = null;
  }

  // Initialize auth service
  initialize() {
    if (this.isInitialized) return;

    this.token = localStorage.getItem(TOKEN_KEY);
    const userData = localStorage.getItem(USER_KEY);
    
    if (userData) {
      try {
        this.user = JSON.parse(userData);
      } catch (error) {
        console.error('Failed to parse user data:', error);
        this.clearAuth();
      }
    }

    // Setup automatic token refresh
    if (this.token) {
      this.scheduleTokenRefresh();
    }

    this.isInitialized = true;
  }

  // Login user
  async login(credentials) {
    try {
      const response = await authApi.login(credentials);
      
      if (response.success && response.token) {
        this.setAuth(response.token, response.user, response.refreshToken);
        return { success: true, user: response.user };
      } else {
        throw new Error(response.message || 'Login failed');
      }
    } catch (error) {
      console.error('Login error:', error);
      return { 
        success: false, 
        error: error.message || 'Login failed' 
      };
    }
  }

  // Register user
  async register(userData) {
    try {
      const response = await authApi.register(userData);
      
      if (response.success && response.token) {
        this.setAuth(response.token, response.user, response.refreshToken);
        return { success: true, user: response.user };
      } else {
        throw new Error(response.message || 'Registration failed');
      }
    } catch (error) {
      console.error('Registration error:', error);
      return { 
        success: false, 
        error: error.message || 'Registration failed' 
      };
    }
  }

  // Logout user
  async logout() {
    try {
      // Call logout API to invalidate token on server
      if (this.token) {
        await authApi.logout();
      }
    } catch (error) {
      console.error('Logout API call failed:', error);
      // Continue with local logout even if API call fails
    } finally {
      this.clearAuth();
      return { success: true };
    }
  }

  // Refresh token
  async refreshToken() {
    try {
      const response = await authApi.refreshToken();
      
      if (response.success && response.token) {
        this.setAuth(response.token, this.user, response.refreshToken);
        return { success: true };
      } else {
        throw new Error('Token refresh failed');
      }
    } catch (error) {
      console.error('Token refresh error:', error);
      this.clearAuth();
      return { success: false, error: error.message };
    }
  }

  // Get current user profile
  async getProfile() {
    try {
      const response = await authApi.getProfile();
      
      if (response.success && response.user) {
        this.user = response.user;
        localStorage.setItem(USER_KEY, JSON.stringify(response.user));
        return { success: true, user: response.user };
      } else {
        throw new Error('Failed to get profile');
      }
    } catch (error) {
      console.error('Get profile error:', error);
      return { success: false, error: error.message };
    }
  }

  // Update user profile
  async updateProfile(userData) {
    try {
      const response = await authApi.updateProfile(userData);
      
      if (response.success && response.user) {
        this.user = response.user;
        localStorage.setItem(USER_KEY, JSON.stringify(response.user));
        return { success: true, user: response.user };
      } else {
        throw new Error('Failed to update profile');
      }
    } catch (error) {
      console.error('Update profile error:', error);
      return { success: false, error: error.message };
    }
  }

  // Change password
  async changePassword(passwordData) {
    try {
      const response = await authApi.changePassword(passwordData);
      
      if (response.success) {
        return { success: true, message: response.message };
      } else {
        throw new Error(response.message || 'Password change failed');
      }
    } catch (error) {
      console.error('Change password error:', error);
      return { success: false, error: error.message };
    }
  }

  // Forgot password
  async forgotPassword(email) {
    try {
      const response = await authApi.forgotPassword(email);
      
      if (response.success) {
        return { success: true, message: response.message };
      } else {
        throw new Error(response.message || 'Failed to send password reset email');
      }
    } catch (error) {
      console.error('Forgot password error:', error);
      return { success: false, error: error.message };
    }
  }

  // Reset password
  async resetPassword(resetData) {
    try {
      const response = await authApi.resetPassword(resetData);
      
      if (response.success) {
        return { success: true, message: response.message };
      } else {
        throw new Error(response.message || 'Password reset failed');
      }
    } catch (error) {
      console.error('Reset password error:', error);
      return { success: false, error: error.message };
    }
  }

  // Check if user is authenticated
  isAuthenticated() {
    return !!(this.token && this.user && !this.isTokenExpired());
  }

  // Check if token is expired
  isTokenExpired() {
    const expiry = localStorage.getItem(TOKEN_EXPIRY_KEY);
    if (!expiry) return false;
    
    return Date.now() > parseInt(expiry);
  }

  // Get current user
  getCurrentUser() {
    return this.user;
  }

  // Get current token
  getToken() {
    return this.token;
  }

  // Check if user has specific role
  hasRole(role) {
    return this.user?.role === role;
  }

  // Check if user has any of the specified roles
  hasAnyRole(roles) {
    if (!Array.isArray(roles)) roles = [roles];
    return roles.includes(this.user?.role);
  }

  // Check if user has permission for specific action
  hasPermission(permission) {
    if (!this.user) return false;

    const userRole = this.user.role;
    
    // Admin has all permissions
    if (userRole === 'admin') return true;

    // Define role permissions
    const rolePermissions = {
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

    const permissions = rolePermissions[userRole] || [];
    return permissions.includes(permission);
  }

  // Check if user can access department data
  canAccessDepartment(department) {
    if (!this.user) return false;
    
    // Admin can access all departments
    if (this.user.role === 'admin') return true;
    
    // Manager can access their own department
    if (this.user.role === 'manager' && this.user.department === department) {
      return true;
    }
    
    // Users can only access their own department
    return this.user.department === department;
  }

  // Set authentication data
  setAuth(token, user, refreshToken = null) {
    this.token = token;
    this.user = user;
    
    // Store in localStorage
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    
    if (refreshToken) {
      localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    }

    // Set token expiry (assuming 24 hour tokens)
    const expiry = Date.now() + (24 * 60 * 60 * 1000);
    localStorage.setItem(TOKEN_EXPIRY_KEY, expiry.toString());

    // Schedule token refresh
    this.scheduleTokenRefresh();

    // Dispatch auth event
    this.dispatchAuthEvent('login', user);
  }

  // Clear authentication data
  clearAuth() {
    this.token = null;
    this.user = null;
    
    // Clear localStorage
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(TOKEN_EXPIRY_KEY);

    // Clear refresh timeout
    if (this.refreshTokenTimeout) {
      clearTimeout(this.refreshTokenTimeout);
      this.refreshTokenTimeout = null;
    }

    // Dispatch auth event
    this.dispatchAuthEvent('logout');
  }

  // Schedule automatic token refresh
  scheduleTokenRefresh() {
    if (this.refreshTokenTimeout) {
      clearTimeout(this.refreshTokenTimeout);
    }

    const expiry = localStorage.getItem(TOKEN_EXPIRY_KEY);
    if (!expiry) return;

    const expiryTime = parseInt(expiry);
    const now = Date.now();
    const timeUntilExpiry = expiryTime - now;
    
    // Refresh token 5 minutes before expiry
    const refreshTime = Math.max(timeUntilExpiry - (5 * 60 * 1000), 60000); // minimum 1 minute

    this.refreshTokenTimeout = setTimeout(async () => {
      if (this.isAuthenticated()) {
        const result = await this.refreshToken();
        if (!result.success) {
          console.warn('Token refresh failed, user will be logged out');
        }
      }
    }, refreshTime);
  }

  // Dispatch authentication events
  dispatchAuthEvent(type, data = null) {
    const event = new CustomEvent('authStateChange', {
      detail: { type, data, user: this.user, isAuthenticated: this.isAuthenticated() }
    });
    window.dispatchEvent(event);
  }

  // Get user display name
  getUserDisplayName() {
    if (!this.user) return '';
    
    if (this.user.profile?.firstName && this.user.profile?.lastName) {
      return `${this.user.profile.firstName} ${this.user.profile.lastName}`;
    }
    
    return this.user.name || this.user.email || '';
  }

  // Get user initials
  getUserInitials() {
    if (!this.user) return '';
    
    const displayName = this.getUserDisplayName();
    const names = displayName.split(' ');
    
    if (names.length >= 2) {
      return `${names[0].charAt(0)}${names[names.length - 1].charAt(0)}`.toUpperCase();
    }
    
    return displayName.charAt(0).toUpperCase();
  }

  // Validate session
  async validateSession() {
    if (!this.isAuthenticated()) {
      return { valid: false, reason: 'Not authenticated' };
    }

    try {
      const result = await this.getProfile();
      if (result.success) {
        return { valid: true, user: result.user };
      } else {
        this.clearAuth();
        return { valid: false, reason: 'Session validation failed' };
      }
    } catch (error) {
      this.clearAuth();
      return { valid: false, reason: error.message };
    }
  }

  // Auto-login if token exists
  async autoLogin() {
    if (!this.token || this.isTokenExpired()) {
      this.clearAuth();
      return { success: false, reason: 'No valid token' };
    }

    try {
      const result = await this.getProfile();
      if (result.success) {
        this.scheduleTokenRefresh();
        return { success: true, user: result.user };
      } else {
        this.clearAuth();
        return { success: false, reason: 'Profile fetch failed' };
      }
    } catch (error) {
      this.clearAuth();
      return { success: false, reason: error.message };
    }
  }
}

// Create singleton instance
const authService = new AuthService();

// Custom hook for auth state
export const useAuth = () => {
  const [authState, setAuthState] = React.useState({
    isAuthenticated: authService.isAuthenticated(),
    user: authService.getCurrentUser(),
    loading: true
  });

  React.useEffect(() => {
    // Initialize auth service
    authService.initialize();
    
    // Auto-login if token exists
    authService.autoLogin().then(result => {
      setAuthState({
        isAuthenticated: authService.isAuthenticated(),
        user: authService.getCurrentUser(),
        loading: false
      });
    });

    // Listen for auth state changes
    const handleAuthChange = (event) => {
      setAuthState({
        isAuthenticated: event.detail.isAuthenticated,
        user: event.detail.user,
        loading: false
      });
    };

    window.addEventListener('authStateChange', handleAuthChange);
    
    return () => {
      window.removeEventListener('authStateChange', handleAuthChange);
    };
  }, []);

  return authState;
};

// Auth utilities
export const authUtils = {
  // Redirect to login
  redirectToLogin: (returnUrl = null) => {
    const url = returnUrl ? `/login?returnUrl=${encodeURIComponent(returnUrl)}` : '/login';
    window.location.href = url;
  },

  // Redirect after login
  redirectAfterLogin: () => {
    const urlParams = new URLSearchParams(window.location.search);
    const returnUrl = urlParams.get('returnUrl');
    
    if (returnUrl && returnUrl.startsWith('/')) {
      window.location.href = returnUrl;
    } else {
      window.location.href = '/dashboard';
    }
  },

  // Format user role for display
  formatRole: (role) => {
    const roleMap = {
      admin: 'Administrator',
      manager: 'Manager',
      analyst: 'Analyst',
      user: 'User'
    };
    
    return roleMap[role] || role;
  },

  // Get role color
  getRoleColor: (role) => {
    const colorMap = {
      admin: 'error',
      manager: 'warning',
      analyst: 'info',
      user: 'default'
    };
    
    return colorMap[role] || 'default';
  }
};

export default authService;