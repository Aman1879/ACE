import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { App as CapacitorApp } from '@capacitor/app';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import { useAuth } from '../context/AuthContext.jsx';
import LoadingScreen from '../components/common/LoadingScreen.jsx';
import AdminRoute from '../routes/AdminRoute.jsx';
import { isSuperAdmin } from '../utils/adminAuth.js';
import MobileDashboardLayout from './components/MobileDashboardLayout.jsx';
import MobileAdminLayout from './components/MobileAdminLayout.jsx';
import './mobile.css';
import MobileOnboardingPage from './pages/MobileOnboardingPage.jsx';
import MobileGetStartedPage from './pages/MobileGetStartedPage.jsx';
import MobileLoginPage from './pages/MobileLoginPage.jsx';
import MobileRegisterPage from './pages/MobileRegisterPage.jsx';
import MobileForgotPasswordPage from './pages/MobileForgotPasswordPage.jsx';
import {
  hasCompletedOnboarding,
  markOnboardingCompleted,
} from './utils/onboardingStorage.js';
import { isNativeMobile } from './utils/platform.js';
import { getUnreadCount } from '../services/notificationService';
import { setupNativePushNotifications } from './utils/pushNotifications.js';

// Existing shared pages loaded lazily
const PublicProfilePage = lazy(() => import('../pages/portfolio/PublicProfilePage.jsx'));
const ResetPasswordPage = lazy(() => import('../pages/auth/ResetPasswordPage.jsx'));
const OnboardingPage = lazy(() => import('../pages/auth/OnboardingPage.jsx'));

const MobileHomeDashboard = lazy(() => import('./pages/MobileHomeDashboard.jsx'));
const MobileExplorePage = lazy(() => import('./pages/MobileExplorePage.jsx'));
const MobileNotificationsPage = lazy(() => import('./pages/MobileNotificationsPage.jsx'));
const MobileProfileHubPage = lazy(() => import('./pages/MobileProfileHubPage.jsx'));
const ProfilePage = lazy(() => import('../pages/dashboard/ProfilePage.jsx'));
const ProjectsPage = lazy(() => import('../pages/dashboard/ProjectsPage.jsx'));
const CertificatesPage = lazy(() => import('../pages/dashboard/CertificatesPage.jsx'));
const AchievementsPage = lazy(() => import('../pages/dashboard/AchievementsPage.jsx'));
const CodingPage = lazy(() => import('../pages/dashboard/CodingPage.jsx'));
const SkillsPage = lazy(() => import('../pages/dashboard/SkillsPage.jsx'));
const MobileResumePage = lazy(() => import('./pages/MobileResumePage.jsx'));
const PortfolioPage = lazy(() => import('../pages/dashboard/PortfolioPage.jsx'));
const InternshipsPage = lazy(() => import('../pages/dashboard/InternshipsPage.jsx'));
const PlacementsPage = lazy(() => import('../pages/dashboard/PlacementsPage.jsx'));
const GoalsPage = lazy(() => import('../pages/dashboard/GoalsPage.jsx'));
const NotesPage = lazy(() => import('../pages/dashboard/NotesPage.jsx'));
const StreakPage = lazy(() => import('../pages/dashboard/StreakPage.jsx'));
const StorePage = lazy(() => import('../pages/dashboard/StorePage.jsx'));
const LeaderboardPage = lazy(() => import('../pages/dashboard/LeaderboardPage.jsx'));
const SettingsPage = lazy(() => import('../pages/dashboard/SettingsPage.jsx'));
const SchoolPracticePage = lazy(() => import('../pages/dashboard/SchoolPracticePage.jsx'));
const SchoolDiscussPage = lazy(() => import('../pages/dashboard/SchoolDiscussPage.jsx'));
const SchoolStudyPlanPage = lazy(() => import('../pages/dashboard/SchoolStudyPlanPage.jsx'));
const SchoolAssessmentPage = lazy(() => import('../pages/dashboard/SchoolAssessmentPage.jsx'));
const SchoolListsPage = lazy(() => import('../pages/dashboard/SchoolListsPage.jsx'));
const SchoolPremiumPage = lazy(() => import('../pages/dashboard/SchoolPremiumPage.jsx'));
const SchoolCheatsheetsPage = lazy(() => import('../pages/dashboard/SchoolCheatsheetsPage.jsx'));

