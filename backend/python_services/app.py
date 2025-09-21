"""
Flask Application - Quality Assessment ML Service
"""
from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_pymongo import PyMongo
import os
import logging
from dotenv import load_dotenv

# Load environment variables FIRST - before any other imports
load_dotenv()

# Import after loading environment variables
from api.routes import register_routes
from utils.config import Config
from utils.database import init_db

# Import ML models with error handling (these might not exist yet)
try:
    from models.quality_analyzer import QualityAnalyzer
    QUALITY_ANALYZER_AVAILABLE = True
except ImportError as e:
    logging.warning(f"QualityAnalyzer not available: {e}")
    QualityAnalyzer = None
    QUALITY_ANALYZER_AVAILABLE = False

try:
    from models.anomaly_detector import AnomalyDetector
    ANOMALY_DETECTOR_AVAILABLE = True
except ImportError as e:
    logging.warning(f"AnomalyDetector not available: {e}")
    AnomalyDetector = None
    ANOMALY_DETECTOR_AVAILABLE = False

try:
    from models.predictive_model import PredictiveModel
    PREDICTIVE_MODEL_AVAILABLE = True
except ImportError as e:
    logging.warning(f"PredictiveModel not available: {e}")
    PredictiveModel = None
    PREDICTIVE_MODEL_AVAILABLE = False


