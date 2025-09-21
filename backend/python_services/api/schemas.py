from marshmallow import Schema, fields, validate, ValidationError
import logging

logger = logging.getLogger(__name__)

class AssessmentSchema(Schema):
    """Schema for assessment data validation"""
    title = fields.Str(required=True, validate=validate.Length(min=1, max=200))
    type = fields.Str(required=True, validate=validate.OneOf(['product', 'process', 'service', 'compliance']))
    department = fields.Str(required=True, validate=validate.OneOf([
        'Manufacturing', 'Quality Control', 'Customer Service', 
        'Research & Development', 'Supply Chain', 'Compliance', 
        'Engineering', 'Operations'
    ]))
    description = fields.Str(validate=validate.Length(max=1000))
    assessor_id = fields.Str(required=True)
    status = fields.Str(validate=validate.OneOf([
        'draft', 'scheduled', 'in_progress', 'completed', 'cancelled', 'analyzed'
    ]))
    priority = fields.Str(validate=validate.OneOf(['low', 'medium', 'high', 'critical']))
    metrics = fields.Dict()
    criteria = fields.List(fields.Str())
    due_date = fields.DateTime()

class MetricsSchema(Schema):
    """Schema for quality metrics validation"""
    efficiency = fields.Float(validate=validate.Range(min=0.0, max=1.0))
    reliability = fields.Float(validate=validate.Range(min=0.0, max=1.0))
    performance = fields.Float(validate=validate.Range(min=0.0, max=1.0))
    safety = fields.Float(validate=validate.Range(min=0.0, max=1.0))
    usability = fields.Float(validate=validate.Range(min=0.0, max=1.0))

class UserSchema(Schema):
    """Schema for user data validation"""
    name = fields.Str(required=True, validate=validate.Length(min=1, max=100))
    email = fields.Email(required=True)
    role = fields.Str(validate=validate.OneOf(['user', 'admin', 'manager', 'analyst']))
    department = fields.Str(validate=validate.OneOf([
        'Manufacturing', 'Quality Control', 'Customer Service', 
        'Research & Development', 'Supply Chain', 'Compliance', 
        'Engineering', 'Operations'
    ]))

class TimeSeriesSchema(Schema):
    """Schema for time series data validation"""
    data = fields.List(fields.Float(), required=True, validate=validate.Length(min=5))
    timestamps = fields.List(fields.DateTime())

class ForecastRequestSchema(Schema):
    """Schema for forecast request validation"""
    historical_data = fields.List(fields.Float(), required=True, validate=validate.Length(min=10))
    periods = fields.Int(validate=validate.Range(min=1, max=90))

class ReportRequestSchema(Schema):
    """Schema for report request validation"""
    time_period = fields.Str(validate=validate.OneOf(['week', 'month', 'quarter', 'year']))
    department = fields.Str(validate=validate.OneOf([
        'Manufacturing', 'Quality Control', 'Customer Service', 
        'Research & Development', 'Supply Chain', 'Compliance', 
        'Engineering', 'Operations'
    ]))

class ExportRequestSchema(Schema):
    """Schema for data export request validation"""
    format = fields.Str(validate=validate.OneOf(['json', 'csv', 'excel']))
    department = fields.Str()
    type = fields.Str(validate=validate.OneOf(['product', 'process', 'service', 'compliance']))
    date_from = fields.DateTime()
    date_to = fields.DateTime()

# Schema instances
assessment_schema = AssessmentSchema()
metrics_schema = MetricsSchema()
user_schema = UserSchema()
time_series_schema = TimeSeriesSchema()
forecast_request_schema = ForecastRequestSchema()
report_request_schema = ReportRequestSchema()
export_request_schema = ExportRequestSchema()

def validate_assessment_data(data):
    """Validate assessment data"""
    try:
        assessment_schema.load(data)
        return {'valid': True, 'errors': []}
    except ValidationError as err:
        logger.warning(f"Assessment validation failed: {err.messages}")
        return {'valid': False, 'errors': err.messages}

def validate_metrics_data(data):
    """Validate metrics data"""
    try:
        metrics_schema.load(data)
        
        # Additional custom validation
        errors = []
        
        # Check if at least one metric is provided
        valid_metrics = [k for k, v in data.items() if k in ['efficiency', 'reliability', 'performance', 'safety', 'usability'] and v is not None]
        if not valid_metrics:
            errors.append('At least one quality metric must be provided')
        
        # Check for reasonable metric combinations
        if 'safety' in data and data['safety'] < 0.7:
            if 'efficiency' in data and data['efficiency'] > 0.9:
                errors.append('High efficiency with low safety may indicate unrealistic metrics')
        
        if errors:
            return {'valid': False, 'errors': {'custom': errors}}
        
        return {'valid': True, 'errors': []}
        
    except ValidationError as err:
        logger.warning(f"Metrics validation failed: {err.messages}")
        return {'valid': False, 'errors': err.messages}

def validate_user_data(data):
    """Validate user data"""
    try:
        user_schema.load(data)
        return {'valid': True, 'errors': []}
    except ValidationError as err:
        logger.warning(f"User validation failed: {err.messages}")
        return {'valid': False, 'errors': err.messages}

def validate_time_series_data(data):
    """Validate time series data"""
    try:
        time_series_schema.load(data)
        
        # Additional validation
        errors = []
        time_series = data.get('data', [])
        
        # Check for outliers
        if time_series:
            import numpy as np
            mean_val = np.mean(time_series)
            std_val = np.std(time_series)
            
            outliers = [x for x in time_series if abs(x - mean_val) > 3 * std_val]
            if len(outliers) > len(time_series) * 0.1:  # More than 10% outliers
                errors.append(f'Time series contains {len(outliers)} potential outliers')
        
        if errors:
            return {'valid': False, 'errors': {'custom': errors}}
        
        return {'valid': True, 'errors': []}
        
    except ValidationError as err:
        logger.warning(f"Time series validation failed: {err.messages}")
        return {'valid': False, 'errors': err.messages}

