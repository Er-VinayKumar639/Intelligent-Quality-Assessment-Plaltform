/**
 * Sample Data Seeds for Development Environment
 * Populates the database with realistic sample data for testing and development
 */

const bcrypt = require('bcryptjs');
const { ObjectId } = require('mongodb');

/**
 * Seed sample data
 * @param {MongoClient} client - MongoDB client
 * @param {string} dbName - Database name
 */
async function seedData(client, dbName) {
  const db = client.db(dbName);
  console.log('Seeding sample data...');

  try {
    // Clear existing data (development only)
    console.log('Clearing existing sample data...');
    await db.collection('users').deleteMany({ email: { $regex: /@(example|demo|test)\.com$/ } });
    await db.collection('assessments').deleteMany({ title: { $regex: /^(Sample|Demo|Test)/ } });
    await db.collection('notifications').deleteMany({});
    await db.collection('audit_logs').deleteMany({});

    // 1. Create sample users
    console.log('Creating sample users...');
    const hashedPassword = await bcrypt.hash('Password123!', 12);
    
    const sampleUsers = [
      {
        _id: new ObjectId(),
        email: 'admin@example.com',
        password: hashedPassword,
        name: 'System Administrator',
        firstName: 'System',
        lastName: 'Administrator',
        role: 'admin',
        department: 'Administration',
        position: 'System Administrator',
        phone: '+1-555-0100',
        isActive: true,
        isVerified: true,
        preferences: {
          theme: 'light',
          language: 'en',
          timezone: 'UTC',
          notifications: {
            email: true,
            push: true,
            desktop: true,
            sound: true
          },
          dashboard: {
            defaultView: 'grid',
            autoRefresh: true,
            refreshInterval: 300000,
            showMetrics: true,
            showCharts: true
          }
        },
        profile: {
          bio: 'System administrator with over 10 years of experience in quality management systems.',
          expertise: ['Quality Management', 'System Administration', 'Process Improvement'],
          certifications: [
            {
              name: 'Certified Quality Manager',
              issuer: 'American Society for Quality',
              issueDate: '2020-03-15',
              expiryDate: '2023-03-15',
              credentialId: 'CQM-2020-001'
            }
          ]
        },
        security: {
          lastPasswordChange: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000),
          twoFactorEnabled: false,
          lastLogin: new Date(Date.now() - 2 * 60 * 60 * 1000),
          loginAttempts: 0
        },
        createdAt: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(),
        lastActiveAt: new Date(),
        version: 1
      },
      {
        _id: new ObjectId(),
        email: 'manager@example.com',
        password: hashedPassword,
        name: 'Quality Manager',
        firstName: 'Sarah',
        lastName: 'Johnson',
        role: 'manager',
        department: 'Quality Control',
        position: 'Quality Control Manager',
        phone: '+1-555-0101',
        isActive: true,
        isVerified: true,
        preferences: {
          theme: 'light',
          language: 'en',
          timezone: 'America/New_York',
          notifications: {
            email: true,
            push: true,
            desktop: false,
            sound: true
          }
        },
        profile: {
          bio: 'Experienced quality control manager focusing on manufacturing excellence.',
          expertise: ['Quality Control', 'ISO Standards', 'Six Sigma'],
          certifications: [
            {
              name: 'Six Sigma Black Belt',
              issuer: 'International Association for Six Sigma Certification',
              issueDate: '2019-08-20',
              credentialId: 'IASSC-BB-2019-345'
            }
          ]
        },
        security: {
          lastPasswordChange: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000),
          lastLogin: new Date(Date.now() - 4 * 60 * 60 * 1000),
          loginAttempts: 0
        },
        createdAt: new Date(Date.now() - 300 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(),
        lastActiveAt: new Date(Date.now() - 30 * 60 * 1000),
        version: 1
      },
      {
        _id: new ObjectId(),
        email: 'analyst@example.com',
        password: hashedPassword,
        name: 'Data Analyst',
        firstName: 'Michael',
        lastName: 'Chen',
        role: 'analyst',
        department: 'Quality Control',
        position: 'Senior Quality Analyst',
        phone: '+1-555-0102',
        isActive: true,
        isVerified: true,
        preferences: {
          theme: 'dark',
          language: 'en',
          timezone: 'America/Los_Angeles',
          dashboard: {
            defaultView: 'list',
            autoRefresh: true,
            refreshInterval: 180000
          }
        },
        profile: {
          bio: 'Data analyst specializing in quality metrics and predictive analytics.',
          expertise: ['Data Analysis', 'Statistical Modeling', 'Quality Metrics'],
          certifications: [
            {
              name: 'Certified Analytics Professional',
              issuer: 'INFORMS',
              issueDate: '2021-01-10',
              credentialId: 'CAP-2021-789'
            }
          ]
        },
        security: {
          lastPasswordChange: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000),
          lastLogin: new Date(Date.now() - 1 * 60 * 60 * 1000),
          loginAttempts: 0
        },
        createdAt: new Date(Date.now() - 200 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(),
        lastActiveAt: new Date(Date.now() - 15 * 60 * 1000),
        version: 1
      },
      {
        _id: new ObjectId(),
        email: 'user@example.com',
        password: hashedPassword,
        name: 'Quality Inspector',
        firstName: 'Emily',
        lastName: 'Rodriguez',
        role: 'user',
        department: 'Manufacturing',
        position: 'Quality Inspector',
        phone: '+1-555-0103',
        isActive: true,
        isVerified: true,
        preferences: {
          theme: 'light',
          language: 'en',
          timezone: 'America/Chicago'
        },
        profile: {
          bio: 'Dedicated quality inspector with focus on manufacturing processes.',
          expertise: ['Quality Inspection', 'Process Validation', 'Documentation']
        },
        security: {
          lastPasswordChange: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
          lastLogin: new Date(Date.now() - 30 * 60 * 1000),
          loginAttempts: 0
        },
        createdAt: new Date(Date.now() - 150 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(),
        lastActiveAt: new Date(Date.now() - 5 * 60 * 1000),
        version: 1
      }
    ];

    const insertedUsers = await db.collection('users').insertMany(sampleUsers);
    const userIds = Object.values(insertedUsers.insertedIds);

    // 2. Create sample assessments
    console.log('Creating sample assessments...');
    const sampleAssessments = [
      {
        _id: new ObjectId(),
        title: 'Sample Product Quality Assessment - Widget A100',
        description: 'Comprehensive quality assessment for the new Widget A100 product line including safety, performance, and reliability testing.',
        type: 'product',
        department: 'Manufacturing',
        priority: 'high',
        status: 'completed',
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        completedDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        criteria: [
          {
            id: 'material_quality',
            name: 'Material Quality',
            description: 'Assessment of raw material quality and specifications',
            weight: 0.3,
            score: 85,
            notes: 'Materials meet specifications but some variation in density'
          },
          {
            id: 'manufacturing_process',
            name: 'Manufacturing Process',
            description: 'Evaluation of manufacturing process controls',
            weight: 0.4,
            score: 92,
            notes: 'Excellent process control with minimal variation'
          },
          {
            id: 'final_inspection',
            name: 'Final Inspection',
            description: 'Final product inspection and testing',
            weight: 0.3,
            score: 88,
            notes: 'Product meets all quality standards'
          }
        ],
        metrics: {
          efficiency: 0.89,
          reliability: 0.92,
          performance: 0.88,
          safety: 0.95,
          usability: 0.85
        },
        overallScore: 89,
        tags: ['product', 'widget', 'a100', 'manufacturing'],
        comments: [
          {
            id: 'comment1',
            text: 'Initial assessment shows strong performance across all metrics.',
            author: userIds[1],
            authorName: 'Quality Manager',
            createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
            isPrivate: false
          },
          {
            id: 'comment2',
            text: 'Recommend monitoring material supplier consistency.',
            author: userIds[2],
            authorName: 'Data Analyst',
            createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
            isPrivate: false
          }
        ],
        aiAnalysis: {
          qualityPrediction: {
            score: 91,
            confidence: 0.87,
            factors: [
              { factor: 'material_consistency', impact: 0.2 },
              { factor: 'process_stability', impact: 0.35 },
              { factor: 'operator_experience', impact: 0.15 }
            ]
          },
          anomalies: [],
          recommendations: [
            {
              category: 'improvement',
              priority: 'medium',
              title: 'Enhance Material Screening',
              description: 'Implement additional material quality checks to reduce variation',
              estimatedImpact: 5
            }
          ],
          processedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
          modelVersion: '1.0.0'
        },
        createdBy: userIds[1],
        assignedTo: [userIds[3]],
        reviewers: [userIds[1], userIds[2]],
        createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        version: 2
      },
      {
        _id: new ObjectId(),
        title: 'Demo Process Evaluation - Assembly Line B',
        description: 'Process quality evaluation for Assembly Line B efficiency improvements.',
        type: 'process',
        department: 'Manufacturing',
        priority: 'medium',
        status: 'in_progress',
        dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        scheduledDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
        criteria: [
          {
            id: 'cycle_time',
            name: 'Cycle Time',
            description: 'Assembly line cycle time efficiency',
            weight: 0.4,
            score: null
          },
          {
            id: 'defect_rate',
            name: 'Defect Rate',
            description: 'Rate of defective products',
            weight: 0.3,
            score: null
          },
          {
            id: 'throughput',
            name: 'Throughput',
            description: 'Overall throughput performance',
            weight: 0.3,
            score: null
          }
        ],
        metrics: {},
        tags: ['process', 'assembly', 'line-b', 'efficiency'],
        createdBy: userIds[1],
        assignedTo: [userIds[2], userIds[3]],
        createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        version: 1
      },
      {
        _id: new ObjectId(),
        title: 'Test Service Quality Review - Customer Support',
        description: 'Annual quality review of customer support service delivery.',
        type: 'service',
        department: 'Customer Service',
        priority: 'low',
        status: 'draft',
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        criteria: [
          {
            id: 'response_time',
            name: 'Response Time',
            description: 'Average customer response time',
            weight: 0.25,
            score: null
          },
          {
            id: 'resolution_rate',
            name: 'Resolution Rate',
            description: 'First-call resolution rate',
            weight: 0.35,
            score: null
          },
          {
            id: 'customer_satisfaction',
            name: 'Customer Satisfaction',
            description: 'Customer satisfaction scores',
            weight: 0.4,
            score: null
          }
        ],
        metrics: {},
        tags: ['service', 'customer-support', 'annual-review'],
        createdBy: userIds[0],
        assignedTo: [userIds[1]],
        createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        version: 1
      }
    ];

    await db.collection('assessments').insertMany(sampleAssessments);

    // 3. Create sample notifications
    console.log('Creating sample notifications...');
    const sampleNotifications = [
      {
        _id: new ObjectId(),
        userId: userIds[1],
        type: 'assessment',
        title: 'Assessment Completed',
        message: 'Product Quality Assessment for Widget A100 has been completed',
        priority: 'medium',
        read: false,
        data: {
          assessmentId: sampleAssessments[0]._id,
          assessmentTitle: sampleAssessments[0].title
        },
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        expiresAt: new Date(Date.now() + 28 * 24 * 60 * 60 * 1000)
      },
      {
        _id: new ObjectId(),
        userId: userIds[2],
        type: 'alert',
        title: 'Quality Score Alert',
        message: 'Quality score dropped below threshold in Operations department',
        priority: 'high',
        read: true,
        readAt: new Date(Date.now() - 4 * 60 * 60 * 1000),
        data: {
          department: 'Operations',
          threshold: 80,
          currentScore: 76
        },
        createdAt: new Date(Date.now() - 6 * 60 * 60 * 1000),
        expiresAt: new Date(Date.now() + 27 * 24 * 60 * 60 * 1000)
      },
      {
        _id: new ObjectId(),
        userId: userIds[0],
        type: 'system',
        title: 'Weekly Report Ready',
        message: 'Your weekly quality assessment report is ready for review',
        priority: 'low',
        read: false,
        data: {
          reportType: 'weekly',
          period: 'Week of ' + new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
        },
        createdAt: new Date(Date.now() - 12 * 60 * 60 * 1000),
        expiresAt: new Date(Date.now() + 26 * 24 * 60 * 60 * 1000)
      }
    ];

    await db.collection('notifications').insertMany(sampleNotifications);

    // 4. Create sample audit logs
    console.log('Creating sample audit logs...');
    const sampleAuditLogs = [
      {
        _id: new ObjectId(),
        entityType: 'assessment',
        entityId: sampleAssessments[0]._id,
        action: 'create',
        userId: userIds[1],
        userName: 'Quality Manager',
        details: {
          title: sampleAssessments[0].title,
          type: sampleAssessments[0].type,
          department: sampleAssessments[0].department
        },
        ipAddress: '192.168.1.100',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        timestamp: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
      },
      {
        _id: new ObjectId(),
        entityType: 'assessment',
        entityId: sampleAssessments[0]._id,
        action: 'update',
        userId: userIds[3],
        userName: 'Quality Inspector',
        details: {
          field: 'status',
          oldValue: 'in_progress',
          newValue: 'completed'
        },
        ipAddress: '192.168.1.105',
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
        timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
      },
      {
        _id: new ObjectId(),
        entityType: 'user',
        entityId: userIds[2],
        action: 'login',
        userId: userIds[2],
        userName: 'Data Analyst',
        details: {
          loginMethod: 'password',
          sessionId: 'sess_' + Math.random().toString(36).substr(2, 9)
        },
        ipAddress: '192.168.1.102',
        userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36',
        timestamp: new Date(Date.now() - 1 * 60 * 60 * 1000)
      }
    ];

    await db.collection('audit_logs').insertMany(sampleAuditLogs);

    // 5. Create sample AI training data
    console.log('Creating sample AI training data...');
    const trainingDataBatch = [];
    for (let i = 0; i < 100; i++) {
      trainingDataBatch.push({
        _id: new ObjectId(),
        modelType: 'quality_prediction',
        assessmentId: new ObjectId(),
        department: ['Manufacturing', 'Quality Control', 'Operations'][i % 3],
        features: {
          efficiency: Math.random() * 0.4 + 0.6,
          reliability: Math.random() * 0.3 + 0.7,
          performance: Math.random() * 0.4 + 0.6,
          safety: Math.random() * 0.2 + 0.8,
          usability: Math.random() * 0.5 + 0.5,
          assessmentDuration: Math.random() * 120 + 30,
          criteriaCount: Math.floor(Math.random() * 5) + 3
        },
        target: Math.random() * 40 + 60, // Quality score between 60-100
        isValidated: Math.random() > 0.2,
        quality: Math.random() > 0.1 ? 'good' : 'poor',
        createdAt: new Date(Date.now() - Math.random() * 180 * 24 * 60 * 60 * 1000),
        metadata: {
          dataSource: 'historical_assessments',
          preprocessed: true
        }
      });
    }

    await db.collection('ai_training_data').insertMany(trainingDataBatch);

    console.log('Sample data seeding completed successfully');
    console.log('Created:');
    console.log(`  - ${sampleUsers.length} sample users`);
    console.log(`  - ${sampleAssessments.length} sample assessments`);
    console.log(`  - ${sampleNotifications.length} sample notifications`);
    console.log(`  - ${sampleAuditLogs.length} sample audit logs`);
    console.log(`  - ${trainingDataBatch.length} sample training data records`);
    console.log('');
    console.log('Sample login credentials:');
    console.log('  Admin: admin@example.com / Password123!');
    console.log('  Manager: manager@example.com / Password123!');
    console.log('  Analyst: analyst@example.com / Password123!');
    console.log('  User: user@example.com / Password123!');

  } catch (error) {
    console.error('Error seeding sample data:', error);
    throw error;
  }
}

/**
 * Clear sample data
 * @param {MongoClient} client - MongoDB client
 * @param {string} dbName - Database name
 */
async function clearSampleData(client, dbName) {
  const db = client.db(dbName);
  console.log('Clearing sample data...');

  try {
    // Clear sample data
    await db.collection('users').deleteMany({ email: { $regex: /@(example|demo|test)\.com$/ } });
    await db.collection('assessments').deleteMany({ title: { $regex: /^(Sample|Demo|Test)/ } });
    await db.collection('notifications').deleteMany({});
    await db.collection('audit_logs').deleteMany({});
    await db.collection('ai_training_data').deleteMany({ 'metadata.dataSource': 'historical_assessments' });

    console.log('Sample data cleared successfully');

  } catch (error) {
    console.error('Error clearing sample data:', error);
    throw error;
  }
}

module.exports = {
  seedData,
  clearSampleData
};