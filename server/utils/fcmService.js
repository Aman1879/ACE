const fs = require('fs');
const path = require('path');
const DeviceToken = require('../models/DeviceToken');

const ALLOWED_DEEP_LINK_PREFIXES = ['/dashboard', '/admin', '/onboarding'];
const INVALID_TOKEN_ERROR_CODES = new Set([
  'messaging/registration-token-not-registered',
  'messaging/invalid-registration-token',
]);

let firebaseAppInstance = null;
let firebaseInitAttempted = false;
let firebaseConfigError = null;

function validateParsedServiceAccount(parsed) {
  if (parsed?.project_id && parsed?.client_email && parsed?.private_key) {
    return {
      ...parsed,
      private_key: String(parsed.private_key).replace(/\\n/g, '\n'),
    };
  }
  return null;
}

function tryReadServiceAccountFile(filePath) {
  try {
    if (!filePath || !fs.existsSync(filePath)) return null;
    const stat = fs.statSync(filePath);
    if (!stat.isFile() || stat.size > 65536) return null;
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    if (parsed?.type && parsed.type !== 'service_account') return null;
    return validateParsedServiceAccount(parsed);
  } catch {
    return null;
  }
}

function findRenderSecretServiceAccount() {
  // Check Render's /etc/secrets directory (any file name) + server root/secrets JSON files
  const secretDirs = ['/etc/secrets', path.join(__dirname, '..', 'secrets')];
  for (const dir of secretDirs) {
    try {
      if (!fs.existsSync(dir)) continue;
      for (const name of fs.readdirSync(dir)) {
        const candidate = tryReadServiceAccountFile(path.join(dir, name));
        if (candidate) return candidate;
      }
    } catch {
      // Ignore inaccessible directories
    }
  }

  // Also check server root directory (Render copies Secret Files into app working directory)
  const appRoot = path.join(__dirname, '..');
  try {
    for (const name of fs.readdirSync(appRoot)) {
      if (
        !name.toLowerCase().endsWith('.json') ||
        name === 'package.json' ||
        name === 'package-lock.json'
      ) {
        continue;
      }
      const candidate = tryReadServiceAccountFile(path.join(appRoot, name));
      if (candidate) return candidate;
    }
  } catch {
    // ignore
  }
  return null;
}

function parseServiceAccountFromEnv() {
  const rawJson = String(process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '').trim();
  if (rawJson) {
    try {
      const jsonStr = rawJson.startsWith('{')
        ? rawJson
        : Buffer.from(rawJson, 'base64').toString('utf-8');
      const valid = validateParsedServiceAccount(JSON.parse(jsonStr));
      if (valid) return valid;
    } catch (err) {
      firebaseConfigError = `Invalid FIREBASE_SERVICE_ACCOUNT_JSON: ${err.message}`;
      return null;
    }
  }

  // Support Render Secret Files or custom file paths (without committing secrets)
  const explicitPaths = [
    process.env.FIREBASE_SERVICE_ACCOUNT_PATH,
    process.env.GOOGLE_APPLICATION_CREDENTIALS,
  ].filter(Boolean);
  for (const candidatePath of explicitPaths) {
    const resolved = path.isAbsolute(candidatePath)
      ? candidatePath
      : path.resolve(path.join(__dirname, '..'), candidatePath);
    const loaded = tryReadServiceAccountFile(resolved);
    if (loaded) return loaded;
  }

  const secretFileLoaded = findRenderSecretServiceAccount();
  if (secretFileLoaded) return secretFileLoaded;

  const projectId = String(process.env.FIREBASE_PROJECT_ID || '').trim();
  const clientEmail = String(process.env.FIREBASE_CLIENT_EMAIL || '').trim();
  const privateKey = String(process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n').trim();

  if (projectId && clientEmail && privateKey) {
    return {
      project_id: projectId,
      client_email: clientEmail,
      private_key: privateKey,
    };
  }

  return null;
}

function getFirebaseMessaging() {
  if (firebaseAppInstance) {
    return { messaging: firebaseAppInstance.messaging(), configured: true, reason: null };
  }

  if (firebaseInitAttempted) {
    return {
      messaging: null,
      configured: false,
      reason: firebaseConfigError || 'Firebase Admin SDK credentials not configured',
    };
  }

  firebaseInitAttempted = true;
  const serviceAccount = parseServiceAccountFromEnv();
  if (!serviceAccount) {
    firebaseConfigError =
      firebaseConfigError ||
      'Configure Firebase Admin credentials via Render Secret File (/etc/secrets/*.json), FIREBASE_SERVICE_ACCOUNT_PATH, FIREBASE_SERVICE_ACCOUNT_JSON, or FIREBASE_PROJECT_ID / FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY.';
    return { messaging: null, configured: false, reason: firebaseConfigError };
  }

  try {
    const admin = require('firebase-admin');
    if (admin.apps && admin.apps.length > 0) {
      firebaseAppInstance = admin.apps[0];
    } else {
      firebaseAppInstance = admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
      });
    }
    return { messaging: firebaseAppInstance.messaging(), configured: true, reason: null };
  } catch (err) {
    firebaseConfigError = err.message;
    return { messaging: null, configured: false, reason: firebaseConfigError };
  }
}

