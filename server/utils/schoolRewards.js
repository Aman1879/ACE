const User = require('../models/User');
const XPTransaction = require('../models/XPTransaction');
const TokenTransaction = require('../models/TokenTransaction');
const { updateUserLevel, checkBadgeUnlocks } = require('./rewardEngine');
const { createNotification } = require('./notificationService');

/**
 * Grants a specific amount of ACE Coins and XP directly for school daily tasks,
 * attendance, and practice milestones cleanly with transaction audit logs.
 */
exports.grantSchoolReward = async (userId, { coins = 0, xp = 0, reason, activityType }) => {
  const user = await User.findById(userId).select('xp tokenBalance totalTokensEarned');
  if (!user) return { coinsGranted: 0, xpGranted: 0 };

  let coinsGranted = 0;
  let xpGranted = 0;

  if (coins > 0) {
    const beforeCoins = user.tokenBalance || 0;
    const afterCoins = beforeCoins + coins;
    await User.findByIdAndUpdate(userId, {
      $inc: { tokenBalance: coins, totalTokensEarned: coins },
    });
    await TokenTransaction.create({
      user: userId,
      type: 'earned',
      amount: coins,
      reason,
      activityType,
      balanceBefore: beforeCoins,
      balanceAfter: afterCoins,
    });
    coinsGranted = coins;
  }

  if (xp > 0) {
    const beforeXp = user.xp || 0;
    const afterXp = beforeXp + xp;
    await User.findByIdAndUpdate(userId, { $inc: { xp } });
    await XPTransaction.create({
      user: userId,
      amount: xp,
      activityType,
      description: reason,
      balanceBefore: beforeXp,
      balanceAfter: afterXp,
    });
    await updateUserLevel(userId);
    xpGranted = xp;
  }

  if (coinsGranted > 0 || xpGranted > 0) {
    await createNotification(
      userId,
      'token_earned',
      `+${coinsGranted} ACE Coins`,
      `${reason} (+${coinsGranted} ACE Coins${xpGranted ? `, +${xpGranted} XP` : ''})`,
      { coins: coinsGranted, xp: xpGranted, activityType }
    );
    await checkBadgeUnlocks(userId);
  }

  return { coinsGranted, xpGranted };
};
