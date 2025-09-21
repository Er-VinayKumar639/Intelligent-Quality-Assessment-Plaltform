const mongoose = require('mongoose');
const { logger } = require('../middleware/errorHandler');

class DatabaseService {
  constructor() {
    this.connection = null;
    this.isConnected = false;
  }

  // Initialize database connection
  async initialize(uri = null) {
    try {
      const mongoURI = uri || process.env.MONGODB_URI || 'mongodb://localhost:27017/quality_assessment';
      
      const options = {
        useNewUrlParser: true,
        useUnifiedTopology: true,
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
        bufferMaxEntries: 0,
        retryWrites: true,
        retryReads: true
      };

      this.connection = await mongoose.connect(mongoURI, options);
      this.isConnected = true;
      
      logger.info('Database service initialized successfully');
      
      // Set up connection event handlers
      this.setupEventHandlers();
      
      return true;
    } catch (error) {
      logger.error('Database initialization failed:', error);
      this.isConnected = false;
      throw error;
    }
  }

  // Setup database connection event handlers
  setupEventHandlers() {
    mongoose.connection.on('connected', () => {
      logger.info('Database connected');
      this.isConnected = true;
    });

    mongoose.connection.on('error', (err) => {
      logger.error('Database connection error:', err);
      this.isConnected = false;
    });

    mongoose.connection.on('disconnected', () => {
      logger.warn('Database disconnected');
      this.isConnected = false;
    });

    mongoose.connection.on('reconnected', () => {
      logger.info('Database reconnected');
      this.isConnected = true;
    });
  }

  // Check connection status
  isHealthy() {
    return this.isConnected && mongoose.connection.readyState === 1;
  }

  // Get connection status
  getStatus() {
    const states = {
      0: 'disconnected',
      1: 'connected',
      2: 'connecting',
      3: 'disconnecting'
    };

    return {
      status: states[mongoose.connection.readyState] || 'unknown',
      isConnected: this.isConnected,
      host: mongoose.connection.host,
      port: mongoose.connection.port,
      name: mongoose.connection.name
    };
  }

  // Generic database operations
  async create(Model, data) {
    try {
      const document = new Model(data);
      const saved = await document.save();
      logger.debug(`Created document in ${Model.modelName}:`, saved._id);
      return { success: true, data: saved };
    } catch (error) {
      logger.error(`Create operation failed for ${Model.modelName}:`, error);
      return { success: false, error: error.message };
    }
  }

  async findById(Model, id, options = {}) {
    try {
      let query = Model.findById(id);
      
      if (options.populate) {
        query = query.populate(options.populate);
      }
      
      if (options.select) {
        query = query.select(options.select);
      }

      const document = await query.exec();
      return { success: true, data: document };
    } catch (error) {
      logger.error(`FindById operation failed for ${Model.modelName}:`, error);
      return { success: false, error: error.message };
    }
  }

  async find(Model, filter = {}, options = {}) {
    try {
      let query = Model.find(filter);
      
      if (options.populate) {
        query = query.populate(options.populate);
      }
      
      if (options.select) {
        query = query.select(options.select);
      }
      
      if (options.sort) {
        query = query.sort(options.sort);
      }
      
      if (options.limit) {
        query = query.limit(options.limit);
      }
      
      if (options.skip) {
        query = query.skip(options.skip);
      }

      const documents = await query.exec();
      return { success: true, data: documents };
    } catch (error) {
      logger.error(`Find operation failed for ${Model.modelName}:`, error);
      return { success: false, error: error.message };
    }
  }

  async update(Model, id, data, options = {}) {
    try {
      const defaultOptions = { new: true, runValidators: true, ...options };
      const updated = await Model.findByIdAndUpdate(id, data, defaultOptions);
      
      if (!updated) {
        return { success: false, error: 'Document not found' };
      }

      logger.debug(`Updated document in ${Model.modelName}:`, updated._id);
      return { success: true, data: updated };
    } catch (error) {
      logger.error(`Update operation failed for ${Model.modelName}:`, error);
      return { success: false, error: error.message };
    }
  }

