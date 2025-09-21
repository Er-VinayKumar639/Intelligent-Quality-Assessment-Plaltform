"""
Test Suite for Quality Analyzer Python Service
Comprehensive tests for ML models, data processing, and API endpoints
"""

import pytest
import numpy as np
import pandas as pd
import json
import asyncio
from datetime import datetime, timedelta
from unittest.mock import Mock, patch, MagicMock
from fastapi.testclient import TestClient
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, precision_score, recall_score

# Import the main application and components
from app.main import app
from app.models.quality_predictor import QualityPredictor
from app.models.anomaly_detector import AnomalyDetector
from app.models.trend_analyzer import TrendAnalyzer
from app.services.data_processor import DataProcessor
from app.services.model_trainer import ModelTrainer
from app.utils.feature_extractor import FeatureExtractor
from app.utils.data_validator import DataValidator

# Test client
client = TestClient(app)

class TestQualityPredictor:
    """Test cases for Quality Prediction Model"""
    
    def setup_method(self):
        """Setup test data and model instance"""
        self.predictor = QualityPredictor()
        self.sample_data = self.generate_sample_training_data()
        
    def generate_sample_training_data(self):
        """Generate realistic sample data for testing"""
        np.random.seed(42)
        n_samples = 1000
        
        # Generate features
        efficiency = np.random.beta(8, 2, n_samples)  # Skewed towards high values
        reliability = np.random.beta(9, 1.5, n_samples)
        performance = np.random.beta(7, 3, n_samples)
        safety = np.random.beta(15, 1, n_samples)  # Very high values typically
        usability = np.random.beta(6, 4, n_samples)
        
        # Department encoding
        departments = ['Manufacturing', 'Quality Control', 'Operations', 'Engineering']
        dept_encoded = np.random.choice(range(len(departments)), n_samples)
        
        # Assessment type encoding
        assessment_types = ['product', 'process', 'service', 'compliance']
        type_encoded = np.random.choice(range(len(assessment_types)), n_samples)
        
        # Calculate quality score with some noise
        quality_score = (
            0.25 * efficiency * 100 +
            0.25 * reliability * 100 +
            0.20 * performance * 100 +
            0.20 * safety * 100 +
            0.10 * usability * 100 +
            np.random.normal(0, 5, n_samples)  # Add noise
        )
        
        # Ensure scores are within valid range
        quality_score = np.clip(quality_score, 0, 100)
        
        return pd.DataFrame({
            'efficiency': efficiency,
            'reliability': reliability,
            'performance': performance,
            'safety': safety,
            'usability': usability,
            'department': dept_encoded,
            'assessment_type': type_encoded,
            'quality_score': quality_score
        })

    def test_model_training(self):
        """Test model training process"""
        X = self.sample_data.drop('quality_score', axis=1)
        y = self.sample_data['quality_score']
        
        X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
        
        # Train the model
        self.predictor.train(X_train, y_train)
        
        # Make predictions
        predictions = self.predictor.predict(X_test)
        
        # Validate predictions
        assert len(predictions) == len(y_test)
        assert all(0 <= pred <= 100 for pred in predictions)
        
        # Check model performance
        mae = np.mean(np.abs(predictions - y_test))
        assert mae < 10.0, f"Mean Absolute Error too high: {mae}"

    def test_prediction_with_confidence(self):
        """Test prediction with confidence intervals"""
        # Train model first
        X = self.sample_data.drop('quality_score', axis=1)
        y = self.sample_data['quality_score']
        self.predictor.train(X, y)
        
        # Test single prediction
        sample_input = X.iloc[0:1]
        prediction, confidence = self.predictor.predict_with_confidence(sample_input)
        
        assert 0 <= prediction <= 100
        assert 0 <= confidence <= 1
        assert isinstance(prediction, (int, float))
        assert isinstance(confidence, (int, float))

    def test_feature_importance(self):
        """Test feature importance extraction"""
        X = self.sample_data.drop('quality_score', axis=1)
        y = self.sample_data['quality_score']
        self.predictor.train(X, y)
        
        importance = self.predictor.get_feature_importance()
        
        assert len(importance) == len(X.columns)
        assert all(imp >= 0 for imp in importance.values())
        assert abs(sum(importance.values()) - 1.0) < 0.01  # Should sum to ~1

    def test_model_persistence(self, tmp_path):
        """Test model saving and loading"""
        X = self.sample_data.drop('quality_score', axis=1)
        y = self.sample_data['quality_score']
        self.predictor.train(X, y)
        
        # Save model
        model_path = tmp_path / "test_model.pkl"
        self.predictor.save_model(str(model_path))
        
        # Load model
        new_predictor = QualityPredictor()
        new_predictor.load_model(str(model_path))
        
        # Test predictions are consistent
        sample_input = X.iloc[0:5]
        original_pred = self.predictor.predict(sample_input)
        loaded_pred = new_predictor.predict(sample_input)
        
        np.testing.assert_array_almost_equal(original_pred, loaded_pred, decimal=5)


