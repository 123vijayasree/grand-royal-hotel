import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import LoadingSpinner from './LoadingSpinner.jsx';

export default function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-royal-cream">
        <LoadingSpinner label="Verifying credentials..." />
      </div>
    );
  }

  if (!user) {
    const loginPath =
      roles?.length === 1 && roles[0] === 'ADMIN'
        ? '/admin/login'
        : roles?.length === 1 && roles[0] === 'RECEPTIONIST'
        ? '/receptionist/login'
        : '/login';
    return <Navigate to={loginPath} state={{ from: location.pathname + location.search }} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    const fallback =
      user.role === 'ADMIN'
        ? '/admin'
        : user.role === 'RECEPTIONIST'
        ? '/receptionist'
        : '/my-bookings';
    return <Navigate to={fallback} replace />;
  }

  return children;
}
