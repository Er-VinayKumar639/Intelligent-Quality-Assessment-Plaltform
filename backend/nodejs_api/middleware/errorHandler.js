const mongoose = require('mongoose');
const winston = require('winston');

// Configure logger
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.printf(({ timestamp, level, message, stack }) => {
      return `${timestamp} [${level.toUpperCase()}]: ${message}${stack ? '\n' + stack : ''}`;
    })
  ),
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    }),
    new winston.transports.File({ 
      filename: 'logs/error.log', 
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5
    }),
    new winston.transports.File({ 
      filename: 'logs/combined.log',
      maxsize: 5242880, // 5MB
      maxFiles: 5
    })
  ]
});

// Development error handler
const developmentErrors = (err, req, res, next) => {
  err.stack = err.stack || '';
  
  const errorDetails = {
    success: false,
    error: err.message,
    status: err.status || 500,
    timestamp: new Date().toISOString(),
    path: req.originalUrl,
    method: req.method,
    stack: err.stack,
    details: err.details || null
  };
  
  logger.error('Development Error:', errorDetails);
  
  res.status(err.status || 500).json(errorDetails);
};

// Production error handler
const productionErrors = (err, req, res, next) => {
  const errorResponse = {
    success: false,
    error: 'Something went wrong',
    timestamp: new Date().toISOString(),
    requestId: req.id || 'unknown'
  };
  
  // Only show specific error messages for certain error types
  if (err.name === 'ValidationError' || err.status === 400) {
    errorResponse.error = err.message;
    errorResponse.details = err.details;
  } else if (err.status === 401) {
    errorResponse.error = 'Authentication required';
  } else if (err.status === 403) {
    errorResponse.error = 'Access denied';
  } else if (err.status === 404) {
    errorResponse.error = 'Resource not found';
  } else if (err.status === 429) {
    errorResponse.error = 'Too many requests';
    errorResponse.retryAfter = err.retryAfter;
  }
  
  // Log error details internally
  const logDetails = {
    error: err.message,
    stack: err.stack,
    status: err.status || 500,
    path: req.originalUrl,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    timestamp: new Date().toISOString()
  };
  
  if (req.user) {
    logDetails.userId = req.user.userId;
    logDetails.userEmail = req.user.email;
  }
  
  logger.error('Production Error:', logDetails);
  
  res.status(err.status || 500).json(errorResponse);
};

// Handle specific error types
const handleCastErrorDB = (err) => {
  const message = `Invalid ${err.path}: ${err.value}`;
  return createError(message, 400);
};

const handleDuplicateFieldsDB = (err) => {
  const value = err.errmsg?.match(/(["'])(\\?.)*?\1/);
  const message = `Duplicate field value: ${value ? value[0] : 'unknown'}. Please use another value`;
  return createError(message, 400);
};

const handleValidationErrorDB = (err) => {
  const errors = Object.values(err.errors).map(val => val.message);
  const message = `Invalid input data: ${errors.join('. ')}`;
  return createError(message, 400, { validationErrors: errors });
};

const handleJWTError = () => {
  return createError('Invalid token. Please log in again', 401);
};

const handleJWTExpiredError = () => {
  return createError('Your token has expired. Please log in again', 401);
};

const handleMulterError = (err) => {
  if (err.code === 'LIMIT_FILE_SIZE') {
    return createError('File too large. Maximum size is 16MB', 400);
  } else if (err.code === 'LIMIT_FILE_COUNT') {
    return createError('Too many files. Maximum is 5 files', 400);
  } else if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    return createError('Unexpected file field', 400);
  }
  return createError('File upload error', 400);
};

const handleConnectionError = (err) => {
  if (err.code === 'ECONNREFUSED') {
    return createError('Database connection refused', 500);
  } else if (err.code === 'ENOTFOUND') {
    return createError('Database host not found', 500);
  }
  return createError('Database connection error', 500);
};

// Create standardized error
const createError = (message, statusCode, details = null) => {
  const error = new Error(message);
  error.status = statusCode;
  error.details = details;
  error.isOperational = true;
  return error;
};

// Main error handling middleware
const errorHandler = (err, req, res, next) => {
  // Make a copy of the error
  let error = { ...err };
  error.message = err.message;
  
  // Log to console in development
  if (process.env.NODE_ENV === 'development') {
    console.error('Error Stack:', err.stack);
  }
  
  // Mongoose bad ObjectId
  if (err.name === 'CastError') {
    error = handleCastErrorDB(error);
  }
  
  // Mongoose duplicate key
  if (err.code === 11000) {
    error = handleDuplicateFieldsDB(error);
  }
  
  // Mongoose validation error
  if (err.name === 'ValidationError') {
    error = handleValidationErrorDB(error);
  }
  
  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    error = handleJWTError();
  }
  
  if (err.name === 'TokenExpiredError') {
    error = handleJWTExpiredError();
  }
  
  // Multer errors
  if (err.name === 'MulterError') {
    error = handleMulterError(error);
  }
  
  // MongoDB connection errors
  if (err.name === 'MongoNetworkError' || err.name === 'MongooseServerSelectionError') {
    error = handleConnectionError(error);
  }
  
  // Express-validator errors
  if (err.type === 'entity.parse.failed') {
    error = createError('Invalid JSON payload', 400);
  }
  
  // Request size errors
  if (err.type === 'entity.too.large') {
    error = createError('Request payload too large', 413);
  }
  
  // Timeout errors
  if (err.code === 'TIMEOUT') {
    error = createError('Request timeout', 408);
  }
  
  // Rate limiting errors
  if (err.message && err.message.includes('Too many requests')) {
    error.status = 429;
    error.retryAfter = err.retryAfter || 900; // 15 minutes default
  }
  
  // Handle uncaught exceptions
  if (err.code === 'ECONNRESET' || err.code === 'EPIPE') {
    logger.warn('Connection reset or broken pipe:', {
      error: err.message,
      path: req.originalUrl,
      method: req.method
    });
    return; // Don't send response as connection is already closed
  }
  
  // Choose error handler based on environment
  if (process.env.NODE_ENV === 'development') {
    return developmentErrors(error, req, res, next);
  } else {
    return productionErrors(error, req, res, next);
  }
};

// Handle 404 errors (when no route matches)
const notFound = (req, res, next) => {
  const error = createError(`Route ${req.originalUrl} not found`, 404);
  next(error);
};

// Handle async errors (catch async function errors)
const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
  
  // Close server gracefully
  if (global.server) {
    global.server.close(() => {
      process.exit(1);
    });
  } else {
    process.exit(1);
  }
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  
  // Close server gracefully
  if (global.server) {
    global.server.close(() => {
      process.exit(1);
    });
  } else {
    process.exit(1);
  }
});

