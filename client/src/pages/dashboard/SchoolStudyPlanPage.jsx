import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Coins,
  Flame,
  Lock,
  Sparkles,
  Target,
  Trophy,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  checkSchoolQuestionAnswer,
  enrollSchoolStudyPlan,
  getSchoolQuestions,
  getSchoolStudyPlans,
} from '../../services/schoolService';
import { useAuth } from '../../context/AuthContext';
import { normalizeClassNumber } from '../../data/schoolQuestionBank';
import ProgressBar from '../../components/common/ProgressBar';

export default function SchoolStudyPlanPage() {
  const { user, loadUser } = useAuth();
  const [classNumber, setClassNumber] = useState(() =>
    normalizeClassNumber(user?.profile?.grade || user?.grade || '3')
  );
  const [ongoingPlans, setOngoingPlans] = useState([]);
  const [plans, setPlans] = useState([]);
  const [classProblemsMap, setClassProblemsMap] = useState(new Map());
  const [loading, setLoading] = useState(true);

  // Active opened Study Plan + Inline Problem Runner
  const [openedPlan, setOpenedPlan] = useState(null);
  const [activeQuestion, setActiveQuestion] = useState(null);
  const [submittedAnswer, setSubmittedAnswer] = useState('');
  const [typedInput, setTypedInput] = useState('');
  const [checkResult, setCheckResult] = useState(null);
  const [checking, setChecking] = useState(false);

  const loadStudyPlanData = useCallback(async () => {
    try {
      setLoading(true);
      const [planRes, qRes] = await Promise.all([
        getSchoolStudyPlans(),
        getSchoolQuestions({ limit: 100 }),
      ]);
      const pData = planRes?.data?.data || {};
      const qData = qRes?.data?.data || {};
      if (pData.classNumber) setClassNumber(pData.classNumber);
      setOngoingPlans(pData.ongoingPlans || []);
      setPlans(pData.plans || []);

      const qMap = new Map();
      (qData.questions || []).forEach((q) => qMap.set(String(q._id), q));
      setClassProblemsMap(qMap);
    } catch {
      toast.error('Could not load Study Plans');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStudyPlanData();
  }, [loadStudyPlanData]);

  const handleOpenPlan = async (plan) => {
    try {
      if (!plan.isEnrolled) {
        await enrollSchoolStudyPlan(plan.planId);
        toast.success(`Joined "${plan.title}"!`);
      }
      setOpenedPlan(plan);
      setActiveQuestion(null);
      setCheckResult(null);
      loadStudyPlanData();
    } catch {
      setOpenedPlan(plan);
    }
  };

  const handleSolvePlanQuestion = (q) => {
    setActiveQuestion(q);
    setCheckResult(null);
    setSubmittedAnswer('');
    setTypedInput('');
  };

  const handleCheckAnswer = async (ansValue) => {
    if (!activeQuestion || checking || checkResult) return;
    const ans = String(ansValue ?? '').trim();
    if (!ans) return;
    setSubmittedAnswer(ans);
    try {
      setChecking(true);
      const res = await checkSchoolQuestionAnswer({
        questionId: activeQuestion._id,
        submittedAnswer: ans,
      });
      const data = res?.data?.data || {};
      setCheckResult(data);
      if (data.earnedCoinsThisSolve > 0) {
        toast.success(
          `+${data.earnedCoinsThisSolve} ACE Coin${data.earnedCoinsThisSolve > 1 ? 's' : ''} earned!`
        );
      }
      if (Array.isArray(data.newlyAwarded) && data.newlyAwarded.length > 0) {
        data.newlyAwarded.forEach((r) => toast.success(`${r.title} · +${r.coins} ACE Coins!`));
      }
      loadStudyPlanData();
      loadUser();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error checking answer');
    } finally {
      setChecking(false);
    }
  };

  const planQuestions = openedPlan
    ? (openedPlan.questionIds || [])
        .map((id) => classProblemsMap.get(String(id)))
        .filter(Boolean)
    : [];

  if (loading && plans.length === 0) {
    return (
      <div className="max-w-6xl mx-auto py-16 text-center text-sm text-[#8E857B]">
        Loading Class {classNumber} Study Plans...
      </div>
    );
  }

  // Interactive Question Runner inside Study Plan
  if (openedPlan && activeQuestion) {
    const curIdx = planQuestions.findIndex((q) => String(q._id) === String(activeQuestion._id));
    const nextQ = curIdx >= 0 && curIdx + 1 < planQuestions.length ? planQuestions[curIdx + 1] : null;
    return (
      <div className="max-w-4xl mx-auto pb-12 space-y-5">
        <div className="bg-white rounded-3xl border border-[#E6DFD3] p-6 sm:p-8 shadow-card space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EFE9DF]">
            <button
              type="button"
              onClick={() => setActiveQuestion(null)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5C544B] hover:text-[#171310] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to {openedPlan.title}</span>
            </button>

            <div className="flex items-center gap-2 text-xs">
              <span className="px-2.5 py-1 rounded-full bg-[#171310] text-white font-mono font-bold">
                Problem #{activeQuestion.problemNumber}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-[#FAF3E8] border border-[#E1C29B] text-[#8A6E4E] font-bold capitalize">
                {activeQuestion.difficulty} ·{' '}
                {activeQuestion.difficulty === 'hard'
                  ? '+3🪙'
                  : activeQuestion.difficulty === 'easy'
                  ? '+1🪙'
                  : '+2🪙'}
              </span>
            </div>
          </div>

          <h2 className="text-lg sm:text-2xl font-bold text-[#171310] leading-snug">
            {activeQuestion.question}
          </h2>

          {['fill_blank', 'numerical'].includes(activeQuestion.questionType) &&
          (!activeQuestion.options || activeQuestion.options.length === 0) ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleCheckAnswer(typedInput);
              }}
              className="flex flex-col sm:flex-row gap-3 max-w-md"
            >
              <input
                type="text"
                disabled={Boolean(checkResult)}
                value={typedInput}
                onChange={(e) => setTypedInput(e.target.value)}
                placeholder="Type your answer..."
                className="input-field font-mono font-bold"
              />
              {!checkResult && (
                <button
                  type="submit"
                  disabled={checking || !typedInput.trim()}
                  className="btn-primary !px-6 !py-2.5 text-xs"
                >
                  {checking ? 'Checking...' : 'Check'}
                </button>
              )}
            </form>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(activeQuestion.options || []).map((opt) => {
                const picked = submittedAnswer === opt;
                const isCorrectOpt =
                  checkResult &&
                  String(checkResult.correctAnswer).trim().toLowerCase() ===
                    String(opt).trim().toLowerCase();
                let style =
                  'bg-[#FAF7F2]/65 border-[#E6DFD3] hover:border-[#9F8566] text-[#171310]';
                if (checkResult) {
                  if (isCorrectOpt) style = 'bg-[#F3FBF3] border-[#57C76F] text-emerald-950 font-bold';
                  else if (picked && !checkResult.isCorrect) style = 'bg-red-50 border-red-300 text-red-700';
                  else style = 'bg-gray-50 border-gray-200 text-gray-400';
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={Boolean(checkResult) || checking}
                    onClick={() => handleCheckAnswer(opt)}
                    className={`p-4 rounded-xl border text-sm font-semibold text-left transition-all flex items-center justify-between gap-2 cursor-pointer ${style}`}
                  >
                    <span>{opt}</span>
                    {checkResult && isCorrectOpt && <CheckCircle2 className="w-4 h-4 text-[#57C76F]" />}
                    {checkResult && picked && !checkResult.isCorrect && (
                      <XCircle className="w-4 h-4 text-red-500" />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {checkResult && (
            <div
              className={`p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                checkResult.isCorrect
                  ? 'bg-[#F3FBF3] border-[#57C76F]/50 text-emerald-950'
                  : 'bg-amber-50 border-amber-200 text-amber-950'
              }`}
            >
              <div>
                <p className="font-bold text-sm">
                  {checkResult.isCorrect
                    ? `🎉 Correct! ${
                        checkResult.earnedCoinsThisSolve > 0
                          ? `+${checkResult.earnedCoinsThisSolve} ACE Coin${
                              checkResult.earnedCoinsThisSolve > 1 ? 's' : ''
                            }`
                          : 'Already solved earlier'
                      }`
                    : `Correct Answer: ${checkResult.correctAnswer}`}
                </p>
                <p className="text-xs sm:text-sm mt-1 opacity-90">{checkResult.explanation}</p>
              </div>
              <button
                type="button"
                onClick={() => (nextQ ? handleSolvePlanQuestion(nextQ) : setActiveQuestion(null))}
                className="btn-primary !py-2.5 !px-5 !text-xs shrink-0"
              >
                {nextQ ? 'Next Plan Problem →' : 'Back to Checklist'}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Opened Study Plan Checklist View
  if (openedPlan) {
    const solvedCount = planQuestions.filter((q) => q.isSolved).length;
    return (
      <div className="max-w-5xl mx-auto pb-12 space-y-5">
        <div className="bg-white rounded-3xl border border-[#E6DFD3] p-6 shadow-card space-y-4">
          <button
            type="button"
            onClick={() => setOpenedPlan(null)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5C544B] hover:text-[#171310] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to All Study Plans</span>
          </button>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#9F8566]">
                Class {classNumber} · {openedPlan.badge}
              </span>
              <h1 className="font-serif text-2xl font-bold text-[#171310] mt-0.5">
                {openedPlan.title}
              </h1>
              <p className="text-xs text-[#6E655B] mt-1">{openedPlan.subtitle}</p>
            </div>

            <div className="px-4 py-2.5 rounded-2xl bg-[#F3FBF3] border border-[#57C76F]/40 text-right shrink-0">
              <span className="text-[10px] font-bold uppercase text-[#2E8F43] block">
                Plan Progress
              </span>
              <span className="font-mono text-lg font-black text-[#171310]">
                {solvedCount} / {planQuestions.length}
              </span>
            </div>
          </div>

          <ProgressBar
            value={solvedCount}
            max={Math.max(1, planQuestions.length)}
            color="#57C76F"
          />
        </div>

        <div className="bg-white rounded-2xl border border-[#E6DFD3] overflow-hidden shadow-sm divide-y divide-[#F3EDE3]">
          {planQuestions.map((q, idx) => {
            const coinTag =
              q.difficulty === 'hard' ? '+3🪙' : q.difficulty === 'easy' ? '+1🪙' : '+2🪙';
            const diffColor =
              q.difficulty === 'hard'
                ? 'text-[#DC2626]'
                : q.difficulty === 'easy'
                ? 'text-[#2E8F43]'
                : 'text-[#D97706]';
            return (
              <div
                key={q._id}
                onClick={() => handleSolvePlanQuestion(q)}
                className={`flex items-center justify-between gap-3 px-5 py-3.5 cursor-pointer hover:bg-[#FFF5EA] transition-colors ${
                  idx % 2 === 1 ? 'bg-[#FAF7F2]/55' : 'bg-white'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {q.isSolved ? (
                    <CheckCircle2 className="w-4 h-4 text-[#57C76F] shrink-0" />
                  ) : (
                    <span className="w-2.5 h-2.5 rounded-full bg-[#DFD6C7] shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#171310] truncate">
                      <span className="font-mono text-xs text-[#8E857B] mr-1.5">
                        #{q.problemNumber}.
                      </span>
                      {q.question}
                    </p>
                    <p className="text-[10px] text-[#8E857B]">
                      {q.subjectKey.toUpperCase()} · {q.topic}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className={`text-xs font-bold capitalize ${diffColor}`}>
                    {q.difficulty}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#FAF3E8] border border-[#E6D7C3] text-[10px] font-bold text-[#9F8566]">
                    {coinTag}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const featuredPlans = plans.filter((p) => p.section === 'featured');
  const challengePlans = plans.filter((p) => p.section === 'challenge');
  const sprintPlans = plans.filter((p) => p.section === 'sprint');

  // Main Study Plan Lobby (Matches Uploaded Study Plan Reference in ACE Warm Palette)
  return (
    <div className="max-w-6xl mx-auto pb-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#171310]">
            Study Plan
          </h1>
          <p className="text-xs sm:text-sm text-[#6E655B] mt-0.5">
            Structured Class {classNumber} NCERT/CBSE tracks with live problem progress tracking.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#E6DFD3] text-xs font-bold text-[#171310] shadow-sm self-start">
          <Lock className="w-3.5 h-3.5 text-[#57C76F]" />
          <span>Class {classNumber} Locked Plans</span>
        </span>
      </div>

      {/* Ongoing Section (Mirrors Screenshot Ongoing Row) */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-[#171310]">Ongoing</h2>
        {ongoingPlans.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E6DFD3] p-5 text-xs text-[#7A7168]">
            Pick any Featured Study Plan below to start tracking your Class {classNumber} streak &amp; completion!
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {ongoingPlans.map((plan) => (
              <div
                key={plan.planId}
                onClick={() => handleOpenPlan(plan)}
                className="bg-white rounded-2xl border border-[#E6DFD3] hover:border-[#9F8566] p-4 shadow-sm hover:shadow-md transition-all cursor-pointer flex items-center gap-4"
              >
                <div
                  className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${plan.themeGradient} text-white flex items-center justify-center shrink-0 font-mono text-xs font-extrabold shadow-sm`}
                >
                  C{classNumber}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-bold text-[#171310] truncate">{plan.title}</h3>
                  <div className="mt-2">
                    <ProgressBar
                      value={plan.solvedCount}
                      max={Math.max(1, plan.totalQuestions)}
                      color="#57C76F"
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#8E857B] mt-1 font-semibold">
                    <span>Total Progress</span>
                    <span className="font-mono text-[#171310] font-bold">
                      {plan.solvedCount} / {plan.totalQuestions}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Featured Section (Mirrors 4 Big Gradient Square Cards in ACE Theme) */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-[#171310]">Featured</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {featuredPlans.map((plan) => (
            <div
              key={plan.planId}
              onClick={() => handleOpenPlan(plan)}
              className={`rounded-3xl p-6 bg-gradient-to-br ${plan.themeGradient} text-white shadow-md hover:-translate-y-1 transition-all cursor-pointer flex flex-col justify-between min-h-[210px] relative overflow-hidden group`}
            >
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/15 text-[10px] font-bold uppercase tracking-wider mb-3">
                  {plan.badge}
                </span>
                <h3 className="font-serif text-xl font-bold leading-snug">{plan.title}</h3>
                <p className="text-xs text-white/80 mt-1.5 leading-relaxed">{plan.subtitle}</p>
              </div>

              <div className="flex items-center justify-between pt-4 mt-4 border-t border-white/15">
                <span className="text-xs font-mono font-bold text-white/90">
                  {plan.solvedCount}/{plan.totalQuestions} Solved
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-bold bg-white/15 group-hover:bg-[#FF6B00] px-3 py-1 rounded-full transition-colors">
                  <span>Open</span>
                  <ArrowRight className="w-3 h-3" />
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 30 Days Challenge Section */}
      {challengePlans.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-bold text-[#171310]">30 Days Challenge</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {challengePlans.map((plan) => (
              <div
                key={plan.planId}
                onClick={() => handleOpenPlan(plan)}
                className="bg-white rounded-2xl border border-[#E6DFD3] hover:border-[#9F8566] p-4 shadow-sm hover:shadow-md transition-all cursor-pointer flex items-center gap-4"
              >
                <div
                  className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${plan.themeGradient} text-white flex items-center justify-center shrink-0`}
                >
                  <Flame className="w-6 h-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#171310] truncate">{plan.title}</h3>
                    {plan.isEnrolled && (
                      <span className="px-2 py-0.5 rounded bg-[#E0F2FE] text-[#0369A1] text-[10px] font-bold shrink-0">
                        Ongoing
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#6E655B] mt-0.5">{plan.subtitle}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Cracking Class Syllabus Sprints Section */}
      {sprintPlans.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-bold text-[#171310]">
            Mastering Class {classNumber} Syllabus
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {sprintPlans.map((plan) => (
              <div
                key={plan.planId}
                onClick={() => handleOpenPlan(plan)}
                className="bg-white rounded-2xl border border-[#E6DFD3] hover:border-[#9F8566] p-4 shadow-sm hover:shadow-md transition-all cursor-pointer flex items-center gap-4"
              >
                <div
                  className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${plan.themeGradient} text-[#D8B692] flex items-center justify-center shrink-0`}
                >
                  <Trophy className="w-6 h-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#171310] truncate">{plan.title}</h3>
                    <span className="text-[10px] font-mono font-bold text-[#9F8566]">
                      {plan.solvedCount}/{plan.totalQuestions}
                    </span>
                  </div>
                  <p className="text-xs text-[#6E655B] mt-0.5">{plan.subtitle}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
