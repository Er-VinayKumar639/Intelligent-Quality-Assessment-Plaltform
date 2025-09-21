# Intelligent Quality Assessment Platform

A comprehensive quality assessment platform integrating Python AI/ML services with MERN stack technologies, featuring real-time monitoring, intelligent analytics, and professional UI design.

## Features

- **AI-Powered Quality Analysis**: Machine learning models for quality prediction and anomaly detection
- **Real-time Monitoring**: Live quality metrics and system health monitoring
- **Comprehensive Dashboard**: Interactive charts and analytics visualization
- **Assessment Management**: Create, track, and analyze quality assessments
- **Predictive Analytics**: Forecast quality trends and patterns
- **Professional UI**: Modern, responsive design with accessibility features

## Technology Stack

### Backend
- **Python Flask**: AI/ML services and data processing
- **Node.js/Express**: RESTful API and WebSocket server
- **MongoDB**: Document database for flexible data storage
- **Socket.io**: Real-time communication

### Frontend
- **React**: Modern UI library with hooks and context
- **Redux Toolkit**: State management
- **Chart.js**: Data visualization
- **Tailwind CSS**: Utility-first CSS framework

### AI/ML
- **Scikit-learn**: Machine learning algorithms
- **Pandas/NumPy**: Data processing and analysis
- **TensorFlow/PyTorch**: Deep learning (optional)

## Quick Start

### Prerequisites
- Node.js 16+
- Python 3.8+
- MongoDB 5.0+
- Docker (optional)

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd intelligent-quality-assessment-platform
```

2. Install backend dependencies:
```bash
# Node.js API
cd backend/nodejs_api
npm install

# Python services
cd ../python_services
pip install -r requirements.txt
```

3. Install frontend dependencies:
```bash
cd frontend
npm install
```

4. Set up environment variables:
```bash
# Copy example environment files
cp config/environment/.env.development.example .env
```

5. Start services:
```bash
# Start MongoDB
mongod

# Start Python AI service
cd backend/python_services
python app.py

# Start Node.js API
cd backend/nodejs_api
npm run dev

# Start React frontend
cd frontend
npm start
```

### Using Docker

1. Start all services:
```bash
docker-compose up -d
```

2. Access the application:
- Frontend: http://localhost:3000
- API: http://localhost:3001
- Python ML Service: http://localhost:5000

## Project Structure

```
intelligent-quality-assessment-platform/
├── backend/
│   ├── python_services/         # AI/ML services
│   │   ├── models/             # ML models
│   │   ├── services/           # Business logic
│   │   ├── api/               # API routes
│   │   └── utils/             # Utilities
│   └── nodejs_api/            # Express.js API
│       ├── routes/            # API routes
│       ├── models/            # Data models
│       ├── middleware/        # Custom middleware
│       └── services/          # Service layer
├── frontend/                  # React application
│   ├── src/
│   │   ├── components/        # React components
│   │   ├── services/          # API services
│   │   ├── store/             # Redux store
│   │   └── utils/             # Utilities
│   └── public/                # Static files
├── database/                  # Database configuration
├── config/                    # Configuration files
└── docs/                      # Documentation
```

## API Documentation

### Authentication Endpoints
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `GET /api/auth/profile` - Get user profile

### Assessment Endpoints
- `GET /api/assessments` - List assessments
- `POST /api/assessments` - Create assessment
- `PUT /api/assessments/:id` - Update assessment
- `DELETE /api/assessments/:id` - Delete assessment
- `POST /api/assessments/:id/analyze` - Run AI analysis

### Analytics Endpoints
- `GET /api/analytics/dashboard` - Dashboard data
- `GET /api/analytics/trends` - Quality trends
- `GET /api/analytics/insights` - AI insights
- `POST /api/analytics/forecast` - Generate forecast

### ML Service Endpoints
- `POST /api/ml/predict-quality` - Quality prediction
- `POST /api/ml/detect-anomalies` - Anomaly detection
- `POST /api/ml/comprehensive-analysis` - Full analysis

## Development

### Running Tests
```bash
# Backend tests
cd backend/nodejs_api
npm test

cd ../python_services
pytest

# Frontend tests
cd frontend
npm test
```

### Code Quality
```bash
# Linting
npm run lint
npm run lint:fix

# Python formatting
cd backend/python_services
black .
flake8 .
```

## Deployment

### Production Build
```bash
# Build frontend
cd frontend
npm run build

# Build Docker images
docker-compose -f docker-compose.prod.yml build
docker-compose -f docker-compose.prod.yml up -d
```

### Environment Configuration
Set the following environment variables for production:

- `NODE_ENV=production`
- `MONGODB_URI=<production-mongodb-url>`
- `JWT_SECRET=<strong-jwt-secret>`
- `PYTHON_SERVICE_URL=<python-service-url>`

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make changes with tests
4. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

For support and questions, please open an issue or contact the development team.