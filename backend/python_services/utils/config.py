import os
from dotenv import load_dotenv
from datetime import timedelta
import logging

load_dotenv()

class Config:
    """Base configuration class"""
    
    # Flask Configuration
    SECRET_KEY = os.environ.get('SECRET_KEY') or 'dev-secret-key-change-in-production'
    
    # JWT Configuration
    JWT_SECRET = os.environ.get('JWT_SECRET') or 'jwt-secret-key-change-in-production'
    JWT_ALGORITHM = 'HS256'
    JWT_EXPIRATION_DELTA = timedelta(hours=24)
    
    # Database Configuration - FIXED: Corrected the critical bug
    MONGODB_URI = os.getenv('MONGODB_URI') or 'mongodb://localhost:27017/quality_assessment'
    
    # Flask-PyMongo Configuration
    MONGO_URI = MONGODB_URI
    
    # CORS Configuration
    CORS_ORIGINS = [
        'http://localhost:3000',
        'http://localhost:80',
        'http://127.0.0.1:3000',
        os.getenv('FRONTEND_URL', 'http://localhost:3000')
    ]
    
    # File Upload Configuration
    MAX_CONTENT_LENGTH = 16 * 1024 * 1024  # 16 MB
    UPLOAD_FOLDER = os.environ.get('UPLOAD_FOLDER') or 'uploads'
    
    # Logging Configuration
    LOG_LEVEL = getattr(logging, os.environ.get('LOG_LEVEL', 'INFO').upper(), logging.INFO)
    LOG_FILE = os.environ.get('LOG_FILE') or 'logs/app.log'
    LOG_FORMAT = '%(asctime)s - %(name)s - %(levelname)s - %(message)s'
    
    # API Configuration
    API_RATE_LIMIT = int(os.environ.get('API_RATE_LIMIT', '100'))  # requests per minute
    API_TIMEOUT = int(os.environ.get('API_TIMEOUT', '30'))  # seconds
    
    # ML Model Configuration
    MODEL_PATH = os.environ.get('MODEL_PATH') or 'models'
    MODEL_RETRAIN_INTERVAL = int(os.environ.get('MODEL_RETRAIN_INTERVAL', '86400'))  # seconds (24 hours)
    
    # Cache Configuration
    CACHE_TYPE = os.environ.get('CACHE_TYPE', 'simple')  # simple, redis, memcached
    CACHE_DEFAULT_TIMEOUT = int(os.environ.get('CACHE_TTL', '300'))  # seconds
    
    # Redis Configuration (if using Redis)
    REDIS_URL = os.environ.get('REDIS_URL') or 'redis://localhost:6379/0'
    
    # Email Configuration (optional)
    MAIL_SERVER = os.environ.get('MAIL_SERVER')
    MAIL_PORT = int(os.environ.get('MAIL_PORT', '587'))
    MAIL_USE_TLS = os.environ.get('MAIL_USE_TLS', 'true').lower() in ['true', 'on', '1']
    MAIL_USERNAME = os.environ.get('MAIL_USERNAME')
    MAIL_PASSWORD = os.environ.get('MAIL_PASSWORD')
    MAIL_DEFAULT_SENDER = os.environ.get('MAIL_DEFAULT_SENDER')
    
    # External Services
    NODEJS_API_URL = os.environ.get('NODEJS_API_URL') or 'http://localhost:3001'
    WEBHOOK_SECRET = os.environ.get('WEBHOOK_SECRET')
    
    # Security Configuration
    WTF_CSRF_ENABLED = False  # Disabled for API
    SESSION_PROTECTION = 'strong'
    PERMANENT_SESSION_LIFETIME = timedelta(hours=1)
    
    # Application Settings
    ASSESSMENT_RETENTION_DAYS = int(os.environ.get('ASSESSMENT_RETENTION_DAYS', '365'))
    MAX_ASSESSMENTS_PER_USER = int(os.environ.get('MAX_ASSESSMENTS_PER_USER', '100'))
    
    # ML/AI Settings
    ANOMALY_THRESHOLD = float(os.environ.get('ANOMALY_THRESHOLD', '2.0'))
    FORECAST_MAX_PERIODS = int(os.environ.get('FORECAST_MAX_PERIODS', '90'))
    MIN_DATA_POINTS_FORECAST = int(os.environ.get('MIN_DATA_POINTS_FORECAST', '10'))
    
    # Quality Score Thresholds
    QUALITY_EXCELLENT_THRESHOLD = float(os.environ.get('QUALITY_EXCELLENT_THRESHOLD', '90.0'))
    QUALITY_GOOD_THRESHOLD = float(os.environ.get('QUALITY_GOOD_THRESHOLD', '80.0'))
    QUALITY_FAIR_THRESHOLD = float(os.environ.get('QUALITY_FAIR_THRESHOLD', '70.0'))
    
    @staticmethod
    def init_app(app):
        """Initialize app with configuration"""
        # Ensure upload folder exists
        os.makedirs(Config.UPLOAD_FOLDER, exist_ok=True)
        
        # Ensure logs folder exists
        log_dir = os.path.dirname(Config.LOG_FILE)
        if log_dir:
            os.makedirs(log_dir, exist_ok=True)
        
        # Setup logging
        logging.basicConfig(
            level=Config.LOG_LEVEL,
            format=Config.LOG_FORMAT,
            handlers=[
                logging.FileHandler(Config.LOG_FILE),
                logging.StreamHandler()
            ]
        )


