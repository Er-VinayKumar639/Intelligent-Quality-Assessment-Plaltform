const axios = require('axios');
const { logger, ServiceUnavailableError } = require('../middleware/errorHandler');

class PythonService {
  constructor() {
    this.baseURL = process.env.PYTHON_SERVICE_URL || 'http://localhost:5000';
    this.timeout = parseInt(process.env.PYTHON_SERVICE_TIMEOUT) || 30000;
    
    // Create axios instance with default config
    this.client = axios.create({
      baseURL: this.baseURL,
      timeout: this.timeout,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }
    });
    
    // Add request interceptor for logging
    this.client.interceptors.request.use(
      (config) => {
        logger.info(`Python Service Request: ${config.method?.toUpperCase()} ${config.url}`);
        return config;
      },
      (error) => {
        logger.error('Python Service Request Error:', error.message);
        return Promise.reject(error);
      }
    );
    
    // Add response interceptor for logging
    this.client.interceptors.response.use(
      (response) => {
        logger.info(`Python Service Response: ${response.status} ${response.config.url}`);
        return response;
      },
      (error) => {
        const message = error.response?.data?.error || error.message;
        logger.error(`Python Service Error: ${error.response?.status || 'NO_RESPONSE'} - ${message}`);
        return Promise.reject(error);
      }
    );
  }
  
  async healthCheck() {
    try {
      const response = await this.client.get('/api/health');
      return {
        success: true,
        status: response.data.status,
        data: response.data
      };
    } catch (error) {
      logger.error('Python service health check failed:', error.message);
      return {
        success: false,
        status: 'unhealthy',
        error: error.message
      };
    }
  }
  
  async predictQuality(metrics) {
    try {
      const response = await this.client.post('/api/ml/predict-quality', {
        metrics
      });
      
      return {
        success: true,
        data: response.data.data,
        timestamp: response.data.timestamp
      };
    } catch (error) {
      logger.error('Quality prediction failed:', error.message);
      return {
        success: false,
        error: this._extractErrorMessage(error)
      };
    }
  }
  
  async analyzeQuality(metrics, historicalData = []) {
    try {
      const response = await this.client.post('/api/ml/comprehensive-analysis', {
        metrics,
        historical_data: historicalData
      });
      
      return {
        success: true,
        data: response.data.data,
        timestamp: response.data.timestamp
      };
    } catch (error) {
      logger.error('Quality analysis failed:', error.message);
      return {
        success: false,
        error: this._extractErrorMessage(error)
      };
    }
  }
  
  async detectAnomalies(timeSeriesData) {
    try {
      if (!Array.isArray(timeSeriesData) || timeSeriesData.length < 5) {
        return {
          success: false,
          error: 'Insufficient data for anomaly detection (minimum 5 data points required)'
        };
      }
      
      const response = await this.client.post('/api/ml/detect-anomalies', {
        time_series: timeSeriesData
      });
      
      return {
        success: true,
        data: response.data.data,
        timestamp: response.data.timestamp
      };
    } catch (error) {
      logger.error('Anomaly detection failed:', error.message);
      return {
        success: false,
        error: this._extractErrorMessage(error)
      };
    }
  }
  
  async detectMultivariateAnomalies(metrics) {
    try {
      const response = await this.client.post('/api/ml/detect-multivariate-anomalies', {
        metrics
      });
      
      return {
        success: true,
        data: response.data.data,
        timestamp: response.data.timestamp
      };
    } catch (error) {
      logger.error('Multivariate anomaly detection failed:', error.message);
      return {
        success: false,
        error: this._extractErrorMessage(error)
      };
    }
  }
  
  async generateForecast(historicalData, periods = 30) {
    try {
      if (!Array.isArray(historicalData) || historicalData.length < 10) {
        return {
          success: false,
          error: 'Insufficient historical data for forecasting (minimum 10 data points required)'
        };
      }
      
      if (periods > 90) {
        return {
          success: false,
          error: 'Forecast period cannot exceed 90 days'
        };
      }
      
      const response = await this.client.post('/api/ml/forecast', {
        historical_data: historicalData,
        periods
      });
      
      return {
        success: true,
        data: response.data.data,
        timestamp: response.data.timestamp
      };
    } catch (error) {
      logger.error('Forecast generation failed:', error.message);
      return {
        success: false,
        error: this._extractErrorMessage(error)
      };
    }
  }
  
  async analyzePatterns(historicalData) {
    try {
      if (!Array.isArray(historicalData) || historicalData.length < 7) {
        return {
          success: false,
          error: 'Insufficient data for pattern analysis (minimum 7 data points required)'
        };
      }
      
      const response = await this.client.post('/api/ml/analyze-patterns', {
        historical_data: historicalData
      });
      
      return {
        success: true,
        data: response.data.data,
        timestamp: response.data.timestamp
      };
    } catch (error) {
      logger.error('Pattern analysis failed:', error.message);
      return {
        success: false,
        error: this._extractErrorMessage(error)
      };
    }
  }
  
  async comprehensiveAnalysis(params) {
    try {
      const { metrics, historical_data = [] } = params;
      
      if (!metrics || Object.keys(metrics).length === 0) {
        return {
          success: false,
          error: 'Metrics data is required for comprehensive analysis'
        };
      }
      
      const response = await this.client.post('/api/ml/comprehensive-analysis', {
        metrics,
        historical_data
      });
      
      return {
        success: true,
        data: response.data.data,
        timestamp: response.data.timestamp
      };
    } catch (error) {
      logger.error('Comprehensive analysis failed:', error.message);
      return {
        success: false,
        error: this._extractErrorMessage(error)
      };
    }
  }
  
  async getModelStatus() {
    try {
      const response = await this.client.get('/api/ml/model-status');
      
      return {
        success: true,
        data: response.data.data,
        timestamp: response.data.timestamp
      };
    } catch (error) {
      logger.error('Get model status failed:', error.message);
      return {
        success: false,
        error: this._extractErrorMessage(error)
      };
    }
  }
  
  async retrainModels() {
    try {
      const response = await this.client.post('/api/ml/retrain-models', {});
      
      return {
        success: true,
        data: response.data,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      logger.error('Model retraining failed:', error.message);
      return {
        success: false,
        error: this._extractErrorMessage(error)
      };
    }
  }
  
  async createAssessment(assessmentData) {
    try {
      const response = await this.client.post('/api/assessments', assessmentData);
      
      return {
        success: true,
        data: response.data.data,
        message: response.data.message
      };
    } catch (error) {
      logger.error('Assessment creation failed:', error.message);
      return {
        success: false,
        error: this._extractErrorMessage(error)
      };
    }
  }
  
  async analyzeAssessment(assessmentId, metrics) {
    try {
      const response = await this.client.post(`/api/assessments/${assessmentId}/analyze`, {
        metrics
      });
      
      return {
        success: true,
        data: response.data.data,
        message: response.data.message
      };
    } catch (error) {
      logger.error('Assessment analysis failed:', error.message);
      return {
        success: false,
        error: this._extractErrorMessage(error)
      };
    }
  }
  
  async generateReport(params) {
    try {
      const response = await this.client.post('/api/reports/generate', params);
      
      return {
        success: true,
        data: response.data.data,
        timestamp: response.data.timestamp
      };
    } catch (error) {
      logger.error('Report generation failed:', error.message);
      return {
        success: false,
        error: this._extractErrorMessage(error)
      };
    }
  }
  
  async exportData(format = 'json', filters = {}) {
    try {
      const response = await this.client.get('/api/export', {
        params: {
          format,
          ...filters
        }
      });
      
      return {
        success: true,
        data: response.data.data,
        format: response.data.format,
        filename: response.data.filename
      };
    } catch (error) {
      logger.error('Data export failed:', error.message);
      return {
        success: false,
        error: this._extractErrorMessage(error)
      };
    }
  }
  
  async getDataQuality() {
    try {
      const response = await this.client.get('/api/data-quality');
      
      return {
        success: true,
        data: response.data.data,
        timestamp: response.data.timestamp
      };
    } catch (error) {
      logger.error('Get data quality failed:', error.message);
      return {
        success: false,
        error: this._extractErrorMessage(error)
      };
    }
  }
  
  // Batch processing methods
  async processBatchAnalysis(batchData) {
    try {
      const response = await this.client.post('/api/ml/batch-analysis', {
        batch_data: batchData
      });
      
      return {
        success: true,
        data: response.data.data,
        processed_count: response.data.processed_count,
        timestamp: response.data.timestamp
      };
    } catch (error) {
      logger.error('Batch analysis failed:', error.message);
      return {
        success: false,
        error: this._extractErrorMessage(error)
      };
    }
  }
  
  // Utility methods
  async testConnection() {
    try {
      const response = await this.client.get('/api/health', {
        timeout: 5000
      });
      
      return response.status === 200;
    } catch (error) {
      logger.warn('Python service connection test failed:', error.message);
      return false;
    }
  }
  
  _extractErrorMessage(error) {
    if (error.response?.data?.error) {
      return error.response.data.error;
    }
    
    if (error.response?.data?.message) {
      return error.response.data.message;
    }
    
    if (error.code === 'ECONNREFUSED') {
      return 'Python service is not available. Please check if the service is running.';
    }
    
    if (error.code === 'ENOTFOUND') {
      return 'Python service host not found. Please check the service URL configuration.';
    }
    
    if (error.code === 'ECONNRESET') {
      return 'Connection to Python service was reset. Please try again.';
    }
    
    if (error.code === 'ETIMEDOUT') {
      return 'Request to Python service timed out. Please try again.';
    }
    
    return error.message || 'Unknown error occurred while communicating with Python service';
  }
  
  // Configuration management
  updateConfig(config) {
    if (config.baseURL) {
      this.baseURL = config.baseURL;
      this.client.defaults.baseURL = config.baseURL;
    }
    
    if (config.timeout) {
      this.timeout = config.timeout;
      this.client.defaults.timeout = config.timeout;
    }
    
    logger.info('Python service configuration updated:', {
      baseURL: this.baseURL,
      timeout: this.timeout
    });
  }
  
  getConfig() {
    return {
      baseURL: this.baseURL,
      timeout: this.timeout
    };
  }
  
  // Health monitoring
  async isHealthy() {
    try {
      const health = await this.healthCheck();
      return health.success && health.status === 'healthy';
    } catch (error) {
      return false;
    }
  }
  
  // Connection pool management
  async warmUp() {
    try {
      logger.info('Warming up Python service connection...');
      const isConnected = await this.testConnection();
      
      if (isConnected) {
        logger.info('Python service connection warmed up successfully');
      } else {
        logger.warn('Python service connection warm-up failed');
      }
      
      return isConnected;
    } catch (error) {
      logger.error('Python service warm-up error:', error.message);
      return false;
    }
  }
}

// Create singleton instance
const pythonService = new PythonService();

// Export both the class and instance
module.exports = pythonService;
module.exports.PythonService = PythonService;