def validate_forecast_request(data):
    """Validate forecast request"""
    try:
        forecast_request_schema.load(data)
        
        # Additional validation
        errors = []
        historical_data = data.get('historical_data', [])
        
        # Check data quality
        if historical_data:
            import numpy as np
            
            # Check for sufficient variance
            if np.std(historical_data) < 0.1:
                errors.append('Historical data shows insufficient variance for reliable forecasting')
            
            # Check for missing values (represented as None or NaN)
            missing_count = sum(1 for x in historical_data if x is None or (isinstance(x, float) and np.isnan(x)))
            if missing_count > len(historical_data) * 0.1:
                errors.append(f'Historical data contains {missing_count} missing values')
        
        if errors:
            return {'valid': False, 'errors': {'custom': errors}}
        
        return {'valid': True, 'errors': []}
        
    except ValidationError as err:
        logger.warning(f"Forecast request validation failed: {err.messages}")
        return {'valid': False, 'errors': err.messages}

def validate_report_request(data):
    """Validate report request"""
    try:
        report_request_schema.load(data)
        return {'valid': True, 'errors': []}
    except ValidationError as err:
        logger.warning(f"Report request validation failed: {err.messages}")
        return {'valid': False, 'errors': err.messages}

def validate_export_request(data):
    """Validate export request"""
    try:
        export_request_schema.load(data)
        
        # Additional validation for date ranges
        errors = []
        date_from = data.get('date_from')
        date_to = data.get('date_to')
        
        if date_from and date_to:
            if date_from > date_to:
                errors.append('date_from must be before date_to')
        
        if errors:
            return {'valid': False, 'errors': {'custom': errors}}
        
        return {'valid': True, 'errors': []}
        
    except ValidationError as err:
        logger.warning(f"Export request validation failed: {err.messages}")
        return {'valid': False, 'errors': err.messages}

def sanitize_input(data):
    """Sanitize input data to prevent injection attacks"""
    if isinstance(data, dict):
        sanitized = {}
        for key, value in data.items():
            sanitized[sanitize_string(key)] = sanitize_input(value)
        return sanitized
    elif isinstance(data, list):
        return [sanitize_input(item) for item in data]
    elif isinstance(data, str):
        return sanitize_string(data)
    else:
        return data

def sanitize_string(value):
    """Sanitize string values"""
    if not isinstance(value, str):
        return value
    
    # Remove potentially dangerous characters
    dangerous_chars = ['<', '>', '"', "'", '&', '`', '$', '\\']
    for char in dangerous_chars:
        value = value.replace(char, '')
    
    # Limit length
    return value[:1000]  # Maximum 1000 characters

def validate_pagination_params(page, limit):
    """Validate pagination parameters"""
    errors = []
    
    try:
        page = int(page) if page else 1
        limit = int(limit) if limit else 10
        
        if page < 1:
            errors.append('page must be >= 1')
        if limit < 1:
            errors.append('limit must be >= 1')
        if limit > 100:
            errors.append('limit must be <= 100')
            
    except ValueError:
        errors.append('page and limit must be integers')
    
    if errors:
        return {'valid': False, 'errors': errors, 'page': 1, 'limit': 10}
    
    return {'valid': True, 'errors': [], 'page': page, 'limit': limit}

def validate_sort_params(sort_by, sort_order):
    """Validate sorting parameters"""
    valid_sort_fields = [
        'created_at', 'updated_at', 'score', 'title', 'type', 'department', 'status', 'priority'
    ]
    valid_sort_orders = ['asc', 'desc']
    
    errors = []
    
    if sort_by and sort_by not in valid_sort_fields:
        errors.append(f'sort_by must be one of: {", ".join(valid_sort_fields)}')
    
    if sort_order and sort_order not in valid_sort_orders:
        errors.append(f'sort_order must be one of: {", ".join(valid_sort_orders)}')
    
    if errors:
        return {'valid': False, 'errors': errors, 'sort_by': 'created_at', 'sort_order': 'desc'}
    
    return {
        'valid': True, 
        'errors': [], 
        'sort_by': sort_by or 'created_at', 
        'sort_order': sort_order or 'desc'
    }

# Custom validator functions
def validate_email_format(email):
    """Validate email format"""
    import re
    
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return re.match(pattern, email) is not None

def validate_date_range(start_date, end_date):
    """Validate date range"""
    if not start_date or not end_date:
        return True  # Optional dates
    
    from datetime import datetime
    
    try:
        if isinstance(start_date, str):
            start_date = datetime.fromisoformat(start_date)
        if isinstance(end_date, str):
            end_date = datetime.fromisoformat(end_date)
        
        return start_date <= end_date
    except ValueError:
        return False

def validate_numeric_range(value, min_val=None, max_val=None):
    """Validate numeric range"""
    try:
        value = float(value)
        
        if min_val is not None and value < min_val:
            return False
        if max_val is not None and value > max_val:
            return False
        
        return True
    except (ValueError, TypeError):
        return False

# Batch validation functions
def validate_batch_assessment_data(assessments_list):
    """Validate batch assessment data"""
    results = []
    
    for i, assessment in enumerate(assessments_list):
        result = validate_assessment_data(assessment)
        result['index'] = i
        results.append(result)
    
    return results

def validate_batch_metrics_data(metrics_list):
    """Validate batch metrics data"""
    results = []
    
    for i, metrics in enumerate(metrics_list):
        result = validate_metrics_data(metrics)
        result['index'] = i
        results.append(result)
    
    return results