import { CONSTANTS } from './constants';

// Assessment validation
export const validateAssessment = (data) => {
  const errors = {};

  // Title validation
  if (!data.title || !data.title.trim()) {
    errors.title = 'Title is required';
  } else if (data.title.length < 3) {
    errors.title = 'Title must be at least 3 characters long';
  } else if (data.title.length > 200) {
    errors.title = 'Title must not exceed 200 characters';
  }

  // Type validation
  if (!data.type) {
    errors.type = 'Assessment type is required';
  } else if (!Object.values(CONSTANTS.ASSESSMENT_TYPES).includes(data.type)) {
    errors.type = 'Invalid assessment type';
  }

  // Department validation
  if (!data.department) {
    errors.department = 'Department is required';
  } else if (!CONSTANTS.DEPARTMENTS.includes(data.department)) {
    errors.department = 'Invalid department';
  }

  // Priority validation
  if (data.priority && !Object.values(CONSTANTS.PRIORITIES).includes(data.priority)) {
    errors.priority = 'Invalid priority level';
  }

  // Due date validation
  if (data.dueDate) {
    const dueDate = new Date(data.dueDate);
    const now = new Date();
    if (isNaN(dueDate.getTime())) {
      errors.dueDate = 'Invalid due date format';
    } else if (dueDate < now) {
      errors.dueDate = 'Due date cannot be in the past';
    }
  }

  // Description validation
  if (data.description && data.description.length > CONSTANTS.VALIDATION.DESCRIPTION_MAX_LENGTH) {
    errors.description = `Description must not exceed ${CONSTANTS.VALIDATION.DESCRIPTION_MAX_LENGTH} characters`;
  }

  // Criteria validation
  if (data.criteria && Array.isArray(data.criteria)) {
    if (data.criteria.length === 0) {
      errors.criteria = 'At least one criterion is required';
    } else {
      data.criteria.forEach((criterion, index) => {
        if (!criterion || !criterion.trim()) {
          errors[`criteria.${index}`] = 'Criterion cannot be empty';
        } else if (criterion.length > 200) {
          errors[`criteria.${index}`] = 'Criterion must not exceed 200 characters';
        }
      });
    }
  }

  // Metrics validation
  if (data.metrics) {
    Object.keys(data.metrics).forEach(metric => {
      const value = data.metrics[metric];
      if (value !== null && value !== undefined) {
        if (typeof value !== 'number') {
          errors[`metrics.${metric}`] = 'Metric value must be a number';
        } else if (value < 0 || value > 1) {
          errors[`metrics.${metric}`] = 'Metric value must be between 0 and 1';
        }
      }
    });
  }

  // Tags validation
  if (data.tags && Array.isArray(data.tags)) {
    data.tags.forEach((tag, index) => {
      if (!tag || !tag.trim()) {
        errors[`tags.${index}`] = 'Tag cannot be empty';
      } else if (tag.length > 50) {
        errors[`tags.${index}`] = 'Tag must not exceed 50 characters';
      }
    });
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};

// User validation
export const validateUser = (data, isRegistration = false) => {
  const errors = {};

  // Name validation
  if (!data.name || !data.name.trim()) {
    errors.name = 'Name is required';
  } else if (data.name.length < CONSTANTS.VALIDATION.NAME_MIN_LENGTH) {
    errors.name = `Name must be at least ${CONSTANTS.VALIDATION.NAME_MIN_LENGTH} characters long`;
  } else if (data.name.length > CONSTANTS.VALIDATION.NAME_MAX_LENGTH) {
    errors.name = `Name must not exceed ${CONSTANTS.VALIDATION.NAME_MAX_LENGTH} characters`;
  }

  // Email validation
  if (!data.email || !data.email.trim()) {
    errors.email = 'Email is required';
  } else if (!CONSTANTS.VALIDATION.EMAIL_REGEX.test(data.email)) {
    errors.email = 'Please enter a valid email address';
  }

  // Password validation (for registration or password change)
  if (isRegistration || data.password) {
    if (!data.password) {
      errors.password = 'Password is required';
    } else if (data.password.length < CONSTANTS.VALIDATION.PASSWORD_MIN_LENGTH) {
      errors.password = `Password must be at least ${CONSTANTS.VALIDATION.PASSWORD_MIN_LENGTH} characters long`;
    } else if (!/(?=.*[a-z])/.test(data.password)) {
      errors.password = 'Password must contain at least one lowercase letter';
    } else if (!/(?=.*[A-Z])/.test(data.password)) {
      errors.password = 'Password must contain at least one uppercase letter';
    } else if (!/(?=.*\d)/.test(data.password)) {
      errors.password = 'Password must contain at least one number';
    }

    // Confirm password validation
    if (data.confirmPassword !== undefined) {
      if (!data.confirmPassword) {
        errors.confirmPassword = 'Please confirm your password';
      } else if (data.password !== data.confirmPassword) {
        errors.confirmPassword = 'Passwords do not match';
      }
    }
  }

  // Role validation
  if (data.role && !Object.values(CONSTANTS.ROLES).includes(data.role)) {
    errors.role = 'Invalid user role';
  }

  // Department validation
  if (data.department && !CONSTANTS.DEPARTMENTS.includes(data.department)) {
    errors.department = 'Invalid department';
  }

  // Phone validation (optional)
  if (data.phone && data.phone.trim()) {
    if (!CONSTANTS.VALIDATION.PHONE_REGEX.test(data.phone.replace(/\s/g, ''))) {
      errors.phone = 'Please enter a valid phone number';
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};

// Login validation
export const validateLogin = (data) => {
  const errors = {};

  if (!data.email || !data.email.trim()) {
    errors.email = 'Email is required';
  } else if (!CONSTANTS.VALIDATION.EMAIL_REGEX.test(data.email)) {
    errors.email = 'Please enter a valid email address';
  }

  if (!data.password) {
    errors.password = 'Password is required';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};

// Comment validation
export const validateComment = (data) => {
  const errors = {};

  if (!data.text || !data.text.trim()) {
    errors.text = 'Comment text is required';
  } else if (data.text.length > CONSTANTS.VALIDATION.COMMENT_MAX_LENGTH) {
    errors.text = `Comment must not exceed ${CONSTANTS.VALIDATION.COMMENT_MAX_LENGTH} characters`;
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};

// File validation
export const validateFile = (file) => {
  const errors = {};

  if (!file) {
    errors.file = 'Please select a file';
    return { isValid: false, errors };
  }

  // Size validation
  if (file.size > CONSTANTS.FILE_UPLOAD.MAX_SIZE) {
    const maxSizeMB = CONSTANTS.FILE_UPLOAD.MAX_SIZE / (1024 * 1024);
    errors.file = `File size must not exceed ${maxSizeMB}MB`;
  }

  // Type validation
  const fileExtension = file.name.split('.').pop().toLowerCase();
  if (!CONSTANTS.FILE_UPLOAD.ALLOWED_TYPES.includes(fileExtension)) {
    errors.file = `File type not allowed. Allowed types: ${CONSTANTS.FILE_UPLOAD.ALLOWED_TYPES.join(', ')}`;
  }

  // MIME type validation
  if (!CONSTANTS.FILE_UPLOAD.ALLOWED_MIME_TYPES.includes(file.type)) {
    errors.file = 'Invalid file type';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};

// Password strength validation
export const validatePasswordStrength = (password) => {
  const criteria = {
    length: password.length >= CONSTANTS.VALIDATION.PASSWORD_MIN_LENGTH,
    lowercase: /[a-z]/.test(password),
    uppercase: /[A-Z]/.test(password),
    number: /\d/.test(password),
    special: /[!@#$%^&*(),.?":{}|<>]/.test(password)
  };

  const score = Object.values(criteria).filter(Boolean).length;
  let strength = 'Very Weak';
  let color = '#f44336';

  if (score === 5) {
    strength = 'Very Strong';
    color = '#4caf50';
  } else if (score === 4) {
    strength = 'Strong';
    color = '#8bc34a';
  } else if (score === 3) {
    strength = 'Medium';
    color = '#ff9800';
  } else if (score === 2) {
    strength = 'Weak';
    color = '#ff5722';
  }

  return {
    score,
    strength,
    color,
    criteria,
    isValid: score >= 3 // Require at least medium strength
  };
};

// Email validation with suggestions
export const validateEmailWithSuggestions = (email) => {
  const errors = {};
  const suggestions = [];

  if (!email || !email.trim()) {
    errors.email = 'Email is required';
    return { isValid: false, errors, suggestions };
  }

  const emailRegex = CONSTANTS.VALIDATION.EMAIL_REGEX;
  
  if (!emailRegex.test(email)) {
    errors.email = 'Please enter a valid email address';

    // Common domain suggestions
    const commonDomains = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com'];
    const emailParts = email.split('@');
    
    if (emailParts.length === 2) {
      const [username, domain] = emailParts;
      commonDomains.forEach(commonDomain => {
        if (domain && commonDomain.includes(domain.toLowerCase())) {
          suggestions.push(`${username}@${commonDomain}`);
        }
      });
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    suggestions: [...new Set(suggestions)] // Remove duplicates
  };
};

// Form validation helper
export const validateForm = (data, validationRules) => {
  const errors = {};

  Object.keys(validationRules).forEach(field => {
    const rules = validationRules[field];
    const value = data[field];

    rules.forEach(rule => {
      if (typeof rule === 'function') {
        const error = rule(value, data);
        if (error) {
          errors[field] = error;
        }
      } else if (typeof rule === 'object') {
        const { validator, message } = rule;
        if (!validator(value, data)) {
          errors[field] = message;
        }
      }
    });
  });

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};

// Common validation rules
export const validationRules = {
  required: (message = 'This field is required') => (value) => {
    if (value === null || value === undefined || value === '') {
      return message;
    }
    if (typeof value === 'string' && !value.trim()) {
      return message;
    }
    return null;
  },

  minLength: (min, message) => (value) => {
    if (value && value.length < min) {
      return message || `Must be at least ${min} characters long`;
    }
    return null;
  },

  maxLength: (max, message) => (value) => {
    if (value && value.length > max) {
      return message || `Must not exceed ${max} characters`;
    }
    return null;
  },

  email: (message = 'Please enter a valid email address') => (value) => {
    if (value && !CONSTANTS.VALIDATION.EMAIL_REGEX.test(value)) {
      return message;
    }
    return null;
  },

  phone: (message = 'Please enter a valid phone number') => (value) => {
    if (value && !CONSTANTS.VALIDATION.PHONE_REGEX.test(value.replace(/\s/g, ''))) {
      return message;
    }
    return null;
  },

  numeric: (message = 'Please enter a valid number') => (value) => {
    if (value && isNaN(Number(value))) {
      return message;
    }
    return null;
  },

  range: (min, max, message) => (value) => {
    const num = Number(value);
    if (value && (!isNaN(num) && (num < min || num > max))) {
      return message || `Value must be between ${min} and ${max}`;
    }
    return null;
  },

  oneOf: (options, message) => (value) => {
    if (value && !options.includes(value)) {
      return message || `Value must be one of: ${options.join(', ')}`;
    }
    return null;
  },

  custom: (validator, message) => (value, allData) => {
    if (!validator(value, allData)) {
      return message;
    }
    return null;
  }
};

// Real-time validation for forms
export const createValidator = (rules) => {
  return (data, field = null) => {
    if (field) {
      // Validate single field
      const fieldRules = rules[field];
      if (!fieldRules) return null;

      for (const rule of fieldRules) {
        const error = rule(data[field], data);
        if (error) return error;
      }
      return null;
    } else {
      // Validate all fields
      return validateForm(data, rules);
    }
  };
};

export default {
  validateAssessment,
  validateUser,
  validateLogin,
  validateComment,
  validateFile,
  validatePasswordStrength,
  validateEmailWithSuggestions,
  validateForm,
  validationRules,
  createValidator
};