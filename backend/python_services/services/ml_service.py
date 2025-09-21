from models.quality_analyzer import QualityAnalyzer
from models.anomaly_detector import AnomalyDetector
from models.predictive_model import PredictiveModel
from datetime import datetime
import logging

logger = logging.getLogger(__name__)

class MLService:
    def __init__(self):
        self.quality_analyzer = QualityAnalyzer()
        self.anomaly_detector = AnomalyDetector()
        self.predictive_model = PredictiveModel()
        self._load_models()
    
    def _load_models(self):
        """Load all ML models"""
        try:
            self.quality_analyzer.load_model()
            self.anomaly_detector.load_model()
            self.predictive_model.load_model()
            logger.info("All ML models loaded successfully")
        except Exception as e:
            logger.error(f"Failed to load ML models: {str(e)}")
    
    def predict_quality_score(self, metrics):
        """Predict quality score using ML model"""
        try:
            result = self.quality_analyzer.predict_quality(metrics)
            
            return {
                'success': True,
                'data': result,
                'timestamp': datetime.utcnow().isoformat()
            }
            
        except Exception as e:
            logger.error(f"Quality prediction failed: {str(e)}")
            return {
                'success': False,
                'error': str(e)
            }
    
    def detect_anomalies_batch(self, time_series_data):
        """Detect anomalies in batch time series data"""
        try:
            result = self.anomaly_detector.detect_anomalies(time_series_data)
            
            return {
                'success': True,
                'data': result,
                'timestamp': datetime.utcnow().isoformat()
            }
            
        except Exception as e:
            logger.error(f"Anomaly detection failed: {str(e)}")
            return {
                'success': False,
                'error': str(e)
            }
    
    def detect_multivariate_anomalies(self, metrics_data):
        """Detect anomalies in multivariate metrics data"""
        try:
            result = self.anomaly_detector.detect_multivariate_anomalies(metrics_data)
            
            return {
                'success': True,
                'data': result,
                'timestamp': datetime.utcnow().isoformat()
            }
            
        except Exception as e:
            logger.error(f"Multivariate anomaly detection failed: {str(e)}")
            return {
                'success': False,
                'error': str(e)
            }
    
    def generate_forecast(self, historical_data, periods=30):
        """Generate quality forecast using predictive model"""
        try:
            result = self.predictive_model.predict_trend(historical_data, periods)
            
            return {
                'success': True,
                'data': {
                    'predictions': result,
                    'periods': periods,
                    'historical_length': len(historical_data)
                },
                'timestamp': datetime.utcnow().isoformat()
            }
            
        except Exception as e:
            logger.error(f"Forecast generation failed: {str(e)}")
            return {
                'success': False,
                'error': str(e)
            }
    
    def analyze_patterns(self, historical_data):
        """Analyze patterns in historical data"""
        try:
            result = self.predictive_model.analyze_patterns(historical_data)
            
            return {
                'success': True,
                'data': result,
                'timestamp': datetime.utcnow().isoformat()
            }
            
        except Exception as e:
            logger.error(f"Pattern analysis failed: {str(e)}")
            return {
                'success': False,
                'error': str(e)
            }
    
    def comprehensive_analysis(self, metrics, historical_data=None):
        """Perform comprehensive analysis combining all models"""
        try:
            analysis_results = {}
            
            # Quality analysis
            quality_result = self.quality_analyzer.predict_quality(metrics)
            analysis_results['quality_analysis'] = quality_result
            
            # Anomaly detection
            anomaly_result = self.anomaly_detector.detect_multivariate_anomalies(metrics)
            analysis_results['anomaly_detection'] = anomaly_result
            
            # Feature importance
            feature_importance = self.quality_analyzer.get_feature_importance()
            analysis_results['feature_importance'] = feature_importance
            
            # Historical pattern analysis if data provided
            if historical_data and len(historical_data) > 5:
                pattern_result = self.predictive_model.analyze_patterns(historical_data)
                analysis_results['pattern_analysis'] = pattern_result
                
                # Generate forecast if enough data
                if len(historical_data) > 10:
                    forecast_result = self.predictive_model.predict_trend(historical_data, periods=15)
                    analysis_results['forecast'] = {
                        'predictions': forecast_result,
                        'patterns': pattern_result
                    }
                
                # Detect time series anomalies
                ts_anomalies = self.anomaly_detector.detect_anomalies(historical_data)
                analysis_results['time_series_anomalies'] = ts_anomalies
            
            # Generate insights based on all analyses
            insights = self._generate_insights(analysis_results)
            analysis_results['insights'] = insights
            
            return {
                'success': True,
                'data': analysis_results,
                'timestamp': datetime.utcnow().isoformat()
            }
            
        except Exception as e:
            logger.error(f"Comprehensive analysis failed: {str(e)}")
            return {
                'success': False,
                'error': str(e)
            }
    
    def get_model_status(self):
        """Get status of all ML models"""
        try:
            status = {
                'quality_analyzer': {
                    'loaded': self.quality_analyzer.model is not None,
                    'model_type': 'RandomForestClassifier',
                    'last_trained': 'N/A'  # Could be enhanced to track training times
                },
                'anomaly_detector': {
                    'loaded': self.anomaly_detector.model is not None,
                    'model_type': 'IsolationForest',
                    'last_trained': 'N/A'
                },
                'predictive_model': {
                    'loaded': self.predictive_model.forecast_model is not None,
                    'model_type': 'RandomForestRegressor + LinearRegression',
                    'last_trained': 'N/A'
                }
            }
            
            return status
            
        except Exception as e:
            logger.error(f"Failed to get model status: {str(e)}")
            return {}
    
    def retrain_models(self):
        """Retrain all ML models"""
        try:
            results = {}
            
            # Retrain quality analyzer
            qa_result = self.quality_analyzer.train_model()
            results['quality_analyzer'] = qa_result
            
            # Retrain anomaly detector
            ad_result = self.anomaly_detector.train_model()
            results['anomaly_detector'] = ad_result
            
            # Retrain predictive model
            pm_result = self.predictive_model.train_models()
            results['predictive_model'] = pm_result
            
            all_success = all(results.values())
            
            return {
                'success': all_success,
                'results': results,
                'message': 'All models retrained successfully' if all_success else 'Some models failed to retrain'
            }
            
        except Exception as e:
            logger.error(f"Model retraining failed: {str(e)}")
            return {
                'success': False,
                'error': str(e)
            }
    
    def _generate_insights(self, analysis_results):
        """Generate actionable insights from analysis results"""
        insights = []
        
        try:
            # Quality-based insights
            quality_analysis = analysis_results.get('quality_analysis', {})
            if quality_analysis:
                score = quality_analysis.get('quality_score', 0)
                prediction = quality_analysis.get('prediction', '')
                confidence = quality_analysis.get('confidence', 0)
                
                if score >= 90:
                    insights.append({
                        'type': 'positive',
                        'message': f'Excellent quality score of {score}% indicates superior performance',
                        'confidence': 'high'
                    })
                elif score >= 80:
                    insights.append({
                        'type': 'positive',
                        'message': f'Good quality score of {score}% meets quality standards',
                        'confidence': 'high'
                    })
                elif score >= 70:
                    insights.append({
                        'type': 'warning',
                        'message': f'Quality score of {score}% is acceptable but could be improved',
                        'confidence': 'high'
                    })
                else:
                    insights.append({
                        'type': 'alert',
                        'message': f'Quality score of {score}% is below acceptable threshold',
                        'confidence': 'high'
                    })
            
            # Anomaly-based insights
            anomaly_detection = analysis_results.get('anomaly_detection', {})
            if anomaly_detection and anomaly_detection.get('is_anomaly'):
                severity = anomaly_detection.get('severity', 'medium')
                insights.append({
                    'type': 'warning' if severity == 'medium' else 'alert',
                    'message': f'{severity.title()} severity anomaly detected in quality metrics',
                    'confidence': 'high'
                })
            
            # Pattern-based insights
            pattern_analysis = analysis_results.get('pattern_analysis', {})
            if pattern_analysis and 'error' not in pattern_analysis:
                trend = pattern_analysis.get('trend_direction')
                stability = pattern_analysis.get('stability_score', 1)
                
                if trend == 'increasing':
                    insights.append({
                        'type': 'positive',
                        'message': 'Quality trend is improving over time',
                        'confidence': 'medium'
                    })
                elif trend == 'decreasing':
                    insights.append({
                        'type': 'warning',
                        'message': 'Quality trend is declining and needs attention',
                        'confidence': 'medium'
                    })
                
                if stability < 0.7:
                    insights.append({
                        'type': 'warning',
                        'message': f'Quality consistency is low (stability: {stability:.2f})',
                        'confidence': 'medium'
                    })
            
            # Feature importance insights
            feature_importance = analysis_results.get('feature_importance', {})
            if feature_importance:
                # Find most important feature
                most_important = max(feature_importance.items(), key=lambda x: x[1])
                if most_important[1] > 0.3:
                    insights.append({
                        'type': 'info',
                        'message': f'{most_important[0].title()} is the most critical factor affecting quality ({most_important[1]:.2f} importance)',
                        'confidence': 'medium'
                    })
            
            # Time series anomaly insights
            ts_anomalies = analysis_results.get('time_series_anomalies', {})
            if ts_anomalies and ts_anomalies.get('total_count', 0) > 0:
                count = ts_anomalies['total_count']
                insights.append({
                    'type': 'warning',
                    'message': f'{count} time series anomalies detected in historical data',
                    'confidence': 'medium'
                })
            
            # Forecast insights
            forecast = analysis_results.get('forecast', {})
            if forecast and 'predictions' in forecast:
                predictions = forecast['predictions']
                if predictions:
                    # Analyze forecast trend
                    start_score = predictions[0]['predicted_score']
                    end_score = predictions[-1]['predicted_score']
                    
                    if end_score > start_score + 5:
                        insights.append({
                            'type': 'positive',
                            'message': f'Quality forecast shows improvement from {start_score}% to {end_score}%',
                            'confidence': 'low'
                        })
                    elif end_score < start_score - 5:
                        insights.append({
                            'type': 'warning',
                            'message': f'Quality forecast shows decline from {start_score}% to {end_score}%',
                            'confidence': 'low'
                        })
            
            return insights
            
        except Exception as e:
            logger.error(f"Failed to generate insights: {str(e)}")
            return []
    
    def evaluate_all_models(self, test_data=None):
        """Evaluate performance of all models"""
        try:
            evaluation_results = {}
            
            # Evaluate quality analyzer
            qa_eval = self.quality_analyzer.evaluate_model(test_data)
            evaluation_results['quality_analyzer'] = qa_eval
            
            # Evaluate predictive model
            if test_data:
                pm_eval = self.predictive_model.evaluate_model_performance(test_data)
                evaluation_results['predictive_model'] = pm_eval
            
            return {
                'success': True,
                'evaluations': evaluation_results,
                'timestamp': datetime.utcnow().isoformat()
            }
            
        except Exception as e:
            logger.error(f"Model evaluation failed: {str(e)}")
            return {
                'success': False,
                'error': str(e)
            }