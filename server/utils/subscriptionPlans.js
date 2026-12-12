const { grantSchoolReward } = require('./schoolRewards');
const { createNotification } = require('./notificationService');

const PREMIUM_PLANS = [
  {
    id: 'monthly',
    name: 'Monthly',
    priceInr: 199,
    billedTotalInr: 199,
    amountPaise: 19900,
    durationDays: 30,
    billingLabel: '₹199 billed monthly',
    coinCostOption: 200,
    badge: '',
    description: 'Essential monthly unlock for exams & class preparation.',
    benefits: [
      'Unlock all Class Locked Premium Questions (#65–100)',
      'Unlock Proctored Premium Scholar & Olympiad Exams',
      'Access Class Quick-Revision Study Cheatsheets',
      'Download & copy high-yield NCERT key notes',
    ],
    bonus: {
      coins: 25,
      xp: 50,
      reason: 'ACE Premium Monthly Activation Bonus',
      activityType: 'premium_monthly_bonus',
    },
  },
  {
    id: 'yearly',
    name: 'Yearly',
    priceInr: 99,
    billedTotalInr: 1188,
    amountPaise: 118800,
    durationDays: 365,
    billingLabel: '₹1,188 billed annually · Save 50%',
    coinCostOption: 1000,
    badge: 'Best Value',
    description: 'Complete all-year scholar companion for Classes 3–10.',
    benefits: [
      'Everything in Monthly Plan unlocked for 12 months',
      'Full All-Subject Printable Formula & Grammar Cheatsheet Vault',
      '+200 Instant Welcome ACE Coins credited to your wallet',
      '2x Bonus Exam Multiplier + Scholar Badge on Discuss & Profile',
    ],
    bonus: {
      coins: 200,
      xp: 150,
      reason: 'ACE Premium Yearly Scholar Activation Bonus',
      activityType: 'premium_yearly_bonus',
    },
  },
];

const getPlanById = (planId) => {
  const normalized = String(planId || '').trim().toLowerCase();
  return PREMIUM_PLANS.find((plan) => plan.id === normalized) || null;
};

const activatePremiumSubscription = async (userDoc, planId, paymentMeta = null) => {
  const planDef = getPlanById(planId);
  if (!planDef) {
    throw new Error(`Invalid subscription plan: ${planId}`);
  }

  const now = new Date();
  const currentExpiry = userDoc.subscription?.expiresAt
    ? new Date(userDoc.subscription.expiresAt)
    : null;
  const hasActiveWindow =
    userDoc.subscription?.status === 'active' &&
    currentExpiry &&
    currentExpiry.getTime() > now.getTime();

  const baseMs = hasActiveWindow ? currentExpiry.getTime() : now.getTime();
  const expiresAt = new Date(baseMs + planDef.durationDays * 24 * 60 * 60 * 1000);

  userDoc.subscription = {
    plan: planDef.id,
    status: 'active',
    startedAt: hasActiveWindow && userDoc.subscription?.startedAt
      ? userDoc.subscription.startedAt
      : now,
    expiresAt,
  };
  await userDoc.save();

  await grantSchoolReward(userDoc._id, planDef.bonus);

  if (paymentMeta?.paymentId) {
    await createNotification(
      userDoc._id,
      'order_success',
      `ACE ${planDef.name} Premium Activated`,
      `Payment of ₹${planDef.billedTotalInr} verified (${paymentMeta.paymentId}). Valid until ${expiresAt.toLocaleDateString('en-IN')}.`,
      {
        plan: planDef.id,
        amountInr: planDef.billedTotalInr,
        paymentId: paymentMeta.paymentId,
        orderId: paymentMeta.orderId,
      }
    );
  }

  return { planDef, expiresAt };
};

module.exports = {
  PREMIUM_PLANS,
  getPlanById,
  activatePremiumSubscription,
};