  async delete(Model, id) {
    try {
      const deleted = await Model.findByIdAndDelete(id);
      
      if (!deleted) {
        return { success: false, error: 'Document not found' };
      }

      logger.debug(`Deleted document from ${Model.modelName}:`, deleted._id);
      return { success: true, data: deleted };
    } catch (error) {
      logger.error(`Delete operation failed for ${Model.modelName}:`, error);
      return { success: false, error: error.message };
    }
  }

  async count(Model, filter = {}) {
    try {
      const count = await Model.countDocuments(filter);
      return { success: true, data: count };
    } catch (error) {
      logger.error(`Count operation failed for ${Model.modelName}:`, error);
      return { success: false, error: error.message };
    }
  }

  // Pagination helper
  async paginate(Model, filter = {}, options = {}) {
    try {
      if (Model.paginate) {
        // Use mongoose-paginate-v2 if available
        const result = await Model.paginate(filter, options);
        return { success: true, data: result };
      } else {
        // Manual pagination
        const page = options.page || 1;
        const limit = options.limit || 20;
        const skip = (page - 1) * limit;

        const [documents, total] = await Promise.all([
          this.find(Model, filter, { ...options, skip, limit }),
          this.count(Model, filter)
        ]);

        if (!documents.success || !total.success) {
          throw new Error('Pagination failed');
        }

        const totalPages = Math.ceil(total.data / limit);

        return {
          success: true,
          data: {
            docs: documents.data,
            totalDocs: total.data,
            limit,
            page,
            totalPages,
            hasNextPage: page < totalPages,
            hasPrevPage: page > 1,
            nextPage: page < totalPages ? page + 1 : null,
            prevPage: page > 1 ? page - 1 : null,
            pagingCounter: (page - 1) * limit + 1
          }
        };
      }
    } catch (error) {
      logger.error(`Pagination failed for ${Model.modelName}:`, error);
      return { success: false, error: error.message };
    }
  }

  // Aggregation operations
  async aggregate(Model, pipeline) {
    try {
      const result = await Model.aggregate(pipeline);
      return { success: true, data: result };
    } catch (error) {
      logger.error(`Aggregation failed for ${Model.modelName}:`, error);
      return { success: false, error: error.message };
    }
  }

  // Bulk operations
  async bulkWrite(Model, operations) {
    try {
      const result = await Model.bulkWrite(operations);
      logger.debug(`Bulk operation completed for ${Model.modelName}:`, {
        insertedCount: result.insertedCount,
        modifiedCount: result.modifiedCount,
        deletedCount: result.deletedCount
      });
      return { success: true, data: result };
    } catch (error) {
      logger.error(`Bulk write failed for ${Model.modelName}:`, error);
      return { success: false, error: error.message };
    }
  }

  // Transaction support
  async withTransaction(callback) {
    const session = await mongoose.startSession();
    
    try {
      const result = await session.withTransaction(async () => {
        return await callback(session);
      });
      
      return { success: true, data: result };
    } catch (error) {
      logger.error('Transaction failed:', error);
      return { success: false, error: error.message };
    } finally {
      await session.endSession();
    }
  }

  // Database statistics
  async getStats() {
    try {
      const admin = mongoose.connection.db.admin();
      const [dbStats, collections] = await Promise.all([
        mongoose.connection.db.stats(),
        mongoose.connection.db.listCollections().toArray()
      ]);

      const collectionStats = await Promise.all(
        collections.map(async (collection) => {
          try {
            const stats = await mongoose.connection.db.collection(collection.name).stats();
            return {
              name: collection.name,
              count: stats.count,
              size: stats.size,
              avgObjSize: stats.avgObjSize,
              indexSizes: stats.indexSizes
            };
          } catch (error) {
            return {
              name: collection.name,
              error: error.message
            };
          }
        })
      );

      return {
        success: true,
        data: {
          database: {
            name: dbStats.db,
            collections: dbStats.collections,
            dataSize: dbStats.dataSize,
            storageSize: dbStats.storageSize,
            indexSize: dbStats.indexSize,
            objects: dbStats.objects
          },
          collections: collectionStats,
          connection: this.getStatus()
        }
      };
    } catch (error) {
      logger.error('Failed to get database stats:', error);
      return { success: false, error: error.message };
    }
  }