class DevelopmentConfig(Config):
    """Development configuration"""
    DEBUG = True
    TESTING = False
    
    # More verbose logging in development
    LOG_LEVEL = logging.DEBUG
    
    # Relaxed rate limiting for development
    API_RATE_LIMIT = 1000
    
    # Enable development features
    ENABLE_DEBUG_TOOLBAR = True
    ENABLE_PROFILER = True


class ProductionConfig(Config):
    """Production configuration"""
    DEBUG = False
    TESTING = False
    
    # Strict security settings
    SESSION_COOKIE_SECURE = True
    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = 'Lax'
    
    # Production logging
    LOG_LEVEL = logging.WARNING
    
    # Stricter rate limiting
    API_RATE_LIMIT = 60
    
    @staticmethod
    def init_app(app):
        Config.init_app(app)
        
        # Production-specific initialization
        try:
            from logging.handlers import RotatingFileHandler, SMTPHandler
            
            # File logging with rotation
            if not os.path.exists('logs'):
                os.makedirs('logs')
                
            file_handler = RotatingFileHandler(
                Config.LOG_FILE,
                maxBytes=10 * 1024 * 1024,  # 10MB
                backupCount=10
            )
            file_handler.setFormatter(logging.Formatter(Config.LOG_FORMAT))
            file_handler.setLevel(logging.WARNING)
            app.logger.addHandler(file_handler)
            
            # Email error notifications (if configured)
            if Config.MAIL_SERVER and Config.MAIL_DEFAULT_SENDER:
                mail_handler = SMTPHandler(
                    mailhost=(Config.MAIL_SERVER, Config.MAIL_PORT),
                    fromaddr=Config.MAIL_DEFAULT_SENDER,
                    toaddrs=[Config.MAIL_DEFAULT_SENDER],  # Send to self by default
                    subject='Quality Assessment Platform Error',
                    credentials=(Config.MAIL_USERNAME, Config.MAIL_PASSWORD) if Config.MAIL_USERNAME else None,
                    secure=() if Config.MAIL_USE_TLS else None
                )
                mail_handler.setLevel(logging.ERROR)
                mail_handler.setFormatter(logging.Formatter('''
Message type:       %(levelname)s
Location:           %(pathname)s:%(lineno)d
Module:             %(module)s
Function:           %(funcName)s
Time:               %(asctime)s

Message:

%(message)s
                '''))
                app.logger.addHandler(mail_handler)
        except Exception as e:
            app.logger.warning(f"Could not setup production logging: {e}")


