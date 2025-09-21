// Application Constants
export const CONSTANTS = {
  // User Roles
  ROLES: {
    ADMIN: 'admin',
    MANAGER: 'manager',
    ANALYST: 'analyst',
    USER: 'user'
  },

  // Assessment Statuses
  ASSESSMENT_STATUSES: {
    DRAFT: 'draft',
    SCHEDULED: 'scheduled',
    IN_PROGRESS: 'in_progress',
    COMPLETED: 'completed',
    CANCELLED: 'cancelled',
    ANALYZED: 'analyzed'
  },

  // Assessment Types
  ASSESSMENT_TYPES: {
    PRODUCT: 'product',
    PROCESS: 'process',
    SERVICE: 'service',
    COMPLIANCE: 'compliance'
  },

  // Priority Levels
  PRIORITIES: {
    LOW: 'low',
    MEDIUM: 'medium',
    HIGH: 'high',
    CRITICAL: 'critical'
  },

  // Quality Metrics
  QUALITY_METRICS: {
    EFFICIENCY: 'efficiency',
    RELIABILITY: 'reliability',
    PERFORMANCE: 'performance',
    SAFETY: 'safety',
    USABILITY: 'usability'
  },

  // Departments
  DEPARTMENTS: [
    'Manufacturing',
    'Quality Control',
    'Customer Service',
    'Research & Development',
    'Supply Chain',
    'Compliance',
    'Engineering',
    'Operations'
  ],

  // Notification Types
  NOTIFICATION_TYPES: {
    SYSTEM: 'system',
    ASSESSMENT: 'assessment',
    USER: 'user',
    ALERT: 'alert',
    REMINDER: 'reminder'
  },

  // API Endpoints
  API: {
    BASE_URL: process.env.REACT_APP_API_URL || 'http://localhost:3001/api',
    WS_URL: process.env.REACT_APP_WS_URL || 'ws://localhost:3001',
    TIMEOUT: 30000
  },

  // File Upload
  FILE_UPLOAD: {
    MAX_SIZE: 16 * 1024 * 1024, // 16MB
    ALLOWED_TYPES: ['pdf', 'doc', 'docx', 'jpg', 'jpeg', 'png', 'csv', 'xlsx'],
    ALLOWED_MIME_TYPES: [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'image/jpeg',
      'image/png',
      'text/csv',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ]
  },

  // Pagination
  PAGINATION: {
    DEFAULT_PAGE_SIZE: 20,
    PAGE_SIZE_OPTIONS: [10, 20, 50, 100],
    MAX_PAGE_SIZE: 100
  },

  // Date Formats
  DATE_FORMATS: {
    DISPLAY: 'MMM dd, yyyy',
    SHORT: 'MMM dd',
    ISO: 'yyyy-MM-dd',
    DATETIME: 'MMM dd, yyyy HH:mm',
    TIME: 'HH:mm'
  },

  // Chart Colors
  CHART_COLORS: [
    '#3f51b5', // Primary blue
    '#f50057', // Pink
    '#ff9800', // Orange
    '#4caf50', // Green
    '#9c27b0', // Purple
    '#00bcd4', // Cyan
    '#795548', // Brown
    '#607d8b', // Blue grey
    '#ffeb3b', // Yellow
    '#e91e63', // Deep pink
    '#673ab7', // Deep purple
    '#03a9f4'  // Light blue
  ],

  // Theme Colors
  THEME: {
    PRIMARY: '#3f51b5',
    SECONDARY: '#f50057',
    SUCCESS: '#4caf50',
    WARNING: '#ff9800',
    ERROR: '#f44336',
    INFO: '#2196f3'
  },

  // Quality Score Ranges
  QUALITY_RANGES: {
    EXCELLENT: { min: 90, max: 100, color: '#4caf50' },
    GOOD: { min: 80, max: 89, color: '#2196f3' },
    FAIR: { min: 70, max: 79, color: '#ff9800' },
    POOR: { min: 0, max: 69, color: '#f44336' }
  },

  // Risk Levels
  RISK_LEVELS: {
    LOW: { value: 'low', color: '#4caf50', threshold: 0.3 },
    MEDIUM: { value: 'medium', color: '#ff9800', threshold: 0.6 },
    HIGH: { value: 'high', color: '#f44336', threshold: 0.8 },
    CRITICAL: { value: 'critical', color: '#d32f2f', threshold: 1.0 }
  },

  // AI Analysis Types
  AI_ANALYSIS_TYPES: {
    QUALITY_PREDICTION: 'quality_prediction',
    ANOMALY_DETECTION: 'anomaly_detection',
    TREND_ANALYSIS: 'trend_analysis',
    RISK_ASSESSMENT: 'risk_assessment',
    PERFORMANCE_OPTIMIZATION: 'performance_optimization'
  },

  // WebSocket Events
  WS_EVENTS: {
    // Connection
    CONNECT: 'connect',
    DISCONNECT: 'disconnect',
    AUTHENTICATE: 'authenticate',
    
    // Assessment events
    ASSESSMENT_CREATED: 'assessment-created',
    ASSESSMENT_UPDATED: 'assessment-updated',
    ASSESSMENT_DELETED: 'assessment-deleted',
    ASSESSMENT_ANALYZED: 'assessment-analyzed',
    
    // Comment events
    COMMENT_ADDED: 'comment-added',
    
    // User events
    USER_CONNECTED: 'user-connected',
    USER_DISCONNECTED: 'user-disconnected',
    USER_PRESENCE: 'user-presence',
    
    // Notification events
    NOTIFICATION: 'notification',
    
    // System events
    SYSTEM_MAINTENANCE: 'system-maintenance'
  },

  // Local Storage Keys
  STORAGE_KEYS: {
    AUTH_TOKEN: 'authToken',
    USER: 'user',
    PREFERENCES: 'preferences',
    THEME: 'theme',
    SIDEBAR_STATE: 'sidebarState',
    TABLE_SETTINGS: 'tableSettings'
  },

  // Error Codes
  ERROR_CODES: {
    UNAUTHORIZED: 401,
    FORBIDDEN: 403,
    NOT_FOUND: 404,
    VALIDATION_ERROR: 422,
    SERVER_ERROR: 500,
    NETWORK_ERROR: 'NETWORK_ERROR',
    TIMEOUT_ERROR: 'TIMEOUT_ERROR'
  },

  // Validation Rules
  VALIDATION: {
    EMAIL_REGEX: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    PHONE_REGEX: /^[\+]?[1-9][\d]{0,15}$/,
    PASSWORD_MIN_LENGTH: 8,
    NAME_MIN_LENGTH: 2,
    NAME_MAX_LENGTH: 100,
    DESCRIPTION_MAX_LENGTH: 1000,
    COMMENT_MAX_LENGTH: 500
  },

  // Performance Settings
  PERFORMANCE: {
    DEBOUNCE_DELAY: 300,
    THROTTLE_DELAY: 1000,
    CACHE_TTL: 5 * 60 * 1000, // 5 minutes
    RETRY_ATTEMPTS: 3,
    RETRY_DELAY: 1000
  },

  // Feature Flags
  FEATURES: {
    REAL_TIME_UPDATES: process.env.REACT_APP_ENABLE_REAL_TIME === 'true',
    ADVANCED_ANALYTICS: process.env.REACT_APP_ENABLE_ADVANCED_ANALYTICS === 'true',
    ML_PREDICTIONS: process.env.REACT_APP_ENABLE_ML_PREDICTIONS === 'true',
    BATCH_PROCESSING: process.env.REACT_APP_ENABLE_BATCH_PROCESSING === 'true',
    EXPORT_FEATURES: process.env.REACT_APP_ENABLE_EXPORT === 'true',
    DARK_MODE: process.env.REACT_APP_ENABLE_DARK_MODE !== 'false'
  },

  // URL Patterns
  ROUTES: {
    HOME: '/',
    LOGIN: '/login',
    REGISTER: '/register',
    DASHBOARD: '/dashboard',
    ASSESSMENTS: '/assessments',
    ASSESSMENTS_NEW: '/assessments/new',
    ASSESSMENTS_DETAIL: '/assessments/:id',
    ASSESSMENTS_EDIT: '/assessments/:id/edit',
    ANALYTICS: '/analytics',
    AI_INSIGHTS: '/analytics/insights',
    TRENDS: '/analytics/trends',
    PREDICTIONS: '/analytics/predictions',
    PROFILE: '/profile',
    SETTINGS: '/settings',
    ADMIN: '/admin',
    HELP: '/help'
  },

  // Browser Support
  BROWSER_SUPPORT: {
    CHROME: 70,
    FIREFOX: 65,
    SAFARI: 12,
    EDGE: 79
  },

  // Animation Durations (ms)
  ANIMATIONS: {
    FAST: 150,
    NORMAL: 300,
    SLOW: 500,
    PAGE_TRANSITION: 200,
    MODAL_TRANSITION: 300
  },

  // Breakpoints (Material-UI standard)
  BREAKPOINTS: {
    XS: 0,
    SM: 600,
    MD: 960,
    LG: 1280,
    XL: 1920
  },

  // Z-Index Layers
  Z_INDEX: {
    MODAL: 1300,
    SNACKBAR: 1400,
    TOOLTIP: 1500,
    BACKDROP: 1200,
    DRAWER: 1200,
    APP_BAR: 1100
  },

  // Content Security Policy
  CSP: {
    DEFAULT_SRC: "'self'",
    SCRIPT_SRC: "'self' 'unsafe-inline' 'unsafe-eval'",
    STYLE_SRC: "'self' 'unsafe-inline'",
    IMG_SRC: "'self' data: https:",
    FONT_SRC: "'self' https://fonts.gstatic.com",
    CONNECT_SRC: "'self' ws: wss:"
  },

  // Analytics Events
  ANALYTICS_EVENTS: {
    PAGE_VIEW: 'page_view',
    USER_LOGIN: 'user_login',
    USER_LOGOUT: 'user_logout',
    ASSESSMENT_CREATED: 'assessment_created',
    ASSESSMENT_COMPLETED: 'assessment_completed',
    AI_ANALYSIS_RUN: 'ai_analysis_run',
    REPORT_GENERATED: 'report_generated',
    ERROR_OCCURRED: 'error_occurred'
  }
};

