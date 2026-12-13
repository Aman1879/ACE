import { isNativeMobile } from '../mobile/utils/platform';

const GTM_ID_REGEX = /^GTM-[A-Z0-9]+$/i;
const GA_ID_REGEX = /^G-[A-Z0-9]+$/i;
const SENSITIVE_PARAM_KEYS = /name|email|phone|mobile|password|pass|otp|code|token|secret|address|ace_?id|user_?id|full_?name|guardian|parent/i;
const SENSITIVE_QUERY_KEYS = new Set(['email', 'token', 'otp', 'code', 'password', 'name', 'phone', 'mobile']);

let gtmInitialized = false;
let lastTrackedPath = null;

/**
 * Returns the configured Google Tag Manager Container ID from VITE_GTM_CONTAINER_ID if valid.
 */
export function getGtmContainerId() {
  try {
    const raw = String(import.meta.env?.VITE_GTM_CONTAINER_ID || '').trim();
    return GTM_ID_REGEX.test(raw) ? raw : '';
  } catch {
    return '';
  }
}

/**
 * Returns the configured GA4 Measurement ID from VITE_GA_MEASUREMENT_ID if valid.
 * Note: GA4 itself is loaded through GTM (never via an independent duplicate gtag.js script).
 */
export function getGaMeasurementId() {
  try {
    const raw = String(import.meta.env?.VITE_GA_MEASUREMENT_ID || '').trim();
    return GA_ID_REGEX.test(raw) ? raw : '';
  } catch {
    return '';
  }
}

/**
 * Enables web analytics strictly when GTM is configured and not running inside Capacitor native apps.
 */
export function isAnalyticsEnabled() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (!getGtmContainerId()) return false;
  if (isNativeMobile()) return false;
  return true;
}

/**
 * Strip potentially sensitive query parameters and password reset tokens from tracked URLs/paths.
 */
export function sanitizePagePath(pathname = '/', search = '') {
  let cleanPath = String(pathname || '/').trim() || '/';
  if (cleanPath.startsWith('/reset-password/')) {
    cleanPath = '/reset-password/[redacted]';
  }

  if (!search) return cleanPath;

  try {
    const params = new URLSearchParams(search);
    const kept = new URLSearchParams();
    for (const [k, v] of params.entries()) {
      const lowerKey = k.toLowerCase();
      if (SENSITIVE_QUERY_KEYS.has(lowerKey) || /@/.test(v)) continue;
      kept.append(k, v);
    }
    const qs = kept.toString();
    return qs ? `${cleanPath}?${qs}` : cleanPath;
  } catch {
    return cleanPath;
  }
}

/**
 * Defensive PII scrubber ensuring student names, emails, phones, tokens, or passwords are never pushed to dataLayer.
 */
export function sanitizeAnalyticsParams(params = {}) {
  if (!params || typeof params !== 'object') return {};
  const cleaned = {};

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    if (SENSITIVE_PARAM_KEYS.test(key)) continue;

    if (typeof value === 'string') {
      const trimmed = value.trim();
      // Drop string values containing emails or 10+ digit phone-like sequences
      if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(trimmed)) continue;
      if (/(?:\+?\d[\d\s\-()]{8,}\d)/.test(trimmed) && !/^Class\s+\d+$/i.test(trimmed)) continue;
      cleaned[key] = trimmed.slice(0, 100);
    } else if (typeof value === 'number') {
      if (Number.isFinite(value)) cleaned[key] = value;
    } else if (typeof value === 'boolean') {
      cleaned[key] = value;
    }
  }

  return cleaned;
}

/**
 * Ensure the single shared GTM dataLayer exists and avoid inserting duplicate GTM or gtag.js scripts.
 */
