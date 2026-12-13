import React, { Suspense, lazy, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { AuthModalProvider, useAuthModal } from './context/AuthModalContext.jsx';
import LoadingScreen from './components/common/LoadingScreen.jsx';
import ProtectedRoute from './routes/ProtectedRoute.jsx';
import GuestRoute from './routes/GuestRoute.jsx';
import AdminRoute from './routes/AdminRoute.jsx';
import { isNativeMobile } from './mobile/utils/platform.js';
import { initAnalytics, trackPageView } from './utils/analytics.js';

const NativeAppRoutes = lazy(() => import('./mobile/NativeAppRoutes.jsx'));

// Public pages
const LandingPage = lazy(() => import('./pages/landing/LandingPage.jsx'));
const PublicProfilePage = lazy(() => import('./pages/portfolio/PublicProfilePage.jsx'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage.jsx'));

// Auth pages
const ResetPasswordPage = lazy(() => import('./pages/auth/ResetPasswordPage.jsx'));
const OnboardingPage = lazy(() => import('./pages/auth/OnboardingPage.jsx'));

function LandingWithAuthModal({ mode }) {
  const { openAuthModal } = useAuthModal();
  const location = useLocation();
  const params = new URLSearchParams(location.search);

  useEffect(() => {
    openAuthModal(mode, {
      email: params.get('email') || '',
      registeredBanner: params.get('registered') === 'true',
      redirectTo: location.state?.from?.pathname || null,
    });
  }, [mode, location.search]);

  return <LandingPage />;
}

// Dashboard layout + pages
const DashboardLayout = lazy(() => import('./components/layout/DashboardLayout.jsx'));
const DashboardOverview = lazy(() => import('./pages/dashboard/DashboardOverview.jsx'));
const ProfilePage = lazy(() => import('./pages/dashboard/ProfilePage.jsx'));
const ProjectsPage = lazy(() => import('./pages/dashboard/ProjectsPage.jsx'));
const CertificatesPage = lazy(() => import('./pages/dashboard/CertificatesPage.jsx'));
const AchievementsPage = lazy(() => import('./pages/dashboard/AchievementsPage.jsx'));
const CodingPage = lazy(() => import('./pages/dashboard/CodingPage.jsx'));
const SkillsPage = lazy(() => import('./pages/dashboard/SkillsPage.jsx'));
const ResumePage = lazy(() => import('./pages/dashboard/ResumePage.jsx'));
const PortfolioPage = lazy(() => import('./pages/dashboard/PortfolioPage.jsx'));
const InternshipsPage = lazy(() => import('./pages/dashboard/InternshipsPage.jsx'));
const PlacementsPage = lazy(() => import('./pages/dashboard/PlacementsPage.jsx'));
const GoalsPage = lazy(() => import('./pages/dashboard/GoalsPage.jsx'));
const NotesPage = lazy(() => import('./pages/dashboard/NotesPage.jsx'));
const StreakPage = lazy(() => import('./pages/dashboard/StreakPage.jsx'));
const StorePage = lazy(() => import('./pages/dashboard/StorePage.jsx'));
const LeaderboardPage = lazy(() => import('./pages/dashboard/LeaderboardPage.jsx'));
const SettingsPage = lazy(() => import('./pages/dashboard/SettingsPage.jsx'));
const NotificationsPage = lazy(() => import('./pages/dashboard/NotificationsPage.jsx'));
const SchoolPracticePage = lazy(() => import('./pages/dashboard/SchoolPracticePage.jsx'));
const SchoolDiscussPage = lazy(() => import('./pages/dashboard/SchoolDiscussPage.jsx'));
const SchoolStudyPlanPage = lazy(() => import('./pages/dashboard/SchoolStudyPlanPage.jsx'));
const SchoolAssessmentPage = lazy(() => import('./pages/dashboard/SchoolAssessmentPage.jsx'));
const SchoolListsPage = lazy(() => import('./pages/dashboard/SchoolListsPage.jsx'));
const SchoolPremiumPage = lazy(() => import('./pages/dashboard/SchoolPremiumPage.jsx'));
const SchoolCheatsheetsPage = lazy(() => import('./pages/dashboard/SchoolCheatsheetsPage.jsx'));

// Admin pages
const AdminLoginPage = lazy(() => import('./pages/admin/AdminLoginPage.jsx'));
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout.jsx'));
const AdminOverview = lazy(() => import('./pages/admin/AdminOverview.jsx'));
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers.jsx'));
const AdminContent = lazy(() => import('./pages/admin/AdminContent.jsx'));
const AdminStore = lazy(() => import('./pages/admin/AdminStore.jsx'));
const AdminOrders = lazy(() => import('./pages/admin/AdminOrders.jsx'));
const AdminRewardRules = lazy(() => import('./pages/admin/AdminRewardRules.jsx'));
const AdminAnnouncements = lazy(() => import('./pages/admin/AdminAnnouncements.jsx'));
const AdminAuditLogs = lazy(() => import('./pages/admin/AdminAuditLogs.jsx'));
const AdminSettingsPage = lazy(() => import('./pages/admin/AdminSettingsPage.jsx'));

function RouteAnalyticsTracker() {
  const location = useLocation();

  useEffect(() => {
    initAnalytics();
  }, []);

  useEffect(() => {
    trackPageView({
      pathname: location.pathname,
      search: location.search,
      title: document.title,
    });
  }, [location.pathname, location.search]);

  return null;
}

export default function App() {
  const nativeMobile = isNativeMobile();

  return (
    <AuthProvider>
      <AuthModalProvider>
        <RouteAnalyticsTracker />
        <Suspense fallback={<LoadingScreen />}>
          {nativeMobile ? (
            <NativeAppRoutes />
          ) : (
            <Routes>
            {/* Public */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/u/:username" element={<PublicProfilePage />} />
            <Route path="/portfolio/:username" element={<PublicProfilePage />} />
            <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

            {/* Guest-only: open auth card smoothly right over the blurred ACE studio */}
            <Route element={<GuestRoute />}>
              <Route path="/login" element={<LandingWithAuthModal mode="login" />} />
              <Route path="/register" element={<LandingWithAuthModal mode="register" />} />
            </Route>

          {/* Protected: onboarding */}
          <Route element={<ProtectedRoute />}>
            <Route path="/onboarding" element={<OnboardingPage />} />
          </Route>

          {/* Protected: dashboard */}
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<DashboardLayout />}>
              <Route index element={<DashboardOverview />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="projects" element={<ProjectsPage />} />
              <Route path="certificates" element={<CertificatesPage />} />
              <Route path="achievements" element={<AchievementsPage />} />
              <Route path="coding" element={<CodingPage />} />
              <Route path="skills" element={<SkillsPage />} />
              <Route path="resume" element={<ResumePage />} />
              <Route path="portfolio" element={<PortfolioPage />} />
              <Route path="internships" element={<InternshipsPage />} />
              <Route path="placements" element={<PlacementsPage />} />
              <Route path="goals" element={<GoalsPage />} />
              <Route path="notes" element={<NotesPage />} />
              <Route path="streak" element={<StreakPage />} />
              <Route path="store" element={<StorePage />} />
              <Route path="leaderboard" element={<LeaderboardPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="school-practice" element={<SchoolPracticePage />} />
              <Route path="discuss" element={<SchoolDiscussPage />} />
              <Route path="study-plan" element={<SchoolStudyPlanPage />} />
              <Route path="assessment" element={<SchoolAssessmentPage />} />
              <Route path="lists" element={<SchoolListsPage />} />
              <Route path="lists/:listId" element={<SchoolListsPage />} />
              <Route path="premium" element={<SchoolPremiumPage />} />
              <Route path="cheatsheets" element={<SchoolCheatsheetsPage />} />
            </Route>

            {/* Direct convenience aliases redirecting to dashboard modules */}
            <Route path="/profile" element={<Navigate to="/dashboard/profile" replace />} />
            <Route path="/projects" element={<Navigate to="/dashboard/projects" replace />} />
            <Route path="/certificates" element={<Navigate to="/dashboard/certificates" replace />} />
            <Route path="/achievements" element={<Navigate to="/dashboard/achievements" replace />} />
            <Route path="/coding" element={<Navigate to="/dashboard/coding" replace />} />
            <Route path="/skills" element={<Navigate to="/dashboard/skills" replace />} />
            <Route path="/resume" element={<Navigate to="/dashboard/resume" replace />} />
            <Route path="/portfolio" element={<Navigate to="/dashboard/portfolio" replace />} />
            <Route path="/internships" element={<Navigate to="/dashboard/internships" replace />} />
            <Route path="/placements" element={<Navigate to="/dashboard/placements" replace />} />
            <Route path="/goals" element={<Navigate to="/dashboard/goals" replace />} />
            <Route path="/notes" element={<Navigate to="/dashboard/notes" replace />} />
            <Route path="/streak" element={<Navigate to="/dashboard/streak" replace />} />
            <Route path="/store" element={<Navigate to="/dashboard/store" replace />} />
            <Route path="/leaderboard" element={<Navigate to="/dashboard/leaderboard" replace />} />
            <Route path="/notifications" element={<Navigate to="/dashboard/notifications" replace />} />
            <Route path="/settings" element={<Navigate to="/dashboard/settings" replace />} />
            <Route path="/school-practice" element={<Navigate to="/dashboard/school-practice" replace />} />
            <Route path="/discuss" element={<Navigate to="/dashboard/discuss" replace />} />
            <Route path="/study-plan" element={<Navigate to="/dashboard/study-plan" replace />} />
            <Route path="/assessment" element={<Navigate to="/dashboard/assessment" replace />} />
            <Route path="/premium" element={<Navigate to="/dashboard/premium" replace />} />
            <Route path="/cheatsheets" element={<Navigate to="/dashboard/cheatsheets" replace />} />
          </Route>

          {/* Dedicated Admin Login */}
          <Route path="/admin/login" element={<AdminLoginPage />} />

          {/* Admin Control Centre */}
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminOverview />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="content" element={<AdminContent />} />
              <Route path="rewards" element={<AdminRewardRules />} />
              <Route path="store" element={<AdminStore />} />
              <Route path="orders" element={<AdminOrders />} />
              <Route path="settings" element={<AdminSettingsPage />} />
              <Route element={<AdminRoute requireSuperAdmin />}>
                <Route path="announcements" element={<AdminAnnouncements />} />
                <Route path="audit-logs" element={<AdminAuditLogs />} />
              </Route>
            </Route>
          </Route>

            {/* Catch-all */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
          )}
        </Suspense>
      </AuthModalProvider>
    </AuthProvider>
  );
}

