/**
 * Shared input sanitization & pagination helpers.
 */

const REGEX_META_RE = /[.*+?^${}()|[\]\\]/g;

/**
 * Escapes regex metacharacters and truncates untrusted search strings to prevent ReDoS.
 */
exports.escapeRegex = (input, maxLen = 80) => {
  if (input === undefined || input === null) return '';
  return String(input).trim().slice(0, maxLen).replace(REGEX_META_RE, '\\$&');
};

/**
 * Picks only allowed keys from an untrusted request body object.
 */
exports.pickAllowedFields = (source, allowedKeys = []) => {
  const out = {};
  if (!source || typeof source !== 'object') return out;
  for (const key of allowedKeys) {
    if (Object.prototype.hasOwnProperty.call(source, key) && source[key] !== undefined) {
      out[key] = source[key];
    }
  }
  return out;
};

/**
 * Safely parses bounded page & limit query params.
 */
exports.parsePagination = (query = {}, { defaultLimit = 12, maxLimit = 100 } = {}) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const rawLimit = parseInt(query.limit, 10);
  const limit = Math.min(maxLimit, Math.max(1, Number.isFinite(rawLimit) && rawLimit > 0 ? rawLimit : defaultLimit));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};
