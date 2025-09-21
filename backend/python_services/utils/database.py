from pymongo import MongoClient
from flask_pymongo import PyMongo
import os
import logging
from urllib.parse import quote_plus
from datetime import datetime, timedelta

logger = logging.getLogger(__name__)

# Global database connection
_db = None
_mongo = None


def init_db(app):
    """Initialize database connection with Flask app"""
    global _mongo, _db
    
    try:
        # Get MongoDB configuration
        mongodb_uri = app.config.get('MONGODB_URI', 'mongodb://localhost:27017/quality_assessment')
        
        # Log connection attempt (hide credentials)
        safe_uri = _get_safe_uri_for_logging(mongodb_uri)
        logger.info(f"Attempting database connection to: {safe_uri}")
        
        # Initialize PyMongo
        app.config['MONGO_URI'] = mongodb_uri
        _mongo = PyMongo(app)
        _db = _mongo.db
        
        # Test connection - FIXED: Use _mongo.cx (client) instead of _db.admin
        _mongo.cx.admin.command('ping')
        
        logger.info("✅ Database connection established successfully")
        
        # Create indexes
        try:
            create_indexes()
            logger.info("✅ Database indexes created successfully")
        except Exception as idx_error:
            logger.warning(f"⚠️ Could not create indexes: {idx_error}")
        
        return True
        
    except Exception as e:
        logger.error(f"❌ Database connection failed: {str(e)}")
        return False


def get_db():
    """Get database instance"""
    global _db
    
    if _db is None:
        # Initialize standalone connection if not using Flask app context
        try:
            mongodb_uri = os.getenv('MONGODB_URI', 'mongodb://localhost:27017/quality_assessment')
            
            if not mongodb_uri or mongodb_uri.strip() == '':
                logger.warning("MONGODB_URI not set, using default localhost")
                mongodb_uri = 'mongodb://localhost:27017/quality_assessment'
            
            # Log connection attempt (hide credentials)
            safe_uri = _get_safe_uri_for_logging(mongodb_uri)
            logger.info(f"Attempting standalone database connection to: {safe_uri}")
            
            client = MongoClient(
                mongodb_uri,
                serverSelectionTimeoutMS=10000,  # 10 second timeout for Atlas
                connectTimeoutMS=10000,
                socketTimeoutMS=10000,
                retryWrites=True,
                w='majority'
            )
            
            # Get database name from URI - FIXED: Proper Atlas URI parsing
            db_name = _extract_database_name(mongodb_uri)
            _db = client[db_name]
            
            # Test connection - FIXED: Use client.admin.command()
            client.admin.command('ping')
            
            logger.info(f"✅ Standalone database connection established to: {db_name}")
            
        except Exception as e:
            logger.error(f"❌ Standalone database connection failed: {str(e)}")
            logger.warning("⚠️ Running in standalone mode without database")
            return None
    
    return _db


def _get_safe_uri_for_logging(mongodb_uri):
    """Get URI safe for logging (hide credentials)"""
    try:
        if '@' in mongodb_uri:
            # Hide username:password part
            protocol_part = mongodb_uri.split('://')[0]
            remaining_part = mongodb_uri.split('@')[1]
            return f"{protocol_part}://***@{remaining_part}"
        else:
            return mongodb_uri
    except:
        return "***"


def _extract_database_name(mongodb_uri):
    """Extract database name from MongoDB URI"""
    try:
        if 'mongodb+srv://' in mongodb_uri:
            # Atlas URI: mongodb+srv://user:pass@cluster.mongodb.net/dbname?options
            if '@' in mongodb_uri:
                after_at = mongodb_uri.split('@')[1]
                if '/' in after_at:
                    db_part = after_at.split('/')[1]
                    if '?' in db_part:
                        db_name = db_part.split('?')[0]
                    else:
                        db_name = db_part
                    return db_name if db_name else 'quality_assessment'
        elif 'mongodb://' in mongodb_uri:
            # Regular URI: mongodb://host:port/dbname or mongodb://user:pass@host:port/dbname
            uri_parts = mongodb_uri.split('/')
            if len(uri_parts) >= 4:
                db_part = uri_parts[3]
                if '?' in db_part:
                    db_name = db_part.split('?')[0]
                else:
                    db_name = db_part
                return db_name if db_name else 'quality_assessment'
        
        # Fallback
        return 'quality_assessment'
        
    except Exception as e:
        logger.warning(f"Could not extract database name: {e}")
        return 'quality_assessment'


