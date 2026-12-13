const express = require('express');
const router = express.Router();
const { protect, requireSchoolTrack } = require('../middleware/auth');
const { adminOnly } = require('../middleware/admin');
const {
  getSchoolWorkspace,
  markSchoolAttendance,
  recordSchoolSolve,
  getCurriculumForClass,
  getClassQuestions,
  checkQuestionAnswer,
  saveGameSession,
  getSchoolAnalytics,
  getSchoolActivities,
  adminGetQuestions,
  adminCreateQuestion,
  adminUpdateQuestionStatus,
} = require('../controllers/schoolController');
const {
  getDiscussions,
  createDiscussion,
  toggleDiscussionUpvote,
  addDiscussionComment,
  getStudyPlans,
  enrollStudyPlan,
  getAssessments,
  startAssessment,
  submitAssessment,
} = require('../controllers/schoolFeaturesController');
const {
  getMyLists,
  getSingleList,
  createMyList,
  toggleQuestionInList,
  deleteMyList,
  getSubscriptionPlans,
  subscribePlan,
  cancelSubscription,
  getClassCheatsheets,
} = require('../controllers/schoolPlusController');

router.use(protect);

// Daily attendance, tasks, rewards & overview
router.get('/workspace', getSchoolWorkspace);
router.post('/attendance', markSchoolAttendance);
router.post('/solve', recordSchoolSolve);

// Curriculum, Chapter Question Bank (Classes 3-10), Adaptive Check & Games
router.get('/curriculum', getCurriculumForClass);
router.get('/questions', getClassQuestions);
router.post('/questions/check', checkQuestionAnswer);
router.post('/games/session', saveGameSession);
router.get('/analytics', getSchoolAnalytics);
router.get('/activities', getSchoolActivities);

// Discuss Board (Class-scoped forum & problem thoughts)
router.get('/discuss', getDiscussions);
router.post('/discuss', createDiscussion);
router.post('/discuss/:id/vote', toggleDiscussionUpvote);
router.post('/discuss/:id/comments', addDiscussionComment);

// Study Plans (Class-wise NCERT/CBSE curated plans)
router.get('/study-plans', getStudyPlans);
router.post('/study-plans/enroll', enrollStudyPlan);

// Proctored Assessments (Class-locked timed exams)
router.get('/assessments', getAssessments);
router.post('/assessments/start', startAssessment);
router.post('/assessments/submit', submitAssessment);

// My Lists (Favorite, Best Questions & Custom Study Lists)
router.get('/lists', getMyLists);
router.get('/lists/:listId', getSingleList);
router.post('/lists', createMyList);
router.post('/lists/:listId/toggle', toggleQuestionInList);
router.delete('/lists/:listId', deleteMyList);

// ACE Premium Subscription & Class Study Cheatsheets
router.get('/subscription', getSubscriptionPlans);
router.post('/subscription/subscribe', subscribePlan);
router.post('/subscription/cancel', cancelSubscription);
router.get('/cheatsheets', getClassCheatsheets);

// Admin / Teacher Content Review & Creation
router.get('/admin/questions', adminOnly, adminGetQuestions);
router.post('/admin/questions', adminOnly, adminCreateQuestion);
router.patch('/admin/questions/:id/status', adminOnly, adminUpdateQuestionStatus);

module.exports = router;
