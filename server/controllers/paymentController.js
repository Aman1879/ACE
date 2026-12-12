const crypto = require('crypto');
const Razorpay = require('razorpay');
const { validationResult } = require('express-validator');
const PaymentOrder = require('../models/PaymentOrder');
const User = require('../models/User');
const { getPlanById, activatePremiumSubscription } = require('../utils/subscriptionPlans');
const { successResponse, errorResponse } = require('../utils/apiResponse');

const getRazorpayCredentials = () => ({
  keyId: String(process.env.RAZORPAY_KEY_ID || '').trim(),
  keySecret: String(process.env.RAZORPAY_KEY_SECRET || '').trim(),
});

const isRazorpayConfigured = () => {
  const { keyId, keySecret } = getRazorpayCredentials();
  return Boolean(
    keyId &&
    keySecret &&
    !keyId.startsWith('your_') &&
    !keySecret.startsWith('your_')
  );
};

const createRazorpayClient = () => {
  const { keyId, keySecret } = getRazorpayCredentials();
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
};

const verifyRazorpaySignature = ({ orderId, paymentId, signature, keySecret }) => {
  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(String(signature || '').trim(), 'utf8');
  if (expectedBuf.length !== providedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
};

// ─── @route  POST /api/payments/razorpay/order ──────────────────────────────
exports.createRazorpayOrder = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return errorResponse(res, errors.array()[0]?.msg || 'Invalid plan selected.', 400, errors.array());
    }

    if (!isRazorpayConfigured()) {
      return errorResponse(
        res,
        'Razorpay payment gateway is not configured on the server. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.',
        503
      );
    }

    const planDef = getPlanById(req.body.plan);
    if (!planDef) {
      return errorResponse(res, 'Select either monthly or yearly subscription plan.', 400);
    }

    const user = await User.findById(req.user.id).select('name email').lean();
    if (!user) {
      return errorResponse(res, 'User not found', 404);
    }

    const { keyId } = getRazorpayCredentials();
    const razorpay = createRazorpayClient();
    const receipt = `ace_${String(req.user.id).slice(-8)}_${Date.now().toString(36)}`;

    let rpOrder;
    try {
      rpOrder = await razorpay.orders.create({
        amount: planDef.amountPaise,
        currency: 'INR',
        receipt,
        notes: {
          userId: String(req.user.id),
          plan: planDef.id,
        },
      });
    } catch (rpErr) {
      const msg =
        rpErr?.error?.description ||
        rpErr?.message ||
        'Unable to create Razorpay order right now.';
      const code =
        Number(rpErr?.statusCode) >= 400 && Number(rpErr?.statusCode) < 500
          ? Number(rpErr.statusCode)
          : 502;
      return errorResponse(res, msg, code);
    }

    await PaymentOrder.create({
      user: req.user.id,
      plan: planDef.id,
      gateway: 'razorpay',
      razorpayOrderId: rpOrder.id,
      amountPaise: planDef.amountPaise,
      amountInr: planDef.billedTotalInr,
      currency: rpOrder.currency || 'INR',
      status: 'created',
      receipt,
    });

    return successResponse(
      res,
      {
        orderId: rpOrder.id,
        amount: planDef.amountPaise,
        amountInr: planDef.billedTotalInr,
        currency: rpOrder.currency || 'INR',
        keyId,
        plan: planDef.id,
        planName: planDef.name,
        prefill: {
          name: user.name || '',
          email: user.email || '',
        },
      },
      'Razorpay order created'
    );
  } catch (err) {
    next(err);
  }
};

