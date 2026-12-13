import api from './api.js';

// Admin Auth & Profile
export const adminLoginApi = (email, password) => api.post('/admin/auth/login', { email, password });
export const adminLogoutApi = () => api.post('/admin/auth/logout');
export const getAdminMe = () => api.get('/admin/auth/me');
export const updateAdminProfile = (data) => api.put('/admin/auth/profile', data);
export const updateAdminPassword = (data) => api.put('/admin/auth/password', data);

// Platform Overview
export const getAdminOverview = () => api.get('/admin/overview');

// Student Management
export const getAdminStudents = (params) => api.get('/admin/students', { params });
export const getAdminStudentDetail = (id) => api.get(`/admin/students/${id}`);
export const updateAdminStudent = (id, data) => api.put(`/admin/students/${id}`, data);
export const softDeleteAdminStudent = (id) => api.delete(`/admin/students/${id}`);
export const restoreAdminStudent = (id) => api.post(`/admin/students/${id}/restore`);
export const bulkUpdateAdminStudents = (payload) => api.post('/admin/students/bulk', payload);
export const searchStudentsLite = (q) => api.get('/admin/students/search-lite', { params: { q } });

// Content Management (Classes 3-10, Subjects, Chapters, Materials, Questions, Games & Tasks)
export const getAdminCurriculum = (params) => api.get('/admin/content/curriculum', { params });
export const createAdminSubject = (data) => api.post('/admin/content/curriculum', data);
export const updateAdminSubject = (id, data) => api.put(`/admin/content/curriculum/${id}`, data);
export const upsertAdminChapter = (subjectId, data) => api.post(`/admin/content/curriculum/${subjectId}/chapters`, data);
export const addAdminMaterial = (subjectId, chapterNo, data) =>
  api.post(`/admin/content/curriculum/${subjectId}/chapters/${chapterNo}/materials`, data);
export const deleteAdminMaterial = (subjectId, chapterNo, materialId) =>
  api.delete(`/admin/content/curriculum/${subjectId}/chapters/${chapterNo}/materials/${materialId}`);

export const getAdminQuestions = (params) => api.get('/admin/content/questions', { params });
export const createAdminQuestion = (data) => api.post('/admin/content/questions', data);
export const updateAdminQuestion = (id, data) => api.put(`/admin/content/questions/${id}`, data);
export const updateAdminQuestionStatus = (id, status) =>
  api.patch(`/admin/content/questions/${id}/status`, { status });
export const deleteAdminQuestion = (id) => api.delete(`/admin/content/questions/${id}`);

export const getAdminActivities = (params) => api.get('/admin/content/activities', { params });
export const createAdminActivity = (data) => api.post('/admin/content/activities', data);
export const updateAdminActivity = (id, data) => api.put(`/admin/content/activities/${id}`, data);
export const deleteAdminActivity = (id) => api.delete(`/admin/content/activities/${id}`);

// Rewards, Manual Coin Adjustments, Rules & Badges
export const adjustStudentRewards = (data) => api.post('/admin/rewards/adjust', data);
export const getRewardTransactions = (params) => api.get('/admin/rewards/transactions', { params });
export const getAdminRewardRules = () => api.get('/admin/rewards/rules');
export const createAdminRewardRule = (data) => api.post('/admin/rewards/rules', data);
export const updateAdminRewardRule = (id, data) => api.put(`/admin/rewards/rules/${id}`, data);
export const deleteAdminRewardRule = (id) => api.delete(`/admin/rewards/rules/${id}`);
export const getAdminBadges = () => api.get('/admin/rewards/badges');
export const createAdminBadge = (data) => api.post('/admin/rewards/badges', data);
export const updateAdminBadge = (id, data) => api.put(`/admin/rewards/badges/${id}`, data);
export const deleteAdminBadge = (id) => api.delete(`/admin/rewards/badges/${id}`);

// Store & Orders
export const getAdminProducts = () => api.get('/admin/store/products');
export const createAdminProduct = (data) => api.post('/admin/store/products', data);
export const updateAdminProduct = (id, data) => api.put(`/admin/store/products/${id}`, data);
export const deleteAdminProduct = (id) => api.delete(`/admin/store/products/${id}`);
export const getAdminOrders = (params) => api.get('/admin/orders', { params });
export const updateAdminOrder = (id, data) => api.put(`/admin/orders/${id}`, data);

// Announcements & Real FCM Push Campaigns
export const previewAnnouncementAudience = (data) => api.post('/admin/announcements/preview-audience', data);
export const getAdminAnnouncements = (params) => api.get('/admin/announcements', { params });
export const createAdminAnnouncement = (data) => api.post('/admin/announcements', data);
export const updateAdminAnnouncement = (id, data) => api.put(`/admin/announcements/${id}`, data);
export const sendAdminAnnouncementNow = (id, confirmed = true) =>
  api.post(`/admin/announcements/${id}/send-now`, { confirmed });
export const archiveAdminAnnouncement = (id) => api.patch(`/admin/announcements/${id}/archive`);
export const deleteAdminAnnouncement = (id) => api.delete(`/admin/announcements/${id}`);
export const getAdminDeliveryLogs = () => api.get('/admin/notifications/delivery-logs');

// Immutable Audit Logs (Super Admin Only)
export const getAdminAuditLogs = (params) => api.get('/admin/audit-logs', { params });
