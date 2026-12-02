const Counter = require('../models/Counter');
const User = require('../models/User');

/**
 * Generates sequential 7-digit ACE IDs: 1 + <YY> + <4-digit zero-padded sequence>
 * Example for 2026: 1260001, 1260002, 1260003 ...
 * Example for 2027: 1270001, 1270002 ...
 */
const formatAceId = (yy, seq) => `1${yy}${String(seq).padStart(4, '0')}`;

async function getNextAceId(targetYear = new Date().getFullYear()) {
  const yy = String(targetYear).slice(-2);
  const key = `aceId_${yy}`;
  const prefixRegex = new RegExp(`^1${yy}\\d{4}$`);

  // Find current highest sequence in DB for this year so counter never collides
  const latestForYear = await User.findOne({ aceId: prefixRegex })
    .sort({ aceId: -1 })
    .select('aceId')
    .lean();

  const existingMax = latestForYear?.aceId
    ? parseInt(String(latestForYear.aceId).slice(3), 10) || 0
    : 0;

  let counter = await Counter.findOneAndUpdate(
    { _id: key },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );

  if (counter.seq <= existingMax) {
    counter = await Counter.findOneAndUpdate(
      { _id: key },
      { $set: { seq: existingMax + 1 } },
      { new: true }
    );
  }

  return formatAceId(yy, counter.seq);
}

/**
 * Ensures the given user document has a permanent 7-digit ACE ID.
 * Preserves existing ID if already assigned; assigns atomically on login/register if missing.
 */
async function ensureUserAceId(userOrId, preferredYear = new Date().getFullYear()) {
  const user =
    typeof userOrId === 'object' && userOrId !== null && userOrId._id
      ? userOrId
      : await User.findById(userOrId);

  if (!user) return null;
  if (user.aceId && /^\d{7}$/.test(String(user.aceId))) {
    return user.aceId;
  }

  const year = preferredYear || (user.createdAt ? new Date(user.createdAt).getFullYear() : new Date().getFullYear());

  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = await getNextAceId(year);
    try {
      const updated = await User.findOneAndUpdate(
        { _id: user._id, $or: [{ aceId: { $exists: false } }, { aceId: null }, { aceId: '' }] },
        { $set: { aceId: candidate } },
        { new: true }
      );
      if (updated?.aceId) return updated.aceId;
      const refreshed = await User.findById(user._id).select('aceId');
      if (refreshed?.aceId) return refreshed.aceId;
    } catch (err) {
      if (err?.code !== 11000 || attempt === 4) throw err;
    }
  }
  return null;
}

/**
 * Backfills sequential ACE IDs for existing accounts missing one, ordered chronologically.
 */
async function backfillMissingAceIds() {
  const missingUsers = await User.find({
    $or: [{ aceId: { $exists: false } }, { aceId: null }, { aceId: '' }],
  })
    .sort({ createdAt: 1, _id: 1 })
    .select('_id createdAt aceId');

  for (const u of missingUsers) {
    const yr = u.createdAt ? new Date(u.createdAt).getFullYear() : new Date().getFullYear();
    await ensureUserAceId(u, yr);
  }
}

module.exports = {
  getNextAceId,
  ensureUserAceId,
  backfillMissingAceIds,
};
