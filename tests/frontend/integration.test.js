/**
 * Integration Tests for Quality Assessment Platform
 * End-to-end testing of user workflows and component interactions
 */

import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { BrowserRouter, MemoryRouter } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { rest } from 'msw';
import { setupServer } from 'msw/node';
import '@testing-library/jest-dom';

// Import main app components
import App from '../src/App';
import { store } from '../src/store';

// Mock service worker for API calls
const server = setupServer(
  // Authentication endpoints
  rest.post('/api/auth/login', (req, res, ctx) => {
    return res(
      ctx.json({
        token: 'mock-token',
        user: {
          id: '1',
          name: 'Test User',
          email: 'test@example.com',
          role: 'analyst',
          department: 'Quality Control'
        }
      })
    );
  }),

  rest.post('/api/auth/logout', (req, res, ctx) => {
    return res(ctx.json({ message: 'Logged out successfully' }));
  }),

  // Assessment endpoints
  rest.get('/api/assessments', (req, res, ctx) => {
    const page = req.url.searchParams.get('page') || '1';
    const limit = req.url.searchParams.get('limit') || '20';
    const status = req.url.searchParams.get('status');
    const department = req.url.searchParams.get('department');

    let assessments = [
      {
        id: '1',
        title: 'Product Quality Assessment',
        description: 'Assessment of Widget A100 quality standards',
        type: 'product',
        department: 'Manufacturing',
        status: 'completed',
        priority: 'high',
        overallScore: 89,
        dueDate: '2024-01-30T00:00:00Z',
        createdAt: '2024-01-15T10:00:00Z',
        createdBy: {
          id: 'user1',
          name: 'John Doe'
        },
        metrics: {
          efficiency: 0.85,
          reliability: 0.92,
          performance: 0.88,
          safety: 0.95,
          usability: 0.78
        }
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
        dueDate: '2024-02-15T00:00:00Z',
        createdAt: '2024-01-20T14:30:00Z',
        createdBy: {
          id: 'user2',
          name: 'Jane Smith'
        },
        metrics: {}
      },
      {
        id: '3',
        title: 'Service Quality Review',
        description: 'Customer service quality review',
        type: 'service',
        department: 'Customer Service',
        status: 'draft',
        priority: 'low',
        overallScore: null,
        dueDate: '2024-03-01T00:00:00Z',
        createdAt: '2024-01-25T09:15:00Z',
        createdBy: {
          id: 'user1',
          name: 'John Doe'
        },
        metrics: {}
      }
    ];

    // Apply filters
    if (status) {
      assessments = assessments.filter(a => a.status === status);
    }
    if (department) {
      assessments = assessments.filter(a => a.department === department);
    }

    return res(
      ctx.json({
        assessments,
        pagination: {
          currentPage: parseInt(page),
          limit: parseInt(limit),
          total: assessments.length,
          totalPages: Math.ceil(assessments.length / parseInt(limit))
        }
      })
    );
  }),

  rest.get('/api/assessments/:id', (req, res, ctx) => {
    const { id } = req.params;
    const assessment = {
      id,
      title: 'Product Quality Assessment',
      description: 'Detailed assessment of Widget A100 quality standards and compliance requirements',
      type: 'product',
      department: 'Manufacturing',
      status: 'completed',
      priority: 'high',
      overallScore: 89,
      dueDate: '2024-01-30T00:00:00Z',
      createdAt: '2024-01-15T10:00:00Z',
      completedAt: '2024-01-28T16:30:00Z',
      createdBy: {
        id: 'user1',
        name: 'John Doe'
      },
      assignedTo: [
        { id: 'user2', name: 'Jane Smith' },
        { id: 'user3', name: 'Mike Johnson' }
      ],
      criteria: [
        {
          id: 'material_quality',
          name: 'Material Quality',
          description: 'Assessment of raw material quality',
          weight: 0.3,
          score: 85,
          notes: 'Materials meet specifications'
        },
        {
          id: 'manufacturing_process',
          name: 'Manufacturing Process',
          description: 'Process control evaluation',
          weight: 0.4,
          score: 92,
          notes: 'Excellent process control'
        },
        {
          id: 'final_inspection',
          name: 'Final Inspection',
          description: 'Final product inspection',
          weight: 0.3,
          score: 88,
          notes: 'Meets quality standards'
        }
      ],
      metrics: {
        efficiency: 0.85,
        reliability: 0.92,
        performance: 0.88,
        safety: 0.95,
        usability: 0.78
      },
      comments: [
        {
          id: 'comment1',
          text: 'Initial assessment completed successfully',
          author: { name: 'John Doe' },
          createdAt: '2024-01-16T10:00:00Z'
        }
      ],
      aiAnalysis: {
        qualityPrediction: {
          score: 91,
          confidence: 0.87
        },
        recommendations: [
          {
            title: 'Improve Material Consistency',
            description: 'Consider additional quality checks for raw materials',
            priority: 'medium',
            estimatedImpact: 5
          }
        ]
      }
    };

    return res(ctx.json({ assessment }));
  }),

  rest.post('/api/assessments', (req, res, ctx) => {
    const newAssessment = {
      id: Date.now().toString(),
      ...req.body,
      status: 'draft',
      createdAt: new Date().toISOString(),
      createdBy: {
        id: '1',
        name: 'Test User'
      }
    };

    return res(ctx.status(201), ctx.json({ assessment: newAssessment }));
  }),

  rest.put('/api/assessments/:id', (req, res, ctx) => {
    const { id } = req.params;
    const updatedAssessment = {
      id,
      ...req.body,
      updatedAt: new Date().toISOString()
    };

    return res(ctx.json({ assessment: updatedAssessment }));
  }),

  rest.delete('/api/assessments/:id', (req, res, ctx) => {
    return res(ctx.json({ message: 'Assessment deleted successfully' }));
  }),

  // Analytics endpoints
  rest.get('/api/analytics/dashboard', (req, res, ctx) => {
    return res(
      ctx.json({
        overview: {
          totalAssessments: 150,
          completedAssessments: 120,
          averageScore: 84.5,
          completionRate: 80,
          pendingAssessments: 25,
          overdueAssessments: 5
        },
        trends: [
          { period: '2024-01', score: 82.3, count: 45 },
          { period: '2024-02', score: 84.1, count: 52 },
          { period: '2024-03', score: 86.2, count: 48 }
        ],
        distributions: {
          byDepartment: {
            'Manufacturing': 45,
            'Quality Control': 35,
            'Operations': 20,
            'Customer Service': 15,
            'Engineering': 35
          },
          byType: {
            'product': 90,
            'process': 45,
            'service': 15
          },
          byStatus: {
            'completed': 120,
            'in_progress': 20,
            'draft': 10
          }
        }
      })
    );
  }),

  // AI/ML endpoints
  rest.post('/api/ai/predict', (req, res, ctx) => {
    return res(
      ctx.json({
        prediction: 87.5,
        confidence: 0.92,
        factors: [
          { name: 'Efficiency', impact: 0.25 },
          { name: 'Reliability', impact: 0.30 },
          { name: 'Performance', impact: 0.20 }
        ]
      })
    );
  }),

  rest.post('/api/ai/analyze/:id', (req, res, ctx) => {
    return res(
      ctx.json({
        analysis: {
          qualityPrediction: {
            score: 91,
            confidence: 0.87
          },
          anomalies: [],
          recommendations: [
            {
              title: 'Enhance Quality Control',
              description: 'Implement additional quality checkpoints',
              priority: 'high',
              estimatedImpact: 8
            }
          ]
        }
      })
    );
  }),

  // User endpoints
  rest.get('/api/users/profile', (req, res, ctx) => {
    return res(
      ctx.json({
        user: {
          id: '1',
          name: 'Test User',
          email: 'test@example.com',
          role: 'analyst',
          department: 'Quality Control',
          preferences: {
            theme: 'light',
            notifications: { email: true, push: true }
          }
        }
      })
    );
  }),

  // Notifications
  rest.get('/api/notifications', (req, res, ctx) => {
    return res(
      ctx.json({
        notifications: [
          {
            id: '1',
            title: 'Assessment Completed',
            message: 'Product Quality Assessment has been completed',
            type: 'success',
            read: false,
            createdAt: '2024-01-28T10:00:00Z'
          },
          {
            id: '2',
            title: 'New Assignment',
            message: 'You have been assigned to Process Evaluation',
            type: 'info',
            read: false,
            createdAt: '2024-01-27T14:30:00Z'
          }
        ],
        unreadCount: 2
      })
    );
  })
);

