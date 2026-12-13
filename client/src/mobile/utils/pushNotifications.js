import React from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { PushNotifications } from '@capacitor/push-notifications';
import toast from 'react-hot-toast';
import {
  markAnnouncementRead,
  markRead,
  registerDeviceToken,
} from '../../services/notificationService';
import { isNativeMobile } from './platform';

const FCM_TOKEN_KEY = 'ace_fcm_token';
const DEVICE_ID_KEY = 'ace_device_install_id';
const PUSH_PROMPT_ASKED_KEY = 'ace_push_permission_asked_v1';

let activeCleanup = null;

function sanitizeMobileDeepLink(rawPath, fallback = '/dashboard/notifications') {
  const path = String(rawPath || '').trim();
  if (!path || !path.startsWith('/') || path.startsWith('//')) return fallback;
  if (/^\/(dashboard|admin|onboarding)(\/|$|\?)/.test(path)) return path;
  return fallback;
}

async function getOrCreateInstallId() {
  try {
    const existing = localStorage.getItem(DEVICE_ID_KEY);
    if (existing) return existing;
  } catch {
    // Ignore localStorage access error
  }

  if (isNativeMobile()) {
    try {
      const { value } = await Preferences.get({ key: DEVICE_ID_KEY });
      if (value) {
        try {
          localStorage.setItem(DEVICE_ID_KEY, value);
        } catch {
          // ignore
        }
        return value;
      }
    } catch {
      // Ignore Preferences read error
    }
  }

  const generated =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `ace-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

  try {
    localStorage.setItem(DEVICE_ID_KEY, generated);
  } catch {
    // ignore
  }
  if (isNativeMobile()) {
    try {
      await Preferences.set({ key: DEVICE_ID_KEY, value: generated });
    } catch {
      // ignore
    }
  }
  return generated;
}

async function persistFcmToken(token) {
  try {
    localStorage.setItem(FCM_TOKEN_KEY, token);
  } catch {
    // ignore
  }
  if (isNativeMobile()) {
    try {
      await Preferences.set({ key: FCM_TOKEN_KEY, value: token });
    } catch {
      // ignore
    }
  }
}

async function readStoredFcmToken() {
  try {
    const local = localStorage.getItem(FCM_TOKEN_KEY);
    if (local) return local;
  } catch {
    // ignore
  }
  if (isNativeMobile()) {
    try {
      const { value } = await Preferences.get({ key: FCM_TOKEN_KEY });
      if (value) return value;
    } catch {
      // ignore
    }
  }
  return '';
}

async function ensureNotificationChannels() {
  if (Capacitor.getPlatform() !== 'android') return;

  const channels = [
    {
      id: 'ace_general',
      name: 'ACE Updates & Learning',
      description: 'Learning reminders, quizzes, new features, and announcements',
      importance: 4,
      visibility: 1,
      sound: 'default',
      vibration: true,
      lights: true,
      lightColor: '#FF6B00',
    },
    {
      id: 'ace_important',
      name: 'ACE Important Notices',
      description: 'Urgent academic alerts, maintenance updates, and Super Admin notices',
      importance: 5,
      visibility: 1,
      sound: 'default',
      vibration: true,
      lights: true,
      lightColor: '#FF6B00',
    },
  ];

  for (const channel of channels) {
    try {
      await PushNotifications.createChannel(channel);
    } catch {
      // Ignore on unsupported OS levels (< Android 8.0)
    }
  }
}

async function resolvePermissionState() {
  try {
    const status = await PushNotifications.checkPermissions();
    if (status?.receive === 'granted') {
      return 'granted';
    }
    if (status?.receive === 'denied') {
      return 'denied';
    }

    // Never repeatedly nag users if permission prompt was already requested once
    let alreadyAsked = false;
    try {
      const { value } = await Preferences.get({ key: PUSH_PROMPT_ASKED_KEY });
      alreadyAsked = value === 'true';
    } catch {
      alreadyAsked = false;
    }

    if (alreadyAsked) {
      return status?.receive || 'denied';
    }

    const requested = await PushNotifications.requestPermissions();
    try {
      await Preferences.set({ key: PUSH_PROMPT_ASKED_KEY, value: 'true' });
    } catch {
      // ignore
    }
    return requested?.receive || 'denied';
  } catch {
    return 'denied';
  }
}

async function getAppMeta() {
  const platform = Capacitor.getPlatform() === 'ios' ? 'ios' : 'android';
  let appVersion = '1.0.0';
  let deviceName = platform === 'ios' ? 'iOS Device' : 'Android Device';

  try {
    const info = await CapacitorApp.getInfo();
    if (info?.version) {
      appVersion = info.build ? `${info.version} (${info.build})` : info.version;
    }
  } catch {
    // Fallback to default version string
  }

  try {
    if (typeof navigator !== 'undefined' && navigator.userAgent) {
      const match = navigator.userAgent.match(/\(([^)]+)\)/);
      if (match?.[1]) {
        deviceName = match[1].slice(0, 100);
      }
    }
  } catch {
    // ignore
  }

  const deviceId = await getOrCreateInstallId();
  return { platform, deviceId, deviceName, appVersion };
}

function showForegroundBanner(notification, onOpen) {
  const title = notification?.title || notification?.data?.title || 'ACE Notification';
  const body = notification?.body || notification?.data?.message || '';
  const isImportant = notification?.data?.isImportant === 'true';

  toast.custom(
    (t) =>
      React.createElement(
        'button',
        {
          type: 'button',
          onClick: () => {
            toast.dismiss(t.id);
            onOpen?.();
          },
          style: {
            maxWidth: '380px',
            width: 'calc(100vw - 32px)',
            background: '#1B1B1B',
            color: '#FFFDF8',
            borderRadius: '16px',
            padding: '12px 14px',
            border: isImportant ? '1.5px solid #FF6B00' : '1px solid rgba(255,255,255,0.14)',
            boxShadow: '0 14px 32px rgba(27,27,27,0.28)',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '10px',
            textAlign: 'left',
          },
        },
        React.createElement(
          'span',
          {
            style: {
              width: '8px',
              height: '8px',
              borderRadius: '9999px',
              background: isImportant ? '#FF6B00' : '#57C76F',
              marginTop: '6px',
              flexShrink: 0,
            },
          },
          null
        ),
        React.createElement(
          'div',
          { style: { flex: 1, minWidth: 0 } },
          React.createElement(
            'div',
            {
              style: {
                fontSize: '13px',
                fontWeight: 700,
                color: '#FFFFFF',
                lineHeight: 1.3,
              },
            },
            title
          ),
          body
            ? React.createElement(
                'div',
                {
                  style: {
                    fontSize: '12px',
                    color: '#E5E7EB',
                    marginTop: '3px',
                    lineHeight: 1.35,
                  },
                },
                body
              )
            : null,
          React.createElement(
            'div',
            {
              style: {
                fontSize: '11px',
                color: '#FF9A4D',
                fontWeight: 600,
                marginTop: '5px',
              },
            },
            'Tap to open'
          )
        )
      ),
    {
      duration: 5000,
      position: 'top-center',
    }
  );
}

/**
 * Initialize Android/iOS Push Notifications ONLY for authenticated native mobile users.
 * Returns a cleanup function that removes registered listeners.
 */
export async function setupNativePushNotifications({ user, navigate, onNotificationArrived }) {
  if (!isNativeMobile() || !user?._id) {
    return () => {};
  }

  if (typeof activeCleanup === 'function') {
    await activeCleanup();
    activeCleanup = null;
  }

  let disposed = false;
  const listenerHandles = [];

  const cleanup = async () => {
    disposed = true;
    for (const handle of listenerHandles) {
      try {
        await handle?.remove?.();
      } catch {
        // ignore
      }
    }
    listenerHandles.length = 0;
  };
  activeCleanup = cleanup;

  const syncTokenWithBackend = async (tokenValue) => {
    const cleanToken = String(tokenValue || '').trim();
    if (!cleanToken || cleanToken.length < 20 || disposed) return;

    await persistFcmToken(cleanToken);
    const meta = await getAppMeta();
    try {
      await registerDeviceToken({
        token: cleanToken,
        ...meta,
      });
    } catch {
      // Non-blocking: will retry automatically on next app launch or session refresh
    }
  };

  const openNotificationTarget = async (notification) => {
    const data = notification?.data || {};
    const target = sanitizeMobileDeepLink(data.deepLink, '/dashboard/notifications');

    if (data.notificationId) {
      await markRead(data.notificationId).catch(() => {});
    } else if (data.announcementId) {
      await markAnnouncementRead(data.announcementId).catch(() => {});
    }

    window.dispatchEvent(new Event('ace-notifications-updated'));
    onNotificationArrived?.();

    if (typeof navigate === 'function') {
      navigate(target);
    }
  };

  try {
    await ensureNotificationChannels();

    const regHandle = await PushNotifications.addListener('registration', (token) => {
      if (!disposed && token?.value) {
        syncTokenWithBackend(token.value);
      }
    });
    if (disposed) {
      await regHandle?.remove?.();
      return cleanup;
    }
    listenerHandles.push(regHandle);

    const errHandle = await PushNotifications.addListener('registrationError', () => {
      // Silently tolerate devices without Google Play Services or disabled push
    });
    if (disposed) {
      await cleanup();
      return cleanup;
    }
    listenerHandles.push(errHandle);

    const receivedHandle = await PushNotifications.addListener(
      'pushNotificationReceived',
      (notification) => {
        if (disposed) return;
        window.dispatchEvent(
          new CustomEvent('ace-notifications-updated', { detail: notification })
        );
        onNotificationArrived?.();
        showForegroundBanner(notification, () => openNotificationTarget(notification));
      }
    );
    if (disposed) {
      await cleanup();
      return cleanup;
    }
    listenerHandles.push(receivedHandle);

    const actionHandle = await PushNotifications.addListener(
      'pushNotificationActionPerformed',
      (action) => {
        if (disposed) return;
        openNotificationTarget(action?.notification);
      }
    );
    if (disposed) {
      await cleanup();
      return cleanup;
    }
    listenerHandles.push(actionHandle);

    const permission = await resolvePermissionState();
    if (permission === 'granted' && !disposed) {
      // Immediately associate any cached token with the current user before FCM refresh returns
      const cached = await readStoredFcmToken();
      if (cached) {
        syncTokenWithBackend(cached);
      }
      await PushNotifications.register();
    }
  } catch {
    // Never break mobile dashboard UI if PushNotifications bridge is unavailable
  }

  return cleanup;
}
