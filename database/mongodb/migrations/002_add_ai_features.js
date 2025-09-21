/**
 * AI Features Migration
 * Adds AI/ML specific collections and enhances existing schemas for machine learning capabilities
 */

const { MongoClient } = require('mongodb');

const MIGRATION_NAME = '002_add_ai_features';
const MIGRATION_VERSION = '1.1.0';

/**
 * Migration up - Apply AI features
 * @param {MongoClient} client - MongoDB client
 * @param {string} dbName - Database name
 */
async function up(client, dbName) {
  const db = client.db(dbName);
  console.log(`Running migration: ${MIGRATION_NAME}`);

  try {
    // 1. Create AI Models Collection
    console.log('Creating ai_models collection...');
    await db.createCollection('ai_models', {
      validator: {
        $jsonSchema: {
          bsonType: 'object',
          required: ['name', 'type', 'version', 'status', 'createdAt'],
          properties: {
            name: {
              bsonType: 'string',
              minLength: 2,
              maxLength: 100
            },
            type: {
              enum: ['quality_prediction', 'anomaly_detection', 'trend_analysis', 'risk_assessment', 'performance_optimization']
            },
            version: {
              bsonType: 'string',
              pattern: '^\\d+\\.\\d+\\.\\d+$'
            },
            status: {
              enum: ['training', 'active', 'deprecated', 'failed']
            },
            accuracy: {
              bsonType: ['number', 'null'],
              minimum: 0,
              maximum: 1
            }
          }
        }
      }
    });

    // Create AI models indexes
    await db.collection('ai_models').createIndex({ name: 1, version: 1 }, { unique: true });
    await db.collection('ai_models').createIndex({ type: 1, status: 1 });
    await db.collection('ai_models').createIndex({ accuracy: -1 });
    await db.collection('ai_models').createIndex({ createdAt: -1 });

    // 2. Create AI Training Data Collection
    console.log('Creating ai_training_data collection...');
    await db.createCollection('ai_training_data');
    await db.collection('ai_training_data').createIndex({ modelType: 1, department: 1 });
    await db.collection('ai_training_data').createIndex({ assessmentId: 1 });
    await db.collection('ai_training_data').createIndex({ createdAt: -1 });
    await db.collection('ai_training_data').createIndex({ isValidated: 1, quality: 1 });

    // 3. Create AI Predictions Collection
    console.log('Creating ai_predictions collection...');
    await db.createCollection('ai_predictions');
    await db.collection('ai_predictions').createIndex({ assessmentId: 1 });
    await db.collection('ai_predictions').createIndex({ modelId: 1, createdAt: -1 });
    await db.collection('ai_predictions').createIndex({ predictionType: 1, confidence: -1 });
    await db.collection('ai_predictions').createIndex({ department: 1, createdAt: -1 });

    // 4. Create Anomalies Collection
    console.log('Creating anomalies collection...');
    await db.createCollection('anomalies', {
      validator: {
        $jsonSchema: {
          bsonType: 'object',
          required: ['type', 'severity', 'entityId', 'detectedAt'],
          properties: {
            type: {
              enum: ['statistical', 'pattern', 'outlier', 'behavioral']
            },
            severity: {
              enum: ['low', 'medium', 'high', 'critical']
            },
            status: {
              enum: ['new', 'investigating', 'resolved', 'false_positive']
            }
          }
        }
      }
    });

    // Create anomalies indexes
    await db.collection('anomalies').createIndex({ entityId: 1, type: 1 });
    await db.collection('anomalies').createIndex({ severity: 1, status: 1 });
    await db.collection('anomalies').createIndex({ detectedAt: -1 });
    await db.collection('anomalies').createIndex({ department: 1, severity: 1 });

    // 5. Create ML Features Collection
    console.log('Creating ml_features collection...');
    await db.createCollection('ml_features');
    await db.collection('ml_features').createIndex({ name: 1 }, { unique: true });
    await db.collection('ml_features').createIndex({ category: 1, isActive: 1 });
    await db.collection('ml_features').createIndex({ importance: -1 });

    // 6. Create Model Performance Metrics Collection
    console.log('Creating model_performance collection...');
    await db.createCollection('model_performance');
    await db.collection('model_performance').createIndex({ modelId: 1, timestamp: -1 });
    await db.collection('model_performance').createIndex({ metricName: 1, value: -1 });

    // 7. Update assessments collection with AI analysis fields
    console.log('Adding AI analysis indexes to assessments...');
    await db.collection('assessments').createIndex({ 'aiAnalysis.processedAt': -1 });
    await db.collection('assessments').createIndex({ 'aiAnalysis.qualityPrediction.score': -1 });
    await db.collection('assessments').createIndex({ 'aiAnalysis.anomalies.severity': 1 });

    // 8. Update quality_metrics collection for ML configuration
    console.log('Adding ML configuration indexes to quality_metrics...');
    await db.collection('quality_metrics').createIndex({ 'mlConfig.enablePrediction': 1 });
    await db.collection('quality_metrics').createIndex({ 'mlConfig.modelType': 1 });

    // 9. Insert default AI models
    console.log('Inserting default AI models...');
    const defaultModels = [
      {
        name: 'Quality Score Predictor',
        description: 'Predicts quality scores based on historical data and assessment criteria',
        type: 'quality_prediction',
        version: '1.0.0',
        status: 'active',
        algorithm: 'random_forest',
        features: ['efficiency', 'reliability', 'performance', 'safety', 'usability'],
        hyperparameters: {
          n_estimators: 100,
          max_depth: 10,
          min_samples_split: 5
        },
        performance: {
          accuracy: 0.87,
          precision: 0.85,
          recall: 0.89,
          f1Score: 0.87
        },
        trainingData: {
          sampleCount: 5000,
          dateRange: {
            from: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000), // 1 year ago
            to: new Date()
          }
        },
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        name: 'Anomaly Detector',
        description: 'Detects anomalies in quality assessment data using statistical methods',
        type: 'anomaly_detection',
        version: '1.0.0',
        status: 'active',
        algorithm: 'isolation_forest',
        features: ['overallScore', 'completionTime', 'criteriaVariance'],
        hyperparameters: {
          contamination: 0.1,
          n_estimators: 100
        },
        performance: {
          accuracy: 0.92,
          precision: 0.78,
          recall: 0.85,
          f1Score: 0.81
        },
        thresholds: {
          low: 0.3,
          medium: 0.6,
          high: 0.8,
          critical: 0.9
        },
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        name: 'Trend Analyzer',
        description: 'Analyzes trends in quality metrics over time',
        type: 'trend_analysis',
        version: '1.0.0',
        status: 'active',
        algorithm: 'prophet',
        features: ['timeSeries', 'seasonality', 'holidays'],
        hyperparameters: {
          yearly_seasonality: true,
          weekly_seasonality: true,
          daily_seasonality: false
        },
        performance: {
          mape: 0.15, // Mean Absolute Percentage Error
          mae: 2.3,   // Mean Absolute Error
          rmse: 3.1   // Root Mean Square Error
        },
        predictionHorizon: '3months',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        name: 'Risk Assessor',
        description: 'Assesses risk levels based on quality patterns and external factors',
        type: 'risk_assessment',
        version: '1.0.0',
        status: 'active',
        algorithm: 'gradient_boosting',
        features: ['qualityScore', 'complianceLevel', 'historicalIncidents', 'departmentRisk'],
        hyperparameters: {
          learning_rate: 0.1,
          n_estimators: 150,
          max_depth: 8
        },
        performance: {
          accuracy: 0.83,
          precision: 0.81,
          recall: 0.86,
          f1Score: 0.83
        },
        riskCategories: {
          low: { threshold: 0.25, color: '#4caf50' },
          medium: { threshold: 0.5, color: '#ff9800' },
          high: { threshold: 0.75, color: '#f44336' },
          critical: { threshold: 1.0, color: '#d32f2f' }
        },
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];

    await db.collection('ai_models').insertMany(defaultModels);

    // 10. Insert default ML features
    console.log('Inserting default ML features...');
    const defaultFeatures = [
      {
        name: 'assessment_duration',
        description: 'Time taken to complete assessment',
        dataType: 'numeric',
        category: 'temporal',
        unit: 'minutes',
        extractionMethod: 'calculated',
        importance: 0.15,
        isActive: true,
        createdAt: new Date()
      },
      {
        name: 'criteria_variance',
        description: 'Variance in scores across assessment criteria',
        dataType: 'numeric',
        category: 'statistical',
        unit: 'variance',
        extractionMethod: 'calculated',
        importance: 0.12,
        isActive: true,
        createdAt: new Date()
      },
      {
        name: 'department_avg_score',
        description: 'Average score for assessments in same department',
        dataType: 'numeric',
        category: 'contextual',
        unit: 'score',
        extractionMethod: 'aggregated',
        importance: 0.20,
        isActive: true,
        createdAt: new Date()
      },
      {
        name: 'assessor_experience',
        description: 'Number of assessments completed by assessor',
        dataType: 'numeric',
        category: 'user',
        unit: 'count',
        extractionMethod: 'counted',
        importance: 0.08,
        isActive: true,
        createdAt: new Date()
      },
      {
        name: 'seasonal_factor',
        description: 'Seasonal influence on quality scores',
        dataType: 'categorical',
        category: 'temporal',
        unit: 'category',
        extractionMethod: 'derived',
        importance: 0.10,
        isActive: true,
        createdAt: new Date()
      }
    ];

    await db.collection('ml_features').insertMany(defaultFeatures);

    // 11. Create AI job queue collection
    console.log('Creating ai_job_queue collection...');
    await db.createCollection('ai_job_queue');
    await db.collection('ai_job_queue').createIndex({ status: 1, priority: -1, createdAt: 1 });
    await db.collection('ai_job_queue').createIndex({ jobType: 1, status: 1 });
    await db.collection('ai_job_queue').createIndex({ scheduledAt: 1 });

    // 12. Update quality_metrics with AI configuration
    console.log('Updating quality metrics with AI configuration...');
    await db.collection('quality_metrics').updateMany(
      { type: { $in: ['efficiency', 'reliability', 'performance'] } },
      {
        $set: {
          'mlConfig.enablePrediction': true,
          'mlConfig.enableAnomalyDetection': true,
          'mlConfig.modelType': 'regression',
          'mlConfig.features': ['historicalAverage', 'departmentComparison', 'seasonality'],
          'mlConfig.trainData.minSamples': 100,
          'mlConfig.trainData.timeRange': '6months'
        }
      }
    );

    // Create migration record
    console.log('Recording migration...');
    await db.collection('migrations').insertOne({
      name: MIGRATION_NAME,
      version: MIGRATION_VERSION,
      appliedAt: new Date(),
      description: 'Added AI/ML features including models, training data, predictions, and anomaly detection'
    });

    console.log(`Migration ${MIGRATION_NAME} completed successfully`);

  } catch (error) {
    console.error(`Error in migration ${MIGRATION_NAME}:`, error);
    throw error;
  }
}

