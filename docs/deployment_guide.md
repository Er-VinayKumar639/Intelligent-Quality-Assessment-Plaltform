# Deployment Guide

## Quality Assessment Platform Deployment Guide

This comprehensive guide covers various deployment scenarios for the Quality Assessment Platform, from development setup to production deployment with high availability and scalability considerations.

---

## Table of Contents

- [Prerequisites](#prerequisites)
- [Development Deployment](#development-deployment)
- [Production Deployment](#production-deployment)
- [Docker Deployment](#docker-deployment)
- [Cloud Deployment](#cloud-deployment)
- [Environment Configuration](#environment-configuration)
- [Database Setup](#database-setup)
- [Security Configuration](#security-configuration)
- [Monitoring and Logging](#monitoring-and-logging)
- [Backup and Recovery](#backup-and-recovery)
- [Troubleshooting](#troubleshooting)

---

## Prerequisites

### System Requirements

#### Minimum Requirements
- **CPU**: 2 cores
- **RAM**: 4GB
- **Storage**: 20GB SSD
- **Network**: 100 Mbps

#### Recommended for Production
- **CPU**: 4+ cores
- **RAM**: 8GB+
- **Storage**: 50GB+ SSD
- **Network**: 1 Gbps

### Software Dependencies

#### Required Software
- **Node.js**: v16.0.0 or higher
- **MongoDB**: v5.0 or higher
- **Redis**: v6.0 or higher (for caching and sessions)
- **Python**: v3.9+ (for ML services)
- **Docker**: v20.0+ (for containerized deployment)
- **Nginx**: v1.20+ (for reverse proxy)

#### Optional Software
- **PM2**: Process manager for Node.js
- **Let's Encrypt**: SSL certificate management
- **Elasticsearch**: Enhanced logging and analytics
- **Prometheus**: Monitoring and metrics

---

## Development Deployment

### Quick Start

1. **Clone Repository**
   ```bash
   git clone https://github.com/your-org/quality-assessment-platform.git
   cd quality-assessment-platform
   ```

2. **Install Dependencies**
   ```bash
   # Backend dependencies
   npm install

   # Frontend dependencies
   cd frontend
   npm install
   cd ..

   # Python ML service dependencies
   cd ml-service
   pip install -r requirements.txt
   cd ..
   ```

3. **Setup Environment**
   ```bash
   # Copy environment template
   cp .env.example .env.development
   
   # Edit environment variables
   nano .env.development
   ```

4. **Start Services**
   ```bash
   # Start MongoDB (if not using Docker)
   mongod --dbpath ./data/db

   # Start Redis (if not using Docker)
   redis-server

   # Start backend API
   npm run dev

   # Start frontend (in new terminal)
   cd frontend
   npm start

   # Start ML service (in new terminal)
   cd ml-service
   python app.py
   ```

5. **Initialize Database**
   ```bash
   # Run migrations
   npm run migrate

   # Seed development data
   npm run seed
   ```

6. **Access Application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:3001
   - ML Service: http://localhost:8000

### Development with Docker

```bash
# Start all services with Docker Compose
docker-compose -f docker-compose.dev.yml up -d

# View logs
docker-compose -f docker-compose.dev.yml logs -f

# Stop services
docker-compose -f docker-compose.dev.yml down
```

---

## Production Deployment

### Server Preparation

1. **Update System**
   ```bash
   sudo apt update && sudo apt upgrade -y
   ```

2. **Install Required Software**
   ```bash
   # Install Node.js
   curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
   sudo apt-get install -y nodejs

   # Install MongoDB
   wget -qO - https://www.mongodb.org/static/pgp/server-5.0.asc | sudo apt-key add -
   echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/5.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-5.0.list
   sudo apt-get update
   sudo apt-get install -y mongodb-org

   # Install Redis
   sudo apt install redis-server -y

   # Install Python
   sudo apt install python3 python3-pip -y

   # Install Nginx
   sudo apt install nginx -y

   # Install PM2
   sudo npm install -g pm2
   ```

3. **Create Application User**
   ```bash
   sudo useradd -m -s /bin/bash qualityapp
   sudo usermod -aG sudo qualityapp
   ```

### Application Deployment

1. **Deploy Application**
   ```bash
   # Switch to app user
   sudo su - qualityapp

   # Clone repository
   git clone https://github.com/your-org/quality-assessment-platform.git
   cd quality-assessment-platform

   # Install dependencies
   npm ci --production
   cd frontend
   npm ci --production
   npm run build
   cd ../ml-service
   pip3 install -r requirements.txt
   cd ..
   ```

2. **Configure Environment**
   ```bash
   # Copy production environment
   cp config/environment/.env.production .env

   # Generate secure secrets
   openssl rand -base64 32  # JWT_SECRET
   openssl rand -base64 32  # ENCRYPTION_KEY

   # Edit environment file
   nano .env
   ```

3. **Database Setup**
   ```bash
   # Run migrations
   NODE_ENV=production npm run migrate

   # Create admin user
   NODE_ENV=production npm run create-admin
   ```

4. **Build Frontend**
   ```bash
   cd frontend
   npm run build
   cd ..
   ```

### Process Management with PM2

1. **Create PM2 Ecosystem File**
   ```javascript
   // ecosystem.config.js
   module.exports = {
     apps: [
       {
         name: 'quality-api',
         script: 'server.js',
         cwd: '/home/qualityapp/quality-assessment-platform',
         instances: 'max',
         exec_mode: 'cluster',
         env: {
           NODE_ENV: 'production',
           PORT: 3001
         },
         error_file: '/var/log/quality-app/api-error.log',
         out_file: '/var/log/quality-app/api-out.log',
         log_file: '/var/log/quality-app/api.log',
         max_memory_restart: '1G'
       },
       {
         name: 'quality-ml',
         script: 'app.py',
         interpreter: 'python3',
         cwd: '/home/qualityapp/quality-assessment-platform/ml-service',
         instances: 2,
         env: {
           FLASK_ENV: 'production',
           PORT: 8000
         },
         error_file: '/var/log/quality-app/ml-error.log',
         out_file: '/var/log/quality-app/ml-out.log',
         log_file: '/var/log/quality-app/ml.log'
       }
     ]
   };
   ```

2. **Start Applications**
   ```bash
   # Create log directory
   sudo mkdir -p /var/log/quality-app
   sudo chown qualityapp:qualityapp /var/log/quality-app

   # Start applications
   pm2 start ecosystem.config.js

   # Save PM2 configuration
   pm2 save

   # Setup PM2 startup
   pm2 startup
   sudo env PATH=$PATH:/usr/bin /usr/lib/node_modules/pm2/bin/pm2 startup systemd -u qualityapp --hp /home/qualityapp
   ```

### Nginx Configuration

1. **Configure Nginx**
   ```bash
   # Remove default site
   sudo rm /etc/nginx/sites-enabled/default

   # Copy our nginx configuration
   sudo cp config/nginx.conf /etc/nginx/sites-available/quality-platform
   sudo ln -s /etc/nginx/sites-available/quality-platform /etc/nginx/sites-enabled/

   # Test configuration
   sudo nginx -t

   # Start Nginx
   sudo systemctl start nginx
   sudo systemctl enable nginx
   ```

2. **SSL Configuration with Let's Encrypt**
   ```bash
   # Install Certbot
   sudo apt install certbot python3-certbot-nginx -y

   # Obtain SSL certificate
   sudo certbot --nginx -d your-domain.com -d www.your-domain.com

   # Auto-renewal
   sudo crontab -e
   # Add: 0 12 * * * /usr/bin/certbot renew --quiet
   ```

---

## Docker Deployment

### Production Docker Setup

1. **Build Images**
   ```bash
   # Build all images
   docker-compose -f docker-compose.prod.yml build

   # Or build individually
   docker build -t quality-frontend -f Dockerfile.frontend .
   docker build -t quality-api -f Dockerfile.api .
   docker build -t quality-ml -f Dockerfile.ml .
   ```

2. **Configure Environment**
   ```bash
   # Create production environment file
   cp .env.example .env.production
   
   # Edit production settings
   nano .env.production
   ```

3. **Deploy with Docker Compose**
   ```bash
   # Deploy production stack
   docker-compose -f docker-compose.prod.yml up -d

   # Scale services
   docker-compose -f docker-compose.prod.yml up -d --scale api=3 --scale ml-service=2

   # View logs
   docker-compose -f docker-compose.prod.yml logs -f

   # Monitor resources
   docker stats
   ```

### Docker Swarm Deployment

1. **Initialize Swarm**
   ```bash
   # Initialize swarm on manager node
   docker swarm init --advertise-addr <MANAGER-IP>

   # Join worker nodes
   docker swarm join --token <TOKEN> <MANAGER-IP>:2377
   ```

2. **Deploy Stack**
   ```bash
   # Deploy application stack
   docker stack deploy -c docker-compose.prod.yml quality-platform

   # Scale services
   docker service scale quality-platform_api=3
   docker service scale quality-platform_ml-service=2

   # Monitor services
   docker service ls
   docker service logs quality-platform_api
   ```

### Kubernetes Deployment

1. **Prepare Kubernetes Manifests**
   ```yaml
   # k8s/namespace.yaml
   apiVersion: v1
   kind: Namespace
   metadata:
     name: quality-platform

   ---
   # k8s/configmap.yaml
   apiVersion: v1
   kind: ConfigMap
   metadata:
     name: quality-config
     namespace: quality-platform
   data:
     NODE_ENV: "production"
     # Other non-sensitive config
   ```

2. **Deploy to Kubernetes**
   ```bash
   # Apply manifests
   kubectl apply -f k8s/

   # Check deployment
   kubectl get pods -n quality-platform
   kubectl get services -n quality-platform

   # Scale deployment
   kubectl scale deployment quality-api --replicas=3 -n quality-platform
   ```

---

## Cloud Deployment

### AWS Deployment

#### Using AWS ECS

1. **Create Task Definitions**
   ```json
   {
     "family": "quality-platform-api",
     "networkMode": "awsvpc",
     "requiresCompatibilities": ["FARGATE"],
     "cpu": "512",
     "memory": "1024",
     "containerDefinitions": [
       {
         "name": "api",
         "image": "your-registry/quality-api:latest",
         "portMappings": [
           {
             "containerPort": 3001,
             "protocol": "tcp"
           }
         ],
         "environment": [
           {
             "name": "NODE_ENV",
             "value": "production"
           }
         ],
         "logConfiguration": {
           "logDriver": "awslogs",
           "options": {
             "awslogs-group": "/ecs/quality-platform",
             "awslogs-region": "us-east-1",
             "awslogs-stream-prefix": "api"
           }
         }
       }
     ]
   }
   ```

2. **Create ECS Service**
   ```bash
   # Create ECS cluster
   aws ecs create-cluster --cluster-name quality-platform

   # Create service
   aws ecs create-service \
     --cluster quality-platform \
     --service-name quality-api \
     --task-definition quality-platform-api \
     --desired-count 2 \
     --launch-type FARGATE \
     --network-configuration "awsvpcConfiguration={subnets=[subnet-xxx],securityGroups=[sg-xxx],assignPublicIp=ENABLED}"
   ```

#### Using AWS Lambda (Serverless)

1. **Install Serverless Framework**
   ```bash
   npm install -g serverless
   npm install serverless-offline
   ```

2. **Configure Serverless**
   ```yaml
   # serverless.yml
   service: quality-platform-api

   provider:
     name: aws
     runtime: nodejs18.x
     region: us-east-1
     stage: ${opt:stage, 'dev'}
     environment:
       NODE_ENV: ${self:provider.stage}
       MONGODB_URI: ${env:MONGODB_URI}

   functions:
     api:
       handler: lambda.handler
       events:
         - http:
             path: /{proxy+}
             method: ANY
             cors: true

   plugins:
     - serverless-offline
   ```

### Google Cloud Platform

1. **Deploy to Google Cloud Run**
   ```bash
   # Build and push image
   gcloud builds submit --tag gcr.io/PROJECT_ID/quality-api

   # Deploy to Cloud Run
   gcloud run deploy quality-api \
     --image gcr.io/PROJECT_ID/quality-api \
     --platform managed \
     --region us-central1 \
     --allow-unauthenticated \
     --set-env-vars "NODE_ENV=production"
   ```

### Microsoft Azure

1. **Deploy to Azure Container Instances**
   ```bash
   # Create resource group
   az group create --name quality-platform --location eastus

   # Deploy container
   az container create \
     --resource-group quality-platform \
     --name quality-api \
     --image your-registry/quality-api:latest \
     --dns-name-label quality-platform \
     --ports 3001 \
     --environment-variables NODE_ENV=production
   ```

---

## Environment Configuration

### Production Environment Variables

```bash
# Application
NODE_ENV=production
PORT=3001
REACT_APP_API_URL=https://api.yourdomain.com
REACT_APP_BASE_URL=https://yourdomain.com

# Database
MONGODB_URI=mongodb://username:password@localhost:27017/quality_assessment
REDIS_URL=redis://localhost:6379

# Security
JWT_SECRET=your-super-secure-jwt-secret-key
JWT_EXPIRES_IN=24h
ENCRYPTION_KEY=32-character-encryption-key
SESSION_SECRET=your-session-secret-key

# Email
SMTP_HOST=smtp.yourdomain.com
SMTP_PORT=587
SMTP_USER=noreply@yourdomain.com
SMTP_PASSWORD=smtp-password
SMTP_FROM_EMAIL=noreply@yourdomain.com

# File Upload
UPLOAD_PATH=/var/uploads
MAX_FILE_SIZE=16777216

# Monitoring
ENABLE_LOGGING=true
LOG_LEVEL=info
SENTRY_DSN=your-sentry-dsn

# Performance
ENABLE_CACHE=true
CACHE_TTL=3600
```

### Security Configuration

1. **Generate Secure Secrets**
   ```bash
   # Generate JWT secret
   openssl rand -base64 64

   # Generate encryption key
   openssl rand -hex 32

   # Generate session secret
   openssl rand -base64 32
   ```

2. **Configure Firewall**
   ```bash
   # Ubuntu UFW
   sudo ufw enable
   sudo ufw allow 22    # SSH
   sudo ufw allow 80    # HTTP
   sudo ufw allow 443   # HTTPS
   sudo ufw deny 3001   # Block direct API access
   sudo ufw deny 27017  # Block direct MongoDB access
   ```

3. **SSL/TLS Configuration**
   ```bash
   # Generate self-signed certificate (development)
   openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
     -keyout /etc/ssl/private/quality-platform.key \
     -out /etc/ssl/certs/quality-platform.crt

   # Or use Let's Encrypt (production)
   certbot --nginx -d yourdomain.com
   ```

---

## Database Setup

### MongoDB Configuration

1. **Production MongoDB Setup**
   ```bash
   # Install MongoDB
   sudo apt-get install -y mongodb-org

   # Configure MongoDB
   sudo nano /etc/mongod.conf
   ```

2. **MongoDB Configuration File**
   ```yaml
   # /etc/mongod.conf
   storage:
     dbPath: /var/lib/mongodb
     journal:
       enabled: true

   systemLog:
     destination: file
     logAppend: true
     path: /var/log/mongodb/mongod.log

   net:
     port: 27017
     bindIp: 127.0.0.1

   security:
     authorization: enabled

   replication:
     replSetName: "quality-platform-rs"
   ```

3. **Create Database and Users**
   ```javascript
   // Connect to MongoDB
   mongo

   // Create admin user
   use admin
   db.createUser({
     user: "admin",
     pwd: "secure-admin-password",
     roles: ["root"]
   })

   // Create application user
   use quality_assessment
   db.createUser({
     user: "qualityapp",
     pwd: "secure-app-password",
     roles: [
       { role: "readWrite", db: "quality_assessment" }
     ]
   })
   ```

### Redis Configuration

1. **Configure Redis**
   ```bash
   # Edit Redis configuration
   sudo nano /etc/redis/redis.conf

   # Key settings:
   # maxmemory 256mb
   # maxmemory-policy allkeys-lru
   # requirepass your-redis-password
   # bind 127.0.0.1

   # Restart Redis
   sudo systemctl restart redis-server
   ```

### Database Backup

1. **MongoDB Backup Script**
   ```bash
   #!/bin/bash
   # backup-mongodb.sh
   
   DATE=$(date +%Y%m%d_%H%M%S)
   BACKUP_DIR="/var/backups/mongodb"
   
   # Create backup directory
   mkdir -p $BACKUP_DIR
   
   # Perform backup
   mongodump --host localhost --port 27017 \
     --username qualityapp --password password \
     --db quality_assessment \
     --out $BACKUP_DIR/$DATE
   
   # Compress backup
   tar -czf $BACKUP_DIR/mongodb_backup_$DATE.tar.gz $BACKUP_DIR/$DATE
   rm -rf $BACKUP_DIR/$DATE
   
   # Keep only last 7 days of backups
   find $BACKUP_DIR -name "*.tar.gz" -mtime +7 -delete
   ```

2. **Automated Backups**
   ```bash
   # Add to crontab
   crontab -e
   # Add: 0 2 * * * /path/to/backup-mongodb.sh
   ```

---

## Monitoring and Logging

### Application Monitoring

1. **PM2 Monitoring**
   ```bash
   # Install PM2 monitoring
   pm2 install pm2-server-monit

   # View real-time monitoring
   pm2 monit

   # Setup web monitoring
   pm2 web
   ```

2. **Health Checks**
   ```javascript
   // health-check.js
   const http = require('http');

   const options = {
     hostname: 'localhost',
     port: 3001,
     path: '/health',
     timeout: 5000
   };

   const req = http.request(options, (res) => {
     if (res.statusCode === 200) {
       console.log('Health check passed');
       process.exit(0);
     } else {
       console.log('Health check failed');
       process.exit(1);
     }
   });

   req.on('error', () => {
     console.log('Health check failed');
     process.exit(1);
   });

   req.end();
   ```

### Logging Configuration

1. **Application Logging**
   ```javascript
   // logger.js
   const winston = require('winston');

   const logger = winston.createLogger({
     level: process.env.LOG_LEVEL || 'info',
     format: winston.format.combine(
       winston.format.timestamp(),
       winston.format.errors({ stack: true }),
       winston.format.json()
     ),
     transports: [
       new winston.transports.File({
         filename: '/var/log/quality-app/error.log',
         level: 'error'
       }),
       new winston.transports.File({
         filename: '/var/log/quality-app/combined.log'
       })
     ]
   });

   if (process.env.NODE_ENV !== 'production') {
     logger.add(new winston.transports.Console({
       format: winston.format.simple()
     }));
   }

   module.exports = logger;
   ```

2. **Log Rotation**
   ```bash
   # /etc/logrotate.d/quality-platform
   /var/log/quality-app/*.log {
     daily
     missingok
     rotate 30
     compress
     notifempty
     create 0644 qualityapp qualityapp
     postrotate
       pm2 reloadLogs
     endscript
   }
   ```

---

## Backup and Recovery

### Backup Strategy

1. **Automated Backup Script**
   ```bash
   #!/bin/bash
   # comprehensive-backup.sh

   DATE=$(date +%Y%m%d_%H%M%S)
   BACKUP_ROOT="/var/backups/quality-platform"

   # MongoDB backup
   mongodump --out $BACKUP_ROOT/$DATE/mongodb

   # Application files backup
   tar -czf $BACKUP_ROOT/$DATE/app-files.tar.gz /home/qualityapp/quality-assessment-platform

   # Configuration backup
   tar -czf $BACKUP_ROOT/$DATE/config.tar.gz /etc/nginx /etc/mongod.conf

   # Upload to cloud storage (optional)
   aws s3 sync $BACKUP_ROOT/$DATE s3://your-backup-bucket/quality-platform/$DATE
   ```

### Disaster Recovery

1. **Recovery Procedures**
   ```bash
   # Restore MongoDB
   mongorestore --drop /path/to/backup/mongodb

   # Restore application files
   tar -xzf app-files.tar.gz -C /

   # Restart services
   pm2 restart all
   sudo systemctl restart nginx
   ```

---

## Troubleshooting

### Common Issues

1. **Application Won't Start**
   ```bash
   # Check logs
   pm2 logs

   # Check port availability
   sudo netstat -tlnp | grep :3001

   # Check environment variables
   pm2 show quality-api
   ```

2. **Database Connection Issues**
   ```bash
   # Check MongoDB status
   sudo systemctl status mongod

   # Check MongoDB logs
   sudo tail -f /var/log/mongodb/mongod.log

   # Test connection
   mongo --host localhost --port 27017 -u username -p
   ```

3. **High Memory Usage**
   ```bash
   # Check process memory usage
   ps aux --sort=-%mem | head

   # Check Node.js memory leaks
   pm2 restart quality-api --max-memory-restart 1G
   ```

4. **SSL Certificate Issues**
   ```bash
   # Check certificate expiry
   openssl x509 -in /etc/ssl/certs/quality-platform.crt -noout -dates

   # Renew Let's Encrypt certificate
   sudo certbot renew

   # Test SSL configuration
   nginx -t
   ```

### Performance Optimization

1. **Database Optimization**
   ```javascript
   // Add indexes
   db.assessments.createIndex({ "department": 1, "status": 1 })
   db.assessments.createIndex({ "createdAt": -1 })
   db.users.createIndex({ "email": 1 }, { unique: true })
   ```

2. **Application Optimization**
   ```bash
   # Enable gzip compression
   # Add to nginx.conf
   gzip on;
   gzip_types text/plain text/css application/json application/javascript;

   # Optimize PM2 configuration
   pm2 restart quality-api --max-memory-restart 1G
   ```

### Monitoring Commands

```bash
# System resources
htop
df -h
free -h

# Application status
pm2 status
pm2 logs --lines 100

# Database status
mongo --eval "db.serverStatus()"

# Nginx status
sudo systemctl status nginx
sudo nginx -T
```

---

## Maintenance

### Regular Maintenance Tasks

1. **Weekly Tasks**
   - Review application logs
   - Check disk usage
   - Verify backup integrity
   - Update security patches

2. **Monthly Tasks**
   - Update dependencies
   - Review performance metrics
   - Clean up old log files
   - Database optimization

3. **Quarterly Tasks**
   - Full security audit
   - Disaster recovery testing
   - Capacity planning review
   - Documentation updates

### Update Procedures

1. **Application Updates**
   ```bash
   # Backup current version
   ./backup-mongodb.sh

   # Pull latest code
   git pull origin main

   # Install dependencies
   npm ci --production

   # Run migrations
   npm run migrate

   # Restart applications
   pm2 restart all
   ```

2. **System Updates**
   ```bash
   # Update system packages
   sudo apt update && sudo apt upgrade -y

   # Update Node.js
   npm install -g n
   n latest

   # Update PM2
   npm install -g pm2@latest
   pm2 update
   ```

---

*For additional support or questions, please refer to the project documentation or contact the development team.*

*Last updated: January 15, 2024*