def create_indexes():
    """Create database indexes for optimal performance"""
    try:
        db = get_db()
        
        if db is None:
            logger.warning("Cannot create indexes - no database connection")
            return
        
        # Assessment indexes
        assessments_collection = db.assessments
        
        # Single field indexes
        try:
            assessments_collection.create_index('created_at')
            assessments_collection.create_index('updated_at')
            assessments_collection.create_index('status')
            assessments_collection.create_index('department')
            assessments_collection.create_index('type')
            assessments_collection.create_index('assessor_id')
            assessments_collection.create_index('score')
            assessments_collection.create_index('due_date')
            
            # Compound indexes
            assessments_collection.create_index([('department', 1), ('created_at', -1)])
            assessments_collection.create_index([('status', 1), ('priority', 1)])
            assessments_collection.create_index([('type', 1), ('department', 1)])
            assessments_collection.create_index([('assessor_id', 1), ('created_at', -1)])
            
            # Text index for search
            assessments_collection.create_index([
                ('title', 'text'),
                ('description', 'text')
            ])
        except Exception as e:
            logger.warning(f"Could not create assessment indexes: {e}")
        
        # User indexes (if storing users in Python service)
        try:
            users_collection = db.users
            users_collection.create_index('email', unique=True)
            users_collection.create_index('department')
            users_collection.create_index('role')
            users_collection.create_index('created_at')
        except Exception as e:
            logger.warning(f"Could not create user indexes: {e}")
        
        # Quality metrics indexes
        try:
            quality_metrics_collection = db.quality_metrics
            quality_metrics_collection.create_index('assessment_id')
            quality_metrics_collection.create_index('timestamp')
            quality_metrics_collection.create_index([('assessment_id', 1), ('timestamp', -1)])
        except Exception as e:
            logger.warning(f"Could not create quality metrics indexes: {e}")
        
        # Analytics indexes
        try:
            analytics_collection = db.analytics_data
            analytics_collection.create_index('date')
            analytics_collection.create_index('department')
            analytics_collection.create_index([('department', 1), ('date', -1)])
        except Exception as e:
            logger.warning(f"Could not create analytics indexes: {e}")
        
        logger.info("Database indexes created successfully")
        
    except Exception as e:
        logger.error(f"Failed to create indexes: {str(e)}")


def get_collection(collection_name):
    """Get a specific collection"""
    db = get_db()
    if db is not None:
        return db[collection_name]
    return None


def test_connection():
    """Test database connection"""
    try:
        db = get_db()
        if db is None:
            return False
            
        # FIXED: Get client from database and test connection
        client = db.client
        client.admin.command('ping')
        return True
    except Exception as e:
        logger.error(f"Database connection test failed: {str(e)}")
        return False


