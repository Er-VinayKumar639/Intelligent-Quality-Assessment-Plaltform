import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import {
  Container,
  Paper,
  Typography,
  Box,
  Button,
  Grid,
  Card,
  CardContent,
  CardActions,
  Chip,
  Divider,
  Avatar,
  Tabs,
  Tab,
  Badge,
  IconButton,
  Menu,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Alert,
  LinearProgress,
  Tooltip,
  Fab
} from '@mui/material';
// CORRECT
import { 
  Timeline, 
  TimelineItem, 
  TimelineSeparator, 
  TimelineDot, 
  TimelineConnector, 
  TimelineContent 
} from '@mui/lab';

import {
  Edit as EditIcon,
  Delete as DeleteIcon,
  Share as ShareIcon,
  Download as DownloadIcon,
  Analytics as AnalyticsIcon,
  Comment as CommentIcon,
  Attachment as AttachmentIcon,
  Schedule as ScheduleIcon,
  Person as PersonIcon,
  Business as BusinessIcon,
  Star as StarIcon,
  Warning as WarningIcon,
  CheckCircle as CheckCircleIcon,
  MoreVert as MoreVertIcon,
  Add as AddIcon,
  Send as SendIcon,
  Close as CloseIcon
} from '@mui/icons-material';

import { 
  fetchAssessment, 
  deleteAssessment,
  addComment,
  analyzeAssessment
} from '../../store/slices/assessmentSlice';
import { formatDate, formatRelativeTime } from '../../utils/helpers';
import LoadingSpinner from '../Common/LoadingSpinner';
import QualityChart from '../Dashboard/QualityChart';

const AssessmentDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.user);
  const { selectedAssessment, loading, error } = useSelector((state) => state.assessments);

  const [activeTab, setActiveTab] = useState(0);
  const [actionMenuAnchor, setActionMenuAnchor] = useState(null);
  const [commentDialogOpen, setCommentDialogOpen] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);

  useEffect(() => {
    if (id) {
      loadAssessment();
    }
  }, [id]);

  const loadAssessment = async () => {
    try {
      await dispatch(fetchAssessment(id)).unwrap();
    } catch (error) {
      console.error('Failed to load assessment:', error);
    }
  };

  const handleEdit = () => {
    navigate(`/assessments/${id}/edit`);
  };

  const handleDelete = async () => {
    try {
      await dispatch(deleteAssessment(id)).unwrap();
      navigate('/assessments');
    } catch (error) {
      console.error('Failed to delete assessment:', error);
    }
  };

  const handleAddComment = async () => {
    if (!newComment.trim()) return;

    try {
      await dispatch(addComment({
        assessmentId: id,
        comment: {
          text: newComment,
          isInternal: false
        }
      })).unwrap();
      
      setNewComment('');
      setCommentDialogOpen(false);
      loadAssessment(); // Reload to get latest comments
    } catch (error) {
      console.error('Failed to add comment:', error);
    }
  };

  const handleAnalyze = async () => {
    if (!selectedAssessment?.metrics) return;

    setAnalyzing(true);
    try {
      await dispatch(analyzeAssessment({
        id,
        metrics: selectedAssessment.metrics
      })).unwrap();
      
      loadAssessment(); // Reload to get analysis results
    } catch (error) {
      console.error('Failed to analyze assessment:', error);
    } finally {
      setAnalyzing(false);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      draft: 'default',
      scheduled: 'info',
      in_progress: 'warning',
      completed: 'success',
      cancelled: 'error',
      analyzed: 'secondary'
    };
    return colors[status] || 'default';
  };

  const getPriorityColor = (priority) => {
    const colors = {
      low: 'info',
      medium: 'warning',
      high: 'error',
      critical: 'error'
    };
    return colors[priority] || 'default';
  };

  const canEdit = () => {
    return user.role === 'admin' || 
           user.role === 'manager' || 
           selectedAssessment?.assessor?._id === user.userId;
  };

  const canDelete = () => {
    return user.role === 'admin' || 
           (user.role === 'manager' && selectedAssessment?.department === user.department) ||
           selectedAssessment?.assessor?._id === user.userId;
  };

  const renderOverview = () => (
    <Grid container spacing={3}>
      <Grid item xs={12} md={8}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Assessment Details
            </Typography>
            
            <Box sx={{ display: 'grid', gap: 2 }}>
              <Box>
                <Typography variant="subtitle2" color="text.secondary">
                  Description
                </Typography>
                <Typography variant="body1">
                  {selectedAssessment?.description || 'No description provided'}
                </Typography>
              </Box>

              <Box>
                <Typography variant="subtitle2" color="text.secondary">
                  Criteria
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 1 }}>
                  {selectedAssessment?.criteria?.map((criterion, index) => (
                    <Chip key={index} label={criterion} size="small" variant="outlined" />
                  )) || <Typography variant="body2" color="text.disabled">No criteria defined</Typography>}
                </Box>
              </Box>

              {selectedAssessment?.tags && selectedAssessment.tags.length > 0 && (
                <Box>
                  <Typography variant="subtitle2" color="text.secondary">
                    Tags
                  </Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 1 }}>
                    {selectedAssessment.tags.map((tag, index) => (
                      <Chip key={index} label={tag} size="small" color="primary" />
                    ))}
                  </Box>
                </Box>
              )}
            </Box>
          </CardContent>
        </Card>
      </Grid>

      <Grid item xs={12} md={4}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Assessment Info
            </Typography>
            
            <Box sx={{ display: 'grid', gap: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <BusinessIcon color="action" />
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    Department
                  </Typography>
                  <Typography variant="body1">
                    {selectedAssessment?.department}
                  </Typography>
                </Box>
              </Box>

              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <PersonIcon color="action" />
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    Assessor
                  </Typography>
                  <Typography variant="body1">
                    {selectedAssessment?.assessor?.name || 'Unknown'}
                  </Typography>
                </Box>
              </Box>

              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <ScheduleIcon color="action" />
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    Created
                  </Typography>
                  <Typography variant="body1">
                    {formatDate(selectedAssessment?.createdAt)}
                  </Typography>
                </Box>
              </Box>

              {selectedAssessment?.dueDate && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <WarningIcon color="action" />
                  <Box>
                    <Typography variant="body2" color="text.secondary">
                      Due Date
                    </Typography>
                    <Typography variant="body1">
                      {formatDate(selectedAssessment.dueDate)}
                    </Typography>
                  </Box>
                </Box>
              )}

              {selectedAssessment?.completedAt && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <CheckCircleIcon color="success" />
                  <Box>
                    <Typography variant="body2" color="text.secondary">
                      Completed
                    </Typography>
                    <Typography variant="body1">
                      {formatDate(selectedAssessment.completedAt)}
                    </Typography>
                  </Box>
                </Box>
              )}
            </Box>
          </CardContent>
        </Card>

        {selectedAssessment?.score && (
          <Card sx={{ mt: 2 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Quality Score
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Box sx={{ position: 'relative', display: 'inline-flex' }}>
                  <Typography variant="h2" color="primary">
                    {selectedAssessment.score}
                  </Typography>
                  <Typography variant="h6" sx={{ alignSelf: 'flex-end', mb: 1 }}>
                    /100
                  </Typography>
                </Box>
                <Box>
                  <Chip
                    label={selectedAssessment.score >= 90 ? 'Excellent' :
                           selectedAssessment.score >= 80 ? 'Good' :
                           selectedAssessment.score >= 70 ? 'Fair' : 'Poor'}
                    color={selectedAssessment.score >= 90 ? 'success' :
                           selectedAssessment.score >= 80 ? 'info' :
                           selectedAssessment.score >= 70 ? 'warning' : 'error'}
                  />
                </Box>
              </Box>
            </CardContent>
          </Card>
        )}
      </Grid>
    </Grid>
  );

  const renderMetrics = () => (
    <Grid container spacing={3}>
      {selectedAssessment?.metrics && Object.entries(selectedAssessment.metrics).map(([metric, value]) => (
        value !== null && value !== undefined && (
          <Grid item xs={12} sm={6} md={4} key={metric}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  {metric.charAt(0).toUpperCase() + metric.slice(1)}
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Typography variant="h4" color="primary">
                    {Math.round(value * 100)}%
                  </Typography>
                  <LinearProgress
                    variant="determinate"
                    value={value * 100}
                    sx={{ flexGrow: 1, height: 8, borderRadius: 4 }}
                  />
                </Box>
              </CardContent>
            </Card>
          </Grid>
        )
      ))}
      
      {(!selectedAssessment?.metrics || Object.values(selectedAssessment.metrics).every(v => v === null)) && (
        <Grid item xs={12}>
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <Typography variant="h6" color="text.secondary">
              No Metrics Available
            </Typography>
            <Typography variant="body2" color="text.disabled">
              Metrics will be displayed once they are recorded for this assessment.
            </Typography>
          </Box>
        </Grid>
      )}
    </Grid>
  );

  const renderAnalysis = () => (
    <Box>
      {selectedAssessment?.aiAnalysis ? (
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  AI Quality Analysis
                </Typography>
                {selectedAssessment.aiAnalysis.quality_analysis && (
                  <Box sx={{ display: 'grid', gap: 2 }}>
                    <Box>
                      <Typography variant="subtitle2" color="text.secondary">
                        Predicted Score
                      </Typography>
                      <Typography variant="h4" color="primary">
                        {Math.round(selectedAssessment.aiAnalysis.quality_analysis.quality_score)}
                      </Typography>
                    </Box>
                    <Box>
                      <Typography variant="subtitle2" color="text.secondary">
                        Risk Level
                      </Typography>
                      <Chip
                        label={selectedAssessment.aiAnalysis.quality_analysis.risk_level}
                        color={selectedAssessment.aiAnalysis.quality_analysis.risk_level === 'low' ? 'success' :
                               selectedAssessment.aiAnalysis.quality_analysis.risk_level === 'medium' ? 'warning' : 'error'}
                      />
                    </Box>
                    <Box>
                      <Typography variant="subtitle2" color="text.secondary">
                        Confidence
                      </Typography>
                      <Typography variant="body1">
                        {Math.round(selectedAssessment.aiAnalysis.quality_analysis.confidence * 100)}%
                      </Typography>
                    </Box>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Anomaly Detection
                </Typography>
                {selectedAssessment.aiAnalysis.anomaly_detection && (
                  <Box sx={{ display: 'grid', gap: 2 }}>
                    <Box>
                      <Typography variant="subtitle2" color="text.secondary">
                        Status
                      </Typography>
                      <Chip
                        label={selectedAssessment.aiAnalysis.anomaly_detection.is_anomaly ? 'Anomaly Detected' : 'Normal'}
                        color={selectedAssessment.aiAnalysis.anomaly_detection.is_anomaly ? 'error' : 'success'}
                      />
                    </Box>
                    {selectedAssessment.aiAnalysis.anomaly_detection.is_anomaly && (
                      <>
                        <Box>
                          <Typography variant="subtitle2" color="text.secondary">
                            Severity
                          </Typography>
                          <Typography variant="body1">
                            {selectedAssessment.aiAnalysis.anomaly_detection.severity}
                          </Typography>
                        </Box>
                        <Box>
                          <Typography variant="subtitle2" color="text.secondary">
                            Affected Metrics
                          </Typography>
                          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 1 }}>
                            {selectedAssessment.aiAnalysis.anomaly_detection.affected_metrics?.map((metric, index) => (
                              <Chip key={index} label={metric} size="small" color="error" />
                            ))}
                          </Box>
                        </Box>
                      </>
                    )}
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>

          {selectedAssessment.aiAnalysis.insights && selectedAssessment.aiAnalysis.insights.length > 0 && (
            <Grid item xs={12}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    AI Insights
                  </Typography>
                  <Box sx={{ display: 'grid', gap: 2 }}>
                    {selectedAssessment.aiAnalysis.insights.map((insight, index) => (
                      <Alert 
                        key={index} 
                        severity={insight.type === 'positive' ? 'success' : 
                                 insight.type === 'warning' ? 'warning' : 'info'}
                      >
                        {insight.message}
                      </Alert>
                    ))}
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          )}
        </Grid>
      ) : (
        <Box sx={{ textAlign: 'center', py: 4 }}>
          <Typography variant="h6" color="text.secondary">
            No AI Analysis Available
          </Typography>
          <Typography variant="body2" color="text.disabled" sx={{ mb: 2 }}>
            Run AI analysis to get insights and predictions for this assessment.
          </Typography>
          {selectedAssessment?.metrics && Object.values(selectedAssessment.metrics).some(v => v !== null) && (
            <Button
              variant="contained"
              startIcon={<AnalyticsIcon />}
              onClick={handleAnalyze}
              disabled={analyzing}
            >
              {analyzing ? 'Analyzing...' : 'Run AI Analysis'}
            </Button>
          )}
        </Box>
      )}
    </Box>
  );

  const renderComments = () => (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h6">
          Comments ({selectedAssessment?.comments?.length || 0})
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setCommentDialogOpen(true)}
        >
          Add Comment
        </Button>
      </Box>

      {selectedAssessment?.comments && selectedAssessment.comments.length > 0 ? (
        <Timeline>
          {selectedAssessment.comments.map((comment, index) => (
            <TimelineItem key={index}>
              <TimelineSeparator>
                <TimelineDot color="primary">
                  <CommentIcon />
                </TimelineDot>
                {index < selectedAssessment.comments.length - 1 && <TimelineConnector />}
              </TimelineSeparator>
              <TimelineContent>
                <Card variant="outlined">
                  <CardContent>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Avatar sx={{ width: 32, height: 32 }}>
                          {comment.author?.name?.charAt(0) || 'U'}
                        </Avatar>
                        <Box>
                          <Typography variant="subtitle2">
                            {comment.author?.name || 'Unknown User'}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {formatRelativeTime(comment.createdAt)}
                          </Typography>
                        </Box>
                      </Box>
                      {comment.isInternal && (
                        <Chip label="Internal" size="small" color="warning" />
                      )}
                    </Box>
                    <Typography variant="body1">
                      {comment.text}
                    </Typography>
                  </CardContent>
                </Card>
              </TimelineContent>
            </TimelineItem>
          ))}
        </Timeline>
      ) : (
        <Box sx={{ textAlign: 'center', py: 4 }}>
          <Typography variant="body1" color="text.secondary">
            No comments yet
          </Typography>
          <Typography variant="body2" color="text.disabled">
            Be the first to add a comment to this assessment.
          </Typography>
        </Box>
      )}
    </Box>
  );

  if (loading && !selectedAssessment) {
    return <LoadingSpinner message="Loading assessment..." />;
  }

  if (error) {
    return (
      <Container maxWidth="lg" sx={{ py: 3 }}>
        <Alert severity="error">
          {error.message || 'Failed to load assessment'}
        </Alert>
      </Container>
    );
  }

  if (!selectedAssessment) {
    return (
      <Container maxWidth="lg" sx={{ py: 3 }}>
        <Alert severity="warning">
          Assessment not found
        </Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg">
      <Box sx={{ py: 3 }}>
        {/* Header */}
        <Paper sx={{ p: 3, mb: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
            <Box sx={{ flexGrow: 1 }}>
              <Typography variant="h4" gutterBottom>
                {selectedAssessment.title}
              </Typography>
              <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                <Chip 
                  label={selectedAssessment.status} 
                  color={getStatusColor(selectedAssessment.status)}
                />
                <Chip 
                  label={selectedAssessment.type} 
                  variant="outlined"
                />
                <Chip 
                  label={selectedAssessment.priority} 
                  color={getPriorityColor(selectedAssessment.priority)}
                  variant="outlined"
                />
              </Box>
            </Box>

            <Box sx={{ display: 'flex', gap: 1 }}>
              {canEdit() && (
                <Button
                  variant="outlined"
                  startIcon={<EditIcon />}
                  onClick={handleEdit}
                >
                  Edit
                </Button>
              )}
              
              <IconButton onClick={(e) => setActionMenuAnchor(e.currentTarget)}>
                <MoreVertIcon />
              </IconButton>
            </Box>
          </Box>
        </Paper>

        {/* Tabs */}
        <Paper sx={{ mb: 3 }}>
          <Tabs 
            value={activeTab} 
            onChange={(e, value) => setActiveTab(value)}
            variant="scrollable"
            scrollButtons="auto"
          >
            <Tab label="Overview" />
            <Tab label="Metrics" />
            <Tab label="AI Analysis" />
            <Tab 
              label={
                <Badge badgeContent={selectedAssessment.comments?.length || 0} color="primary">
                  Comments
                </Badge>
              } 
            />
          </Tabs>
        </Paper>

        {/* Tab Content */}
        <Box sx={{ mb: 3 }}>
          {activeTab === 0 && renderOverview()}
          {activeTab === 1 && renderMetrics()}
          {activeTab === 2 && renderAnalysis()}
          {activeTab === 3 && renderComments()}
        </Box>

        {/* Action Menu */}
        <Menu
          anchorEl={actionMenuAnchor}
          open={Boolean(actionMenuAnchor)}
          onClose={() => setActionMenuAnchor(null)}
        >
          <MenuItem onClick={() => setActionMenuAnchor(null)}>
            <ShareIcon sx={{ mr: 1 }} />
            Share Assessment
          </MenuItem>
          <MenuItem onClick={() => setActionMenuAnchor(null)}>
            <DownloadIcon sx={{ mr: 1 }} />
            Export PDF
          </MenuItem>
          {canDelete() && (
            <MenuItem 
              onClick={() => {
                setActionMenuAnchor(null);
                setDeleteDialogOpen(true);
              }}
              sx={{ color: 'error.main' }}
            >
              <DeleteIcon sx={{ mr: 1 }} />
              Delete Assessment
            </MenuItem>
          )}
        </Menu>

        {/* Comment Dialog */}
        <Dialog open={commentDialogOpen} onClose={() => setCommentDialogOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>Add Comment</DialogTitle>
          <DialogContent>
            <TextField
              fullWidth
              multiline
              rows={4}
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Enter your comment..."
              sx={{ mt: 1 }}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setCommentDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleAddComment}
              variant="contained"
              disabled={!newComment.trim()}
            >
              Add Comment
            </Button>
          </DialogActions>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
          <DialogTitle>Confirm Deletion</DialogTitle>
          <DialogContent>
            <Typography>
              Are you sure you want to delete this assessment? This action cannot be undone.
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleDelete}
              color="error"
              variant="contained"
            >
              Delete
            </Button>
          </DialogActions>
        </Dialog>

        {/* Floating Action Button for Quick Actions */}
        {selectedAssessment.status === 'completed' && !selectedAssessment.aiAnalysis && (
          <Fab
            color="primary"
            onClick={handleAnalyze}
            disabled={analyzing}
            sx={{ position: 'fixed', bottom: 16, right: 16 }}
          >
            <AnalyticsIcon />
          </Fab>
        )}
      </Box>
    </Container>
  );
};

export default AssessmentDetail;