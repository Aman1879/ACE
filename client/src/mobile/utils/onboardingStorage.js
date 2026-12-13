import { Preferences } from '@capacitor/preferences';
import { isNativeMobile } from './platform';

const ONBOARDING_COMPLETED_KEY = 'ace_onboarding_completed';

export async function hasCompletedOnboarding() {
  if (isNativeMobile()) {
    try {
      const { value } = await Preferences.get({ key: ONBOARDING_COMPLETED_KEY });
      if (value === 'true') return true;
    } catch {
      // Fallback to localStorage below if Preferences bridge fails
    }
  }

  try {
    return localStorage.getItem(ONBOARDING_COMPLETED_KEY) === 'true';
  } catch {
    return false;
  }
}

export async function markOnboardingCompleted() {
  if (isNativeMobile()) {
    try {
      await Preferences.set({ key: ONBOARDING_COMPLETED_KEY, value: 'true' });
    } catch {
      // Fall through to localStorage
    }
  }

  try {
    localStorage.setItem(ONBOARDING_COMPLETED_KEY, 'true');
  } catch {
    // Ignore storage quota errors
  }
}
