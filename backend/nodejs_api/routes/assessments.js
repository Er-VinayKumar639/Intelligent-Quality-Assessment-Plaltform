const express = require('express');
const router = express.Router();
const Assessment = require('../models/Assessment');
const QualityMetric = require('../models/QualityMetric');
const { auth, authorize, adminOnly } = require('../middleware/auth');
const validation = require('../middleware/validation');
const pythonService = require('../services/pythonService');
const socketService = require('../services/socketService');

// Get all assessments with filtering, pagination, and sorting
router.get('/', auth, async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 20,
      type,
      status,
      department,
      assessor,
      priority,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      search,
      dateFrom,
      dateTo,
      scoreMin,
      scoreMax
    } = req.query;

    // Build query object
    const query = {};
    
    // Basic filters
    if (type) query.type = type;
    if (status) query.status = status;
    if (department) query.department = department;
    if (assessor) query.assessor = assessor;
    if (priority) query.priority = priority;

    // Date range filter
    if (dateFrom || dateTo) {
      query.createdAt = {};
      if (dateFrom) query.createdAt.$gte = new Date(dateFrom);
      if (dateTo) query.createdAt.$lte = new Date(dateTo);
    }

    // Score range filter
    if (scoreMin || scoreMax) {
      query.score = {};
      if (scoreMin) query.score.$gte = parseFloat(scoreMin);
      if (scoreMax) query.score.$lte = parseFloat(scoreMax);
    }

    // Text search
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { 'criteria': { $in: [new RegExp(search, 'i')] } }
      ];
    }

    // User-specific filtering (non-admin users only see their own assessments)
    if (req.user.role !== 'admin' && req.user.role !== 'manager') {
      query.assessor = req.user.userId;
    }

    // Pagination options
    const options = {
      page: Math.max(1, parseInt(page)),
      limit: Math.min(100, Math.max(1, parseInt(limit))),
      sort: { [sortBy]: sortOrder === 'desc' ? -1 : 1 },
      populate: [
        { 
          path: 'assessor', 
          select: 'name email role department',
          match: { isActive: true }
        }
      ],
      lean: false
    };

    const result = await Assessment.paginate(query, options);

    res.json({
      success: true,
      data: {
        assessments: result.docs,
        pagination: {
          currentPage: result.page,
          totalPages: result.totalPages,
          totalDocs: result.totalDocs,
          limit: result.limit,
          hasNextPage: result.hasNextPage,
          hasPrevPage: result.hasPrevPage,
          pagingCounter: result.pagingCounter
        },
        filters: {
          type, status, department, assessor, priority,
          search, dateFrom, dateTo, scoreMin, scoreMax
        },
        sorting: { sortBy, sortOrder }
      }
    });

  } catch (error) {
    next(error);
  }
});

// Get single assessment by ID
router.get('/:id', auth, async (req, res, next) => {
  try {
    const assessment = await Assessment.findById(req.params.id)
      .populate('assessor', 'name email role department')
      .populate({
        path: 'comments.author',
        select: 'name email role'
      });

    if (!assessment) {
      return res.status(404).json({
        success: false,
        error: 'Assessment not found'
      });
    }

    // Check access permissions
    if (req.user.role !== 'admin' && req.user.role !== 'manager') {
      if (assessment.assessor._id.toString() !== req.user.userId) {
        return res.status(403).json({
          success: false,
          error: 'Access denied. You can only view your own assessments.'
        });
      }
    }

    res.json({
      success: true,
      data: assessment
    });

  } catch (error) {
    next(error);
  }
});