class TestAnomalyDetector:
    """Test cases for Anomaly Detection Model"""
    
    def setup_method(self):
        """Setup test data and detector instance"""
        self.detector = AnomalyDetector()
        self.normal_data = self.generate_normal_data()
        self.anomaly_data = self.generate_anomaly_data()
        
    def generate_normal_data(self):
        """Generate normal assessment data"""
        np.random.seed(42)
        n_samples = 800
        
        # Normal distributions for quality metrics
        return pd.DataFrame({
            'efficiency': np.random.normal(0.8, 0.1, n_samples),
            'reliability': np.random.normal(0.85, 0.08, n_samples),
            'performance': np.random.normal(0.82, 0.09, n_samples),
            'safety': np.random.normal(0.9, 0.05, n_samples),
            'usability': np.random.normal(0.75, 0.12, n_samples),
            'overall_score': np.random.normal(82, 8, n_samples)
        })
    
    def generate_anomaly_data(self):
        """Generate anomalous assessment data"""
        np.random.seed(123)
        n_samples = 50
        
        # Anomalous data with extreme values
        return pd.DataFrame({
            'efficiency': np.random.choice([0.1, 0.2, 1.0], n_samples),  # Extreme values
            'reliability': np.random.choice([0.05, 0.3, 0.98], n_samples),
            'performance': np.random.choice([0.1, 0.25, 0.95], n_samples),
            'safety': np.random.choice([0.2, 0.4, 1.0], n_samples),
            'usability': np.random.choice([0.05, 0.3, 0.9], n_samples),
            'overall_score': np.random.choice([15, 25, 98], n_samples)
        })

    def test_anomaly_detection_training(self):
        """Test anomaly detector training"""
        self.detector.fit(self.normal_data)
        
        # Check if model is trained
        assert hasattr(self.detector, 'model')
        assert self.detector.model is not None

    def test_anomaly_detection(self):
        """Test anomaly detection on mixed data"""
        # Train on normal data
        self.detector.fit(self.normal_data)
        
        # Combine normal and anomalous data
        test_data = pd.concat([
            self.normal_data.iloc[:100],  # 100 normal samples
            self.anomaly_data.iloc[:20]   # 20 anomalous samples
        ], ignore_index=True)
        
        # Detect anomalies
        anomaly_scores = self.detector.detect(test_data)
        anomaly_labels = self.detector.predict(test_data)
        
        # Validate results
        assert len(anomaly_scores) == len(test_data)
        assert len(anomaly_labels) == len(test_data)
        assert all(label in [-1, 1] for label in anomaly_labels)  # -1 for anomaly, 1 for normal
        
        # Check that some anomalies are detected in the anomalous portion
        anomalous_portion_labels = anomaly_labels[100:]  # Last 20 samples
        anomaly_detection_rate = sum(1 for label in anomalous_portion_labels if label == -1) / len(anomalous_portion_labels)
        assert anomaly_detection_rate > 0.3, f"Detection rate too low: {anomaly_detection_rate}"

    def test_anomaly_severity_classification(self):
        """Test anomaly severity classification"""
        self.detector.fit(self.normal_data)
        
        anomaly_scores = self.detector.detect(self.anomaly_data)
        severities = self.detector.classify_severity(anomaly_scores)
        
        assert len(severities) == len(self.anomaly_data)
        assert all(severity in ['low', 'medium', 'high', 'critical'] for severity in severities)


