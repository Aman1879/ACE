import api from './api.js';

export const createRazorpayOrder = (plan) =>
  api.post('/payments/razorpay/order', { plan });

export const verifyRazorpayPayment = (payload) =>
  api.post('/payments/razorpay/verify', payload);

export const markRazorpayPaymentFailed = (payload) =>
  api.post('/payments/razorpay/fail', payload);

export const getPaymentHistory = () =>
  api.get('/payments/history');