// Role-based permissions
export const PERMISSIONS = {
  [CONSTANTS.ROLES.ADMIN]: [
    'create:assessment',
    'read:all_assessments',
    'update:assessment',
    'delete:assessment',
    'manage:users',
    'read:analytics',
    'manage:system',
    'export:data'
  ],
  
  [CONSTANTS.ROLES.MANAGER]: [
    'create:assessment',
    'read:department_assessments',
    'update:department_assessments',
    'delete:department_assessments',
    'read:team_analytics',
    'manage:team',
    'export:department_data'
  ],
  
  [CONSTANTS.ROLES.ANALYST]: [
    'create:assessment',
    'read:assessments',
    'update:own_assessments',
    'read:analytics',
    'run:ai_analysis',
    'export:reports'
  ],
  
  [CONSTANTS.ROLES.USER]: [
    'create:assessment',
    'read:own_assessments',
    'update:own_assessments',
    'read:profile'
  ]
};

// Quality metric weights for scoring
export const METRIC_WEIGHTS = {
  [CONSTANTS.QUALITY_METRICS.EFFICIENCY]: 0.25,
  [CONSTANTS.QUALITY_METRICS.RELIABILITY]: 0.25,
  [CONSTANTS.QUALITY_METRICS.PERFORMANCE]: 0.20,
  [CONSTANTS.QUALITY_METRICS.SAFETY]: 0.20,
  [CONSTANTS.QUALITY_METRICS.USABILITY]: 0.10
};

// Default user preferences
export const DEFAULT_PREFERENCES = {
  theme: 'light',
  language: 'en',
  timezone: 'UTC',
  notifications: {
    email: true,
    push: true,
    desktop: true,
    sound: true
  },
  dashboard: {
    defaultView: 'grid',
    autoRefresh: true,
    refreshInterval: 300000,
    showMetrics: true,
    showCharts: true
  },
  table: {
    density: 'standard',
    rowsPerPage: 20,
    stickyHeader: true
  }
};

export default CONSTANTS;