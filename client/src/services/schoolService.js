import api from './api.js';

export const getSchoolWorkspace = (month) =>
  api.get('/school/workspace', { params: month ? { month } : {} });

export const markSchoolAttendance = () => api.post('/school/attendance');

export const recordSchoolSolve = (payload) => api.post('/school/solve', payload);

export const getSchoolCurriculum = (params) =>
  api.get('/school/curriculum', { params });

export const getSchoolQuestions = (params) =>
  api.get('/school/questions', { params });

export const checkSchoolQuestionAnswer = (payload) =>
  api.post('/school/questions/check', payload);

export const saveSchoolGameSession = (payload) =>
  api.post('/school/games/session', payload);

export const getSchoolAnalytics = (params) =>
  api.get('/school/analytics', { params });

// Discuss Board
export const getSchoolDiscussions = (params) =>
  api.get('/school/discuss', { params });

export const createSchoolDiscussion = (payload) =>
  api.post('/school/discuss', payload);

export const toggleSchoolDiscussionVote = (id) =>
  api.post(`/school/discuss/${id}/vote`);

export const addSchoolDiscussionComment = (id, text) =>
  api.post(`/school/discuss/${id}/comments`, { text });

// Study Plans
export const getSchoolStudyPlans = (params) =>
  api.get('/school/study-plans', { params });

export const enrollSchoolStudyPlan = (planId, params = {}) =>
  api.post('/school/study-plans/enroll', { planId, ...params });

// Proctored Assessments
export const getSchoolAssessments = (params) =>
  api.get('/school/assessments', { params });

export const startSchoolAssessment = (payload) =>
  api.post('/school/assessments/start', payload);

export const submitSchoolAssessment = (payload) =>
  api.post('/school/assessments/submit', payload);

// My Lists (Favorite, Best Questions & Custom Lists)
export const getMySchoolLists = (params) =>
  api.get('/school/lists', { params });

export const getSingleSchoolList = (listId) =>
  api.get(`/school/lists/${listId}`);

export const createMySchoolList = (payload) =>
  api.post('/school/lists', payload);

export const toggleSchoolListQuestion = (listId, questionId) =>
  api.post(`/school/lists/${listId}/toggle`, { questionId });

export const deleteMySchoolList = (listId) =>
  api.delete(`/school/lists/${listId}`);

// ACE Premium Subscription & Class Study Cheatsheets
export const getSchoolSubscription = () =>
  api.get('/school/subscription');

export const subscribeSchoolPlan = (payload) =>
  api.post('/school/subscription/subscribe', payload);

export const cancelSchoolSubscription = () =>
  api.post('/school/subscription/cancel');

export const getSchoolCheatsheets = () =>
  api.get('/school/cheatsheets');
