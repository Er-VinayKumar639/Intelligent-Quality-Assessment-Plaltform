from utils.database import get_db
import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import json
import csv
import io
import logging

logger = logging.getLogger(__name__)

class DataProcessor:
    def __init__(self):
        self.db = get_db()
    
    def process_assessment_data(self, raw_data):
        """Process and clean assessment data"""
        try:
            # Convert to DataFrame for easier processing
            df = pd.DataFrame(raw_data)
            
            # Clean and validate data
            df = self._clean_assessment_data(df)
            
            # Calculate derived metrics
            df = self._calculate_derived_metrics(df)
            
            return {
                'success': True,
                'data': df.to_dict('records'),
                'processed_count': len(df)
            }
            
        except Exception as e:
            logger.error(f"Data processing failed: {str(e)}")
            return {
                'success': False,
                'error': str(e)
            }
    
    def _clean_assessment_data(self, df):
        """Clean assessment data"""
        # Remove duplicates
        df = df.drop_duplicates(subset=['_id'] if '_id' in df.columns else df.columns.tolist())
        
        # Handle missing values
        numeric_columns = df.select_dtypes(include=[np.number]).columns
        df[numeric_columns] = df[numeric_columns].fillna(df[numeric_columns].median())
        
        # Clean text fields
        text_columns = df.select_dtypes(include=['object']).columns
        for col in text_columns:
            if col not in ['_id', 'created_at', 'updated_at']:
                df[col] = df[col].astype(str).str.strip()
        
        return df
    
    def _calculate_derived_metrics(self, df):
        """Calculate derived metrics"""
        # Calculate completion rate
        if 'status' in df.columns:
            df['is_completed'] = df['status'] == 'completed'
        
        # Calculate quality category
        if 'score' in df.columns:
            df['quality_category'] = df['score'].apply(self._categorize_quality)
        
        # Calculate days since creation
        if 'created_at' in df.columns:
            df['days_since_creation'] = (datetime.utcnow() - pd.to_datetime(df['created_at'])).dt.days
        
        return df
    
    def _categorize_quality(self, score):
        """Categorize quality scores"""
        if pd.isna(score):
            return 'unknown'
        elif score >= 90:
            return 'excellent'
        elif score >= 80:
            return 'good'
        elif score >= 70:
            return 'fair'
        else:
            return 'poor'
    
    def generate_quality_report(self, time_period='month', department=None):
        """Generate comprehensive quality report"""
        try:
            # Calculate date range
            end_date = datetime.utcnow()
            if time_period == 'week':
                start_date = end_date - timedelta(weeks=1)
            elif time_period == 'month':
                start_date = end_date - timedelta(days=30)
            elif time_period == 'quarter':
                start_date = end_date - timedelta(days=90)
            elif time_period == 'year':
                start_date = end_date - timedelta(days=365)
            else:
                start_date = end_date - timedelta(days=30)
            
            # Build query
            query = {
                'created_at': {
                    '$gte': start_date,
                    '$lte': end_date
                }
            }
            
            if department:
                query['department'] = department
            
            # Get assessments
            assessments = list(self.db.assessments.find(query))
            
            if not assessments:
                return {
                    'success': False,
                    'error': 'No assessments found for the specified period'
                }
            
            # Process data
            df = pd.DataFrame(assessments)
            
            # Generate report sections
            report = {
                'executive_summary': self._generate_executive_summary(df),
                'quality_metrics': self._generate_quality_metrics(df),
                'trend_analysis': self._generate_trend_analysis(df),
                'department_breakdown': self._generate_department_breakdown(df),
                'recommendations': self._generate_recommendations_from_data(df),
                'generated_at': datetime.utcnow().isoformat(),
                'time_period': time_period,
                'department_filter': department
            }
            
            return {
                'success': True,
                'data': report
            }
            
        except Exception as e:
            logger.error(f"Report generation failed: {str(e)}")
            return {
                'success': False,
                'error': str(e)
            }
    
    def _generate_executive_summary(self, df):
        """Generate executive summary"""
        total_assessments = len(df)
        completed_assessments = len(df[df['status'] == 'completed']) if 'status' in df.columns else 0
        
        if 'score' in df.columns:
            avg_score = df['score'].mean()
            score_std = df['score'].std()
            high_quality_count = len(df[df['score'] >= 80])
        else:
            avg_score = 0
            score_std = 0
            high_quality_count = 0
        
        return {
            'total_assessments': total_assessments,
            'completed_assessments': completed_assessments,
            'completion_rate': (completed_assessments / total_assessments * 100) if total_assessments > 0 else 0,
            'average_quality_score': round(avg_score, 2),
            'quality_variability': round(score_std, 2),
            'high_quality_percentage': (high_quality_count / total_assessments * 100) if total_assessments > 0 else 0
        }
    
    def _generate_quality_metrics(self, df):
        """Generate detailed quality metrics"""
        metrics = {}
        
        if 'score' in df.columns:
            scores = df['score'].dropna()
            metrics.update({
                'score_distribution': {
                    'excellent': len(scores[scores >= 90]),
                    'good': len(scores[(scores >= 80) & (scores < 90)]),
                    'fair': len(scores[(scores >= 70) & (scores < 80)]),
                    'poor': len(scores[scores < 70])
                },
                'score_statistics': {
                    'mean': round(scores.mean(), 2),
                    'median': round(scores.median(), 2),
                    'std': round(scores.std(), 2),
                    'min': round(scores.min(), 2),
                    'max': round(scores.max(), 2)
                }
            })
        
        if 'type' in df.columns:
            type_counts = df['type'].value_counts().to_dict()
            metrics['assessment_types'] = type_counts
        
        if 'priority' in df.columns:
            priority_counts = df['priority'].value_counts().to_dict()
            metrics['priority_distribution'] = priority_counts
        
        return metrics
    
    def _generate_trend_analysis(self, df):
        """Generate trend analysis"""
        if 'created_at' not in df.columns or 'score' not in df.columns:
            return {}
        
        # Convert created_at to datetime
        df['created_at'] = pd.to_datetime(df['created_at'])
        
        # Group by date and calculate daily averages
        daily_scores = df.groupby(df['created_at'].dt.date)['score'].mean()
        
        # Calculate trend
        if len(daily_scores) > 1:
            x = range(len(daily_scores))
            y = daily_scores.values
            
            # Simple linear trend
            slope = np.polyfit(x, y, 1)[0]
            
            return {
                'trend_direction': 'increasing' if slope > 0.1 else 'decreasing' if slope < -0.1 else 'stable',
                'trend_strength': abs(slope),
                'daily_averages': daily_scores.to_dict()
            }
        
        return {}
    
    def _generate_department_breakdown(self, df):
        """Generate department breakdown"""
        if 'department' not in df.columns:
            return {}
        
        breakdown = {}
        
        for dept in df['department'].unique():
            dept_data = df[df['department'] == dept]
            
            breakdown[dept] = {
                'total_assessments': len(dept_data),
                'completed_assessments': len(dept_data[dept_data['status'] == 'completed']) if 'status' in df.columns else 0,
                'average_score': round(dept_data['score'].mean(), 2) if 'score' in df.columns else 0,
                'high_quality_percentage': (len(dept_data[dept_data['score'] >= 80]) / len(dept_data) * 100) if 'score' in df.columns else 0
            }
        
        return breakdown
    
    def _generate_recommendations_from_data(self, df):
        """Generate recommendations based on data analysis"""
        recommendations = []
        
        # Low completion rate recommendation
        if 'status' in df.columns:
            completion_rate = len(df[df['status'] == 'completed']) / len(df) * 100
            if completion_rate < 70:
                recommendations.append({
                    'type': 'process_improvement',
                    'priority': 'high',
                    'title': 'Low Completion Rate',
                    'description': f'Assessment completion rate is {completion_rate:.1f}%, below the recommended 70%'
                })
        
        # Low quality score recommendation
        if 'score' in df.columns:
            avg_score = df['score'].mean()
            if avg_score < 75:
                recommendations.append({
                    'type': 'quality_improvement',
                    'priority': 'high',
                    'title': 'Quality Score Below Target',
                    'description': f'Average quality score is {avg_score:.1f}%, below the target of 75%'
                })
        
        # High variability recommendation
        if 'score' in df.columns:
            score_std = df['score'].std()
            if score_std > 15:
                recommendations.append({
                    'type': 'consistency_improvement',
                    'priority': 'medium',
                    'title': 'High Quality Variability',
                    'description': f'Quality score variability is {score_std:.1f}, indicating inconsistent performance'
                })
        
        return recommendations
    
    def export_data(self, format_type='json', filters=None):
        """Export assessment data in various formats"""
        try:
            # Build query
            query = {}
            if filters:
                if 'department' in filters:
                    query['department'] = filters['department']
                if 'type' in filters:
                    query['type'] = filters['type']
                if 'date_from' in filters or 'date_to' in filters:
                    date_query = {}
                    if 'date_from' in filters:
                        date_query['$gte'] = datetime.fromisoformat(filters['date_from'])
                    if 'date_to' in filters:
                        date_query['$lte'] = datetime.fromisoformat(filters['date_to'])
                    query['created_at'] = date_query
            
            # Get data
            assessments = list(self.db.assessments.find(query).sort('created_at', -1).limit(1000))
            
            if format_type.lower() == 'csv':
                return self._export_to_csv(assessments)
            elif format_type.lower() == 'excel':
                return self._export_to_excel(assessments)
            else:
                return self._export_to_json(assessments)
            
        except Exception as e:
            logger.error(f"Data export failed: {str(e)}")
            return {
                'success': False,
                'error': str(e)
            }
    
    def _export_to_csv(self, data):
        """Export data to CSV format"""
        if not data:
            return {'success': False, 'error': 'No data to export'}
        
        # Flatten nested data
        flattened_data = []
        for item in data:
            flat_item = self._flatten_dict(item)
            flattened_data.append(flat_item)
        
        # Create CSV
        df = pd.DataFrame(flattened_data)
        csv_buffer = io.StringIO()
        df.to_csv(csv_buffer, index=False)
        csv_content = csv_buffer.getvalue()
        
        return {
            'success': True,
            'data': csv_content,
            'format': 'csv',
            'filename': f'quality_assessments_{datetime.utcnow().strftime("%Y%m%d")}.csv'
        }
    
    def _export_to_json(self, data):
        """Export data to JSON format"""
        # Convert ObjectId and datetime objects to strings
        cleaned_data = []
        for item in data:
            cleaned_item = self._clean_for_json(item)
            cleaned_data.append(cleaned_item)
        
        return {
            'success': True,
            'data': json.dumps(cleaned_data, indent=2),
            'format': 'json',
            'filename': f'quality_assessments_{datetime.utcnow().strftime("%Y%m%d")}.json'
        }
    
    def _export_to_excel(self, data):
        """Export data to Excel format (placeholder)"""
        # This would require openpyxl or xlsxwriter
        # For now, return CSV format
        return self._export_to_csv(data)
    
    def _flatten_dict(self, d, parent_key='', sep='_'):
        """Flatten nested dictionary"""
        items = []
        for k, v in d.items():
            new_key = f"{parent_key}{sep}{k}" if parent_key else k
            
            if isinstance(v, dict):
                items.extend(self._flatten_dict(v, new_key, sep=sep).items())
            elif isinstance(v, list) and v and isinstance(v[0], dict):
                # Handle list of dictionaries by taking first item
                items.extend(self._flatten_dict(v[0], new_key, sep=sep).items())
            else:
                items.append((new_key, v))
        
        return dict(items)
    
    def _clean_for_json(self, obj):
        """Clean object for JSON serialization"""
        if isinstance(obj, dict):
            return {k: self._clean_for_json(v) for k, v in obj.items()}
        elif isinstance(obj, list):
            return [self._clean_for_json(item) for item in obj]
        elif hasattr(obj, 'isoformat'):  # datetime objects
            return obj.isoformat()
        elif hasattr(obj, '__str__') and not isinstance(obj, (str, int, float, bool)):
            return str(obj)
        else:
            return obj
    
    def get_data_quality_metrics(self):
        """Get data quality metrics for monitoring"""
        try:
            # Get recent assessments
            recent_assessments = list(self.db.assessments.find({
                'created_at': {'$gte': datetime.utcnow() - timedelta(days=30)}
            }))
            
            if not recent_assessments:
                return {
                    'success': True,
                    'data': {
                        'completeness': 0,
                        'validity': 0,
                        'consistency': 0,
                        'timeliness': 0
                    }
                }
            
            df = pd.DataFrame(recent_assessments)
            
            # Calculate completeness (percentage of non-null values)
            required_fields = ['title', 'type', 'department', 'assessor_id', 'status']
            completeness = (df[required_fields].notna().sum().sum() / (len(df) * len(required_fields))) * 100
            
            # Calculate validity (percentage of valid scores)
            if 'score' in df.columns:
                valid_scores = df[(df['score'] >= 0) & (df['score'] <= 100)]['score'].count()
                validity = (valid_scores / len(df)) * 100
            else:
                validity = 100
            
            # Calculate consistency (low standard deviation indicates consistency)
            if 'score' in df.columns and len(df) > 1:
                consistency = max(0, 100 - df['score'].std())
            else:
                consistency = 100
            
            # Calculate timeliness (percentage of assessments completed within due date)
            if 'due_date' in df.columns and 'completed_at' in df.columns:
                completed_on_time = df[
                    (df['completed_at'].notna()) & 
                    (pd.to_datetime(df['completed_at']) <= pd.to_datetime(df['due_date']))
                ].shape[0]
                timeliness = (completed_on_time / len(df[df['completed_at'].notna()])) * 100 if len(df[df['completed_at'].notna()]) > 0 else 0
            else:
                timeliness = 0
            
            return {
                'success': True,
                'data': {
                    'completeness': round(completeness, 2),
                    'validity': round(validity, 2),
                    'consistency': round(consistency, 2),
                    'timeliness': round(timeliness, 2),
                    'overall_quality': round((completeness + validity + consistency + timeliness) / 4, 2)
                }
            }
            
        except Exception as e:
            logger.error(f"Data quality metrics calculation failed: {str(e)}")
            return {
                'success': False,
                'error': str(e)
            }