// Create new assessment
router.post('/', auth, validation.validateAssessment, async (req, res, next) => {
  try {
    const assessmentData = {
      ...req.body,
      assessor: req.user.userId,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const assessment = new Assessment(assessmentData);
    await assessment.save();

    // Populate assessor information for response
    await assessment.populate('assessor', 'name email role department');

    // Perform AI analysis if metrics are provided
    if (assessmentData.metrics && Object.keys(assessmentData.metrics).length > 0) {
      try {
        const analysisResult = await pythonService.analyzeQuality(assessmentData.metrics);
        
        if (analysisResult.success) {
          assessment.aiAnalysis = analysisResult.data;
          assessment.score = analysisResult.data.quality_analysis?.quality_score || assessment.score;
          await assessment.save();
        }
      } catch (aiError) {
        console.error('AI analysis failed:', aiError.message);
        // Continue without AI analysis - don't fail the entire request
      }
    }

    // Emit real-time update
    socketService.emitAssessmentCreated(assessment);

    // Log activity
    console.log(`Assessment created: ${assessment._id} by user ${req.user.userId}`);

    res.status(201).json({
      success: true,
      data: assessment,
      message: 'Assessment created successfully'
    });

  } catch (error) {
    next(error);
  }
});

// Update existing assessment
router.put('/:id', auth, validation.validateAssessment, async (req, res, next) => {
  try {
    const assessmentId = req.params.id;
    const updateData = {
      ...req.body,
      updatedAt: new Date()
    };

    const assessment = await Assessment.findById(assessmentId);
    
    if (!assessment) {
      return res.status(404).json({
        success: false,
        error: 'Assessment not found'
      });
    }

    // Check permissions
    if (req.user.role !== 'admin' && req.user.role !== 'manager') {
      if (assessment.assessor.toString() !== req.user.userId) {
        return res.status(403).json({
          success: false,
          error: 'Access denied. You can only edit your own assessments.'
        });
      }
    }

    // Don't allow changing assessor unless admin
    if (req.user.role !== 'admin' && updateData.assessor) {
      delete updateData.assessor;
    }

    // Update assessment
    Object.assign(assessment, updateData);
    await assessment.save();

    // Re-run AI analysis if metrics changed
    if (updateData.metrics && Object.keys(updateData.metrics).length > 0) {
      try {
        const analysisResult = await pythonService.analyzeQuality(updateData.metrics);
        
        if (analysisResult.success) {
          assessment.aiAnalysis = analysisResult.data;
          assessment.score = analysisResult.data.quality_analysis?.quality_score || assessment.score;
          await assessment.save();
        }
      } catch (aiError) {
        console.error('AI analysis failed:', aiError.message);
      }
    }

    await assessment.populate('assessor', 'name email role department');

    // Emit real-time update
    socketService.emitAssessmentUpdated(assessment);

    res.json({
      success: true,
      data: assessment,
      message: 'Assessment updated successfully'
    });

  } catch (error) {
    next(error);
  }
});

// Delete assessment
router.delete('/:id', auth, async (req, res, next) => {
  try {
    const assessment = await Assessment.findById(req.params.id);
    
    if (!assessment) {
      return res.status(404).json({
        success: false,
        error: 'Assessment not found'
      });
    }

    // Check permissions
    if (req.user.role !== 'admin') {
      if (assessment.assessor.toString() !== req.user.userId) {
        return res.status(403).json({
          success: false,
          error: 'Access denied. You can only delete your own assessments.'
        });
      }
    }

    await Assessment.findByIdAndDelete(req.params.id);

    // Delete related quality metrics
    await QualityMetric.deleteMany({ assessment: req.params.id });

    // Emit real-time update
    socketService.emitAssessmentDeleted(req.params.id);

    res.json({
      success: true,
      message: 'Assessment deleted successfully'
    });

  } catch (error) {
    next(error);
  }
});

// Perform comprehensive AI analysis
router.post('/:id/analyze', auth, async (req, res, next) => {
  try {
    const assessment = await Assessment.findById(req.params.id);
    
    if (!assessment) {
      return res.status(404).json({
        success: false,
        error: 'Assessment not found'
      });
    }

    // Check permissions
    if (req.user.role !== 'admin' && req.user.role !== 'manager') {
      if (assessment.assessor.toString() !== req.user.userId) {
        return res.status(403).json({
          success: false,
          error: 'Access denied'
        });
      }
    }

    const { metrics, historicalData } = req.body;

    if (!metrics || Object.keys(metrics).length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Metrics data is required for analysis'
      });
    }

    // Validate metrics
    const validMetrics = ['efficiency', 'reliability', 'performance', 'safety', 'usability'];
    const providedMetrics = Object.keys(metrics);
    const invalidMetrics = providedMetrics.filter(key => !validMetrics.includes(key));

    if (invalidMetrics.length > 0) {
      return res.status(400).json({
        success: false,
        error: `Invalid metrics: ${invalidMetrics.join(', ')}`
      });
    }

    // Call Python AI service for comprehensive analysis
    const analysisResult = await pythonService.comprehensiveAnalysis({
      metrics,
      historical_data: historicalData || []
    });

    if (analysisResult.success) {
      // Update assessment with analysis results
      assessment.aiAnalysis = analysisResult.data;
      assessment.score = analysisResult.data.quality_analysis?.quality_score || assessment.score;
      assessment.status = 'analyzed';
      assessment.updatedAt = new Date();
      
      await assessment.save();

      // Store quality metrics for history
      const qualityMetric = new QualityMetric({
        assessment: assessment._id,
        metrics,
        score: assessment.score,
        aiAnalysis: analysisResult.data,
        timestamp: new Date()
      });
      await qualityMetric.save();

      // Emit real-time update
      socketService.emitAssessmentAnalyzed(assessment);

      res.json({
        success: true,
        data: {
          assessment,
          analysis: analysisResult.data
        },
        message: 'Analysis completed successfully'
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'Analysis failed',
        details: analysisResult.error
      });
    }

  } catch (error) {
    next(error);
  }
});

