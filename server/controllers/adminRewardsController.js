const User = require('../models/User');
const RewardRule = require('../models/RewardRule');
const Badge = require('../models/Badge');
const TokenTransaction = require('../models/TokenTransaction');
const XPTransaction = require('../models/XPTransaction');
const { updateUserLevel } = require('../utils/rewardEngine');
const { createNotification } = require('../utils/notificationService');
const { recordAuditLog } = require('../utils/auditLogger');
const { successResponse, errorResponse, paginatedResponse } = require('../utils/apiResponse');

// ─── MANUAL COIN / XP ADJUSTMENT (Audit Required) ───────────────────────────

// POST /api/admin/rewards/adjust
exports.adjustStudentRewards = async (req, res, next) => {
  try {
    const { userId, coinDelta = 0, xpDelta = 0, reason, notifyStudent = true } = req.body;
    const cleanReason = String(reason || '').trim();
    const coins = Number(coinDelta) || 0;
    const xp = Number(xpDelta) || 0;

    if (!userId) return errorResponse(res, 'Target userId is required', 400);
    if (cleanReason.length < 3) {
      return errorResponse(res, 'A clear audit reason (minimum 3 characters) is required for every manual reward adjustment.', 400);
    }
    if (coins === 0 && xp === 0) {
      return errorResponse(res, 'Specify a non-zero coin or XP adjustment amount.', 400);
    }

    const user = await User.findById(userId).select('name email tokenBalance totalTokensEarned xp level levelName isDeleted');
    if (!user || user.isDeleted) return errorResponse(res, 'Student not found', 404);

    const beforeCoins = user.tokenBalance || 0;
    const afterCoins = Math.max(0, beforeCoins + coins);
    const actualCoinDelta = afterCoins - beforeCoins;

    const beforeXp = user.xp || 0;
    const afterXp = Math.max(0, beforeXp + xp);
    const actualXpDelta = afterXp - beforeXp;

    if (actualCoinDelta !== 0) {
      user.tokenBalance = afterCoins;
      if (actualCoinDelta > 0) {
        user.totalTokensEarned = (user.totalTokensEarned || 0) + actualCoinDelta;
      }
      await TokenTransaction.create({
        user: user._id,
        type: actualCoinDelta >= 0 ? 'admin_credit' : 'admin_debit',
        amount: Math.abs(actualCoinDelta),
        reason: cleanReason,
        activityType: 'admin_manual_adjustment',
        balanceBefore: beforeCoins,
        balanceAfter: afterCoins,
        adminId: req.user.id,
        auditNote: `Adjusted by admin ${req.user.id}: ${cleanReason}`,
      });
    }

    if (actualXpDelta !== 0) {
      user.xp = afterXp;
      await XPTransaction.create({
        user: user._id,
        amount: actualXpDelta,
        activityType: 'admin_manual_adjustment',
        description: cleanReason,
        balanceBefore: beforeXp,
        balanceAfter: afterXp,
        adminId: req.user.id,
        auditNote: cleanReason,
      });
    }

    await user.save({ validateBeforeSave: false });
    if (actualXpDelta !== 0) {
      await updateUserLevel(user._id);
    }

    const freshUser = await User.findById(user._id).select('name email tokenBalance xp level levelName');

    await recordAuditLog({
      req,
      action: 'coin_adjustment',
      targetType: 'reward',
      targetId: user._id,
      summary: `Adjusted ${user.email}: coins ${actualCoinDelta >= 0 ? '+' : ''}${actualCoinDelta}, XP ${actualXpDelta >= 0 ? '+' : ''}${actualXpDelta} — "${cleanReason}"`,
      changes: {
        reason: cleanReason,
        coinDelta: actualCoinDelta,
        xpDelta: actualXpDelta,
        before: { tokenBalance: beforeCoins, xp: beforeXp },
        after: { tokenBalance: afterCoins, xp: afterXp },
      },
    });

    if (notifyStudent) {
      const parts = [];
      if (actualCoinDelta !== 0) parts.push(`${actualCoinDelta > 0 ? '+' : ''}${actualCoinDelta} ACE Coins`);
      if (actualXpDelta !== 0) parts.push(`${actualXpDelta > 0 ? '+' : ''}${actualXpDelta} XP`);
      await createNotification(
        user._id,
        'token_earned',
        'ACE Balance Updated',
        `${parts.join(' and ')} applied by ACE Admin: ${cleanReason}`,
        { coins: actualCoinDelta, xp: actualXpDelta, deepLink: '/dashboard/streak' }
      );
    }

    return successResponse(res, freshUser, 'Student reward balance adjusted and logged');
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/rewards/transactions
exports.getRewardTransactions = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 25));
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.type) filter.type = String(req.query.type).trim();
    if (req.query.userId) filter.user = req.query.userId;

    const [txs, total] = await Promise.all([
      TokenTransaction.find(filter)
        .populate('user', 'name email aceId')
        .populate('adminId', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      TokenTransaction.countDocuments(filter),
    ]);

    return paginatedResponse(res, txs, total, page, limit);
  } catch (err) {
    next(err);
  }
};

// ─── REWARD RULES CRUD ──────────────────────────────────────────────────────

exports.getRewardRules = async (req, res, next) => {
  try {
    const rules = await RewardRule.find().sort({ activityType: 1 }).lean();
    return successResponse(res, rules);
  } catch (err) {
    next(err);
  }
};

