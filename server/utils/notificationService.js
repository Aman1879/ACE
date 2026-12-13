const Notification = require('../models/Notification');

const TYPE_ICONS = {
  xp_earned:        '⭐',
  token_earned:     '🪙',
  badge_unlocked:   '🏅',
  streak_milestone: '🔥',
  goal_completed:   '✅',
  order_success:    '🎁',
  welcome:          '👋',
  system:           '🔔',
  announcement:     '📢',
  new_feature:      '✨',
  new_game:         '🎮',
  learning_content: '📚',
  maintenance:      '🛠️',
  app_update:       '📲',
  reminder:         '⏰',
  coin_adjustment:  '🪙',
};

/**
 * Create an in-app notification for a user.
 *
 * @param {string} userId
 * @param {string} type
 * @param {string} title
 * @param {string} message
 * @param {object} data
 */
exports.createNotification = async (userId, type, title, message, data = {}) => {
  try {
    const notification = await Notification.create({
      user: userId,
      type,
      category: data?.category || (['xp_earned', 'token_earned', 'badge_unlocked', 'streak_milestone', 'coin_adjustment'].includes(type) ? 'rewards' : 'general'),
      deepLink: data?.deepLink || '',
      imageUrl: data?.imageUrl || '',
      isImportant: Boolean(data?.isImportant),
      title,
      message,
      data,
      icon: TYPE_ICONS[type] || '🔔',
    });
    return notification;
  } catch (err) {
    console.error('createNotification error:', err.message);
    return null;
  }
};
