const StoreProduct = require('../models/StoreProduct');
const StoreOrder = require('../models/StoreOrder');
const User = require('../models/User');
const Badge = require('../models/Badge');
const UserBadge = require('../models/UserBadge');
const TokenTransaction = require('../models/TokenTransaction');
const { createNotification } = require('../utils/notificationService');
const { successResponse, errorResponse, paginatedResponse } = require('../utils/apiResponse');

// ─── GET /api/store/products ────────────────────────────────────────────────
exports.getProducts = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 12;
    const skip = (page - 1) * limit;

    const filter = { isAvailable: true };
    if (req.query.category && req.query.category !== 'All') {
      filter.category = req.query.category;
    }
    if (req.query.search) {
      filter.name = { $regex: req.query.search, $options: 'i' };
    }

    const [products, total] = await Promise.all([
      StoreProduct.find(filter).sort({ isFeatured: -1, createdAt: -1 }).skip(skip).limit(limit),
      StoreProduct.countDocuments(filter),
    ]);

    return paginatedResponse(res, products, total, page, limit);
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/store/products/:id ────────────────────────────────────────────
exports.getProduct = async (req, res, next) => {
  try {
    const product = await StoreProduct.findById(req.params.id);
    if (!product) return errorResponse(res, 'Product not found', 404);
    return successResponse(res, product);
  } catch (err) {
    next(err);
  }
};

// ─── POST /api/store/redeem ─────────────────────────────────────────────────
exports.redeemProduct = async (req, res, next) => {
  try {
    const { productId, deliveryInfo, notes } = req.body;
    const userId = req.user.id;

    const product = await StoreProduct.findById(productId);
    if (!product || !product.isAvailable) {
      return errorResponse(res, 'Product is unavailable', 400);
    }

    if (product.stock === 0) {
      return errorResponse(res, 'Product is out of stock', 400);
    }

    const user = await User.findById(userId);
    if (!user) return errorResponse(res, 'User not found', 404);

    if (user.tokenBalance < product.tokenPrice) {
      return errorResponse(
        res,
        `Insufficient tokens. Required: ${product.tokenPrice}, Balance: ${user.tokenBalance}`,
        400
      );
    }

    // Deduct tokens
    const balanceBefore = user.tokenBalance;
    const balanceAfter = balanceBefore - product.tokenPrice;

    user.tokenBalance = balanceAfter;

    const isInstantDigital = ['Digital', 'Premium', 'Badge', 'Theme'].includes(product.category);
    let digitalDetailNote = isInstantDigital ? `Digital reward "${product.name}" unlocked.` : '';

    // Activate 30 Days ACE Premium Pass automatically when redeemed with ACE Coins
    const isPremiumPass =
      product.category === 'Premium' ||
      (product.tags || []).includes('premium-pass') ||
      /30\s*days.*premium/i.test(product.name || '');

    if (isPremiumPass) {
      const now = new Date();
      const baseMs =
        user.subscription?.status === 'active' &&
        user.subscription?.expiresAt &&
        new Date(user.subscription.expiresAt) > now
          ? new Date(user.subscription.expiresAt).getTime()
          : now.getTime();
      const expiresAt = new Date(baseMs + 30 * 24 * 60 * 60 * 1000);
      user.subscription = {
        plan: user.subscription?.plan === 'yearly' ? 'yearly' : 'monthly',
        status: 'active',
        startedAt: user.subscription?.startedAt || now,
        expiresAt,
      };
      digitalDetailNote = `30 Days ACE Premium active until ${expiresAt.toLocaleDateString('en-IN')}!`;
    }

    // Unlock ACE Pro Badge directly on student profile when redeemed with ACE Coins
    if (product.category === 'Badge' || /pro badge/i.test(product.name || '')) {
      let proBadge = await Badge.findOne({ slug: 'ace-pro-member' });
      if (!proBadge) {
        proBadge = await Badge.create({
          slug: 'ace-pro-member',
          name: 'ACE Pro',
          description: 'Exclusive ACE Pro badge redeemed with ACE Coins',
          icon: '👑',
          category: 'special',
          condition: { type: 'store_pro_badge', value: 1 },
          rarity: 'Epic',
          tokenReward: 0,
          xpReward: 50,
        });
      }
      await UserBadge.findOneAndUpdate(
        { user: userId, badge: proBadge._id },
        { $setOnInsert: { user: userId, badge: proBadge._id, earnedAt: new Date() } },
        { upsert: true }
      );
      digitalDetailNote = 'ACE Pro Badge unlocked on your Profile!';
    }

    await user.save();

    // Create Order
    const order = await StoreOrder.create({
      user: userId,
      product: product._id,
      tokensSpent: product.tokenPrice,
      status: isInstantDigital ? 'completed' : 'pending',
      deliveryInfo: deliveryInfo || {},
      digitalDelivery: {
        activated: isInstantDigital,
        details: digitalDetailNote,
      },
      notes: notes || '',
    });

    // Record Token Transaction
    await TokenTransaction.create({
      user: userId,
      type: 'spent',
      amount: product.tokenPrice,
      reason: `Redeemed store reward: ${product.name}`,
      activityType: 'store_redeem',
      orderId: order._id,
      balanceBefore,
      balanceAfter,
    });

    // Decrement stock if finite
    if (product.stock > 0) {
      product.stock -= 1;
      await product.save();
    }

    // Notify user
    await createNotification(
      userId,
      'order_success',
      'Store Redemption Successful!',
      `You redeemed ${product.name} for ${product.tokenPrice} ACE Tokens.`,
      { orderId: order._id, productName: product.name }
    );

    return successResponse(res, order, 'Product redeemed successfully', 201);
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/store/orders ──────────────────────────────────────────────────
exports.getOrders = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const [orders, total] = await Promise.all([
      StoreOrder.find({ user: req.user.id })
        .populate('product')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      StoreOrder.countDocuments({ user: req.user.id }),
    ]);

    return paginatedResponse(res, orders, total, page, limit);
  } catch (err) {
    next(err);
  }
};

