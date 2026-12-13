import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  Brain,
  CheckCircle2,
  ChevronRight,
  Coins,
  Cpu,
  Crown,
  Flame,
  FlaskConical,
  Gamepad2,
  Globe2,
  Languages,
  Layers,
  ListChecks,
  Lock,
  MessageSquare,
  Rocket,
  RotateCcw,
  Search,
  Send,
  Shuffle,
  Sparkles,
  Star,
  Target,
  Timer,
  Trophy,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import {
  getSchoolWorkspace,
  markSchoolAttendance,
  getSchoolCurriculum,
  getSchoolQuestions,
  checkSchoolQuestionAnswer,
  saveSchoolGameSession,
  getSchoolAnalytics,
  getSchoolDiscussions,
  createSchoolDiscussion,
  addSchoolDiscussionComment,
  getMySchoolLists,
  toggleSchoolListQuestion,
} from '../../services/schoolService';
import {
  generateBubbleRound,
  generateFractionMatchRound,
  generateMathProblem,
  getClassBand,
  getComputerGameQuestions,
  getEnglishArenaChallenges,
  getHindiGameData,
  getScienceMatchRound,
  getSubjectQuestions,
  normalizeClassNumber,
} from '../../data/schoolQuestionBank';
import {
  SchoolAttendanceCalendarCard,
  getSubjectVisual,
} from '../../components/school/SchoolWorkspaceWidgets';
import ProgressBar from '../../components/common/ProgressBar';
import {
  trackGameCompleted,
  trackGameStarted,
  trackQuizCompleted,
  trackQuizStarted,
} from '../../utils/analytics';

const CLASSES_3_TO_10 = [3, 4, 5, 6, 7, 8, 9, 10];
const DIFFICULTY_OPTIONS = ['all', 'easy', 'medium', 'hard'];

const GAME_META = {
  bubble_rush: { gameId: 'bubble_rush', gameName: 'Bubble Number Rush', subject: 'maths' },
  rocket: { gameId: 'multiplication_rocket', gameName: 'Multiplication Rocket', subject: 'maths' },
  pair_match: { gameId: 'subject_pair_match', gameName: 'Subject Match-Up Arena', subject: 'multi' },
  english_arena: { gameId: 'english_arena', gameName: 'English Sentence & Tense Arena', subject: 'english' },
  hindi_words: { gameId: 'hindi_shabd', gameName: 'Hindi Word Builder', subject: 'hindi' },
  computer_code: { gameId: 'code_detective', gameName: 'Computer Code Detective', subject: 'computer' },
};

const BUBBLE_STYLES = [
  'from-[#FF8A00] to-[#FF6B00] shadow-[#FF6B00]/25',
  'from-[#9F8566] to-[#6E563D] shadow-[#9F8566]/25',
  'from-[#57C76F] to-[#2E8F43] shadow-[#57C76F]/25',
];