const AdminLoginPage = lazy(() => import('../pages/admin/AdminLoginPage.jsx'));
const AdminOverview = lazy(() => import('../pages/admin/AdminOverview.jsx'));
const AdminUsers = lazy(() => import('../pages/admin/AdminUsers.jsx'));
const AdminContent = lazy(() => import('../pages/admin/AdminContent.jsx'));
const AdminStore = lazy(() => import('../pages/admin/AdminStore.jsx'));
const AdminOrders = lazy(() => import('../pages/admin/AdminOrders.jsx'));
const AdminRewardRules = lazy(() => import('../pages/admin/AdminRewardRules.jsx'));
const AdminAnnouncements = lazy(() => import('../pages/admin/AdminAnnouncements.jsx'));
const AdminAuditLogs = lazy(() => import('../pages/admin/AdminAuditLogs.jsx'));
const AdminSettingsPage = lazy(() => import('../pages/admin/AdminSettingsPage.jsx'));

function NativeGuestRoute({ isAuthenticated, user }) {
  if (isAuthenticated) {
    return <Navigate to={isSuperAdmin(user) ? '/admin' : '/dashboard'} replace />;
  }
  return <Outlet />;
}

function NativeProtectedRoute({ isAuthenticated, user, onboardingDone }) {
  if (!isAuthenticated) {
    return <Navigate to={onboardingDone ? '/mobile/welcome' : '/'} replace />;
  }
  if (isSuperAdmin(user)) {
    return <Navigate to="/admin" replace />;
  }
  return <Outlet />;
}

function NativeOnboardingRoute({ onboardingDone, slideIndex, onSlideChange, onComplete }) {
  if (onboardingDone) {
    return <Navigate to="/mobile/welcome" replace />;
  }
  return (
    <MobileOnboardingPage
      slideIndex={slideIndex}
      onSlideChange={onSlideChange}
      onComplete={onComplete}
    />
  );
}