// Enable API mocking before all tests
beforeAll(() => server.listen());

// Reset any runtime request handlers
afterEach(() => server.resetHandlers());

// Disable API mocking after all tests
afterAll(() => server.close());

// Test wrapper component
const TestWrapper = ({ children, initialRoute = '/' }) => {
  const theme = createTheme();

  return (
    <Provider store={store}>
      <MemoryRouter initialEntries={[initialRoute]}>
        <ThemeProvider theme={theme}>
          {children}
        </ThemeProvider>
      </MemoryRouter>
    </Provider>
  );
};

describe('Integration Tests', () => {
  beforeEach(() => {
    // Clear any existing auth state
    localStorage.clear();
    sessionStorage.clear();
  });

  describe('Authentication Flow', () => {
    test('user can login and access dashboard', async () => {
      const user = userEvent.setup();

      render(
        <TestWrapper initialRoute="/login">
          <App />
        </TestWrapper>
      );

      // Should show login form
      expect(screen.getByText(/sign in/i)).toBeInTheDocument();

      // Fill login form
      await user.type(screen.getByLabelText(/email/i), 'test@example.com');
      await user.type(screen.getByLabelText(/password/i), 'password123');

      // Submit login
      await user.click(screen.getByRole('button', { name: /sign in/i }));

      // Should redirect to dashboard
      await waitFor(() => {
        expect(screen.getByText(/quality assessment dashboard/i)).toBeInTheDocument();
      });

      // Should show user info
      expect(screen.getByText('Test User')).toBeInTheDocument();
    });

    test('user can logout', async () => {
      const user = userEvent.setup();

      // Start with authenticated user
      localStorage.setItem('authToken', 'mock-token');

      render(
        <TestWrapper initialRoute="/dashboard">
          <App />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('Test User')).toBeInTheDocument();
      });

      // Click user profile
      await user.click(screen.getByTestId('user-profile-button'));

      // Click logout
      await user.click(screen.getByText(/logout/i));

      // Should redirect to login
      await waitFor(() => {
        expect(screen.getByText(/sign in/i)).toBeInTheDocument();
      });
    });

    test('unauthenticated user is redirected to login', () => {
      render(
        <TestWrapper initialRoute="/dashboard">
          <App />
        </TestWrapper>
      );

      // Should redirect to login
      expect(screen.getByText(/sign in/i)).toBeInTheDocument();
    });
  });

  describe('Assessment Management Flow', () => {
    beforeEach(() => {
      // Set authenticated state
      localStorage.setItem('authToken', 'mock-token');
    });

    test('user can view assessment list and navigate to details', async () => {
      const user = userEvent.setup();

      render(
        <TestWrapper initialRoute="/assessments">
          <App />
        </TestWrapper>
      );

      // Wait for assessments to load
      await waitFor(() => {
        expect(screen.getByText('Product Quality Assessment')).toBeInTheDocument();
      });

      // Should show multiple assessments
      expect(screen.getByText('Process Evaluation')).toBeInTheDocument();
      expect(screen.getByText('Service Quality Review')).toBeInTheDocument();

      // Click on an assessment to view details
      await user.click(screen.getByText('Product Quality Assessment'));

      // Should navigate to assessment detail page
      await waitFor(() => {
        expect(screen.getByText(/detailed assessment of widget a100/i)).toBeInTheDocument();
      });

      // Should show metrics
      expect(screen.getByText(/efficiency/i)).toBeInTheDocument();
      expect(screen.getByText(/reliability/i)).toBeInTheDocument();
    });

    test('user can filter assessments', async () => {
      const user = userEvent.setup();

      render(
        <TestWrapper initialRoute="/assessments">
          <App />
        </TestWrapper>
      );

      // Wait for assessments to load
      await waitFor(() => {
        expect(screen.getByText('Product Quality Assessment')).toBeInTheDocument();
      });

      // Initially should show all assessments
      expect(screen.getByText('Process Evaluation')).toBeInTheDocument();

      // Apply status filter
      await user.click(screen.getByLabelText(/filter by status/i));
      await user.click(screen.getByText('Completed'));

      // Should filter results
      await waitFor(() => {
        expect(screen.getByText('Product Quality Assessment')).toBeInTheDocument();
        expect(screen.queryByText('Process Evaluation')).not.toBeInTheDocument();
      });
    });

    test('user can create new assessment', async () => {
      const user = userEvent.setup();

      render(
        <TestWrapper initialRoute="/assessments">
          <App />
        </TestWrapper>
      );

      // Click create button
      await user.click(screen.getByRole('button', { name: /create new assessment/i }));

      // Should navigate to create form
      await waitFor(() => {
        expect(screen.getByText(/create assessment/i)).toBeInTheDocument();
      });

      // Fill form
      await user.type(screen.getByLabelText(/title/i), 'New Integration Test Assessment');
      await user.type(screen.getByLabelText(/description/i), 'This is a test assessment created during integration testing');

      // Select type
      await user.click(screen.getByLabelText(/type/i));
      await user.click(screen.getByText('Product'));

      // Select department
      await user.click(screen.getByLabelText(/department/i));
      await user.click(screen.getByText('Manufacturing'));

      // Select priority
      await user.click(screen.getByLabelText(/priority/i));
      await user.click(screen.getByText('High'));

      // Submit form
      await user.click(screen.getByRole('button', { name: /create assessment/i }));

      // Should redirect back to list with success message
      await waitFor(() => {
        expect(screen.getByText(/assessment created successfully/i)).toBeInTheDocument();
      });
    });

    test('user can edit existing assessment', async () => {
      const user = userEvent.setup();

      render(
        <TestWrapper initialRoute="/assessments/1">
          <App />
        </TestWrapper>
      );

      // Wait for assessment details to load
      await waitFor(() => {
        expect(screen.getByText('Product Quality Assessment')).toBeInTheDocument();
      });

      // Click edit button
      await user.click(screen.getByRole('button', { name: /edit assessment/i }));

      // Should show edit form
      await waitFor(() => {
        expect(screen.getByDisplayValue('Product Quality Assessment')).toBeInTheDocument();
      });

      // Update title
      const titleInput = screen.getByLabelText(/title/i);
      await user.clear(titleInput);
      await user.type(titleInput, 'Updated Product Quality Assessment');

      // Save changes
      await user.click(screen.getByRole('button', { name: /save changes/i }));

      // Should show updated title
      await waitFor(() => {
        expect(screen.getByText('Updated Product Quality Assessment')).toBeInTheDocument();
      });
    });

    test('user can delete assessment', async () => {
      const user = userEvent.setup();

      render(
        <TestWrapper initialRoute="/assessments/1">
          <App />
        </TestWrapper>
      );

      // Wait for assessment details to load
      await waitFor(() => {
        expect(screen.getByText('Product Quality Assessment')).toBeInTheDocument();
      });

      // Click delete button
      await user.click(screen.getByRole('button', { name: /delete assessment/i }));

      // Should show confirmation dialog
      expect(screen.getByText(/are you sure you want to delete/i)).toBeInTheDocument();

      // Confirm deletion
      await user.click(screen.getByRole('button', { name: /confirm delete/i }));

      // Should redirect to list with success message
      await waitFor(() => {
        expect(screen.getByText(/assessment deleted successfully/i)).toBeInTheDocument();
      });
    });
  });

  describe('AI Analysis Flow', () => {
    beforeEach(() => {
      localStorage.setItem('authToken', 'mock-token');
    });

    test('user can trigger AI analysis on assessment', async () => {
      const user = userEvent.setup();

      render(
        <TestWrapper initialRoute="/assessments/1">
          <App />
        </TestWrapper>
      );

      // Wait for assessment to load
      await waitFor(() => {
        expect(screen.getByText('Product Quality Assessment')).toBeInTheDocument();
      });

      // Click AI analysis button
      await user.click(screen.getByRole('button', { name: /run ai analysis/i }));

      // Should show loading state
      expect(screen.getByText(/analyzing/i)).toBeInTheDocument();

      // Should show AI insights after analysis
      await waitFor(() => {
        expect(screen.getByText(/ai insights/i)).toBeInTheDocument();
      });

      // Should show recommendations
      expect(screen.getByText(/enhance quality control/i)).toBeInTheDocument();
    });

    test('user can view quality predictions', async () => {
      const user = userEvent.setup();

      render(
        <TestWrapper initialRoute="/predictions">
          <App />
        </TestWrapper>
      );

      // Fill prediction form
      await user.type(screen.getByLabelText(/efficiency/i), '0.85');
      await user.type(screen.getByLabelText(/reliability/i), '0.92');
      await user.type(screen.getByLabelText(/performance/i), '0.88');

      // Request prediction
      await user.click(screen.getByRole('button', { name: /predict quality/i }));

      // Should show prediction results
      await waitFor(() => {
        expect(screen.getByText(/predicted score/i)).toBeInTheDocument();
        expect(screen.getByText('87.5')).toBeInTheDocument();
        expect(screen.getByText(/92% confidence/i)).toBeInTheDocument();
      });
    });
  });

  describe('Dashboard and Analytics Flow', () => {
    beforeEach(() => {
      localStorage.setItem('authToken', 'mock-token');
    });

    test('user can view dashboard metrics', async () => {
      render(
        <TestWrapper initialRoute="/dashboard">
          <App />
        </TestWrapper>
      );

      // Wait for dashboard to load
      await waitFor(() => {
        expect(screen.getByText(/quality assessment dashboard/i)).toBeInTheDocument();
      });

      // Should show key metrics
      expect(screen.getByText('150')).toBeInTheDocument(); // Total assessments
      expect(screen.getByText('84.5')).toBeInTheDocument(); // Average score
      expect(screen.getByText('80%')).toBeInTheDocument(); // Completion rate

      // Should show charts
      expect(screen.getByText(/quality trends/i)).toBeInTheDocument();
      expect(screen.getByText(/department distribution/i)).toBeInTheDocument();
    });

    test('user can filter dashboard by time range', async () => {
      const user = userEvent.setup();

      render(
        <TestWrapper initialRoute="/dashboard">
          <App />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText(/quality assessment dashboard/i)).toBeInTheDocument();
      });

      // Change time range
      await user.click(screen.getByLabelText(/time range/i));
      await user.click(screen.getByText('Last 30 days'));

      // Dashboard should update with filtered data
      await waitFor(() => {
        expect(screen.getByText(/last 30 days/i)).toBeInTheDocument();
      });
    });

    test('user can navigate between different analytics views', async () => {
      const user = userEvent.setup();

      render(
        <TestWrapper initialRoute="/dashboard">
          <App />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText(/quality assessment dashboard/i)).toBeInTheDocument();
      });

      // Navigate to trends view
      await user.click(screen.getByText(/view trends/i));

      await waitFor(() => {
        expect(screen.getByText(/trend analysis/i)).toBeInTheDocument();
      });

      // Navigate to reports
      await user.click(screen.getByText(/reports/i));

      await waitFor(() => {
        expect(screen.getByText(/quality reports/i)).toBeInTheDocument();
      });
    });
  });

  describe('Notification Flow', () => {
    beforeEach(() => {
      localStorage.setItem('authToken', 'mock-token');
    });

    test('user can view and interact with notifications', async () => {
      const user = userEvent.setup();

      render(
        <TestWrapper initialRoute="/dashboard">
          <App />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('Test User')).toBeInTheDocument();
      });

      // Should show notification badge
      expect(screen.getByText('2')).toBeInTheDocument(); // Unread count

      // Click notifications
      await user.click(screen.getByTestId('notifications-button'));

      // Should show notification dropdown
      expect(screen.getByText('Assessment Completed')).toBeInTheDocument();
      expect(screen.getByText('New Assignment')).toBeInTheDocument();

      // Click on a notification
      await user.click(screen.getByText('Assessment Completed'));

      // Should mark as read and navigate
      await waitFor(() => {
        expect(screen.getByText('1')).toBeInTheDocument(); // Updated unread count
      });
    });
  });

  describe('Responsive Design Flow', () => {
    test('mobile navigation works correctly', async () => {
      // Mock mobile viewport
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 375,
      });

      const user = userEvent.setup();
      localStorage.setItem('authToken', 'mock-token');

      render(
        <TestWrapper initialRoute="/dashboard">
          <App />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByTestId('mobile-menu-button')).toBeInTheDocument();
      });

      // Open mobile menu
      await user.click(screen.getByTestId('mobile-menu-button'));

      // Should show navigation items
      expect(screen.getByText(/dashboard/i)).toBeInTheDocument();
      expect(screen.getByText(/assessments/i)).toBeInTheDocument();

      // Navigate to assessments
      await user.click(screen.getByText(/assessments/i));

      await waitFor(() => {
        expect(screen.getByText('Product Quality Assessment')).toBeInTheDocument();
      });
    });
  });

  describe('Error Handling Flow', () => {
    test('handles network errors gracefully', async () => {
      // Override server to return error
      server.use(
        rest.get('/api/assessments', (req, res, ctx) => {
          return res(ctx.status(500), ctx.json({ error: 'Internal server error' }));
        })
      );

      localStorage.setItem('authToken', 'mock-token');

      render(
        <TestWrapper initialRoute="/assessments">
          <App />
        </TestWrapper>
      );

      // Should show error message
      await waitFor(() => {
        expect(screen.getByText(/failed to load assessments/i)).toBeInTheDocument();
      });

      // Should show retry button
      expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
    });

    test('handles unauthorized access', async () => {
      // Override server to return 401
      server.use(
        rest.get('/api/assessments', (req, res, ctx) => {
          return res(ctx.status(401), ctx.json({ error: 'Unauthorized' }));
        })
      );

      localStorage.setItem('authToken', 'invalid-token');

      render(
        <TestWrapper initialRoute="/assessments">
          <App />
        </TestWrapper>
      );

      // Should redirect to login
      await waitFor(() => {
        expect(screen.getByText(/sign in/i)).toBeInTheDocument();
      });
    });
  });

  describe('Performance and Loading States', () => {
    test('shows loading states during data fetching', async () => {
      // Delay server response
      server.use(
        rest.get('/api/assessments', (req, res, ctx) => {
          return res(ctx.delay(1000), ctx.json({ assessments: [], pagination: {} }));
        })
      );

      localStorage.setItem('authToken', 'mock-token');

      render(
        <TestWrapper initialRoute="/assessments">
          <App />
        </TestWrapper>
      );

      // Should show loading spinner
      expect(screen.getByTestId('loading-spinner')).toBeInTheDocument();

      // Should show loading text
      expect(screen.getByText(/loading assessments/i)).toBeInTheDocument();

      // Wait for data to load
      await waitFor(() => {
        expect(screen.queryByTestId('loading-spinner')).not.toBeInTheDocument();
      }, { timeout: 2000 });
    });
  });

  describe('Form Validation Flow', () => {
    beforeEach(() => {
      localStorage.setItem('authToken', 'mock-token');
    });

    test('form validation prevents submission with invalid data', async () => {
      const user = userEvent.setup();

      render(
        <TestWrapper initialRoute="/assessments/new">
          <App />
        </TestWrapper>
      );

      // Try to submit empty form
      await user.click(screen.getByRole('button', { name: /create assessment/i }));

      // Should show validation errors
      await waitFor(() => {
        expect(screen.getByText(/title is required/i)).toBeInTheDocument();
        expect(screen.getByText(/type is required/i)).toBeInTheDocument();
        expect(screen.getByText(/department is required/i)).toBeInTheDocument();
      });

      // Form should not submit
      expect(screen.getByText(/create assessment/i)).toBeInTheDocument();
    });
  });
});

// Performance testing utilities
export const measureRenderTime = (component) => {
  const start = performance.now();
  render(component);
  const end = performance.now();
  return end - start;
};

// Mock data generators
export const generateMockAssessments = (count = 10) => {
  return Array.from({ length: count }, (_, i) => ({
    id: i.toString(),
    title: `Test Assessment ${i}`,
    type: ['product', 'process', 'service'][i % 3],
    department: ['Manufacturing', 'Operations', 'Quality Control'][i % 3],
    status: ['draft', 'in_progress', 'completed'][i % 3],
    overallScore: Math.floor(Math.random() * 40) + 60,
    createdAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString()
  }));
};