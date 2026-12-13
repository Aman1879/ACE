import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import LoadingScreen from '../components/common/LoadingScreen.jsx';
import { isAdminRole, isSuperAdmin } from '../utils/adminAuth.js';

export default function AdminRoute({ requireSuperAdmin = false }) {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) return <LoadingScreen />;
  if (!isAuthenticated) return <Navigate to="/admin/login" replace />;
  if (!isAdminRole(user?.role)) {
    return <Navigate to="/dashboard" replace />;
  }
  if (requireSuperAdmin && !isSuperAdmin(user)) {
    return <Navigate to="/admin" replace />;
  }
  return <Outlet />;
}