// ─── @route  POST /api/payments/razorpay/verify ─────────────────────────────
exports.verifyRazorpayPayment = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return errorResponse(res, errors.array()[0]?.msg || 'Missing Razorpay payment fields.', 400, errors.array());
    }

    if (!isRazorpayConfigured()) {
      return errorResponse(res, 'Razorpay payment gateway is not configured on the server.', 503);
    }

    const orderId = String(req.body.razorpay_order_id || '').trim();
    const paymentId = String(req.body.razorpay_payment_id || '').trim();
    const signature = String(req.body.razorpay_signature || '').trim();

    const existingOrder = await PaymentOrder.findOne({
      razorpayOrderId: orderId,
      user: req.user.id,
    });

    if (!existingOrder) {
      return errorResponse(res, 'Payment order not found for your account.', 404);
    }

    // Idempotent replay protection if verify is called twice for an already verified payment
    if (existingOrder.status === 'paid' && existingOrder.razorpayPaymentId === paymentId) {
      const currentUser = await User.findById(req.user.id).select('tokenBalance subscription').lean();
      return successResponse(
        res,
        {
          subscription: { isPremium: true, ...currentUser?.subscription },
          tokenBalance: currentUser?.tokenBalance || 0,
          payment: existingOrder,
        },
        'Payment already verified and ACE Premium is active.'
      );
    }

    const { keySecret } = getRazorpayCredentials();
    const isValid = verifyRazorpaySignature({ orderId, paymentId, signature, keySecret });
    if (!isValid) {
      await PaymentOrder.findOneAndUpdate(
        { _id: existingOrder._id, status: { $ne: 'paid' } },
        { $set: { status: 'failed', razorpayPaymentId: paymentId, failureReason: 'Invalid payment signature' } }
      );
      return errorResponse(res, 'Payment signature verification failed.', 400);
    }

    const paidOrder = await PaymentOrder.findOneAndUpdate(
      { _id: existingOrder._id, status: { $ne: 'paid' } },
      {
        $set: {
          status: 'paid',
          razorpayPaymentId: paymentId,
          razorpaySignature: signature,
          paidAt: new Date(),
          failureReason: '',
        },
      },
      { new: true }
    );

    if (!paidOrder) {
      const currentUser = await User.findById(req.user.id).select('tokenBalance subscription').lean();
      return successResponse(
        res,
        {
          subscription: { isPremium: true, ...currentUser?.subscription },
          tokenBalance: currentUser?.tokenBalance || 0,
        },
        'Payment verified and ACE Premium is active.'
      );
    }

    const userDoc = await User.findById(req.user.id).select('tokenBalance subscription');
    if (!userDoc) {
      return errorResponse(res, 'User not found', 404);
    }

    const { planDef } = await activatePremiumSubscription(userDoc, paidOrder.plan, {
      orderId,
      paymentId,
    });

    const updatedUser = await User.findById(req.user.id).select('tokenBalance subscription').lean();

    return successResponse(
      res,
      {
        subscription: {
          isPremium: true,
          ...updatedUser.subscription,
        },
        tokenBalance: updatedUser.tokenBalance,
        payment: {
          _id: paidOrder._id,
          plan: paidOrder.plan,
          amountInr: paidOrder.amountInr,
          currency: paidOrder.currency,
          razorpayOrderId: paidOrder.razorpayOrderId,
          razorpayPaymentId: paidOrder.razorpayPaymentId,
          status: paidOrder.status,
          paidAt: paidOrder.paidAt,
        },
      },
      `Payment verified! ACE ${planDef.name} Premium activated.`
    );
  } catch (err) {
    next(err);
  }
};

// ─── @route  POST /api/payments/razorpay/fail ───────────────────────────────
exports.markRazorpayPaymentFailed = async (req, res, next) => {
  try {
    const orderId = String(req.body.razorpay_order_id || '').trim();
    const reason = String(req.body.reason || 'Payment cancelled or failed').trim().slice(0, 240);
    if (!orderId) {
      return errorResponse(res, 'razorpay_order_id is required', 400);
    }

    const updated = await PaymentOrder.findOneAndUpdate(
      { razorpayOrderId: orderId, user: req.user.id, status: 'created' },
      { $set: { status: 'failed', failureReason: reason } },
      { new: true }
    );

    return successResponse(res, { payment: updated || null }, 'Payment status recorded');
  } catch (err) {
    next(err);
  }
};

// ─── @route  GET /api/payments/history ──────────────────────────────────────
exports.getPaymentHistory = async (req, res, next) => {
  try {
    const payments = await PaymentOrder.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    return successResponse(res, { payments }, 'Payment history fetched');
  } catch (err) {
    next(err);
  }
};

exports.isRazorpayConfigured = isRazorpayConfigured;
exports.verifyRazorpaySignature = verifyRazorpaySignature;
