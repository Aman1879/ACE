import React, { useCallback, useEffect, useState } from 'react';
import {
  Archive,
  BookOpen,
  CheckCircle,
  Edit2,
  FileText,
  Gamepad2,
  HelpCircle,
  Layers,
  Plus,
  Send,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  addAdminMaterial,
  createAdminActivity,
  createAdminQuestion,
  createAdminSubject,
  deleteAdminActivity,
  deleteAdminMaterial,
  deleteAdminQuestion,
  getAdminActivities,
  getAdminCurriculum,
  getAdminQuestions,
  updateAdminActivity,
  updateAdminQuestion,
  updateAdminQuestionStatus,
  updateAdminSubject,
  upsertAdminChapter,
} from '../../services/adminService';
import SearchInput from '../../components/common/SearchInput';
import Pagination from '../../components/common/Pagination';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';

export default function AdminContent() {
  const [tab, setTab] = useState('curriculum'); // 'curriculum' | 'questions' | 'activities'
  const [classFilter, setClassFilter] = useState('3');
  const [subjectFilter, setSubjectFilter] = useState('all');

  // Tab 1: Curriculum & Chapters
  const [subjects, setSubjects] = useState([]);
  const [loadingSubj, setLoadingSubj] = useState(true);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [subjectModal, setSubjectModal] = useState(false);
  const [subjectForm, setSubjectForm] = useState({
    classNumber: 3,
    subjectName: '',
    subjectKey: '',
    isOptional: false,
    status: 'published',
  });
  const [chapterModal, setChapterModal] = useState(null); // subject doc
  const [chapterForm, setChapterForm] = useState({
    chapterNo: 1,
    title: '',
    description: '',
    topics: '',
    isActive: true,
  });
  const [materialModal, setMaterialModal] = useState(null); // { subject, chapterNo }
  const [materialForm, setMaterialForm] = useState({
    title: '',
    kind: 'note',
    summary: '',
    body: '',
    url: '',
    notifyStudents: false,
  });

  // Tab 2: Questions & MCQs
  const [questions, setQuestions] = useState([]);
  const [qPage, setQPage] = useState(1);
  const [qTotalPages, setQTotalPages] = useState(1);
  const [qStatusFilter, setQStatusFilter] = useState('all');
  const [qSearch, setQSearch] = useState('');
  const [loadingQ, setLoadingQ] = useState(false);
  const [qModal, setQModal] = useState(null); // null | 'new' | questionDoc
  const [qForm, setQForm] = useState({
    classNumber: 3,
    subjectKey: 'maths',
    chapter: 'Core Practice',
    topic: 'Fundamentals',
    difficulty: 'medium',
    questionType: 'mcq',
    question: '',
    optionA: '',
    optionB: '',
    optionC: '',
    optionD: '',
    correctAnswer: '',
    explanation: '',
    marks: 1,
    isPremium: false,
    status: 'published',
    notifyStudents: false,
  });

  // Tab 3: Daily Tasks, Games & Activities
  const [activities, setActivities] = useState([]);
  const [actKindFilter, setActKindFilter] = useState('all');
  const [loadingAct, setLoadingAct] = useState(false);
  const [actModal, setActModal] = useState(null); // null | 'new' | activityDoc
  const [actForm, setActForm] = useState({
    kind: 'daily_task',
    title: '',
    description: '',
    subjectKey: 'all',
    classNumbers: [3, 4, 5, 6, 7, 8, 9, 10],
    rewardCoins: 10,
    rewardXp: 20,
    target: 1,
    metric: 'custom',
    status: 'published',
    notifyStudents: false,
  });

  const [confirmDelete, setConfirmDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  const loadCurriculum = useCallback(async () => {
    try {
      setLoadingSubj(true);
      const res = await getAdminCurriculum(
        classFilter !== 'all' ? { classNumber: classFilter } : {}
      );
      const list = res.data?.data || [];
      setSubjects(list);
      if (selectedSubject) {
        const refreshed = list.find((s) => s._id === selectedSubject._id);
        if (refreshed) setSelectedSubject(refreshed);
      }
    } catch {
      toast.error('Failed to load Classes 3–10 curriculum.');
    } finally {
      setLoadingSubj(false);
    }
  }, [classFilter]);

  const loadQuestions = useCallback(async () => {
    try {
      setLoadingQ(true);
      const res = await getAdminQuestions({
        page: qPage,
        limit: 15,
        classNumber: classFilter !== 'all' ? classFilter : undefined,
        subjectKey: subjectFilter !== 'all' ? subjectFilter : undefined,
        status: qStatusFilter !== 'all' ? qStatusFilter : undefined,
        search: qSearch || undefined,
      });
      setQuestions(res.data?.data || []);
      setQTotalPages(res.data?.pages || 1);
    } catch {
      toast.error('Failed to load questions bank.');
    } finally {
      setLoadingQ(false);
    }
  }, [qPage, classFilter, subjectFilter, qStatusFilter, qSearch]);

  const loadActivities = useCallback(async () => {
    try {
      setLoadingAct(true);
      const res = await getAdminActivities({
        kind: actKindFilter !== 'all' ? actKindFilter : undefined,
      });
      setActivities(res.data?.data || []);
    } catch {
      toast.error('Failed to load tasks & games config.');
    } finally {
      setLoadingAct(false);
    }
  }, [actKindFilter]);

  useEffect(() => {
    if (tab === 'curriculum') loadCurriculum();
    else if (tab === 'questions') loadQuestions();
    else if (tab === 'activities') loadActivities();
  }, [tab, loadCurriculum, loadQuestions, loadActivities]);

  const handleSaveSubject = async (e) => {
    e.preventDefault();
    try {
      setBusy(true);
      await createAdminSubject(subjectForm);
      toast.success('Subject created cleanly');
      setSubjectModal(false);
      loadCurriculum();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create subject');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleSubjectStatus = async (subj, nextStatus) => {
    try {
      await updateAdminSubject(subj._id, { status: nextStatus });
      toast.success(`Subject marked as ${nextStatus}`);
      loadCurriculum();
    } catch {
      toast.error('Failed to update subject status');
    }
  };

  const handleSaveChapter = async (e) => {
    e.preventDefault();
    if (!chapterModal) return;
    try {
      setBusy(true);
      await upsertAdminChapter(chapterModal._id, chapterForm);
      toast.success('Chapter saved');
      setChapterModal(null);
      loadCurriculum();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save chapter');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveMaterial = async (e) => {
    e.preventDefault();
    if (!materialModal) return;
    try {
      setBusy(true);
      await addAdminMaterial(
        materialModal.subject._id,
        materialModal.chapterNo,
        materialForm
      );
      toast.success('Learning material added');
      setMaterialModal(null);
      loadCurriculum();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add material');
    } finally {
      setBusy(false);
    }
  };

  const openQuestionEditor = (q = null) => {
    if (!q) {
      setQModal('new');
      setQForm({
        classNumber: classFilter !== 'all' ? Number(classFilter) : 3,
        subjectKey: subjectFilter !== 'all' ? subjectFilter : 'maths',
        chapter: 'General Practice',
        topic: 'Core Concept',
        difficulty: 'medium',
        questionType: 'mcq',
        question: '',
        optionA: '',
        optionB: '',
        optionC: '',
        optionD: '',
        correctAnswer: '',
        explanation: '',
        marks: 1,
        isPremium: false,
        status: 'published',
        notifyStudents: false,
      });
    } else {
      setQModal(q);
      const opts = Array.isArray(q.options) ? q.options : [];
      setQForm({
        classNumber: q.classNumber,
        subjectKey: q.subjectKey,
        chapter: q.chapter || '',
        topic: q.topic || '',
        difficulty: q.difficulty || 'medium',
        questionType: q.questionType || 'mcq',
        question: q.question || '',
        optionA: opts[0] || '',
        optionB: opts[1] || '',
        optionC: opts[2] || '',
        optionD: opts[3] || '',
        correctAnswer: q.correctAnswer ?? '',
        explanation: q.explanation || '',
        marks: q.marks || 1,
        isPremium: Boolean(q.isPremium),
        status: q.status || 'published',
        notifyStudents: false,
      });
    }
  };

  const handleSaveQuestion = async (e) => {
    e.preventDefault();
    try {
      setBusy(true);
      const options = [qForm.optionA, qForm.optionB, qForm.optionC, qForm.optionD]
        .map((s) => String(s || '').trim())
        .filter(Boolean);
      const payload = {
        classNumber: Number(qForm.classNumber),
        subjectKey: qForm.subjectKey,
        chapter: qForm.chapter,
        topic: qForm.topic,
        difficulty: qForm.difficulty,
        questionType: qForm.questionType,
        question: qForm.question,
        options,
        correctAnswer: qForm.correctAnswer,
        explanation: qForm.explanation,
        marks: Number(qForm.marks) || 1,
        isPremium: Boolean(qForm.isPremium),
        status: qForm.status,
        notifyStudents: Boolean(qForm.notifyStudents),
      };

      if (qModal === 'new') {
        await createAdminQuestion(payload);
        toast.success('Question published to bank');
      } else {
        await updateAdminQuestion(qModal._id, payload);
        toast.success('Question updated');
      }
      setQModal(null);
      loadQuestions();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save question');
    } finally {
      setBusy(false);
    }
  };

  const openActivityEditor = (act = null) => {
    if (!act) {
      setActModal('new');
      setActForm({
        kind: 'daily_task',
        title: '',
        description: '',
        subjectKey: 'all',
        classNumbers: [3, 4, 5, 6, 7, 8, 9, 10],
        rewardCoins: 10,
        rewardXp: 20,
        target: 1,
        metric: 'problemsSolved',
        status: 'published',
        notifyStudents: false,
      });
    } else {
      setActModal(act);
      setActForm({
        kind: act.kind,
        title: act.title,
        description: act.description || '',
        subjectKey: act.subjectKey || 'all',
        classNumbers: Array.isArray(act.classNumbers) ? act.classNumbers : [3, 4, 5, 6, 7, 8, 9, 10],
        rewardCoins: act.rewardCoins || 0,
        rewardXp: act.rewardXp || 0,
        target: act.target || 1,
        metric: act.metric || 'custom',
        status: act.status || 'published',
        notifyStudents: false,
      });
    }
  };

  const handleSaveActivity = async (e) => {
    e.preventDefault();
    try {
      setBusy(true);
      if (actModal === 'new') {
        await createAdminActivity(actForm);
        toast.success('Activity saved & synced to student workspace');
      } else {
        await updateAdminActivity(actModal._id, actForm);
        toast.success('Activity config updated');
      }
      setActModal(null);
      loadActivities();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save activity');
    } finally {
      setBusy(false);
    }
  };

  const toggleClassInAct = (cls) => {
    setActForm((prev) => {
      const exists = prev.classNumbers.includes(cls);
      const next = exists
        ? prev.classNumbers.filter((c) => c !== cls)
        : [...prev.classNumbers, cls].sort((a, b) => a - b);
      return { ...prev, classNumbers: next.length > 0 ? next : [cls] };
    });
  };

  const executeConfirmDelete = async () => {
    if (!confirmDelete) return;
    try {
      setBusy(true);
      if (confirmDelete.type === 'question') {
        await deleteAdminQuestion(confirmDelete.id);
        toast.success('Question deleted');
        loadQuestions();
      } else if (confirmDelete.type === 'activity') {
        await deleteAdminActivity(confirmDelete.id);
        toast.success('Activity deleted');
        loadActivities();
      } else if (confirmDelete.type === 'material') {
        await deleteAdminMaterial(
          confirmDelete.subjectId,
          confirmDelete.chapterNo,
          confirmDelete.id
        );
        toast.success('Material deleted');
        loadCurriculum();
      }
      setConfirmDelete(null);
    } catch {
      toast.error('Failed to delete item');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#1B1B1B]">
            Learning Content CMS
          </h1>
          <p className="text-xs sm:text-sm text-[#6B7280] mt-1">
            Manage Classes 3–10 subjects, chapters, materials, questions/quizzes, games, and daily tasks. Published updates appear directly in student dashboards.
          </p>
        </div>
      </div>

      {/* CMS Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#E6DFD3] pb-3">
        {[
          { id: 'curriculum', label: 'Subjects, Chapters & Materials', icon: BookOpen },
          { id: 'questions', label: 'Questions, MCQs & Quizzes', icon: HelpCircle },
          { id: 'activities', label: 'Daily Tasks, Games & Activities', icon: Gamepad2 },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-colors ${
                active
                  ? 'bg-[#FF6B00] text-white shadow-sm'
                  : 'bg-white border border-[#E6DFD3] text-[#1B1B1B] hover:border-[#FF6B00]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* ─── TAB 1: CURRICULUM & MATERIALS ────────────────────────────────────── */}
      {tab === 'curriculum' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#E6DFD3] rounded-2xl p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-[#6B7280] mr-1">Class:</span>
              {['3', '4', '5', '6', '7', '8', '9', '10', 'all'].map((cls) => (
                <button
                  key={cls}
                  type="button"
                  onClick={() => setClassFilter(cls)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                    classFilter === cls
                      ? 'bg-[#1B1B1B] text-white'
                      : 'bg-[#FFFDF8] border border-[#E6DFD3] text-[#5F584F]'
                  }`}
                >
                  {cls === 'all' ? 'All Classes' : `Class ${cls}`}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                setSubjectForm({
                  classNumber: classFilter === 'all' ? 3 : Number(classFilter),
                  subjectName: '',
                  subjectKey: '',
                  isOptional: false,
                  status: 'published',
                });
                setSubjectModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF6B00] text-white text-xs font-bold"
            >
              <Plus className="w-4 h-4" />
              Add Subject
            </button>
          </div>

          {loadingSubj ? (
            <p className="text-xs text-[#6B7280] py-8 text-center">Loading subjects...</p>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {subjects.map((subj) => (
                <div
                  key={subj._id}
                  className="bg-white border border-[#E6DFD3] rounded-2xl p-4 sm:p-5 space-y-3 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-[#1B1B1B] text-white text-[10px] font-bold">
                          Class {subj.classNumber}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            subj.status === 'published'
                              ? 'bg-[#EEFBF1] text-[#2E8F43]'
                              : subj.status === 'archived'
                              ? 'bg-gray-100 text-gray-600'
                              : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {subj.status}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-[#1B1B1B] mt-1.5">
                        {subj.subjectName}{' '}
                        <span className="text-xs font-mono text-[#6B7280]">({subj.subjectKey})</span>
                      </h3>
                      <p className="text-[11px] text-[#6B7280]">
                        {subj.chapters?.length || 0} chapters ·{' '}
                        {subj.questionStats?.published || 0} published questions
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      {subj.status !== 'published' ? (
                        <button
                          type="button"
                          onClick={() => handleToggleSubjectStatus(subj, 'published')}
                          className="px-2.5 py-1 rounded-lg bg-[#EEFBF1] text-[#2E8F43] text-[10px] font-bold"
                        >
                          Publish
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleToggleSubjectStatus(subj, 'draft')}
                          className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 text-[10px] font-bold"
                        >
                          Unpublish
                        </button>
                      )}
                      {subj.status !== 'archived' && (
                        <button
                          type="button"
                          onClick={() => handleToggleSubjectStatus(subj, 'archived')}
                          title="Archive Subject"
                          className="p-1.5 rounded-lg border border-[#E6DFD3] text-[#6B7280] hover:text-red-600"
                        >
                          <Archive className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Chapters list + attach Material */}
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {(subj.chapters || []).map((ch) => (
                      <div
                        key={`${subj._id}-${ch.chapterNo}`}
                        className="p-2.5 rounded-xl bg-[#FFFDF8] border border-[#EFEAE2]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#1B1B1B]">
                            Ch. {ch.chapterNo}: {ch.title}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setMaterialModal({ subject: subj, chapterNo: ch.chapterNo });
                                setMaterialForm({
                                  title: '',
                                  kind: 'note',
                                  summary: '',
                                  body: '',
                                  url: '',
                                  notifyStudents: false,
                                });
                              }}
                              className="px-2 py-0.5 rounded bg-[#FFF1E6] text-[#FF6B00] text-[10px] font-bold"
                            >
                              + Material
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setChapterModal(subj);
                                setChapterForm({
                                  chapterNo: ch.chapterNo,
                                  title: ch.title,
                                  description: ch.description || '',
                                  topics: (ch.topics || []).join(', '),
                                  isActive: ch.isActive !== false,
                                });
                              }}
                              className="p-1 text-[#6B7280] hover:text-[#1B1B1B]"
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                        {Array.isArray(ch.materials) && ch.materials.length > 0 && (
                          <div className="mt-1.5 space-y-1 pl-2 border-l-2 border-[#FF6B00]/30">
                            {ch.materials.map((m) => (
                              <div
                                key={m._id}
                                className="flex items-center justify-between text-[11px] text-[#5F584F]"
                              >
                                <span className="truncate flex items-center gap-1">
                                  <FileText className="w-3 h-3 text-[#FF6B00]" />
                                  {m.title} ({m.kind})
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmDelete({
                                      type: 'material',
                                      subjectId: subj._id,
                                      chapterNo: ch.chapterNo,
                                      id: m._id,
                                      label: m.title,
                                    })
                                  }
                                  className="text-red-500 hover:underline ml-2 shrink-0"
                                >
                                  Remove
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setChapterModal(subj);
                      setChapterForm({
                        chapterNo: (subj.chapters?.length || 0) + 1,
                        title: '',
                        description: '',
                        topics: '',
                        isActive: true,
                      });
                    }}
                    className="w-full py-2 rounded-xl border border-dashed border-[#D6CEC2] text-xs font-bold text-[#5F584F] hover:border-[#FF6B00] hover:text-[#FF6B00]"
                  >
                    + Add Chapter to {subj.subjectName}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ─── TAB 2: QUESTIONS & QUIZZES ──────────────────────────────────────── */}
      {tab === 'questions' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#E6DFD3] rounded-2xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            <div className="md:col-span-4">
              <SearchInput
                value={qSearch}
                onChange={(val) => {
                  setQSearch(val);
                  setQPage(1);
                }}
                placeholder="Search question text, topic, or code..."
              />
            </div>
            <div className="md:col-span-2">
              <select
                className="input-field py-2.5 text-xs"
                value={classFilter}
                onChange={(e) => {
                  setClassFilter(e.target.value);
                  setQPage(1);
                }}
              >
                <option value="all">All Classes</option>
                {[3, 4, 5, 6, 7, 8, 9, 10].map((c) => (
                  <option key={c} value={String(c)}>
                    Class {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <select
                className="input-field py-2.5 text-xs"
                value={subjectFilter}
                onChange={(e) => {
                  setSubjectFilter(e.target.value);
                  setQPage(1);
                }}
              >
                <option value="all">All Subjects</option>
                <option value="maths">Maths</option>
                <option value="science">Science</option>
                <option value="english">English</option>
                <option value="hindi">Hindi</option>
                <option value="gk">GK &amp; GS</option>
                <option value="computer">Computer</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <select
                className="input-field py-2.5 text-xs"
                value={qStatusFilter}
                onChange={(e) => {
                  setQStatusFilter(e.target.value);
                  setQPage(1);
                }}
              >
                <option value="all">All Statuses</option>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="reviewed">Reviewed</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <div className="md:col-span-2 flex justify-end">
              <button
                type="button"
                onClick={() => openQuestionEditor(null)}
                className="w-full py-2.5 px-3 rounded-xl bg-[#FF6B00] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                Add Question
              </button>
            </div>
          </div>

          <div className="bg-white border border-[#E6DFD3] rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FFFDF8] border-b border-[#E6DFD3] text-[#6B7280] uppercase font-bold">
                  <tr>
                    <th className="p-3.5">Code &amp; Class</th>
                    <th className="p-3.5">Question &amp; Answer</th>
                    <th className="p-3.5">Difficulty</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEAE2]">
                  {loadingQ ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-[#6B7280]">
                        Loading questions...
                      </td>
                    </tr>
                  ) : questions.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-[#6B7280]">
                        No questions match these filters.
                      </td>
                    </tr>
                  ) : (
                    questions.map((q) => (
                      <tr key={q._id} className="hover:bg-[#FFFDF8]">
                        <td className="p-3.5 whitespace-nowrap">
                          <span className="font-mono font-bold text-[#1B1B1B]">{q.questionCode}</span>
                          <div className="text-[10px] text-[#6B7280] uppercase">
                            Class {q.classNumber} · {q.subjectKey}
                          </div>
                        </td>
                        <td className="p-3.5 max-w-md">
                          <p className="font-semibold text-[#1B1B1B] line-clamp-2">{q.question}</p>
                          <p className="text-[10px] text-[#359449] font-bold mt-0.5">
                            Answer: {String(q.correctAnswer)}
                          </p>
                        </td>
                        <td className="p-3.5 capitalize font-semibold">{q.difficulty}</td>
                        <td className="p-3.5">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              q.status === 'published'
                                ? 'bg-[#EEFBF1] text-[#2E8F43]'
                                : q.status === 'archived'
                                ? 'bg-gray-100 text-gray-600'
                                : 'bg-amber-100 text-amber-700'
                            }`}
                          >
                            {q.status}
                          </span>
                        </td>
                        <td className="p-3.5 text-right whitespace-nowrap space-x-1.5">
                          <button
                            type="button"
                            onClick={() => openQuestionEditor(q)}
                            className="p-1.5 rounded-lg border border-[#E6DFD3] text-[#1B1B1B]"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const next = q.status === 'published' ? 'archived' : 'published';
                              await updateAdminQuestionStatus(q._id, next);
                              toast.success(`Question ${next}`);
                              loadQuestions();
                            }}
                            className="px-2 py-1 rounded-lg bg-[#FFFDF8] border border-[#E6DFD3] text-[10px] font-bold"
                          >
                            {q.status === 'published' ? 'Archive' : 'Publish'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDelete({
                                type: 'question',
                                id: q._id,
                                label: q.questionCode,
                              })
                            }
                            className="p-1.5 rounded-lg border border-[#E6DFD3] text-red-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <Pagination page={qPage} totalPages={qTotalPages} onPageChange={(p) => setQPage(p)} />
        </div>
      )}

      {/* ─── TAB 3: DAILY TASKS, GAMES & ACTIVITIES ──────────────────────────── */}
      {tab === 'activities' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#E6DFD3] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'all', label: 'All Types' },
                { id: 'daily_task', label: 'Daily Tasks' },
                { id: 'game', label: 'Educational Games' },
                { id: 'activity', label: 'School Activities' },
                { id: 'material', label: 'Study Materials' },
              ].map((k) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => setActKindFilter(k.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                    actKindFilter === k.id
                      ? 'bg-[#1B1B1B] text-white'
                      : 'bg-[#FFFDF8] border border-[#E6DFD3] text-[#5F584F]'
                  }`}
                >
                  {k.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => openActivityEditor(null)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF6B00] text-white text-xs font-bold"
            >
              <Plus className="w-4 h-4" />
              Add Task / Game / Activity
            </button>
          </div>

          {loadingAct ? (
            <p className="text-xs text-[#6B7280] py-8 text-center">Loading activities...</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {activities.map((act) => (
                <div
                  key={act._id}
                  className="bg-white border border-[#E6DFD3] rounded-2xl p-4 space-y-2.5 shadow-sm flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-[#FFF1E6] text-[#FF6B00] text-[10px] font-bold uppercase">
                        {act.kind.replace('_', ' ')}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          act.status === 'published'
                            ? 'bg-[#EEFBF1] text-[#2E8F43]'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {act.status}
                      </span>
                    </div>
                    <h4 className="font-bold text-sm text-[#1B1B1B] mt-2">{act.title}</h4>
                    <p className="text-xs text-[#6B7280] mt-1">{act.description}</p>
                    <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-bold">
                      <span className="text-[#FF6B00]">+{act.rewardCoins} Coins</span>
                      <span className="text-[#57C76F]">+{act.rewardXp} XP</span>
                      <span className="text-[#6B7280]">
                        Classes: {(act.classNumbers || []).join(', ')}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#EFEAE2] flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => openActivityEditor(act)}
                      className="text-xs font-bold text-[#1B1B1B] hover:text-[#FF6B00] inline-flex items-center gap-1"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      Edit
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          const next = act.status === 'published' ? 'archived' : 'published';
                          await updateAdminActivity(act._id, { status: next });
                          toast.success(`Activity ${next}`);
                          loadActivities();
                        }}
                        className="text-[11px] font-bold text-[#5F584F] hover:underline"
                      >
                        {act.status === 'published' ? 'Archive' : 'Publish'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDelete({ type: 'activity', id: act._id, label: act.title })
                        }
                        className="text-red-500 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ─── MODALS ───────────────────────────────────────────────────────────── */}
      <Modal
        isOpen={subjectModal}
        onClose={() => setSubjectModal(false)}
        title="Add Class Subject"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveSubject} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label text-xs">Class (3–10)</label>
              <select
                className="input-field"
                value={subjectForm.classNumber}
                onChange={(e) =>
                  setSubjectForm({ ...subjectForm, classNumber: Number(e.target.value) })
                }
              >
                {[3, 4, 5, 6, 7, 8, 9, 10].map((c) => (
                  <option key={c} value={c}>
                    Class {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label text-xs">Status</label>
              <select
                className="input-field"
                value={subjectForm.status}
                onChange={(e) => setSubjectForm({ ...subjectForm, status: e.target.value })}
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </div>
          </div>
          <div>
            <label className="label text-xs">Subject Name</label>
            <input
              type="text"
              required
              placeholder="e.g., Mathematics"
              value={subjectForm.subjectName}
              onChange={(e) => setSubjectForm({ ...subjectForm, subjectName: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label text-xs">Subject Key (lowercase)</label>
            <input
              type="text"
              placeholder="maths"
              value={subjectForm.subjectKey}
              onChange={(e) => setSubjectForm({ ...subjectForm, subjectKey: e.target.value })}
              className="input-field font-mono"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSubjectModal(false)} className="btn-secondary !py-2 !px-4 !text-xs">
              Cancel
            </button>
            <button type="submit" disabled={busy} className="px-4 py-2 rounded-xl bg-[#FF6B00] text-white text-xs font-bold">
              {busy ? 'Creating...' : 'Create Subject'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={!!chapterModal}
        onClose={() => setChapterModal(null)}
        title={chapterModal ? `Chapter · Class ${chapterModal.classNumber} ${chapterModal.subjectName}` : 'Chapter'}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveChapter} className="space-y-3">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="label text-xs">Chapter #</label>
              <input
                type="number"
                required
                min={1}
                value={chapterForm.chapterNo}
                onChange={(e) => setChapterForm({ ...chapterForm, chapterNo: Number(e.target.value) })}
                className="input-field"
              />
            </div>
            <div className="col-span-2">
              <label className="label text-xs">Title</label>
              <input
                type="text"
                required
                value={chapterForm.title}
                onChange={(e) => setChapterForm({ ...chapterForm, title: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
          <div>
            <label className="label text-xs">Topics (comma separated)</label>
            <input
              type="text"
              value={chapterForm.topics}
              onChange={(e) => setChapterForm({ ...chapterForm, topics: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label text-xs">Description</label>
            <textarea
              rows={2}
              value={chapterForm.description}
              onChange={(e) => setChapterForm({ ...chapterForm, description: e.target.value })}
              className="input-field"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={chapterForm.isActive}
              onChange={(e) => setChapterForm({ ...chapterForm, isActive: e.target.checked })}
            />
            Published &amp; visible to students
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setChapterModal(null)} className="btn-secondary !py-2 !px-4 !text-xs">
              Cancel
            </button>
            <button type="submit" disabled={busy} className="px-4 py-2 rounded-xl bg-[#FF6B00] text-white text-xs font-bold">
              Save Chapter
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={!!materialModal}
        onClose={() => setMaterialModal(null)}
        title="Add Learning Material"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveMaterial} className="space-y-3">
          <div>
            <label className="label text-xs">Title</label>
            <input
              type="text"
              required
              value={materialForm.title}
              onChange={(e) => setMaterialForm({ ...materialForm, title: e.target.value })}
              className="input-field"
              placeholder="e.g., Fractions Quick Formula Sheet"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label text-xs">Format</label>
              <select
                className="input-field"
                value={materialForm.kind}
                onChange={(e) => setMaterialForm({ ...materialForm, kind: e.target.value })}
              >
                <option value="note">Study Note</option>
                <option value="cheatsheet">Cheatsheet</option>
                <option value="pdf">PDF Resource</option>
                <option value="video_link">Video Link</option>
              </select>
            </div>
            <div>
              <label className="label text-xs">Resource URL (optional)</label>
              <input
                type="text"
                value={materialForm.url}
                onChange={(e) => setMaterialForm({ ...materialForm, url: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
          <div>
            <label className="label text-xs">Summary / Key Points</label>
            <textarea
              rows={3}
              value={materialForm.body}
              onChange={(e) => setMaterialForm({ ...materialForm, body: e.target.value })}
              className="input-field"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-bold text-[#FF6B00]">
            <input
              type="checkbox"
              checked={materialForm.notifyStudents}
              onChange={(e) => setMaterialForm({ ...materialForm, notifyStudents: e.target.checked })}
            />
            Notify students in this class via In-App + Android Push
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setMaterialModal(null)} className="btn-secondary !py-2 !px-4 !text-xs">
              Cancel
            </button>
            <button type="submit" disabled={busy} className="px-4 py-2 rounded-xl bg-[#FF6B00] text-white text-xs font-bold">
              Publish Material
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={!!qModal}
        onClose={() => setQModal(null)}
        title={qModal === 'new' ? 'Create School Question / Quiz Item' : 'Edit Question'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveQuestion} className="space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="label text-xs">Class</label>
              <select
                className="input-field"
                value={qForm.classNumber}
                onChange={(e) => setQForm({ ...qForm, classNumber: Number(e.target.value) })}
              >
                {[3, 4, 5, 6, 7, 8, 9, 10].map((c) => (
                  <option key={c} value={c}>Class {c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label text-xs">Subject Key</label>
              <input
                type="text"
                required
                value={qForm.subjectKey}
                onChange={(e) => setQForm({ ...qForm, subjectKey: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label text-xs">Difficulty</label>
              <select
                className="input-field"
                value={qForm.difficulty}
                onChange={(e) => setQForm({ ...qForm, difficulty: e.target.value })}
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
            <div>
              <label className="label text-xs">Status</label>
              <select
                className="input-field"
                value={qForm.status}
                onChange={(e) => setQForm({ ...qForm, status: e.target.value })}
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="reviewed">Reviewed</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="label text-xs">Chapter</label>
              <input
                type="text"
                required
                value={qForm.chapter}
                onChange={(e) => setQForm({ ...qForm, chapter: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label text-xs">Topic</label>
              <input
                type="text"
                required
                value={qForm.topic}
                onChange={(e) => setQForm({ ...qForm, topic: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="label text-xs">Question Prompt</label>
            <textarea
              rows={2}
              required
              value={qForm.question}
              onChange={(e) => setQForm({ ...qForm, question: e.target.value })}
              className="input-field"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input placeholder="Option A" value={qForm.optionA} onChange={(e) => setQForm({ ...qForm, optionA: e.target.value })} className="input-field text-xs" />
            <input placeholder="Option B" value={qForm.optionB} onChange={(e) => setQForm({ ...qForm, optionB: e.target.value })} className="input-field text-xs" />
            <input placeholder="Option C" value={qForm.optionC} onChange={(e) => setQForm({ ...qForm, optionC: e.target.value })} className="input-field text-xs" />
            <input placeholder="Option D" value={qForm.optionD} onChange={(e) => setQForm({ ...qForm, optionD: e.target.value })} className="input-field text-xs" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="label text-xs">Exact Correct Answer</label>
              <input
                type="text"
                required
                value={qForm.correctAnswer}
                onChange={(e) => setQForm({ ...qForm, correctAnswer: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label text-xs">Explanation</label>
              <input
                type="text"
                value={qForm.explanation}
                onChange={(e) => setQForm({ ...qForm, explanation: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={qForm.isPremium}
                onChange={(e) => setQForm({ ...qForm, isPremium: e.target.checked })}
              />
              Premium Question
            </label>
            {qModal === 'new' && (
              <label className="flex items-center gap-2 text-xs font-bold text-[#FF6B00]">
                <input
                  type="checkbox"
                  checked={qForm.notifyStudents}
                  onChange={(e) => setQForm({ ...qForm, notifyStudents: e.target.checked })}
                />
                Send Push &amp; In-App Notification to Class {qForm.classNumber}
              </label>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setQModal(null)} className="btn-secondary !py-2 !px-4 !text-xs">
              Cancel
            </button>
            <button type="submit" disabled={busy} className="px-4 py-2 rounded-xl bg-[#FF6B00] text-white text-xs font-bold">
              {busy ? 'Saving...' : 'Save Question'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={!!actModal}
        onClose={() => setActModal(null)}
        title={actModal === 'new' ? 'Create Task, Game or Activity' : 'Edit Task / Game / Activity'}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSaveActivity} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label text-xs">Type</label>
              <select
                className="input-field"
                value={actForm.kind}
                onChange={(e) => setActForm({ ...actForm, kind: e.target.value })}
              >
                <option value="daily_task">Daily Task</option>
                <option value="game">Educational Game</option>
                <option value="activity">School Activity</option>
                <option value="material">Learning Material</option>
              </select>
            </div>
            <div>
              <label className="label text-xs">Status</label>
              <select
                className="input-field"
                value={actForm.status}
                onChange={(e) => setActForm({ ...actForm, status: e.target.value })}
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>
          <div>
            <label className="label text-xs">Title</label>
            <input
              type="text"
              required
              value={actForm.title}
              onChange={(e) => setActForm({ ...actForm, title: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label text-xs">Description</label>
            <textarea
              rows={2}
              value={actForm.description}
              onChange={(e) => setActForm({ ...actForm, description: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="label text-xs">Coins</label>
              <input
                type="number"
                min={0}
                value={actForm.rewardCoins}
                onChange={(e) => setActForm({ ...actForm, rewardCoins: Number(e.target.value) })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label text-xs">XP</label>
              <input
                type="number"
                min={0}
                value={actForm.rewardXp}
                onChange={(e) => setActForm({ ...actForm, rewardXp: Number(e.target.value) })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label text-xs">Target Count</label>
              <input
                type="number"
                min={1}
                value={actForm.target}
                onChange={(e) => setActForm({ ...actForm, target: Number(e.target.value) })}
                className="input-field"
              />
            </div>
          </div>
          <div>
            <label className="label text-xs block mb-1.5">Target Classes (3–10)</label>
            <div className="flex flex-wrap gap-1.5">
              {[3, 4, 5, 6, 7, 8, 9, 10].map((c) => {
                const active = actForm.classNumbers.includes(c);
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => toggleClassInAct(c)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                      active
                        ? 'bg-[#1B1B1B] text-white'
                        : 'bg-[#FFFDF8] border border-[#E6DFD3] text-[#6B7280]'
                    }`}
                  >
                    C{c}
                  </button>
                );
              })}
            </div>
          </div>
          {actModal === 'new' && (
            <label className="flex items-center gap-2 text-xs font-bold text-[#FF6B00]">
              <input
                type="checkbox"
                checked={actForm.notifyStudents}
                onChange={(e) => setActForm({ ...actForm, notifyStudents: e.target.checked })}
              />
              Notify students when published (Push + In-App)
            </label>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setActModal(null)} className="btn-secondary !py-2 !px-4 !text-xs">
              Cancel
            </button>
            <button type="submit" disabled={busy} className="px-4 py-2 rounded-xl bg-[#FF6B00] text-white text-xs font-bold">
              Save Config
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={executeConfirmDelete}
        title="Confirm Content Deletion"
        message={`Delete "${confirmDelete?.label || 'this item'}" permanently?`}
        confirmText="Delete"
        loading={busy}
      />
    </div>
  );
}