class DatabaseManager:
    """Database manager class for advanced operations"""
    
    def __init__(self):
        self.db = get_db()
    
    def create_assessment(self, assessment_data):
        """Create a new assessment"""
        try:
            if self.db is None:
                return {
                    'success': False,
                    'error': 'Database not available'
                }
                
            result = self.db.assessments.insert_one(assessment_data)
            return {
                'success': True,
                'inserted_id': str(result.inserted_id)
            }
        except Exception as e:
            logger.error(f"Create assessment failed: {str(e)}")
            return {
                'success': False,
                'error': str(e)
            }
    
    def get_assessment(self, assessment_id):
        """Get assessment by ID"""
        try:
            if self.db is None:
                return {
                    'success': False,
                    'error': 'Database not available'
                }
                
            assessment = self.db.assessments.find_one({'_id': assessment_id})
            return {
                'success': True,
                'data': assessment
            }
        except Exception as e:
            logger.error(f"Get assessment failed: {str(e)}")
            return {
                'success': False,
                'error': str(e)
            }
    
    def update_assessment(self, assessment_id, update_data):
        """Update assessment"""
        try:
            if self.db is None:
                return {
                    'success': False,
                    'error': 'Database not available'
                }
                
            result = self.db.assessments.update_one(
                {'_id': assessment_id},
                {'$set': update_data}
            )
            return {
                'success': True,
                'modified_count': result.modified_count
            }
        except Exception as e:
            logger.error(f"Update assessment failed: {str(e)}")
            return {
                'success': False,
                'error': str(e)
            }
    
    def delete_assessment(self, assessment_id):
        """Delete assessment"""
        try:
            if self.db is None:
                return {
                    'success': False,
                    'error': 'Database not available'
                }
                
            result = self.db.assessments.delete_one({'_id': assessment_id})
            return {
                'success': True,
                'deleted_count': result.deleted_count
            }
        except Exception as e:
            logger.error(f"Delete assessment failed: {str(e)}")
            return {
                'success': False,
                'error': str(e)
            }
    
    def get_assessments_by_filter(self, filters, limit=100, skip=0, sort_by='created_at', sort_order=-1):
        """Get assessments with filters and pagination"""
        try:
            if self.db is None:
                return {
                    'success': False,
                    'error': 'Database not available'
                }
                
            cursor = self.db.assessments.find(filters)
            
            # Apply sorting
            cursor = cursor.sort(sort_by, sort_order)
            
            # Apply pagination
            cursor = cursor.skip(skip).limit(limit)
            
            # Convert to list
            assessments = list(cursor)
            
            # Get total count
            total_count = self.db.assessments.count_documents(filters)
            
            return {
                'success': True,
                'data': assessments,
                'total_count': total_count,
                'limit': limit,
                'skip': skip
            }
            
        except Exception as e:
            logger.error(f"Get assessments by filter failed: {str(e)}")
            return {
                'success': False,
                'error': str(e)
            }
    
    def aggregate_assessments(self, pipeline):
        """Perform aggregation on assessments collection"""
        try:
            if self.db is None:
                return {
                    'success': False,
                    'error': 'Database not available'
                }
                
            result = list(self.db.assessments.aggregate(pipeline))
            return {
                'success': True,
                'data': result
            }
        except Exception as e:
            logger.error(f"Assessment aggregation failed: {str(e)}")
            return {
                'success': False,
                'error': str(e)
            }
    
    def store_quality_metrics(self, assessment_id, metrics_data):
        """Store quality metrics"""
        try:
            if self.db is None:
                return {
                    'success': False,
                    'error': 'Database not available'
                }
                
            metrics_doc = {
                'assessment_id': assessment_id,
                'metrics': metrics_data,
                'timestamp': datetime.utcnow()
            }
            
            result = self.db.quality_metrics.insert_one(metrics_doc)
            
            return {
                'success': True,
                'inserted_id': str(result.inserted_id)
            }
            
        except Exception as e:
            logger.error(f"Store quality metrics failed: {str(e)}")
            return {
                'success': False,
                'error': str(e)
            }
    
    def get_quality_metrics_history(self, assessment_id=None, limit=100):
        """Get quality metrics history"""
        try:
            if self.db is None:
                return {
                    'success': False,
                    'error': 'Database not available'
                }
                
            filters = {}
            if assessment_id:
                filters['assessment_id'] = assessment_id
            
            metrics = list(
                self.db.quality_metrics
                .find(filters)
                .sort('timestamp', -1)
                .limit(limit)
            )
            
            return {
                'success': True,
                'data': metrics
            }
            
        except Exception as e:
            logger.error(f"Get quality metrics history failed: {str(e)}")
            return {
                'success': False,
                'error': str(e)
            }
    
    def store_analytics_data(self, analytics_data):
        """Store analytics data"""
        try:
            if self.db is None:
                return {
                    'success': False,
                    'error': 'Database not available'
                }
                
            analytics_doc = {
                'data': analytics_data,
                'timestamp': datetime.utcnow(),
                'date': datetime.utcnow().date().isoformat()
            }
            
            result = self.db.analytics_data.insert_one(analytics_doc)
            
            return {
                'success': True,
                'inserted_id': str(result.inserted_id)
            }
            
        except Exception as e:
            logger.error(f"Store analytics data failed: {str(e)}")
            return {
                'success': False,
                'error': str(e)
            }
    
    def cleanup_old_data(self, days_to_keep=90):
        """Clean up old data"""
        try:
            if self.db is None:
                return {
                    'success': False,
                    'error': 'Database not available'
                }
                
            cutoff_date = datetime.utcnow() - timedelta(days=days_to_keep)
            
            # Clean old quality metrics
            metrics_result = self.db.quality_metrics.delete_many({
                'timestamp': {'$lt': cutoff_date}
            })
            
            # Clean old analytics data
            analytics_result = self.db.analytics_data.delete_many({
                'timestamp': {'$lt': cutoff_date}
            })
            
            logger.info(f"Cleanup completed: {metrics_result.deleted_count} metrics, {analytics_result.deleted_count} analytics records deleted")
            
            return {
                'success': True,
                'metrics_deleted': metrics_result.deleted_count,
                'analytics_deleted': analytics_result.deleted_count
            }
            
        except Exception as e:
            logger.error(f"Data cleanup failed: {str(e)}")
            return {
                'success': False,
                'error': str(e)
            }
    
    def get_database_stats(self):
        """Get database statistics"""
        try:
            if self.db is None:
                return {
                    'success': False,
                    'error': 'Database not available'
                }
                
            stats = {}
            
            # Collection stats
            collections = ['assessments', 'quality_metrics', 'analytics_data', 'users']
            
            for collection_name in collections:
                try:
                    collection = self.db[collection_name]
                    count = collection.count_documents({})
                    
                    stats[collection_name] = {
                        'count': count,
                        'indexes': len(list(collection.list_indexes()))
                    }
                except Exception as e:
                    logger.warning(f"Could not get stats for {collection_name}: {e}")
                    stats[collection_name] = {
                        'count': 0,
                        'indexes': 0,
                        'error': str(e)
                    }
            
            # Database info
            try:
                db_stats = self.db.command('dbStats')
                
                stats['database'] = {
                    'name': self.db.name,
                    'collections': db_stats.get('collections', 0),
                    'data_size': db_stats.get('dataSize', 0),
                    'index_size': db_stats.get('indexSize', 0)
                }
            except Exception as e:
                logger.warning(f"Could not get database stats: {e}")
                stats['database'] = {
                    'name': self.db.name if self.db else 'unknown',
                    'error': str(e)
                }
            
            return {
                'success': True,
                'data': stats
            }
            
        except Exception as e:
            logger.error(f"Get database stats failed: {str(e)}")
            return {
                'success': False,
                'error': str(e)
            }