// Add comment to assessment
router.post('/:id/comments', auth, async (req, res, next) => {
  try {
    const { text, isInternal = false } = req.body;

    if (!text || text.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Comment text is required'
      });
    }

    const assessment = await Assessment.findById(req.params.id);
    
    if (!assessment) {
      return res.status(404).json({
        success: false,
        error: 'Assessment not found'
      });
    }

    const comment = {
      text: text.trim(),
      author: req.user.userId,
      isInternal: Boolean(isInternal),
      createdAt: new Date()
    };

    assessment.comments.push(comment);
    assessment.updatedAt = new Date();
    await assessment.save();

    await assessment.populate({
      path: 'comments.author',
      select: 'name email role'
    });

    // Get the newly added comment
    const newComment = assessment.comments[assessment.comments.length - 1];

    // Emit real-time update
    socketService.emitCommentAdded(assessment._id, newComment);

    res.json({
      success: true,
      data: newComment,
      message: 'Comment added successfully'
    });

  } catch (error) {
    next(error);
  }
});

// Get assessment statistics
router.get('/stats/overview', auth, async (req, res, next) => {
  try {
    const { department, dateFrom, dateTo, type } = req.query;

    // Build match criteria
    const matchCriteria = {};
    
    // User-specific filtering for non-admin users
    if (req.user.role !== 'admin' && req.user.role !== 'manager') {
      matchCriteria.assessor = req.user.userId;
    }
    
    if (department) matchCriteria.department = department;
    if (type) matchCriteria.type = type;
    
    if (dateFrom || dateTo) {
      matchCriteria.createdAt = {};
      if (dateFrom) matchCriteria.createdAt.$gte = new Date(dateFrom);
      if (dateTo) matchCriteria.createdAt.$lte = new Date(dateTo);
    }

    const stats = await Assessment.aggregate([
      { $match: matchCriteria },
      {
        $group: {
          _id: null,
          totalAssessments: { $sum: 1 },
          completedAssessments: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
          },
          averageScore: { $avg: '$score' },
          highQualityCount: {
            $sum: { $cond: [{ $gte: ['$score', 80] }, 1, 0] }
          },
          criticalIssues: {
            $sum: { $cond: [{ $lt: ['$score', 70] }, 1, 0] }
          },
          overdueCount: {
            $sum: { 
              $cond: [
                {
                  $and: [
                    { $lt: ['$dueDate', new Date()] },
                    { $ne: ['$status', 'completed'] }
                  ]
                },
                1,
                0
              ]
            }
          }
        }
      }
    ]);

    // Department breakdown
    const departmentStats = await Assessment.aggregate([
      { $match: matchCriteria },
      {
        $group: {
          _id: '$department',
          count: { $sum: 1 },
          averageScore: { $avg: '$score' },
          completedCount: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
          }
        }
      },
      { $sort: { count: -1 } }
    ]);

    // Status distribution
    const statusStats = await Assessment.aggregate([
      { $match: matchCriteria },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    // Recent activity (last 7 days)
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const recentActivity = await Assessment.aggregate([
      { 
        $match: { 
          ...matchCriteria,
          createdAt: { $gte: sevenDaysAgo }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
          },
          count: { $sum: 1 },
          averageScore: { $avg: '$score' }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    const overview = stats[0] || {
      totalAssessments: 0,
      completedAssessments: 0,
      averageScore: 0,
      highQualityCount: 0,
      criticalIssues: 0,
      overdueCount: 0
    };

    res.json({
      success: true,
      data: {
        overview: {
          ...overview,
          completionRate: overview.totalAssessments > 0 
            ? ((overview.completedAssessments / overview.totalAssessments) * 100).toFixed(1)
            : 0,
          averageScore: overview.averageScore ? overview.averageScore.toFixed(1) : 0
        },
        departmentBreakdown: departmentStats,
        statusDistribution: statusStats.reduce((acc, item) => {
          acc[item._id] = item.count;
          return acc;
        }, {}),
        recentActivity,
        filters: { department, dateFrom, dateTo, type }
      }
    });

  } catch (error) {
    next(error);
  }
});

// Bulk operations (admin only)
router.post('/bulk/update-status', adminOnly, async (req, res, next) => {
  try {
    const { assessmentIds, newStatus } = req.body;

    if (!assessmentIds || !Array.isArray(assessmentIds) || assessmentIds.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Assessment IDs array is required'
      });
    }

    if (!['draft', 'scheduled', 'in_progress', 'completed', 'cancelled', 'analyzed'].includes(newStatus)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid status'
      });
    }

    const result = await Assessment.updateMany(
      { _id: { $in: assessmentIds } },
      { 
        status: newStatus, 
        updatedAt: new Date() 
      }
    );

    res.json({
      success: true,
      data: {
        matchedCount: result.matchedCount,
        modifiedCount: result.modifiedCount
      },
      message: `${result.modifiedCount} assessments updated`
    });

  } catch (error) {
    next(error);
  }
});

