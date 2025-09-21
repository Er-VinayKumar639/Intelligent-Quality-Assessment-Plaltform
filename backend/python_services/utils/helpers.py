import hashlib
import secrets
import string
from datetime import datetime, timedelta
import json
import re
import logging
from typing import Dict, List, Any, Optional, Union

logger = logging.getLogger(__name__)

def generate_secure_token(length=32):
    """Generate a secure random token"""
    alphabet = string.ascii_letters + string.digits
    return ''.join(secrets.choice(alphabet) for i in range(length))

def generate_assessment_id():
    """Generate unique assessment ID"""
    timestamp = datetime.utcnow().strftime('%Y%m%d%H%M%S')
    random_part = generate_secure_token(8)
    return f"QA{timestamp}{random_part}"

def hash_password(password):
    """Hash password using SHA256"""
    return hashlib.sha256(password.encode()).hexdigest()

def verify_password(password, hashed):
    """Verify password against hash"""
    return hash_password(password) == hashed

def clean_string(text, max_length=None):
    """Clean and sanitize string input"""
    if not isinstance(text, str):
        return str(text) if text is not None else ""
    
    # Remove extra whitespace
    text = ' '.join(text.split())
    
    # Remove potentially dangerous characters
    text = re.sub(r'[<>"\']', '', text)
    
    # Truncate if needed
    if max_length and len(text) > max_length:
        text = text[:max_length]
    
    return text.strip()

def validate_email(email):
    """Validate email format"""
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return bool(re.match(pattern, email))

def format_datetime(dt, format_str='%Y-%m-%d %H:%M:%S'):
    """Format datetime object to string"""
    if isinstance(dt, datetime):
        return dt.strftime(format_str)
    elif isinstance(dt, str):
        return dt
    else:
        return str(dt)

def parse_datetime(dt_str, format_str='%Y-%m-%d %H:%M:%S'):
    """Parse datetime string to datetime object"""
    try:
        if isinstance(dt_str, datetime):
            return dt_str
        return datetime.strptime(dt_str, format_str)
    except (ValueError, TypeError):
        return None

def calculate_percentage(numerator, denominator):
    """Calculate percentage safely"""
    try:
        if denominator == 0:
            return 0
        return round((numerator / denominator) * 100, 2)
    except (TypeError, ZeroDivisionError):
        return 0

def safe_divide(numerator, denominator, default=0):
    """Safely divide two numbers"""
    try:
        if denominator == 0:
            return default
        return numerator / denominator
    except (TypeError, ZeroDivisionError):
        return default

def round_to_decimal_places(value, places=2):
    """Round value to specified decimal places"""
    try:
        return round(float(value), places)
    except (TypeError, ValueError):
        return 0.0

def convert_to_number(value, default=0):
    """Convert value to number safely"""
    try:
        if isinstance(value, (int, float)):
            return value
        return float(value)
    except (TypeError, ValueError):
        return default

def is_valid_score(score):
    """Check if score is valid (0-100)"""
    try:
        score = float(score)
        return 0 <= score <= 100
    except (TypeError, ValueError):
        return False

def normalize_score(score, min_val=0, max_val=100):
    """Normalize score to 0-1 range"""
    try:
        score = float(score)
        if max_val == min_val:
            return 0
        return (score - min_val) / (max_val - min_val)
    except (TypeError, ValueError):
        return 0

def denormalize_score(normalized_score, min_val=0, max_val=100):
    """Denormalize score from 0-1 range"""
    try:
        normalized_score = float(normalized_score)
        return min_val + (normalized_score * (max_val - min_val))
    except (TypeError, ValueError):
        return min_val

def get_quality_category(score):
    """Get quality category based on score"""
    try:
        score = float(score)
        if score >= 90:
            return 'excellent'
        elif score >= 80:
            return 'good'
        elif score >= 70:
            return 'fair'
        else:
            return 'poor'
    except (TypeError, ValueError):
        return 'unknown'

def get_priority_weight(priority):
    """Get numerical weight for priority"""
    weights = {
        'low': 1,
        'medium': 2,
        'high': 3,
        'critical': 4
    }
    return weights.get(priority.lower(), 2)