# Utility functions
def build_mongodb_uri(host='localhost', port=27017, database='quality_assessment', 
                     username=None, password=None, auth_source=None):
    """Build MongoDB URI"""
    if username and password:
        credentials = f"{quote_plus(username)}:{quote_plus(password)}@"
    else:
        credentials = ""
    
    auth_part = f"?authSource={auth_source}" if auth_source else ""
    
    return f"mongodb://{credentials}{host}:{port}/{database}{auth_part}"


def ensure_connection():
    """Ensure database connection is active"""
    try:
        db = get_db()
        if db is None:
            return False
            
        # FIXED: Get client from database
        client = db.client
        client.admin.command('ping')
        return True
    except Exception:
        # Try to reconnect
        global _db, _mongo
        _db = None
        _mongo = None
        
        try:
            db = get_db()
            return db is not None
        except Exception as e:
            logger.error(f"Failed to reconnect to database: {str(e)}")
            return False


def health_check():
    """Perform database health check"""
    try:
        db = get_db()
        
        if db is None:
            return {
                'status': 'disconnected',
                'message': 'Database not available',
                'connection': 'none'
            }
        
        # Test basic operations - FIXED: Get client from database
        client = db.client
        client.admin.command('ping')
        
        # Test collection access
        try:
            db.assessments.count_documents({}, limit=1)
            collection_access = True
        except Exception:
            collection_access = False
        
        return {
            'status': 'healthy' if collection_access else 'degraded',
            'database': db.name,
            'connection': 'active',
            'collection_access': collection_access
        }
        
    except Exception as e:
        return {
            'status': 'unhealthy',
            'error': str(e),
            'connection': 'failed'
        }


# Connection utilities
def get_connection_info():
    """Get connection information"""
    try:
        db = get_db()
        if db is None:
            return {
                'connected': False,
                'database': None
            }
        
        return {
            'connected': True,
            'database': db.name,
            'client_info': {
                'address': str(db.client.address) if hasattr(db.client, 'address') else 'unknown'
            }
        }
    except Exception as e:
        return {
            'connected': False,
            'error': str(e)
        }
