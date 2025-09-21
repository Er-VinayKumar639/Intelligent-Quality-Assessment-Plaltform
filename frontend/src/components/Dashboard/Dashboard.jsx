import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import {
  Grid,
  Paper,
  Typography,
  Box,
  Alert,
  Skeleton,
  Container,
  Card,
  CardContent,
  Button,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Chip,
  IconButton,
  Menu,
  ListItemIcon,
  ListItemText,
  Divider
} from '@mui/material';
import {
  Refresh as RefreshIcon,
  FilterList as FilterIcon,
  Download as DownloadIcon,
  Settings as SettingsIcon,
  TrendingUp as TrendingUpIcon,
  Warning as WarningIcon,
  CheckCircle as CheckCircleIcon,
  Schedule as ScheduleIcon
} from '@mui/icons-material';

// Components
import MetricsCard from './MetricsCard';
import QualityChart from './QualityChart';
import LoadingSpinner from '../Common/LoadingSpinner';

// Hooks and utilities
import { useWebSocket } from '../../services/websocket';
import { fetchDashboardData } from '../../store/slices/analyticsSlice';
import { formatNumber, formatPercentage } from '../../utils/helpers';

const Dashboard = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.user);
  const { 
    dashboardData, 
    loading, 
    error, 
    lastUpdated 
  } = useSelector((state) => state.analytics);

  // Local state
  const [timeRange, setTimeRange] = useState('30');
  const [department, setDepartment] = useState(user.department || '');
  const [refreshing, setRefreshing] = useState(false);
  const [filterMenuAnchor, setFilterMenuAnchor] = useState(null);
  const [autoRefresh, setAutoRefresh] = useState(true);

  // WebSocket connection for real-time updates
  const { socket, connected } = useWebSocket();

  // Load dashboard data on mount and when filters change
  useEffect(() => {
    loadDashboardData();
  }, [timeRange, department]);

  // Auto-refresh every 5 minutes if enabled
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      if (!loading) {
        loadDashboardData(true);
      }
    }, 5 * 60 * 1000); // 5 minutes

    return () => clearInterval(interval);
  }, [autoRefresh, loading, timeRange, department]);

  // WebSocket event handlers
  useEffect(() => {
    if (!socket) return;

    const handleAssessmentUpdate = (data) => {
      // Refresh data when assessments are updated
      if (data.assessment.department === department || !department) {
        loadDashboardData(true);
      }
    };

    const handleDashboardRefresh = () => {
      loadDashboardData(true);
    };

    socket.on('assessment-created', handleAssessmentUpdate);
    socket.on('assessment-updated', handleAssessmentUpdate);
    socket.on('assessment-completed', handleAssessmentUpdate);
    socket.on('dashboard-refresh', handleDashboardRefresh);

    return () => {
      socket.off('assessment-created', handleAssessmentUpdate);
      socket.off('assessment-updated', handleAssessmentUpdate);
      socket.off('assessment-completed', handleAssessmentUpdate);
      socket.off('dashboard-refresh', handleDashboardRefresh);
    };
  }, [socket, department]);

  const loadDashboardData = async (silent = false) => {
    if (!silent) {
      setRefreshing(true);
    }

    try {
      await dispatch(fetchDashboardData({
        timeRange,
        department: department || undefined
      })).unwrap();
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      if (!silent) {
        setRefreshing(false);
      }
    }
  };

  const handleRefresh = () => {
    loadDashboardData();
  };

  const handleTimeRangeChange = (event) => {
    setTimeRange(event.target.value);
  };

  const handleDepartmentChange = (event) => {
    setDepartment(event.target.value);
  };

  const handleFilterMenuOpen = (event) => {
    setFilterMenuAnchor(event.currentTarget);
  };

  const handleFilterMenuClose = () => {
    setFilterMenuAnchor(null);
  };

  const handleExportData = () => {
    // TODO: Implement data export functionality
    console.log('Export data functionality to be implemented');
    handleFilterMenuClose();
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    const name = user.name.split(' ')[0];
    
    if (hour < 12) return `Good morning, ${name}!`;
    if (hour < 18) return `Good afternoon, ${name}!`;
    return `Good evening, ${name}!`;
  };

  const getQuickInsights = () => {
    if (!dashboardData?.overview) return [];

    const insights = [];
    const { overview } = dashboardData;

    // Completion rate insight
    if (overview.completionRate >= 90) {
      insights.push({
        type: 'success',
        icon: <CheckCircleIcon />,
        message: `Excellent completion rate of ${overview.completionRate}%`
      });
    } else if (overview.completionRate < 70) {
      insights.push({
        type: 'warning',
        icon: <WarningIcon />,
        message: `Completion rate needs improvement (${overview.completionRate}%)`
      });
    }

    // Quality score insight
    if (overview.averageScore >= 85) {
      insights.push({
        type: 'success',
        icon: <TrendingUpIcon />,
        message: `High quality average of ${overview.averageScore}`
      });
    } else if (overview.averageScore < 70) {
      insights.push({
        type: 'error',
        icon: <WarningIcon />,
        message: `Quality scores below target (${overview.averageScore})`
      });
    }

    // Overdue assessments insight
    if (overview.overdueCount > 0) {
      insights.push({
        type: 'warning',
        icon: <ScheduleIcon />,
        message: `${overview.overdueCount} assessments are overdue`
      });
    }

    return insights;
  };

  if (loading && !dashboardData) {
    return (
      <Container maxWidth="xl">
        <LoadingSpinner message="Loading dashboard..." />
      </Container>
    );
  }

  return (
    <Container maxWidth="xl">
      <Box sx={{ flexGrow: 1, py: 3 }}>
        {/* Header Section */}
        <Box sx={{ mb: 4 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
            <Box>
              <Typography variant="h4" component="h1" gutterBottom>
                {getGreeting()}
              </Typography>
              <Typography variant="subtitle1" color="text.secondary">
                Quality Assessment Platform Dashboard
              </Typography>
            </Box>

            <Box sx={{ display: 'flex', gap: 1 }}>
              <IconButton 
                onClick={handleRefresh} 
                disabled={refreshing}
                color="primary"
              >
                <RefreshIcon />
              </IconButton>
              <IconButton 
                onClick={handleFilterMenuOpen}
                color="primary"
              >
                <FilterIcon />
              </IconButton>
            </Box>
          </Box>

          {/* Connection Status */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <Chip 
              label={connected ? 'Connected' : 'Disconnected'} 
              color={connected ? 'success' : 'error'} 
              size="small" 
            />
            {lastUpdated && (
              <Typography variant="caption" color="text.secondary">
                Last updated: {new Date(lastUpdated).toLocaleTimeString()}
              </Typography>
            )}
          </Box>

          {/* Filters */}
          <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
            <FormControl size="small" sx={{ minWidth: 120 }}>
              <InputLabel>Time Range</InputLabel>
              <Select
                value={timeRange}
                onChange={handleTimeRangeChange}
                label="Time Range"
              >
                <MenuItem value="7">Last 7 days</MenuItem>
                <MenuItem value="30">Last 30 days</MenuItem>
                <MenuItem value="90">Last 90 days</MenuItem>
                <MenuItem value="365">Last year</MenuItem>
              </Select>
            </FormControl>

            {(user.role === 'admin' || user.role === 'manager') && (
              <FormControl size="small" sx={{ minWidth: 200 }}>
                <InputLabel>Department</InputLabel>
                <Select
                  value={department}
                  onChange={handleDepartmentChange}
                  label="Department"
                >
                  <MenuItem value="">All Departments</MenuItem>
                  <MenuItem value="Manufacturing">Manufacturing</MenuItem>
                  <MenuItem value="Quality Control">Quality Control</MenuItem>
                  <MenuItem value="Customer Service">Customer Service</MenuItem>
                  <MenuItem value="Research & Development">Research & Development</MenuItem>
                  <MenuItem value="Supply Chain">Supply Chain</MenuItem>
                  <MenuItem value="Compliance">Compliance</MenuItem>
                  <MenuItem value="Engineering">Engineering</MenuItem>
                  <MenuItem value="Operations">Operations</MenuItem>
                </Select>
              </FormControl>
            )}
          </Box>
        </Box>

        {/* Error Alert */}
        {error && (
          <Alert severity="error" sx={{ mb: 3 }} onClose={() => dispatch({ type: 'CLEAR_ERROR' })}>
          {error.message || 'Failed to load dashboard data'}
          </Alert>
        )}
        
        {/* Quick Insights */}
        {getQuickInsights().length > 0 && (
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Quick Insights
              </Typography>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                {getQuickInsights().map((insight, index) => (
                  <Chip
                    key={index}
                    icon={insight.icon}
                    label={insight.message}
                    color={insight.type === 'success' ? 'success' : insight.type === 'warning' ? 'warning' : 'error'}
                    variant="outlined"
                  />
                ))}
              </Box>
            </CardContent>
          </Card>
        )}

        {/* Metrics Cards */}
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid item xs={12} sm={6} md={3}>
            <MetricsCard
              title="Total Assessments"
              value={dashboardData?.overview?.totalAssessments || 0}
              trend={dashboardData?.trends?.assessmentsTrend}
              icon={<ScheduleIcon />}
              loading={loading}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <MetricsCard
              title="Completion Rate"
              value={`${dashboardData?.overview?.completionRate || 0}%`}
              trend={dashboardData?.trends?.completionTrend}
              icon={<CheckCircleIcon />}
              loading={loading}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <MetricsCard
              title="Average Score"
              value={dashboardData?.overview?.averageScore || 0}
              trend={dashboardData?.trends?.scoreTrend}
              icon={<TrendingUpIcon />}
              loading={loading}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <MetricsCard
              title="Overdue Items"
              value={dashboardData?.overview?.overdueCount || 0}
              trend={dashboardData?.trends?.overdueTrend}
              icon={<WarningIcon />}
              color="error"
              loading={loading}
            />
          </Grid>
        </Grid>

        {/* Charts Section */}
        <Grid container spacing={3}>
          <Grid item xs={12} lg={8}>
            <QualityChart
              title="Quality Trends"
              data={dashboardData?.trends?.quality || []}
              timeRange={timeRange}
              loading={loading}
            />
          </Grid>
          
          <Grid item xs={12} lg={4}>
            <Paper sx={{ p: 3, height: '400px' }}>
              <Typography variant="h6" gutterBottom>
                Department Performance
              </Typography>
              {loading ? (
                <Box>
                  {[1, 2, 3, 4].map((i) => (
                    <Skeleton key={i} height={40} sx={{ mb: 1 }} />
                  ))}
                </Box>
              ) : (
                <Box>
                  {dashboardData?.distributions?.departments?.map((dept, index) => (
                    <Box key={index} sx={{ mb: 2 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Typography variant="body2">{dept._id}</Typography>
                        <Typography variant="body2" color="primary">
                          {formatNumber(dept.averageScore)}
                        </Typography>
                      </Box>
                      <Box sx={{ 
                        height: 4, 
                        bgcolor: 'grey.200', 
                        borderRadius: 2, 
                        mt: 0.5,
                        overflow: 'hidden'
                      }}>
                        <Box sx={{ 
                          height: '100%', 
                          bgcolor: 'primary.main', 
                          width: `${dept.averageScore}%`,
                          transition: 'width 0.3s ease'
                        }} />
                      </Box>
                    </Box>
                  ))}
                </Box>
              )}
            </Paper>
          </Grid>
        </Grid>

        {/* Filter Menu */}
        <Menu
          anchorEl={filterMenuAnchor}
          open={Boolean(filterMenuAnchor)}
          onClose={handleFilterMenuClose}
        >
          <MenuItem onClick={handleExportData}>
            <ListItemIcon>
              <DownloadIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>Export Data</ListItemText>
          </MenuItem>
          <Divider />
          <MenuItem onClick={() => setAutoRefresh(!autoRefresh)}>
            <ListItemIcon>
              <SettingsIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>
              Auto Refresh: {autoRefresh ? 'On' : 'Off'}
            </ListItemText>
          </MenuItem>
        </Menu>
      </Box>
    </Container>
  );
};

export default Dashboard;