def format_file_size(size_bytes):
    """Format file size in human readable format"""
    if size_bytes == 0:
        return "0B"
    
    size_names = ["B", "KB", "MB", "GB", "TB"]
    import math
    i = int(math.floor(math.log(size_bytes, 1024)))
    p = math.pow(1024, i)
    s = round(size_bytes / p, 2)
    return f"{s} {size_names[i]}"

def truncate_text(text, length=100, suffix='...'):
    """Truncate text to specified length"""
    if not isinstance(text, str):
        text = str(text)
    
    if len(text) <= length:
        return text
    
    return text[:length - len(suffix)] + suffix

def extract_keywords(text, max_keywords=10):
    """Extract keywords from text"""
    if not isinstance(text, str):
        return []
    
    # Simple keyword extraction
    words = re.findall(r'\b[a-zA-Z]{3,}\b', text.lower())
    
    # Remove common stop words
    stop_words = {'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'this', 'that', 'is', 'are', 'was', 'were', 'be', 'been', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might', 'can'}
    
    keywords = [word for word in words if word not in stop_words]
    
    # Count frequency and return top keywords
    from collections import Counter
    word_counts = Counter(keywords)
    
    return [word for word, count in word_counts.most_common(max_keywords)]

def merge_dictionaries(*dicts):
    """Merge multiple dictionaries"""
    result = {}
    for d in dicts:
        if isinstance(d, dict):
            result.update(d)
    return result

def deep_merge_dictionaries(dict1, dict2):
    """Deep merge two dictionaries"""
    result = dict1.copy()
    
    for key, value in dict2.items():
        if key in result and isinstance(result[key], dict) and isinstance(value, dict):
            result[key] = deep_merge_dictionaries(result[key], value)
        else:
            result[key] = value
    
    return result

def flatten_dictionary(d, parent_key='', sep='_'):
    """Flatten nested dictionary"""
    items = []
    for k, v in d.items():
        new_key = f"{parent_key}{sep}{k}" if parent_key else k
        
        if isinstance(v, dict):
            items.extend(flatten_dictionary(v, new_key, sep=sep).items())
        else:
            items.append((new_key, v))
    
    return dict(items)

def filter_none_values(data):
    """Remove None values from dictionary"""
    if isinstance(data, dict):
        return {k: filter_none_values(v) for k, v in data.items() if v is not None}
    elif isinstance(data, list):
        return [filter_none_values(item) for item in data if item is not None]
    else:
        return data

def convert_to_serializable(obj):
    """Convert object to JSON serializable format"""
    if isinstance(obj, datetime):
        return obj.isoformat()
    elif isinstance(obj, set):
        return list(obj)
    elif hasattr(obj, '__dict__'):
        return obj.__dict__
    else:
        return str(obj)

def safe_json_dumps(data, indent=None):
    """Safely serialize data to JSON"""
    try:
        return json.dumps(data, default=convert_to_serializable, indent=indent)
    except Exception as e:
        logger.error(f"JSON serialization failed: {str(e)}")
        return "{}"

def safe_json_loads(json_str, default=None):
    """Safely deserialize JSON string"""
    try:
        return json.loads(json_str)
    except (json.JSONDecodeError, TypeError) as e:
        logger.error(f"JSON deserialization failed: {str(e)}")
        return default or {}

def calculate_trend(values):
    """Calculate trend direction from list of values"""
    if len(values) < 2:
        return 'unknown'
    
    try:
        # Simple linear trend
        n = len(values)
        x_mean = (n - 1) / 2
        y_mean = sum(values) / n
        
        numerator = sum((i - x_mean) * (values[i] - y_mean) for i in range(n))
        denominator = sum((i - x_mean) ** 2 for i in range(n))
        
        if denominator == 0:
            return 'stable'
        
        slope = numerator / denominator
        
        if slope > 0.1:
            return 'increasing'
        elif slope < -0.1:
            return 'decreasing'
        else:
            return 'stable'
            
    except Exception as e:
        logger.error(f"Trend calculation failed: {str(e)}")
        return 'unknown'

def calculate_moving_average(values, window=7):
    """Calculate moving average"""
    if len(values) < window:
        return values
    
    averages = []
    for i in range(len(values) - window + 1):
        window_values = values[i:i + window]
        avg = sum(window_values) / len(window_values)
        averages.append(round(avg, 2))
    
    return averages