class TestingConfig(Config):
    """Testing configuration"""
    TESTING = True
    DEBUG = True
    
    # Use separate test database
    MONGODB_URI = os.getenv('MONGODB_TEST_URI') or 'mongodb://localhost:27017/quality_assessment_test'
    MONGO_URI = MONGODB_URI
    
    # Disable rate limiting in tests
    API_RATE_LIMIT = 10000
    
    # Faster JWT expiration for testing
    JWT_EXPIRATION_DELTA = timedelta(minutes=5)
    
    # Disable external services in tests
    MAIL_SERVER = None
    WEBHOOK_SECRET = None
    
    @staticmethod
    def init_app(app):
        Config.init_app(app)
        
        # Setup test-specific logging (less verbose)
        import logging
        logging.getLogger().setLevel(logging.CRITICAL)


# Configuration mapping
config = {
    'development': DevelopmentConfig,
    'production': ProductionConfig,
    'testing': TestingConfig,
    'default': DevelopmentConfig
}


def get_config(config_name=None):
    """Get configuration class"""
    if config_name is None:
        config_name = os.environ.get('FLASK_ENV', 'default')
    
    return config.get(config_name, DevelopmentConfig)


# Database configuration helpers
class DatabaseConfig:
    """Database-specific configuration helpers"""
    
    @staticmethod
    def get_mongodb_settings():
        """Get MongoDB connection settings"""
        return {
            'host': Config.MONGODB_URI,
            'connect': False,  # Don't connect on import
            'serverSelectionTimeoutMS': 5000,
            'connectTimeoutMS': 10000,
            'socketTimeoutMS': 20000,
            'maxPoolSize': 50,
            'minPoolSize': 5,
            'retryWrites': True,
            'w': 'majority'
        }
    
    @staticmethod
    def get_redis_settings():
        """Get Redis connection settings"""
        return {
            'url': Config.REDIS_URL,
            'decode_responses': True,
            'socket_timeout': 5,
            'socket_connect_timeout': 5,
            'health_check_interval': 30,
            'retry_on_timeout': True
        }


# ML/AI Configuration
class MLConfig:
    """Machine Learning configuration"""
    
    # Model paths
    QUALITY_ANALYZER_MODEL_PATH = os.path.join(Config.MODEL_PATH, 'quality_analyzer.pkl')
    ANOMALY_DETECTOR_MODEL_PATH = os.path.join(Config.MODEL_PATH, 'anomaly_detector.pkl')
    PREDICTIVE_MODEL_PATH = os.path.join(Config.MODEL_PATH, 'predictive_model.pkl')
    
    # Model parameters
    QUALITY_MODEL_PARAMS = {
        'n_estimators': 100,
        'max_depth': 10,
        'min_samples_split': 5,
        'min_samples_leaf': 2,
        'random_state': 42
    }
    
    ANOMALY_MODEL_PARAMS = {
        'contamination': 0.1,
        'n_estimators': 100,
        'max_samples': 'auto',
        'random_state': 42
    }
    
    PREDICTIVE_MODEL_PARAMS = {
        'n_estimators': 100,
        'max_depth': 15,
        'min_samples_split': 5,
        'random_state': 42
    }
    
    # Feature weights for quality calculation
    QUALITY_FEATURE_WEIGHTS = {
        'efficiency': 0.25,
        'reliability': 0.25,
        'performance': 0.20,
        'safety': 0.20,
        'usability': 0.10
    }
    
    # Anomaly detection settings
    ANOMALY_Z_SCORE_THRESHOLD = 3.0
    ANOMALY_ISOLATION_THRESHOLD = -0.5
    
    # Forecasting settings
    DEFAULT_FORECAST_PERIODS = 30
    MAX_FORECAST_PERIODS = 90
    MIN_HISTORICAL_DATA_POINTS = 10


