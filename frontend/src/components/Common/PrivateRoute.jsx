import React from 'react';
import { useSelector } from 'react-redux';
import { Navigate, useLocation } from 'react-router-dom';

/**
 * PrivateRoute component protects routes that require authentication.
 * Wrap your protected routes with this component in App.jsx.
 *
 * Example:
 * <Route
 *   path="/dashboard/*"
 *   element={
 *     <PrivateRoute>
 *       <Dashboard />
 *     </PrivateRoute>
 *   }
 * />
 */
export default function PrivateRoute({ children }) {
  const isAuthenticated = useSelector(state => state.user.isAuthenticated);
  const location = useLocation();

  if (isAuthenticated === null) {
    // You can return a loading spinner while auth status is being determined
    return <div>Loading...</div>;
  }

  if (!isAuthenticated) {
    // Redirect to login, preserving the intended destination
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Authorized, render children
  return children;
}
