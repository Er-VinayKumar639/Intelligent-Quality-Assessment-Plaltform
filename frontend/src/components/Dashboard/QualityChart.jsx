import React, { useState, useEffect, useMemo } from 'react';
import {
  Paper,
  Typography,
  Box,
  IconButton,
  Menu,
  MenuItem,
  FormControl,
  Select,
  Chip,
  Skeleton,
  Alert
} from '@mui/material';
import {
  MoreVert as MoreVertIcon,
  Timeline as TimelineIcon,
  TrendingUp as TrendingUpIcon,
  TrendingDown as TrendingDownIcon,
  Download as DownloadIcon,
  Fullscreen as FullscreenIcon
} from '@mui/icons-material';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
  Brush
} from 'recharts';
import { formatNumber, formatDate } from '../../utils/helpers';

const QualityChart = ({
  title = 'Quality Trends',
  data = [],
  loading = false,
  error = null,
  height = 400,
  chartType = 'line', // line, area, bar
  showBrush = false,
  showLegend = true,
  showGrid = true,
  timeRange = '30',
  onExport,
  onFullscreen
}) => {
  const [anchorEl, setAnchorEl] = useState(null);
  const [selectedMetric, setSelectedMetric] = useState('averageScore');
  const [currentChartType, setCurrentChartType] = useState(chartType);

  // Process and format data
  const chartData = useMemo(() => {
    if (!data || data.length === 0) return [];
    
    return data.map(item => ({
      ...item,
      date: formatDate(item._id || item.date, 'MMM dd'),
      fullDate: item._id || item.date,
      averageScore: Math.round((item.averageScore || 0) * 10) / 10,
      count: item.count || 0,
      highQuality: item.highQuality || 0,
      anomalies: item.anomalies || 0,
      efficiency: item.efficiency ? Math.round(item.efficiency * 100) : null,
      reliability: item.reliability ? Math.round(item.reliability * 100) : null,
      performance: item.performance ? Math.round(item.performance * 100) : null,
      safety: item.safety ? Math.round(item.safety * 100) : null,
      usability: item.usability ? Math.round(item.usability * 100) : null
    }));
  }, [data]);

  // Calculate trend
  const trend = useMemo(() => {
    if (chartData.length < 2) return null;
    
    const firstHalf = chartData.slice(0, Math.floor(chartData.length / 2));
    const secondHalf = chartData.slice(Math.floor(chartData.length / 2));
    
    const firstAvg = firstHalf.reduce((sum, item) => sum + (item[selectedMetric] || 0), 0) / firstHalf.length;
    const secondAvg = secondHalf.reduce((sum, item) => sum + (item[selectedMetric] || 0), 0) / secondHalf.length;
    
    const change = secondAvg - firstAvg;
    const changePercent = firstAvg !== 0 ? (change / firstAvg) * 100 : 0;
    
    return {
      direction: change > 0 ? 'up' : change < 0 ? 'down' : 'flat',
      change: Math.abs(change),
      changePercent: Math.abs(changePercent)
    };
  }, [chartData, selectedMetric]);

  const handleMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleChartTypeChange = (type) => {
    setCurrentChartType(type);
    handleMenuClose();
  };

  const handleExport = () => {
    if (onExport) {
      onExport(chartData, selectedMetric);
    }
    handleMenuClose();
  };

  const handleFullscreen = () => {
    if (onFullscreen) {
      onFullscreen();
    }
    handleMenuClose();
  };

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload || payload.length === 0) return null;

    const data = payload[0].payload;
    
    return (
      <Paper sx={{ p: 2, maxWidth: 300 }}>
        <Typography variant="subtitle2" gutterBottom>
          {data.fullDate ? formatDate(data.fullDate, 'MMM dd, yyyy') : label}
        </Typography>
        {payload.map((entry, index) => (
          <Box key={index} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box 
              sx={{ 
                width: 12, 
                height: 12, 
                bgcolor: entry.color,
                borderRadius: 1
              }} 
            />
            <Typography variant="body2">
              {entry.name}: {formatNumber(entry.value)}
              {entry.dataKey === 'averageScore' && '/100'}
              {entry.dataKey === 'count' && ' assessments'}
            </Typography>
          </Box>
        ))}
        {data.anomalies > 0 && (
          <Typography variant="caption" color="error" sx={{ mt: 1, display: 'block' }}>
            ⚠ {data.anomalies} anomalies detected
          </Typography>
        )}
      </Paper>
    );
  };

  // Chart component based on type
  const renderChart = () => {
    const commonProps = {
      data: chartData,
      margin: { top: 5, right: 30, left: 20, bottom: 5 }
    };

    const lineColor = '#3f51b5';
    const areaColor = '#3f51b5';
    const barColor = '#3f51b5';

    switch (currentChartType) {
      case 'area':
        return (
          <AreaChart {...commonProps}>
            {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />}
            <XAxis 
              dataKey="date" 
              stroke="#666"
              fontSize={12}
              tick={{ fill: '#666' }}
            />
            <YAxis 
              stroke="#666"
              fontSize={12}
              tick={{ fill: '#666' }}
              domain={selectedMetric === 'averageScore' ? [0, 100] : ['auto', 'auto']}
            />
            <Tooltip content={<CustomTooltip />} />
            {showLegend && <Legend />}
            <Area
              type="monotone"
              dataKey={selectedMetric}
              stroke={areaColor}
              fill={areaColor}
              fillOpacity={0.3}
              strokeWidth={2}
              name={selectedMetric === 'averageScore' ? 'Average Score' : 'Count'}
            />
            {selectedMetric === 'averageScore' && (
              <>
                <ReferenceLine y={80} stroke="#4caf50" strokeDasharray="5 5" label="Target" />
                <ReferenceLine y={70} stroke="#ff9800" strokeDasharray="5 5" label="Minimum" />
              </>
            )}
            {showBrush && <Brush dataKey="date" height={30} stroke={areaColor} />}
          </AreaChart>
        );

      case 'bar':
        return (
          <BarChart {...commonProps}>
            {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />}
            <XAxis 
              dataKey="date" 
              stroke="#666"
              fontSize={12}
              tick={{ fill: '#666' }}
            />
            <YAxis 
              stroke="#666"
              fontSize={12}
              tick={{ fill: '#666' }}
              domain={selectedMetric === 'averageScore' ? [0, 100] : ['auto', 'auto']}
            />
            <Tooltip content={<CustomTooltip />} />
            {showLegend && <Legend />}
            <Bar
              dataKey={selectedMetric}
              fill={barColor}
              radius={[2, 2, 0, 0]}
              name={selectedMetric === 'averageScore' ? 'Average Score' : 'Count'}
            />
            {selectedMetric === 'averageScore' && (
              <>
                <ReferenceLine y={80} stroke="#4caf50" strokeDasharray="5 5" label="Target" />
                <ReferenceLine y={70} stroke="#ff9800" strokeDasharray="5 5" label="Minimum" />
              </>
            )}
          </BarChart>
        );

      default: // line
        return (
          <LineChart {...commonProps}>
            {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />}
            <XAxis 
              dataKey="date" 
              stroke="#666"
              fontSize={12}
              tick={{ fill: '#666' }}
            />
            <YAxis 
              stroke="#666"
              fontSize={12}
              tick={{ fill: '#666' }}
              domain={selectedMetric === 'averageScore' ? [0, 100] : ['auto', 'auto']}
            />
            <Tooltip content={<CustomTooltip />} />
            {showLegend && <Legend />}
            <Line
              type="monotone"
              dataKey={selectedMetric}
              stroke={lineColor}
              strokeWidth={3}
              dot={{ fill: lineColor, strokeWidth: 2, r: 4 }}
              activeDot={{ r: 6, stroke: lineColor, strokeWidth: 2 }}
              name={selectedMetric === 'averageScore' ? 'Average Score' : 'Count'}
            />
            {selectedMetric === 'averageScore' && (
              <>
                <ReferenceLine y={80} stroke="#4caf50" strokeDasharray="5 5" label="Target" />
                <ReferenceLine y={70} stroke="#ff9800" strokeDasharray="5 5" label="Minimum" />
              </>
            )}
            {showBrush && <Brush dataKey="date" height={30} stroke={lineColor} />}
          </LineChart>
        );
    }
  };

  if (error) {
    return (
      <Paper sx={{ p: 3, height }}>
        <Alert severity="error">
          Failed to load chart data: {error.message}
        </Alert>
      </Paper>
    );
  }

  return (
    <Paper sx={{ p: 3, height }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Box>
          <Typography variant="h6" gutterBottom>
            {title}
          </Typography>
          {trend && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Chip
                icon={trend.direction === 'up' ? <TrendingUpIcon /> : 
                      trend.direction === 'down' ? <TrendingDownIcon /> : <TimelineIcon />}
                label={`${trend.direction === 'up' ? '+' : trend.direction === 'down' ? '-' : ''}${formatNumber(trend.changePercent)}%`}
                color={trend.direction === 'up' ? 'success' : trend.direction === 'down' ? 'error' : 'default'}
                size="small"
                variant="outlined"
              />
              <Typography variant="caption" color="text.secondary">
                vs previous period
              </Typography>
            </Box>
          )}
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <FormControl size="small" sx={{ minWidth: 120 }}>
            <Select
              value={selectedMetric}
              onChange={(e) => setSelectedMetric(e.target.value)}
              displayEmpty
            >
              <MenuItem value="averageScore">Average Score</MenuItem>
              <MenuItem value="count">Assessment Count</MenuItem>
              <MenuItem value="highQuality">High Quality</MenuItem>
              <MenuItem value="efficiency">Efficiency</MenuItem>
              <MenuItem value="reliability">Reliability</MenuItem>
              <MenuItem value="performance">Performance</MenuItem>
              <MenuItem value="safety">Safety</MenuItem>
              <MenuItem value="usability">Usability</MenuItem>
            </Select>
          </FormControl>

          <IconButton onClick={handleMenuOpen} size="small">
            <MoreVertIcon />
          </IconButton>
        </Box>
      </Box>

      {/* Chart */}
      <Box sx={{ width: '100%', height: height - 120 }}>
        {loading ? (
          <Skeleton variant="rectangular" width="100%" height="100%" />
        ) : chartData.length === 0 ? (
          <Box sx={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            height: '100%',
            flexDirection: 'column',
            gap: 2
          }}>
            <TimelineIcon sx={{ fontSize: 64, color: 'text.disabled' }} />
            <Typography variant="h6" color="text.secondary">
              No data available
            </Typography>
            <Typography variant="body2" color="text.disabled">
              Try adjusting your filters or time range
            </Typography>
          </Box>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            {renderChart()}
          </ResponsiveContainer>
        )}
      </Box>

      {/* Menu */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
      >
        <MenuItem onClick={() => handleChartTypeChange('line')}>
          Line Chart
        </MenuItem>
        <MenuItem onClick={() => handleChartTypeChange('area')}>
          Area Chart
        </MenuItem>
        <MenuItem onClick={() => handleChartTypeChange('bar')}>
          Bar Chart
        </MenuItem>
        {onExport && (
          <MenuItem onClick={handleExport}>
            <DownloadIcon sx={{ mr: 1 }} fontSize="small" />
            Export Data
          </MenuItem>
        )}
        {onFullscreen && (
          <MenuItem onClick={handleFullscreen}>
            <FullscreenIcon sx={{ mr: 1 }} fontSize="small" />
            Fullscreen
          </MenuItem>
        )}
      </Menu>
    </Paper>
  );
};

export default QualityChart;