# API Configuration
class APIConfig:
    """API-specific configuration"""
    
    # Pagination defaults
    DEFAULT_PAGE_SIZE = 20
    MAX_PAGE_SIZE = 100
    
    # Response formatting
    DATETIME_FORMAT = '%Y-%m-%dT%H:%M:%S.%fZ'
    DATE_FORMAT = '%Y-%m-%d'
    
    # Validation rules
    MAX_TITLE_LENGTH = 200
    MAX_DESCRIPTION_LENGTH = 1000
    MAX_CRITERIA_ITEMS = 50
    
    # File upload restrictions
    ALLOWED_FILE_EXTENSIONS = {'txt', 'pdf', 'doc', 'docx', 'csv', 'xlsx', 'png', 'jpg', 'jpeg'}
    MAX_FILE_SIZE = 16 * 1024 * 1024  # 16MB
    
    # Rate limiting
    RATE_LIMIT_STORAGE_URL = Config.REDIS_URL
    RATE_LIMIT_HEADERS_ENABLED = True


# Security Configuration
class SecurityConfig:
    """Security-specific configuration"""
    
    # Password requirements
    MIN_PASSWORD_LENGTH = 8
    REQUIRE_PASSWORD_UPPERCASE = True
    REQUIRE_PASSWORD_LOWERCASE = True
    REQUIRE_PASSWORD_DIGITS = True
    REQUIRE_PASSWORD_SPECIAL = False
    
    # Session security
    SESSION_TIMEOUT_MINUTES = 60
    MAX_LOGIN_ATTEMPTS = 5
    LOCKOUT_DURATION_MINUTES = 15
    
    # CORS settings
    CORS_SUPPORTS_CREDENTIALS = True
    CORS_MAX_AGE = 86400  # 24 hours
    
    # Content Security Policy
    CSP_DIRECTIVES = {
        'default-src': "'self'",
        'script-src': "'self' 'unsafe-inline'",
        'style-src': "'self' 'unsafe-inline'",
        'img-src': "'self' data: https:",
        'connect-src': "'self'"
    }


# Monitoring Configuration
class MonitoringConfig:
    """Monitoring and metrics configuration"""
    
    # Metrics collection
    ENABLE_METRICS = os.environ.get('ENABLE_METRICS', 'true').lower() == 'true'
    METRICS_PORT = int(os.environ.get('METRICS_PORT', '8080'))
    
    # Health check settings
    HEALTH_CHECK_TIMEOUT = 10  # seconds
    HEALTH_CHECK_INTERVAL = 30  # seconds
    
    # Performance monitoring
    SLOW_QUERY_THRESHOLD = 1.0  # seconds
    ENABLE_PROFILING = os.environ.get('ENABLE_PROFILING', 'false').lower() == 'true'
    
    # Error tracking
    SENTRY_DSN = os.environ.get('SENTRY_DSN')
    
    # Log aggregation
    LOGSTASH_HOST = os.environ.get('LOGSTASH_HOST')
    LOGSTASH_PORT = int(os.environ.get('LOGSTASH_PORT', '5000')) if os.environ.get('LOGSTASH_PORT') else None


# Configuration validation
def validate_config():
    """Validate configuration settings"""
    errors = []
    
    if not Config.SECRET_KEY or Config.SECRET_KEY == 'dev-secret-key-change-in-production':
        if os.environ.get('FLASK_ENV') == 'production':
            errors.append("SECRET_KEY must be set in production")
    
    if not Config.MONGODB_URI:
        errors.append("MONGODB_URI must be configured")
    
    if Config.MAIL_SERVER and not Config.MAIL_DEFAULT_SENDER:
        errors.append("MAIL_DEFAULT_SENDER required when MAIL_SERVER is configured")
    
    return errors


# Utility function to get environment-specific config
def load_config():
    """Load configuration based on environment"""
    env = os.environ.get('FLASK_ENV', 'development')
    config_class = get_config(env)
    
    # Validate configuration
    validation_errors = validate_config()
    if validation_errors:
        print("Configuration validation errors:")
        for error in validation_errors:
            print(f"  - {error}")
    
    return config_class