exports.createRewardRule = async (req, res, next) => {
  try {
    const { activityType, description = '', xpAmount = 0, tokenAmount = 0, isActive = true, cooldownMinutes = 0, maxPerDay = -1 } = req.body;
    const key = String(activityType || '').trim().toLowerCase().replace(/\s+/g, '_');
    if (!key) return errorResponse(res, 'activityType is required', 400);

    const rule = await RewardRule.create({
      activityType: key,
      description: String(description || '').trim(),
      xpAmount: Math.max(0, Number(xpAmount) || 0),
      tokenAmount: Math.max(0, Number(tokenAmount) || 0),
      isActive: Boolean(isActive),
      cooldownMinutes: Math.max(0, Number(cooldownMinutes) || 0),
      maxPerDay: Number(maxPerDay) ?? -1,
    });

    await recordAuditLog({
      req,
      action: 'reward_rule_create',
      targetType: 'reward',
      targetId: rule._id,
      summary: `Created reward rule "${rule.activityType}" (+${rule.xpAmount} XP / +${rule.tokenAmount} coins)`,
    });

    return successResponse(res, rule, 'Reward rule created', 201);
  } catch (err) {
    next(err);
  }
};

exports.updateRewardRule = async (req, res, next) => {
  try {
    const allowed = ['description', 'xpAmount', 'tokenAmount', 'isActive', 'cooldownMinutes', 'maxPerDay'];
    const updates = {};
    allowed.forEach((k) => {
      if (req.body[k] !== undefined) updates[k] = req.body[k];
    });
    if (updates.xpAmount !== undefined) updates.xpAmount = Math.max(0, Number(updates.xpAmount));
    if (updates.tokenAmount !== undefined) updates.tokenAmount = Math.max(0, Number(updates.tokenAmount));

    const rule = await RewardRule.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    if (!rule) return errorResponse(res, 'Reward rule not found', 404);

    await recordAuditLog({
      req,
      action: 'reward_rule_update',
      targetType: 'reward',
      targetId: rule._id,
      summary: `Updated reward rule "${rule.activityType}"`,
      changes: updates,
    });

    return successResponse(res, rule, 'Reward rule updated');
  } catch (err) {
    next(err);
  }
};

exports.deleteRewardRule = async (req, res, next) => {
  try {
    const rule = await RewardRule.findByIdAndDelete(req.params.id);
    if (!rule) return errorResponse(res, 'Reward rule not found', 404);

    await recordAuditLog({
      req,
      action: 'reward_rule_delete',
      targetType: 'reward',
      targetId: req.params.id,
      summary: `Deleted reward rule "${rule.activityType}"`,
    });

    return successResponse(res, null, 'Reward rule deleted');
  } catch (err) {
    next(err);
  }
};

// ─── BADGES CRUD ────────────────────────────────────────────────────────────

exports.getAdminBadges = async (req, res, next) => {
  try {
    const badges = await Badge.find().sort({ category: 1, name: 1 }).lean();
    return successResponse(res, badges);
  } catch (err) {
    next(err);
  }
};

exports.createAdminBadge = async (req, res, next) => {
  try {
    const { slug, name, description = '', icon = '🏅', category = 'special', condition, rarity = 'Common', tokenReward = 0, xpReward = 0, isActive = true } = req.body;
    if (!name || !String(name).trim()) return errorResponse(res, 'Badge name is required', 400);

    const cleanSlug =
      String(slug || name)
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-') || `badge-${Date.now()}`;

    const badge = await Badge.create({
      slug: cleanSlug,
      name: String(name).trim(),
      description: String(description || '').trim(),
      icon: String(icon || '🏅').trim(),
      category,
      condition: condition || { type: 'xp_threshold', value: 100 },
      rarity,
      tokenReward: Math.max(0, Number(tokenReward) || 0),
      xpReward: Math.max(0, Number(xpReward) || 0),
      isActive: Boolean(isActive),
    });

    await recordAuditLog({
      req,
      action: 'badge_create',
      targetType: 'reward',
      targetId: badge._id,
      summary: `Created badge "${badge.name}" (${badge.rarity})`,
    });

    return successResponse(res, badge, 'Badge created', 201);
  } catch (err) {
    next(err);
  }
};

exports.updateAdminBadge = async (req, res, next) => {
  try {
    const allowed = ['name', 'description', 'icon', 'category', 'condition', 'rarity', 'tokenReward', 'xpReward', 'isActive'];
    const updates = {};
    allowed.forEach((k) => {
      if (req.body[k] !== undefined) updates[k] = req.body[k];
    });

    const badge = await Badge.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    if (!badge) return errorResponse(res, 'Badge not found', 404);

    await recordAuditLog({
      req,
      action: 'badge_update',
      targetType: 'reward',
      targetId: badge._id,
      summary: `Updated badge "${badge.name}"`,
      changes: updates,
    });

    return successResponse(res, badge, 'Badge updated');
  } catch (err) {
    next(err);
  }
};

exports.deleteAdminBadge = async (req, res, next) => {
  try {
    const badge = await Badge.findByIdAndDelete(req.params.id);
    if (!badge) return errorResponse(res, 'Badge not found', 404);

    await recordAuditLog({
      req,
      action: 'badge_delete',
      targetType: 'reward',
      targetId: req.params.id,
      summary: `Deleted badge "${badge.name}"`,
    });

    return successResponse(res, null, 'Badge deleted');
  } catch (err) {
    next(err);
  }
};