// Graceful shutdown
const gracefulShutdown = (signal) => {
  logger.info(`Received ${signal}. Starting graceful shutdown...`);
  
  if (global.server) {
    global.server.close((err) => {
      if (err) {
        logger.error('Error during server shutdown:', err);
        process.exit(1);
      }
      
      // Close database connection
      mongoose.connection.close(() => {
        logger.info('Database connection closed');
        process.exit(0);
      });
    });
    
    // Force close after 10 seconds
    setTimeout(() => {
      logger.error('Forced shutdown after timeout');
      process.exit(1);
    }, 10000);
  } else {
    process.exit(0);
  }
};

// Listen for shutdown signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle MongoDB connection events
mongoose.connection.on('error', (err) => {
  logger.error('MongoDB connection error:', err);
});

mongoose.connection.on('disconnected', () => {
  logger.warn('MongoDB disconnected');
});

mongoose.connection.on('reconnected', () => {
  logger.info('MongoDB reconnected');
});

// Request timeout middleware
const requestTimeout = (timeout = 30000) => {
  return (req, res, next) => {
    req.setTimeout(timeout, () => {
      const err = createError('Request timeout', 408);
      next(err);
    });
    next();
  };
};

// Health check endpoint error handler
const healthCheckErrorHandler = (err, req, res, next) => {
  res.status(503).json({
    success: false,
    error: 'Service unavailable',
    message: 'Health check failed',
    timestamp: new Date().toISOString()
  });
};

// Custom error classes
class AppError extends Error {
  constructor(message, statusCode, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.isOperational = true;
    this.details = details;
    
    Error.captureStackTrace(this, this.constructor);
  }
}

class ValidationError extends AppError {
  constructor(message, details = null) {
    super(message, 400, details);
    this.name = 'ValidationError';
  }
}

class AuthenticationError extends AppError {
  constructor(message = 'Authentication failed') {
    super(message, 401);
    this.name = 'AuthenticationError';
  }
}

class AuthorizationError extends AppError {
  constructor(message = 'Access denied') {
    super(message, 403);
    this.name = 'AuthorizationError';
  }
}

class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super(message, 404);
    this.name = 'NotFoundError';
  }
}

class ConflictError extends AppError {
  constructor(message = 'Resource conflict') {
    super(message, 409);
    this.name = 'ConflictError';
  }
}

class RateLimitError extends AppError {
  constructor(message = 'Too many requests', retryAfter = 900) {
    super(message, 429);
    this.name = 'RateLimitError';
    this.retryAfter = retryAfter;
  }
}

class ServiceUnavailableError extends AppError {
  constructor(message = 'Service temporarily unavailable') {
    super(message, 503);
    this.name = 'ServiceUnavailableError';
  }
}

module.exports = {
  errorHandler,
  notFound,
  asyncHandler,
  requestTimeout,
  healthCheckErrorHandler,
  
  // Error classes
  AppError,
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  ConflictError,
  RateLimitError,
  ServiceUnavailableError,
  
  // Helper functions
  createError,
  logger
};