export function initAnalytics() {
  if (!isAnalyticsEnabled()) return false;

  const containerId = getGtmContainerId();
  if (!containerId) return false;

  if (!Array.isArray(window.dataLayer)) {
    window.dataLayer = [];
  }

  if (gtmInitialized || window.__aceGtmLoaded === containerId) {
    gtmInitialized = true;
    return true;
  }

  const existingGtm = document.querySelector('script[src*="googletagmanager.com/gtm.js"]');
  if (!existingGtm) {
    window.__aceGtmLoaded = containerId;
    window.dataLayer.push({
      'gtm.start': new Date().getTime(),
      event: 'gtm.js',
    });
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(containerId)}`;
    document.head.appendChild(script);
  } else {
    window.__aceGtmLoaded = containerId;
  }

  gtmInitialized = true;
  return true;
}

/**
 * Push a deduplicated SPA page_view event to GTM dataLayer on React Router transitions.
 */
export function trackPageView({ pathname = '/', search = '', title } = {}) {
  if (!initAnalytics()) return false;

  const pagePath = sanitizePagePath(pathname, search);
  if (pagePath === lastTrackedPath) {
    return false;
  }
  lastTrackedPath = pagePath;

  const origin = window.location?.origin || '';
  window.dataLayer.push({
    event: 'page_view',
    page_title: String(title || document.title || 'ACE').slice(0, 120),
    page_path: pagePath,
    ...(origin && origin !== 'null' ? { page_location: `${origin}${pagePath}` } : {}),
  });
  return true;
}

/**
 * Reset tracked path helper (used internally/tests).
 */
export function resetTrackedPageState() {
  lastTrackedPath = null;
}

/**
 * Push a scrubbed custom/recommended event into the GTM dataLayer.
 */
export function trackEvent(eventName, params = {}) {
  const cleanName = String(eventName || '').trim();
  if (!cleanName || !initAnalytics()) return false;

  window.dataLayer.push({
    event: cleanName,
    ...sanitizeAnalyticsParams(params),
  });
  return true;
}

export function trackSignUp({ studentType = 'college', grade } = {}) {
  return trackEvent('sign_up', {
    method: 'email_otp',
    student_type: String(studentType || 'college').toLowerCase(),
    ...(grade ? { school_class: String(grade) } : {}),
  });
}

export function trackLogin({ studentType = 'college', grade } = {}) {
  return trackEvent('login', {
    method: 'email',
    student_type: String(studentType || 'college').toLowerCase(),
    ...(grade ? { school_class: String(grade) } : {}),
  });
}

export function trackLogout({ roleType = 'student' } = {}) {
  return trackEvent('logout', {
    role_type: String(roleType || 'student').toLowerCase(),
  });
}

export function trackQuizStarted({
  quizId,
  quizName,
  subject = 'all',
  questionCount,
  classNumber,
  mode = 'assessment',
} = {}) {
  return trackEvent('quiz_started', {
    quiz_id: quizId || 'quiz',
    quiz_name: quizName || 'ACE Quiz',
    subject: subject || 'all',
    mode,
    ...(questionCount !== undefined ? { question_count: Number(questionCount) } : {}),
    ...(classNumber ? { school_class: String(classNumber) } : {}),
  });
}

export function trackQuizCompleted({
  quizId,
  quizName,
  subject = 'all',
  score,
  maxScore,
  accuracyPercent,
  durationSec,
  exitReason = 'submitted',
  classNumber,
  mode = 'assessment',
} = {}) {
  return trackEvent('quiz_completed', {
    quiz_id: quizId || 'quiz',
    quiz_name: quizName || 'ACE Quiz',
    subject: subject || 'all',
    mode,
    exit_reason: exitReason,
    ...(score !== undefined ? { score: Number(score) } : {}),
    ...(maxScore !== undefined ? { max_score: Number(maxScore) } : {}),
    ...(accuracyPercent !== undefined ? { accuracy_percent: Number(accuracyPercent) } : {}),
    ...(durationSec !== undefined ? { duration_sec: Number(durationSec) } : {}),
    ...(classNumber ? { school_class: String(classNumber) } : {}),
  });
}

export function trackGameStarted({ gameId, gameName, subject = 'maths', classNumber } = {}) {
  return trackEvent('game_started', {
    game_id: gameId || 'game',
    game_name: gameName || 'ACE Learning Game',
    subject: subject || 'maths',
    ...(classNumber ? { school_class: String(classNumber) } : {}),
  });
}

export function trackGameCompleted({
  gameId,
  gameName,
  subject = 'maths',
  score,
  totalQuestions,
  classNumber,
  outcome = 'won',
} = {}) {
  return trackEvent('game_completed', {
    game_id: gameId || 'game',
    game_name: gameName || 'ACE Learning Game',
    subject: subject || 'maths',
    outcome,
    ...(score !== undefined ? { score: Number(score) } : {}),
    ...(totalQuestions !== undefined ? { total_questions: Number(totalQuestions) } : {}),
    ...(classNumber ? { school_class: String(classNumber) } : {}),
  });
}