export default function NativeAppRoutes() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [onboardingChecked, setOnboardingChecked] = useState(false);
  const [onboardingDone, setOnboardingDone] = useState(false);
  const [slideIndex, setSlideIndex] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const superAdminUser = isSuperAdmin(user);
  const authenticatedHome = superAdminUser ? '/admin' : '/dashboard';

  const hasOpenOverlayRef = useRef(false);
  const closeOverlaysRef = useRef(null);
  const splashHiddenRef = useRef(false);

  // Align Android / iOS status bar theme with ACE cream light background
  useEffect(() => {
    if (!isNativeMobile()) return;
    StatusBar.setStyle({ style: Style.Light }).catch(() => {});
    StatusBar.setBackgroundColor({ color: '#FFFDF8' }).catch(() => {});
  }, []);

  // Register Android FCM push notifications cleanly for authenticated users
  useEffect(() => {
    if (!isNativeMobile() || !isAuthenticated || !user?._id) return undefined;

    let cancelled = false;
    let cleanupFn = null;

    const refreshUnread = () => {
      getUnreadCount()
        .then((res) => {
          if (!cancelled) {
            setUnreadCount(res?.data?.count || 0);
          }
        })
        .catch(() => {});
    };

    setupNativePushNotifications({
      user,
      navigate,
      onNotificationArrived: refreshUnread,
    }).then((cleanup) => {
      if (cancelled) {
        cleanup?.();
      } else {
        cleanupFn = cleanup;
      }
    });

    return () => {
      cancelled = true;
      cleanupFn?.();
    };
  }, [isAuthenticated, user?._id, navigate]);

  // Check onboarding persistence on startup
  useEffect(() => {
    let active = true;
    hasCompletedOnboarding()
      .then((done) => {
        if (active) {
          setOnboardingDone(Boolean(done));
          setOnboardingChecked(true);
        }
      })
      .catch(() => {
        if (active) {
          setOnboardingDone(false);
          setOnboardingChecked(true);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  // Hide native splash screen once initial auth & onboarding checks settle
  useEffect(() => {
    if (!authLoading && onboardingChecked && !splashHiddenRef.current) {
      splashHiddenRef.current = true;
      SplashScreen.hide().catch(() => {});
    }
  }, [authLoading, onboardingChecked]);

  // Safety timeout in case a slow storage check delays hiding splash
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!splashHiddenRef.current) {
        splashHiddenRef.current = true;
        SplashScreen.hide().catch(() => {});
      }
    }, 3000);
    return () => clearTimeout(timer);
  }, []);

  const handleCompleteOnboarding = useCallback(async () => {
    await markOnboardingCompleted();
    setOnboardingDone(true);
    navigate('/mobile/welcome', { replace: true });
  }, [navigate]);

  const backStateRef = useRef({
    isAuthenticated,
    isSuperAdminUser: superAdminUser,
    onboardingDone,
    slideIndex,
    pathname: location.pathname,
  });
  backStateRef.current = {
    isAuthenticated,
    isSuperAdminUser: superAdminUser,
    onboardingDone,
    slideIndex,
    pathname: location.pathname,
  };

  // Handle Android system back button (registered once, reads latest state from ref)
  useEffect(() => {
    if (!isNativeMobile()) return undefined;

    let listenerHandle = null;
    let disposed = false;

    const safeExitApp = () => {
      try {
        Promise.resolve(CapacitorApp.exitApp()).catch(() => {});
      } catch {
        // Ignore when exitApp is unavailable
      }
    };

    const registerBack = async () => {
      try {
        listenerHandle = await CapacitorApp.addListener('backButton', ({ canGoBack }) => {
          // 1. Close open mobile drawers / sheets first
          if (hasOpenOverlayRef.current) {
            closeOverlaysRef.current?.();
            return;
          }

          const {
            isAuthenticated: authed,
            isSuperAdminUser: isSuperAdminBack,
            onboardingDone: done,
            slideIndex: currentSlide,
            pathname: path,
          } = backStateRef.current;

          // 2. Onboarding slide back navigation
          if (!authed && !done && (path === '/' || path === '/mobile/onboarding')) {
            if (currentSlide > 0) {
              setSlideIndex((prev) => Math.max(0, prev - 1));
              return;
            }
            safeExitApp();
            return;
          }

          // 3. Get Started welcome root exits cleanly (never jumps back into completed onboarding)
          if (!authed && path === '/mobile/welcome') {
            safeExitApp();
            return;
          }

          // 4. Guest auth sub-screens go back to previous screen or Get Started
          if (!authed) {
            const historyIdx = window.history.state?.idx ?? 0;
            if (canGoBack && historyIdx > 0) {
              navigate(-1);
            } else {
              navigate('/mobile/welcome', { replace: true });
            }
            return;
          }

          // 5. Super Admin remains locked inside the Admin Control Centre
          if (isSuperAdminBack) {
            if (path === '/admin' || path === '/') {
              safeExitApp();
              return;
            }
            const historyIdx = window.history.state?.idx ?? 0;
            if (canGoBack && historyIdx > 0) {
              navigate(-1);
            } else {
              navigate('/admin', { replace: true });
            }
            return;
          }

          // 6. Authenticated student dashboard root exits app cleanly
          if (path === '/dashboard' || path === '/') {
            safeExitApp();
            return;
          }

          // 7. Nested dashboard / admin views navigate back cleanly
          const historyIdx = window.history.state?.idx ?? 0;
          if (canGoBack && historyIdx > 0) {
            navigate(-1);
          } else {
            navigate('/dashboard', { replace: true });
          }
        });

        if (disposed && listenerHandle) {
          Promise.resolve(listenerHandle.remove()).catch(() => {});
        }
      } catch {
        // Ignore if running outside native Android back handler
      }
    };

    registerBack();

    return () => {
      disposed = true;
      Promise.resolve(listenerHandle?.remove?.()).catch(() => {});
    };
  }, [navigate]);

  if (authLoading || !onboardingChecked) {
    return <LoadingScreen />;
  }

  return (
    <div className="ace-mobile-app min-h-[100dvh]">
      <Suspense fallback={<LoadingScreen />}>
      <Routes>
        {/* Native root entry: dashboard -> welcome -> first-launch onboarding */}
        <Route
          path="/"
          element={
            isAuthenticated ? (
              <Navigate to={authenticatedHome} replace />
            ) : onboardingDone ? (
              <Navigate to="/mobile/welcome" replace />
            ) : (
              <MobileOnboardingPage
                slideIndex={slideIndex}
                onSlideChange={setSlideIndex}
                onComplete={handleCompleteOnboarding}
              />
            )
          }
        />

        {/* Shared deep-link / utility routes */}
        <Route path="/u/:username" element={<PublicProfilePage />} />
        <Route path="/portfolio/:username" element={<PublicProfilePage />} />
        <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

        {/* Guest-only native auth flow */}
        <Route element={<NativeGuestRoute isAuthenticated={isAuthenticated} user={user} />}>
          <Route
            path="/mobile/onboarding"
            element={
              <NativeOnboardingRoute
                onboardingDone={onboardingDone}
                slideIndex={slideIndex}
                onSlideChange={setSlideIndex}
                onComplete={handleCompleteOnboarding}
              />
            }
          />
          <Route path="/mobile/welcome" element={<MobileGetStartedPage />} />
          <Route path="/mobile/login" element={<MobileLoginPage />} />
          <Route path="/mobile/register" element={<MobileRegisterPage />} />
          <Route path="/mobile/forgot-password" element={<MobileForgotPasswordPage />} />
          <Route path="/login" element={<MobileLoginPage />} />
          <Route path="/register" element={<MobileRegisterPage />} />
        </Route>

        {/* Protected: profile setup onboarding if invoked */}
        <Route
          element={
            <NativeProtectedRoute
              isAuthenticated={isAuthenticated}
              user={user}
              onboardingDone={onboardingDone}
            />
          }
        >
          <Route path="/onboarding" element={<OnboardingPage />} />
        </Route>

        {/* Protected: Mobile Dashboard Shell wrapping existing dashboard views */}
        <Route
          element={
            <NativeProtectedRoute
              isAuthenticated={isAuthenticated}
              user={user}
              onboardingDone={onboardingDone}
            />
          }
        >
          <Route
            path="/dashboard"
            element={
              <MobileDashboardLayout
                hasOpenOverlayRef={hasOpenOverlayRef}
                closeOverlaysRef={closeOverlaysRef}
                unreadCount={unreadCount}
                onUnreadChange={setUnreadCount}
              />
            }
          >
            <Route index element={<MobileHomeDashboard />} />
            <Route path="explore" element={<MobileExplorePage />} />
            <Route
              path="notifications"
              element={<MobileNotificationsPage onUnreadSynced={setUnreadCount} />}
            />
            <Route path="profile" element={<MobileProfileHubPage />} />
            <Route path="profile/details" element={<ProfilePage />} />
            <Route path="projects" element={<ProjectsPage />} />
            <Route path="certificates" element={<CertificatesPage />} />
            <Route path="achievements" element={<AchievementsPage />} />
            <Route path="coding" element={<CodingPage />} />
            <Route path="skills" element={<SkillsPage />} />
            <Route path="resume" element={<MobileResumePage />} />
            <Route path="portfolio" element={<PortfolioPage />} />
            <Route path="internships" element={<InternshipsPage />} />
            <Route path="placements" element={<PlacementsPage />} />
            <Route path="goals" element={<GoalsPage />} />
            <Route path="notes" element={<NotesPage />} />
            <Route path="streak" element={<StreakPage />} />
            <Route path="store" element={<StorePage />} />
            <Route path="leaderboard" element={<LeaderboardPage />} />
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

          {/* Convenience aliases matching web */}
          <Route path="/explore" element={<Navigate to="/dashboard/explore" replace />} />
          <Route path="/notifications" element={<Navigate to="/dashboard/notifications" replace />} />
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

        {/* Admin routes */}
        <Route element={<AdminRoute />}>
          <Route path="/admin" element={<MobileAdminLayout />}>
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

        {/* Catch-all: stay inside appropriate native entry */}
        <Route
          path="*"
          element={
            isAuthenticated ? (
              <Navigate to={authenticatedHome} replace />
            ) : (
              <Navigate to={onboardingDone ? '/mobile/welcome' : '/'} replace />
            )
          }
        />
      </Routes>
    </Suspense>
    </div>
  );
}
