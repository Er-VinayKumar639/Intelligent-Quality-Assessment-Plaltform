const { body, validationResult, param, query } = require('express-validator');
const mongoose = require('mongoose');

// Helper function to handle validation errors
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: errors.array()
    });
  }
  next();
};

// User validation rules
const validateUserRegistration = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters')
    .matches(/^[a-zA-Z\s]+$/)
    .withMessage('Name must contain only letters and spaces'),
  
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  
  body('password')
    .isLength({ min: 8, max: 128 })
    .withMessage('Password must be between 8 and 128 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number'),
  
  body('role')
    .optional()
    .isIn(['user', 'admin', 'manager', 'analyst'])
    .withMessage('Role must be one of: user, admin, manager, analyst'),
  
  body('department')
    .optional()
    .isIn(['Manufacturing', 'Quality Control', 'Customer Service', 'Research & Development', 'Supply Chain', 'Compliance', 'Engineering', 'Operations'])
    .withMessage('Invalid department'),
  
  handleValidationErrors
];

const validateUserLogin = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  
  body('password')
    .notEmpty()
    .withMessage('Password is required'),
  
  handleValidationErrors
];

const validateUserCreation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  
  body('password')
    .isLength({ min: 8, max: 128 })
    .withMessage('Password must be between 8 and 128 characters'),
  
  body('role')
    .isIn(['user', 'admin', 'manager', 'analyst'])
    .withMessage('Role must be one of: user, admin, manager, analyst'),
  
  body('department')
    .isIn(['Manufacturing', 'Quality Control', 'Customer Service', 'Research & Development', 'Supply Chain', 'Compliance', 'Engineering', 'Operations'])
    .withMessage('Department is required'),
  
  handleValidationErrors
];

const validateUserUpdate = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  
  body('role')
    .optional()
    .isIn(['user', 'admin', 'manager', 'analyst'])
    .withMessage('Role must be one of: user, admin, manager, analyst'),
  
  body('department')
    .optional()
    .isIn(['Manufacturing', 'Quality Control', 'Customer Service', 'Research & Development', 'Supply Chain', 'Compliance', 'Engineering', 'Operations'])
    .withMessage('Invalid department'),
  
  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be a boolean'),
  
  handleValidationErrors
];

const validateProfileUpdate = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  
  body('preferences')
    .optional()
    .isObject()
    .withMessage('Preferences must be an object'),
  
  handleValidationErrors
];

const validatePasswordChange = [
  body('currentPassword')
    .notEmpty()
    .withMessage('Current password is required'),
  
  body('newPassword')
    .isLength({ min: 8, max: 128 })
    .withMessage('New password must be between 8 and 128 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('New password must contain at least one uppercase letter, one lowercase letter, and one number'),
  
  handleValidationErrors
];

const validateForgotPassword = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  
  handleValidationErrors
];

const validateResetPassword = [
  body('token')
    .notEmpty()
    .withMessage('Reset token is required'),
  
  body('newPassword')
    .isLength({ min: 8, max: 128 })
    .withMessage('New password must be between 8 and 128 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('New password must contain at least one uppercase letter, one lowercase letter, and one number'),
  
  handleValidationErrors
];

// Assessment validation rules
const validateAssessment = [
  body('title')
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage('Title must be between 1 and 200 characters'),
  
  body('type')
    .isIn(['product', 'process', 'service', 'compliance'])
    .withMessage('Type must be one of: product, process, service, compliance'),
  
  body('department')
    .isIn(['Manufacturing', 'Quality Control', 'Customer Service', 'Research & Development', 'Supply Chain', 'Compliance', 'Engineering', 'Operations'])
    .withMessage('Department is required'),
  
  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description must not exceed 1000 characters'),
  
  body('status')
    .optional()
    .isIn(['draft', 'scheduled', 'in_progress', 'completed', 'cancelled', 'analyzed'])
    .withMessage('Invalid status'),
  
  body('priority')
    .optional()
    .isIn(['low', 'medium', 'high', 'critical'])
    .withMessage('Priority must be one of: low, medium, high, critical'),
  
  body('dueDate')
    .optional()
    .isISO8601()
    .toDate()
    .withMessage('Due date must be a valid date'),
  
  body('criteria')
    .optional()
    .isArray({ max: 50 })
    .withMessage('Criteria must be an array with maximum 50 items'),
  
  body('metrics')
    .optional()
    .isObject()
    .withMessage('Metrics must be an object'),
  
  body('metrics.efficiency')
    .optional()
    .isFloat({ min: 0, max: 1 })
    .withMessage('Efficiency must be between 0 and 1'),
  
  body('metrics.reliability')
    .optional()
    .isFloat({ min: 0, max: 1 })
    .withMessage('Reliability must be between 0 and 1'),
  
  body('metrics.performance')
    .optional()
    .isFloat({ min: 0, max: 1 })
    .withMessage('Performance must be between 0 and 1'),
  
  body('metrics.safety')
    .optional()
    .isFloat({ min: 0, max: 1 })
    .withMessage('Safety must be between 0 and 1'),
  
  body('metrics.usability')
    .optional()
    .isFloat({ min: 0, max: 1 })
    .withMessage('Usability must be between 0 and 1'),
  
  handleValidationErrors
];

// Parameter validation
const validateObjectId = [
  param('id')
    .custom((value) => {
      if (!mongoose.Types.ObjectId.isValid(value)) {
        throw new Error('Invalid ID format');
      }
      return true;
    }),
  
  handleValidationErrors
];

const validatePagination = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  
  handleValidationErrors
];

