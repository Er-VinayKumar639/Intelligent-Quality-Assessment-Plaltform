import React from 'react';
import { 
  Card, 
  CardContent, 
  Typography, 
  Box, 
  Skeleton,
  Chip,
  IconButton,
  Tooltip
} from '@mui/material';
import { 
  TrendingUp as TrendingUpIcon,
  TrendingDown as TrendingDownIcon,
  TrendingFlat as TrendingFlatIcon,
  Info as InfoIcon
} from '@mui/icons-material';
import { formatNumber, formatPercentage } from '../../utils/helpers';

const MetricsCard = ({ 
  title, 
  value, 
  trend, 
  icon, 
  loading = false,
  color = 'primary',
  subtitle,
  onClick,
  showTrend = true,
  tooltipText
}) => {
  const getTrendIcon = (trendValue) => {
    if (!trendValue || trendValue === 0) return <TrendingFlatIcon />;
    return trendValue > 0 ? <TrendingUpIcon /> : <TrendingDownIcon />;
  };

  const getTrendColor = (trendValue) => {
    if (!trendValue || trendValue === 0) return 'default';
    return trendValue > 0 ? 'success' : 'error';
  };

  const formatTrendValue = (trendValue) => {
    if (!trendValue) return '';
    const prefix = trendValue > 0 ? '+' : '';
    return `${prefix}${formatNumber(Math.abs(trendValue))}`;
  };

  const getCardColor = () => {
    switch (color) {
      case 'success': return '#4caf50';
      case 'error': return '#f44336';
      case 'warning': return '#ff9800';
      case 'info': return '#2196f3';
      default: return '#3f51b5';
    }
  };

  if (loading) {
    return (
      <Card 
        sx={{ 
          height: '100%',
          cursor: onClick ? 'pointer' : 'default',
          transition: 'all 0.3s ease',
          '&:hover': onClick ? {
            transform: 'translateY(-2px)',
            boxShadow: 3
          } : {}
        }}
      >
        <CardContent>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
            <Skeleton variant="text" width="60%" height={20} />
            <Skeleton variant="circular" width={24} height={24} />
          </Box>
          <Skeleton variant="text" width="40%" height={32} sx={{ mb: 1 }} />
          <Skeleton variant="text" width="80%" height={16} />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card 
      sx={{ 
        height: '100%',
        cursor: onClick ? 'pointer' : 'default',
        transition: 'all 0.3s ease',
        position: 'relative',
        overflow: 'visible',
        '&:hover': onClick ? {
          transform: 'translateY(-2px)',
          boxShadow: 3
        } : {},
        '&::before': {
          content: '""',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 4,
          backgroundColor: getCardColor(),
          borderTopLeftRadius: 4,
          borderTopRightRadius: 4
        }
      }}
      onClick={onClick}
    >
      <CardContent>
        {/* Header */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
          <Typography 
            variant="subtitle2" 
            color="text.secondary"
            sx={{ fontWeight: 600 }}
          >
            {title}
            {tooltipText && (
              <Tooltip title={tooltipText} placement="top">
                <IconButton size="small" sx={{ ml: 0.5, p: 0.25 }}>
                  <InfoIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
          </Typography>
          <Box 
            sx={{ 
              color: getCardColor(),
              display: 'flex',
              alignItems: 'center'
            }}
          >
            {icon}
          </Box>
        </Box>

        {/* Value */}
        <Typography 
          variant="h4" 
          component="div" 
          sx={{ 
            fontWeight: 700,
            mb: 1,
            color: 'text.primary',
            lineHeight: 1.2
          }}
        >
          {formatNumber(value)}
        </Typography>

        {/* Subtitle */}
        {subtitle && (
          <Typography 
            variant="body2" 
            color="text.secondary"
            sx={{ mb: 1 }}
          >
            {subtitle}
          </Typography>
        )}

        {/* Trend */}
        {showTrend && trend !== undefined && (
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Chip
              icon={getTrendIcon(trend)}
              label={formatTrendValue(trend)}
              size="small"
              color={getTrendColor(trend)}
              variant="outlined"
              sx={{ 
                fontSize: '0.75rem',
                height: 24
              }}
            />
            <Typography 
              variant="caption" 
              color="text.secondary"
              sx={{ ml: 1 }}
            >
              vs last period
            </Typography>
          </Box>
        )}

        {/* Additional Info */}
        {!showTrend && trend && (
          <Typography 
            variant="body2" 
            color="text.secondary"
            sx={{ 
              display: 'flex',
              alignItems: 'center',
              gap: 0.5
            }}
          >
            {getTrendIcon(trend)}
            {formatTrendValue(trend)} from last period
          </Typography>
        )}
      </CardContent>
    </Card>
  );
};

// Specialized metric card variants
export const PercentageMetricsCard = (props) => (
  <MetricsCard 
    {...props} 
    value={`${props.value}%`}
  />
);

export const CurrencyMetricsCard = (props) => (
  <MetricsCard 
    {...props} 
    value={new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(props.value)}
  />
);

export const DurationMetricsCard = ({ value, unit = 'days', ...props }) => (
  <MetricsCard 
    {...props} 
    value={`${formatNumber(value)} ${unit}`}
  />
);

export const StatusMetricsCard = ({ status, count, ...props }) => {
  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'completed': 
      case 'success':
      case 'active':
        return 'success';
      case 'pending': 
      case 'warning':
      case 'in_progress':
        return 'warning';
      case 'failed': 
      case 'error':
      case 'overdue':
        return 'error';
      default: 
        return 'primary';
    }
  };

  return (
    <MetricsCard 
      {...props}
      value={count}
      color={getStatusColor(status)}
      subtitle={status}
    />
  );
};

// Animated metrics card with counting effect
export const AnimatedMetricsCard = ({ value, duration = 1000, ...props }) => {
  const [displayValue, setDisplayValue] = React.useState(0);

  React.useEffect(() => {
    if (typeof value !== 'number') {
      setDisplayValue(value);
      return;
    }

    let startValue = 0;
    const endValue = value;
    const increment = endValue / (duration / 16); // 60 FPS
    
    const timer = setInterval(() => {
      startValue += increment;
      if (startValue >= endValue) {
        setDisplayValue(endValue);
        clearInterval(timer);
      } else {
        setDisplayValue(Math.floor(startValue));
      }
    }, 16);

    return () => clearInterval(timer);
  }, [value, duration]);

  return <MetricsCard {...props} value={displayValue} />;
};

// Comparison metrics card
export const ComparisonMetricsCard = ({ 
  currentValue, 
  previousValue, 
  comparisonLabel = 'vs previous',
  ...props 
}) => {
  const change = currentValue - previousValue;
  const changePercent = previousValue !== 0 ? (change / previousValue) * 100 : 0;

  return (
    <MetricsCard 
      {...props}
      value={currentValue}
      trend={change}
      subtitle={`${changePercent > 0 ? '+' : ''}${formatPercentage(changePercent)} ${comparisonLabel}`}
    />
  );
};

// Multi-value metrics card
export const MultiValueMetricsCard = ({ values, labels, ...props }) => (
  <Card 
    sx={{ 
      height: '100%',
      transition: 'all 0.3s ease',
      '&:hover': {
        transform: 'translateY(-2px)',
        boxShadow: 3
      }
    }}
  >
    <CardContent>
      <Typography 
        variant="subtitle2" 
        color="text.secondary"
        sx={{ fontWeight: 600, mb: 2 }}
      >
        {props.title}
      </Typography>
      
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        {values.map((value, index) => (
          <Box 
            key={index}
            sx={{ 
              display: 'flex', 
              justifyContent: 'space-between',
              alignItems: 'center'
            }}
          >
            <Typography variant="body2" color="text.secondary">
              {labels[index]}
            </Typography>
            <Typography variant="h6" color="primary">
              {formatNumber(value)}
            </Typography>
          </Box>
        ))}
      </Box>
    </CardContent>
  </Card>
);

export default MetricsCard;