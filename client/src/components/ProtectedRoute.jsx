import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import LoadingSpinner from './LoadingSpinner';

export function ProtectedRoute({ children, adminOnly = false, permission }) {
  const { isAuthenticated, loading, isAdmin, can } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingSpinner fullScreen label="Powering up workspace..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (adminOnly && !isAdmin) {
    return (
      <div className="energy-card p-10 text-center max-w-lg mx-auto mt-12">
        <h2 className="font-display font-bold text-xl text-rose-500">Admin Access Required</h2>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          This module is restricted to administrators. Contact your shop owner if you need access.
        </p>
      </div>
    );
  }

  if (permission && !can(permission)) {
    return (
      <div className="energy-card p-10 text-center max-w-lg mx-auto mt-12">
        <h2 className="font-display font-bold text-xl text-amber-500">Permission Restricted</h2>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Your staff account does not have permission to access this module.
        </p>
      </div>
    );
  }

  return children;
}

export default ProtectedRoute;

