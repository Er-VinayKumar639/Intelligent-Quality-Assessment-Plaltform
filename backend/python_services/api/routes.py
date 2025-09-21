from flask import Blueprint, request, jsonify
from services.assessment_service import AssessmentService
from services.ml_service import MLService
from services.data_processor import DataProcessor
from api.schemas import validate_assessment_data, validate_metrics_data
from api.middleware import require_auth
from datetime import datetime
import logging

logger = logging.getLogger(__name__)

# Create blueprints
api_bp = Blueprint('api', __name__, url_prefix='/api')
ml_bp = Blueprint('ml', __name__, url_prefix='/api/ml')

# Initialize services
assessment_service = AssessmentService()
ml_service = MLService()
data_processor = DataProcessor()

def register_routes(app):
    """Register all API routes with the Flask app"""
    app.register_blueprint(api_bp)
    app.register_blueprint(ml_bp)

# Health check endpoint
@api_bp.route('/health', methods=['GET'])
def health_check():
    """System health check"""
    try:
        model_status = ml_service.get_model_status()
        return jsonify({
            'status': 'healthy',
            'timestamp': datetime.utcnow().isoformat(),
            'models': model_status,
            'service': 'python-ml-service'
        }), 200
    except Exception as e:
        logger.error(f"Health check failed: {str(e)}")
        return jsonify({
            'status': 'unhealthy',
            'error': str(e)
        }), 500

# Assessment endpoints
@api_bp.route('/assessments', methods=['POST'])
@require_auth
def create_assessment():
    """Create a new assessment"""
    try:
        data = request.json
        
        # Validate input data
        validation_result = validate_assessment_data(data)
        if not validation_result['valid']:
            return jsonify({
                'error': 'Validation failed',
                'details': validation_result['errors']
            }), 400
        
        # Process and create assessment
        result = assessment_service.create_assessment(data)
        
        if result['success']:
            return jsonify(result), 201
        else:
            return jsonify(result), 400
            
    except Exception as e:
        logger.error(f"Create assessment failed: {str(e)}")
        return jsonify({'error': str(e)}), 500

@api_bp.route('/assessments/<assessment_id>', methods=['GET'])
@require_auth
def get_assessment(assessment_id):
    """Get a specific assessment"""
    try:
        result = assessment_service.get_assessment(assessment_id)
        
        if result['success']:
            return jsonify(result), 200
        else:
            return jsonify(result), 404
            
    except Exception as e:
        logger.error(f"Get assessment failed: {str(e)}")
        return jsonify({'error': str(e)}), 500

@api_bp.route('/assessments/<assessment_id>', methods=['PUT'])
@require_auth
def update_assessment(assessment_id):
    """Update an existing assessment"""
    try:
        data = request.json
        
        # Validate input data
        validation_result = validate_assessment_data(data)
        if not validation_result['valid']:
            return jsonify({
                'error': 'Validation failed',
                'details': validation_result['errors']
            }), 400
        
        result = assessment_service.update_assessment(assessment_id, data)
        
        if result['success']:
            return jsonify(result), 200
        else:
            return jsonify(result), 400
            
    except Exception as e:
        logger.error(f"Update assessment failed: {str(e)}")
        return jsonify({'error': str(e)}), 500

@api_bp.route('/assessments/<assessment_id>', methods=['DELETE'])
@require_auth
def delete_assessment(assessment_id):
    """Delete an assessment"""
    try:
        result = assessment_service.delete_assessment(assessment_id)
        
        if result['success']:
            return jsonify(result), 200
        else:
            return jsonify(result), 404
            
    except Exception as e:
        logger.error(f"Delete assessment failed: {str(e)}")
        return jsonify({'error': str(e)}), 500

@api_bp.route('/assessments/<assessment_id>/analyze', methods=['POST'])
@require_auth
def analyze_assessment(assessment_id):
    """Perform AI analysis on an assessment"""
    try:
        data = request.json
        metrics = data.get('metrics', {})
        
        # Validate metrics
        validation_result = validate_metrics_data(metrics)
        if not validation_result['valid']:
            return jsonify({
                'error': 'Invalid metrics',
                'details': validation_result['errors']
            }), 400
        
        # Perform analysis
        result = assessment_service.analyze_assessment(assessment_id, metrics)
        
        if result['success']:
            return jsonify(result), 200
        else:
            return jsonify(result), 400
            
    except Exception as e:
        logger.error(f"Assessment analysis failed: {str(e)}")
        return jsonify({'error': str(e)}), 500

