import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api.js';
import { isAdminRole } from '../utils/adminAuth.js';
import { trackLogin, trackLogout, trackSignUp } from '../utils/analytics.js';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async () => {
    const token = localStorage.getItem('ace_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const res = await api.get('/auth/me');
      const raw = res.data?.data;
      const userData = raw?.user ? { ...raw.user, profile: raw.profile } : raw;
      setUser(userData);
    } catch {
      localStorage.removeItem('ace_token');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    const { token, data } = res.data;
    localStorage.setItem('ace_token', token);
    try {
      const meRes = await api.get('/auth/me');
      const raw = meRes.data?.data;
      const fullData = raw?.user ? { ...raw.user, profile: raw.profile } : raw || data;
      setUser(fullData);
      trackLogin({
        studentType: fullData?.studentType || 'college',
        grade: fullData?.grade || fullData?.profile?.grade,
      });
      return fullData;
    } catch {
      setUser(data);
      trackLogin({
        studentType: data?.studentType || 'college',
        grade: data?.grade,
      });
      return data;
    }
  };

  const adminLogin = async (email, password) => {
    const res = await api.post('/admin/auth/login', { email, password });
    const { token, data } = res.data;
    localStorage.setItem('ace_token', token);
    setUser(data);
    return data;
  };

  const register = async (formData) => {
    const res = await api.post('/auth/register', formData);
    trackSignUp({
      studentType: formData?.studentType || 'college',
      grade: formData?.studentType === 'school' ? formData?.grade : undefined,
    });
    return res.data;
  };

  const logout = async () => {
    const fcmToken = localStorage.getItem('ace_fcm_token');
    const token = localStorage.getItem('ace_token');
    const wasLoggedIn = Boolean(token || user);
    const roleType = isAdminRole(user?.role) ? 'admin' : 'student';
    if (token) {
      try {
        const endpoint = roleType === 'admin' ? '/admin/auth/logout' : '/auth/logout';
        await api.post(endpoint, fcmToken ? { fcmToken } : {});
      } catch {
        // Ignore network failure during logout and clear local session cleanly
      }
    }
    localStorage.removeItem('ace_token');
    setUser(null);
    if (wasLoggedIn) {
      trackLogout({ roleType });
    }
  };

  const updateUser = (updatedData) => {
    setUser((prev) => ({ ...prev, ...updatedData }));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: !!user,
        login,
        adminLogin,
        register,
        logout,
        updateUser,
        loadUser,
        refreshUser: loadUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
