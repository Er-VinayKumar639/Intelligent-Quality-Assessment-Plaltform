/**
 * API Route Tests for Quality Assessment Platform
 * Comprehensive test suite for Node.js backend API endpoints
 */

const request = require('supertest');
const { expect } = require('chai');
const sinon = require('sinon');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const app = require('../server/app');
const User = require('../server/models/User');
const Assessment = require('../server/models/Assessment');
const QualityMetric = require('../server/models/QualityMetric');
const Notification = require('../server/models/Notification');

// Test database connection
const { MongoMemoryServer } = require('mongodb-memory-server');

describe('API Routes Test Suite', () => {
  let mongoServer;
  let testUser;
  let authToken;
  let adminToken;

  // Setup before all tests
  before(async () => {
    // Start in-memory MongoDB instance
    mongoServer = await MongoMemoryServer.create();
    const mongoUri = mongoServer.getUri();
    
    await mongoose.connect(mongoUri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    // Create test users
    const hashedPassword = await bcrypt.hash('testPassword123!', 12);
    
    testUser = await User.create({
      name: 'Test User',
      email: 'test@example.com',
      password: hashedPassword,
      role: 'analyst',
      department: 'Quality Control',
      isActive: true,
      isVerified: true,
    });

    const adminUser = await User.create({
      name: 'Admin User',
      email: 'admin@example.com',
      password: hashedPassword,
      role: 'admin',
      department: 'Administration',
      isActive: true,
      isVerified: true,
    });

    // Generate auth tokens
    authToken = jwt.sign(
      { userId: testUser._id, role: testUser.role },
      process.env.JWT_SECRET || 'test-secret',
      { expiresIn: '1h' }
    );

    adminToken = jwt.sign(
      { userId: adminUser._id, role: adminUser.role },
      process.env.JWT_SECRET || 'test-secret',
      { expiresIn: '1h' }
    );

    // Create sample quality metrics
    await QualityMetric.create([
      {
        name: 'Efficiency',
        type: 'efficiency',
        department: 'All',
        weight: 0.25,
        isActive: true,
        scale: { min: 0, max: 100, optimal: 90 },
        benchmarks: {
          excellent: { min: 90, max: 100 },
          good: { min: 80, max: 89 },
          fair: { min: 70, max: 79 },
          poor: { min: 0, max: 69 }
        }
      },
      {
        name: 'Reliability',
        type: 'reliability',
        department: 'All',
        weight: 0.25,
        isActive: true,
        scale: { min: 0, max: 100, optimal: 95 }
      }
    ]);
  });

  // Cleanup after all tests
  after(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();
    await mongoServer.stop();
  });

  // Clear collections before each test
  beforeEach(async () => {
    await Assessment.deleteMany({});
    await Notification.deleteMany({});
  });

  describe('Authentication Routes', () => {
    describe('POST /api/auth/register', () => {
      it('should register a new user successfully', async () => {
        const userData = {
          name: 'New User',
          email: 'newuser@example.com',
          password: 'Password123!',
          confirmPassword: 'Password123!',
          role: 'user',
          department: 'Manufacturing'
        };

        const res = await request(app)
          .post('/api/auth/register')
          .send(userData)
          .expect(201);

        expect(res.body).to.have.property('message', 'User registered successfully');
        expect(res.body).to.have.property('user');
        expect(res.body.user).to.have.property('email', userData.email);
        expect(res.body.user).to.not.have.property('password');
      });

      it('should reject registration with invalid email', async () => {
        const userData = {
          name: 'Invalid User',
          email: 'invalid-email',
          password: 'Password123!',
          confirmPassword: 'Password123!',
          role: 'user',
          department: 'Manufacturing'
        };

        const res = await request(app)
          .post('/api/auth/register')
          .send(userData)
          .expect(400);

        expect(res.body).to.have.property('error');
        expect(res.body.error).to.include('email');
      });

      it('should reject registration with weak password', async () => {
        const userData = {
          name: 'Weak Password User',
          email: 'weak@example.com',
          password: 'weak',
          confirmPassword: 'weak',
          role: 'user',
          department: 'Manufacturing'
        };

        const res = await request(app)
          .post('/api/auth/register')
          .send(userData)
          .expect(400);

        expect(res.body).to.have.property('error');
        expect(res.body.error).to.include('password');
      });

      it('should reject duplicate email registration', async () => {
        const userData = {
          name: 'Duplicate User',
          email: 'test@example.com', // Already exists
          password: 'Password123!',
          confirmPassword: 'Password123!',
          role: 'user',
          department: 'Manufacturing'
        };

        const res = await request(app)
          .post('/api/auth/register')
          .send(userData)
          .expect(409);

        expect(res.body).to.have.property('error');
        expect(res.body.error).to.include('already exists');
      });
    });

    describe('POST /api/auth/login', () => {
      it('should login with valid credentials', async () => {
        const loginData = {
          email: 'test@example.com',
          password: 'testPassword123!'
        };

        const res = await request(app)
          .post('/api/auth/login')
          .send(loginData)
          .expect(200);

        expect(res.body).to.have.property('message', 'Login successful');
        expect(res.body).to.have.property('token');
        expect(res.body).to.have.property('user');
        expect(res.body.user).to.have.property('email', loginData.email);
      });

      it('should reject login with invalid credentials', async () => {
        const loginData = {
          email: 'test@example.com',
          password: 'wrongPassword'
        };

        const res = await request(app)
          .post('/api/auth/login')
          .send(loginData)
          .expect(401);

        expect(res.body).to.have.property('error');
        expect(res.body.error).to.include('Invalid credentials');
      });

      it('should reject login for inactive user', async () => {
        // Create inactive user
        const inactiveUser = await User.create({
          name: 'Inactive User',
          email: 'inactive@example.com',
          password: await bcrypt.hash('Password123!', 12),
          role: 'user',
          department: 'Manufacturing',
          isActive: false
        });

        const loginData = {
          email: 'inactive@example.com',
          password: 'Password123!'
        };

        const res = await request(app)
          .post('/api/auth/login')
          .send(loginData)
          .expect(403);

        expect(res.body).to.have.property('error');
        expect(res.body.error).to.include('inactive');
      });
    });

    describe('POST /api/auth/logout', () => {
      it('should logout successfully', async () => {
        const res = await request(app)
          .post('/api/auth/logout')
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(res.body).to.have.property('message', 'Logout successful');
      });
    });
  });

  describe('Assessment Routes', () => {
    describe('GET /api/assessments', () => {
      beforeEach(async () => {
        // Create test assessments
        await Assessment.create([
          {
            title: 'Test Assessment 1',
            description: 'First test assessment',
            type: 'product',
            department: 'Manufacturing',
            status: 'completed',
            createdBy: testUser._id,
            overallScore: 85,
            createdAt: new Date('2024-01-15')
          },
          {
            title: 'Test Assessment 2',
            description: 'Second test assessment',
            type: 'process',
            department: 'Quality Control',
            status: 'in_progress',
            createdBy: testUser._id,
            overallScore: 92,
            createdAt: new Date('2024-01-16')
          }
        ]);
      });

      it('should get all assessments for authenticated user', async () => {
        const res = await request(app)
          .get('/api/assessments')
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(res.body).to.have.property('assessments');
        expect(res.body).to.have.property('pagination');
        expect(res.body.assessments).to.be.an('array');
        expect(res.body.assessments.length).to.be.greaterThan(0);
      });

      it('should filter assessments by status', async () => {
        const res = await request(app)
          .get('/api/assessments?status=completed')
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(res.body.assessments).to.be.an('array');
        res.body.assessments.forEach(assessment => {
          expect(assessment.status).to.equal('completed');
        });
      });

      it('should filter assessments by department', async () => {
        const res = await request(app)
          .get('/api/assessments?department=Manufacturing')
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(res.body.assessments).to.be.an('array');
        res.body.assessments.forEach(assessment => {
          expect(assessment.department).to.equal('Manufacturing');
        });
      });

      it('should paginate assessments', async () => {
        const res = await request(app)
          .get('/api/assessments?page=1&limit=1')
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(res.body.assessments).to.have.lengthOf(1);
        expect(res.body.pagination).to.have.property('currentPage', 1);
        expect(res.body.pagination).to.have.property('limit', 1);
        expect(res.body.pagination).to.have.property('totalPages');
      });

      it('should reject request without authentication', async () => {
        const res = await request(app)
          .get('/api/assessments')
          .expect(401);

        expect(res.body).to.have.property('error');
      });
    });

    describe('POST /api/assessments', () => {
      it('should create a new assessment', async () => {
        const assessmentData = {
          title: 'New Test Assessment',
          description: 'This is a new test assessment',
          type: 'service',
          department: 'Customer Service',
          priority: 'high',
          dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          criteria: [
            {
              name: 'Response Time',
              weight: 0.4,
              description: 'Average response time to customer queries'
            },
            {
              name: 'Resolution Rate',
              weight: 0.6,
              description: 'Percentage of issues resolved on first contact'
            }
          ],
          tags: ['customer-service', 'response-time']
        };

        const res = await request(app)
          .post('/api/assessments')
          .set('Authorization', `Bearer ${authToken}`)
          .send(assessmentData)
          .expect(201);

        expect(res.body).to.have.property('message', 'Assessment created successfully');
        expect(res.body).to.have.property('assessment');
        expect(res.body.assessment).to.have.property('title', assessmentData.title);
        expect(res.body.assessment).to.have.property('status', 'draft');
        expect(res.body.assessment).to.have.property('createdBy', testUser._id.toString());
      });

      it('should reject assessment with invalid data', async () => {
        const invalidData = {
          title: '', // Empty title
          type: 'invalid_type',
          department: 'Invalid Department'
        };

        const res = await request(app)
          .post('/api/assessments')
          .set('Authorization', `Bearer ${authToken}`)
          .send(invalidData)
          .expect(400);

        expect(res.body).to.have.property('error');
      });

      it('should require authentication', async () => {
        const assessmentData = {
          title: 'Unauthorized Assessment',
          type: 'product',
          department: 'Manufacturing'
        };

        const res = await request(app)
          .post('/api/assessments')
          .send(assessmentData)
          .expect(401);

        expect(res.body).to.have.property('error');
      });
    });

    describe('GET /api/assessments/:id', () => {
      let testAssessment;

      beforeEach(async () => {
        testAssessment = await Assessment.create({
          title: 'Detailed Test Assessment',
          description: 'Assessment for detailed testing',
          type: 'product',
          department: 'Manufacturing',
          status: 'completed',
          createdBy: testUser._id,
          overallScore: 88,
          criteria: [
            { name: 'Quality', weight: 0.5, score: 90 },
            { name: 'Performance', weight: 0.5, score: 86 }
          ]
        });
      });

      it('should get specific assessment by ID', async () => {
        const res = await request(app)
          .get(`/api/assessments/${testAssessment._id}`)
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(res.body).to.have.property('assessment');
        expect(res.body.assessment).to.have.property('_id', testAssessment._id.toString());
        expect(res.body.assessment).to.have.property('title', testAssessment.title);
      });

      it('should return 404 for non-existent assessment', async () => {
        const nonExistentId = new mongoose.Types.ObjectId();
        
        const res = await request(app)
          .get(`/api/assessments/${nonExistentId}`)
          .set('Authorization', `Bearer ${authToken}`)
          .expect(404);

        expect(res.body).to.have.property('error');
      });

      it('should return 400 for invalid ID format', async () => {
        const res = await request(app)
          .get('/api/assessments/invalid-id')
          .set('Authorization', `Bearer ${authToken}`)
          .expect(400);

        expect(res.body).to.have.property('error');
      });
    });

    describe('PUT /api/assessments/:id', () => {
      let testAssessment;

      beforeEach(async () => {
        testAssessment = await Assessment.create({
          title: 'Updatable Assessment',
          description: 'Assessment for update testing',
          type: 'process',
          department: 'Operations',
          status: 'draft',
          createdBy: testUser._id
        });
      });

      it('should update assessment successfully', async () => {
        const updateData = {
          title: 'Updated Assessment Title',
          description: 'Updated description',
          status: 'in_progress',
          metrics: {
            efficiency: 0.85,
            reliability: 0.92
          }
        };

        const res = await request(app)
          .put(`/api/assessments/${testAssessment._id}`)
          .set('Authorization', `Bearer ${authToken}`)
          .send(updateData)
          .expect(200);

        expect(res.body).to.have.property('message', 'Assessment updated successfully');
        expect(res.body.assessment).to.have.property('title', updateData.title);
        expect(res.body.assessment).to.have.property('status', updateData.status);
      });

      it('should prevent unauthorized user from updating', async () => {
        // Create assessment by different user
        const otherUser = await User.create({
          name: 'Other User',
          email: 'other@example.com',
          password: await bcrypt.hash('Password123!', 12),
          role: 'user',
          department: 'Manufacturing'
        });

        const otherAssessment = await Assessment.create({
          title: 'Other User Assessment',
          type: 'product',
          department: 'Manufacturing',
          createdBy: otherUser._id
        });

        const updateData = { title: 'Unauthorized Update' };

        const res = await request(app)
          .put(`/api/assessments/${otherAssessment._id}`)
          .set('Authorization', `Bearer ${authToken}`)
          .send(updateData)
          .expect(403);

        expect(res.body).to.have.property('error');
      });

      it('should allow admin to update any assessment', async () => {
        const updateData = { title: 'Admin Updated Title' };

        const res = await request(app)
          .put(`/api/assessments/${testAssessment._id}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send(updateData)
          .expect(200);

        expect(res.body.assessment).to.have.property('title', updateData.title);
      });
    });

    describe('DELETE /api/assessments/:id', () => {
      let testAssessment;

      beforeEach(async () => {
        testAssessment = await Assessment.create({
          title: 'Deletable Assessment',
          type: 'service',
          department: 'Customer Service',
          status: 'draft',
          createdBy: testUser._id
        });
      });

      it('should delete assessment successfully', async () => {
        const res = await request(app)
          .delete(`/api/assessments/${testAssessment._id}`)
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(res.body).to.have.property('message', 'Assessment deleted successfully');

        // Verify assessment is deleted
        const deletedAssessment = await Assessment.findById(testAssessment._id);
        expect(deletedAssessment).to.be.null;
      });

      it('should prevent deletion of completed assessment', async () => {
        testAssessment.status = 'completed';
        await testAssessment.save();

        const res = await request(app)
          .delete(`/api/assessments/${testAssessment._id}`)
          .set('Authorization', `Bearer ${authToken}`)
          .expect(400);

        expect(res.body).to.have.property('error');
      });

      it('should allow admin to delete any assessment', async () => {
        const res = await request(app)
          .delete(`/api/assessments/${testAssessment._id}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200);

        expect(res.body).to.have.property('message', 'Assessment deleted successfully');
      });
    });
  });

  describe('Analytics Routes', () => {
    beforeEach(async () => {
      // Create sample assessments for analytics
      const assessments = [];
      for (let i = 0; i < 20; i++) {
        assessments.push({
          title: `Analytics Test Assessment ${i}`,
          type: ['product', 'process', 'service'][i % 3],
          department: ['Manufacturing', 'Quality Control', 'Operations'][i % 3],
          status: 'completed',
          overallScore: 70 + Math.random() * 30,
          createdBy: testUser._id,
          createdAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000)
        });
      }
      await Assessment.create(assessments);
    });

    describe('GET /api/analytics/dashboard', () => {
      it('should get dashboard analytics', async () => {
        const res = await request(app)
          .get('/api/analytics/dashboard')
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(res.body).to.have.property('overview');
        expect(res.body).to.have.property('trends');
        expect(res.body).to.have.property('distributions');
        expect(res.body.overview).to.have.property('totalAssessments');
        expect(res.body.overview).to.have.property('averageScore');
        expect(res.body.overview).to.have.property('completionRate');
      });

      it('should filter dashboard by department', async () => {
        const res = await request(app)
          .get('/api/analytics/dashboard?department=Manufacturing')
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(res.body).to.have.property('overview');
        // Verify filtering worked by checking some metric exists
        expect(res.body.overview).to.have.property('totalAssessments');
      });

      it('should filter dashboard by time range', async () => {
        const startDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        const endDate = new Date();

        const res = await request(app)
          .get(`/api/analytics/dashboard?startDate=${startDate.toISOString()}&endDate=${endDate.toISOString()}`)
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(res.body).to.have.property('overview');
      });
    });

    describe('GET /api/analytics/trends', () => {
      it('should get trend analysis', async () => {
        const res = await request(app)
          .get('/api/analytics/trends')
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(res.body).to.have.property('trends');
        expect(res.body).to.have.property('insights');
        expect(res.body.trends).to.be.an('array');
      });

      it('should get trends by metric type', async () => {
        const res = await request(app)
          .get('/api/analytics/trends?metric=score')
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(res.body).to.have.property('trends');
      });
    });

    describe('GET /api/analytics/performance', () => {
      it('should get performance metrics', async () => {
        const res = await request(app)
          .get('/api/analytics/performance')
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(res.body).to.have.property('metrics');
        expect(res.body).to.have.property('benchmarks');
        expect(res.body).to.have.property('comparisons');
      });
    });
  });

  describe('AI/ML Routes', () => {
    describe('POST /api/ai/predict', () => {
      it('should make quality predictions', async () => {
        const predictionData = {
          features: {
            efficiency: 0.85,
            reliability: 0.92,
            performance: 0.88,
            safety: 0.95,
            usability: 0.78
          },
          department: 'Manufacturing',
          assessmentType: 'product'
        };

        const res = await request(app)
          .post('/api/ai/predict')
          .set('Authorization', `Bearer ${authToken}`)
          .send(predictionData)
          .expect(200);

        expect(res.body).to.have.property('prediction');
        expect(res.body).to.have.property('confidence');
        expect(res.body.prediction).to.be.a('number');
        expect(res.body.confidence).to.be.a('number');
        expect(res.body.confidence).to.be.within(0, 1);
      });

      it('should reject invalid prediction data', async () => {
        const invalidData = {
          features: {
            efficiency: 'invalid', // Should be number
            reliability: -0.5      // Should be positive
          }
        };

        const res = await request(app)
          .post('/api/ai/predict')
          .set('Authorization', `Bearer ${authToken}`)
          .send(invalidData)
          .expect(400);

        expect(res.body).to.have.property('error');
      });
    });

    describe('POST /api/ai/analyze', () => {
      let testAssessment;

      beforeEach(async () => {
        testAssessment = await Assessment.create({
          title: 'AI Analysis Test',
          type: 'product',
          department: 'Manufacturing',
          status: 'completed',
          overallScore: 87,
          metrics: {
            efficiency: 0.89,
            reliability: 0.92,
            performance: 0.85,
            safety: 0.95,
            usability: 0.82
          },
          createdBy: testUser._id
        });
      });

      it('should analyze assessment with AI', async () => {
        const res = await request(app)
          .post(`/api/ai/analyze/${testAssessment._id}`)
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(res.body).to.have.property('analysis');
        expect(res.body.analysis).to.have.property('qualityPrediction');
        expect(res.body.analysis).to.have.property('anomalies');
        expect(res.body.analysis).to.have.property('recommendations');
      });
    });
  });

  describe('Error Handling', () => {
    it('should handle 404 for non-existent routes', async () => {
      const res = await request(app)
        .get('/api/non-existent-route')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(res.body).to.have.property('error');
    });

    it('should handle malformed JSON requests', async () => {
      const res = await request(app)
        .post('/api/assessments')
        .set('Authorization', `Bearer ${authToken}`)
        .set('Content-Type', 'application/json')
        .send('{ invalid json }')
        .expect(400);

      expect(res.body).to.have.property('error');
    });

    it('should handle database connection errors', async () => {
      // Temporarily close database connection
      await mongoose.connection.close();

      const res = await request(app)
        .get('/api/assessments')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(500);

      expect(res.body).to.have.property('error');

      // Reconnect for cleanup
      const mongoUri = mongoServer.getUri();
      await mongoose.connect(mongoUri, {
        useNewUrlParser: true,
        useUnifiedTopology: true,
      });
    });
  });

  describe('Rate Limiting', () => {
    it('should apply rate limiting to login endpoint', async function() {
      this.timeout(10000); // Increase timeout for rate limiting tests

      const loginData = {
        email: 'test@example.com',
        password: 'wrongPassword'
      };

      // Make multiple requests to trigger rate limiting
      const promises = [];
      for (let i = 0; i < 10; i++) {
        promises.push(
          request(app)
            .post('/api/auth/login')
            .send(loginData)
        );
      }

      const responses = await Promise.all(promises);
      
      // At least one should be rate limited
      const rateLimited = responses.some(res => res.status === 429);
      expect(rateLimited).to.be.true;
    });
  });

  describe('Input Validation', () => {
    it('should validate email format in registration', async () => {
      const invalidUserData = {
        name: 'Test User',
        email: 'not-an-email',
        password: 'Password123!',
        role: 'user',
        department: 'Manufacturing'
      };

      const res = await request(app)
        .post('/api/auth/register')
        .send(invalidUserData)
        .expect(400);

      expect(res.body).to.have.property('error');
    });

    it('should validate required fields in assessment creation', async () => {
      const incompleteData = {
        title: 'Incomplete Assessment'
        // Missing required fields
      };

      const res = await request(app)
        .post('/api/assessments')
        .set('Authorization', `Bearer ${authToken}`)
        .send(incompleteData)
        .expect(400);

      expect(res.body).to.have.property('error');
    });
  });
});

// Helper functions for testing
function generateMockAssessments(count = 10) {
  const assessments = [];
  for (let i = 0; i < count; i++) {
    assessments.push({
      title: `Mock Assessment ${i}`,
      type: ['product', 'process', 'service'][i % 3],
      department: ['Manufacturing', 'Quality Control', 'Operations'][i % 3],
      status: ['draft', 'in_progress', 'completed'][i % 3],
      overallScore: Math.floor(Math.random() * 40) + 60,
      createdAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000)
    });
  }
  return assessments;
}

module.exports = {
  generateMockAssessments
};