// Quality metrics validation
const validateQualityMetrics = [
  body('metrics')
    .isObject()
    .withMessage('Metrics object is required'),
  
  body('metrics.efficiency')
    .optional()
    .isFloat({ min: 0, max: 1 })
    .withMessage('Efficiency must be between 0 and 1'),
  
  body('metrics.reliability')
    .optional()
    .isFloat({ min: 0, max: 1 })
    .withMessage('Reliability must be between 0 and 1'),
  
  body('metrics.performance')
    .optional()
    .isFloat({ min: 0, max: 1 })
    .withMessage('Performance must be between 0 and 1'),
  
  body('metrics.safety')
    .optional()
    .isFloat({ min: 0, max: 1 })
    .withMessage('Safety must be between 0 and 1'),
  
  body('metrics.usability')
    .optional()
    .isFloat({ min: 0, max: 1 })
    .withMessage('Usability must be between 0 and 1'),
  
  body('historicalData')
    .optional()
    .isArray()
    .withMessage('Historical data must be an array'),
  
  handleValidationErrors
];

// Analytics validation
const validateAnalyticsRequest = [
  query('department')
    .optional()
    .isIn(['Manufacturing', 'Quality Control', 'Customer Service', 'Research & Development', 'Supply Chain', 'Compliance', 'Engineering', 'Operations'])
    .withMessage('Invalid department'),
  
  query('dateFrom')
    .optional()
    .isISO8601()
    .withMessage('dateFrom must be a valid ISO date'),
  
  query('dateTo')
    .optional()
    .isISO8601()
    .withMessage('dateTo must be a valid ISO date'),
  
  query('timeRange')
    .optional()
    .isInt({ min: 1, max: 365 })
    .withMessage('Time range must be between 1 and 365 days'),
  
  handleValidationErrors
];

const validateForecastRequest = [
  body('periods')
    .optional()
    .isInt({ min: 1, max: 90 })
    .withMessage('Periods must be between 1 and 90'),
  
  body('department')
    .optional()
    .isIn(['Manufacturing', 'Quality Control', 'Customer Service', 'Research & Development', 'Supply Chain', 'Compliance', 'Engineering', 'Operations'])
    .withMessage('Invalid department'),
  
  body('metric')
    .optional()
    .isIn(['score', 'efficiency', 'reliability', 'performance', 'safety', 'usability'])
    .withMessage('Invalid metric'),
  
  handleValidationErrors
];

// File upload validation
const validateFileUpload = [
  body('fileType')
    .optional()
    .isIn(['csv', 'xlsx', 'json'])
    .withMessage('File type must be one of: csv, xlsx, json'),
  
  handleValidationErrors
];

// Bulk operations validation
const validateBulkUpdate = [
  body('ids')
    .isArray({ min: 1 })
    .withMessage('IDs array is required and must not be empty'),
  
  body('ids.*')
    .custom((value) => {
      if (!mongoose.Types.ObjectId.isValid(value)) {
        throw new Error('Invalid ID format');
      }
      return true;
    }),
  
  body('updates')
    .isObject()
    .withMessage('Updates object is required'),
  
  handleValidationErrors
];

// Comment validation
const validateComment = [
  body('text')
    .trim()
    .isLength({ min: 1, max: 1000 })
    .withMessage('Comment text must be between 1 and 1000 characters'),
  
  body('isInternal')
    .optional()
    .isBoolean()
    .withMessage('isInternal must be a boolean'),
  
  handleValidationErrors
];