class TestTrendAnalyzer:
    """Test cases for Trend Analysis Model"""
    
    def setup_method(self):
        """Setup test data and analyzer instance"""
        self.analyzer = TrendAnalyzer()
        self.time_series_data = self.generate_time_series_data()
        
    def generate_time_series_data(self):
        """Generate time series data for testing"""
        dates = pd.date_range('2022-01-01', '2024-01-01', freq='D')
        n_points = len(dates)
        
        # Generate trend with seasonality and noise
        trend = np.linspace(75, 85, n_points)  # Upward trend
        seasonality = 5 * np.sin(2 * np.pi * np.arange(n_points) / 365.25)  # Yearly seasonality
        weekly_pattern = 2 * np.sin(2 * np.pi * np.arange(n_points) / 7)  # Weekly pattern
        noise = np.random.normal(0, 2, n_points)
        
        quality_scores = trend + seasonality + weekly_pattern + noise
        quality_scores = np.clip(quality_scores, 0, 100)
        
        return pd.DataFrame({
            'date': dates,
            'quality_score': quality_scores,
            'department': np.random.choice(['Manufacturing', 'Operations', 'Quality Control'], n_points),
            'assessment_count': np.random.poisson(5, n_points)
        })

    def test_trend_detection(self):
        """Test trend detection in time series"""
        trend_info = self.analyzer.detect_trend(
            self.time_series_data['date'], 
            self.time_series_data['quality_score']
        )
        
        assert 'direction' in trend_info
        assert 'strength' in trend_info
        assert 'significance' in trend_info
        assert trend_info['direction'] in ['upward', 'downward', 'stable']
        assert 0 <= trend_info['strength'] <= 1
        assert isinstance(trend_info['significance'], bool)

    def test_seasonality_detection(self):
        """Test seasonality detection"""
        seasonality_info = self.analyzer.detect_seasonality(
            self.time_series_data['date'], 
            self.time_series_data['quality_score']
        )
        
        assert 'has_seasonality' in seasonality_info
        assert 'seasonal_periods' in seasonality_info
        assert isinstance(seasonality_info['has_seasonality'], bool)

    def test_forecasting(self):
        """Test quality score forecasting"""
        # Use first 90% of data for training
        split_point = int(len(self.time_series_data) * 0.9)
        train_data = self.time_series_data.iloc[:split_point]
        
        # Fit the model
        self.analyzer.fit(train_data['date'], train_data['quality_score'])
        
        # Make forecast
        forecast_days = 30
        forecast = self.analyzer.forecast(forecast_days)
        
        assert len(forecast) == forecast_days
        assert all(0 <= score <= 100 for score in forecast)

    def test_change_point_detection(self):
        """Test change point detection"""
        # Add artificial change point
        modified_data = self.time_series_data.copy()
        change_point = len(modified_data) // 2
        modified_data.loc[change_point:, 'quality_score'] += 10
        
        change_points = self.analyzer.detect_change_points(
            modified_data['date'], 
            modified_data['quality_score']
        )
        
        assert isinstance(change_points, list)
        # Should detect at least one change point
        assert len(change_points) > 0