export default function SchoolPracticePage() {
  const { user, loadUser } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin';
  const [searchParams, setSearchParams] = useSearchParams();
  const [favoriteIds, setFavoriteIds] = useState([]);
  const [bestIds, setBestIds] = useState([]);

  const [classNumber, setClassNumber] = useState(() =>
    normalizeClassNumber(user?.profile?.grade || user?.grade || '3')
  );
  const [viewMode, setViewMode] = useState(() => searchParams.get('mode') || 'problems'); // 'problems' | 'curriculum' | 'games' | 'progress'
  const [selectedSubjectKey, setSelectedSubjectKey] = useState(
    () => searchParams.get('subject') || 'all'
  );
  const [selectedDifficulty, setSelectedDifficulty] = useState('all');
  const practiceQuizRef = useRef(null);
  const activeGameTrackedRef = useRef('');

  useEffect(() => {
    const modeParam = searchParams.get('mode');
    const subjectParam = searchParams.get('subject');
    const gameParam = searchParams.get('game');
    if (modeParam && ['problems', 'curriculum', 'games', 'progress'].includes(modeParam)) {
      setViewMode(modeParam);
      setActiveChapter(null);
    }
    if (subjectParam) setSelectedSubjectKey(subjectParam);
    if (gameParam) setActiveGame(gameParam);
  }, [searchParams]);

  // Curriculum, Problemset (100/class) & Analytics from MongoDB
  const [curriculum, setCurriculum] = useState({ subjects: [], weakTopics: [], board: 'CBSE' });
  const [analytics, setAnalytics] = useState(null);
  const [workspaceStats, setWorkspaceStats] = useState({
    problemsSolvedToday: 0,
    tokenBalance: 0,
    xp: 0,
    streak: 1,
    month: '',
    todayStr: '',
    presentDates: [],
    attendanceMarkedToday: false,
  });
  const [markingAttendance, setMarkingAttendance] = useState(false);

  // Full 100-problem set for locked class
  const [classProblems, setClassProblems] = useState([]);
  const [problemMeta, setProblemMeta] = useState({
    totalInClass: 100,
    solvedCount: 0,
    subjectCounts: {},
  });
  const [problemSearch, setProblemSearch] = useState('');
  const [problemStatusFilter, setProblemStatusFilter] = useState('all'); // 'all' | 'solved' | 'unsolved'
  const [loadingProblems, setLoadingProblems] = useState(true);

  // Per-problem Discuss Comments State
  const [problemDiscussThreads, setProblemDiscussThreads] = useState([]);
  const [inlineThoughtText, setInlineThoughtText] = useState('');
  const [postingInlineThought, setPostingInlineThought] = useState(false);

  // Active Chapter Practice Runner
  const [activeChapter, setActiveChapter] = useState(null);
  const [practiceQuestions, setPracticeQuestions] = useState([]);
  const [qIndex, setQIndex] = useState(0);
  const [submittedAnswer, setSubmittedAnswer] = useState('');
  const [typedInput, setTypedInput] = useState('');
  const [checkResult, setCheckResult] = useState(null);
  const [checking, setChecking] = useState(false);

  // ─── Brain Games State ──────────────────────────────────────────────────────
  const [activeGame, setActiveGame] = useState(() => searchParams.get('game') || 'bubble_rush');

  // Game 1: Bubble Number Rush (12s Ascending/Descending)
  const [bubbleOrderMode, setBubbleOrderMode] = useState('asc'); // 'asc' | 'desc'
  const [bubbleRound, setBubbleRound] = useState(() => generateBubbleRound('3-5'));
  const [bubblePickedIds, setBubblePickedIds] = useState([]);
  const [bubbleTimeLeft, setBubbleTimeLeft] = useState(12);
  const [bubbleStatus, setBubbleStatus] = useState('idle'); // 'idle' | 'playing' | 'won' | 'lost' | 'timeout'
  const [bubbleStreak, setBubbleStreak] = useState(0);

  // Game 2: Multiplication Rocket
  const [rocketProblem, setRocketProblem] = useState(() => generateMathProblem('3-5', 'multiplication'));
  const [rocketAltitude, setRocketAltitude] = useState(0);
  const [rocketAnswerResult, setRocketAnswerResult] = useState(null);

  // Game 3: Pair Matcher (Fraction Match / Science Match / Hindi विलोम जोड़ी)
  const [matchMode, setMatchMode] = useState('fraction'); // 'fraction' | 'science' | 'hindi'
  const [matchData, setMatchData] = useState(() => generateFractionMatchRound('3-5'));
  const [selectedLeftId, setSelectedLeftId] = useState(null);
  const [matchedIds, setMatchedIds] = useState([]);

  // Game 4: English Arena (Sentence Builder / Grammar Detective / Tense Switch)
  const [engChallenges, setEngChallenges] = useState([]);
  const [engIdx, setEngIdx] = useState(0);
  const [scrambledPicked, setScrambledPicked] = useState([]);
  const [engChoice, setEngChoice] = useState('');
  const [engResult, setEngResult] = useState(null);

  // Game 5: Hindi Word Builder (शब्द बनाओ)
  const [hindiRounds, setHindiRounds] = useState(() => getHindiGameData().wordBuilder);
  const [hindiIdx, setHindiIdx] = useState(0);
  const [hindiPicked, setHindiPicked] = useState([]);
  const [hindiStatus, setHindiStatus] = useState(null);

  // Game 6: Computer Code & Cyber Detective
  const [compQuestions] = useState(() => getComputerGameQuestions());
  const [compIdx, setCompIdx] = useState(0);
  const [compChoice, setCompChoice] = useState(null);

  const classBand = useMemo(() => getClassBand(classNumber), [classNumber]);

  useEffect(() => {
    if (!isAdmin && (user?.profile?.grade || user?.grade)) {
      setClassNumber(normalizeClassNumber(user?.profile?.grade || user?.grade));
    }
  }, [isAdmin, user?.profile?.grade, user?.grade]);

  const loadHeaderAndClass = useCallback(async () => {
    try {
      const wsRes = await getSchoolWorkspace();
      const d = wsRes?.data?.data || {};
      if (d.classNumber) setClassNumber(normalizeClassNumber(d.classNumber));
      setWorkspaceStats({
        problemsSolvedToday: d.problemsSolvedToday || 0,
        tokenBalance: d.balances?.tokenBalance ?? 0,
        xp: d.balances?.xp ?? 0,
        streak: d.balances?.streak ?? 1,
        month: d.month || '',
        todayStr: d.todayStr || '',
        presentDates: d.presentDates || [],
        attendanceMarkedToday: Boolean(d.attendanceMarkedToday),
      });
    } catch {
      // keep safe defaults
    }
  }, []);

  useEffect(() => {
    loadHeaderAndClass();
  }, [loadHeaderAndClass]);

  const loadCurriculumAndAnalytics = useCallback(async () => {
    try {
      setLoadingProblems(true);
      const classParam = isAdmin ? { classNumber } : {};
      const [curRes, anaRes, probRes, listRes] = await Promise.allSettled([
        getSchoolCurriculum(classParam),
        getSchoolAnalytics(classParam),
        getSchoolQuestions({ ...classParam, limit: 100 }),
        getMySchoolLists(classParam),
      ]);
      if (curRes.status === 'fulfilled') {
        const curData = curRes.value?.data?.data || { subjects: [], weakTopics: [] };
        setCurriculum(curData);
      }
      if (anaRes.status === 'fulfilled') {
        setAnalytics(anaRes.value?.data?.data || null);
      }
      if (probRes.status === 'fulfilled') {
        const pData = probRes.value?.data?.data || {};
        setClassProblems(pData.questions || []);
        setProblemMeta({
          totalInClass: pData.totalInClass || (pData.questions || []).length || 100,
          solvedCount: pData.solvedCount || 0,
          subjectCounts: pData.subjectCounts || {},
        });
      }
      if (listRes.status === 'fulfilled') {
        const lists = listRes.value?.data?.data?.lists || [];
        setFavoriteIds(lists.find((l) => l.slug === 'favorite')?.questionIds || []);
        setBestIds(lists.find((l) => l.slug === 'best-questions')?.questionIds || []);
      }
    } catch {
      // non-blocking
    } finally {
      setLoadingProblems(false);
    }
  }, [classNumber, isAdmin]);

  useEffect(() => {
    loadCurriculumAndAnalytics();
  }, [loadCurriculumAndAnalytics]);

  // Keep non-Class-6+ students out of Code Detective if opened via query param
  useEffect(() => {
    if (classNumber < 6 && activeGame === 'computer_code') {
      setActiveGame('bubble_rush');
    }
  }, [classNumber, activeGame]);

  // Reset games cleanly whenever classBand or matchMode changes
  useEffect(() => {
    const hindiData = getHindiGameData(classBand);
    setHindiRounds(hindiData.wordBuilder);
    setHindiIdx(0);
    setHindiPicked([]);
    setHindiStatus(null);
    setBubbleRound(generateBubbleRound(classBand));
    setBubblePickedIds([]);
    setBubbleTimeLeft(12);
    setBubbleStatus('idle');
    setRocketProblem(generateMathProblem(classBand, 'multiplication'));
    setEngChallenges(getEnglishArenaChallenges(classBand));
    setEngIdx(0);
    setScrambledPicked([]);
    setEngChoice('');
    setEngResult(null);
    if (matchMode === 'fraction') setMatchData(generateFractionMatchRound(classBand));
    else if (matchMode === 'science') setMatchData(getScienceMatchRound(classBand));
    else {
      const pairs = hindiData.antonymPairs;
      setMatchData({
        pairs,
        rightShuffled: [...pairs].sort(() => Math.random() - 0.5).map((p) => ({ id: p.id, label: p.right })),
      });
    }
    setSelectedLeftId(null);
    setMatchedIds([]);
  }, [classBand, matchMode]);

  const activeSubjectObj = useMemo(
    () =>
      curriculum.subjects.find((s) => s.subjectKey === selectedSubjectKey) ||
      curriculum.subjects[0] ||
      null,
    [curriculum.subjects, selectedSubjectKey]
  );

  // Instant client-side filter of the class's 100 problems (LeetCode Problemset style)
  const filteredProblems = useMemo(() => {
    return classProblems.filter((q) => {
      if (selectedSubjectKey !== 'all' && q.subjectKey !== selectedSubjectKey) return false;
      if (selectedDifficulty !== 'all' && q.difficulty !== selectedDifficulty) return false;
      if (problemStatusFilter === 'solved' && !q.isSolved) return false;
      if (problemStatusFilter === 'unsolved' && q.isSolved) return false;
      if (problemSearch.trim()) {
        const needle = problemSearch.trim().toLowerCase();
        const numMatch = String(q.problemNumber || '').includes(needle);
        const hay = `${q.question || ''} ${q.topic || ''} ${q.chapter || ''} ${q.subjectKey || ''}`.toLowerCase();
        if (!numMatch && !hay.includes(needle)) return false;
      }
      return true;
    });
  }, [classProblems, selectedSubjectKey, selectedDifficulty, problemStatusFilter, problemSearch]);

  const handleMarkAttendanceInline = async () => {
    try {
      setMarkingAttendance(true);
      const res = await markSchoolAttendance();
      const d = res?.data?.data || {};
      setWorkspaceStats((prev) => ({
        ...prev,
        attendanceMarkedToday: true,
        presentDates: prev.todayStr && !prev.presentDates.includes(prev.todayStr)
          ? [...prev.presentDates, prev.todayStr]
          : prev.presentDates,
        tokenBalance: d.balances?.tokenBalance ?? prev.tokenBalance,
        xp: d.balances?.xp ?? prev.xp,
        streak: d.balances?.streak ?? prev.streak,
      }));
      toast.success(res?.data?.message || 'Present marked on ACE Attendance!');
      loadUser();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not mark attendance');
    } finally {
      setMarkingAttendance(false);
    }
  };

  const openProblemFromSet = (clickedQuestion) => {
    if (clickedQuestion?.isLockedForUser) {
      toast('Upgrade to ACE Premium to unlock this Challenge Problem!', { icon: '👑' });
      navigate('/dashboard/premium');
      return;
    }
    const unlockedFiltered = filteredProblems.filter((p) => !p.isLockedForUser);
    const startIdx = unlockedFiltered.findIndex((item) => item._id === clickedQuestion._id);
    const orderedQueue =
      startIdx >= 0
        ? [
            ...unlockedFiltered.slice(startIdx),
            ...unlockedFiltered.slice(0, startIdx),
          ].slice(0, 15)
        : [clickedQuestion];
    setActiveChapter(`Class ${classNumber} Problemset`);
    setPracticeQuestions(orderedQueue);
    setQIndex(0);
    setCheckResult(null);
    setSubmittedAnswer('');
    setTypedInput('');
  };

  const handleToggleListBookmark = async (listSlug, questionId, e) => {
    if (e) e.stopPropagation();
    try {
      const res = await toggleSchoolListQuestion(listSlug, questionId);
      const added = res?.data?.data?.added;
      if (listSlug === 'favorite') {
        setFavoriteIds((prev) =>
          added ? [...new Set([...prev, questionId])] : prev.filter((id) => id !== questionId)
        );
      } else {
        setBestIds((prev) =>
          added ? [...new Set([...prev, questionId])] : prev.filter((id) => id !== questionId)
        );
      }
      toast.success(res?.data?.message || 'List updated');
      window.dispatchEvent(new Event('ace-lists-updated'));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update list');
    }
  };

  const openRandomUnsolvedProblem = () => {
    const unlocked = filteredProblems.filter((p) => !p.isLockedForUser);
    const pool = unlocked.filter((p) => !p.isSolved);
    const list = pool.length > 0 ? pool : unlocked;
    if (list.length === 0) return toast.error('No unlocked problems match the current filter');
    const pick = list[Math.floor(Math.random() * list.length)];
    openProblemFromSet(pick);
  };

  // Launch chapter practice from MongoDB Question Bank + procedural supplement
  const startChapterPractice = async (chapterTitle = '') => {
    const effSubjectKey =
      selectedSubjectKey === 'all'
        ? activeSubjectObj?.subjectKey || 'maths'
        : selectedSubjectKey;
    setActiveChapter(chapterTitle || activeSubjectObj?.subjectName || 'Practice');
    setQIndex(0);
    setCheckResult(null);
    setSubmittedAnswer('');
    setTypedInput('');

    try {
      const res = await getSchoolQuestions({
        ...(isAdmin ? { classNumber } : {}),
        subjectKey: effSubjectKey,
        ...(chapterTitle ? { chapter: chapterTitle } : {}),
        difficulty: selectedDifficulty,
        limit: 12,
      });
      let qList = res?.data?.data?.questions || [];

      // If chapter-specific filter yields < 3 DB questions, pull subject-level questions for SAME class
      if (qList.length < 3 && chapterTitle) {
        const fallbackRes = await getSchoolQuestions({
          ...(isAdmin ? { classNumber } : {}),
          subjectKey: effSubjectKey,
          difficulty: selectedDifficulty,
          limit: 12,
        });
        qList = fallbackRes?.data?.data?.questions || qList;
      }

      // Supplement smoothly with class-matched interactive Maths/Science/English/GK questions
      if (qList.length < 5) {
        const extra =
          effSubjectKey === 'maths'
            ? Array.from({ length: 6 }, () => ({
                ...generateMathProblem(classBand, 'mix'),
                isProcedural: true,
                chapter: chapterTitle || 'Mathematics Practice',
              }))
            : ['science', 'evs', 'english', 'gk', 'physics', 'chemistry', 'biology'].includes(
                effSubjectKey
              )
            ? getSubjectQuestions(
                effSubjectKey === 'evs' ||
                  ['physics', 'chemistry', 'biology'].includes(effSubjectKey)
                  ? 'science'
                  : effSubjectKey,
                classBand
              ).map((q) => ({
                ...q,
                isProcedural: true,
                chapter: chapterTitle || activeSubjectObj?.subjectName || 'Practice',
                topic: q.topicLabel,
              }))
            : [];

        qList = [...qList, ...extra].slice(0, 10);
      }

      setPracticeQuestions(qList);
      if (qList.length > 0) {
        const quizName = chapterTitle || activeSubjectObj?.subjectName || 'Practice Quiz';
        const quizId = `chapter_${effSubjectKey}`;
        practiceQuizRef.current = {
          quizId,
          quizName,
          subject: effSubjectKey,
          totalQuestions: qList.length,
          correctCount: 0,
          startedAt: Date.now(),
        };
        trackQuizStarted({
          quizId,
          quizName,
          subject: effSubjectKey,
          questionCount: qList.length,
          classNumber,
          mode: 'chapter_practice',
        });
      } else {
        practiceQuizRef.current = null;
      }
    } catch {
      toast.error('Could not load chapter questions');
    }
  };

  const currentQuestion = practiceQuestions[qIndex] || null;

  const handleSubmitPracticeAnswer = async (ansValue) => {
    if (checkResult || checking || !currentQuestion) return;
    const answerText = String(ansValue ?? '').trim();
    if (!answerText) return;

    setSubmittedAnswer(answerText);

    try {
      setChecking(true);
      const payload = currentQuestion.isProcedural
        ? {
            submittedAnswer: answerText,
            proceduralMeta: {
              classNumber,
              subjectKey: selectedSubjectKey,
              chapter: currentQuestion.chapter,
              topic: currentQuestion.topic || currentQuestion.topicLabel,
              difficulty: selectedDifficulty === 'all' ? 'medium' : selectedDifficulty,
              questionType: currentQuestion.questionType || 'mcq',
              expectedAnswer: currentQuestion.answer,
              explanation: currentQuestion.explanation,
              isCorrect:
                answerText.toLowerCase() === String(currentQuestion.answer).trim().toLowerCase(),
            },
          }
        : {
            questionId: currentQuestion._id,
            submittedAnswer: answerText,
          };

      const res = await checkSchoolQuestionAnswer(payload);
      const data = res?.data?.data || {};
      setCheckResult(data);
      if (data.isCorrect && practiceQuizRef.current) {
        practiceQuizRef.current.correctCount += 1;
      }
      if (data.isCorrect && currentQuestion?._id) {
        setClassProblems((prev) =>
          prev.map((item) =>
            item._id === currentQuestion._id ? { ...item, isSolved: true } : item
          )
        );
        if (!currentQuestion.isSolved) {
          setProblemMeta((prev) => ({
            ...prev,
            solvedCount: prev.solvedCount + 1,
          }));
        }
      }
      if (data.balances) {
        setWorkspaceStats((prev) => ({
          ...prev,
          problemsSolvedToday: data.problemsSolvedToday ?? prev.problemsSolvedToday,
          tokenBalance: data.balances.tokenBalance ?? prev.tokenBalance,
          xp: data.balances.xp ?? prev.xp,
          streak: data.balances.streak ?? prev.streak,
        }));
      }
      if (data.earnedCoinsThisSolve > 0) {
        toast.success(
          `+${data.earnedCoinsThisSolve} ACE Coin${data.earnedCoinsThisSolve > 1 ? 's' : ''} earned!`
        );
      }
      if (Array.isArray(data.newlyAwarded) && data.newlyAwarded.length > 0) {
        data.newlyAwarded.forEach((r) => toast.success(`${r.title} · +${r.coins} ACE Coins!`));
      }
      if (data.earnedCoinsThisSolve > 0 || (data.newlyAwarded && data.newlyAwarded.length > 0)) {
        loadUser();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error checking answer');
    } finally {
      setChecking(false);
    }
  };

  const handleNextPracticeQuestion = () => {
    if (qIndex + 1 < practiceQuestions.length) {
      setQIndex((i) => i + 1);
      setCheckResult(null);
      setSubmittedAnswer('');
      setTypedInput('');
    } else {
      if (practiceQuizRef.current) {
        const qMeta = practiceQuizRef.current;
        practiceQuizRef.current = null;
        trackQuizCompleted({
          quizId: qMeta.quizId,
          quizName: qMeta.quizName,
          subject: qMeta.subject,
          score: qMeta.correctCount,
          maxScore: qMeta.totalQuestions,
          accuracyPercent: qMeta.totalQuestions
            ? Math.round((qMeta.correctCount / qMeta.totalQuestions) * 100)
            : 0,
          durationSec: Math.max(1, Math.round((Date.now() - qMeta.startedAt) / 1000)),
          classNumber,
          mode: 'chapter_practice',
        });
      }
      toast.success('Chapter set completed! Returning to chapters.');
      setActiveChapter(null);
      loadCurriculumAndAnalytics();
    }
  };

  // Load discussions attached to current active question cleanly
  useEffect(() => {
    const q = practiceQuestions[qIndex];
    if (!q?._id) {
      setProblemDiscussThreads([]);
      return;
    }
    getSchoolDiscussions({ problemId: q._id })
      .then((res) => {
        setProblemDiscussThreads(res?.data?.data?.posts || []);
      })
      .catch(() => setProblemDiscussThreads([]));
  }, [practiceQuestions, qIndex]);

  const handleSubmitInlineThought = async (e) => {
    e.preventDefault();
    if (!currentQuestion?._id || !inlineThoughtText.trim() || postingInlineThought) return;
    try {
      setPostingInlineThought(true);
      if (problemDiscussThreads.length > 0) {
        const res = await addSchoolDiscussionComment(
          problemDiscussThreads[0]._id,
          inlineThoughtText.trim()
        );
        const updated = res?.data?.data;
        if (updated) {
          setProblemDiscussThreads((prev) =>
            prev.map((t) => (t._id === updated._id ? updated : t))
          );
        }
      } else {
        const res = await createSchoolDiscussion({
          title: `Problem #${currentQuestion.problemNumber || ''} Discussion: ${
            currentQuestion.topic || 'Question Help'
          }`,
          category: 'Problem Help',
          problemId: currentQuestion._id,
          content: inlineThoughtText.trim(),
        });
        if (res?.data?.data) {
          setProblemDiscussThreads([res.data.data]);
        }
      }
      setInlineThoughtText('');
      toast.success('Comment posted to Problem Discuss!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not post comment');
    } finally {
      setPostingInlineThought(false);
    }
  };

  // Record finished game session cleanly
  const logCompletedGame = async ({ gameId, gameTitle, subjectKey, score, totalQuestions = 1 }) => {
    try {
      const res = await saveSchoolGameSession({
        ...(isAdmin ? { classNumber } : {}),
        subjectKey,
        gameId,
        gameTitle,
        score,
        totalQuestions,
        durationSec: 12,
      });
      trackGameCompleted({
        gameId,
        gameName: gameTitle,
        subject: subjectKey,
        score,
        totalQuestions,
        classNumber,
        outcome: 'won',
      });
      const data = res?.data?.data || {};
      if (data.balances) {
        setWorkspaceStats((prev) => ({
          ...prev,
          problemsSolvedToday: data.problemsSolvedToday ?? prev.problemsSolvedToday,
          tokenBalance: data.balances.tokenBalance ?? prev.tokenBalance,
          xp: data.balances.xp ?? prev.xp,
          streak: data.balances.streak ?? prev.streak,
        }));
      }
      if (data.earnedGameCoins > 0) {
        toast.success(`+${data.earnedGameCoins} ACE Coin${data.earnedGameCoins > 1 ? 's' : ''} for solving!`);
      }
      if (Array.isArray(data.newlyAwarded) && data.newlyAwarded.length > 0) {
        data.newlyAwarded.forEach((r) => toast.success(`${r.title} · +${r.coins} ACE Coins!`));
      }
      if (data.earnedGameCoins > 0 || (data.newlyAwarded && data.newlyAwarded.length > 0)) {
        loadUser();
      }
      loadCurriculumAndAnalytics();
    } catch {
      // ignore cleanly
    }
  };

  // Track game_started cleanly for immediate-play interactive game tabs
  useEffect(() => {
    if (viewMode !== 'games') {
      activeGameTrackedRef.current = '';
      return;
    }
    if (activeGame === 'bubble_rush') return;
    const key = `${activeGame}:${classNumber}`;
    if (activeGameTrackedRef.current === key) return;
    activeGameTrackedRef.current = key;
    const meta = GAME_META[activeGame] || { gameId: activeGame, gameName: activeGame, subject: 'multi' };
    trackGameStarted({ ...meta, classNumber });
  }, [viewMode, activeGame, classNumber]);

  // ─── Bubble Rush 12s Timer ─────────────────────────────────────────────────
  useEffect(() => {
    if (viewMode !== 'games' || activeGame !== 'bubble_rush' || bubbleStatus !== 'playing') {
      return undefined;
    }
    if (bubbleTimeLeft <= 0) {
      setBubbleStatus('timeout');
      setBubbleStreak(0);
      trackGameCompleted({
        ...GAME_META.bubble_rush,
        score: bubblePickedIds.length,
        totalQuestions: 3,
        classNumber,
        outcome: 'timeout',
      });
      return undefined;
    }
    const timer = setTimeout(() => setBubbleTimeLeft((t) => t - 1), 1000);
    return () => clearTimeout(timer);
  }, [viewMode, activeGame, bubbleStatus, bubbleTimeLeft, bubblePickedIds.length, classNumber]);

  const startBubbleRound = () => {
    setBubbleRound(generateBubbleRound(classBand));
    setBubblePickedIds([]);
    setBubbleTimeLeft(12);
    setBubbleStatus('playing');
    trackGameStarted({ ...GAME_META.bubble_rush, classNumber });
  };

  const targetBubbleSequence = useMemo(() => {
    if (bubbleOrderMode === 'desc') return [...bubbleRound.ascendingIds].reverse();
    return bubbleRound.ascendingIds;
  }, [bubbleRound.ascendingIds, bubbleOrderMode]);

  const handlePopBubble = async (bubble) => {
    if (bubbleStatus !== 'playing' || bubblePickedIds.includes(bubble.id)) return;
    const expectedId = targetBubbleSequence[bubblePickedIds.length];
    if (bubble.id === expectedId) {
      const next = [...bubblePickedIds, bubble.id];
      setBubblePickedIds(next);
      if (next.length === 3) {
        setBubbleStatus('won');
        const nextStreak = bubbleStreak + 1;
        setBubbleStreak(nextStreak);
        toast.success(`Bubble Rush cleared (${bubbleOrderMode === 'asc' ? 'Ascending' : 'Descending'})!`);
        await logCompletedGame({
          gameId: 'bubble_rush',
          gameTitle: 'Bubble Number Rush',
          subjectKey: 'maths',
          score: 1,
          totalQuestions: 1,
        });
      }
    } else {
      setBubbleStatus('lost');
      setBubbleStreak(0);
      trackGameCompleted({
        ...GAME_META.bubble_rush,
        score: bubblePickedIds.length,
        totalQuestions: 3,
        classNumber,
        outcome: 'lost',
      });
    }
  };

  // ─── Rocket Multiplication Handlers ─────────────────────────────────────────
  const handleRocketOption = async (opt) => {
    if (rocketAnswerResult) return;
    const ok = String(opt) === String(rocketProblem.answer);
    setRocketAnswerResult({ ok, picked: opt });
    if (ok) {
      setRocketAltitude((alt) => Math.min(500, alt + 50));
      toast.success('Boost! +50 km altitude!');
      await logCompletedGame({
        gameId: 'multiplication_rocket',
        gameTitle: 'Multiplication Rocket',
        subjectKey: 'maths',
        score: 1,
        totalQuestions: 1,
      });
    }
  };

  // ─── Pair Matcher Handlers (Fraction / Science / Hindi Antonyms) ────────────
  const handlePickPairRight = async (rightItem) => {
    if (!selectedLeftId || matchedIds.includes(rightItem.id)) return;
    if (selectedLeftId === rightItem.id) {
      const next = [...matchedIds, rightItem.id];
      setMatchedIds(next);
      setSelectedLeftId(null);
      if (next.length === matchData.pairs.length) {
        toast.success('All pairs matched! 🎉');
        await logCompletedGame({
          gameId: `${matchMode}_match`,
          gameTitle:
            matchMode === 'fraction'
              ? 'Fraction Match'
              : matchMode === 'science'
              ? 'Science Match-Up'
              : 'Hindi Vilom Match',
          subjectKey: matchMode === 'fraction' ? 'maths' : matchMode,
          score: 2,
          totalQuestions: 2,
        });
      }
    } else {
      toast.error('Not a match — try another pair!');
      setSelectedLeftId(null);
    }
  };

  // ─── English Arena Handlers ────────────────────────────────────────────────
  const currentEng = engChallenges[engIdx] || null;
  const engWordPool = useMemo(() => {
    if (!currentEng || currentEng.type !== 'scramble') return [];
    return currentEng.words.map((w, i) => ({ word: w, uid: `${engIdx}-${i}-${w}` }));
  }, [currentEng, engIdx]);

  const handleSubmitEnglishGame = async () => {
    if (!currentEng || engResult !== null) return;
    let passed = false;
    if (currentEng.type === 'scramble') {
      const built = scrambledPicked.map((w) => w.word).join(' ').trim();
      passed =
        built.toLowerCase().replace(/[.!?]+$/g, '') ===
        currentEng.correctSentence.toLowerCase().replace(/[.!?]+$/g, '');
    } else {
      passed = engChoice === currentEng.answer;
    }
    setEngResult(passed ? 'correct' : 'wrong');
    if (passed) {
      await logCompletedGame({
        gameId: 'english_arena',
        gameTitle: 'English Sentence & Tense Arena',
        subjectKey: 'english',
        score: 1,
        totalQuestions: 1,
      });
    }
  };

  // ─── Hindi Word Builder Handlers ───────────────────────────────────────────
  const currentHindiWord = hindiRounds[hindiIdx] || hindiRounds[0];
  const hindiTiles = useMemo(
    () =>
      [...(currentHindiWord?.syllables || [])]
        .map((s, i) => ({ s, uid: `${hindiIdx}-${i}` }))
        .sort((a, b) => a.s.localeCompare(b.s)),
    [currentHindiWord, hindiIdx]
  );

  const handleCheckHindiWord = async () => {
    const built = hindiPicked.map((p) => p.s).join('');
    const ok = built === currentHindiWord.correct;
    setHindiStatus(ok ? 'won' : 'lost');
    if (ok) {
      toast.success(`शाबाश! सही शब्द: ${currentHindiWord.correct}`);
      await logCompletedGame({
        gameId: 'hindi_shabd',
        gameTitle: 'Hindi शब्द बनाओ',
        subjectKey: 'hindi',
        score: 1,
        totalQuestions: 1,
      });
    }
  };

  return (
    <div className="space-y-6 pb-12 max-w-6xl mx-auto">
      {/* Studio Banner shown ONLY on Chapters / Games / Analytics views; Problemset starts clean at top matching reference */}
      {viewMode !== 'problems' ? (
        <div className="bg-[#171310] text-[#F7F4EE] rounded-3xl border border-[#2C241D] p-6 sm:p-8 shadow-studio">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#9F8566]/20 border border-[#D8B692]/30 text-[#E1B683] text-xs font-bold mb-2.5">
                <Brain className="w-3.5 h-3.5 text-[#FF6B00]" />
                <span>
                  Class {classNumber} · {curriculum.board || 'CBSE / NCERT'} Curriculum
                </span>
              </div>
              <h1 className="font-serif text-2xl sm:text-3xl font-semibold">
                ACE School Studio
              </h1>
              <p className="text-xs sm:text-sm text-[#C4BCB2] mt-1 max-w-2xl">
                Explore class-wise subjects &amp; chapters, adaptive question formats, subject games, and real accuracy tracking.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="px-4 py-2.5 rounded-2xl bg-white/[0.06] border border-white/10 text-xs">
                <span className="text-[#A89E92] block">Solved Today</span>
                <span className="text-lg font-black font-mono text-[#57C76F]">
                  {workspaceStats.problemsSolvedToday}
                </span>
              </div>
              <div className="px-4 py-2.5 rounded-2xl bg-white/[0.06] border border-white/10 text-xs">
                <span className="text-[#A89E92] block">Balance</span>
                <span className="text-lg font-black font-mono text-[#FFA116] flex items-center gap-1">
                  <Coins className="w-4 h-4" />
                  {workspaceStats.tokenBalance} Coins
                </span>
              </div>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {isAdmin ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold text-[#A89E92] mr-1">Admin View Class:</span>
                {CLASSES_3_TO_10.map((cls) => (
                  <button
                    key={cls}
                    type="button"
                    onClick={() => {
                      setClassNumber(cls);
                      setActiveChapter(null);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      classNumber === cls
                        ? 'bg-[#FF6B00] text-white'
                        : 'bg-white/[0.06] text-[#D4CCC1] hover:bg-white/[0.12]'
                    }`}
                  >
                    {cls}
                  </button>
                ))}
              </div>
            ) : (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/[0.06] border border-white/10 text-xs text-[#E5DFD6] self-start">
                <Lock className="w-3.5 h-3.5 text-[#57C76F]" />
                <span className="font-bold">Class {classNumber} Only</span>
                <span className="text-[#A89E92]">· Locked Syllabus</span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'problems', label: `Problems (${problemMeta.totalInClass || 100})`, icon: ListChecks },
                { id: 'curriculum', label: 'Subjects & Chapters', icon: BookOpen },
                { id: 'games', label: 'Subject Games', icon: Gamepad2 },
                { id: 'progress', label: 'Progress & Analytics', icon: BarChart3 },
              ].map((m) => {
                const Icon = m.icon;
                const active = viewMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setViewMode(m.id);
                      setActiveChapter(null);
                      setSearchParams({ mode: m.id, subject: selectedSubjectKey });
                    }}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      active
                        ? 'bg-[#FAF7F2] text-[#171310]'
                        : 'bg-white/[0.06] text-[#E5DFD6] hover:bg-white/[0.12]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 text-[#FF6B00]" />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        isAdmin && (
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white px-4 py-2.5 rounded-2xl border border-[#E6DFD3] shadow-sm">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-[#8A6E4E] mr-1">Admin View Class:</span>
              {CLASSES_3_TO_10.map((cls) => (
                <button
                  key={cls}
                  type="button"
                  onClick={() => {
                    setClassNumber(cls);
                    setActiveChapter(null);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    classNumber === cls
                      ? 'bg-[#FF6B00] text-white'
                      : 'bg-[#FAF7F2] text-[#5C544B] hover:bg-[#EFE9DF]'
                  }`}
                >
                  {cls}
                </button>
              ))}
            </div>
            <span className="text-[11px] font-bold text-[#9F8566]">
              Easy +1 · Medium +2 · Hard +3 Coins
            </span>
          </div>
        )
      )}

      {/* ══════════════════ VIEW 0: LEETCODE-STYLE 100-PROBLEM LIST (NO STUDIO HEADER) ══════════════════ */}
      {viewMode === 'problems' && !activeChapter && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Main Problemset Column (8 cols) */}
          <div className="lg:col-span-8 space-y-5 min-w-0">
            {/* Top Featured Challenge Cards Row (Mirrors Screenshot Top Row in ACE Warm Palette) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
              <div
                onClick={() => {
                  setSelectedSubjectKey('all');
                  setProblemStatusFilter('unsolved');
                }}
                className="rounded-2xl p-4 bg-gradient-to-br from-[#FBF3E4] to-[#EEDBBF] border border-[#DFC39D] text-[#171310] cursor-pointer hover:-translate-y-0.5 transition-all shadow-sm flex flex-col justify-between min-h-[112px]"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#171310] text-[#FAF7F2]">
                    <Lock className="w-2.5 h-2.5 text-[#57C76F]" />
                    Class {classNumber}
                  </span>
                  <Coins className="w-4 h-4 text-[#FF6B00]" />
                </div>
                <div>
                  <p className="font-bold text-sm leading-tight">100 CBSE Problems</p>
                  <p className="text-[11px] font-semibold text-[#6E563D] mt-0.5">
                    Easy +1 · Med +2 · Hard +3 Coins
                  </p>
                </div>
              </div>

              <div
                onClick={() => {
                  setViewMode('games');
                  setActiveGame('bubble_rush');
                }}
                className="rounded-2xl p-4 bg-gradient-to-br from-[#171310] to-[#32271E] border border-[#463628] text-white cursor-pointer hover:-translate-y-0.5 transition-all shadow-sm flex flex-col justify-between min-h-[112px]"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#FF6B00] text-white">
                    12s Speed
                  </span>
                  <Timer className="w-4 h-4 text-[#FFA116]" />
                </div>
                <div>
                  <p className="font-bold text-sm leading-tight">Bubble Number Rush</p>
                  <p className="text-[11px] text-[#C4BCB2] mt-0.5">
                    Pop 3 bubbles in order · +1 Coin
                  </p>
                </div>
              </div>

              <div
                onClick={() => {
                  setViewMode('games');
                  setActiveGame('english_arena');
                }}
                className="rounded-2xl p-4 bg-gradient-to-br from-[#3A2B1F] to-[#6B4F35] border border-[#8A6E4E] text-[#FAF7F2] cursor-pointer hover:-translate-y-0.5 transition-all shadow-sm flex flex-col justify-between min-h-[112px]"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/15 text-[#F5E8D5]">
                    Grammar
                  </span>
                  <Languages className="w-4 h-4 text-[#E1B683]" />
                </div>
                <div>
                  <p className="font-bold text-sm leading-tight">English Sentence Arena</p>
                  <p className="text-[11px] text-[#E5DDD2] mt-0.5">
                    Tenses &amp; word builder · +1 Coin
                  </p>
                </div>
              </div>

              <div
                onClick={() => {
                  setViewMode('games');
                  setActiveGame('rocket');
                }}
                className="rounded-2xl p-4 bg-gradient-to-br from-[#1C3826] to-[#2E5A3C] border border-[#57C76F]/40 text-white cursor-pointer hover:-translate-y-0.5 transition-all shadow-sm flex flex-col justify-between min-h-[112px]"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#57C76F] text-[#171310]">
                    Game
                  </span>
                  <Rocket className="w-4 h-4 text-[#93E2A2]" />
                </div>
                <div>
                  <p className="font-bold text-sm leading-tight">Multiplication Rocket</p>
                  <p className="text-[11px] text-emerald-100/80 mt-0.5">
                    Launch altitude · +1 Coin/solve
                  </p>
                </div>
              </div>
            </div>

            {/* Subject & Topic Pill Strip with Counts (Matches Screenshot Row) */}
            <div className="bg-white rounded-2xl border border-[#E6DFD3] p-3.5 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedSubjectKey('all')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    selectedSubjectKey === 'all'
                      ? 'bg-[#171310] text-white shadow-sm'
                      : 'bg-[#FAF7F2] text-[#5C544B] hover:bg-[#EFE9DF]'
                  }`}
                >
                  <span>All Topics</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                      selectedSubjectKey === 'all'
                        ? 'bg-white/20 text-white'
                        : 'bg-[#E6DFD3] text-[#171310]'
                    }`}
                  >
                    {problemMeta.totalInClass || 100}
                  </span>
                </button>

                {curriculum.subjects.map((subj) => {
                  const vis = getSubjectVisual(subj.subjectKey);
                  const Icon = vis.icon;
                  const count = problemMeta.subjectCounts?.[subj.subjectKey] || 0;
                  if (count === 0) return null;
                  const active = selectedSubjectKey === subj.subjectKey;
                  return (
                    <button
                      key={subj.subjectKey}
                      type="button"
                      onClick={() => setSelectedSubjectKey(subj.subjectKey)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                        active
                          ? 'bg-[#171310] text-white shadow-sm'
                          : 'bg-[#FAF7F2] text-[#5C544B] hover:bg-[#EFE9DF]'
                      }`}
                    >
                      <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#FF6B00]' : vis.text}`} />
                      <span>{subj.subjectName.replace(' (हिन्दी)', '')}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                          active ? 'bg-white/20 text-white' : 'bg-[#EAE2D6] text-[#6E655B]'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Search Bar + Difficulty + Status + X/100 Solved Counter + Pick Random */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-[#F0EAE0]">
                <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
                  <div className="relative flex-1 min-w-[180px] max-w-xs">
                    <Search className="w-3.5 h-3.5 text-[#9F8566] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={problemSearch}
                      onChange={(e) => setProblemSearch(e.target.value)}
                      placeholder="Search questions or topics..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-full bg-[#FAF7F2] border border-[#E6DFD3] text-xs text-[#171310] placeholder-[#9B9186] focus:outline-none focus:border-[#9F8566]"
                    />
                  </div>

                  <select
                    value={selectedDifficulty}
                    onChange={(e) => setSelectedDifficulty(e.target.value)}
                    className="px-3 py-1.5 rounded-full bg-[#FAF7F2] border border-[#E6DFD3] text-xs font-semibold text-[#5C544B] cursor-pointer focus:outline-none"
                  >
                    <option value="all">All Levels</option>
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>

                  <select
                    value={problemStatusFilter}
                    onChange={(e) => setProblemStatusFilter(e.target.value)}
                    className="px-3 py-1.5 rounded-full bg-[#FAF7F2] border border-[#E6DFD3] text-xs font-semibold text-[#5C544B] cursor-pointer focus:outline-none"
                  >
                    <option value="all">All Status</option>
                    <option value="unsolved">Todo</option>
                    <option value="solved">Solved</option>
                  </select>
                </div>

                <div className="flex items-center gap-3">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F3FBF3] border border-[#57C76F]/40 text-xs font-bold text-[#2E8F43]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#57C76F]" />
                    <span className="font-mono">
                      {problemMeta.solvedCount}/{problemMeta.totalInClass || 100} Solved
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={openRandomUnsolvedProblem}
                    title="Pick a random unsolved problem"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#171310] hover:bg-[#FF6B00] text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Shuffle className="w-3 h-3" />
                    <span>Pick One</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Clean Numbered Problemset Table (1..100 for Class N Only) */}
            <div className="bg-white rounded-2xl border border-[#E6DFD3] shadow-sm overflow-hidden">
              <div className="grid grid-cols-12 px-4 py-2.5 bg-[#FAF7F2] border-b border-[#EFE9DF] text-[11px] font-bold uppercase tracking-wider text-[#8E857B]">
                <div className="col-span-1 text-center">Done</div>
                <div className="col-span-7 sm:col-span-7">Title &amp; Chapter</div>
                <div className="col-span-2 text-right hidden sm:block">Acceptance</div>
                <div className="col-span-4 sm:col-span-2 text-right">Difficulty</div>
              </div>

              {loadingProblems ? (
                <div className="py-12 text-center text-xs text-[#8E857B]">
                  Loading 100 Class {classNumber} problems...
                </div>
              ) : filteredProblems.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <p className="text-sm font-bold text-[#171310]">No matching problems</p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSubjectKey('all');
                      setSelectedDifficulty('all');
                      setProblemStatusFilter('all');
                      setProblemSearch('');
                    }}
                    className="text-xs font-bold text-[#FF6B00] hover:underline cursor-pointer"
                  >
                    Reset filters
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-[#F3EDE3]">
                  {filteredProblems.map((q, idx) => {
                    const num = q.problemNumber || idx + 1;
                    const isFav = favoriteIds.includes(String(q._id));
                    const diffLabel =
                      q.difficulty === 'easy'
                        ? { text: 'Easy', cls: 'text-[#2E8F43]', coins: '+1🪙' }
                        : q.difficulty === 'hard'
                        ? { text: 'Hard', cls: 'text-[#DC2626]', coins: '+3🪙' }
                        : { text: 'Med.', cls: 'text-[#D97706]', coins: '+2🪙' };
                    return (
                      <div
                        key={q._id}
                        onClick={() => openProblemFromSet(q)}
                        className={`grid grid-cols-12 items-center px-4 py-3 text-sm transition-colors cursor-pointer group ${
                          idx % 2 === 1 ? 'bg-[#FAF7F2]/55' : 'bg-white'
                        } hover:bg-[#FFF5EA]`}
                      >
                        <div className="col-span-1 flex justify-center">
                          {q.isLockedForUser ? (
                            <Lock className="w-4 h-4 text-[#D97706]" />
                          ) : q.isSolved ? (
                            <CheckCircle2 className="w-4 h-4 text-[#57C76F]" />
                          ) : (
                            <span className="w-2 h-2 rounded-full bg-[#DFD6C7] group-hover:bg-[#FF6B00] transition-colors" />
                          )}
                        </div>

                        <div className="col-span-7 sm:col-span-7 min-w-0 pr-3">
                          <p className="font-semibold text-[#171310] group-hover:text-[#FF6B00] transition-colors truncate flex items-center gap-1.5">
                            <span className="font-mono text-xs text-[#8E857B]">
                              {num}.
                            </span>
                            <span className="truncate">{q.question}</span>
                            {q.isLockedForUser && (
                              <span className="shrink-0 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#FFF1E6] text-[9px] font-extrabold text-[#C84B00]">
                                <Crown className="w-2.5 h-2.5" />
                                PRO
                              </span>
                            )}
                          </p>
                          <div className="flex items-center gap-2 mt-0.5 text-[10px] text-[#8E857B]">
                            <span className="uppercase font-bold text-[#9F8566]">
                              {q.subjectKey}
                            </span>
                            <span>·</span>
                            <span className="truncate">{q.topic}</span>
                          </div>
                        </div>

                        <div className="col-span-2 text-right hidden sm:block font-mono text-xs text-[#6E655B]">
                          {q.acceptanceRate ? `${q.acceptanceRate.toFixed(1)}%` : '74.2%'}
                        </div>

                        <div className="col-span-4 sm:col-span-2 flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => handleToggleListBookmark('favorite', q._id, e)}
                            title={isFav ? 'Remove from Favorite' : 'Add to Favorite'}
                            className="p-1 rounded-md hover:bg-[#EFE9DF] cursor-pointer"
                          >
                            <Star
                              className={`w-3.5 h-3.5 ${
                                isFav ? 'text-[#FFA116] fill-[#FFA116]' : 'text-[#C4BCB2]'
                              }`}
                            />
                          </button>
                          <span className={`text-xs font-bold ${diffLabel.cls}`}>
                            {diffLabel.text}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-[#FAF3E8] border border-[#E6D7C3] text-[10px] font-bold text-[#9F8566]">
                            {diffLabel.coins}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right Sidebar Column (Fixed/Sticky while Problems scroll) */}
          <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-20 lg:self-start lg:max-h-[calc(100vh-5.5rem)] lg:overflow-y-auto hide-scrollbar">
            <SchoolAttendanceCalendarCard
              monthStr={workspaceStats.month}
              presentDates={workspaceStats.presentDates}
              todayStr={workspaceStats.todayStr}
              attendanceMarkedToday={workspaceStats.attendanceMarkedToday}
              onMarkAttendance={handleMarkAttendanceInline}
              markingAttendance={markingAttendance}
            />

            {/* Subject & Weak Topic Insights Card */}
            <div className="bg-white rounded-3xl border border-[#E6DFD3] p-5 shadow-card space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#9F8566]">
                    Class {classNumber} Mastery
                  </p>
                  <h3 className="text-sm font-bold text-[#171310]">
                    Syllabus Progress &amp; Focus Areas
                  </h3>
                </div>
                <Trophy className="w-4 h-4 text-[#FF6B00]" />
              </div>

              <div className="space-y-2.5">
                <div className="flex justify-between text-xs font-semibold text-[#5C544B]">
                  <span>Completed</span>
                  <span className="font-mono font-bold text-[#171310]">
                    {problemMeta.solvedCount} / {problemMeta.totalInClass || 100}
                  </span>
                </div>
                <ProgressBar
                  value={problemMeta.solvedCount}
                  max={problemMeta.totalInClass || 100}
                  color="#57C76F"
                />
              </div>

              {curriculum.weakTopics?.length > 0 ? (
                <div className="pt-3 border-t border-[#EFE9DF] space-y-2">
                  <p className="text-[11px] font-bold text-[#8A6E4E]">Recommended Revision</p>
                  {curriculum.weakTopics.slice(0, 3).map((wt) => (
                    <button
                      key={`${wt.subjectKey}-${wt.topic}`}
                      type="button"
                      onClick={() => setSelectedSubjectKey(wt.subjectKey)}
                      className="w-full text-left px-3 py-2 rounded-xl bg-[#FAF7F2] hover:bg-[#FFF5EA] border border-[#E6DFD3] text-xs flex items-center justify-between cursor-pointer"
                    >
                      <span className="font-semibold text-[#171310] truncate pr-2">
                        {wt.topic}
                      </span>
                      <span className="text-[10px] font-bold text-[#FF6B00] shrink-0">
                        Practice →
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#8E857B] pt-2 border-t border-[#EFE9DF]">
                  Solve Class {classNumber} problems to earn <strong>+1 Coin (Easy)</strong>,{' '}
                  <strong>+2 Coins (Medium)</strong>, and <strong>+3 Coins (Hard)</strong> per unique solve!
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════ VIEW 1: SUBJECTS & CHAPTERS (SCREEN 2 REFERENCE) ══════════════════ */}
      {viewMode === 'curriculum' && !activeChapter && (
        <div className="space-y-6">
          {/* Subject Pills Filtered Strictly to Selected Class 3-10 */}
          <div className="flex flex-wrap items-center gap-2 bg-white p-2.5 rounded-2xl border border-[#E6DFD3] shadow-sm">
            {curriculum.subjects.map((subj) => {
              const vis = getSubjectVisual(subj.subjectKey);
              const Icon = vis.icon;
              const active = selectedSubjectKey === subj.subjectKey;
              return (
                <button
                  key={subj.subjectKey}
                  type="button"
                  onClick={() => {
                    setSelectedSubjectKey(subj.subjectKey);
                    setSearchParams({ mode: 'curriculum', subject: subj.subjectKey });
                  }}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    active
                      ? 'bg-[#171310] text-white shadow-sm'
                      : 'text-[#5C544B] hover:bg-[#FAF7F2] hover:text-[#171310]'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-[#FF6B00]' : vis.text}`} />
                  <span>{subj.subjectName}</span>
                  {subj.isOptional && (
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/15 opacity-80">
                      Optional
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {activeSubjectObj && (
            <div className="space-y-5">
              {/* Warm ACE Subject Banner (Mirrors Screen 2 Hero Banner in Espresso/Gold Theme) */}
              <div className="rounded-3xl bg-gradient-to-r from-[#171310] via-[#3A2B1F] to-[#8C6D46] text-[#FAF7F2] p-6 sm:p-8 border border-[#463628] shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                <div className="space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D8B692]">
                    Class {classNumber} · {activeSubjectObj.subjectName}
                  </span>
                  <h2 className="font-serif text-2xl sm:text-3xl font-semibold">
                    Let’s Make {activeSubjectObj.subjectName} Fun!
                  </h2>
                  <p className="text-xs text-[#E5DDD2] max-w-xl">
                    {activeSubjectObj.stats?.attempted > 0
                      ? `Accuracy: ${activeSubjectObj.stats.accuracy}% across ${activeSubjectObj.stats.attempted} saved attempts · Adaptive level: ${activeSubjectObj.stats.recommendedDifficulty.toUpperCase()}`
                      : 'Choose any chapter below to solve curated CBSE/NCERT questions with instant step-by-step explanations.'}
                  </p>
                </div>

                {/* Adaptive Difficulty Selector */}
                <div className="flex flex-col items-start sm:items-end gap-2 shrink-0">
                  <div className="flex items-center gap-1.5 bg-black/25 p-1 rounded-xl border border-white/10">
                    {DIFFICULTY_OPTIONS.map((diff) => (
                      <button
                        key={diff}
                        type="button"
                        onClick={() => setSelectedDifficulty(diff)}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-bold capitalize transition-colors cursor-pointer ${
                          selectedDifficulty === diff
                            ? 'bg-[#FF6B00] text-white'
                            : 'text-[#D4CCC1] hover:text-white'
                        }`}
                      >
                        {diff}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => startChapterPractice('')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FAF7F2] text-[#171310] hover:bg-white text-xs font-bold shadow cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#FF6B00]" />
                    <span>Quick Subject Mix</span>
                  </button>
                </div>
              </div>

              {/* Chapters List (Mirrors Screen 2 Rounded Cards with Progress Bar & Circular > Button) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(activeSubjectObj.chapters || []).map((ch) => {
                  const vis = getSubjectVisual(activeSubjectObj.subjectKey);
                  const Icon = vis.icon;
                  return (
                    <motion.div
                      key={ch.title}
                      whileHover={{ y: -2 }}
                      onClick={() => startChapterPractice(ch.title)}
                      className="p-5 rounded-2xl bg-white border border-[#E6DFD3] hover:border-[#9F8566] shadow-sm hover:shadow-md transition-all cursor-pointer flex items-center justify-between gap-4 group"
                    >
                      <div className="flex items-start gap-4 min-w-0 flex-1">
                        <div
                          className={`w-12 h-12 rounded-2xl ${vis.bg} ${vis.text} border ${vis.border} flex items-center justify-center shrink-0 font-bold`}
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#9F8566]">
                            Chapter {ch.chapterNo}
                          </span>
                          <h3 className="text-sm font-bold text-[#171310] leading-snug group-hover:text-[#FF6B00] transition-colors">
                            {ch.title}
                          </h3>
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {(ch.topics || []).slice(0, 3).map((tp) => (
                              <span
                                key={tp}
                                className="px-2 py-0.5 rounded-full bg-[#FAF7F2] border border-[#EAE2D6] text-[10px] text-[#6E655B]"
                              >
                                {tp}
                              </span>
                            ))}
                          </div>
                          <div className="mt-3">
                            <ProgressBar
                              value={ch.correct || 0}
                              max={Math.max(5, ch.attempted || 5)}
                              color="#FF6B00"
                            />
                            <span className="text-[10px] text-[#8E857B] font-semibold mt-1 block">
                              {ch.attempted > 0
                                ? `${ch.correct}/${ch.attempted} solved (${ch.accuracy}% accuracy)`
                                : 'Ready to start'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <span className="w-10 h-10 rounded-full bg-[#171310] group-hover:bg-[#FF6B00] text-white flex items-center justify-center shrink-0 transition-colors shadow-sm">
                        <ChevronRight className="w-5 h-5" />
                      </span>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ══════════════════ ACTIVE QUESTION RUNNER (PROBLEMS & CHAPTERS) ══════════════════ */}
      {(viewMode === 'problems' || viewMode === 'curriculum') && activeChapter && (
        <div className="bg-white rounded-3xl border border-[#E6DFD3] p-6 sm:p-8 shadow-card space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EFE9DF]">
            <button
              type="button"
              onClick={() => setActiveChapter(null)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5C544B] hover:text-[#171310] cursor-pointer self-start"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>
                {viewMode === 'problems'
                  ? `Back to Class ${classNumber} Problems`
                  : `Back to ${activeSubjectObj?.subjectName || 'Chapters'}`}
              </span>
            </button>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              {currentQuestion?._id && (
                <>
                  <button
                    type="button"
                    onClick={() => handleToggleListBookmark('favorite', currentQuestion._id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border font-bold cursor-pointer ${
                      favoriteIds.includes(String(currentQuestion._id))
                        ? 'bg-[#FFF5E8] border-[#FFA116] text-[#B45309]'
                        : 'bg-[#FAF7F2] border-[#E6DFD3] text-[#6E655B]'
                    }`}
                  >
                    <Star
                      className={`w-3.5 h-3.5 ${
                        favoriteIds.includes(String(currentQuestion._id))
                          ? 'text-[#FFA116] fill-[#FFA116]'
                          : ''
                      }`}
                    />
                    <span>Favorite</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleListBookmark('best-questions', currentQuestion._id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border font-bold cursor-pointer ${
                      bestIds.includes(String(currentQuestion._id))
                        ? 'bg-[#F3FBF3] border-[#57C76F] text-[#2E8F43]'
                        : 'bg-[#FAF7F2] border-[#E6DFD3] text-[#6E655B]'
                    }`}
                  >
                    <ListChecks className="w-3.5 h-3.5" />
                    <span>Best Q</span>
                  </button>
                </>
              )}
              {currentQuestion?.problemNumber && (
                <span className="px-2.5 py-1 rounded-full bg-[#171310] text-[#FAF7F2] font-mono font-bold">
                  Problem #{currentQuestion.problemNumber}
                </span>
              )}
              <span className="px-2.5 py-1 rounded-full bg-[#FAF3E8] border border-[#E1C29B] text-[#8A6E4E] font-bold">
                Class {classNumber} · {currentQuestion?.chapter || activeChapter}
              </span>
              <span className="font-mono font-bold text-[#7A7168]">
                {qIndex + 1} / {Math.max(1, practiceQuestions.length)}
              </span>
            </div>
          </div>

          {currentQuestion ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className="px-2.5 py-0.5 rounded-full bg-[#FFF1E6] text-[#FF6B00] font-bold uppercase">
                  {currentQuestion.questionType?.replace('_', ' ') || 'MCQ'}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#FAF7F2] border border-[#E6DFD3] text-[#5C544B] font-semibold capitalize">
                  {currentQuestion.difficulty || 'medium'}
                </span>
                {currentQuestion.topic && (
                  <span className="text-[#8E857B] font-medium">
                    · Topic: {currentQuestion.topic}
                  </span>
                )}
              </div>

              <h3 className="text-lg sm:text-2xl font-bold text-[#171310] leading-snug">
                {currentQuestion.question}
              </h3>

              {/* Typed Answer for Fill-in-the-blank & Numerical Questions */}
              {['fill_blank', 'numerical'].includes(currentQuestion.questionType) &&
              (!currentQuestion.options || currentQuestion.options.length === 0) ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSubmitPracticeAnswer(typedInput);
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
                      className="btn-primary !px-6 !py-2.5 text-xs shrink-0"
                    >
                      {checking ? 'Checking...' : 'Check Answer'}
                    </button>
                  )}
                </form>
              ) : (
                /* Options Grid for MCQ / True-False / Word Problem / Sentence Fix / Ordering */
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(currentQuestion.options || []).map((opt) => {
                    const picked = submittedAnswer === opt;
                    const isCorrectOpt =
                      checkResult &&
                      String(checkResult.correctAnswer).trim().toLowerCase() ===
                        String(opt).trim().toLowerCase();

                    let style =
                      'bg-[#FAF7F2]/65 border-[#E6DFD3] hover:border-[#9F8566] text-[#171310]';
                    if (checkResult) {
                      if (isCorrectOpt) {
                        style = 'bg-[#F3FBF3] border-[#57C76F] text-emerald-950 font-bold';
                      } else if (picked && !checkResult.isCorrect) {
                        style = 'bg-red-50 border-red-300 text-red-700';
                      } else {
                        style = 'bg-gray-50 border-gray-200 text-gray-400';
                      }
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={Boolean(checkResult) || checking}
                        onClick={() => handleSubmitPracticeAnswer(opt)}
                        className={`p-4 rounded-xl border text-sm font-semibold text-left transition-all flex items-center justify-between gap-2 cursor-pointer ${style}`}
                      >
                        <span>{opt}</span>
                        {checkResult && isCorrectOpt && (
                          <CheckCircle2 className="w-4 h-4 text-[#57C76F] shrink-0" />
                        )}
                        {checkResult && picked && !checkResult.isCorrect && (
                          <XCircle className="w-4 h-4 text-red-500 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Server-Verified Result, Explanation & Adaptive Feedback */}
              {checkResult && (
                <div
                  className={`p-5 rounded-2xl border space-y-3 ${
                    checkResult.isCorrect
                      ? 'bg-[#F3FBF3] border-[#57C76F]/50 text-emerald-950'
                      : 'bg-amber-50 border-amber-200 text-amber-950'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-sm flex flex-wrap items-center gap-2">
                        {checkResult.isCorrect ? (
                          <>
                            <span>🎉 Correct Answer!</span>
                            {checkResult.earnedCoinsThisSolve > 0 ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FF6B00] text-white text-[11px] font-extrabold">
                                +{checkResult.earnedCoinsThisSolve} ACE Coin
                                {checkResult.earnedCoinsThisSolve > 1 ? 's' : ''} &amp; +
                                {checkResult.earnedCoinsThisSolve * 5} XP
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-200/70 text-emerald-900 text-[11px] font-bold">
                                Already Solved · Practice Verified
                              </span>
                            )}
                          </>
                        ) : (
                          `Correct Answer: ${checkResult.correctAnswer}`
                        )}
                      </p>
                      <p className="text-xs sm:text-sm mt-1 opacity-90">
                        {checkResult.explanation}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleNextPracticeQuestion}
                      className="btn-primary !py-2.5 !px-5 !text-xs shrink-0"
                    >
                      {qIndex + 1 < practiceQuestions.length
                        ? 'Next Question →'
                        : 'Finish Chapter ✓'}
                    </button>
                  </div>

                  {checkResult.adaptive?.message && (
                    <div className="pt-2 border-t border-black/10 text-[11px] font-semibold flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#FF6B00]" />
                      <span>Adaptive Tip: {checkResult.adaptive.message}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Inline Problem Discuss & Student Thoughts Section */}
              {currentQuestion?._id && (
                <div className="pt-5 mt-5 border-t border-[#EFE9DF] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#171310]">
                      <MessageSquare className="w-4 h-4 text-[#FF6B00]" />
                      <span>
                        Discuss Problem #{currentQuestion.problemNumber || qIndex + 1} (
                        {problemDiscussThreads.reduce(
                          (acc, p) => acc + 1 + (p.comments?.length || 0),
                          0
                        )}
                        )
                      </span>
                    </div>
                    <Link
                      to={`/dashboard/discuss?problemId=${currentQuestion._id}`}
                      className="text-[11px] font-bold text-[#FF6B00] hover:underline"
                    >
                      Open Discuss Board →
                    </Link>
                  </div>

                  <form onSubmit={handleSubmitInlineThought} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={inlineThoughtText}
                      onChange={(e) => setInlineThoughtText(e.target.value)}
                      placeholder="Share how you solved this or ask a doubt..."
                      className="flex-1 px-3.5 py-2 rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] text-xs focus:outline-none focus:border-[#9F8566]"
                    />
                    <button
                      type="submit"
                      disabled={postingInlineThought || !inlineThoughtText.trim()}
                      className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#171310] hover:bg-[#FF6B00] text-white text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer shrink-0"
                    >
                      <Send className="w-3 h-3" />
                      <span>{postingInlineThought ? 'Posting...' : 'Comment'}</span>
                    </button>
                  </form>

                  {problemDiscussThreads.length > 0 && (
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                      {problemDiscussThreads.map((thread) => (
                        <div
                          key={thread._id}
                          className="p-3 rounded-xl bg-[#FAF7F2]/80 border border-[#EAE2D6] space-y-2 text-xs"
                        >
                          <div>
                            <span className="font-bold text-[#171310]">{thread.authorName}</span>
                            <span className="text-[#8E857B] mx-1.5">·</span>
                            <span className="text-[#5C544B]">{thread.content}</span>
                          </div>
                          {(thread.comments || []).map((c) => (
                            <div
                              key={c._id || `${c.authorName}-${c.createdAt}`}
                              className="pl-3 border-l-2 border-[#D8B692] text-[#2C241D]"
                            >
                              <strong className="text-[#171310]">{c.authorName}:</strong> {c.text}
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="py-12 text-center text-xs text-[#6B7280]">
              Loading questions for Class {classNumber}...
            </div>
          )}
        </div>
      )}

      {/* ══════════════════ VIEW 2: SUBJECT GAMES ARCADE ══════════════════ */}
      {viewMode === 'games' && (
        <div className="space-y-5">
          {/* Interactive Game Selector Tabs */}
          <div className="flex flex-wrap gap-2 bg-white p-2.5 rounded-2xl border border-[#E6DFD3] shadow-sm">
            {[
              { id: 'bubble_rush', label: '🫧 Bubble Number Rush (12s)' },
              { id: 'rocket', label: '🚀 Multiplication Rocket' },
              { id: 'pair_match', label: '🧩 Fraction / Science / Hindi Match' },
              { id: 'english_arena', label: '✍️ English Sentence & Tenses' },
              { id: 'hindi_words', label: '🔤 Hindi शब्द बनाओ' },
              ...(classNumber >= 6
                ? [{ id: 'computer_code', label: '💻 Code & Cyber Detective' }]
                : []),
            ].map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setActiveGame(g.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeGame === g.id
                    ? 'bg-[#171310] text-white shadow-sm'
                    : 'bg-[#FAF7F2] text-[#5C544B] hover:text-[#171310]'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>

          {/* GAME 1: 12-Second Bubble Number Rush (Ascending or Descending) */}
          {activeGame === 'bubble_rush' && (
            <div className="bg-white rounded-3xl border border-[#E6DFD3] p-6 sm:p-8 shadow-card space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#EFE9DF]">
                <div>
                  <h2 className="text-xl font-bold text-[#171310]">
                    🫧 Bubble Number Rush (Class {classNumber})
                  </h2>
                  <p className="text-xs text-[#6B7280] mt-1">
                    Pop the 3 bubbles in{' '}
                    <strong>{bubbleOrderMode === 'asc' ? 'ASCENDING' : 'DESCENDING'}</strong> order
                    within 12 seconds.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="bg-[#FAF7F2] p-1 rounded-xl border border-[#E6DFD3] flex text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setBubbleOrderMode('asc')}
                      className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                        bubbleOrderMode === 'asc' ? 'bg-[#171310] text-white' : 'text-[#5C544B]'
                      }`}
                    >
                      Ascending
                    </button>
                    <button
                      type="button"
                      onClick={() => setBubbleOrderMode('desc')}
                      className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                        bubbleOrderMode === 'desc' ? 'bg-[#171310] text-white' : 'text-[#5C544B]'
                      }`}
                    >
                      Descending
                    </button>
                  </div>

                  <span className="px-3 py-1.5 rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] text-xs font-bold">
                    Combo: <span className="text-[#FF6B00]">{bubbleStreak}🔥</span>
                  </span>

                  <span
                    className={`px-3 py-1.5 rounded-xl border text-xs font-black font-mono flex items-center gap-1 ${
                      bubbleTimeLeft <= 4 && bubbleStatus === 'playing'
                        ? 'bg-red-50 border-red-300 text-red-600 animate-pulse'
                        : 'bg-[#FFF1E6] border-[#FFD9B3] text-[#FF6B00]'
                    }`}
                  >
                    <Timer className="w-3.5 h-3.5" />
                    {bubbleTimeLeft}s
                  </span>
                </div>
              </div>

              {bubbleStatus === 'idle' ? (
                <div className="py-10 text-center space-y-4">
                  <p className="text-sm text-[#5C544B]">
                    Class {classNumber} level expressions ready! Solve all 3 in order before 12 seconds run out.
                  </p>
                  <button
                    type="button"
                    onClick={startBubbleRound}
                    className="btn-primary !px-7 !py-3 text-sm font-bold"
                  >
                    Start 12-Second Round ▶
                  </button>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 py-4 max-w-3xl mx-auto">
                    {bubbleRound.bubbles.map((b, idx) => {
                      const poppedIdx = bubblePickedIds.indexOf(b.id);
                      const isPopped = poppedIdx !== -1;
                      return (
                        <motion.button
                          key={b.id}
                          type="button"
                          disabled={isPopped || bubbleStatus !== 'playing'}
                          onClick={() => handlePopBubble(b)}
                          animate={
                            bubbleStatus === 'playing' && !isPopped
                              ? { y: [0, -8, 0] }
                              : { y: 0 }
                          }
                          transition={{
                            duration: 2.1 + idx * 0.35,
                            repeat: Infinity,
                            ease: 'easeInOut',
                          }}
                          className={`mx-auto w-40 h-40 sm:w-44 sm:h-44 rounded-full bg-gradient-to-br ${
                            BUBBLE_STYLES[idx % BUBBLE_STYLES.length]
                          } text-white shadow-xl flex flex-col items-center justify-center p-4 border-4 border-white/60 transition-all cursor-pointer ${
                            isPopped ? 'opacity-35 scale-90 cursor-default' : 'hover:scale-105'
                          }`}
                        >
                          <span className="text-[10px] font-bold uppercase opacity-85 mb-1">
                            {b.op}
                          </span>
                          <span className="text-2xl sm:text-3xl font-black font-mono">
                            {b.expr}
                          </span>
                          {bubbleStatus !== 'playing' && (
                            <span className="mt-1 px-2 py-0.5 rounded-full bg-black/35 text-xs font-bold">
                              = {b.value}
                            </span>
                          )}
                          {isPopped && (
                            <span className="mt-1 text-xs font-bold bg-white text-[#2E8F43] px-2 py-0.5 rounded-full">
                              #{poppedIdx + 1} ✓
                            </span>
                          )}
                        </motion.button>
                      );
                    })}
                  </div>

                  {bubbleStatus !== 'playing' && (
                    <div
                      className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        bubbleStatus === 'won'
                          ? 'bg-[#F3FBF3] border-[#57C76F]/50 text-emerald-950'
                          : 'bg-red-50 border-red-200 text-red-900'
                      }`}
                    >
                      <div className="text-xs sm:text-sm">
                        <p className="font-bold">
                          {bubbleStatus === 'won'
                            ? '🎉 Round Won! Score saved.'
                            : bubbleStatus === 'timeout'
                            ? '⏱ Time ran out!'
                            : 'Oops — check the order and try again!'}
                        </p>
                        <p className="mt-0.5 opacity-90">
                          Correct order:{' '}
                          {targetBubbleSequence
                            .map((id) => {
                              const found = bubbleRound.bubbles.find((b) => b.id === id);
                              return `${found?.expr} (= ${found?.value})`;
                            })
                            .join('  →  ')}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={startBubbleRound}
                        className="btn-primary !py-2.5 !px-5 text-xs shrink-0"
                      >
                        Next Round →
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* GAME 2: Multiplication Rocket */}
          {activeGame === 'rocket' && (
            <div className="bg-white rounded-3xl border border-[#E6DFD3] p-6 sm:p-8 shadow-card space-y-6">
              <div className="flex items-center justify-between border-b border-[#EFE9DF] pb-4">
                <div>
                  <h2 className="text-xl font-bold text-[#171310] flex items-center gap-2">
                    <Rocket className="w-5 h-5 text-[#FF6B00]" />
                    Multiplication Rocket
                  </h2>
                  <p className="text-xs text-[#6B7280] mt-1">
                    Each correct answer boosts your rocket higher toward 500 km Orbit!
                  </p>
                </div>
                <span className="px-3.5 py-1.5 rounded-xl bg-[#171310] text-[#D8B692] text-xs font-mono font-bold">
                  Altitude: {rocketAltitude} km
                </span>
              </div>

              <div className="w-full h-3 rounded-full bg-[#FAF7F2] border border-[#E6DFD3] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#FF6B00] to-[#57C76F] transition-all duration-500"
                  style={{ width: `${(rocketAltitude / 500) * 100}%` }}
                />
              </div>

              <div className="text-center py-4 space-y-5">
                <h3 className="text-3xl font-black font-mono text-[#171310]">
                  {rocketProblem.question}
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-xl mx-auto">
                  {rocketProblem.options.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      disabled={Boolean(rocketAnswerResult)}
                      onClick={() => handleRocketOption(opt)}
                      className={`p-4 rounded-2xl border text-base font-bold font-mono cursor-pointer transition-all ${
                        rocketAnswerResult && String(opt) === String(rocketProblem.answer)
                          ? 'bg-[#F3FBF3] border-[#57C76F] text-emerald-950'
                          : rocketAnswerResult?.picked === opt && !rocketAnswerResult.ok
                          ? 'bg-red-50 border-red-300 text-red-600'
                          : 'bg-[#FAF7F2] border-[#E6DFD3] hover:border-[#FF6B00] text-[#171310]'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>

                {rocketAnswerResult && (
                  <button
                    type="button"
                    onClick={() => {
                      setRocketProblem(generateMathProblem(classBand, 'multiplication'));
                      setRocketAnswerResult(null);
                    }}
                    className="btn-primary !px-6 !py-2.5 text-xs"
                  >
                    Next Boost Question →
                  </button>
                )}
              </div>
            </div>
          )}

          {/* GAME 3: Interactive Pair Matcher (Fraction Match / Science Match / Hindi Antonyms) */}
          {activeGame === 'pair_match' && (
            <div className="bg-white rounded-3xl border border-[#E6DFD3] p-6 sm:p-8 shadow-card space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EFE9DF]">
                <div>
                  <h2 className="text-lg sm:text-xl font-bold text-[#171310]">
                    🧩 Subject Match-Up Arena
                  </h2>
                  <p className="text-xs text-[#6B7280]">
                    Tap one tile on the left and its matching answer on the right!
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5 bg-[#FAF7F2] p-1 rounded-xl border border-[#E6DFD3]">
                  {[
                    { id: 'fraction', label: 'Fraction Match' },
                    { id: 'science', label: 'Science Match-Up' },
                    { id: 'hindi', label: 'विलोम जोड़ी (Hindi)' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMatchMode(m.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                        matchMode === m.id ? 'bg-[#171310] text-white' : 'text-[#5C544B]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 max-w-2xl mx-auto">
                <div className="space-y-3">
                  {matchData.pairs.map((p) => {
                    const done = matchedIds.includes(p.id);
                    const picked = selectedLeftId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        disabled={done}
                        onClick={() => setSelectedLeftId(p.id)}
                        className={`w-full p-4 rounded-xl border text-sm font-bold text-left transition-all cursor-pointer ${
                          done
                            ? 'bg-[#F3FBF3] border-[#57C76F] text-emerald-800 opacity-65'
                            : picked
                            ? 'bg-[#171310] text-white border-[#171310]'
                            : 'bg-[#FAF7F2] border-[#E6DFD3] hover:border-[#FF6B00] text-[#171310]'
                        }`}
                      >
                        {p.left} {done && '✓'}
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-3">
                  {matchData.rightShuffled.map((r) => {
                    const done = matchedIds.includes(r.id);
                    return (
                      <button
                        key={r.id}
                        type="button"
                        disabled={done || !selectedLeftId}
                        onClick={() => handlePickPairRight(r)}
                        className={`w-full p-4 rounded-xl border text-sm font-bold text-left transition-all cursor-pointer ${
                          done
                            ? 'bg-[#F3FBF3] border-[#57C76F] text-emerald-800 opacity-65'
                            : selectedLeftId
                            ? 'bg-white border-[#9F8566] hover:border-[#FF6B00] text-[#171310]'
                            : 'bg-white border-[#E6DFD3] text-[#6E655B]'
                        }`}
                      >
                        {r.label} {done && '✓'}
                      </button>
                    );
                  })}
                </div>
              </div>

              {matchedIds.length === matchData.pairs.length && (
                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMatchedIds([]);
                      setSelectedLeftId(null);
                      setMatchMode((prev) => (prev === 'fraction' ? 'science' : 'fraction'));
                      trackGameStarted({ ...GAME_META.pair_match, classNumber });
                    }}
                    className="btn-primary !px-6 !py-2.5 text-xs"
                  >
                    Play Next Match Set →
                  </button>
                </div>
              )}
            </div>
          )}

          {/* GAME 4: English Sentence Builder, Tense Switch & Grammar Detective */}
          {activeGame === 'english_arena' && currentEng && (
            <div className="bg-white rounded-3xl border border-[#E6DFD3] p-6 sm:p-8 shadow-card space-y-5">
              <div className="flex items-center justify-between border-b border-[#EFE9DF] pb-4">
                <div>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#FAF3E8] border border-[#E1C29B] text-[#8A6E4E] text-[10px] font-bold uppercase">
                    {currentEng.tenseHint}
                  </span>
                  <h2 className="text-lg font-bold text-[#171310] mt-1">{currentEng.prompt}</h2>
                </div>
                <span className="text-xs font-mono text-[#8E857B]">
                  {engIdx + 1} / {engChallenges.length}
                </span>
              </div>

              {currentEng.type === 'scramble' ? (
                <div className="space-y-4">
                  <div className="min-h-[68px] p-4 rounded-2xl bg-[#FAF7F2] border-2 border-dashed border-[#DCD2C3] flex flex-wrap gap-2">
                    {scrambledPicked.length === 0 ? (
                      <span className="text-xs text-[#8E857B]">
                        Tap words below to construct your sentence...
                      </span>
                    ) : (
                      scrambledPicked.map((wObj) => (
                        <button
                          key={wObj.uid}
                          type="button"
                          onClick={() =>
                            engResult === null &&
                            setScrambledPicked((p) => p.filter((x) => x.uid !== wObj.uid))
                          }
                          className="px-3.5 py-2 rounded-xl bg-[#171310] text-white text-sm font-semibold cursor-pointer"
                        >
                          {wObj.word}
                        </button>
                      ))
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {engWordPool.map((wObj) => {
                      const used = scrambledPicked.some((p) => p.uid === wObj.uid);
                      return (
                        <button
                          key={wObj.uid}
                          type="button"
                          disabled={used || engResult !== null}
                          onClick={() => setScrambledPicked((p) => [...p, wObj])}
                          className={`px-4 py-2 rounded-xl border text-sm font-bold cursor-pointer ${
                            used
                              ? 'bg-gray-100 border-gray-200 text-gray-300'
                              : 'bg-white border-[#DCD2C3] hover:border-[#FF6B00] text-[#171310]'
                          }`}
                        >
                          {wObj.word}
                        </button>
                      );
                    })}
                  </div>

                  {engResult === null && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setScrambledPicked([])}
                        className="btn-secondary !py-2.5 !px-4 !text-xs flex items-center gap-1"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Clear
                      </button>
                      <button
                        type="button"
                        disabled={scrambledPicked.length !== engWordPool.length}
                        onClick={handleSubmitEnglishGame}
                        className="btn-primary !py-2.5 !px-6 !text-xs disabled:opacity-50"
                      >
                        Check Sentence
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="p-5 rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] text-base font-semibold text-[#171310]">
                    {currentEng.type === 'complete'
                      ? currentEng.sentence
                      : `"${currentEng.statement}"`}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {currentEng.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        disabled={engResult !== null}
                        onClick={() => setEngChoice(opt)}
                        className={`p-4 rounded-xl border text-sm font-bold text-left cursor-pointer ${
                          engChoice === opt
                            ? 'bg-[#171310] text-white border-[#171310]'
                            : 'bg-white border-[#E6DFD3] hover:border-[#9F8566]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                  {engResult === null && (
                    <button
                      type="button"
                      disabled={!engChoice}
                      onClick={handleSubmitEnglishGame}
                      className="btn-primary !py-2.5 !px-6 !text-xs disabled:opacity-50"
                    >
                      Check Answer
                    </button>
                  )}
                </div>
              )}

              {engResult && (
                <div
                  className={`p-4 rounded-2xl border flex items-center justify-between gap-4 ${
                    engResult === 'correct'
                      ? 'bg-[#F3FBF3] border-[#57C76F]/50 text-emerald-950'
                      : 'bg-red-50 border-red-200 text-red-900'
                  }`}
                >
                  <div className="text-xs sm:text-sm">
                    <p className="font-bold">
                      {engResult === 'correct' ? '✓ Well done!' : 'Review carefully:'}
                    </p>
                    <p>
                      {currentEng.type === 'scramble'
                        ? `Correct: "${currentEng.correctSentence}"`
                        : currentEng.reason || `Answer: ${currentEng.answer}`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEngIdx((i) => (i + 1) % engChallenges.length);
                      setScrambledPicked([]);
                      setEngChoice('');
                      setEngResult(null);
                    }}
                    className="btn-primary !py-2.5 !px-5 !text-xs shrink-0"
                  >
                    Next →
                  </button>
                </div>
              )}
            </div>
          )}

          {/* GAME 5: Hindi Word Builder (शब्द बनाओ) */}
          {activeGame === 'hindi_words' && currentHindiWord && (
            <div className="bg-white rounded-3xl border border-[#E6DFD3] p-6 sm:p-8 shadow-card space-y-5">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-[#171310]">
                  🔤 शब्द बनाओ (Hindi Word Builder)
                </h2>
                <p className="text-xs text-[#6B7280] mt-1">
                  अक्षरों को सही क्रम में जोड़कर सार्थक हिन्दी शब्द बनाएँ · Hint (English):{' '}
                  <strong>{currentHindiWord.meaning}</strong>
                </p>
              </div>

              <div className="min-h-[68px] p-4 rounded-2xl bg-[#FAF7F2] border-2 border-dashed border-[#DCD2C3] flex flex-wrap gap-2">
                {hindiPicked.length === 0 ? (
                  <span className="text-xs text-[#8E857B]">अक्षर चुनें...</span>
                ) : (
                  hindiPicked.map((t) => (
                    <button
                      key={t.uid}
                      type="button"
                      onClick={() =>
                        !hindiStatus && setHindiPicked((p) => p.filter((x) => x.uid !== t.uid))
                      }
                      className="px-4 py-2 rounded-xl bg-[#171310] text-white text-base font-bold cursor-pointer"
                    >
                      {t.s}
                    </button>
                  ))
                )}
              </div>

              <div className="flex flex-wrap gap-2.5">
                {hindiTiles.map((t) => {
                  const used = hindiPicked.some((p) => p.uid === t.uid);
                  return (
                    <button
                      key={t.uid}
                      type="button"
                      disabled={used || Boolean(hindiStatus)}
                      onClick={() => setHindiPicked((p) => [...p, t])}
                      className={`px-4 py-2.5 rounded-xl border text-base font-bold cursor-pointer ${
                        used
                          ? 'bg-gray-100 border-gray-200 text-gray-300'
                          : 'bg-white border-[#DCD2C3] hover:border-[#FF6B00] text-[#171310]'
                      }`}
                    >
                      {t.s}
                    </button>
                  );
                })}
              </div>

              {!hindiStatus ? (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setHindiPicked([])}
                    className="btn-secondary !py-2 !px-4 !text-xs"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    disabled={hindiPicked.length !== hindiTiles.length}
                    onClick={handleCheckHindiWord}
                    className="btn-primary !py-2 !px-5 !text-xs disabled:opacity-50"
                  >
                    जाँच करें (Check)
                  </button>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-[#F3FBF3] border border-[#57C76F]/50 flex items-center justify-between text-xs sm:text-sm">
                  <span className="font-bold text-emerald-950">
                    सही शब्द: {currentHindiWord.correct} ({currentHindiWord.meaning})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setHindiIdx((i) => (i + 1) % hindiRounds.length);
                      setHindiPicked([]);
                      setHindiStatus(null);
                    }}
                    className="btn-primary !py-2 !px-4 !text-xs"
                  >
                    अगला शब्द →
                  </button>
                </div>
              )}
            </div>
          )}

          {/* GAME 6: Computer Code & Cyber Detective (Classes 6-10) */}
          {activeGame === 'computer_code' && (
            <div className="bg-white rounded-3xl border border-[#E6DFD3] p-6 sm:p-8 shadow-card space-y-5">
              <h2 className="text-lg sm:text-xl font-bold text-[#171310] flex items-center gap-2">
                <Cpu className="w-5 h-5 text-[#FF6B00]" />
                Code &amp; Cyber Detective
              </h2>
              <p className="text-base font-semibold text-[#171310]">
                {compQuestions[compIdx].q}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {compQuestions[compIdx].options.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    disabled={compChoice !== null}
                    onClick={async () => {
                      setCompChoice(opt);
                      if (opt === compQuestions[compIdx].answer) {
                        toast.success('Correct code prediction!');
                        await logCompletedGame({
                          gameId: 'code_detective',
                          gameTitle: 'Computer Code Detective',
                          subjectKey: 'computer',
                          score: 1,
                          totalQuestions: 1,
                        });
                      }
                    }}
                    className={`p-4 rounded-xl border text-sm font-semibold text-left cursor-pointer ${
                      compChoice && opt === compQuestions[compIdx].answer
                        ? 'bg-[#F3FBF3] border-[#57C76F] text-emerald-950 font-bold'
                        : compChoice === opt
                        ? 'bg-red-50 border-red-300 text-red-700'
                        : 'bg-[#FAF7F2] border-[#E6DFD3] hover:border-[#FF6B00]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
              {compChoice && (
                <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] flex items-center justify-between text-xs">
                  <span>{compQuestions[compIdx].exp}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setCompIdx((i) => (i + 1) % compQuestions.length);
                      setCompChoice(null);
                    }}
                    className="btn-primary !py-2 !px-4 !text-xs shrink-0"
                  >
                    Next →
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ══════════════════ VIEW 3: PROGRESS, WEAK TOPICS & ANALYTICS ══════════════════ */}
      {viewMode === 'progress' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl border border-[#E6DFD3] p-5 shadow-sm">
              <span className="text-xs font-bold uppercase text-[#8E857B]">Class {classNumber} Accuracy</span>
              <div className="text-3xl font-black font-mono text-[#57C76F] mt-1">
                {analytics?.overallAccuracy ?? 0}%
              </div>
              <p className="text-[11px] text-[#6B7280] mt-1">
                Based on saved MongoDB question attempts
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-[#E6DFD3] p-5 shadow-sm">
              <span className="text-xs font-bold uppercase text-[#8E857B]">Questions Attempted</span>
              <div className="text-3xl font-black font-mono text-[#171310] mt-1">
                {analytics?.totalAttempted ?? 0}
              </div>
              <p className="text-[11px] text-[#6B7280] mt-1">
                {analytics?.totalCorrect ?? 0} answered correctly
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-[#E6DFD3] p-5 shadow-sm">
              <span className="text-xs font-bold uppercase text-[#8E857B]">Brain Games Played</span>
              <div className="text-3xl font-black font-mono text-[#FF6B00] mt-1">
                {analytics?.recentGames?.length ?? 0}
              </div>
              <p className="text-[11px] text-[#6B7280] mt-1">
                Saved sessions across Maths, English &amp; Science
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Subject-wise Performance */}
            <div className="bg-white rounded-3xl border border-[#E6DFD3] p-6 shadow-card space-y-4">
              <h3 className="text-base font-bold text-[#171310]">
                Subject-Wise Performance (Class {classNumber})
              </h3>
              {(analytics?.subjectPerformance || []).length === 0 ? (
                <p className="text-xs text-[#7A7168] py-4">
                  Solve a few chapter questions to unlock subject mastery bars!
                </p>
              ) : (
                <div className="space-y-3">
                  {analytics.subjectPerformance.map((sp) => (
                    <div key={sp.subjectKey} className="space-y-1">
                      <div className="flex justify-between text-xs font-bold">
                        <span className="capitalize text-[#171310]">{sp.subjectKey}</span>
                        <span className="font-mono text-[#57C76F]">
                          {sp.accuracy}% ({sp.correct}/{sp.attempted})
                        </span>
                      </div>
                      <ProgressBar value={sp.accuracy} max={100} color="#57C76F" />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Weak Topics & Recommended Revision */}
            <div className="bg-white rounded-3xl border border-[#E6DFD3] p-6 shadow-card space-y-4">
              <h3 className="text-base font-bold text-[#171310]">
                Recommended Revision &amp; Weak Topics
              </h3>
              {(analytics?.weakTopics || []).length === 0 ? (
                <p className="text-xs text-[#7A7168] py-4">
                  No weak topics detected yet! Keep solving chapter exercises to get tailored recommendations.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {analytics.weakTopics.map((wt) => (
                    <div
                      key={`${wt.subjectKey}-${wt.topic}`}
                      className="p-3.5 rounded-xl bg-[#FFF7EA] border border-[#FCD34D]/50 flex items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <span className="font-bold text-[#171310]">{wt.topic}</span>
                        <span className="block text-[11px] text-[#7A7168] capitalize">
                          {wt.subjectKey} · {wt.accuracy}% accuracy
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSubjectKey(wt.subjectKey);
                          setSelectedDifficulty('easy');
                          setViewMode('curriculum');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#171310] text-white font-bold cursor-pointer"
                      >
                        Practice Easy →
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