@api_bp.route('/assessments/history', methods=['GET'])
@require_auth
def get_assessment_history():
    """Get assessment history with filters"""
    try:
        filters = {}
        
        # Extract filters from query parameters
        if request.args.get('department'):
            filters['department'] = request.args.get('department')
        if request.args.get('type'):
            filters['type'] = request.args.get('type')
        if request.args.get('status'):
            filters['status'] = request.args.get('status')
        
        result = assessment_service.get_assessment_history(filters)
        
        if result['success']:
            return jsonify(result), 200
        else:
            return jsonify(result), 400
            
    except Exception as e:
        logger.error(f"Get assessment history failed: {str(e)}")
        return jsonify({'error': str(e)}), 500

@api_bp.route('/assessments/dashboard', methods=['GET'])
@require_auth
def get_dashboard_metrics():
    """Get dashboard metrics"""
    try:
        department = request.args.get('department')
        time_range = int(request.args.get('time_range', 30))
        
        result = assessment_service.get_dashboard_metrics(department, time_range)
        
        if result['success']:
            return jsonify(result), 200
        else:
            return jsonify(result), 400
            
    except Exception as e:
        logger.error(f"Get dashboard metrics failed: {str(e)}")
        return jsonify({'error': str(e)}), 500

# ML Service endpoints
@ml_bp.route('/predict-quality', methods=['POST'])
@require_auth
def predict_quality():
    """Predict quality score using ML model"""
    try:
        data = request.json
        metrics = data.get('metrics', {})
        
        # Validate metrics
        validation_result = validate_metrics_data(metrics)
        if not validation_result['valid']:
            return jsonify({
                'error': 'Invalid metrics',
                'details': validation_result['errors']
            }), 400
        
        # Make prediction
        result = ml_service.predict_quality_score(metrics)
        
        if result['success']:
            return jsonify(result), 200
        else:
            return jsonify(result), 400
            
    except Exception as e:
        logger.error(f"Quality prediction failed: {str(e)}")
        return jsonify({'error': str(e)}), 500

@ml_bp.route('/detect-anomalies', methods=['POST'])
@require_auth
def detect_anomalies():
    """Detect anomalies in quality data"""
    try:
        data = request.json
        time_series = data.get('time_series', [])
        
        if not time_series or len(time_series) < 5:
            return jsonify({
                'error': 'Insufficient data for anomaly detection'
            }), 400
        
        # Detect anomalies
        result = ml_service.detect_anomalies_batch(time_series)
        
        if result['success']:
            return jsonify(result), 200
        else:
            return jsonify(result), 400
            
    except Exception as e:
        logger.error(f"Anomaly detection failed: {str(e)}")
        return jsonify({'error': str(e)}), 500

@ml_bp.route('/detect-multivariate-anomalies', methods=['POST'])
@require_auth
def detect_multivariate_anomalies():
    """Detect multivariate anomalies"""
    try:
        data = request.json
        metrics = data.get('metrics', {})
        
        # Validate metrics
        validation_result = validate_metrics_data(metrics)
        if not validation_result['valid']:
            return jsonify({
                'error': 'Invalid metrics',
                'details': validation_result['errors']
            }), 400
        
        # Detect anomalies
        result = ml_service.detect_multivariate_anomalies(metrics)
        
        if result['success']:
            return jsonify(result), 200
        else:
            return jsonify(result), 400
            
    except Exception as e:
        logger.error(f"Multivariate anomaly detection failed: {str(e)}")
        return jsonify({'error': str(e)}), 500

@ml_bp.route('/forecast', methods=['POST'])
@require_auth
def generate_forecast():
    """Generate quality forecast"""
    try:
        data = request.json
        historical_data = data.get('historical_data', [])
        periods = data.get('periods', 30)
        
        if not historical_data or len(historical_data) < 10:
            return jsonify({
                'error': 'Insufficient historical data for forecasting'
            }), 400
        
        if periods > 90:
            return jsonify({
                'error': 'Forecast period cannot exceed 90 days'
            }), 400
        
        # Generate forecast
        result = ml_service.generate_forecast(historical_data, periods)
        
        if result['success']:
            return jsonify(result), 200
        else:
            return jsonify(result), 400
            
    except Exception as e:
        logger.error(f"Forecast generation failed: {str(e)}")
        return jsonify({'error': str(e)}), 500

@ml_bp.route('/analyze-patterns', methods=['POST'])
@require_auth
def analyze_patterns():
    """Analyze patterns in historical data"""
    try:
        data = request.json
        historical_data = data.get('historical_data', [])
        
        if not historical_data or len(historical_data) < 7:
            return jsonify({
                'error': 'Insufficient data for pattern analysis (minimum 7 data points required)'
            }), 400
        
        # Analyze patterns
        result = ml_service.analyze_patterns(historical_data)
        
        if result['success']:
            return jsonify(result), 200
        else:
            return jsonify(result), 400
            
    except Exception as e:
        logger.error(f"Pattern analysis failed: {str(e)}")
        return jsonify({'error': str(e)}), 500