/**
 * Migration down - Rollback AI features
 * @param {MongoClient} client - MongoDB client
 * @param {string} dbName - Database name
 */
async function down(client, dbName) {
  const db = client.db(dbName);
  console.log(`Rolling back migration: ${MIGRATION_NAME}`);

  try {
    // Remove AI-specific collections
    const aiCollections = [
      'ai_job_queue',
      'model_performance',
      'ml_features',
      'anomalies',
      'ai_predictions',
      'ai_training_data',
      'ai_models'
    ];

    for (const collection of aiCollections) {
      try {
        await db.collection(collection).drop();
        console.log(`Dropped collection: ${collection}`);
      } catch (error) {
        if (error.codeName !== 'NamespaceNotFound') {
          console.warn(`Warning dropping collection ${collection}:`, error.message);
        }
      }
    }

    // Remove AI-specific indexes from existing collections
    try {
      await db.collection('assessments').dropIndex('aiAnalysis.processedAt_-1');
      await db.collection('assessments').dropIndex('aiAnalysis.qualityPrediction.score_-1');
      await db.collection('assessments').dropIndex('aiAnalysis.anomalies.severity_1');
    } catch (error) {
      console.warn('Some AI indexes may not exist:', error.message);
    }

    try {
      await db.collection('quality_metrics').dropIndex('mlConfig.enablePrediction_1');
      await db.collection('quality_metrics').dropIndex('mlConfig.modelType_1');
    } catch (error) {
      console.warn('Some ML config indexes may not exist:', error.message);
    }

    // Remove ML configuration from quality metrics
    await db.collection('quality_metrics').updateMany(
      {},
      { $unset: { mlConfig: 1 } }
    );

    // Remove migration record
    await db.collection('migrations').deleteOne({ name: MIGRATION_NAME });

    console.log(`Migration ${MIGRATION_NAME} rolled back successfully`);

  } catch (error) {
    console.error(`Error rolling back migration ${MIGRATION_NAME}:`, error);
    throw error;
  }
}

module.exports = {
  up,
  down,
  name: MIGRATION_NAME,
  version: MIGRATION_VERSION
};