class TestDataProcessor:
    """Test cases for Data Processing Service"""
    
    def setup_method(self):
        """Setup test data and processor instance"""
        self.processor = DataProcessor()
        self.raw_assessment_data = self.generate_raw_assessment_data()
        
    def generate_raw_assessment_data(self):
        """Generate raw assessment data with various issues"""
        return [
            {
                'id': 'assessment_1',
                'title': 'Product Quality Check',
                'metrics': {
                    'efficiency': 0.85,
                    'reliability': 0.92,
                    'performance': None,  # Missing value
                    'safety': 0.95,
                    'usability': 0.78
                },
                'overall_score': 87,
                'department': 'Manufacturing',
                'created_at': '2024-01-15T10:30:00Z'
            },
            {
                'id': 'assessment_2',
                'title': 'Process Evaluation',
                'metrics': {
                    'efficiency': 1.2,  # Invalid value (>1)
                    'reliability': 0.88,
                    'performance': 0.91,
                    'safety': 0.93,
                    'usability': 0.82
                },
                'overall_score': 89,
                'department': 'Operations',
                'created_at': '2024-01-16T14:15:00Z'
            },
            {
                'id': 'assessment_3',
                'title': '',  # Empty title
                'metrics': {
                    'efficiency': 0.79,
                    'reliability': 0.85,
                    'performance': 0.88,
                    'safety': 0.91,
                    'usability': 0.75
                },
                'overall_score': 84,
                'department': 'Quality Control',
                'created_at': 'invalid_date'  # Invalid date format
            }
        ]

    def test_data_cleaning(self):
        """Test data cleaning functionality"""
        cleaned_data = self.processor.clean_data(self.raw_assessment_data)
        
        # Check that data is cleaned
        assert len(cleaned_data) > 0
        
        for record in cleaned_data:
            # Check that invalid values are handled
            if record['id'] == 'assessment_2':
                assert record['metrics']['efficiency'] <= 1.0  # Should be capped or corrected
            
            # Check that missing values are handled
            if record['id'] == 'assessment_1':
                assert record['metrics']['performance'] is not None  # Should be imputed
            
            # Check that empty titles are handled
            if record['id'] == 'assessment_3':
                assert record['title'] != ''  # Should have default or be removed

    def test_feature_extraction(self):
        """Test feature extraction from raw data"""
        features = self.processor.extract_features(self.raw_assessment_data)
        
        assert isinstance(features, pd.DataFrame)
        assert len(features) > 0
        
        # Check that expected columns exist
        expected_columns = ['efficiency', 'reliability', 'performance', 'safety', 'usability']
        for col in expected_columns:
            assert col in features.columns

    def test_data_validation(self):
        """Test data validation"""
        validator = DataValidator()
        
        for record in self.raw_assessment_data:
            validation_result = validator.validate_assessment(record)
            
            assert 'is_valid' in validation_result
            assert 'errors' in validation_result
            assert isinstance(validation_result['is_valid'], bool)
            assert isinstance(validation_result['errors'], list)

    def test_data_aggregation(self):
        """Test data aggregation by department"""
        df = pd.DataFrame(self.raw_assessment_data)
        
        # Clean metrics data first
        for i, record in enumerate(df.to_dict('records')):
            metrics = record['metrics']
            if metrics.get('efficiency', 0) > 1:
                df.loc[i, 'metrics'] = {**metrics, 'efficiency': 1.0}
        
        aggregated = self.processor.aggregate_by_department(df)
        
        assert isinstance(aggregated, dict)
        assert len(aggregated) > 0
        
        for dept, stats in aggregated.items():
            assert 'count' in stats
            assert 'avg_score' in stats
            assert stats['count'] > 0