  // Index management
  async createIndex(Model, indexSpec, options = {}) {
    try {
      await Model.collection.createIndex(indexSpec, options);
      logger.info(`Index created for ${Model.modelName}:`, indexSpec);
      return { success: true };
    } catch (error) {
      logger.error(`Index creation failed for ${Model.modelName}:`, error);
      return { success: false, error: error.message };
    }
  }

  async listIndexes(Model) {
    try {
      const indexes = await Model.collection.listIndexes().toArray();
      return { success: true, data: indexes };
    } catch (error) {
      logger.error(`List indexes failed for ${Model.modelName}:`, error);
      return { success: false, error: error.message };
    }
  }

  // Data validation
  async validateDocument(Model, data) {
    try {
      const document = new Model(data);
      await document.validate();
      return { success: true, data: document };
    } catch (error) {
      const validationErrors = {};
      
      if (error.errors) {
        Object.keys(error.errors).forEach(key => {
          validationErrors[key] = error.errors[key].message;
        });
      }

      return { 
        success: false, 
        error: 'Validation failed',
        details: validationErrors
      };
    }
  }

  // Backup and restore helpers
  async exportCollection(Model, filter = {}) {
    try {
      const documents = await Model.find(filter).lean();
      return { success: true, data: documents };
    } catch (error) {
      logger.error(`Export failed for ${Model.modelName}:`, error);
      return { success: false, error: error.message };
    }
  }

  async importCollection(Model, documents) {
    try {
      const result = await Model.insertMany(documents, { ordered: false });
      logger.info(`Imported ${result.length} documents to ${Model.modelName}`);
      return { success: true, data: { insertedCount: result.length } };
    } catch (error) {
      logger.error(`Import failed for ${Model.modelName}:`, error);
      return { success: false, error: error.message };
    }
  }

  // Cleanup operations
  async cleanup(retentionDays = 30) {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - retentionDays);

      const models = mongoose.modelNames();
      const results = {};

      for (const modelName of models) {
        try {
          const Model = mongoose.model(modelName);
          
          // Only cleanup models that have a createdAt field
          const schema = Model.schema;
          if (schema.paths.createdAt) {
            const result = await Model.deleteMany({
              createdAt: { $lt: cutoffDate }
            });
            
            results[modelName] = {
              deletedCount: result.deletedCount
            };
          }
        } catch (modelError) {
          results[modelName] = {
            error: modelError.message
          };
        }
      }

      logger.info('Database cleanup completed:', results);
      return { success: true, data: results };
    } catch (error) {
      logger.error('Database cleanup failed:', error);
      return { success: false, error: error.message };
    }
  }

  // Connection management
  async disconnect() {
    try {
      await mongoose.disconnect();
      this.isConnected = false;
      logger.info('Database disconnected');
      return { success: true };
    } catch (error) {
      logger.error('Database disconnect failed:', error);
      return { success: false, error: error.message };
    }
  }

  async reconnect() {
    try {
      if (this.isConnected) {
        await this.disconnect();
      }
      
      await this.initialize();
      return { success: true };
    } catch (error) {
      logger.error('Database reconnect failed:', error);
      return { success: false, error: error.message };
    }
  }
}

// Create singleton instance
const databaseService = new DatabaseService();

module.exports = databaseService;
module.exports.DatabaseService = DatabaseService;