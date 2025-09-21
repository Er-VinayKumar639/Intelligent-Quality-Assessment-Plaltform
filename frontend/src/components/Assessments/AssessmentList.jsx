import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Paper,
  Typography,
  Box,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Chip,
  IconButton,
  Menu,
  MenuItem,
  TextField,
  InputAdornment,
  FormControl,
  InputLabel,
  Select,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  Skeleton,
  Tooltip,
  Badge
} from '@mui/material';
import {
  Add as AddIcon,
  Search as SearchIcon,
  FilterList as FilterListIcon,
  MoreVert as MoreVertIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Visibility as VisibilityIcon,
  Assignment as AssignmentIcon,
  Schedule as ScheduleIcon,
  Warning as WarningIcon,
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
  Analytics as AnalyticsIcon,
  Download as DownloadIcon,
  Refresh as RefreshIcon
} from '@mui/icons-material';

// Redux actions
import { 
  fetchAssessments, 
  deleteAssessment, 
  clearAssessments 
} from '../../store/slices/assessmentSlice';
import { formatDate, formatNumber } from '../../utils/helpers';
import { useWebSocket } from '../../services/websocket';

const AssessmentList = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.user);
  const { 
    assessments, 
    totalAssessments,
    loading, 
    error 
  } = useSelector((state) => state.assessments);

  // Local state
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(20);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState({
    status: '',
    type: '',
    department: user.role === 'admin' ? '' : user.department,
    priority: '',
    dateFrom: '',
    dateTo: ''
  });
  const [selectedAssessment, setSelectedAssessment] = useState(null);
  const [actionMenuAnchor, setActionMenuAnchor] = useState(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // WebSocket
  const { socket } = useWebSocket();

  // Load assessments on mount and when filters change
  useEffect(() => {
    loadAssessments();
  }, [page, rowsPerPage, filters, searchQuery]);

  // WebSocket listeners
  useEffect(() => {
    if (!socket) return;

    const handleAssessmentUpdate = (data) => {
      loadAssessments();
    };

    socket.on('assessment-created', handleAssessmentUpdate);
    socket.on('assessment-updated', handleAssessmentUpdate);
    socket.on('assessment-deleted', handleAssessmentUpdate);

    return () => {
      socket.off('assessment-created', handleAssessmentUpdate);
      socket.off('assessment-updated', handleAssessmentUpdate);
      socket.off('assessment-deleted', handleAssessmentUpdate);
    };
  }, [socket]);

  const loadAssessments = async () => {
    const params = {
      page: page + 1,
      limit: rowsPerPage,
      search: searchQuery,
      ...filters
    };

    // Remove empty filters
    Object.keys(params).forEach(key => {
      if (params[key] === '' || params[key] === null || params[key] === undefined) {
        delete params[key];
      }
    });

    try {
      await dispatch(fetchAssessments(params)).unwrap();
    } catch (error) {
      console.error('Failed to load assessments:', error);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadAssessments();
    setRefreshing(false);
  };

  const handlePageChange = (event, newPage) => {
    setPage(newPage);
  };

  const handleRowsPerPageChange = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleSearchChange = (event) => {
    setSearchQuery(event.target.value);
    setPage(0);
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
    setPage(0);
  };

  const handleActionMenuOpen = (event, assessment) => {
    setActionMenuAnchor(event.currentTarget);
    setSelectedAssessment(assessment);
  };

  const handleActionMenuClose = () => {
    setActionMenuAnchor(null);
    setSelectedAssessment(null);
  };

  const handleView = (assessment) => {
    navigate(`/assessments/${assessment._id}`);
    handleActionMenuClose();
  };

  const handleEdit = (assessment) => {
    navigate(`/assessments/${assessment._id}/edit`);
    handleActionMenuClose();
  };

  const handleAnalyze = (assessment) => {
    navigate(`/assessments/${assessment._id}/analyze`);
    handleActionMenuClose();
  };

  const handleDelete = () => {
    setDeleteDialogOpen(true);
    handleActionMenuClose();
  };

  const confirmDelete = async () => {
    if (selectedAssessment) {
      try {
        await dispatch(deleteAssessment(selectedAssessment._id)).unwrap();
        setDeleteDialogOpen(false);
        setSelectedAssessment(null);
        loadAssessments();
      } catch (error) {
        console.error('Failed to delete assessment:', error);
      }
    }
  };

  const getStatusChip = (status) => {
    const statusConfig = {
      draft: { label: 'Draft', color: 'default' },
      scheduled: { label: 'Scheduled', color: 'info' },
      in_progress: { label: 'In Progress', color: 'warning' },
      completed: { label: 'Completed', color: 'success' },
      cancelled: { label: 'Cancelled', color: 'error' },
      analyzed: { label: 'Analyzed', color: 'secondary' }
    };

    const config = statusConfig[status] || statusConfig.draft;
    
    return (
      <Chip
        label={config.label}
        color={config.color}
        size="small"
        variant="outlined"
      />
    );
  };

  const getPriorityIcon = (priority) => {
    switch (priority) {
      case 'critical':
        return <WarningIcon color="error" fontSize="small" />;
      case 'high':
        return <WarningIcon color="warning" fontSize="small" />;
      case 'medium':
        return <ScheduleIcon color="info" fontSize="small" />;
      case 'low':
        return <CheckCircleIcon color="success" fontSize="small" />;
      default:
        return null;
    }
  };

  const getQualityColor = (score) => {
    if (score >= 90) return 'success';
    if (score >= 80) return 'info';
    if (score >= 70) return 'warning';
    return 'error';
  };

  const isOverdue = (assessment) => {
    if (!assessment.dueDate || assessment.status === 'completed' || assessment.status === 'cancelled') {
      return false;
    }
    return new Date() > new Date(assessment.dueDate);
  };

  const canEdit = (assessment) => {
    return user.role === 'admin' || 
           user.role === 'manager' || 
           assessment.assessor?._id === user.userId;
  };

  const canDelete = (assessment) => {
    return user.role === 'admin' || 
           (user.role === 'manager' && assessment.department === user.department) ||
           assessment.assessor?._id === user.userId;
  };

  const clearFilters = () => {
    setFilters({
      status: '',
      type: '',
      department: user.role === 'admin' ? '' : user.department,
      priority: '',
      dateFrom: '',
      dateTo: ''
    });
    setSearchQuery('');
    setPage(0);
  };

  return (
    <Container maxWidth="xl">
      <Box sx={{ py: 3 }}>
        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h4" gutterBottom>
              Quality Assessments
            </Typography>
            <Typography variant="subtitle1" color="text.secondary">
              Manage and monitor quality assessments across your organization
            </Typography>
          </Box>
          
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button
              variant="outlined"
              startIcon={<RefreshIcon />}
              onClick={handleRefresh}
              disabled={refreshing}
            >
              Refresh
            </Button>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => navigate('/assessments/new')}
            >
              New Assessment
            </Button>
          </Box>
        </Box>

        {/* Filters and Search */}
        <Paper sx={{ p: 2, mb: 3 }}>
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
            <TextField
              size="small"
              placeholder="Search assessments..."
              value={searchQuery}
              onChange={handleSearchChange}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                )
              }}
              sx={{ minWidth: 200 }}
            />
            
            <FormControl size="small" sx={{ minWidth: 120 }}>
              <InputLabel>Status</InputLabel>
              <Select
                value={filters.status}
                onChange={(e) => handleFilterChange('status', e.target.value)}
                label="Status"
              >
                <MenuItem value="">All</MenuItem>
                <MenuItem value="draft">Draft</MenuItem>
                <MenuItem value="scheduled">Scheduled</MenuItem>
                <MenuItem value="in_progress">In Progress</MenuItem>
                <MenuItem value="completed">Completed</MenuItem>
                <MenuItem value="cancelled">Cancelled</MenuItem>
                <MenuItem value="analyzed">Analyzed</MenuItem>
              </Select>
            </FormControl>

            <FormControl size="small" sx={{ minWidth: 120 }}>
              <InputLabel>Type</InputLabel>
              <Select
                value={filters.type}
                onChange={(e) => handleFilterChange('type', e.target.value)}
                label="Type"
              >
                <MenuItem value="">All</MenuItem>
                <MenuItem value="product">Product</MenuItem>
                <MenuItem value="process">Process</MenuItem>
                <MenuItem value="service">Service</MenuItem>
                <MenuItem value="compliance">Compliance</MenuItem>
              </Select>
            </FormControl>

            <FormControl size="small" sx={{ minWidth: 120 }}>
              <InputLabel>Priority</InputLabel>
              <Select
                value={filters.priority}
                onChange={(e) => handleFilterChange('priority', e.target.value)}
                label="Priority"
              >
                <MenuItem value="">All</MenuItem>
                <MenuItem value="critical">Critical</MenuItem>
                <MenuItem value="high">High</MenuItem>
                <MenuItem value="medium">Medium</MenuItem>
                <MenuItem value="low">Low</MenuItem>
              </Select>
            </FormControl>

            {(user.role === 'admin' || user.role === 'manager') && (
              <FormControl size="small" sx={{ minWidth: 150 }}>
                <InputLabel>Department</InputLabel>
                <Select
                  value={filters.department}
                  onChange={(e) => handleFilterChange('department', e.target.value)}
                  label="Department"
                >
                  <MenuItem value="">All</MenuItem>
                  <MenuItem value="Manufacturing">Manufacturing</MenuItem>
                  <MenuItem value="Quality Control">Quality Control</MenuItem>
                  <MenuItem value="Customer Service">Customer Service</MenuItem>
                  <MenuItem value="Research & Development">R&D</MenuItem>
                  <MenuItem value="Supply Chain">Supply Chain</MenuItem>
                  <MenuItem value="Compliance">Compliance</MenuItem>
                  <MenuItem value="Engineering">Engineering</MenuItem>
                  <MenuItem value="Operations">Operations</MenuItem>
                </Select>
              </FormControl>
            )}

            <Button
              variant="outlined"
              onClick={clearFilters}
              size="small"
            >
              Clear Filters
            </Button>
          </Box>
        </Paper>

        {/* Error Alert */}
        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error.message || 'Failed to load assessments'}
          </Alert>
        )}

        {/* Assessment Table */}
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Title</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Department</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Priority</TableCell>
                <TableCell>Score</TableCell>
                <TableCell>Assessor</TableCell>
                <TableCell>Due Date</TableCell>
                <TableCell>Created</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                Array.from({ length: rowsPerPage }).map((_, index) => (
                  <TableRow key={index}>
                    {Array.from({ length: 10 }).map((_, cellIndex) => (
                      <TableCell key={cellIndex}>
                        <Skeleton height={20} />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : assessments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={10} align="center" sx={{ py: 4 }}>
                    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                      <AssignmentIcon sx={{ fontSize: 64, color: 'text.disabled' }} />
                      <Typography variant="h6" color="text.secondary">
                        No assessments found
                      </Typography>
                      <Typography variant="body2" color="text.disabled">
                        Try adjusting your search criteria or create a new assessment
                      </Typography>
                    </Box>
                  </TableCell>
                </TableRow>
              ) : (
                assessments.map((assessment) => (
                  <TableRow 
                    key={assessment._id}
                    sx={{ 
                      '&:hover': { backgroundColor: 'action.hover' },
                      backgroundColor: isOverdue(assessment) ? 'error.light' : 'inherit'
                    }}
                  >
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography variant="body2" sx={{ fontWeight: 500 }}>
                          {assessment.title}
                        </Typography>
                        {isOverdue(assessment) && (
                          <Tooltip title="Overdue">
                            <WarningIcon color="error" fontSize="small" />
                          </Tooltip>
                        )}
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ textTransform: 'capitalize' }}>
                        {assessment.type}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {assessment.department}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      {getStatusChip(assessment.status)}
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        {getPriorityIcon(assessment.priority)}
                        <Typography variant="body2" sx={{ textTransform: 'capitalize' }}>
                          {assessment.priority}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      {assessment.score ? (
                        <Chip
                          label={assessment.score}
                          color={getQualityColor(assessment.score)}
                          size="small"
                          variant="filled"
                        />
                      ) : (
                        <Typography variant="body2" color="text.disabled">
                          Not scored
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {assessment.assessor?.name || 'Unknown'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      {assessment.dueDate ? (
                        <Typography variant="body2">
                          {formatDate(assessment.dueDate)}
                        </Typography>
                      ) : (
                        <Typography variant="body2" color="text.disabled">
                          No due date
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {formatDate(assessment.createdAt)}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      <IconButton
                        size="small"
                        onClick={(e) => handleActionMenuOpen(e, assessment)}
                      >
                        <MoreVertIcon />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          
          <TablePagination
            rowsPerPageOptions={[10, 20, 50, 100]}
            component="div"
            count={totalAssessments}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={handlePageChange}
            onRowsPerPageChange={handleRowsPerPageChange}
          />
        </TableContainer>

        {/* Action Menu */}
        <Menu
          anchorEl={actionMenuAnchor}
          open={Boolean(actionMenuAnchor)}
          onClose={handleActionMenuClose}
        >
          <MenuItem onClick={() => handleView(selectedAssessment)}>
            <VisibilityIcon sx={{ mr: 1 }} fontSize="small" />
            View Details
          </MenuItem>
          
          {selectedAssessment && canEdit(selectedAssessment) && (
            <MenuItem onClick={() => handleEdit(selectedAssessment)}>
              <EditIcon sx={{ mr: 1 }} fontSize="small" />
              Edit
            </MenuItem>
          )}
          
          {selectedAssessment && selectedAssessment.status === 'completed' && (
            <MenuItem onClick={() => handleAnalyze(selectedAssessment)}>
              <AnalyticsIcon sx={{ mr: 1 }} fontSize="small" />
              AI Analysis
            </MenuItem>
          )}
          
          {selectedAssessment && canDelete(selectedAssessment) && (
            <MenuItem onClick={handleDelete} sx={{ color: 'error.main' }}>
              <DeleteIcon sx={{ mr: 1 }} fontSize="small" />
              Delete
            </MenuItem>
          )}
        </Menu>

        {/* Delete Confirmation Dialog */}
        <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
          <DialogTitle>Confirm Deletion</DialogTitle>
          <DialogContent>
            <Typography>
              Are you sure you want to delete the assessment "{selectedAssessment?.title}"? 
              This action cannot be undone.
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={confirmDelete} 
              color="error"
              variant="contained"
            >
              Delete
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </Container>
  );
};

export default AssessmentList;