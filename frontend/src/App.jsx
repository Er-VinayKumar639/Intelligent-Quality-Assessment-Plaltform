import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Provider } from 'react-redux';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { CssBaseline } from '@mui/material';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { Toaster } from 'react-hot-toast';

// Redux Store
import { store } from './store';

// Common Components
import Header from './components/Common/Header';
import Sidebar from './components/Common/Sidebar';
import PrivateRoute from './components/Common/PrivateRoute';
import LoadingSpinner from './components/Common/LoadingSpinner';

// Dashboard Components
import Dashboard from './components/Dashboard/Dashboard';
import MetricsCard from './components/Dashboard/MetricsCard';
import QualityChart from './components/Dashboard/QualityChart';

// Assessment Components
import AssessmentList from './components/Assessments/AssessmentList';
import AssessmentForm from './components/Assessments/AssessmentForm';
import AssessmentDetail from './components/Assessments/AssessmentDetail';

// Analytics Components
import AIInsights from './components/Analytics/AIInsights';
import TrendAnalysis from './components/Analytics/TrendAnalysis';
import PredictiveView from './components/Analytics/PredictiveView';

// Auth Components
import Login from './components/Auth/Login';
import Register from './components/Auth/Register';

// User Components
import Profile from './components/User/Profile';

// Styles
import './styles/globals.css';
import './styles/components.css';
import './styles/themes.css';

// MUI Theme Configuration
const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#1976d2' },
    secondary: { main: '#dc004e' },
    background: { default: '#f5f5f5', paper: '#ffffff' }
  },
  typography: { fontFamily: '"Roboto","Helvetica","Arial",sans-serif' },
  components: {
    MuiButton: { styleOverrides: { root: { textTransform: 'none', borderRadius: 8 } } },
    MuiCard: { styleOverrides: { root: { boxShadow: '0 2px 8px rgba(0,0,0,0.1)', borderRadius: 12 } } }
  }
});

// Main Application Layout
const MainLayout = ({ children }) => (
  <div className="app-layout">
    <Header />
    <div className="layout-content">
      <Sidebar />
      <main className="main-content">{children}</main>
    </div>
  </div>
);

function App() {
  return (
    <Provider store={store}>
      <ThemeProvider theme={theme}>
        <LocalizationProvider dateAdapter={AdapterDateFns}>
          <CssBaseline />
          <Router>
            <Toaster position="top-right" />
            <Routes>
              {/* Public Routes */}
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />

              {/* Protected Routes */}
              <Route
                path="/*"
                element={
                  <PrivateRoute>
                    <MainLayout>
                      <Routes>
                        {/* Dashboard */}
                        <Route index element={<Navigate to="/dashboard" replace />} />
                        <Route path="dashboard" element={<Dashboard />} />

                        {/* Assessments */}
                        <Route path="assessments" element={<AssessmentList />} />
                        <Route path="assessments/new" element={<AssessmentForm />} />
                        <Route path="assessments/:id" element={<AssessmentDetail />} />
                        <Route path="assessments/:id/edit" element={<AssessmentForm />} />

                        {/* Analytics */}
                        <Route index element={<Navigate to="/dashboard" replace />} />
                        <Route path="analytics">
                          <Route index element={<Navigate to="insights" replace />} />
                          <Route path="insights" element={<AIInsights />} />
                          <Route path="trends" element={<TrendAnalysis />} />
                          <Route path="predictions" element={<PredictiveView />} />
                        </Route>

                        {/* User Profile */}
                        <Route path="profile" element={<Profile />} />

                        {/* Fallback */}
                        <Route path="*" element={<Navigate to="/dashboard" replace />} />
                      </Routes>
                    </MainLayout>
                  </PrivateRoute>
                }
              />
            </Routes>
          </Router>
        </LocalizationProvider>
      </ThemeProvider>
    </Provider>
  );
}

export default App;