// Search validation
const validateSearch = [
  query('q')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Search query must be between 1 and 100 characters'),
  
  query('type')
    .optional()
    .isIn(['assessments', 'users', 'all'])
    .withMessage('Search type must be one of: assessments, users, all'),
  
  handleValidationErrors
];

// Export validation
const validateExportRequest = [
  query('format')
    .optional()
    .isIn(['csv', 'json', 'xlsx'])
    .withMessage('Export format must be one of: csv, json, xlsx'),
  
  query('dateFrom')
    .optional()
    .isISO8601()
    .withMessage('dateFrom must be a valid ISO date'),
  
  query('dateTo')
    .optional()
    .isISO8601()
    .withMessage('dateTo must be a valid ISO date'),
  
  // Custom validation to ensure dateTo is after dateFrom
  query('dateTo')
    .optional()
    .custom((value, { req }) => {
      if (req.query.dateFrom && value) {
        const dateFrom = new Date(req.query.dateFrom);
        const dateTo = new Date(value);
        if (dateTo <= dateFrom) {
          throw new Error('dateTo must be after dateFrom');
        }
      }
      return true;
    }),
  
  handleValidationErrors
];

// Custom validation functions
const validateDateRange = (req, res, next) => {
  const { dateFrom, dateTo } = req.query;
  
  if (dateFrom && dateTo) {
    const from = new Date(dateFrom);
    const to = new Date(dateTo);
    
    if (from > to) {
      return res.status(400).json({
        success: false,
        error: 'dateFrom must be before dateTo'
      });
    }
    
    // Check if date range is too large (more than 1 year)
    const daysDiff = (to - from) / (1000 * 60 * 60 * 24);
    if (daysDiff > 365) {
      return res.status(400).json({
        success: false,
        error: 'Date range cannot exceed 365 days'
      });
    }
  }
  
  next();
};

const validateScoreRange = [
  query('scoreMin')
    .optional()
    .isFloat({ min: 0, max: 100 })
    .withMessage('Minimum score must be between 0 and 100'),
  
  query('scoreMax')
    .optional()
    .isFloat({ min: 0, max: 100 })
    .withMessage('Maximum score must be between 0 and 100'),
  
  // Custom validation to ensure scoreMax is greater than scoreMin
  query('scoreMax')
    .optional()
    .custom((value, { req }) => {
      if (req.query.scoreMin && value) {
        const scoreMin = parseFloat(req.query.scoreMin);
        const scoreMax = parseFloat(value);
        if (scoreMax <= scoreMin) {
          throw new Error('scoreMax must be greater than scoreMin');
        }
      }
      return true;
    }),
  
  handleValidationErrors
];

// Rate limiting validation
const validateRateLimit = (req, res, next) => {
  // Add custom rate limiting logic here if needed
  // This can be used in conjunction with express-rate-limit
  next();
};

// Request sanitization
const sanitizeInput = (req, res, next) => {
  // Sanitize request body
  if (req.body) {
    req.body = sanitizeObject(req.body);
  }
  
  // Sanitize query parameters
  if (req.query) {
    req.query = sanitizeObject(req.query);
  }
  
  next();
};

function sanitizeObject(obj) {
  if (typeof obj !== 'object' || obj === null) {
    return obj;
  }
  
  const sanitized = {};
  
  for (const key in obj) {
    if (obj.hasOwnProperty(key)) {
      const value = obj[key];
      
      if (typeof value === 'string') {
        // Remove potential XSS and injection attempts
        sanitized[key] = value
          .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
          .replace(/javascript:/gi, '')
          .replace(/on\w+\s*=/gi, '')
          .trim();
      } else if (typeof value === 'object' && value !== null) {
        sanitized[key] = sanitizeObject(value);
      } else {
        sanitized[key] = value;
      }
    }
  }
  
  return sanitized;
}

module.exports = {
  // User validations
  validateUserRegistration,
  validateUserLogin,
  validateUserCreation,
  validateUserUpdate,
  validateProfileUpdate,
  validatePasswordChange,
  validateForgotPassword,
  validateResetPassword,
  
  // Assessment validations
  validateAssessment,
  validateQualityMetrics,
  validateComment,
  
  // General validations
  validateObjectId,
  validatePagination,
  validateSearch,
  validateExportRequest,
  validateBulkUpdate,
  validateFileUpload,
  
  // Analytics validations
  validateAnalyticsRequest,
  validateForecastRequest,
  
  // Custom validations
  validateDateRange,
  validateScoreRange,
  validateRateLimit,
  sanitizeInput,
  
  // Helper
  handleValidationErrors
};