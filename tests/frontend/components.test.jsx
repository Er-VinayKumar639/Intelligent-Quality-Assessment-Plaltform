/**
 * React Component Tests for Quality Assessment Platform
 * Comprehensive test suite for frontend components using Jest and React Testing Library
 */

import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { configureStore } from '@reduxjs/toolkit';
import '@testing-library/jest-dom';

// Import components
import Dashboard from '../src/components/Dashboard';
import MetricsCard from '../src/components/MetricsCard';
import QualityChart from '../src/components/QualityChart';
import AssessmentList from '../src/components/AssessmentList';
import AssessmentForm from '../src/components/AssessmentForm';
import AssessmentDetail from '../src/components/AssessmentDetail';
import AIInsights from '../src/components/AIInsights';
import TrendAnalysis from '../src/components/TrendAnalysis';
import PredictiveView from '../src/components/PredictiveView';
import Sidebar from '../src/components/Sidebar';
import Header from '../src/components/Header';
import LoadingSpinner from '../src/components/LoadingSpinner';

// Import Redux slices
import assessmentSlice from '../src/store/slices/assessmentSlice';
import userSlice from '../src/store/slices/userSlice';
import analyticsSlice from '../src/store/slices/analyticsSlice';
import uiSlice from '../src/store/slices/uiSlice';
import notificationSlice from '../src/store/slices/notificationSlice';

// Mock data
const mockAssessments = [
  {
    id: '1',
    title: 'Product Quality Assessment',
    description: 'Assessment of Widget A100 quality standards',
    type: 'product',
    department: 'Manufacturing',
    status: 'completed',
    priority: 'high',
    overallScore: 89,
    dueDate: '2024-01-30',
    createdAt: '2024-01-15T10:00:00Z',
    createdBy: 'user1',
    assignedTo: ['user2', 'user3'],
    metrics: {
      efficiency: 0.85,
      reliability: 0.92,
      performance: 0.88,
      safety: 0.95,
      usability: 0.78
    },
    tags: ['product', 'quality', 'widget']
  },
  {
    id: '2',
    title: 'Process Evaluation',
    description: 'Assembly line process evaluation',
    type: 'process',
    department: 'Operations',
    status: 'in_progress',
    priority: 'medium',
    overallScore: null,
    dueDate: '2024-02-15',
    createdAt: '2024-01-20T14:30:00Z',
    createdBy: 'user2',
    assignedTo: ['user1'],
    metrics: {},
    tags: ['process', 'assembly', 'operations']
  }
];

const mockUser = {
  id: 'user1',
  name: 'Test User',
  email: 'test@example.com',
  role: 'analyst',
  department: 'Quality Control',
  avatar: null,
  preferences: {
    theme: 'light',
    notifications: {
      email: true,
      push: true
    }
  }
};

const mockAnalytics = {
  overview: {
    totalAssessments: 150,
    completedAssessments: 120,
    averageScore: 84.5,
    completionRate: 80
  },
  trends: [
    { period: '2024-01', score: 82.3 },
    { period: '2024-02', score: 84.1 },
    { period: '2024-03', score: 86.2 }
  ],
  distributions: {
    byDepartment: {
      'Manufacturing': 45,
      'Quality Control': 35,
      'Operations': 20
    },
    byType: {
      'product': 60,
      'process': 30,
      'service': 10
    }
  }
};

// Test utilities
const createTestStore = (initialState = {}) => {
  return configureStore({
    reducer: {
      assessments: assessmentSlice,
      user: userSlice,
      analytics: analyticsSlice,
      ui: uiSlice,
      notifications: notificationSlice
    },
    preloadedState: {
      assessments: {
        list: mockAssessments,
        loading: false,
        error: null,
        filters: {},
        pagination: { page: 1, limit: 20, total: 2 }
      },
      user: {
        currentUser: mockUser,
        isAuthenticated: true,
        loading: false
      },
      analytics: {
        data: mockAnalytics,
        loading: false,
        error: null
      },
      ui: {
        sidebarOpen: true,
        theme: 'light'
      },
      notifications: {
        list: [],
        unreadCount: 0
      },
      ...initialState
    }
  });
};