// Export assessments
router.get('/export/csv', auth, async (req, res, next) => {
  try {
    const { department, type, status, dateFrom, dateTo } = req.query;

    // Build query
    const query = {};
    
    // User-specific filtering for non-admin users
    if (req.user.role !== 'admin' && req.user.role !== 'manager') {
      query.assessor = req.user.userId;
    }
    
    if (department) query.department = department;
    if (type) query.type = type;
    if (status) query.status = status;
    
    if (dateFrom || dateTo) {
      query.createdAt = {};
      if (dateFrom) query.createdAt.$gte = new Date(dateFrom);
      if (dateTo) query.createdAt.$lte = new Date(dateTo);
    }

    const assessments = await Assessment.find(query)
      .populate('assessor', 'name email')
      .sort({ createdAt: -1 })
      .limit(1000)
      .lean();

    // Convert to CSV format
    const csv = [
      // Header
      'ID,Title,Type,Department,Status,Priority,Score,Assessor,Created Date,Due Date'
    ];

    assessments.forEach(assessment => {
      const row = [
        assessment._id,
        `"${assessment.title}"`,
        assessment.type,
        assessment.department,
        assessment.status,
        assessment.priority,
        assessment.score || '',
        assessment.assessor?.name || '',
        assessment.createdAt?.toISOString() || '',
        assessment.dueDate?.toISOString() || ''
      ];
      csv.push(row.join(','));
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=assessments_${new Date().toISOString().split('T')[0]}.csv`);
    res.send(csv.join('\n'));

  } catch (error) {
    next(error);
  }
});

module.exports = router;