exports.isValidDeepLink = (url) => {
  const clean = String(url || '').trim();
  if (!clean) return false;
  return ALLOWED_DEEP_LINK_PREFIXES.some((prefix) => clean.startsWith(prefix));
};

exports.sanitizeDeepLink = (url, fallback = '/dashboard/notifications') => {
  const clean = String(url || '').trim();
  if (exports.isValidDeepLink(clean)) return clean;
  return fallback;
};

exports.sanitizeOptionalImageUrl = (url) => {
  const clean = String(url || '').trim();
  if (!clean) return '';
  if (clean.startsWith('/') && !clean.startsWith('//')) return clean;
  try {
    const parsed = new URL(clean);
    if (['https:', 'http:'].includes(parsed.protocol)) return parsed.toString();
  } catch {
    return '';
  }
  return '';
};

exports.getFcmStatus = () => {
  const res = getFirebaseMessaging();
  return { configured: res.configured, reason: res.reason };
};

/**
 * Dispatch an Android/mobile push campaign through Firebase Admin SDK in 500-token multicast batches.
 * Accurately distinguishes Firebase-accepted vs failed deliveries and prunes invalid tokens from MongoDB.
 */
exports.sendPushToTokens = async ({
  tokens = [],
  title,
  message,
  imageUrl = '',
  deepLink = '/dashboard/notifications',
  category = 'general',
  announcementId = '',
  isImportant = false,
}) => {
  const uniqueTokens = Array.from(new Set(tokens.map((t) => String(t || '').trim()).filter(Boolean)));
  if (uniqueTokens.length === 0) {
    const { configured } = getFirebaseMessaging();
    return {
      fcmConfigured: configured,
      totalDeviceTokens: 0,
      pushAcceptedCount: 0,
      pushFailedCount: 0,
      invalidTokensRemoved: 0,
      errors: [],
    };
  }

  const { messaging, configured, reason } = getFirebaseMessaging();
  if (!messaging || !configured) {
    return {
      fcmConfigured: false,
      totalDeviceTokens: uniqueTokens.length,
      pushAcceptedCount: 0,
      pushFailedCount: uniqueTokens.length,
      invalidTokensRemoved: 0,
      errors: [
        {
          tokenSuffix: 'all',
          code: 'fcm/not-configured',
          message: reason || 'Firebase Admin SDK credentials not configured on backend',
          at: new Date(),
        },
      ],
    };
  }

  const safeImageUrl = exports.sanitizeOptionalImageUrl(imageUrl);
  const safeDeepLink = exports.sanitizeDeepLink(deepLink);
  const channelId = isImportant ? 'ace_important' : 'ace_general';

  let pushAcceptedCount = 0;
  let pushFailedCount = 0;
  const invalidTokens = [];
  const errors = [];

  for (let i = 0; i < uniqueTokens.length; i += 500) {
    const chunk = uniqueTokens.slice(i, i + 500);
    const payload = {
      tokens: chunk,
      notification: {
        title: String(title).slice(0, 140),
        body: String(message).slice(0, 400),
        ...(safeImageUrl && /^https?:\/\//i.test(safeImageUrl) ? { imageUrl: safeImageUrl } : {}),
      },
      data: {
        title: String(title).slice(0, 140),
        message: String(message).slice(0, 500),
        deepLink: safeDeepLink,
        category: String(category || 'general'),
        announcementId: announcementId ? String(announcementId) : '',
        isImportant: isImportant ? 'true' : 'false',
        clickAction: 'OPEN_ACE_NOTIFICATION',
      },
      android: {
        priority: isImportant ? 'high' : 'normal',
        notification: {
          channelId,
          sound: 'default',
          ...(safeImageUrl && /^https?:\/\//i.test(safeImageUrl) ? { imageUrl: safeImageUrl } : {}),
        },
      },
    };

    try {
      const response = await messaging.sendEachForMulticast(payload);
      pushAcceptedCount += response.successCount || 0;
      pushFailedCount += response.failureCount || 0;

      if (Array.isArray(response.responses)) {
        response.responses.forEach((resp, idx) => {
          if (!resp.success && resp.error) {
            const tok = chunk[idx];
            const code = String(resp.error.code || 'fcm/send-error');
            const msg = String(resp.error.message || 'Delivery failure');

            if (INVALID_TOKEN_ERROR_CODES.has(code)) {
              invalidTokens.push(tok);
            }
            if (errors.length < 25) {
              errors.push({
                tokenSuffix: tok ? `...${tok.slice(-8)}` : '',
                code,
                message: msg.slice(0, 200),
                at: new Date(),
              });
            }
          }
        });
      }
    } catch (batchErr) {
      pushFailedCount += chunk.length;
      if (errors.length < 25) {
        errors.push({
          tokenSuffix: 'batch',
          code: String(batchErr.code || 'fcm/batch-error'),
          message: String(batchErr.message || 'Batch send failed').slice(0, 200),
          at: new Date(),
        });
      }
    }
  }

  let invalidTokensRemoved = 0;
  if (invalidTokens.length > 0) {
    const delRes = await DeviceToken.deleteMany({ token: { $in: invalidTokens } });
    invalidTokensRemoved = delRes.deletedCount || 0;
  }

  return {
    fcmConfigured: true,
    totalDeviceTokens: uniqueTokens.length,
    pushAcceptedCount,
    pushFailedCount,
    invalidTokensRemoved,
    errors,
  };
};
