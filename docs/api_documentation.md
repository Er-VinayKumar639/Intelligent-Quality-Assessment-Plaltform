# API Documentation

## Quality Assessment Platform REST API

### Version: 1.0.0

This document describes the REST API endpoints for the Quality Assessment Platform, providing comprehensive information about authentication, request/response formats, error handling, and all available endpoints.

---

## Table of Contents

- [Authentication](#authentication)
- [General Information](#general-information)
- [Error Handling](#error-handling)
- [Rate Limiting](#rate-limiting)
- [Endpoints](#endpoints)
  - [Authentication](#authentication-endpoints)
  - [Users](#user-endpoints)
  - [Assessments](#assessment-endpoints)
  - [Quality Metrics](#quality-metrics-endpoints)
  - [Analytics](#analytics-endpoints)
  - [AI/ML](#aiml-endpoints)
  - [Notifications](#notification-endpoints)
  - [Reports](#report-endpoints)

---

## Authentication

The API uses JWT (JSON Web Tokens) for authentication. Include the token in the `Authorization` header:

```http
Authorization: Bearer <your_jwt_token>
```

### Token Lifecycle

- **Access Token**: Valid for 24 hours
- **Refresh Token**: Valid for 7 days
- Tokens are automatically refreshed when using the frontend application

---

## General Information

### Base URL

```
Production: https://api.quality-platform.com
Development: http://localhost:3001/api
```

### Content Type

All requests should use `Content-Type: application/json` unless otherwise specified.

### Date Format

All dates are in ISO 8601 format: `YYYY-MM-DDTHH:mm:ssZ`

### Pagination

List endpoints support pagination with the following parameters:

- `page`: Page number (default: 1)
- `limit`: Items per page (default: 20, max: 100)
- `sort`: Sort field (default: createdAt)
- `order`: Sort order (asc/desc, default: desc)

Response format:
```json
{
  "data": [...],
  "pagination": {
    "currentPage": 1,
    "limit": 20,
    "total": 150,
    "totalPages": 8
  }
}
```

---

## Error Handling

### HTTP Status Codes

- `200 OK` - Success
- `201 Created` - Resource created successfully
- `400 Bad Request` - Invalid request parameters
- `401 Unauthorized` - Authentication required
- `403 Forbidden` - Insufficient permissions
- `404 Not Found` - Resource not found
- `409 Conflict` - Resource already exists
- `429 Too Many Requests` - Rate limit exceeded
- `500 Internal Server Error` - Server error

### Error Response Format

```json
{
  "error": "Error message",
  "code": "ERROR_CODE",
  "details": {
    "field": "Specific validation error"
  },
  "timestamp": "2024-01-15T10:30:00Z"
}
```

---

## Rate Limiting

- **General API**: 100 requests per minute
- **Authentication**: 5 requests per minute
- **File Upload**: 10 requests per minute

Rate limit headers:
- `X-RateLimit-Limit`: Request limit
- `X-RateLimit-Remaining`: Remaining requests
- `X-RateLimit-Reset`: Reset time

---

## Endpoints

## Authentication Endpoints

### POST /auth/register

Register a new user account.

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "SecurePassword123!",
  "confirmPassword": "SecurePassword123!",
  "role": "user",
  "department": "Manufacturing",
  "position": "Quality Inspector"
}
```

**Response (201):**
```json
{
  "message": "User registered successfully",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "user",
    "department": "Manufacturing",
    "isActive": true,
    "createdAt": "2024-01-15T10:30:00Z"
  }
}
```

### POST /auth/login

Authenticate user and receive JWT token.

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "SecurePassword123!"
}
```

**Response (200):**
```json
{
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "user",
    "department": "Manufacturing"
  }
}
```

### POST /auth/refresh

Refresh access token using refresh token.

**Request Body:**
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response (200):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

### POST /auth/logout

Logout user and invalidate token.

**Headers:**
```http
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "message": "Logout successful"
}
```

---

## User Endpoints

### GET /users/profile

Get current user profile.

**Headers:**
```http
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "user",
    "department": "Manufacturing",
    "position": "Quality Inspector",
    "avatar": "avatar.jpg",
    "preferences": {
      "theme": "light",
      "notifications": {
        "email": true,
        "push": true
      }
    },
    "createdAt": "2024-01-15T10:30:00Z"
  }
}
```

### PUT /users/profile

Update current user profile.

**Headers:**
```http
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "name": "John Smith",
  "position": "Senior Quality Inspector",
  "preferences": {
    "theme": "dark",
    "notifications": {
      "email": false,
      "push": true
    }
  }
}
```

**Response (200):**
```json
{
  "message": "Profile updated successfully",
  "user": { ... }
}
```

### GET /users

Get list of users (Admin/Manager only).

**Query Parameters:**
- `role`: Filter by user role
- `department`: Filter by department
- `isActive`: Filter by active status
- `search`: Search by name or email

**Response (200):**
```json
{
  "users": [
    {
      "id": "507f1f77bcf86cd799439011",
      "name": "John Doe",
      "email": "john@example.com",
      "role": "user",
      "department": "Manufacturing",
      "isActive": true,
      "lastActiveAt": "2024-01-15T10:30:00Z"
    }
  ],
  "pagination": { ... }
}
```

---

## Assessment Endpoints

### GET /assessments

Get list of assessments.

**Query Parameters:**
- `status`: Filter by status (draft, scheduled, in_progress, completed, cancelled)
- `type`: Filter by type (product, process, service, compliance)
- `department`: Filter by department
- `priority`: Filter by priority (low, medium, high, critical)
- `assignedTo`: Filter by assigned user ID
- `createdBy`: Filter by creator user ID
- `search`: Search in title, description, and tags
- `startDate`: Filter by creation date (from)
- `endDate`: Filter by creation date (to)

**Response (200):**
```json
{
  "assessments": [
    {
      "id": "507f1f77bcf86cd799439011",
      "title": "Product Quality Assessment",
      "description": "Quality assessment for Widget A100",
      "type": "product",
      "department": "Manufacturing",
      "status": "completed",
      "priority": "high",
      "overallScore": 89,
      "dueDate": "2024-01-30T00:00:00Z",
      "createdAt": "2024-01-15T10:30:00Z",
      "createdBy": {
        "id": "507f1f77bcf86cd799439012",
        "name": "Jane Smith"
      },
      "assignedTo": [
        {
          "id": "507f1f77bcf86cd799439013",
          "name": "Bob Johnson"
        }
      ],
      "tags": ["product", "quality", "widget"]
    }
  ],
  "pagination": { ... }
}
```

### GET /assessments/:id

Get specific assessment details.

**Response (200):**
```json
{
  "assessment": {
    "id": "507f1f77bcf86cd799439011",
    "title": "Product Quality Assessment",
    "description": "Detailed quality assessment for Widget A100",
    "type": "product",
    "department": "Manufacturing",
    "status": "completed",
    "priority": "high",
    "overallScore": 89,
    "dueDate": "2024-01-30T00:00:00Z",
    "scheduledDate": "2024-01-25T09:00:00Z",
    "completedDate": "2024-01-28T16:30:00Z",
    "criteria": [
      {
        "id": "material_quality",
        "name": "Material Quality",
        "description": "Assessment of raw material quality",
        "weight": 0.3,
        "score": 85,
        "notes": "Materials meet all specifications"
      }
    ],
    "metrics": {
      "efficiency": 0.85,
      "reliability": 0.92,
      "performance": 0.88,
      "safety": 0.95,
      "usability": 0.78
    },
    "attachments": [
      {
        "filename": "test_results.pdf",
        "originalName": "Test Results.pdf",
        "size": 1024576,
        "uploadedAt": "2024-01-16T10:00:00Z"
      }
    ],
    "comments": [
      {
        "id": "comment1",
        "text": "Initial assessment completed successfully",
        "author": {
          "id": "507f1f77bcf86cd799439012",
          "name": "Jane Smith"
        },
        "createdAt": "2024-01-16T10:00:00Z"
      }
    ],
    "aiAnalysis": {
      "qualityPrediction": {
        "score": 91,
        "confidence": 0.87
      },
      "anomalies": [],
      "recommendations": [
        {
          "category": "improvement",
          "priority": "medium",
          "title": "Enhance Material Screening",
          "description": "Consider additional quality checks",
          "estimatedImpact": 5
        }
      ],
      "processedAt": "2024-01-28T17:00:00Z"
    }
  }
}
```

### POST /assessments

Create new assessment.

**Request Body:**
```json
{
  "title": "New Product Assessment",
  "description": "Assessment for new product line",
  "type": "product",
  "department": "Manufacturing",
  "priority": "high",
  "dueDate": "2024-02-15T00:00:00Z",
  "assignedTo": ["507f1f77bcf86cd799439013"],
  "criteria": [
    {
      "name": "Material Quality",
      "description": "Raw material quality assessment",
      "weight": 0.4
    }
  ],
  "tags": ["product", "new", "manufacturing"]
}
```

**Response (201):**
```json
{
  "message": "Assessment created successfully",
  "assessment": { ... }
}
```

### PUT /assessments/:id

Update existing assessment.

**Request Body:**
```json
{
  "title": "Updated Assessment Title",
  "status": "in_progress",
  "metrics": {
    "efficiency": 0.87,
    "reliability": 0.91
  }
}
```

**Response (200):**
```json
{
  "message": "Assessment updated successfully",
  "assessment": { ... }
}
```

### DELETE /assessments/:id

Delete assessment (only drafts can be deleted).

**Response (200):**
```json
{
  "message": "Assessment deleted successfully"
}
```

### POST /assessments/:id/comments

Add comment to assessment.

**Request Body:**
```json
{
  "text": "Assessment looks good, ready for approval",
  "isPrivate": false
}
```

**Response (201):**
```json
{
  "message": "Comment added successfully",
  "comment": {
    "id": "comment123",
    "text": "Assessment looks good, ready for approval",
    "author": {
      "id": "507f1f77bcf86cd799439012",
      "name": "Jane Smith"
    },
    "createdAt": "2024-01-16T14:30:00Z"
  }
}
```

---

## Quality Metrics Endpoints

### GET /quality-metrics

Get list of quality metrics.

**Query Parameters:**
- `type`: Filter by metric type
- `department`: Filter by department
- `isActive`: Filter by active status

**Response (200):**
```json
{
  "metrics": [
    {
      "id": "507f1f77bcf86cd799439014",
      "name": "Efficiency",
      "description": "Measures process efficiency",
      "type": "efficiency",
      "department": "All",
      "unit": "%",
      "weight": 0.25,
      "scale": {
        "min": 0,
        "max": 100,
        "optimal": 90
      },
      "benchmarks": {
        "excellent": { "min": 90, "max": 100 },
        "good": { "min": 80, "max": 89 },
        "fair": { "min": 70, "max": 79 },
        "poor": { "min": 0, "max": 69 }
      },
      "isActive": true
    }
  ]
}
```

### POST /quality-metrics

Create new quality metric (Admin only).

**Request Body:**
```json
{
  "name": "Custom Metric",
  "description": "Custom quality metric for specific use case",
  "type": "custom",
  "department": "Manufacturing",
  "unit": "score",
  "weight": 0.15,
  "scale": {
    "min": 0,
    "max": 10,
    "optimal": 8
  }
}
```

---

## Analytics Endpoints

### GET /analytics/dashboard

Get dashboard analytics data.

**Query Parameters:**
- `department`: Filter by department
- `startDate`: Date range start
- `endDate`: Date range end
- `timeframe`: Predefined timeframe (7d, 30d, 90d, 1y)

**Response (200):**
```json
{
  "overview": {
    "totalAssessments": 150,
    "completedAssessments": 120,
    "averageScore": 84.5,
    "completionRate": 80,
    "pendingAssessments": 25,
    "overdueAssessments": 5
  },
  "trends": [
    {
      "period": "2024-01",
      "score": 82.3,
      "count": 45,
      "completionRate": 78
    }
  ],
  "distributions": {
    "byDepartment": {
      "Manufacturing": 45,
      "Quality Control": 35,
      "Operations": 20
    },
    "byType": {
      "product": 90,
      "process": 45,
      "service": 15
    },
    "byStatus": {
      "completed": 120,
      "in_progress": 20,
      "draft": 10
    }
  },
  "topPerformers": [
    {
      "department": "Manufacturing",
      "averageScore": 91.2,
      "assessmentCount": 25
    }
  ]
}
```

### GET /analytics/trends

Get detailed trend analysis.

**Query Parameters:**
- `metric`: Specific metric to analyze (score, efficiency, reliability, etc.)
- `department`: Filter by department
- `granularity`: Time granularity (day, week, month, quarter)
- `startDate`: Analysis start date
- `endDate`: Analysis end date

**Response (200):**
```json
{
  "trends": [
    {
      "period": "2024-01-15",
      "value": 85.2,
      "change": 2.1,
      "changePercent": 2.53
    }
  ],
  "insights": [
    {
      "type": "improvement",
      "description": "Quality scores have improved by 5% over the last month",
      "significance": "high"
    }
  ],
  "forecast": [
    {
      "period": "2024-02-15",
      "predictedValue": 87.1,
      "confidence": 0.85
    }
  ]
}
```

---

## AI/ML Endpoints

### POST /ai/predict

Get quality score prediction.

**Request Body:**
```json
{
  "features": {
    "efficiency": 0.85,
    "reliability": 0.92,
    "performance": 0.88,
    "safety": 0.95,
    "usability": 0.78
  },
  "department": "Manufacturing",
  "assessmentType": "product"
}
```

**Response (200):**
```json
{
  "prediction": 87.5,
  "confidence": 0.92,
  "factors": [
    {
      "name": "Efficiency",
      "impact": 0.25,
      "contribution": 21.25
    },
    {
      "name": "Safety",
      "impact": 0.30,
      "contribution": 28.5
    }
  ],
  "modelVersion": "1.0.0",
  "processedAt": "2024-01-15T10:30:00Z"
}
```

### POST /ai/analyze/:assessmentId

Run AI analysis on specific assessment.

**Response (200):**
```json
{
  "analysis": {
    "qualityPrediction": {
      "score": 91,
      "confidence": 0.87,
      "factors": [
        {
          "factor": "material_consistency",
          "impact": 0.2
        }
      ]
    },
    "anomalies": [
      {
        "type": "statistical",
        "severity": "medium",
        "description": "Unusual variance in reliability metrics",
        "value": 0.45,
        "expectedRange": { "min": 0.8, "max": 0.95 }
      }
    ],
    "recommendations": [
      {
        "category": "improvement",
        "priority": "high",
        "title": "Enhance Quality Control",
        "description": "Implement additional quality checkpoints",
        "estimatedImpact": 8
      }
    ],
    "modelVersion": "1.0.0",
    "processedAt": "2024-01-15T10:30:00Z"
  }
}
```

### GET /ai/models

Get list of AI models and their performance.

**Response (200):**
```json
{
  "models": [
    {
      "id": "507f1f77bcf86cd799439015",
      "name": "Quality Score Predictor",
      "type": "quality_prediction",
      "version": "1.0.0",
      "status": "active",
      "performance": {
        "accuracy": 0.87,
        "precision": 0.85,
        "recall": 0.89
      },
      "lastTrainedAt": "2024-01-10T10:00:00Z"
    }
  ]
}
```

---

## Notification Endpoints

### GET /notifications

Get user notifications.

**Query Parameters:**
- `read`: Filter by read status (true/false)
- `type`: Filter by notification type
- `limit`: Number of notifications to return

**Response (200):**
```json
{
  "notifications": [
    {
      "id": "507f1f77bcf86cd799439016",
      "title": "Assessment Completed",
      "message": "Product Quality Assessment has been completed",
      "type": "assessment",
      "priority": "medium",
      "read": false,
      "data": {
        "assessmentId": "507f1f77bcf86cd799439011",
        "assessmentTitle": "Product Quality Assessment"
      },
      "createdAt": "2024-01-15T10:30:00Z"
    }
  ],
  "unreadCount": 5
}
```

### PUT /notifications/:id/read

Mark notification as read.

**Response (200):**
```json
{
  "message": "Notification marked as read"
}
```

### PUT /notifications/read-all

Mark all notifications as read.

**Response (200):**
```json
{
  "message": "All notifications marked as read"
}
```

---

## Report Endpoints

### GET /reports

Get list of available reports.

**Response (200):**
```json
{
  "reports": [
    {
      "id": "507f1f77bcf86cd799439017",
      "name": "Monthly Quality Report",
      "type": "monthly",
      "department": "All",
      "generatedAt": "2024-01-01T00:00:00Z",
      "downloadUrl": "/api/reports/507f1f77bcf86cd799439017/download"
    }
  ]
}
```

### POST /reports/generate

Generate new report.

**Request Body:**
```json
{
  "type": "custom",
  "name": "Weekly Quality Report",
  "parameters": {
    "startDate": "2024-01-01T00:00:00Z",
    "endDate": "2024-01-07T23:59:59Z",
    "departments": ["Manufacturing", "Quality Control"],
    "includeCharts": true
  },
  "format": "pdf"
}
```

**Response (202):**
```json
{
  "message": "Report generation started",
  "jobId": "report_job_123",
  "estimatedCompletion": "2024-01-15T10:35:00Z"
}
```

### GET /reports/:id/download

Download generated report.

**Response (200):**
- Content-Type: application/pdf | application/xlsx | text/csv
- File download

---

## File Upload Endpoints

### POST /upload

Upload file attachment.

**Request:**
- Content-Type: multipart/form-data
- Max file size: 16MB
- Allowed types: PDF, DOC, DOCX, JPG, JPEG, PNG, CSV, XLSX

**Response (200):**
```json
{
  "message": "File uploaded successfully",
  "file": {
    "filename": "uploaded_file_123.pdf",
    "originalName": "document.pdf",
    "size": 1024576,
    "mimeType": "application/pdf",
    "uploadedAt": "2024-01-15T10:30:00Z"
  }
}
```

---

## WebSocket Events

Real-time updates are available through WebSocket connection at `/socket.io`.

### Events

#### Client → Server

- `join_room`: Join assessment or dashboard room
- `leave_room`: Leave room
- `assessment_update`: Update assessment in real-time

#### Server → Client

- `assessment_updated`: Assessment was updated
- `new_notification`: New notification received
- `dashboard_update`: Dashboard metrics updated
- `user_activity`: User activity update

### Example Usage

```javascript
import io from 'socket.io-client';

const socket = io('http://localhost:3001');

// Join assessment room
socket.emit('join_room', { type: 'assessment', id: 'assessment_id' });

// Listen for updates
socket.on('assessment_updated', (data) => {
  console.log('Assessment updated:', data);
});

// Listen for notifications
socket.on('new_notification', (notification) => {
  console.log('New notification:', notification);
});
```

---

## SDK Examples

### JavaScript/Node.js

```javascript
const QualityAPI = require('@quality-platform/api-client');

const client = new QualityAPI({
  baseURL: 'http://localhost:3001/api',
  token: 'your_jwt_token'
});

// Get assessments
const assessments = await client.assessments.getAll({
  status: 'completed',
  department: 'Manufacturing'
});

// Create assessment
const newAssessment = await client.assessments.create({
  title: 'New Assessment',
  type: 'product',
  department: 'Manufacturing'
});

// Get AI prediction
const prediction = await client.ai.predict({
  features: {
    efficiency: 0.85,
    reliability: 0.92
  }
});
```

### Python

```python
from quality_platform import QualityAPI

client = QualityAPI(
    base_url='http://localhost:3001/api',
    token='your_jwt_token'
)

# Get dashboard analytics
analytics = client.analytics.get_dashboard(
    department='Manufacturing',
    timeframe='30d'
)

# Run AI analysis
analysis = client.ai.analyze_assessment('assessment_id')
```

---

## Changelog

### Version 1.0.0 (Current)

- Initial API release
- Authentication system
- Assessment management
- Analytics and reporting
- AI/ML integration
- Real-time WebSocket support

---

## Support

For API support and questions:

- **Documentation**: https://docs.quality-platform.com
- **Support Email**: api-support@quality-platform.com
- **GitHub Issues**: https://github.com/quality-platform/issues
- **Status Page**: https://status.quality-platform.com

---

*Last updated: January 15, 2024*