@ml_bp.route('/comprehensive-analysis', methods=['POST'])
@require_auth
def comprehensive_analysis():
    """Perform comprehensive AI analysis"""
    try:
        data = request.json
        metrics = data.get('metrics', {})
        historical_data = data.get('historical_data', [])
        
        # Validate metrics
        validation_result = validate_metrics_data(metrics)
        if not validation_result['valid']:
            return jsonify({
                'error': 'Invalid metrics',
                'details': validation_result['errors']
            }), 400
        
        # Perform comprehensive analysis
        result = ml_service.comprehensive_analysis(metrics, historical_data)
        
        if result['success']:
            return jsonify(result), 200
        else:
            return jsonify(result), 400
            
    except Exception as e:
        logger.error(f"Comprehensive analysis failed: {str(e)}")
        return jsonify({'error': str(e)}), 500

@ml_bp.route('/model-status', methods=['GET'])
@require_auth
def get_model_status():
    """Get ML model status"""
    try:
        status = ml_service.get_model_status()
        
        return jsonify({
            'success': True,
            'data': status,
            'timestamp': datetime.utcnow().isoformat()
        }), 200
        
    except Exception as e:
        logger.error(f"Get model status failed: {str(e)}")
        return jsonify({'error': str(e)}), 500

@ml_bp.route('/retrain-models', methods=['POST'])
@require_auth
def retrain_models():
    """Retrain ML models"""
    try:
        result = ml_service.retrain_models()
        
        if result['success']:
            return jsonify(result), 200
        else:
            return jsonify(result), 500
            
    except Exception as e:
        logger.error(f"Model retraining failed: {str(e)}")
        return jsonify({'error': str(e)}), 500

# Data processing endpoints
@api_bp.route('/reports/generate', methods=['POST'])
@require_auth
def generate_report():
    """Generate quality report"""
    try:
        data = request.json
        time_period = data.get('time_period', 'month')
        department = data.get('department')
        
        if time_period not in ['week', 'month', 'quarter', 'year']:
            return jsonify({
                'error': 'Invalid time period. Must be one of: week, month, quarter, year'
            }), 400
        
        # Generate report
        result = data_processor.generate_quality_report(time_period, department)
        
        if result['success']:
            return jsonify(result), 200
        else:
            return jsonify(result), 400
            
    except Exception as e:
        logger.error(f"Report generation failed: {str(e)}")
        return jsonify({'error': str(e)}), 500

@api_bp.route('/export', methods=['GET'])
@require_auth
def export_data():
    """Export assessment data"""
    try:
        format_type = request.args.get('format', 'json')
        
        if format_type not in ['json', 'csv', 'excel']:
            return jsonify({
                'error': 'Invalid format. Must be one of: json, csv, excel'
            }), 400
        
        # Build filters from query params
        filters = {}
        if request.args.get('department'):
            filters['department'] = request.args.get('department')
        if request.args.get('type'):
            filters['type'] = request.args.get('type')
        if request.args.get('date_from'):
            filters['date_from'] = request.args.get('date_from')
        if request.args.get('date_to'):
            filters['date_to'] = request.args.get('date_to')
        
        # Export data
        result = data_processor.export_data(format_type, filters)
        
        if result['success']:
            if format_type.lower() == 'csv':
                from flask import Response
                return Response(
                    result['data'],
                    mimetype='text/csv',
                    headers={'Content-Disposition': f'attachment;filename={result["filename"]}'}
                )
            else:
                return jsonify(result), 200
        else:
            return jsonify(result), 400
            
    except Exception as e:
        logger.error(f"Data export failed: {str(e)}")
        return jsonify({'error': str(e)}), 500

@api_bp.route('/data-quality', methods=['GET'])
@require_auth
def get_data_quality():
    """Get data quality metrics"""
    try:
        result = data_processor.get_data_quality_metrics()
        
        if result['success']:
            return jsonify(result), 200
        else:
            return jsonify(result), 400
            
    except Exception as e:
        logger.error(f"Data quality metrics failed: {str(e)}")
        return jsonify({'error': str(e)}), 500

# Error handlers
@api_bp.errorhandler(404)
def not_found(error):
    return jsonify({'error': 'Endpoint not found'}), 404

@api_bp.errorhandler(405)
def method_not_allowed(error):
    return jsonify({'error': 'Method not allowed'}), 405

@api_bp.errorhandler(500)
def internal_error(error):
    return jsonify({'error': 'Internal server error'}), 500

@ml_bp.errorhandler(404)
def ml_not_found(error):
    return jsonify({'error': 'ML endpoint not found'}), 404

@ml_bp.errorhandler(405)
def ml_method_not_allowed(error):
    return jsonify({'error': 'Method not allowed'}), 405

@ml_bp.errorhandler(500)
def ml_internal_error(error):
    return jsonify({'error': 'ML service internal error'}), 500