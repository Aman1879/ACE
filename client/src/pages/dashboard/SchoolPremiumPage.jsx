import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Coins,
  Crown,
  FileText,
  Lock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  cancelSchoolSubscription,
  getSchoolSubscription,
  subscribeSchoolPlan,
} from '../../services/schoolService';
import { useAuth } from '../../context/AuthContext';

export default function SchoolPremiumPage() {
  const { loadUser } = useAuth();
  const [classNumber, setClassNumber] = useState(5);
  const [subscription, setSubscription] = useState({ plan: 'free', isPremium: false });
  const [tokenBalance, setTokenBalance] = useState(0);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actingPlan, setActingPlan] = useState('');

  const loadSubscriptionInfo = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getSchoolSubscription();
      const d = res?.data?.data || {};
      if (d.classNumber) setClassNumber(d.classNumber);
      setSubscription(d.subscription || { plan: 'free', isPremium: false });
      setTokenBalance(d.tokenBalance || 0);
      setPlans(d.plans || []);
    } catch {
      toast.error('Could not load Premium subscription details');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSubscriptionInfo();
  }, [loadSubscriptionInfo]);

  const handleSubscribe = async (planId, paymentMethod = 'instant') => {
    try {
      setActingPlan(`${planId}-${paymentMethod}`);
      const res = await subscribeSchoolPlan({ plan: planId, paymentMethod });
      toast.success(res?.data?.message || 'ACE Premium Activated!');
      await Promise.all([loadSubscriptionInfo(), loadUser()]);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Subscription failed');
    } finally {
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
                    onClick={() => handleSubscribe(p.id, 'instant')}
                    className={`w-full py-3 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                      isCurrent
                        ? 'bg-[#57C76F] text-[#171310]'
                        : 'bg-[#171310] hover:bg-[#2F271F] text-white shadow'
                    }`}
                  >
                    {isCurrent
                      ? `✓ Current Active Plan`
                      : actingPlan === `${p.id}-instant`
                      ? 'Activating...'
                      : 'Subscribe'}
                  </button>

                  {!isCurrent && (
                    <button
                      type="button"
                      disabled={Boolean(actingPlan) || tokenBalance < p.coinCostOption}
                      onClick={() => handleSubscribe(p.id, 'coins')}
                      className="w-full py-2 rounded-xl border border-[#171310]/20 bg-white/60 hover:bg-white text-[11px] font-bold text-[#171310] disabled:opacity-50 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Coins className="w-3.5 h-3.5 text-[#FF6B00]" />
                      <span>
                        Or Unlock with {p.coinCostOption} ACE Coins (You have {tokenBalance})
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
    </div>
  );
}
