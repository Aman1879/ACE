const AuditLog = require('../models/AuditLog');
const User = require('../models/User');

const SENSITIVE_KEY_PATTERN = /password|token|secret|private_?key|otp|authorization|cookie/i;

function sanitizeValue(val, depth = 0) {
  if (val === null || val === undefined) return val;
  if (depth > 4) return '[truncated]';
  if (Array.isArray(val)) {
    return val.slice(0, 50).map((item) => sanitizeValue(item, depth + 1));
  }
  if (val instanceof Date) return val.toISOString();
  if (typeof val === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      if (SENSITIVE_KEY_PATTERN.test(k)) {
        out[k] = '[redacted]';
      } else {
        out[k] = sanitizeValue(v, depth + 1);
      }
    }
    return out;
  }
  if (typeof val === 'string' && val.length > 800) {
    return `${val.slice(0, 800)}...`;
  }
  return val;
}

/**
 * Persist an immutable administrative audit trail record.
 * Fails non-fatally if DB write rejects so user operations never crash unexpectedly,
 * while logging warnings on failure.
 */
exports.recordAuditLog = async ({
  req = null,
  adminUser = null,
  action,
  targetType,
  targetId = '',
  summary,
  changes = null,
}) => {
  try {
    let resolvedId = adminUser?._id || adminUser?.id || req?.user?.id || null;
    if (!resolvedId) return null;

    let email = adminUser?.email || '';
    let role = adminUser?.role || req?.user?.role || 'super_admin';

    if (!email && resolvedId) {
      const found = await User.findById(resolvedId).select('email role').lean();
      if (found) {
        email = found.email || '';
        role = found.role || role;
      }
    }

    const safeRole = ['admin', 'super_admin'].includes(role) ? role : 'admin';

    const log = await AuditLog.create({
      adminId: resolvedId,
      adminEmail: email,
      adminRole: safeRole,
      action: String(action || 'unknown_action'),
      targetType: targetType || 'system',
      targetId: targetId ? String(targetId) : '',
      summary: String(summary || action || 'Admin action').slice(0, 500),
      changes: changes ? sanitizeValue(changes) : null,
      ip: req ? String(req.ip || req.headers?.['x-forwarded-for'] || '').slice(0, 120) : '',
      userAgent: req ? String(req.headers?.['user-agent'] || '').slice(0, 260) : '',
    });

    return log;
  } catch (err) {
    console.error('AuditLog write notice:', err.message);
    return null;
  }
};
