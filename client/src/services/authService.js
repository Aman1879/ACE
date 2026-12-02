import api from './api.js';

export const getMe = () => api.get('/auth/me');
export const changePassword = (data) => api.put('/auth/change-password', data);
export const forgotPassword = (data) => api.post('/auth/forgot-password', data);
export const resetPasswordWithOtp = (data) => api.post('/auth/reset-password-otp', data);
export const resetPasswordWithToken = (token, data) =>
  api.put(`/auth/reset-password/${token}`, data);
export const sendVerificationCode = (data) => api.post('/auth/send-verification-code', data);
export const verifyEmailCode = (data) => api.post('/auth/verify-email-code', data);
