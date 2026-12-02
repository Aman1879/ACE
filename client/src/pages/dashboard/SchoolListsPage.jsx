import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Crown,
  ListChecks,
  Lock,
  Play,
  Plus,
  Search,
  Star,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  checkSchoolQuestionAnswer,
  deleteMySchoolList,
  getMySchoolLists,
  getSchoolQuestions,
  getSingleSchoolList,
  toggleSchoolListQuestion,
} from '../../services/schoolService';
import { useAuth } from '../../context/AuthContext';

export default function SchoolListsPage() {
  const { listId = 'favorite' } = useParams();
  const { user, loadUser } = useAuth();

  const [allLists, setAllLists] = useState([]);
  const [activeList, setActiveList] = useState(null);
  const [classProblems, setClassProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('all');

  // Add-question picker modal
  const [showAddPicker, setShowAddPicker] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');

  // Inline Practice Runner inside List
  const [practiceQueue, setPracticeQueue] = useState(null);
  const [qIdx, setQIdx] = useState(0);
  const [submittedAnswer, setSubmittedAnswer] = useState('');
  const [typedInput, setTypedInput] = useState('');
  const [checkResult, setCheckResult] = useState(null);
  const [checking, setChecking] = useState(false);

  const loadListDetails = useCallback(async () => {
    try {
      setLoading(true);
      const [listRes, allRes, qRes] = await Promise.all([
        getSingleSchoolList(listId),
        getMySchoolLists(),
        getSchoolQuestions({ limit: 100 }),
      ]);
      setActiveList(listRes?.data?.data || null);
      setAllLists(allRes?.data?.data?.lists || []);
      setClassProblems(qRes?.data?.data?.questions || []);
    } catch {
      toast.error('Could not load saved list');
    } finally {
      setLoading(false);
    }
  }, [listId]);

  useEffect(() => {
    loadListDetails();
    setPracticeQueue(null);
    setCheckResult(null);
  }, [loadListDetails]);

  const filteredListQuestions = useMemo(() => {
    const qs = activeList?.questions || [];
    return qs.filter((q) => {
      if (difficultyFilter !== 'all' && q.difficulty !== difficultyFilter) return false;
      if (searchQuery.trim()) {
        const needle = searchQuery.trim().toLowerCase();
        if (
          !String(q.problemNumber || '').includes(needle) &&
          !`${q.question} ${q.topic} ${q.subjectKey}`.toLowerCase().includes(needle)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [activeList, difficultyFilter, searchQuery]);

  const handleToggleQuestion = async (questionId) => {
    try {
      const res = await toggleSchoolListQuestion(activeList._id, questionId);
      toast.success(res?.data?.message || 'List updated');
      loadListDetails();
      window.dispatchEvent(new Event('ace-lists-updated'));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update list');
    }
  };

  const handleDeleteList = async () => {
    if (!activeList || activeList.isDefault) return;
    try {
      await deleteMySchoolList(activeList._id);
      toast.success('List deleted');
      window.dispatchEvent(new Event('ace-lists-updated'));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not delete list');
    }
  };

  const startPracticingList = (startQuestion = null) => {
    const unlocked = filteredListQuestions.filter((q) => !q.isLockedForUser);
    if (unlocked.length === 0) {
      return toast.error(
        filteredListQuestions.length > 0
          ? 'Saved questions require ACE Premium to practice.'
          : 'Add at least 1 question to start practicing!'
      );
    }
    if (startQuestion && startQuestion.isLockedForUser) {
      return toast.error('This question requires ACE Premium.');
    }
    const idx = startQuestion
      ? Math.max(0, unlocked.findIndex((q) => q._id === startQuestion._id))
      : 0;
    setPracticeQueue(unlocked);
    setQIdx(idx);
    setCheckResult(null);
    setSubmittedAnswer('');
    setTypedInput('');
  };

  const currentQ = practiceQueue ? practiceQueue[qIdx] : null;

  const handleSubmitPractice = async (ansValue) => {
    if (!currentQ || checkResult || checking) return;
    const ans = String(ansValue ?? '').trim();
    if (!ans) return;
    setSubmittedAnswer(ans);
    try {
      setChecking(true);
      const res = await checkSchoolQuestionAnswer({
        questionId: currentQ._id,
        submittedAnswer: ans,
      });
      const data = res?.data?.data || {};
      setCheckResult(data);
      if (data.earnedCoinsThisSolve > 0) {
        toast.success(
          `+${data.earnedCoinsThisSolve} ACE Coin${data.earnedCoinsThisSolve > 1 ? 's' : ''} earned!`
        );
      }
      loadListDetails();
      loadUser();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error checking answer');
    } finally {
      setChecking(false);
    }
  };

  if (loading && !activeList) {
    return (
      <div className="max-w-6xl mx-auto py-16 text-center text-xs text-[#8E857B]">
        Loading your saved list...
      </div>
    );
  }

  // Inline Practice Runner View for Saved Questions
  if (practiceQueue && currentQ) {
    return (
      <div className="max-w-4xl mx-auto pb-12 space-y-5">
        <div className="bg-white rounded-3xl border border-[#E6DFD3] p-6 sm:p-8 shadow-card space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EFE9DF]">
            <button
              type="button"
              onClick={() => setPracticeQueue(null)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5C544B] hover:text-[#171310] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to {activeList?.title}</span>
            </button>
            <span className="font-mono text-xs font-bold text-[#9F8566]">
              #{currentQ.problemNumber} · {qIdx + 1} / {practiceQueue.length}
            </span>
          </div>

          <h2 className="text-lg sm:text-2xl font-bold text-[#171310]">{currentQ.question}</h2>

          {['fill_blank', 'numerical'].includes(currentQ.questionType) &&
          (!currentQ.options || currentQ.options.length === 0) ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSubmitPractice(typedInput);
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
              {(currentQ.options || []).map((opt) => {
                const picked = submittedAnswer === opt;
                const isRight =
                  checkResult &&
                  String(checkResult.correctAnswer).trim().toLowerCase() ===
                    String(opt).trim().toLowerCase();
                let cls = 'bg-[#FAF7F2]/65 border-[#E6DFD3] hover:border-[#9F8566] text-[#171310]';
                if (checkResult) {
                  if (isRight) cls = 'bg-[#F3FBF3] border-[#57C76F] text-emerald-950 font-bold';
                  else if (picked && !checkResult.isCorrect) cls = 'bg-red-50 border-red-300 text-red-700';
                  else cls = 'bg-gray-50 border-gray-200 text-gray-400';
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={Boolean(checkResult) || checking}
                    onClick={() => handleSubmitPractice(opt)}
                    className={`p-4 rounded-xl border text-sm font-semibold text-left flex items-center justify-between gap-2 cursor-pointer ${cls}`}
                  >
                    <span>{opt}</span>
                    {checkResult && isRight && <CheckCircle2 className="w-4 h-4 text-[#57C76F]" />}
                    {checkResult && picked && !checkResult.isCorrect && (
                      <XCircle className="w-4 h-4 text-red-500" />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {checkResult && (
            <div className="p-5 rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="font-bold text-sm text-[#171310]">
                  {checkResult.isCorrect
                    ? '🎉 Correct Answer!'
                    : `Correct Answer: ${checkResult.correctAnswer}`}
                </p>
                <p className="text-xs text-[#5C544B] mt-1">{checkResult.explanation}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (qIdx + 1 < practiceQueue.length) {
                    setQIdx((i) => i + 1);
                    setCheckResult(null);
                    setSubmittedAnswer('');
                    setTypedInput('');
                  } else {
                    setPracticeQueue(null);
                  }
                }}
                className="btn-primary !py-2.5 !px-5 !text-xs shrink-0"
              >
                {qIdx + 1 < practiceQueue.length ? 'Next Question →' : 'Done'}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  const totalCount = activeList?.totalCount || 0;
  const solvedCount = activeList?.solvedCount || 0;
  const pct = totalCount > 0 ? Math.round((solvedCount / totalCount) * 100) : 0;
  const radius = 44;
  const circ = 2 * Math.PI * radius;
  const dashOffset = circ - (pct / 100) * circ;
  const brk = activeList?.breakdown || {};

  const savedSet = new Set(activeList?.questionIds || []);
  const pickerQuestions = classProblems.filter((q) => {
    if (!pickerSearch.trim()) return true;
    const s = pickerSearch.trim().toLowerCase();
    return (
      String(q.problemNumber || '').includes(s) ||
      `${q.question} ${q.topic} ${q.subjectKey}`.toLowerCase().includes(s)
    );
  });

  // Main List Detail Layout (Mirrors Uploaded Favorite / Best Questions Reference in ACE Theme)
  return (
    <div className="max-w-6xl mx-auto pb-12 space-y-5">
      {/* Switch pills across user's lists */}
      <div className="flex flex-wrap items-center gap-2">
        {allLists.map((l) => {
          const active = activeList?._id === l._id;
          return (
            <Link
              key={l._id}
              to={`/dashboard/lists/${l.slug || l._id}`}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                active
                  ? 'bg-[#171310] text-white shadow-sm'
                  : 'bg-white border border-[#E6DFD3] text-[#5C544B] hover:border-[#9F8566]'
              }`}
            >
              {l.iconType === 'star' ? (
                <Star className="w-3.5 h-3.5 text-[#FFA116] fill-[#FFA116]" />
              ) : (
                <ListChecks className="w-3.5 h-3.5 text-[#9F8566]" />
              )}
              <span>{l.title}</span>
              <span className="text-[10px] opacity-75">({l.totalCount})</span>
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Progress & List Info Card (Mirrors Screenshot Left Panel) */}
        <div className="lg:col-span-4 bg-white rounded-3xl border border-[#E6DFD3] p-6 shadow-card space-y-5 lg:sticky lg:top-20">
          <div className="flex items-start justify-between">
            <div className="w-16 h-16 rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] flex items-center justify-center shadow-sm">
              {activeList?.iconType === 'star' ? (
                <Star className="w-8 h-8 text-[#FFA116] fill-[#FFA116]" />
              ) : activeList?.iconType === 'list' ? (
                <ListChecks className="w-8 h-8 text-[#FF6B00]" />
              ) : (
                <Bookmark className="w-8 h-8 text-[#9F8566]" />
              )}
            </div>
            {!activeList?.isDefault && (
              <button
                type="button"
                onClick={handleDeleteList}
                title="Delete custom list"
                className="p-2 rounded-xl text-[#9B9186] hover:text-red-600 hover:bg-red-50 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-serif text-2xl font-bold text-[#171310]">
                {activeList?.title || 'Favorite'}
              </h1>
              {activeList?.isPrivate && <Lock className="w-3.5 h-3.5 text-[#8E857B]" />}
            </div>
            <p className="text-xs text-[#7A7168] mt-1">
              {user?.name || 'Student'} · Class {activeList?.classNumber} · {totalCount} questions
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => startPracticingList()}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#171310] hover:bg-[#FF6B00] text-white text-xs font-bold shadow transition-colors cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Practice</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAddPicker(true)}
              title="Add questions to this list"
              className="w-9 h-9 rounded-full bg-[#FAF7F2] border border-[#E6DFD3] hover:border-[#9F8566] flex items-center justify-center text-[#171310] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {/* Progress Ring + Easy/Med/Hard Stats */}
          <div className="pt-4 border-t border-[#EFE9DF] space-y-3">
            <span className="text-xs font-bold text-[#171310] block">Progress</span>
            <div className="grid grid-cols-12 gap-3 items-center">
              <div className="col-span-6 bg-[#FAF7F2] rounded-2xl p-3 flex flex-col items-center justify-center border border-[#EFE9DF]">
                <div className="relative w-24 h-24 flex items-center justify-center">
                  <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100">
                    <circle
                      cx="50"
                      cy="50"
                      r={radius}
                      fill="none"
                      stroke="#E6DFD3"
                      strokeWidth="7"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r={radius}
                      fill="none"
                      stroke="#57C76F"
                      strokeWidth="7"
                      strokeLinecap="round"
                      strokeDasharray={circ}
                      strokeDashoffset={dashOffset}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-mono text-lg font-black text-[#171310]">
                      {solvedCount}
                      <span className="text-xs text-[#8E857B]">/{totalCount}</span>
                    </span>
                    <span className="text-[10px] font-bold text-[#2E8F43]">✓ Solved</span>
                  </div>
                </div>
              </div>

              <div className="col-span-6 space-y-2">
                <div className="p-2 rounded-xl bg-[#FAF7F2] border border-[#EFE9DF] text-center">
                  <span className="text-[10px] font-bold text-[#2E8F43] block">Easy</span>
                  <span className="font-mono text-xs font-bold text-[#171310]">
                    {brk.easySolved || 0}/{brk.easyTotal || 0}
                  </span>
                </div>
                <div className="p-2 rounded-xl bg-[#FAF7F2] border border-[#EFE9DF] text-center">
                  <span className="text-[10px] font-bold text-[#D97706] block">Med.</span>
                  <span className="font-mono text-xs font-bold text-[#171310]">
                    {brk.mediumSolved || 0}/{brk.mediumTotal || 0}
                  </span>
                </div>
                <div className="p-2 rounded-xl bg-[#FAF7F2] border border-[#EFE9DF] text-center">
                  <span className="text-[10px] font-bold text-[#DC2626] block">Hard</span>
                  <span className="font-mono text-xs font-bold text-[#171310]">
                    {brk.hardSolved || 0}/{brk.hardTotal || 0}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Questions in List */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-3 rounded-2xl border border-[#E6DFD3] shadow-sm">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-[#9F8566] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search saved questions..."
                className="w-full pl-8 pr-3 py-1.5 rounded-full bg-[#FAF7F2] border border-[#E6DFD3] text-xs focus:outline-none"
              />
            </div>

            <select
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value)}
              className="px-3 py-1.5 rounded-full bg-[#FAF7F2] border border-[#E6DFD3] text-xs font-semibold text-[#5C544B]"
            >
              <option value="all">All Levels</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>

          <div className="bg-white rounded-2xl border border-[#E6DFD3] overflow-hidden shadow-sm">
            {filteredListQuestions.length === 0 ? (
              <div className="py-12 text-center space-y-3">
                <p className="text-sm font-bold text-[#171310]">No questions in {activeList?.title} yet</p>
                <p className="text-xs text-[#7A7168]">
                  Star questions from the Problemset or click + to add questions here.
                </p>
                <button
                  type="button"
                  onClick={() => setShowAddPicker(true)}
                  className="btn-primary !py-2 !px-5 !text-xs"
                >
                  + Add Class {activeList?.classNumber} Problems
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#F3EDE3]">
                {filteredListQuestions.map((q, idx) => {
                  const diffLabel =
                    q.difficulty === 'easy'
                      ? { text: 'Easy', cls: 'text-[#2E8F43]' }
                      : q.difficulty === 'hard'
                      ? { text: 'Hard', cls: 'text-[#DC2626]' }
                      : { text: 'Med.', cls: 'text-[#D97706]' };
                  return (
                    <div
                      key={q._id}
                      onClick={() => startPracticingList(q)}
                      className={`flex items-center justify-between gap-3 px-4 py-3 text-sm cursor-pointer hover:bg-[#FFF5EA] transition-colors ${
                        idx % 2 === 1 ? 'bg-[#FAF7F2]/55' : 'bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {q.isLockedForUser ? (
                          <Lock className="w-4 h-4 text-[#D97706] shrink-0" />
                        ) : q.isSolved ? (
                          <CheckCircle2 className="w-4 h-4 text-[#57C76F] shrink-0" />
                        ) : (
                          <span className="w-2.5 h-2.5 rounded-full bg-[#DFD6C7] shrink-0" />
                        )}
                        <div className="min-w-0">
                          <p className="font-semibold text-[#171310] truncate">
                            <span className="font-mono text-xs text-[#8E857B] mr-1.5">
                              {q.problemNumber}.
                            </span>
                            {q.question}
                          </p>
                          <p className="text-[10px] text-[#8E857B]">
                            {q.subjectKey.toUpperCase()} · {q.topic}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {q.isLockedForUser && (
                          <Link
                            to="/dashboard/premium"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FFF1E6] text-[10px] font-bold text-[#C84B00]"
                          >
                            <Crown className="w-3 h-3" />
                            <span>Premium</span>
                          </Link>
                        )}
                        <span className="hidden sm:inline font-mono text-xs text-[#6E655B]">
                          {q.acceptanceRate ? `${q.acceptanceRate.toFixed(1)}%` : '74.2%'}
                        </span>
                        <span className={`text-xs font-bold ${diffLabel.cls}`}>
                          {diffLabel.text}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleQuestion(q._id);
                          }}
                          title="Remove from list"
                          className="p-1 rounded hover:bg-red-50 text-[#9B9186] hover:text-red-500 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Add Problems Picker Modal */}
      {showAddPicker && (
        <div
          className="fixed inset-0 z-50 bg-[#120E0B]/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowAddPicker(false)}
        >
          <div
            className="bg-white w-full max-w-xl max-h-[82vh] rounded-3xl border border-[#E6DFD3] shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-[#FAF7F2] border-b border-[#EFE9DF] flex items-center justify-between">
              <h3 className="font-serif text-lg font-bold text-[#171310]">
                Add to {activeList?.title}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddPicker(false)}
                className="p-1.5 rounded-lg text-[#7A7168] hover:bg-[#EAE2D6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 border-b border-[#EFE9DF]">
              <input
                type="text"
                value={pickerSearch}
                onChange={(e) => setPickerSearch(e.target.value)}
                placeholder="Search Class problems by # or topic..."
                className="input-field !text-xs"
              />
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-[#F3EDE3]">
              {pickerQuestions.map((q) => {
                const inList = savedSet.has(String(q._id));
                return (
                  <div
                    key={q._id}
                    onClick={() => handleToggleQuestion(q._id)}
                    className="px-5 py-3 flex items-center justify-between gap-3 cursor-pointer hover:bg-[#FAF7F2]"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#171310] truncate">
                        #{q.problemNumber}. {q.question}
                      </p>
                      <p className="text-[10px] text-[#8E857B]">
                        {q.subjectKey.toUpperCase()} · {q.topic} ({q.difficulty})
                      </p>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-[11px] font-bold shrink-0 ${
                        inList
                          ? 'bg-[#F3FBF3] text-[#2E8F43] border border-[#57C76F]/40'
                          : 'bg-[#171310] text-white'
                      }`}
                    >
                      {inList ? '✓ Saved' : '+ Add'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
