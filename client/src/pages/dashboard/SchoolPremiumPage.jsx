import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Coins,
  CreditCard,
  Crown,
  FileText,
  Lock,
  Receipt,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  cancelSchoolSubscription,
  getSchoolSubscription,
  subscribeSchoolPlan,
} from '../../services/schoolService';
import {
  createRazorpayOrder,
  getPaymentHistory,
  markRazorpayPaymentFailed,
  verifyRazorpayPayment,
} from '../../services/paymentService';
import { loadRazorpayCheckout } from '../../utils/razorpay';
import { formatDate } from '../../utils/formatters';
import { normalizeClassNumber } from '../../data/schoolQuestionBank';
import { useAuth } from '../../context/AuthContext';

export default function SchoolPremiumPage() {
  const { user, loadUser } = useAuth();
  const [classNumber, setClassNumber] = useState(() =>
    normalizeClassNumber(user?.profile?.grade || user?.grade || '3')
  );
  const [subscription, setSubscription] = useState({ plan: 'free', isPremium: false });
  const [tokenBalance, setTokenBalance] = useState(0);
  const [plans, setPlans] = useState([]);
  const [payments, setPayments] = useState([]);
  const [razorpayEnabled, setRazorpayEnabled] = useState(true);
  const [loading, setLoading] = useState(true);
  const [actingPlan, setActingPlan] = useState('');

  const loadSubscriptionInfo = useCallback(async () => {
    try {
      setLoading(true);
      const [subRes, histRes] = await Promise.allSettled([
        getSchoolSubscription(),
        getPaymentHistory(),
      ]);

      if (subRes.status === 'fulfilled') {
        const d = subRes.value?.data?.data || {};
        if (d.classNumber) setClassNumber(d.classNumber);
        setSubscription(d.subscription || { plan: 'free', isPremium: false });
        setTokenBalance(d.tokenBalance || 0);
        setPlans(d.plans || []);
        if (typeof d.razorpayEnabled === 'boolean') {
          setRazorpayEnabled(d.razorpayEnabled);
        }
      } else {
        toast.error('Could not load Premium subscription details');
      }

      if (histRes.status === 'fulfilled') {
        setPayments(histRes.value?.data?.data?.payments || []);
      }
    } catch {
      toast.error('Could not load Premium subscription details');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSubscriptionInfo();
  }, [loadSubscriptionInfo]);

  const handleCoinSubscribe = async (planId) => {
    try {
      setActingPlan(`${planId}-coins`);
      const res = await subscribeSchoolPlan({ plan: planId, paymentMethod: 'coins' });
      toast.success(res?.data?.message || 'ACE Premium Activated!');
      await Promise.all([loadSubscriptionInfo(), loadUser()]);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Subscription failed');
    } finally {
      setActingPlan('');
    }
  };

  const handleRazorpaySubscribe = async (planId) => {
    let createdOrderId = '';
    try {
      setActingPlan(`${planId}-razorpay`);
      const [orderRes, RazorpayConstructor] = await Promise.all([
        createRazorpayOrder(planId),
        loadRazorpayCheckout(),
      ]);

      const orderData = orderRes?.data?.data;
      if (!orderData?.orderId || !orderData?.keyId) {
        throw new Error('Could not initialize Razorpay order.');
      }
      createdOrderId = orderData.orderId;

      const rzp = new RazorpayConstructor({
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency || 'INR',
        name: 'ACE Studio',
        description: `ACE ${orderData.planName} Premium`,
        order_id: orderData.orderId,
        prefill: {
          name: orderData.prefill?.name || '',
          email: orderData.prefill?.email || '',
        },
        theme: { color: '#FF6B00' },
        handler: async (response) => {
          try {
            const verifyRes = await verifyRazorpayPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            toast.success(verifyRes?.data?.message || 'Payment verified! ACE Premium Activated.');
            await Promise.all([loadSubscriptionInfo(), loadUser()]);
          } catch (verifyErr) {
            toast.error(
              verifyErr.response?.data?.message || 'Payment verification failed. Contact support.'
            );
            await loadSubscriptionInfo();
          } finally {
            setActingPlan('');
          }
        },
        modal: {
          ondismiss: async () => {
            if (createdOrderId) {
              await markRazorpayPaymentFailed({
                razorpay_order_id: createdOrderId,
                reason: 'Checkout dismissed by user',
              }).catch(() => {});
              await loadSubscriptionInfo();
            }
            setActingPlan('');
          },
        },
      });

      rzp.on('payment.failed', async (failEvent) => {
        const desc = failEvent?.error?.description || 'Payment failed';
        if (createdOrderId) {
          await markRazorpayPaymentFailed({
            razorpay_order_id: createdOrderId,
            reason: desc,
          }).catch(() => {});
          await loadSubscriptionInfo();
        }
        toast.error(desc);
        setActingPlan('');
      });

      rzp.open();
    } catch (err) {
      toast.error(
        err.response?.data?.message || err.message || 'Unable to start Razorpay checkout'
      );
      setActingPlan('');
    }
  };

  const handleCancel = async () => {
    try {
      setActingPlan('cancel');
      await cancelSchoolSubscription();
      toast.success('Subscription downgraded to Free tier');
      await Promise.all([loadSubscriptionInfo(), loadUser()]);
    } catch {
      toast.error('Could not cancel subscription');
    } finally {
      setActingPlan('');
    }
  };

  return (
    <div className="max-w-5xl mx-auto pb-14 space-y-8">
      {/* Header matching Uploaded Reference in Warm ACE Theme */}
      <div className="text-center space-y-2.5 pt-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF1E6] border border-[#FFD9B3] text-[#C84B00] text-xs font-bold">
          <Crown className="w-3.5 h-3.5 text-[#FF6B00]" />
          <span>ACE School Subscription · Class {classNumber}</span>
        </div>
        <h1 className="font-serif text-4xl sm:text-5xl font-bold text-[#171310] tracking-tight">
          Premium
        </h1>
        <p className="text-sm text-[#6E655B] max-w-xl mx-auto">
          Get started with an ACE Subscription tailored for Class {classNumber} CBSE exam mastery,
          locked hard problems, proctored mock exams, and study cheatsheets.
        </p>
        <p className="text-xs font-bold text-[#8A6E4E]">🇮🇳 India · Balance: {tokenBalance} ACE Coins</p>
        {!loading && !razorpayEnabled && (
          <p className="inline-block text-[11px] font-semibold px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800">
            Razorpay keys are not configured on the server yet — ACE Coins unlock remains active.
          </p>
        )}
      </div>

      {/* Active Subscription Banner + Immediate Access to Cheatsheets */}
      {subscription?.isPremium && (
        <div className="bg-gradient-to-r from-[#171310] via-[#2C241D] to-[#4A3828] text-white rounded-3xl border border-[#D8B692]/30 p-6 shadow-studio flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#57C76F]/20 text-[#57C76F] text-[11px] font-bold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>ACTIVE PLAN: {subscription.plan?.toUpperCase()}</span>
            </span>
            <h2 className="font-serif text-xl font-bold">
              All Class {classNumber} Premium Questions, Mock Exams &amp; Cheatsheets Unlocked!
            </h2>
            <p className="text-xs text-[#C4BCB2]">
              {subscription.expiresAt
                ? `Valid until ${new Date(subscription.expiresAt).toLocaleDateString('en-IN')}`
                : 'Active Scholar Membership'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              to="/dashboard/cheatsheets"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#FF6B00] hover:bg-[#e56000] text-white text-xs font-bold shadow transition-colors"
            >
              <FileText className="w-4 h-4" />
              <span>Open Study Cheatsheets</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              disabled={actingPlan === 'cancel'}
              onClick={handleCancel}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-[#E5DFD6] cursor-pointer"
            >
              Cancel Plan
            </button>
          </div>
        </div>
      )}

      {/* Monthly vs Yearly Subscription Cards (Mirrors Reference Design in ACE Warm Palette) */}
      {loading ? (
        <div className="py-12 text-center text-xs text-[#8E857B]">Loading plans...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          {plans.map((p) => {
            const isYearly = p.id === 'yearly';
            const isCurrent = subscription?.isPremium && subscription?.plan === p.id;
            return (
              <div
                key={p.id}
                className={`rounded-3xl p-7 flex flex-col justify-between transition-all ${
                  isYearly
                    ? 'bg-gradient-to-br from-[#FBF1E1] via-[#F6E1C1] to-[#EBC493] border-2 border-[#D98E46] shadow-xl'
                    : 'bg-white border border-[#E6DFD3] shadow-card'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-base font-bold text-[#171310]">{p.name}</span>
                    {p.badge && (
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FF6B00] text-white text-[11px] font-extrabold shadow-sm">
                        <Crown className="w-3 h-3" />
                        <span>{p.badge}</span>
                      </span>
                    )}
                  </div>

                  <div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-4xl font-black font-mono text-[#171310]">
                        ₹{p.priceInr}
                      </span>
                      <span className="text-xs font-bold text-[#6E655B]">/mo</span>
                      {isYearly && (
                        <span className="ml-2 px-2 py-0.5 rounded-full bg-white/70 text-[#B45309] text-[10px] font-extrabold">
                          Save 50%
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#6E655B] mt-1 font-medium">{p.billingLabel}</p>
                    <p className="text-xs text-[#5C544B] mt-2">{p.description}</p>
                  </div>

                  <div className="pt-4 border-t border-black/10 space-y-2.5">
                    {p.benefits.map((b) => (
                      <div key={b} className="flex items-start gap-2 text-xs text-[#171310]">
                        <CheckCircle2 className="w-4 h-4 text-[#2E8F43] shrink-0 mt-0.5" />
                        <span className="font-medium">{b}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-6 space-y-2.5">
                  <button
                    type="button"
                    disabled={isCurrent || Boolean(actingPlan)}
                    onClick={() => handleRazorpaySubscribe(p.id)}
                    className={`w-full py-3 rounded-xl text-xs font-extrabold transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 ${
                      isCurrent
                        ? 'bg-[#57C76F] text-[#171310]'
                        : 'bg-[#171310] hover:bg-[#2F271F] text-white shadow'
                    }`}
                  >
                    {!isCurrent && <CreditCard className="w-3.5 h-3.5 text-[#FF6B00]" />}
                    <span>
                      {isCurrent
                        ? '✓ Current Active Plan'
                        : actingPlan === `${p.id}-razorpay`
                        ? 'Opening Razorpay...'
                        : `Pay ₹${p.billedTotalInr || p.priceInr} via Razorpay`}
                    </span>
                  </button>

                  {!isCurrent && (
                    <button
                      type="button"
                      disabled={Boolean(actingPlan) || tokenBalance < p.coinCostOption}
                      onClick={() => handleCoinSubscribe(p.id)}
                      className="w-full py-2 rounded-xl border border-[#171310]/20 bg-white/60 hover:bg-white text-[11px] font-bold text-[#171310] disabled:opacity-50 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Coins className="w-3.5 h-3.5 text-[#FF6B00]" />
                      <span>
                        {actingPlan === `${p.id}-coins`
                          ? 'Activating...'
                          : `Or Unlock with ${p.coinCostOption} ACE Coins (You have ${tokenBalance})`}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Unlocked Features Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
        <Link
          to="/dashboard/school-practice?mode=problems"
          className="bg-white rounded-2xl border border-[#E6DFD3] p-5 hover:border-[#9F8566] transition-all space-y-2"
        >
          <div className="w-9 h-9 rounded-xl bg-[#FFF1E6] text-[#FF6B00] flex items-center justify-center">
            <Lock className="w-4 h-4" />
          </div>
          <h3 className="text-sm font-bold text-[#171310]">20+ Locked Hard Questions</h3>
          <p className="text-xs text-[#6E655B]">
            Unlock high-yield problems (#65–#100) exclusive to Class {classNumber} Premium.
          </p>
        </Link>

        <Link
          to="/dashboard/assessment"
          className="bg-white rounded-2xl border border-[#E6DFD3] p-5 hover:border-[#9F8566] transition-all space-y-2"
        >
          <div className="w-9 h-9 rounded-xl bg-[#F3FBF3] text-[#2E8F43] flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </div>
          <h3 className="text-sm font-bold text-[#171310]">Scholar &amp; Olympiad Assessments</h3>
          <p className="text-xs text-[#6E655B]">
            Unlock Class {classNumber} Scholar &amp; Olympiad full-syllabus proctored exams.
          </p>
        </Link>

        <Link
          to="/dashboard/cheatsheets"
          className="bg-white rounded-2xl border border-[#E6DFD3] p-5 hover:border-[#9F8566] transition-all space-y-2"
        >
          <div className="w-9 h-9 rounded-xl bg-[#FAF3E8] text-[#9F8566] flex items-center justify-center">
            <BookOpen className="w-4 h-4" />
          </div>
          <h3 className="text-sm font-bold text-[#171310]">Class {classNumber} Cheatsheets</h3>
          <p className="text-xs text-[#6E655B]">
            Instant revision formulas, science laws, grammar tables &amp; exam checklists.
          </p>
        </Link>
      </div>

      {/* Razorpay Payment History */}
      {payments.length > 0 && (
        <div className="bg-white rounded-2xl border border-[#E6DFD3] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-[#FF6B00]" />
            <h3 className="text-sm font-bold text-[#171310]">Payment History</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#EFE9DF] text-[#8E857B] uppercase tracking-wider text-[10px]">
                  <th className="py-2 pr-4 font-bold">Plan</th>
                  <th className="py-2 pr-4 font-bold">Amount</th>
                  <th className="py-2 pr-4 font-bold">Status</th>
                  <th className="py-2 pr-4 font-bold">Payment / Order Ref</th>
                  <th className="py-2 font-bold">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5F1EA]">
                {payments.map((tx) => {
                  const statusColor =
                    tx.status === 'paid'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : tx.status === 'failed'
                      ? 'bg-red-50 text-red-700 border-red-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200';
                  return (
                    <tr key={tx._id}>
                      <td className="py-2.5 pr-4 font-semibold text-[#171310] capitalize">
                        {tx.plan} Premium
                      </td>
                      <td className="py-2.5 pr-4 font-mono font-bold text-[#171310]">
                        ₹{tx.amountInr}
                      </td>
                      <td className="py-2.5 pr-4">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full border text-[10px] font-bold capitalize ${statusColor}`}
                        >
                          {tx.status}
                        </span>
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-[11px] text-[#6E655B]">
                        {tx.razorpayPaymentId || tx.razorpayOrderId}
                        {tx.status === 'failed' && tx.failureReason
                          ? ` (${tx.failureReason})`
                          : ''}
                      </td>
                      <td className="py-2.5 text-[#6E655B]">
                        {formatDate(tx.paidAt || tx.createdAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