def create_app():
    """Create and configure Flask application"""
    app = Flask(__name__)
    
    # Load configuration
    try:
        app.config.from_object(Config)
        logging.info("✅ Configuration loaded successfully")
    except Exception as e:
        logging.error(f"❌ Failed to load configuration: {e}")
        # Use basic configuration as fallback
        app.config['DEBUG'] = True
        app.config['MONGODB_URI'] = os.getenv('MONGODB_URI', 'mongodb://localhost:27017/quality_assessment')
    
    # Initialize logging with proper error handling
    try:
        log_level = app.config.get('LOG_LEVEL', logging.INFO)
        if isinstance(log_level, str):
            log_level = getattr(logging, log_level.upper(), logging.INFO)
        
        logging.basicConfig(
            level=log_level,
            format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
            handlers=[
                logging.StreamHandler(),
                # Add file handler if log directory exists
                logging.FileHandler('logs/app.log') if os.path.exists('logs') else logging.NullHandler()
            ]
        )
        logging.info("✅ Logging initialized successfully")
    except Exception as e:
        # Fallback to basic logging
        logging.basicConfig(level=logging.INFO)
        logging.warning(f"⚠️ Using basic logging due to error: {e}")
    
    # Enable CORS with comprehensive configuration
    try:
        cors_origins = app.config.get('CORS_ORIGINS', [
            'http://localhost:3000',
            'http://localhost:80',
            'http://127.0.0.1:3000'
        ])
        
        CORS(app, 
             origins=cors_origins,
             supports_credentials=True,
             methods=['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
             allow_headers=['Content-Type', 'Authorization', 'X-Requested-With']
        )
        logging.info("✅ CORS initialized successfully")
    except Exception as e:
        logging.error(f"❌ CORS initialization failed: {e}")
        # Basic CORS fallback
        CORS(app)
    
    # Initialize database with error handling
    try:
        db_success = init_db(app)
        if db_success:
            logging.info("✅ Database initialized successfully")
        else:
            logging.warning("⚠️ Database initialization failed - running in standalone mode")
    except Exception as e:
        logging.error(f"❌ Database initialization error: {e}")
        logging.info("Running without database connection")
    
    # Initialize ML models with comprehensive error handling
    models_loaded = []
    
    # Quality Analyzer
    if QUALITY_ANALYZER_AVAILABLE:
        try:
            quality_analyzer = QualityAnalyzer()
            quality_analyzer.load_model()
            app.quality_analyzer = quality_analyzer
            models_loaded.append("Quality Analyzer")
            logging.info("✅ Quality Analyzer model loaded successfully")
        except Exception as e:
            logging.error(f"❌ Failed to load Quality Analyzer: {e}")
            app.quality_analyzer = None
    else:
        app.quality_analyzer = None
        logging.info("⚠️ Quality Analyzer not available")
    
    # Anomaly Detector
    if ANOMALY_DETECTOR_AVAILABLE:
        try:
            anomaly_detector = AnomalyDetector()
            anomaly_detector.load_model()
            app.anomaly_detector = anomaly_detector
            models_loaded.append("Anomaly Detector")
            logging.info("✅ Anomaly Detector model loaded successfully")
        except Exception as e:
            logging.error(f"❌ Failed to load Anomaly Detector: {e}")
            app.anomaly_detector = None
    else:
        app.anomaly_detector = None
        logging.info("⚠️ Anomaly Detector not available")
    
    # Predictive Model
    if PREDICTIVE_MODEL_AVAILABLE:
        try:
            predictive_model = PredictiveModel()
            predictive_model.load_model()
            app.predictive_model = predictive_model
            models_loaded.append("Predictive Model")
            logging.info("✅ Predictive Model loaded successfully")
        except Exception as e:
            logging.error(f"❌ Failed to load Predictive Model: {e}")
            app.predictive_model = None
    else:
        app.predictive_model = None
        logging.info("⚠️ Predictive Model not available")
    
    # Log models summary
    if models_loaded:
        logging.info(f"✅ ML Models loaded: {', '.join(models_loaded)}")
    else:
        logging.warning("⚠️ No ML models loaded - service will run with basic functionality")
    
    # Add basic health check route (in case routes registration fails)
    @app.route('/health', methods=['GET'])
    def basic_health():
        """Basic health check endpoint"""
        return jsonify({
            'status': 'healthy',
            'service': 'python-ml-service',
            'version': '1.0.0',
            'models_loaded': models_loaded,
            'database_connected': hasattr(app, 'mongo') and app.mongo is not None
        })
    
    # Register API routes with error handling
    try:
        register_routes(app)
        logging.info("✅ API routes registered successfully")
    except Exception as e:
        logging.error(f"❌ Failed to register API routes: {e}")
        logging.warning("⚠️ Running with basic health endpoint only")
    
    # Add error handlers
    @app.errorhandler(404)
    def not_found(error):
        return jsonify({
            'success': False,
            'error': 'Endpoint not found',
            'message': 'The requested API endpoint does not exist'
        }), 404
    
    @app.errorhandler(500)
    def internal_error(error):
        logging.error(f"Internal server error: {error}")
        return jsonify({
            'success': False,
            'error': 'Internal server error',
            'message': 'An unexpected error occurred'
        }), 500
    
    @app.errorhandler(Exception)
    def handle_exception(e):
        logging.error(f"Unhandled exception: {e}")
        return jsonify({
            'success': False,
            'error': 'Application error',
            'message': str(e)
        }), 500
    
    # Log successful app creation
    logging.info("✅ Flask application created successfully")
    
    return app


def main():
    """Main application entry point"""
    try:
        # Create the application
        app = create_app()
        
        # Get runtime configuration
        host = os.getenv('FLASK_HOST', '0.0.0.0')
        port = int(os.getenv('FLASK_PORT', 5000))
        debug = os.getenv('FLASK_DEBUG', 'True').lower() in ['true', '1', 'yes']
        
        # Print startup information
        print("\n" + "="*60)
        print("🚀 Quality Assessment ML Service Starting...")
        print("="*60)
        print(f"   Host: {host}")
        print(f"   Port: {port}")
        print(f"   Debug: {debug}")
        print(f"   Environment: {os.getenv('FLASK_ENV', 'development')}")
        print(f"   MongoDB: {'Configured' if os.getenv('MONGODB_URI') else 'Not configured'}")
        print(f"   Models Available: {QUALITY_ANALYZER_AVAILABLE + ANOMALY_DETECTOR_AVAILABLE + PREDICTIVE_MODEL_AVAILABLE}/3")
        print("="*60)
        
        # Run the application
        app.run(
            host=host,
            port=port,
            debug=debug,
            use_reloader=debug,
            threaded=True
        )
        
    except Exception as e:
        logging.error(f"💥 Failed to start application: {e}")
        print(f"\n❌ Application startup failed: {e}")
        print("Please check your configuration and try again.")
        exit(1)


if __name__ == '__main__':
    main()
