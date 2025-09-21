from functools import wraps
from flask import request, jsonify, current_app, g
import jwt
import logging
from datetime import datetime, timedelta
import time

logger = logging.getLogger(__name__)

def require_auth(f):
    """Authentication middleware decorator"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        try:
            # Get token from header
            auth_header = request.headers.get('Authorization')
            
            if not auth_header:
                return jsonify({
                    'error': 'Authentication required',
                    'message': 'No authorization header provided'
                }), 401
            
            # Extract token from "Bearer TOKEN" format
            try:
                token = auth_header.split(' ')[1]
            except IndexError:
                return jsonify({
                    'error': 'Invalid token format',
                    'message': 'Authorization header must be "Bearer <token>"'
                }), 401
            
            # Verify token
            try:
                payload = jwt.decode(
                    token,
                    current_app.config.get('JWT_SECRET', 'secret'),
                    algorithms=['HS256']
                )
                
                # Add user info to request context
                g.user_id = payload.get('userId')
                g.user_email = payload.get('email')
                g.user_role = payload.get('role', 'user')
                
            except jwt.ExpiredSignatureError:
                return jsonify({
                    'error': 'Token expired',
                    'message': 'Please log in again'
                }), 401
            except jwt.InvalidTokenError:
                return jsonify({
                    'error': 'Invalid token',
                    'message': 'Token is malformed or invalid'
                }), 401
            
            return f(*args, **kwargs)
            
        except Exception as e:
            logger.error(f"Authentication middleware error: {str(e)}")
            return jsonify({
                'error': 'Authentication failed',
                'message': 'Internal authentication error'
            }), 500
    
    return decorated_function

def require_role(*roles):
    """Role-based authorization middleware"""
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            # Check if user is authenticated
            if not hasattr(g, 'user_role'):
                return jsonify({
                    'error': 'Authentication required',
                    'message': 'User must be authenticated'
                }), 401
            
            # Check user role
            if g.user_role not in roles:
                return jsonify({
                    'error': 'Insufficient permissions',
                    'message': f'Required roles: {", ".join(roles)}'
                }), 403
            
            return f(*args, **kwargs)
        
        return decorated_function
    return decorator

def admin_required(f):
    """Admin-only access middleware"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if not hasattr(g, 'user_role') or g.user_role != 'admin':
            return jsonify({
                'error': 'Admin access required',
                'message': 'This endpoint requires admin privileges'
            }), 403
        
        return f(*args, **kwargs)
    
    return decorated_function

class RateLimiter:
    """Rate limiting middleware"""
    
    def __init__(self):
        self.requests = {}
        self.blocked_ips = {}
    
    def __call__(self, requests_per_minute=60):
        def decorator(f):
            @wraps(f)
            def decorated_function(*args, **kwargs):
                # Get client IP
                client_ip = request.environ.get('HTTP_X_REAL_IP', request.remote_addr)
                
                # Check if IP is blocked
                if client_ip in self.blocked_ips:
                    if datetime.utcnow() < self.blocked_ips[client_ip]:
                        return jsonify({
                            'error': 'Rate limit exceeded',
                            'message': 'IP temporarily blocked due to excessive requests'
                        }), 429
                    else:
                        # Unblock IP
                        del self.blocked_ips[client_ip]
                
                # Initialize or get request history for IP
                current_time = datetime.utcnow()
                
                if client_ip not in self.requests:
                    self.requests[client_ip] = []
                
                # Clean old requests (older than 1 minute)
                self.requests[client_ip] = [
                    req_time for req_time in self.requests[client_ip]
                    if current_time - req_time < timedelta(minutes=1)
                ]
                
                # Check rate limit
                if len(self.requests[client_ip]) >= requests_per_minute:
                    # Block IP for 10 minutes
                    self.blocked_ips[client_ip] = current_time + timedelta(minutes=10)
                    
                    logger.warning(f"Rate limit exceeded for IP {client_ip}")
                    
                    return jsonify({
                        'error': 'Rate limit exceeded',
                        'message': f'Maximum {requests_per_minute} requests per minute allowed',
                        'retry_after': 600  # 10 minutes in seconds
                    }), 429
                
                # Add current request
                self.requests[client_ip].append(current_time)
                
                return f(*args, **kwargs)
            
            return decorated_function
        return decorator

# Global rate limiter instance
rate_limiter = RateLimiter()

def validate_content_type(required_type='application/json'):
    """Validate request content type"""
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            if request.method in ['POST', 'PUT', 'PATCH']:
                content_type = request.headers.get('Content-Type', '')
                
                if not content_type.startswith(required_type):
                    return jsonify({
                        'error': 'Invalid content type',
                        'message': f'Expected {required_type}'
                    }), 400
            
            return f(*args, **kwargs)
        
        return decorated_function
    return decorator

