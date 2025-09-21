"""
Assessment Service - Business logic for quality assessments
"""
import logging
from typing import Dict, List, Any, Optional
from datetime import datetime
import numpy as np
from sklearn.preprocessing import StandardScaler
from sklearn.ensemble import RandomForestRegressor
import joblib
import os

logger = logging.getLogger(__name__)

class AssessmentService:
    """Service class for handling assessment-related operations"""
    
    def __init__(self):
        """Initialize the assessment service"""
        self.scaler = StandardScaler()
        self.model = None
        self.model_path = 'models/quality_model.pkl'
        self._load_or_create_model()
    
    def _load_or_create_model(self):
        """Load existing model or create new one"""
        try:
            if os.path.exists(self.model_path):
                self.model = joblib.load(self.model_path)
                logger.info("Quality assessment model loaded successfully")
            else:
                # Create a basic Random Forest model
                self.model = RandomForestRegressor(
                    n_estimators=100,
                    random_state=42,
                    max_depth=10
                )
                logger.info("New quality assessment model created")
        except Exception as e:
            logger.error(f"Error loading/creating model: {e}")
            self.model = RandomForestRegressor(n_estimators=100, random_state=42)
    
    def analyze_quality_metrics(self, metrics: Dict[str, float]) -> Dict[str, Any]:
        """
        Analyze quality metrics and return assessment results
        
        Args:
            metrics: Dictionary containing quality metrics
            
        Returns:
            Dictionary containing analysis results
        """
        try:
            # Validate input metrics
            required_metrics = ['efficiency', 'reliability', 'performance', 'safety', 'usability']
            
            # Set default values for missing metrics
            processed_metrics = {}
            for metric in required_metrics:
                processed_metrics[metric] = metrics.get(metric, 0.5)  # Default to 0.5
            
            # Calculate overall quality score
            weights = {
                'efficiency': 0.2,
                'reliability': 0.25,
                'performance': 0.2,
                'safety': 0.25,
                'usability': 0.1
            }
            
            overall_score = sum(
                processed_metrics[metric] * weights[metric] 
                for metric in required_metrics
            ) * 100
            
            # Generate insights
            insights = self._generate_insights(processed_metrics, overall_score)
            
            # Identify areas for improvement
            improvements = self._suggest_improvements(processed_metrics)
            
            return {
                'success': True,
                'quality_analysis': {
                    'overall_score': round(overall_score, 2),
                    'quality_score': round(overall_score, 2),
                    'metrics_breakdown': processed_metrics,
                    'grade': self._get_quality_grade(overall_score),
                    'insights': insights,
                    'improvements': improvements,
                    'timestamp': datetime.now().isoformat()
                }
            }
            
        except Exception as e:
            logger.error(f"Error in quality analysis: {e}")
            return {
                'success': False,
                'error': str(e)
            }
    
    def _generate_insights(self, metrics: Dict[str, float], overall_score: float) -> List[Dict[str, str]]:
        """Generate insights based on metrics analysis"""
        insights = []
        
        # Overall performance insight
        if overall_score >= 80:
            insights.append({
                'type': 'positive',
                'message': f'Excellent overall quality score of {overall_score:.1f}%',
                'confidence': 'high'
            })
        elif overall_score >= 60:
            insights.append({
                'type': 'neutral',
                'message': f'Good quality score of {overall_score:.1f}% with room for improvement',
                'confidence': 'medium'
            })
        else:
            insights.append({
                'type': 'warning',
                'message': f'Quality score of {overall_score:.1f}% needs significant improvement',
                'confidence': 'high'
            })
        
        # Individual metric insights
        for metric, value in metrics.items():
            if value < 0.6:  # Below 60%
                insights.append({
                    'type': 'alert',
                    'message': f'{metric.capitalize()} score of {value*100:.1f}% is below acceptable threshold',
                    'confidence': 'high'
                })
            elif value > 0.9:  # Above 90%
                insights.append({
                    'type': 'positive',
                    'message': f'Excellent {metric} performance at {value*100:.1f}%',
                    'confidence': 'high'
                })
        
        return insights
    
    def _suggest_improvements(self, metrics: Dict[str, float]) -> List[Dict[str, str]]:
        """Suggest improvements based on metrics analysis"""
        improvements = []
        
        improvement_suggestions = {
            'efficiency': [
                'Optimize workflow processes',
                'Implement automation where possible',
                'Review resource allocation'
            ],
            'reliability': [
                'Enhance quality control procedures',
                'Implement redundancy measures',
                'Regular maintenance schedules'
            ],
            'performance': [
                'Performance monitoring and tuning',
                'Capacity planning and scaling',
                'Optimize critical bottlenecks'
            ],
            'safety': [
                'Enhanced safety training programs',
                'Regular safety audits',
                'Update safety protocols'
            ],
            'usability': [
                'User experience improvements',
                'Interface optimization',
                'User training and support'
            ]
        }
        
        # Find metrics that need improvement (below 0.7)
        for metric, value in metrics.items():
            if value < 0.7:
                suggestions = improvement_suggestions.get(metric, [])
                if suggestions:
                    improvements.append({
                        'metric': metric,
                        'current_score': f'{value*100:.1f}%',
                        'suggestions': suggestions[:2],  # Top 2 suggestions
                        'priority': 'high' if value < 0.5 else 'medium'
                    })
        
        return improvements
    
    def _get_quality_grade(self, score: float) -> str:
        """Get quality grade based on score"""
        if score >= 90:
            return 'A'
        elif score >= 80:
            return 'B'
        elif score >= 70:
            return 'C'
        elif score >= 60:
            return 'D'
        else:
            return 'F'
    
    def predict_quality_trend(self, historical_data: List[float], periods: int = 5) -> Dict[str, Any]:
        """
        Predict quality trends based on historical data
        
        Args:
            historical_data: List of historical quality scores
            periods: Number of future periods to predict
            
        Returns:
            Dictionary containing trend prediction results
        """
        try:
            if len(historical_data) < 3:
                return {
                    'success': False,
                    'error': 'Insufficient historical data for trend prediction'
                }
            
            # Simple linear trend prediction
            x = np.arange(len(historical_data))
            y = np.array(historical_data)
            
            # Fit linear regression
            coeffs = np.polyfit(x, y, 1)
            trend_slope = coeffs[0]
            
            # Predict future values
            future_x = np.arange(len(historical_data), len(historical_data) + periods)
            predictions = np.polyval(coeffs, future_x)
            
            # Determine trend direction
            if abs(trend_slope) < 1:
                trend_direction = 'stable'
            elif trend_slope > 1:
                trend_direction = 'improving'
            else:
                trend_direction = 'declining'
            
            return {
                'success': True,
                'trend_analysis': {
                    'direction': trend_direction,
                    'slope': float(trend_slope),
                    'predictions': predictions.tolist(),
                    'confidence': min(0.9, len(historical_data) / 10)  # Higher confidence with more data
                }
            }
            
        except Exception as e:
            logger.error(f"Error in trend prediction: {e}")
            return {
                'success': False,
                'error': str(e)
            }
    
    def detect_anomalies(self, current_metrics: Dict[str, float], baseline_metrics: Dict[str, float]) -> Dict[str, Any]:
        """
        Detect anomalies by comparing current metrics with baseline
        
        Args:
            current_metrics: Current quality metrics
            baseline_metrics: Baseline/expected metrics
            
        Returns:
            Dictionary containing anomaly detection results
        """
        try:
            anomalies = []
            threshold = 0.2  # 20% deviation threshold
            
            for metric, current_value in current_metrics.items():
                baseline_value = baseline_metrics.get(metric, 0.7)  # Default baseline
                
                deviation = abs(current_value - baseline_value) / baseline_value
                
                if deviation > threshold:
                    severity = 'high' if deviation > 0.5 else 'medium' if deviation > 0.3 else 'low'
                    
                    anomalies.append({
                        'metric': metric,
                        'current_value': current_value,
                        'baseline_value': baseline_value,
                        'deviation_percent': round(deviation * 100, 2),
                        'severity': severity,
                        'direction': 'above' if current_value > baseline_value else 'below'
                    })
            
            return {
                'success': True,
                'anomaly_detection': {
                    'anomalies_detected': len(anomalies),
                    'anomalies': anomalies,
                    'overall_status': 'normal' if len(anomalies) == 0 else 'anomalous'
                }
            }
            
        except Exception as e:
            logger.error(f"Error in anomaly detection: {e}")
            return {
                'success': False,
                'error': str(e)
            }
    
    def save_model(self):
        """Save the trained model to disk"""
        try:
            os.makedirs(os.path.dirname(self.model_path), exist_ok=True)
            joblib.dump(self.model, self.model_path)
            logger.info("Model saved successfully")
        except Exception as e:
            logger.error(f"Error saving model: {e}")