const TestWrapper = ({ children, initialState = {} }) => {
  const store = createTestStore(initialState);
  const theme = createTheme();

  return (
    <Provider store={store}>
      <BrowserRouter>
        <ThemeProvider theme={theme}>
          {children}
        </ThemeProvider>
      </BrowserRouter>
    </Provider>
  );
};

// Mock API calls
jest.mock('../src/services/api', () => ({
  assessmentAPI: {
    getAssessments: jest.fn(() => Promise.resolve({ data: mockAssessments })),
    createAssessment: jest.fn(() => Promise.resolve({ data: mockAssessments[0] })),
    updateAssessment: jest.fn(() => Promise.resolve({ data: mockAssessments[0] })),
    deleteAssessment: jest.fn(() => Promise.resolve()),
    getAssessment: jest.fn(() => Promise.resolve({ data: mockAssessments[0] }))
  },
  analyticsAPI: {
    getDashboard: jest.fn(() => Promise.resolve({ data: mockAnalytics })),
    getTrends: jest.fn(() => Promise.resolve({ data: mockAnalytics.trends }))
  }
}));

describe('Component Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Dashboard Component', () => {
    test('renders dashboard with metrics cards', async () => {
      render(
        <TestWrapper>
          <Dashboard />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText(/quality assessment dashboard/i)).toBeInTheDocument();
      });

      // Check for metrics cards
      expect(screen.getByText(/total assessments/i)).toBeInTheDocument();
      expect(screen.getByText('150')).toBeInTheDocument();
      expect(screen.getByText(/average score/i)).toBeInTheDocument();
      expect(screen.getByText('84.5')).toBeInTheDocument();
    });

    test('shows loading state initially', () => {
      const loadingState = {
        analytics: {
          data: null,
          loading: true,
          error: null
        }
      };

      render(
        <TestWrapper initialState={loadingState}>
          <Dashboard />
        </TestWrapper>
      );

      expect(screen.getByTestId('loading-spinner')).toBeInTheDocument();
    });

    test('handles error state', () => {
      const errorState = {
        analytics: {
          data: null,
          loading: false,
          error: 'Failed to load dashboard data'
        }
      };

      render(
        <TestWrapper initialState={errorState}>
          <Dashboard />
        </TestWrapper>
      );

      expect(screen.getByText(/failed to load dashboard data/i)).toBeInTheDocument();
    });
  });

  describe('MetricsCard Component', () => {
    const mockMetric = {
      title: 'Total Assessments',
      value: 150,
      change: 12,
      trend: 'up',
      icon: 'Assessment'
    };

    test('renders metric card with correct data', () => {
      render(
        <TestWrapper>
          <MetricsCard {...mockMetric} />
        </TestWrapper>
      );

      expect(screen.getByText('Total Assessments')).toBeInTheDocument();
      expect(screen.getByText('150')).toBeInTheDocument();
      expect(screen.getByText('+12%')).toBeInTheDocument();
    });

    test('shows negative trend correctly', () => {
      const negativeMetric = { ...mockMetric, change: -5, trend: 'down' };

      render(
        <TestWrapper>
          <MetricsCard {...negativeMetric} />
        </TestWrapper>
      );

      expect(screen.getByText('-5%')).toBeInTheDocument();
    });
  });

  describe('QualityChart Component', () => {
    const mockChartData = [
      { name: 'Jan', score: 82 },
      { name: 'Feb', score: 84 },
      { name: 'Mar', score: 86 }
    ];

    test('renders chart with data', () => {
      render(
        <TestWrapper>
          <QualityChart data={mockChartData} title="Quality Trends" />
        </TestWrapper>
      );

      expect(screen.getByText('Quality Trends')).toBeInTheDocument();
      // Check for Recharts components
      expect(screen.getByRole('img')).toBeInTheDocument(); // SVG chart
    });

    test('shows empty state when no data', () => {
      render(
        <TestWrapper>
          <QualityChart data={[]} title="Empty Chart" />
        </TestWrapper>
      );

      expect(screen.getByText(/no data available/i)).toBeInTheDocument();
    });
  });

  describe('AssessmentList Component', () => {
    test('renders list of assessments', async () => {
      render(
        <TestWrapper>
          <AssessmentList />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('Product Quality Assessment')).toBeInTheDocument();
        expect(screen.getByText('Process Evaluation')).toBeInTheDocument();
      });

      // Check status badges
      expect(screen.getByText('completed')).toBeInTheDocument();
      expect(screen.getByText('in_progress')).toBeInTheDocument();
    });

    test('filters assessments by status', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <AssessmentList />
        </TestWrapper>
      );

      // Wait for assessments to load
      await waitFor(() => {
        expect(screen.getByText('Product Quality Assessment')).toBeInTheDocument();
      });

      // Click filter dropdown
      const filterButton = screen.getByLabelText(/filter assessments/i);
      await user.click(filterButton);

      // Select completed filter
      const completedFilter = screen.getByText('Completed');
      await user.click(completedFilter);

      // Should only show completed assessments
      await waitFor(() => {
        expect(screen.getByText('Product Quality Assessment')).toBeInTheDocument();
        expect(screen.queryByText('Process Evaluation')).not.toBeInTheDocument();
      });
    });

    test('handles empty list state', () => {
      const emptyState = {
        assessments: {
          list: [],
          loading: false,
          error: null
        }
      };

      render(
        <TestWrapper initialState={emptyState}>
          <AssessmentList />
        </TestWrapper>
      );

      expect(screen.getByText(/no assessments found/i)).toBeInTheDocument();
    });
  });

  describe('AssessmentForm Component', () => {
    test('renders form fields correctly', () => {
      render(
        <TestWrapper>
          <AssessmentForm />
        </TestWrapper>
      );

      expect(screen.getByLabelText(/title/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/description/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/type/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/department/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/priority/i)).toBeInTheDocument();
    });

    test('submits form with valid data', async () => {
      const user = userEvent.setup();
      const mockOnSubmit = jest.fn();

      render(
        <TestWrapper>
          <AssessmentForm onSubmit={mockOnSubmit} />
        </TestWrapper>
      );

      // Fill form fields
      await user.type(screen.getByLabelText(/title/i), 'New Assessment');
      await user.type(screen.getByLabelText(/description/i), 'Test description');
      
      // Select type
      await user.click(screen.getByLabelText(/type/i));
      await user.click(screen.getByText('Product'));

      // Select department
      await user.click(screen.getByLabelText(/department/i));
      await user.click(screen.getByText('Manufacturing'));

      // Submit form
      await user.click(screen.getByRole('button', { name: /create assessment/i }));

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledWith(
          expect.objectContaining({
            title: 'New Assessment',
            description: 'Test description',
            type: 'product',
            department: 'Manufacturing'
          })
        );
      });
    });

    test('shows validation errors for invalid data', async () => {
      const user = userEvent.setup();

      render(
        <TestWrapper>
          <AssessmentForm />
        </TestWrapper>
      );

      // Submit empty form
      await user.click(screen.getByRole('button', { name: /create assessment/i }));

      await waitFor(() => {
        expect(screen.getByText(/title is required/i)).toBeInTheDocument();
        expect(screen.getByText(/type is required/i)).toBeInTheDocument();
        expect(screen.getByText(/department is required/i)).toBeInTheDocument();
      });
    });
  });

  describe('AssessmentDetail Component', () => {
    test('renders assessment details', () => {
      render(
        <TestWrapper>
          <AssessmentDetail assessmentId="1" />
        </TestWrapper>
      );

      expect(screen.getByText('Product Quality Assessment')).toBeInTheDocument();
      expect(screen.getByText(/widget a100 quality standards/i)).toBeInTheDocument();
      expect(screen.getByText('89')).toBeInTheDocument(); // Overall score
      expect(screen.getByText('Manufacturing')).toBeInTheDocument();
    });

    test('shows edit button for authorized users', () => {
      render(
        <TestWrapper>
          <AssessmentDetail assessmentId="1" />
        </TestWrapper>
      );

      expect(screen.getByRole('button', { name: /edit assessment/i })).toBeInTheDocument();
    });

    test('displays metrics visualization', () => {
      render(
        <TestWrapper>
          <AssessmentDetail assessmentId="1" />
        </TestWrapper>
      );

      // Check for metric labels
      expect(screen.getByText(/efficiency/i)).toBeInTheDocument();
      expect(screen.getByText(/reliability/i)).toBeInTheDocument();
      expect(screen.getByText(/performance/i)).toBeInTheDocument();
    });
  });

  describe('AIInsights Component', () => {
    const mockAIData = {
      qualityPrediction: {
        score: 91,
        confidence: 0.87,
        factors: [
          { factor: 'material_consistency', impact: 0.2 },
          { factor: 'process_stability', impact: 0.35 }
        ]
      },
      anomalies: [],
      recommendations: [
        {
          category: 'improvement',
          priority: 'medium',
          title: 'Enhance Material Screening',
          description: 'Implement additional quality checks',
          estimatedImpact: 5
        }
      ]
    };

    test('renders AI insights with predictions', () => {
      render(
        <TestWrapper>
          <AIInsights data={mockAIData} />
        </TestWrapper>
      );

      expect(screen.getByText(/ai insights/i)).toBeInTheDocument();
      expect(screen.getByText('91')).toBeInTheDocument(); // Predicted score
      expect(screen.getByText('87%')).toBeInTheDocument(); // Confidence
      expect(screen.getByText(/enhance material screening/i)).toBeInTheDocument();
    });

    test('shows loading state during analysis', () => {
      render(
        <TestWrapper>
          <AIInsights loading={true} />
        </TestWrapper>
      );

      expect(screen.getByText(/analyzing data/i)).toBeInTheDocument();
      expect(screen.getByTestId('loading-spinner')).toBeInTheDocument();
    });
  });

  describe('Sidebar Component', () => {
    test('renders navigation items', () => {
      render(
        <TestWrapper>
          <Sidebar />
        </TestWrapper>
      );

      expect(screen.getByText(/dashboard/i)).toBeInTheDocument();
      expect(screen.getByText(/assessments/i)).toBeInTheDocument();
      expect(screen.getByText(/analytics/i)).toBeInTheDocument();
    });

    test('highlights active navigation item', () => {
      // Mock location
      delete window.location;
      window.location = { pathname: '/dashboard' };

      render(
        <TestWrapper>
          <Sidebar />
        </TestWrapper>
      );

      const dashboardLink = screen.getByText(/dashboard/i).closest('a');
      expect(dashboardLink).toHaveClass('active');
    });

    test('collapses and expands sidebar', async () => {
      const user = userEvent.setup();

      render(
        <TestWrapper>
          <Sidebar />
        </TestWrapper>
      );

      const toggleButton = screen.getByRole('button', { name: /toggle sidebar/i });
      await user.click(toggleButton);

      // Sidebar should collapse
      expect(screen.getByTestId('sidebar')).toHaveClass('collapsed');
    });
  });

  describe('Header Component', () => {
    test('renders user information', () => {
      render(
        <TestWrapper>
          <Header />
        </TestWrapper>
      );

      expect(screen.getByText('Test User')).toBeInTheDocument();
      expect(screen.getByText('Quality Control')).toBeInTheDocument();
    });

    test('shows notification badge when there are unread notifications', () => {
      const notificationState = {
        notifications: {
          list: [
            { id: '1', title: 'Test Notification', read: false }
          ],
          unreadCount: 1
        }
      };

      render(
        <TestWrapper initialState={notificationState}>
          <Header />
        </TestWrapper>
      );

      expect(screen.getByText('1')).toBeInTheDocument(); // Badge count
    });

    test('opens user menu on profile click', async () => {
      const user = userEvent.setup();

      render(
        <TestWrapper>
          <Header />
        </TestWrapper>
      );

      const profileButton = screen.getByTestId('user-profile-button');
      await user.click(profileButton);

      expect(screen.getByText(/profile settings/i)).toBeInTheDocument();
      expect(screen.getByText(/logout/i)).toBeInTheDocument();
    });
  });

  describe('LoadingSpinner Component', () => {
    test('renders spinner with default message', () => {
      render(<LoadingSpinner />);

      expect(screen.getByTestId('loading-spinner')).toBeInTheDocument();
      expect(screen.getByText(/loading/i)).toBeInTheDocument();
    });

    test('renders with custom message', () => {
      render(<LoadingSpinner message="Processing data..." />);

      expect(screen.getByText('Processing data...')).toBeInTheDocument();
    });

    test('renders different sizes', () => {
      const { rerender } = render(<LoadingSpinner size="small" />);
      expect(screen.getByTestId('loading-spinner')).toHaveClass('small');

      rerender(<LoadingSpinner size="large" />);
      expect(screen.getByTestId('loading-spinner')).toHaveClass('large');
    });
  });

  describe('Accessibility Tests', () => {
    test('components have proper ARIA labels', () => {
      render(
        <TestWrapper>
          <Dashboard />
        </TestWrapper>
      );

      // Check for accessible elements
      expect(screen.getByRole('main')).toBeInTheDocument();
      expect(screen.getByRole('navigation')).toBeInTheDocument();
    });

    test('form controls are properly labeled', () => {
      render(
        <TestWrapper>
          <AssessmentForm />
        </TestWrapper>
      );

      const titleInput = screen.getByLabelText(/title/i);
      expect(titleInput).toHaveAttribute('aria-required', 'true');
    });

    test('buttons have accessible names', () => {
      render(
        <TestWrapper>
          <AssessmentList />
        </TestWrapper>
      );

      const createButton = screen.getByRole('button', { name: /create new assessment/i });
      expect(createButton).toBeInTheDocument();
    });
  });

  describe('Performance Tests', () => {
    test('components render within performance budget', () => {
      const startTime = performance.now();

      render(
        <TestWrapper>
          <Dashboard />
        </TestWrapper>
      );

      const renderTime = performance.now() - startTime;
      expect(renderTime).toBeLessThan(100); // 100ms budget
    });

    test('large lists are virtualized', () => {
      const largeAssessmentList = Array.from({ length: 1000 }, (_, i) => ({
        ...mockAssessments[0],
        id: i.toString(),
        title: `Assessment ${i}`
      }));

      const largeListState = {
        assessments: {
          list: largeAssessmentList,
          loading: false,
          error: null
        }
      };

      render(
        <TestWrapper initialState={largeListState}>
          <AssessmentList />
        </TestWrapper>
      );

      // Should only render visible items
      const renderedItems = screen.getAllByTestId('assessment-item');
      expect(renderedItems.length).toBeLessThan(50); // Virtualization limit
    });
  });

  describe('Error Boundary Tests', () => {
    test('error boundary catches component errors', () => {
      // Create a component that throws an error
      const ThrowError = () => {
        throw new Error('Test error');
      };

      // Suppress console.error for this test
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

      render(
        <TestWrapper>
          <ThrowError />
        </TestWrapper>
      );

      expect(screen.getByText(/something went wrong/i)).toBeInTheDocument();
      
      consoleSpy.mockRestore();
    });
  });

  describe('Responsive Design Tests', () => {
    test('components adapt to mobile viewport', () => {
      // Mock mobile viewport
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 375,
      });

      render(
        <TestWrapper>
          <Dashboard />
        </TestWrapper>
      );

      // Check for mobile-specific elements
      expect(screen.getByTestId('mobile-menu-button')).toBeInTheDocument();
    });

    test('sidebar collapses on tablet viewport', () => {
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 768,
      });

      render(
        <TestWrapper>
          <Sidebar />
        </TestWrapper>
      );

      expect(screen.getByTestId('sidebar')).toHaveClass('tablet-collapsed');
    });
  });
});

// Custom test utilities
export const customRender = (ui, options = {}) => {
  const AllTheProviders = ({ children }) => {
    return (
      <TestWrapper initialState={options.initialState}>
        {children}
      </TestWrapper>
    );
  };

  return render(ui, { wrapper: AllTheProviders, ...options });
};

export const createMockAssessment = (overrides = {}) => {
  return {
    ...mockAssessments[0],
    ...overrides
  };
};

export const waitForLoadingToFinish = () => {
  return waitFor(() => {
    expect(screen.queryByTestId('loading-spinner')).not.toBeInTheDocument();
  });
};

export * from '@testing-library/react';