def log_request():
    """Log request middleware"""
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            start_time = time.time()
            
            # Log request
            logger.info(f"{request.method} {request.path} - {request.remote_addr}")
            
            # Execute request
            response = f(*args, **kwargs)
            
            # Log response
            end_time = time.time()
            duration = round((end_time - start_time) * 1000, 2)  # milliseconds
            
            status_code = response[1] if isinstance(response, tuple) else 200
            logger.info(f"{request.method} {request.path} - {status_code} - {duration}ms")
            
            return response
        
        return decorated_function
    return decorator

def cors_headers():
    """Add CORS headers middleware"""
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            response = f(*args, **kwargs)
            
            # Handle tuple responses (data, status_code)
            if isinstance(response, tuple):
                data, status_code = response
                headers = {
                    'Access-Control-Allow-Origin': '*',
                    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
                    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
                    'Access-Control-Max-Age': '3600'
                }
                return data, status_code, headers
            else:
                # For direct responses
                return response
        
        return decorated_function
    return decorator

def validate_request_size(max_size_mb=16):
    """Validate request size middleware"""
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            content_length = request.content_length
            
            if content_length is not None:
                max_size_bytes = max_size_mb * 1024 * 1024
                
                if content_length > max_size_bytes:
                    return jsonify({
                        'error': 'Request too large',
                        'message': f'Maximum request size is {max_size_mb}MB'
                    }), 413
            
            return f(*args, **kwargs)
        
        return decorated_function
    return decorator

def sanitize_request_data():
    """Sanitize request data middleware"""
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            if request.is_json and request.json:
                # Import here to avoid circular imports
                from api.schemas import sanitize_input
                
                # Sanitize request data
                sanitized_data = sanitize_input(request.json)
                
                # Replace original request data
                request._cached_json = sanitized_data
            
            return f(*args, **kwargs)
        
        return decorated_function
    return decorator

def handle_options():
    """Handle OPTIONS requests for CORS"""
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            if request.method == 'OPTIONS':
                return jsonify({'status': 'OK'}), 200, {
                    'Access-Control-Allow-Origin': '*',
                    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
                    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
                    'Access-Control-Max-Age': '3600'
                }
            
            return f(*args, **kwargs)
        
        return decorated_function
    return decorator

def require_https():
    """Require HTTPS in production"""
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            if current_app.config.get('ENV') == 'production':
                if not request.is_secure:
                    return jsonify({
                        'error': 'HTTPS required',
                        'message': 'This endpoint requires a secure connection'
                    }), 400
            
            return f(*args, **kwargs)
        
        return decorated_function
    return decorator

def cache_response(cache_time=300):
    """Cache response middleware"""
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            response = f(*args, **kwargs)
            
            # Add cache headers
            if isinstance(response, tuple):
                data, status_code = response[:2]
                headers = response[2] if len(response) > 2 else {}
                
                headers.update({
                    'Cache-Control': f'public, max-age={cache_time}',
                    'Expires': (datetime.utcnow() + timedelta(seconds=cache_time)).strftime('%a, %d %b %Y %H:%M:%S GMT')
                })
                
                return data, status_code, headers
            
            return response
        
        return decorated_function
    return decorator

def monitor_performance():
    """Performance monitoring middleware"""
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            start_time = time.time()
            start_memory = None
            
            # Try to get memory usage (if psutil is available)
            try:
                import psutil
                import os
                process = psutil.Process(os.getpid())
                start_memory = process.memory_info().rss
            except ImportError:
                pass
            
            # Execute request
            response = f(*args, **kwargs)
            
            # Calculate metrics
            end_time = time.time()
            duration = round((end_time - start_time) * 1000, 2)
            
            # Log performance metrics
            if start_memory:
                try:
                    end_memory = process.memory_info().rss
                    memory_diff = end_memory - start_memory
                    logger.info(f"Performance: {request.path} - {duration}ms, Memory: {memory_diff/1024/1024:.2f}MB")
                except:
                    logger.info(f"Performance: {request.path} - {duration}ms")
            else:
                logger.info(f"Performance: {request.path} - {duration}ms")
            
            # Add performance headers
            if isinstance(response, tuple):
                data, status_code = response[:2]
                headers = response[2] if len(response) > 2 else {}
                
                headers['X-Response-Time'] = f"{duration}ms"
                
                return data, status_code, headers
            
            return response
        
        return decorated_function
    return decorator

# Composite middleware for common combinations
def standard_middleware(f):
    """Apply standard middleware stack"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        return f(*args, **kwargs)
    
    # Apply middleware in reverse order (bottom to top)
    decorated_function = log_request()(decorated_function)
    decorated_function = monitor_performance()(decorated_function)
    decorated_function = sanitize_request_data()(decorated_function)
    decorated_function = validate_request_size()(decorated_function)
    decorated_function = validate_content_type()(decorated_function)
    decorated_function = cors_headers()(decorated_function)
    decorated_function = handle_options()(decorated_function)
    
    return decorated_function

def ml_endpoint_middleware(f):
    """Apply middleware specific to ML endpoints"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        return f(*args, **kwargs)
    
    # Apply ML-specific middleware
    decorated_function = standard_middleware(decorated_function)
    decorated_function = rate_limiter(requests_per_minute=30)(decorated_function)  # Lower rate limit for ML endpoints
    
    return decorated_function