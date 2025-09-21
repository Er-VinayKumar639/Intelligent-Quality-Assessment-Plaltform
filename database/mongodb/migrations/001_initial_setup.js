/**
 * Initial Database Setup Migration
 * Creates collections, indexes, and initial data for the Quality Assessment Platform
 */

const { MongoClient } = require('mongodb');

const MIGRATION_NAME = '001_initial_setup';
const MIGRATION_VERSION = '1.0.0';

/**
 * Migration up - Apply changes
 * @param {MongoClient} client - MongoDB client
 * @param {string} dbName - Database name
 */
async function up(client, dbName) {
  const db = client.db(dbName);
  console.log(`Running migration: ${MIGRATION_NAME}`);

  try {
    // Create collections with validation schemas
    
    // 1. Users Collection
    console.log('Creating users collection...');
    await db.createCollection('users', {
      validator: {
        $jsonSchema: {
          bsonType: 'object',
          required: ['email', 'password', 'name', 'role', 'department', 'isActive', 'createdAt'],
          properties: {
            email: {
              bsonType: 'string',
              pattern: '^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$',
              description: 'Must be a valid email address'
            },
            password: {
              bsonType: 'string',
              minLength: 60,
              maxLength: 60,
              description: 'Must be a hashed password (bcrypt)'
            },
            name: {
              bsonType: 'string',
              minLength: 2,
              maxLength: 100
            },
            role: {
              enum: ['admin', 'manager', 'analyst', 'user']
            },
            department: {
              enum: [
                'Manufacturing',
                'Quality Control',
                'Customer Service',
                'Research & Development',
                'Supply Chain',
                'Compliance',
                'Engineering',
                'Operations',
                'Administration'
              ]
            },
            isActive: {
              bsonType: 'bool'
            }
          }
        }
      }
    });

    // Create users indexes
    await db.collection('users').createIndex({ email: 1 }, { unique: true });
    await db.collection('users').createIndex({ role: 1, department: 1 });
    await db.collection('users').createIndex({ isActive: 1, role: 1 });
    await db.collection('users').createIndex({ department: 1, isActive: 1 });
    await db.collection('users').createIndex({ createdAt: -1 });
    await db.collection('users').createIndex({ lastActiveAt: -1 });
    await db.collection('users').createIndex({ 'security.lastLogin': -1 });
    await db.collection('users').createIndex(
      { name: 'text', email: 'text', position: 'text' },
      { name: 'users_text_search' }
    );

    // 2. Assessments Collection
    console.log('Creating assessments collection...');
    await db.createCollection('assessments', {
      validator: {
        $jsonSchema: {
          bsonType: 'object',
          required: ['title', 'type', 'department', 'status', 'createdBy', 'createdAt'],
          properties: {
            title: {
              bsonType: 'string',
              minLength: 3,
              maxLength: 200
            },
            type: {
              enum: ['product', 'process', 'service', 'compliance']
            },
            department: {
              enum: [
                'Manufacturing',
                'Quality Control',
                'Customer Service',
                'Research & Development',
                'Supply Chain',
                'Compliance',
                'Engineering',
                'Operations'
              ]
            },
            status: {
              enum: ['draft', 'scheduled', 'in_progress', 'completed', 'cancelled', 'analyzed']
            },
            overallScore: {
              bsonType: ['number', 'null'],
              minimum: 0,
              maximum: 100
            }
          }
        }
      }
    });

    // Create assessments indexes
    await db.collection('assessments').createIndex({ createdBy: 1 });
    await db.collection('assessments').createIndex({ department: 1, status: 1 });
    await db.collection('assessments').createIndex({ type: 1, createdAt: -1 });
    await db.collection('assessments').createIndex({ status: 1, dueDate: 1 });
    await db.collection('assessments').createIndex({ tags: 1 });
    await db.collection('assessments').createIndex({ overallScore: -1 });
    await db.collection('assessments').createIndex({ createdAt: -1 });
    await db.collection('assessments').createIndex({ assignedTo: 1, status: 1 });
    await db.collection('assessments').createIndex(
      { title: 'text', description: 'text', tags: 'text' },
      { name: 'assessments_text_search' }
    );

    // 3. Quality Metrics Collection
    console.log('Creating quality_metrics collection...');
    await db.createCollection('quality_metrics', {
      validator: {
        $jsonSchema: {
          bsonType: 'object',
          required: ['name', 'type', 'department', 'isActive', 'createdAt'],
          properties: {
            name: {
              bsonType: 'string',
              minLength: 2,
              maxLength: 100
            },
            type: {
              enum: ['efficiency', 'reliability', 'performance', 'safety', 'usability', 'custom']
            },
            department: {
              enum: [
                'Manufacturing',
                'Quality Control',
                'Customer Service',
                'Research & Development',
                'Supply Chain',
                'Compliance',
                'Engineering',
                'Operations',
                'All'
              ]
            },
            weight: {
              bsonType: ['number', 'null'],
              minimum: 0,
              maximum: 1
            },
            isActive: {
              bsonType: 'bool'
            }
          }
        }
      }
    });

    // Create quality metrics indexes
    await db.collection('quality_metrics').createIndex({ name: 1 }, { unique: true });
    await db.collection('quality_metrics').createIndex({ type: 1, department: 1 });
    await db.collection('quality_metrics').createIndex({ isActive: 1, department: 1 });
    await db.collection('quality_metrics').createIndex({ weight: -1 });
    await db.collection('quality_metrics').createIndex({ tags: 1 });
    await db.collection('quality_metrics').createIndex({ createdAt: -1 });
    await db.collection('quality_metrics').createIndex(
      { name: 'text', description: 'text', tags: 'text' },
      { name: 'metrics_text_search' }
    );

    // 4. Additional Collections
    console.log('Creating additional collections...');

    // Notifications Collection
    await db.createCollection('notifications');
    await db.collection('notifications').createIndex({ userId: 1, read: 1 });
    await db.collection('notifications').createIndex({ type: 1, createdAt: -1 });
    await db.collection('notifications').createIndex({ createdAt: -1 });

    // Audit Log Collection
    await db.createCollection('audit_logs');
    await db.collection('audit_logs').createIndex({ entityType: 1, entityId: 1 });
    await db.collection('audit_logs').createIndex({ userId: 1, timestamp: -1 });
    await db.collection('audit_logs').createIndex({ timestamp: -1 });

    // Sessions Collection (for user sessions)
    await db.createCollection('sessions');
    await db.collection('sessions').createIndex({ userId: 1 });
    await db.collection('sessions').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });

    // Reports Collection
    await db.createCollection('reports');
    await db.collection('reports').createIndex({ createdBy: 1, type: 1 });
    await db.collection('reports').createIndex({ department: 1, createdAt: -1 });

    // File Uploads Collection
    await db.createCollection('file_uploads');
    await db.collection('file_uploads').createIndex({ filename: 1 }, { unique: true });
    await db.collection('file_uploads').createIndex({ uploadedBy: 1, uploadedAt: -1 });

    // Insert default quality metrics
    console.log('Inserting default quality metrics...');
    const defaultMetrics = [
      {
        name: 'Efficiency',
        description: 'Measures how efficiently processes are executed',
        type: 'efficiency',
        department: 'All',
        unit: '%',
        dataType: 'percentage',
        weight: 0.25,
        scale: {
          min: 0,
          max: 100,
          optimal: 95,
          direction: 'higher_better'
        },
        benchmarks: {
          excellent: { min: 90, max: 100 },
          good: { min: 80, max: 89 },
          fair: { min: 70, max: 79 },
          poor: { min: 0, max: 69 }
        },
        isActive: true,
        isRequired: true,
        validationRules: { required: true, min: 0, max: 100 },
        displaySettings: {
          chartType: 'gauge',
          color: '#4caf50',
          icon: 'Speed',
          format: 'percentage'
        },
        createdAt: new Date(),
        version: 1
      },
      {
        name: 'Reliability',
        description: 'Measures consistency and dependability of processes',
        type: 'reliability',
        department: 'All',
        unit: '%',
        dataType: 'percentage',
        weight: 0.25,
        scale: {
          min: 0,
          max: 100,
          optimal: 98,
          direction: 'higher_better'
        },
        benchmarks: {
          excellent: { min: 95, max: 100 },
          good: { min: 85, max: 94 },
          fair: { min: 75, max: 84 },
          poor: { min: 0, max: 74 }
        },
        isActive: true,
        isRequired: true,
        validationRules: { required: true, min: 0, max: 100 },
        displaySettings: {
          chartType: 'gauge',
          color: '#2196f3',
          icon: 'Verified',
          format: 'percentage'
        },
        createdAt: new Date(),
        version: 1
      },
      {
        name: 'Performance',
        description: 'Measures overall performance against targets',
        type: 'performance',
        department: 'All',
        unit: '%',
        dataType: 'percentage',
        weight: 0.20,
        scale: {
          min: 0,
          max: 100,
          optimal: 90,
          direction: 'higher_better'
        },
        benchmarks: {
          excellent: { min: 85, max: 100 },
          good: { min: 75, max: 84 },
          fair: { min: 65, max: 74 },
          poor: { min: 0, max: 64 }
        },
        isActive: true,
        isRequired: true,
        validationRules: { required: true, min: 0, max: 100 },
        displaySettings: {
          chartType: 'gauge',
          color: '#ff9800',
          icon: 'TrendingUp',
          format: 'percentage'
        },
        createdAt: new Date(),
        version: 1
      },
      {
        name: 'Safety',
        description: 'Measures safety standards and compliance',
        type: 'safety',
        department: 'All',
        unit: '%',
        dataType: 'percentage',
        weight: 0.20,
        scale: {
          min: 0,
          max: 100,
          optimal: 100,
          direction: 'higher_better'
        },
        benchmarks: {
          excellent: { min: 95, max: 100 },
          good: { min: 90, max: 94 },
          fair: { min: 80, max: 89 },
          poor: { min: 0, max: 79 }
        },
        isActive: true,
        isRequired: true,
        validationRules: { required: true, min: 0, max: 100 },
        displaySettings: {
          chartType: 'gauge',
          color: '#f44336',
          icon: 'Security',
          format: 'percentage'
        },
        createdAt: new Date(),
        version: 1
      },
      {
        name: 'Usability',
        description: 'Measures ease of use and user experience',
        type: 'usability',
        department: 'All',
        unit: '%',
        dataType: 'percentage',
        weight: 0.10,
        scale: {
          min: 0,
          max: 100,
          optimal: 85,
          direction: 'higher_better'
        },
        benchmarks: {
          excellent: { min: 80, max: 100 },
          good: { min: 70, max: 79 },
          fair: { min: 60, max: 69 },
          poor: { min: 0, max: 59 }
        },
        isActive: true,
        isRequired: false,
        validationRules: { required: false, min: 0, max: 100 },
        displaySettings: {
          chartType: 'gauge',
          color: '#9c27b0',
          icon: 'TouchApp',
          format: 'percentage'
        },
        createdAt: new Date(),
        version: 1
      }
    ];

    await db.collection('quality_metrics').insertMany(defaultMetrics);

    // Create migration record
    console.log('Recording migration...');
    await db.collection('migrations').insertOne({
      name: MIGRATION_NAME,
      version: MIGRATION_VERSION,
      appliedAt: new Date(),
      description: 'Initial database setup with collections, indexes, and default data'
    });

    console.log(`Migration ${MIGRATION_NAME} completed successfully`);

  } catch (error) {
    console.error(`Error in migration ${MIGRATION_NAME}:`, error);
    throw error;
  }
}

/**
 * Migration down - Rollback changes
 * @param {MongoClient} client - MongoDB client
 * @param {string} dbName - Database name
 */
async function down(client, dbName) {
  const db = client.db(dbName);
  console.log(`Rolling back migration: ${MIGRATION_NAME}`);

  try {
    // Drop collections in reverse order
    const collections = [
      'file_uploads',
      'reports',
      'sessions',
      'audit_logs',
      'notifications',
      'quality_metrics',
      'assessments',
      'users'
    ];

    for (const collection of collections) {
      try {
        await db.collection(collection).drop();
        console.log(`Dropped collection: ${collection}`);
      } catch (error) {
        if (error.codeName !== 'NamespaceNotFound') {
          console.warn(`Warning dropping collection ${collection}:`, error.message);
        }
      }
    }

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