def detect_outliers(values, threshold=2):
    """Detect outliers using standard deviation method"""
    try:
        import numpy as np
        
        values_array = np.array(values)
        mean = np.mean(values_array)
        std = np.std(values_array)
        
        outliers = []
        for i, value in enumerate(values):
            z_score = abs((value - mean) / std) if std > 0 else 0
            if z_score > threshold:
                outliers.append({'index': i, 'value': value, 'z_score': z_score})
        
        return outliers
        
    except Exception as e:
        logger.error(f"Outlier detection failed: {str(e)}")
        return []

def interpolate_missing_values(values):
    """Interpolate missing values in list"""
    result = values.copy()
    
    for i, value in enumerate(result):
        if value is None:
            # Find nearest non-None values
            prev_val = None
            next_val = None
            
            # Look backward
            for j in range(i - 1, -1, -1):
                if result[j] is not None:
                    prev_val = result[j]
                    break
            
            # Look forward
            for j in range(i + 1, len(result)):
                if result[j] is not None:
                    next_val = result[j]
                    break
            
            # Interpolate
            if prev_val is not None and next_val is not None:
                result[i] = (prev_val + next_val) / 2
            elif prev_val is not None:
                result[i] = prev_val
            elif next_val is not None:
                result[i] = next_val
            else:
                result[i] = 0  # Default value
    
    return result

def generate_date_range(start_date, end_date, freq='days'):
    """Generate date range"""
    dates = []
    current_date = start_date
    
    if freq == 'days':
        delta = timedelta(days=1)
    elif freq == 'weeks':
        delta = timedelta(weeks=1)
    elif freq == 'months':
        delta = timedelta(days=30)  # Approximate
    else:
        delta = timedelta(days=1)
    
    while current_date <= end_date:
        dates.append(current_date)
        current_date += delta
    
    return dates

def batch_process(items, batch_size=100):
    """Process items in batches"""
    for i in range(0, len(items), batch_size):
        yield items[i:i + batch_size]

def retry_operation(func, max_retries=3, delay=1):
    """Retry operation with exponential backoff"""
    import time
    
    for attempt in range(max_retries):
        try:
            return func()
        except Exception as e:
            if attempt == max_retries - 1:
                raise e
            
            wait_time = delay * (2 ** attempt)
            logger.warning(f"Operation failed (attempt {attempt + 1}), retrying in {wait_time}s: {str(e)}")
            time.sleep(wait_time)

def measure_execution_time(func):
    """Decorator to measure function execution time"""
    from functools import wraps
    import time
    
    @wraps(func)
    def wrapper(*args, **kwargs):
        start_time = time.time()
        result = func(*args, **kwargs)
        end_time = time.time()
        
        execution_time = end_time - start_time
        logger.info(f"{func.__name__} executed in {execution_time:.3f} seconds")
        
        return result
    
    return wrapper

def cache_result(ttl_seconds=300):
    """Simple cache decorator"""
    from functools import wraps
    import time
    
    cache = {}
    
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            # Create cache key
            key = f"{func.__name__}_{hash(str(args) + str(kwargs))}"
            
            # Check cache
            if key in cache:
                result, timestamp = cache[key]
                if time.time() - timestamp < ttl_seconds:
                    return result
            
            # Execute function and cache result
            result = func(*args, **kwargs)
            cache[key] = (result, time.time())
            
            return result
        
        return wrapper
    
    return decorator

def get_system_info():
    """Get basic system information"""
    import platform
    import psutil
    import os
    
    try:
        return {
            'platform': platform.platform(),
            'python_version': platform.python_version(),
            'cpu_count': psutil.cpu_count(),
            'memory_total': psutil.virtual_memory().total,
            'memory_available': psutil.virtual_memory().available,
            'disk_usage': psutil.disk_usage('/').percent,
            'process_id': os.getpid()
        }
    except Exception as e:
        logger.error(f"Failed to get system info: {str(e)}")
        return {}

def create_error_response(message, code=None, details=None):
    """Create standardized error response"""
    response = {
        'success': False,
        'error': message,
        'timestamp': datetime.utcnow().isoformat()
    }
    
    if code:
        response['error_code'] = code
    
    if details:
        response['details'] = details
    
    return response

def create_success_response(data=None, message=None):
    """Create standardized success response"""
    response = {
        'success': True,
        'timestamp': datetime.utcnow().isoformat()
    }
    
    if data is not None:
        response['data'] = data
    
    if message:
        response['message'] = message
    
    return response