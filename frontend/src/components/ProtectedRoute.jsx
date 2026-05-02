import React from 'react';
import { Navigate } from 'react-router-dom';
import authServices from '../services/authServices';

const ProtectedRoute = ({ children, requiredRole }) => {
  const user = authServices.getCurrentUser();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRole) {
    const roles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
    if (!roles.includes(user.role)) {
      return <Navigate to={`/${user.role}`} replace />;
    }
  }

  return children;
};

export default ProtectedRoute;
