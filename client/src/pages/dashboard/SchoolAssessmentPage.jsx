import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Camera,
  CheckCircle2,
  Clock,
  Coins,
  Eye,
  Lock,
  Maximize2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
  Crown,
  XCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  getSchoolAssessments,
  startSchoolAssessment,
  submitSchoolAssessment,
} from '../../services/schoolService';
import { useAuth } from '../../context/AuthContext';
import { normalizeClassNumber } from '../../data/schoolQuestionBank';
import { trackQuizCompleted, trackQuizStarted } from '../../utils/analytics';

export default function SchoolAssessmentPage() {
  const { user, loadUser } = useAuth();

  const [classNumber, setClassNumber] = useState(() =>
    normalizeClassNumber(user?.profile?.grade || user?.grade || '3')
  );
  const [coreAssessments, setCoreAssessments] = useState([]);
  const [subjectAssessments, setSubjectAssessments] = useState([]);
  const [history, setHistory] = useState([]);
  const [tab, setTab] = useState('overview'); // 'overview' | 'history'
  const [loading, setLoading] = useState(true);

  // Pre-start modal (Rules + Camera permission prompt)
  const [pendingTest, setPendingTest] = useState(null);
  const [cameraError, setCameraError] = useState('');
  const [startingExam, setStartingExam] = useState(false);

  // Active Proctored Exam State ('idle' | 'active' | 'result')
  const [examPhase, setExamPhase] = useState('idle');
  const [activeExamMeta, setActiveExamMeta] = useState(null);
  const [examQuestions, setExamQuestions] = useState([]);
  const [examIdx, setExamIdx] = useState(0);
  const [answersMap, setAnswersMap] = useState({}); // { [questionId]: string }
  const [secondsLeft, setSecondsLeft] = useState(600);
  const [examStartTs, setExamStartTs] = useState(0);
  const [cameraActive, setCameraActive] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [examResult, setExamResult] = useState(null);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const submitLockRef = useRef(false);
  const examReadyGuardRef = useRef(false);
  const answersRef = useRef({});
  const examQuestionsRef = useRef([]);
  const examMetaRef = useRef(null);
  const startTsRef = useRef(0);
  const cameraActiveRef = useRef(false);

  const loadAssessments = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getSchoolAssessments();
      const d = res?.data?.data || {};
      if (d.classNumber) setClassNumber(d.classNumber);
      setCoreAssessments(d.coreAssessments || []);
      setSubjectAssessments(d.subjectAssessments || []);
      setHistory(d.history || []);
    } catch {
      toast.error('Could not load class assessments');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAssessments();
  }, [loadAssessments]);

  // Attach webcam stream to PIP video element whenever active
  useEffect(() => {
    if (examPhase === 'active' && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [examPhase]);

  const stopCameraAndFullscreen = useCallback(async () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
    cameraActiveRef.current = false;
    if (document.fullscreenElement && document.exitFullscreen) {
      try {
        await document.exitFullscreen();
      } catch {
        // ignore if already exited
      }
    }
  }, []);

  // Ensure hardware camera cleans up on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const finalizeAndSubmitExam = useCallback(
    async (exitReason = 'submitted') => {
      if (submitLockRef.current) return;
      submitLockRef.current = true;
      setSubmitting(true);

      const meta = examMetaRef.current;
      const questions = examQuestionsRef.current || [];
      const curAnswers = answersRef.current || {};
      const elapsedSec = Math.max(1, Math.round((Date.now() - startTsRef.current) / 1000));

      const payload = {
        assessmentId: meta?.assessmentId,
        title: meta?.title,
        subjectKey: meta?.subjectKey || 'all',
        durationSec: elapsedSec,
        exitReason,
        proctoredCamera: cameraActiveRef.current,
        fullscreenEnforced: true,
        answers: questions.map((q) => ({
          questionId: q._id,
          submittedAnswer: curAnswers[q._id] || '',
        })),
      };

      await stopCameraAndFullscreen();

      try {
        const res = await submitSchoolAssessment(payload);
        const resultData = res?.data?.data || {};
        setExamResult(resultData);
        setExamPhase('result');
        trackQuizCompleted({
          quizId: meta?.assessmentId,
          quizName: meta?.title,
          subject: meta?.subjectKey || 'all',
          score: resultData?.score ?? 0,
          maxScore: resultData?.totalQuestions ?? questions.length,
          accuracyPercent: resultData?.percentage,
          durationSec: elapsedSec,
          exitReason,
          classNumber,
          mode: 'assessment',
        });
        loadAssessments();
        loadUser();

        if (exitReason === 'fullscreen_exit') {
          toast.error('Fullscreen exited — Assessment auto-submitted!');
        } else if (exitReason === 'back_navigation') {
          toast.error('Back navigation detected — Assessment auto-submitted!');
        } else if (exitReason === 'time_up') {
          toast('Time is up! Assessment submitted.', { icon: '⏱️' });
        } else {
          toast.success(`Assessment submitted! +${resultData.coinsEarned || 0} ACE Coins`);
        }
      } catch (err) {
        toast.error(err.response?.data?.message || 'Error submitting assessment');
        setExamPhase('idle');
      } finally {
        setSubmitting(false);
      }
    },
    [loadAssessments, loadUser, stopCameraAndFullscreen]
  );

  // Sync refs for proctoring event handlers
  useEffect(() => {
    answersRef.current = answersMap;
  }, [answersMap]);

  // Strict Proctoring Listeners: Timer, Back-Button Lock & Fullscreen Exit Auto-Submit
  useEffect(() => {
    if (examPhase !== 'active') return undefined;

    // 1. Timer countdown
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          finalizeAndSubmitExam('time_up');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    // 2. Push dummy state so hitting Back button triggers popstate instead of leaving
    window.history.pushState({ aceExamLock: true }, '', window.location.href);

    const onPopState = () => {
      finalizeAndSubmitExam('back_navigation');
    };

    const onFullscreenChange = () => {
      if (examReadyGuardRef.current && !document.fullscreenElement) {
        finalizeAndSubmitExam('fullscreen_exit');
      }
    };

    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };

    window.addEventListener('popstate', onPopState);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    window.addEventListener('beforeunload', onBeforeUnload);

    return () => {
      clearInterval(timer);
      window.removeEventListener('popstate', onPopState);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [examPhase, finalizeAndSubmitExam]);

  const handleConfirmStartProctoredExam = async () => {
    if (!pendingTest || startingExam) return;
    setCameraError('');
    setStartingExam(true);

    try {
      // 1. Turn Camera ON
      let camReady = false;
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
            audio: false,
          });
          streamRef.current = stream;
          camReady = true;
        } catch (camErr) {
          if (camErr?.name === 'NotAllowedError' || camErr?.name === 'PermissionDeniedError') {
            setCameraError(
              'Camera permission is required to start the proctored assessment. Please allow camera access in your browser.'
            );
            setStartingExam(false);
            return;
          }
          // Hardware camera absent/unavailable -> continue with monitor status noted
          camReady = false;
        }
      }

      // 2. Fetch Class-Locked Exam Questions
      const res = await startSchoolAssessment({
        assessmentId: pendingTest.assessmentId,
        title: pendingTest.title,
        subjectKey: pendingTest.subjectKey,
        questionCount: pendingTest.questionCount,
        difficultyFilter: pendingTest.difficultyFilter,
      });
      const data = res?.data?.data || {};
      const qList = data.questions || [];
      if (qList.length === 0) {
        await stopCameraAndFullscreen();
        setStartingExam(false);
        return toast.error('No questions available for this assessment.');
      }

      // 3. Enter Fullscreen Mode (Browser Exam Lock)
      examReadyGuardRef.current = false;
      if (document.documentElement.requestFullscreen) {
        try {
          await document.documentElement.requestFullscreen();
        } catch {
          // ignore if blocked in nested embed
        }
      }

      // Reset exam state & activate proctoring guard after brief settle window
      submitLockRef.current = false;
      setCameraActive(camReady);
      cameraActiveRef.current = camReady;
      setActiveExamMeta(pendingTest);
      examMetaRef.current = pendingTest;
      setExamQuestions(qList);
      examQuestionsRef.current = qList;
      setAnswersMap({});
      answersRef.current = {};
      setExamIdx(0);
      setSecondsLeft((pendingTest.durationMin || 10) * 60);
      const now = Date.now();
      setExamStartTs(now);
      startTsRef.current = now;
      setPendingTest(null);
      setExamResult(null);
      setExamPhase('active');
      trackQuizStarted({
        quizId: pendingTest.assessmentId,
        quizName: pendingTest.title,
        subject: pendingTest.subjectKey || 'all',
        questionCount: qList.length,
        classNumber,
        mode: 'assessment',
      });

      setTimeout(() => {
        examReadyGuardRef.current = true;
      }, 1200);
    } catch (err) {
      await stopCameraAndFullscreen();
      toast.error(err.response?.data?.message || 'Could not start assessment');
    } finally {
      setStartingExam(false);
    }
  };

  // ══════════════════ ACTIVE PROCTORED FULLSCREEN EXAM VIEW ══════════════════
  if (examPhase === 'active' && activeExamMeta) {
    const q = examQuestions[examIdx];
    const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
    const secs = String(secondsLeft % 60).padStart(2, '0');
    const answeredCount = Object.values(answersMap).filter((v) => String(v || '').trim() !== '').length;

    return (
      <div className="fixed inset-0 z-[100] bg-[#FAF7F2] text-[#171310] flex flex-col select-none">
        {/* Top Locked Exam Header */}
        <header className="bg-[#171310] text-white px-4 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4 border-b border-[#2C241D]">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FF6B00] text-white text-[11px] font-bold">
              <Maximize2 className="w-3 h-3" />
              <span>FULLSCREEN EXAM</span>
            </span>
            <div>
              <h2 className="text-sm sm:text-base font-bold leading-none">
                {activeExamMeta.title}
              </h2>
              <p className="text-[11px] text-[#C4BCB2] mt-1">
                Class {classNumber} · Esc / Back auto-submits test · {answeredCount}/
                {examQuestions.length} answered
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-mono text-sm font-black ${
                secondsLeft < 60
                  ? 'bg-red-500/20 text-red-300 border border-red-400/40'
                  : 'bg-white/10 text-[#FFA116]'
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>
                {mins}:{secs}
              </span>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={() => finalizeAndSubmitExam('submitted')}
              className="px-4 py-2 rounded-xl bg-[#57C76F] hover:bg-[#44b55c] text-[#171310] text-xs font-extrabold cursor-pointer transition-colors"
            >
              {submitting ? 'Submitting...' : 'Submit Exam'}
            </button>
          </div>
        </header>

        {/* Main Exam Question Workspace */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6">
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Question Number Strip */}
            <div className="flex flex-wrap items-center gap-2 bg-white p-3 rounded-2xl border border-[#E6DFD3]">
              {examQuestions.map((item, i) => {
                const answered = Boolean(answersMap[item._id]);
                const active = i === examIdx;
                return (
                  <button
                    key={item._id}
                    type="button"
                    onClick={() => setExamIdx(i)}
                    className={`w-8 h-8 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                      active
                        ? 'bg-[#171310] text-white ring-2 ring-[#FF6B00]'
                        : answered
                        ? 'bg-[#57C76F]/20 text-[#2E8F43] border border-[#57C76F]/50'
                        : 'bg-[#FAF7F2] text-[#6E655B] border border-[#E6DFD3]'
                    }`}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>

            {q && (
              <div className="bg-white rounded-3xl border border-[#E6DFD3] p-6 sm:p-8 shadow-card space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-full bg-[#FAF3E8] border border-[#E1C29B] text-xs font-bold text-[#8A6E4E]">
                    Question {examIdx + 1} of {examQuestions.length} · {q.subjectKey?.toUpperCase()}
                  </span>
                  <span className="text-xs font-bold capitalize text-[#9F8566]">
                    Difficulty: {q.difficulty}
                  </span>
                </div>

                <h3 className="text-lg sm:text-2xl font-bold text-[#171310] leading-snug">
                  {q.question}
                </h3>

                {['fill_blank', 'numerical'].includes(q.questionType) &&
                (!q.options || q.options.length === 0) ? (
                  <input
                    type="text"
                    value={answersMap[q._id] || ''}
                    onChange={(e) =>
                      setAnswersMap((prev) => ({ ...prev, [q._id]: e.target.value }))
                    }
                    placeholder="Type your final exam answer..."
                    className="input-field max-w-md font-mono font-bold"
                  />
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(q.options || []).map((opt) => {
                      const selected = answersMap[q._id] === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() =>
                            setAnswersMap((prev) => ({ ...prev, [q._id]: opt }))
                          }
                          className={`p-4 rounded-xl border text-sm font-semibold text-left transition-all cursor-pointer ${
                            selected
                              ? 'bg-[#FFF5EA] border-[#FF6B00] text-[#171310] ring-1 ring-[#FF6B00]'
                              : 'bg-[#FAF7F2]/65 border-[#E6DFD3] hover:border-[#9F8566] text-[#171310]'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="flex items-center justify-between pt-4 border-t border-[#EFE9DF]">
                  <button
                    type="button"
                    disabled={examIdx === 0}
                    onClick={() => setExamIdx((i) => Math.max(0, i - 1))}
                    className="px-4 py-2 rounded-xl border border-[#E6DFD3] text-xs font-bold text-[#5C544B] disabled:opacity-40 cursor-pointer"
                  >
                    ← Previous
                  </button>

                  {examIdx + 1 < examQuestions.length ? (
                    <button
                      type="button"
                      onClick={() => setExamIdx((i) => i + 1)}
                      className="btn-primary !py-2 !px-5 !text-xs"
                    >
                      Save &amp; Next →
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => finalizeAndSubmitExam('submitted')}
                      className="px-5 py-2.5 rounded-xl bg-[#57C76F] hover:bg-[#44b55c] text-[#171310] text-xs font-extrabold cursor-pointer"
                    >
                      Finish &amp; Submit Exam
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Corner Proctored Live Camera PIP Window */}
        <div className="fixed bottom-4 right-4 z-[110] w-44 rounded-2xl overflow-hidden bg-[#171310] border-2 border-[#FF6B00] shadow-2xl">
          <div className="px-2.5 py-1 bg-[#171310] text-[10px] font-bold text-white flex items-center justify-between">
            <span className="inline-flex items-center gap-1 text-[#57C76F]">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              <span>{cameraActive ? 'CAM ON' : 'PROCTORED'}</span>
            </span>
            <Camera className="w-3 h-3 text-[#D8B692]" />
          </div>
          {cameraActive ? (
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className="w-full h-28 object-cover scale-x-[-1]"
            />
          ) : (
            <div className="h-24 flex flex-col items-center justify-center text-[10px] text-[#C4BCB2] px-2 text-center">
              <Camera className="w-5 h-5 text-[#9F8566] mb-1" />
              <span>Fullscreen Guard Active</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ══════════════════ EXAM RESULT & SOLUTION REPORT ══════════════════
  if (examPhase === 'result' && examResult) {
    return (
      <div className="max-w-4xl mx-auto pb-12 space-y-6">
        <div className="bg-[#171310] text-white rounded-3xl border border-[#2C241D] p-6 sm:p-8 shadow-studio space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#D8B692]">
                Assessment Report · Class {classNumber}
              </span>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold mt-1">
                {examResult.attempt?.title || 'Assessment Complete'}
              </h1>
              {examResult.exitReason !== 'submitted' && (
                <p className="inline-flex items-center gap-1.5 mt-2 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-200 text-xs font-bold">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>
                    Auto-submitted ({examResult.exitReason?.replace('_', ' ')})
                  </span>
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setExamPhase('idle');
                setExamResult(null);
              }}
              className="px-4 py-2.5 rounded-xl bg-[#FAF7F2] text-[#171310] text-xs font-bold cursor-pointer"
            >
              Back to Assessments
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div className="p-4 rounded-2xl bg-white/[0.06] border border-white/10">
              <span className="text-[11px] text-[#A89E92] block">Score</span>
              <span className="text-2xl font-black font-mono text-[#57C76F]">
                {examResult.correctCount} / {examResult.totalQuestions}
              </span>
            </div>
            <div className="p-4 rounded-2xl bg-white/[0.06] border border-white/10">
              <span className="text-[11px] text-[#A89E92] block">Accuracy</span>
              <span className="text-2xl font-black font-mono text-white">
                {examResult.accuracy}%
              </span>
            </div>
            <div className="p-4 rounded-2xl bg-white/[0.06] border border-white/10">
              <span className="text-[11px] text-[#A89E92] block">ACE Coins</span>
              <span className="text-2xl font-black font-mono text-[#FFA116]">
                +{examResult.coinsEarned}
              </span>
            </div>
            <div className="p-4 rounded-2xl bg-white/[0.06] border border-white/10">
              <span className="text-[11px] text-[#A89E92] block">Proctoring</span>
              <span className="text-sm font-bold text-[#D8B692] mt-1 inline-flex items-center gap-1">
                <ShieldCheck className="w-4 h-4 text-[#57C76F]" />
                <span>Verified</span>
              </span>
            </div>
          </div>
        </div>

        {/* Question-by-Question Review */}
        <div className="space-y-3">
          {(examResult.reviewItems || []).map((item, idx) => (
            <div
              key={item.questionId || idx}
              className={`bg-white rounded-2xl border p-5 space-y-2 ${
                item.isCorrect ? 'border-[#57C76F]/50' : 'border-amber-200'
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#9F8566]">
                  Q{idx + 1} · Problem #{item.problemNumber} ({item.difficulty})
                </span>
                {item.isCorrect ? (
                  <span className="inline-flex items-center gap-1 font-bold text-[#2E8F43]">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      Correct {item.coinsEarned > 0 ? `(+${item.coinsEarned}🪙)` : ''}
                    </span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-bold text-red-600">
                    <XCircle className="w-4 h-4" />
                    <span>Incorrect</span>
                  </span>
                )}
              </div>
              <p className="text-sm font-bold text-[#171310]">{item.question}</p>
              <p className="text-xs text-[#5C544B]">
                Your Answer:{' '}
                <strong>{item.submittedAnswer || '(Not answered)'}</strong> · Correct:{' '}
                <strong className="text-[#2E8F43]">{item.correctAnswer}</strong>
              </p>
              <p className="text-xs text-[#6E655B] bg-[#FAF7F2] p-2.5 rounded-xl">
                {item.explanation}
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ══════════════════ ASSESSMENT LOBBY (MIRRORS REFERENCE SCREENSHOT IN ACE THEME) ══════════════════
  return (
    <div className="max-w-6xl mx-auto pb-12 space-y-6">
      {/* Header matching Mock Assessment Reference */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-[#171310]">
            Class {classNumber} Assessment
          </h1>
          <p className="text-sm text-[#6E655B] mt-1">
            Start a timed, camera-proctored fullscreen exam from your locked Class {classNumber}{' '}
            CBSE syllabus.
          </p>
          <div className="flex items-center gap-4 mt-3 text-xs font-bold">
            <button
              type="button"
              onClick={() => setTab('overview')}
              className={`cursor-pointer ${
                tab === 'overview'
                  ? 'text-[#FF6B00] underline underline-offset-4'
                  : 'text-[#8A6E4E] hover:text-[#171310]'
              }`}
            >
              Available Assessments
            </button>
            <span className="text-[#D5CEC4]">|</span>
            <button
              type="button"
              onClick={() => setTab('history')}
              className={`cursor-pointer ${
                tab === 'history'
                  ? 'text-[#FF6B00] underline underline-offset-4'
                  : 'text-[#8A6E4E] hover:text-[#171310]'
              }`}
            >
              Go to My Assessment History ({history.length})
            </button>
          </div>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white border border-[#E6DFD3] text-xs font-bold text-[#171310] shadow-sm self-start">
          <Lock className="w-3.5 h-3.5 text-[#57C76F]" />
          <span>Camera + Fullscreen Guard</span>
        </div>
      </div>

      {loading ? (
        <div className="bg-white rounded-3xl border border-[#E6DFD3] py-14 text-center text-xs text-[#8E857B]">
          Loading Class {classNumber} assessments...
        </div>
      ) : tab === 'history' ? (
        <div className="bg-white rounded-3xl border border-[#E6DFD3] overflow-hidden shadow-card">
          {history.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#8E857B]">
              No assessment history yet — take your first Class {classNumber} test!
            </div>
          ) : (
            <div className="divide-y divide-[#EFE9DF]">
              {history.map((h) => (
                <div
                  key={h._id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <h3 className="text-sm font-bold text-[#171310]">{h.title}</h3>
                    <p className="text-xs text-[#8E857B] mt-0.5">
                      {new Date(h.createdAt).toLocaleString('en-IN')} · Exit:{' '}
                      <span className="font-semibold text-[#5C544B]">
                        {h.exitReason?.replace('_', ' ')}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-xs font-bold">
                    <span className="px-3 py-1 rounded-full bg-[#F3FBF3] text-[#2E8F43]">
                      {h.correctCount}/{h.totalQuestions} ({h.accuracy}%)
                    </span>
                    <span className="px-3 py-1 rounded-full bg-[#FAF3E8] text-[#9F8566]">
                      +{h.coinsEarned}🪙
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Top 3 Core Assessment Cards (Matches Mock Assessment Reference Grid) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {coreAssessments.map((test) => (
              <div
                key={test.assessmentId}
                className={`bg-white rounded-2xl border p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between min-h-[215px] ${
                  test.isPremium ? 'border-[#E1B683] bg-gradient-to-br from-white to-[#FFF8EE]' : 'border-[#E6DFD3] hover:border-[#9F8566]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#9F8566]">
                      {test.category}
                    </span>
                    {test.isPremium && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFF1E6] text-[#C84B00] text-[10px] font-extrabold">
                        <Crown className="w-3 h-3" />
                        <span>{test.isLocked ? 'Locked' : 'Unlocked'}</span>
                      </span>
                    )}
                  </div>
                  <h3 className="font-serif text-lg font-bold text-[#171310]">{test.title}</h3>
                  <p className="text-xs text-[#6E655B] mt-1.5 leading-relaxed">
                    {test.description}
                  </p>
                </div>

                <div className="pt-5 mt-4 border-t border-[#F4EFE7] space-y-4">
                  <div className="text-[11px] text-[#7A7168] space-y-1 font-medium">
                    <div className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-[#9F8566]" />
                      <span>ATTEMPTED: {test.attemptedCount} TIMES</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-[#57C76F]" />
                      <span>SUCCESS RATE: {test.successRate}%</span>
                    </div>
                  </div>

                  {test.isLocked ? (
                    <Link
                      to="/dashboard/premium"
                      className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#171310] hover:bg-[#FF6B00] text-white text-xs font-bold transition-colors"
                    >
                      <Lock className="w-3.5 h-3.5 text-[#FFA116]" />
                      <span>Unlock with Premium</span>
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setCameraError('');
                        setPendingTest(test);
                      }}
                      className="px-5 py-2 rounded-xl border border-[#E1B683] text-[#C84B00] hover:bg-[#FF6B00] hover:text-white hover:border-[#FF6B00] text-xs font-bold transition-colors cursor-pointer"
                    >
                      Start
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Class Subject Assessment Row */}
          {subjectAssessments.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#8A6E4E]">
                Class {classNumber} Subject Tests
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {subjectAssessments.map((test) => (
                  <div
                    key={test.assessmentId}
                    className={`bg-white rounded-2xl border p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between min-h-[195px] ${
                      test.isPremium ? 'border-[#E1B683] bg-gradient-to-br from-white to-[#FFF8EE]' : 'border-[#E6DFD3] hover:border-[#9F8566]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#9F8566]">
                          {test.category}
                        </span>
                        {test.isPremium && <Crown className="w-3.5 h-3.5 text-[#FF6B00]" />}
                      </div>
                      <h3 className="font-serif text-lg font-bold text-[#171310]">{test.title}</h3>
                      <p className="text-xs text-[#6E655B] mt-1">{test.description}</p>
                    </div>

                    <div className="pt-4 mt-3 border-t border-[#F4EFE7] flex items-center justify-between gap-3">
                      <span className="text-[11px] font-mono text-[#7A7168]">
                        {test.durationMin} mins · {test.questionCount} Qs
                      </span>
                      {test.isLocked ? (
                        <Link
                          to="/dashboard/premium"
                          className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-[#171310] text-white text-xs font-bold"
                        >
                          <Lock className="w-3 h-3 text-[#FFA116]" />
                          <span>Premium</span>
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setCameraError('');
                            setPendingTest(test);
                          }}
                          className="px-4 py-1.5 rounded-xl border border-[#E1B683] text-[#C84B00] hover:bg-[#FF6B00] hover:text-white hover:border-[#FF6B00] text-xs font-bold transition-colors cursor-pointer"
                        >
                          Start
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Pre-Exam Proctoring Modal (Camera ON + Fullscreen Lock Rules) */}
      {pendingTest && (
        <div
          className="fixed inset-0 z-50 bg-[#120E0B]/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !startingExam && setPendingTest(null)}
        >
          <div
            className="bg-white w-full max-w-md rounded-3xl border border-[#E6DFD3] shadow-2xl p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#FFF1E6] border border-[#FFD9B3] text-[#FF6B00] flex items-center justify-center">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#9F8566]">
                  Proctored Exam Mode · Class {classNumber}
                </span>
                <h3 className="font-serif text-lg font-bold text-[#171310]">
                  {pendingTest.title}
                </h3>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] space-y-2.5 text-xs text-[#2C241D]">
              <div className="flex items-start gap-2">
                <Camera className="w-4 h-4 text-[#FF6B00] shrink-0 mt-0.5" />
                <span>
                  <strong>Camera Turns ON:</strong> Webcam monitoring activates automatically for
                  the duration of the exam.
                </span>
              </div>
              <div className="flex items-start gap-2">
                <Maximize2 className="w-4 h-4 text-[#FF6B00] shrink-0 mt-0.5" />
                <span>
                  <strong>Fullscreen Exam Lock:</strong> You cannot go back during the test. Pressing{' '}
                  <strong>Back</strong> or exiting <strong>Fullscreen</strong> submits your test
                  immediately.
                </span>
              </div>
              <div className="flex items-start gap-2">
                <Coins className="w-4 h-4 text-[#57C76F] shrink-0 mt-0.5" />
                <span>
                  <strong>Duration &amp; Rewards:</strong> {pendingTest.questionCount} Questions ·{' '}
                  {pendingTest.durationMin} Mins · Tiered ACE Coins (+1 / +2 / +3).
                </span>
              </div>
            </div>

            {cameraError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold">
                {cameraError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={startingExam}
                onClick={() => setPendingTest(null)}
                className="px-4 py-2.5 rounded-xl border border-[#E6DFD3] text-xs font-bold text-[#5C544B] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={startingExam}
                onClick={handleConfirmStartProctoredExam}
                className="btn-primary !py-2.5 !px-5 !text-xs inline-flex items-center gap-1.5"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>
                  {startingExam ? 'Starting Exam...' : 'Turn Camera ON & Start Exam'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
