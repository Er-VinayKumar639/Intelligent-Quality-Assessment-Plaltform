const express = require('express');
const router = express.Router();
const Assessment = require('../models/Assessment');
const QualityMetric = require('../models/QualityMetric');
const User = require('../models/User');
const { auth, authorize } = require('../middleware/auth');
const pythonService = require('../services/pythonService');

// Get dashboard analytics
router.get('/dashboard', auth, async (req, res, next) => {
  try {
    const { 
      department, 
      dateFrom, 
      dateTo, 
      timeRange = '30' 
    } = req.query;

    const days = parseInt(timeRange);
    const endDate = dateTo ? new Date(dateTo) : new Date();
    const startDate = dateFrom ? new Date(dateFrom) : new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    // Build base query
    const baseQuery = {
      createdAt: { $gte: startDate, $lte: endDate }
    };

    // User-specific filtering
    if (req.user.role !== 'admin' && req.user.role !== 'manager') {
      baseQuery.assessor = req.user.userId;
    }

    if (department) {
      baseQuery.department = department;
    }

    // Get overview metrics
    const overviewStats = await Assessment.aggregate([
      { $match: baseQuery },
      {
        $group: {
          _id: null,
          totalAssessments: { $sum: 1 },
          completedAssessments: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
          averageScore: { $avg: '$score' },
          totalScore: { $sum: '$score' },
          highQualityCount: { $sum: { $cond: [{ $gte: ['$score', 80] }, 1, 0] } },
          criticalCount: { $sum: { $cond: [{ $lt: ['$score', 70] }, 1, 0] } },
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

    // Quality trends over time
    const qualityTrends = await Assessment.aggregate([
      { $match: { ...baseQuery, score: { $exists: true, $ne: null } } },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
          },
          averageScore: { $avg: '$score' },
          count: { $sum: 1 },
          highQuality: { $sum: { $cond: [{ $gte: ['$score', 80] }, 1, 0] } }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Department performance
    const departmentStats = await Assessment.aggregate([
      { $match: baseQuery },
      {
        $group: {
          _id: '$department',
          totalAssessments: { $sum: 1 },
          averageScore: { $avg: '$score' },
          completedCount: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
          highQualityCount: { $sum: { $cond: [{ $gte: ['$score', 80] }, 1, 0] } }
        }
      },
      { $sort: { averageScore: -1 } }
    ]);

    // Assessment type distribution
    const typeDistribution = await Assessment.aggregate([
      { $match: baseQuery },
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 },
          averageScore: { $avg: '$score' }
        }
      }
    ]);

    // Status distribution
    const statusDistribution = await Assessment.aggregate([
      { $match: baseQuery },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    // Top performers (if admin/manager)
    let topPerformers = [];
    if (req.user.role === 'admin' || req.user.role === 'manager') {
      topPerformers = await Assessment.aggregate([
        { $match: { ...baseQuery, score: { $exists: true, $ne: null } } },
        {
          $group: {
            _id: '$assessor',
            averageScore: { $avg: '$score' },
            totalAssessments: { $sum: 1 },
            completedCount: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } }
          }
        },
        { $match: { totalAssessments: { $gte: 3 } } },
        { $sort: { averageScore: -1 } },
        { $limit: 10 },
        {
          $lookup: {
            from: 'users',
            localField: '_id',
            foreignField: '_id',
            as: 'user'
          }
        },
        {
          $project: {
            averageScore: 1,
            totalAssessments: 1,
            completedCount: 1,
            name: { $arrayElemAt: ['$user.name', 0] },
            email: { $arrayElemAt: ['$user.email', 0] },
            department: { $arrayElemAt: ['$user.department', 0] }
          }
        }
      ]);
    }

    // Recent activity
    const recentActivity = await Assessment.find(baseQuery)
      .populate('assessor', 'name email')
      .sort({ createdAt: -1 })
      .limit(10)
      .select('title type status score createdAt assessor');

    const overview = overviewStats[0] || {
      totalAssessments: 0,
      completedAssessments: 0,
      averageScore: 0,
      highQualityCount: 0,
      criticalCount: 0,
      overdueCount: 0
    };

    res.json({
      success: true,
      data: {
        overview: {
          ...overview,
          completionRate: overview.totalAssessments > 0 
            ? Math.round((overview.completedAssessments / overview.totalAssessments) * 100)
            : 0,
          averageScore: overview.averageScore ? Math.round(overview.averageScore * 10) / 10 : 0,
          qualityRate: overview.totalAssessments > 0
            ? Math.round((overview.highQualityCount / overview.totalAssessments) * 100)
            : 0
        },
        trends: {
          quality: qualityTrends,
          timeRange: { startDate, endDate, days }
        },
        distributions: {
          departments: departmentStats,
          types: typeDistribution.reduce((acc, item) => {
            acc[item._id] = { count: item.count, averageScore: item.averageScore };
            return acc;
          }, {}),
          status: statusDistribution.reduce((acc, item) => {
            acc[item._id] = item.count;
            return acc;
          }, {})
        },
        topPerformers,
        recentActivity,
        filters: { department, dateFrom, dateTo, timeRange }
      }
    });

  } catch (error) {
    next(error);
  }
});

// Get detailed trends analysis
router.get('/trends', auth, async (req, res, next) => {
  try {
    const { 
      department, 
      metric = 'score', 
      period = 'daily',
      days = 30 
    } = req.query;

    const endDate = new Date();
    const startDate = new Date(Date.now() - parseInt(days) * 24 * 60 * 60 * 1000);

    const baseQuery = {
      createdAt: { $gte: startDate, $lte: endDate },
      [metric]: { $exists: true, $ne: null }
    };

    if (req.user.role !== 'admin' && req.user.role !== 'manager') {
      baseQuery.assessor = req.user.userId;
    }

    if (department) {
      baseQuery.department = department;
    }

    // Determine grouping format based on period
    let dateFormat;
    switch (period) {
      case 'hourly':
        dateFormat = '%Y-%m-%d %H:00';
        break;
      case 'daily':
        dateFormat = '%Y-%m-%d';
        break;
      case 'weekly':
        dateFormat = '%Y-W%U';
        break;
      case 'monthly':
        dateFormat = '%Y-%m';
        break;
      default:
        dateFormat = '%Y-%m-%d';
    }

    const trends = await Assessment.aggregate([
      { $match: baseQuery },
      {
        $group: {
          _id: {
            $dateToString: { format: dateFormat, date: '$createdAt' }
          },
          averageScore: { $avg: '$score' },
          count: { $sum: 1 },
          minScore: { $min: '$score' },
          maxScore: { $max: '$score' },
          completedCount: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Calculate trend direction
    let trendDirection = 'stable';
    if (trends.length >= 2) {
      const firstHalf = trends.slice(0, Math.floor(trends.length / 2));
      const secondHalf = trends.slice(Math.floor(trends.length / 2));
      
      const firstAvg = firstHalf.reduce((sum, item) => sum + item.averageScore, 0) / firstHalf.length;
      const secondAvg = secondHalf.reduce((sum, item) => sum + item.averageScore, 0) / secondHalf.length;
      
      const difference = secondAvg - firstAvg;
      if (difference > 5) trendDirection = 'improving';
      else if (difference < -5) trendDirection = 'declining';
    }

    res.json({
      success: true,
      data: {
        trends,
        analysis: {
          direction: trendDirection,
          totalDataPoints: trends.length,
          period,
          metric
        },
        filters: { department, metric, period, days }
      }
    });

  } catch (error) {
    next(error);
  }
});

// Get AI-powered insights
router.get('/insights', auth, async (req, res, next) => {
  try {
    const { department, days = 30 } = req.query;

    const endDate = new Date();
    const startDate = new Date(Date.now() - parseInt(days) * 24 * 60 * 60 * 1000);

    const baseQuery = {
      createdAt: { $gte: startDate, $lte: endDate },
      score: { $exists: true, $ne: null }
    };

    if (req.user.role !== 'admin' && req.user.role !== 'manager') {
      baseQuery.assessor = req.user.userId;
    }

    if (department) {
      baseQuery.department = department;
    }

    // Get recent assessments with scores
    const assessments = await Assessment.find(baseQuery)
      .select('score metrics createdAt department type')
      .sort({ createdAt: 1 })
      .lean();

    if (assessments.length === 0) {
      return res.json({
        success: true,
        data: {
          insights: [],
          message: 'No data available for analysis'
        }
      });
    }

    // Prepare data for AI analysis
    const scores = assessments.map(a => a.score).filter(s => s !== null && s !== undefined);
    const metricsData = assessments
      .filter(a => a.metrics && Object.keys(a.metrics).length > 0)
      .map(a => a.metrics);

    try {
      // Call Python service for AI insights
      const aiInsights = await pythonService.comprehensiveAnalysis({
        metrics: metricsData.length > 0 ? metricsData[metricsData.length - 1] : {},
        historical_data: scores
      });

      if (aiInsights.success) {
        res.json({
          success: true,
          data: {
            insights: aiInsights.data.insights || [],
            analysis: aiInsights.data,
            dataPoints: scores.length,
            timeRange: { startDate, endDate, days: parseInt(days) }
          }
        });
      } else {
        throw new Error(aiInsights.error || 'AI analysis failed');
      }

    } catch (aiError) {
      console.error('AI insights failed:', aiError.message);
      
      // Fallback to basic insights
      const basicInsights = generateBasicInsights(scores, assessments);
      
      res.json({
        success: true,
        data: {
          insights: basicInsights,
          dataPoints: scores.length,
          timeRange: { startDate, endDate, days: parseInt(days) },
          note: 'Basic insights provided (AI service unavailable)'
        }
      });
    }

  } catch (error) {
    next(error);
  }
});

// Get performance comparison
router.get('/performance', auth, authorize('admin', 'manager'), async (req, res, next) => {
  try {
    const { 
      compareBy = 'department', 
      metric = 'score',
      days = 30 
    } = req.query;

    const endDate = new Date();
    const startDate = new Date(Date.now() - parseInt(days) * 24 * 60 * 60 * 1000);

    const baseQuery = {
      createdAt: { $gte: startDate, $lte: endDate },
      [metric]: { $exists: true, $ne: null }
    };

    let groupField = `$${compareBy}`;
    let lookupCollection = null;
    let lookupField = null;

    // Adjust for different comparison types
    if (compareBy === 'assessor') {
      lookupCollection = 'users';
      lookupField = 'name';
    }

    const pipeline = [
      { $match: baseQuery },
      {
        $group: {
          _id: groupField,
          averageScore: { $avg: `$${metric}` },
          totalAssessments: { $sum: 1 },
          completedCount: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
          highQualityCount: { $sum: { $cond: [{ $gte: [`$${metric}`, 80] }, 1, 0] } },
          minScore: { $min: `$${metric}` },
          maxScore: { $max: `$${metric}` }
        }
      }
    ];

    // Add lookup if needed
    if (lookupCollection) {
      pipeline.push({
        $lookup: {
          from: lookupCollection,
          localField: '_id',
          foreignField: '_id',
          as: 'details'
        }
      });
      
      pipeline.push({
        $project: {
          _id: 1,
          averageScore: 1,
          totalAssessments: 1,
          completedCount: 1,
          highQualityCount: 1,
          minScore: 1,
          maxScore: 1,
          name: { $arrayElemAt: ['$details.name', 0] },
          email: { $arrayElemAt: ['$details.email', 0] }
        }
      });
    }

    pipeline.push({ $sort: { averageScore: -1 } });

    const performance = await Assessment.aggregate(pipeline);

    // Calculate rankings and percentiles
    const rankedPerformance = performance.map((item, index) => ({
      ...item,
      rank: index + 1,
      percentile: Math.round(((performance.length - index) / performance.length) * 100),
      completionRate: item.totalAssessments > 0 
        ? Math.round((item.completedCount / item.totalAssessments) * 100)
        : 0,
      qualityRate: item.totalAssessments > 0
        ? Math.round((item.highQualityCount / item.totalAssessments) * 100)
        : 0
    }));

    res.json({
      success: true,
      data: {
        performance: rankedPerformance,
        summary: {
          totalEntities: performance.length,
          averageScore: performance.reduce((sum, p) => sum + p.averageScore, 0) / performance.length,
          topPerformer: performance[0],
          compareBy,
          metric,
          timeRange: { startDate, endDate, days: parseInt(days) }
        }
      }
    });

  } catch (error) {
    next(error);
  }
});

// Generate forecast
router.post('/forecast', auth, async (req, res, next) => {
  try {
    const { 
      department, 
      periods = 30, 
      metric = 'score' 
    } = req.body;

    if (periods > 90) {
      return res.status(400).json({
        success: false,
        error: 'Forecast periods cannot exceed 90 days'
      });
    }

    // Get historical data
    const endDate = new Date();
    const startDate = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000); // 90 days of history

    const baseQuery = {
      createdAt: { $gte: startDate, $lte: endDate },
      [metric]: { $exists: true, $ne: null }
    };

    if (req.user.role !== 'admin' && req.user.role !== 'manager') {
      baseQuery.assessor = req.user.userId;
    }

    if (department) {
      baseQuery.department = department;
    }

    const historicalData = await Assessment.find(baseQuery)
      .select(metric + ' createdAt')
      .sort({ createdAt: 1 })
      .lean();

    if (historicalData.length < 10) {
      return res.status(400).json({
        success: false,
        error: 'Insufficient historical data for forecasting (minimum 10 data points required)'
      });
    }

    const scores = historicalData.map(d => d[metric]);

    try {
      // Call Python service for forecasting
      const forecast = await pythonService.generateForecast(scores, periods);

      if (forecast.success) {
        res.json({
          success: true,
          data: {
            forecast: forecast.data,
            historicalData: {
              count: historicalData.length,
              timeRange: { startDate, endDate }
            },
            parameters: { department, periods, metric }
          }
        });
      } else {
        throw new Error(forecast.error || 'Forecast generation failed');
      }

    } catch (forecastError) {
      console.error('Forecast generation failed:', forecastError.message);
      
      res.status(500).json({
        success: false,
        error: 'Forecast generation failed',
        details: forecastError.message
      });
    }

  } catch (error) {
    next(error);
  }
});

// Helper function for basic insights when AI is unavailable
function generateBasicInsights(scores, assessments) {
  const insights = [];

  if (scores.length === 0) return insights;

  const avgScore = scores.reduce((sum, score) => sum + score, 0) / scores.length;
  const minScore = Math.min(...scores);
  const maxScore = Math.max(...scores);

  // Score insights
  if (avgScore >= 80) {
    insights.push({
      type: 'positive',
      message: `Excellent average quality score of ${avgScore.toFixed(1)}%`,
      confidence: 'high'
    });
  } else if (avgScore < 70) {
    insights.push({
      type: 'alert',
      message: `Average quality score of ${avgScore.toFixed(1)}% is below target`,
      confidence: 'high'
    });
  }

  // Variability insights
  const variance = scores.reduce((sum, score) => sum + Math.pow(score - avgScore, 2), 0) / scores.length;
  const stdDev = Math.sqrt(variance);

  if (stdDev > 15) {
    insights.push({
      type: 'warning',
      message: `High score variability (${stdDev.toFixed(1)}) indicates inconsistent quality`,
      confidence: 'medium'
    });
  }

  // Trend insights
  if (scores.length >= 5) {
    const firstHalf = scores.slice(0, Math.floor(scores.length / 2));
    const secondHalf = scores.slice(Math.floor(scores.length / 2));
    
    const firstAvg = firstHalf.reduce((sum, score) => sum + score, 0) / firstHalf.length;
    const secondAvg = secondHalf.reduce((sum, score) => sum + score, 0) / secondHalf.length;
    
    if (secondAvg > firstAvg + 5) {
      insights.push({
        type: 'positive',
        message: 'Quality scores are showing an improving trend',
        confidence: 'medium'
      });
    } else if (secondAvg < firstAvg - 5) {
      insights.push({
        type: 'warning',
        message: 'Quality scores are showing a declining trend',
        confidence: 'medium'
      });
    }
  }

  return insights;
}

module.exports = router;