class TestAPIEndpoints:
    """Test cases for FastAPI endpoints"""
    
    def test_health_check(self):
        """Test health check endpoint"""
        response = client.get("/health")
        assert response.status_code == 200
        assert response.json()["status"] == "healthy"

    def test_predict_quality_endpoint(self):
        """Test quality prediction endpoint"""
        test_data = {
            "features": {
                "efficiency": 0.85,
                "reliability": 0.92,
                "performance": 0.88,
                "safety": 0.95,
                "usability": 0.78,
                "department": "Manufacturing",
                "assessment_type": "product"
            }
        }
        
        response = client.post("/predict/quality", json=test_data)
        assert response.status_code == 200
        
        result = response.json()
        assert "prediction" in result
        assert "confidence" in result
        assert 0 <= result["prediction"] <= 100
        assert 0 <= result["confidence"] <= 1

    def test_detect_anomalies_endpoint(self):
        """Test anomaly detection endpoint"""
        test_data = {
            "assessments": [
                {
                    "efficiency": 0.85,
                    "reliability": 0.92,
                    "performance": 0.88,
                    "safety": 0.95,
                    "usability": 0.78,
                    "overall_score": 87
                },
                {
                    "efficiency": 0.1,  # Anomalous
                    "reliability": 0.2,  # Anomalous
                    "performance": 0.15,  # Anomalous
                    "safety": 0.3,
                    "usability": 0.25,
                    "overall_score": 20
                }
            ]
        }
        
        response = client.post("/detect/anomalies", json=test_data)
        assert response.status_code == 200
        
        result = response.json()
        assert "anomalies" in result
        assert len(result["anomalies"]) == 2
        assert all("is_anomaly" in anomaly for anomaly in result["anomalies"])

    def test_analyze_trends_endpoint(self):
        """Test trend analysis endpoint"""
        # Generate test time series data
        dates = pd.date_range('2023-01-01', '2024-01-01', freq='D')
        test_data = {
            "time_series": [
                {
                    "date": date.isoformat(),
                    "quality_score": 80 + 5 * np.sin(2 * np.pi * i / 365) + np.random.normal(0, 2)
                }
                for i, date in enumerate(dates)
            ]
        }
        
        response = client.post("/analyze/trends", json=test_data)
        assert response.status_code == 200
        
        result = response.json()
        assert "trend_info" in result
        assert "seasonality_info" in result
        assert "forecast" in result

    @patch('app.services.model_trainer.ModelTrainer')
    def test_retrain_model_endpoint(self, mock_trainer):
        """Test model retraining endpoint"""
        mock_trainer_instance = Mock()
        mock_trainer.return_value = mock_trainer_instance
        mock_trainer_instance.retrain.return_value = {"status": "success", "metrics": {"accuracy": 0.95}}
        
        test_data = {
            "model_type": "quality_prediction",
            "training_data_filter": {
                "start_date": "2023-01-01",
                "end_date": "2024-01-01"
            }
        }
        
        response = client.post("/models/retrain", json=test_data)
        assert response.status_code == 200
        
        result = response.json()
        assert result["status"] == "success"

    def test_model_performance_endpoint(self):
        """Test model performance metrics endpoint"""
        response = client.get("/models/performance/quality_prediction")
        assert response.status_code == 200
        
        result = response.json()
        assert "model_name" in result
        assert "metrics" in result
        assert "last_updated" in result


@pytest.mark.asyncio
class TestAsyncOperations:
    """Test cases for asynchronous operations"""
    
    async def test_batch_processing(self):
        """Test batch processing of assessments"""
        from app.services.batch_processor import BatchProcessor
        
        processor = BatchProcessor()
        
        # Mock batch of assessments
        batch_data = [
            {"id": f"assessment_{i}", "metrics": {"efficiency": 0.8, "reliability": 0.9}}
            for i in range(100)
        ]
        
        results = await processor.process_batch(batch_data)
        
        assert len(results) == 100
        assert all("prediction" in result for result in results)

    async def test_real_time_analysis(self):
        """Test real-time analysis streaming"""
        from app.services.real_time_analyzer import RealTimeAnalyzer
        
        analyzer = RealTimeAnalyzer()
        
        # Mock streaming data
        async def mock_data_stream():
            for i in range(10):
                yield {"timestamp": datetime.now(), "quality_score": 80 + i}
                await asyncio.sleep(0.01)
        
        results = []
        async for analysis in analyzer.analyze_stream(mock_data_stream()):
            results.append(analysis)
        
        assert len(results) == 10
        assert all("analysis" in result for result in results)


if __name__ == "__main__":
    # Run tests with pytest
    pytest.main([__file__, "-v", "--tb=short", "--cov=app", "--cov-report=html"])