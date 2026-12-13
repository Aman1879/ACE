import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowUp,
  BookOpen,
  Eye,
  Flame,
  Lock,
  MessageSquare,
  Plus,
  Search,
  Send,
  Sparkles,
  Tag,
  TrendingUp,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  addSchoolDiscussionComment,
  createSchoolDiscussion,
  getSchoolDiscussions,
  getSchoolQuestions,
  toggleSchoolDiscussionVote,
} from '../../services/schoolService';
import { useAuth } from '../../context/AuthContext';
import { normalizeClassNumber } from '../../data/schoolQuestionBank';

const CATEGORIES = [
  'For You',
  'Problem Help',
  'Maths & Science',
  'Study Tips',
  'Exam Doubt',
  'Feedback',
];

function formatRelativeTime(dateInput) {
  if (!dateInput) return 'Just now';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(dateInput).getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return new Date(dateInput).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
}

export default function SchoolDiscussPage() {
  const { user, loadUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const linkedProblemIdParam = searchParams.get('problemId') || '';

  const [classNumber, setClassNumber] = useState(() =>
    normalizeClassNumber(user?.profile?.grade || user?.grade || '3')
  );
  const [posts, setPosts] = useState([]);
  const [trending, setTrending] = useState([]);
  const [classProblems, setClassProblems] = useState([]);
  const [loading, setLoading] = useState(true);

  const [category, setCategory] = useState('For You');
  const [sortMode, setSortMode] = useState('votes'); // 'votes' | 'newest'
  const [searchQuery, setSearchQuery] = useState('');

  // Thread Drawer / Modal
  const [activePost, setActivePost] = useState(null);
  const [commentText, setCommentText] = useState('');
  const [postingComment, setPostingComment] = useState(false);

  // Create Post Modal
  const [showCreateModal, setShowCreateModal] = useState(() =>
    Boolean(searchParams.get('create'))
  );
  const [newPost, setNewPost] = useState({
    title: '',
    category: 'Problem Help',
    problemId: linkedProblemIdParam,
    content: '',
  });
  const [creating, setCreating] = useState(false);

  const fetchFeed = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getSchoolDiscussions({
        category,
        sort: sortMode,
        ...(searchQuery.trim() ? { search: searchQuery.trim() } : {}),
        ...(linkedProblemIdParam ? { problemId: linkedProblemIdParam } : {}),
      });
      const data = res?.data?.data || {};
      if (data.classNumber) setClassNumber(data.classNumber);
      setPosts(data.posts || []);
      setTrending(data.trending || []);
    } catch {
      toast.error('Could not load class discussions');
    } finally {
      setLoading(false);
    }
  }, [category, sortMode, searchQuery, linkedProblemIdParam]);

  useEffect(() => {
    fetchFeed();
  }, [fetchFeed]);

  useEffect(() => {
    getSchoolQuestions({ limit: 100 })
      .then((res) => {
        setClassProblems(res?.data?.data?.questions || []);
      })
      .catch(() => {});
  }, []);

  const handleToggleVote = async (postId, e) => {
    if (e) e.stopPropagation();
    try {
      const res = await toggleSchoolDiscussionVote(postId);
      const updated = res?.data?.data;
      if (!updated) return;
      setPosts((prev) => prev.map((p) => (p._id === postId ? updated : p)));
      setTrending((prev) => prev.map((p) => (p._id === postId ? updated : p)));
      if (activePost?._id === postId) setActivePost(updated);
    } catch {
      toast.error('Could not update vote');
    }
  };

  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (newPost.title.trim().length < 4 || newPost.content.trim().length < 5) {
      return toast.error('Please enter both a clear title and your question/thoughts.');
    }
    try {
      setCreating(true);
      const res = await createSchoolDiscussion(newPost);
      const created = res?.data?.data;
      toast.success('Discussion posted! +5 XP');
      setShowCreateModal(false);
      setNewPost({ title: '', category: 'Problem Help', problemId: '', content: '' });
      if (created) {
        setPosts((prev) => [created, ...prev]);
        setActivePost(created);
      } else {
        fetchFeed();
      }
      loadUser();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not post discussion');
    } finally {
      setCreating(false);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!activePost || !commentText.trim()) return;
    try {
      setPostingComment(true);
      const res = await addSchoolDiscussionComment(activePost._id, commentText.trim());
      const updated = res?.data?.data;
      if (updated) {
        setActivePost(updated);
        setPosts((prev) => prev.map((p) => (p._id === updated._id ? updated : p)));
        setCommentText('');
        toast.success('Comment posted! +2 XP');
        loadUser();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not add comment');
    } finally {
      setPostingComment(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto pb-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Left Feed Column (8 cols) */}
        <div className="lg:col-span-8 space-y-5 min-w-0">
          {/* Top 4 Promo / Quick Discuss Banners (Mirrors Screenshot Top Cards in ACE Warm Theme) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            <div
              onClick={() => {
                setCategory('Problem Help');
                setShowCreateModal(true);
              }}
              className="rounded-2xl p-4 bg-gradient-to-br from-[#171310] to-[#32271E] border border-[#463628] text-white cursor-pointer hover:-translate-y-0.5 transition-all shadow-sm flex flex-col justify-between min-h-[112px]"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#FF6B00] text-white">
                  <Lock className="w-2.5 h-2.5" />
                  Class {classNumber}
                </span>
                <MessageSquare className="w-4 h-4 text-[#D8B692]" />
              </div>
              <div>
                <p className="font-bold text-sm leading-tight">Ask Problem Doubt</p>
                <p className="text-[11px] text-[#C4BCB2] mt-0.5">
                  Discuss any #1–100 question
                </p>
              </div>
            </div>

            <Link
              to="/dashboard/study-plan"
              className="rounded-2xl p-4 bg-gradient-to-br from-[#FBF3E4] to-[#EEDBBF] border border-[#DFC39D] text-[#171310] hover:-translate-y-0.5 transition-all shadow-sm flex flex-col justify-between min-h-[112px]"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#171310] text-[#FAF7F2]">
                  Plan
                </span>
                <BookOpen className="w-4 h-4 text-[#FF6B00]" />
              </div>
              <div>
                <p className="font-bold text-sm leading-tight">Study Plan Exchange</p>
                <p className="text-[11px] font-semibold text-[#6E563D] mt-0.5">
                  Share notes &amp; shortcuts
                </p>
              </div>
            </Link>

            <div
              onClick={() => setCategory('Maths & Science')}
              className="rounded-2xl p-4 bg-gradient-to-br from-[#1C3826] to-[#2E5A3C] border border-[#57C76F]/40 text-white cursor-pointer hover:-translate-y-0.5 transition-all shadow-sm flex flex-col justify-between min-h-[112px]"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#57C76F] text-[#171310]">
                  Concepts
                </span>
                <Sparkles className="w-4 h-4 text-[#93E2A2]" />
              </div>
              <div>
                <p className="font-bold text-sm leading-tight">Maths &amp; Science</p>
                <p className="text-[11px] text-emerald-100/80 mt-0.5">
                  Formula tricks &amp; solutions
                </p>
              </div>
            </div>

            <div
              onClick={() => setCategory('Exam Doubt')}
              className="rounded-2xl p-4 bg-gradient-to-br from-[#3A2B1F] to-[#6B4F35] border border-[#8A6E4E] text-[#FAF7F2] cursor-pointer hover:-translate-y-0.5 transition-all shadow-sm flex flex-col justify-between min-h-[112px]"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/15 text-[#F5E8D5]">
                  Tests
                </span>
                <Flame className="w-4 h-4 text-[#FFA116]" />
              </div>
              <div>
                <p className="font-bold text-sm leading-tight">Assessment Prep</p>
                <p className="text-[11px] text-[#E5DDD2] mt-0.5">
                  Discuss mock exam strategy
                </p>
              </div>
            </div>
          </div>

          {/* Category Tabs + Create Button Bar */}
          <div className="bg-white rounded-2xl border border-[#E6DFD3] p-3 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {CATEGORIES.map((cat) => {
                  const active = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        active
                          ? 'bg-[#171310] text-white shadow-sm'
                          : 'bg-[#FAF7F2] text-[#5C544B] hover:bg-[#EFE9DF]'
                      }`}
                    >
                      {cat === 'For You' ? '🔥 For You' : cat}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#57C76F] hover:bg-[#42b45b] text-[#171310] text-xs font-extrabold shadow-sm transition-colors cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F2ECE2]">
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setSortMode('votes')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                    sortMode === 'votes'
                      ? 'bg-[#FAF3E8] text-[#171310] border border-[#E6D7C3]'
                      : 'text-[#8E857B] hover:text-[#171310]'
                  }`}
                >
                  <ArrowUp className="w-3 h-3 text-[#FF6B00]" />
                  <span>Most Votes</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSortMode('newest')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                    sortMode === 'newest'
                      ? 'bg-[#FAF3E8] text-[#171310] border border-[#E6D7C3]'
                      : 'text-[#8E857B] hover:text-[#171310]'
                  }`}
                >
                  <Sparkles className="w-3 h-3 text-[#9F8566]" />
                  <span>Newest</span>
                </button>
              </div>

              {linkedProblemIdParam && (
                <button
                  type="button"
                  onClick={() => setSearchParams({})}
                  className="text-[11px] font-bold text-[#FF6B00] hover:underline cursor-pointer"
                >
                  Showing linked problem filter · Clear filter
                </button>
              )}
            </div>
          </div>

          {/* Discussion Posts Feed */}
          {loading ? (
            <div className="bg-white rounded-2xl border border-[#E6DFD3] py-12 text-center text-xs text-[#8E857B]">
              Loading Class {classNumber} discussions...
            </div>
          ) : posts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E6DFD3] py-12 text-center space-y-3">
              <p className="text-sm font-bold text-[#171310]">No discussions found here yet</p>
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="btn-primary !py-2 !px-5 !text-xs"
              >
                Start First Discussion
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {posts.map((post) => (
                <div
                  key={post._id}
                  onClick={() => setActivePost(post)}
                  className="bg-white rounded-2xl border border-[#E6DFD3] hover:border-[#9F8566] p-5 shadow-sm hover:shadow-md transition-all cursor-pointer group"
                >
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-[#171310] text-[#D8B692] flex items-center justify-center text-xs font-bold">
                        {(post.authorName || 'A').charAt(0).toUpperCase()}
                      </div>
                      <div className="text-xs">
                        <span className="font-bold text-[#171310]">{post.authorName}</span>
                        <span className="text-[#8E857B] mx-1.5">·</span>
                        <span className="text-[#8E857B]">Class {post.authorClass}</span>
                        <span className="text-[#8E857B] mx-1.5">·</span>
                        <span className="text-[#9B9186]">{formatRelativeTime(post.createdAt)}</span>
                      </div>
                    </div>

                    <span className="px-2.5 py-0.5 rounded-full bg-[#FAF7F2] border border-[#E6DFD3] text-[10px] font-bold text-[#8A6E4E]">
                      {post.category}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-[#171310] group-hover:text-[#FF6B00] transition-colors">
                    {post.title}
                  </h3>

                  {post.problemNumber && (
                    <div className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FFF1E6] border border-[#FFD9B3] text-[11px] font-bold text-[#C84B00]">
                      <Tag className="w-3 h-3" />
                      <span>
                        Problem #{post.problemNumber}
                        {post.problemTitle ? ` · ${post.problemTitle}` : ''}
                      </span>
                    </div>
                  )}

                  <p className="text-xs sm:text-sm text-[#5C544B] mt-2 line-clamp-2 leading-relaxed">
                    {post.content}
                  </p>

                  <div className="flex items-center gap-5 mt-3.5 pt-2.5 border-t border-[#F4EFE7] text-xs text-[#7A7168]">
                    <button
                      type="button"
                      onClick={(e) => handleToggleVote(post._id, e)}
                      className={`inline-flex items-center gap-1 font-bold px-2 py-1 rounded-lg transition-colors cursor-pointer ${
                        post.hasUpvoted
                          ? 'bg-[#FFF1E6] text-[#FF6B00]'
                          : 'hover:bg-[#FAF7F2] text-[#6E655B]'
                      }`}
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                      <span>{post.voteCount}</span>
                    </button>

                    <span className="inline-flex items-center gap-1">
                      <Eye className="w-3.5 h-3.5" />
                      <span>{post.views || 1}</span>
                    </span>

                    <span className="inline-flex items-center gap-1 font-semibold">
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>{post.commentCount} Comments</span>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Sticky Trending Sidebar (4 cols) */}
        <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-20 lg:self-start">
          <div className="relative">
            <Search className="w-4 h-4 text-[#9F8566] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search discussions or problems..."
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-[#E6DFD3] text-xs text-[#171310] placeholder-[#9B9186] shadow-sm focus:outline-none focus:border-[#9F8566]"
            />
          </div>

          <div className="bg-white rounded-3xl border border-[#E6DFD3] p-5 shadow-card space-y-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#FF6B00]" />
              <h3 className="text-sm font-bold text-[#171310]">
                Trending in Class {classNumber}
              </h3>
            </div>

            <div className="space-y-3">
              {trending.map((item, idx) => (
                <div
                  key={item._id}
                  onClick={() => setActivePost(item)}
                  className="flex items-start gap-2.5 cursor-pointer group"
                >
                  <span className="text-xs font-mono font-bold text-[#9F8566] w-4 shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#171310] group-hover:text-[#FF6B00] transition-colors line-clamp-2">
                      {item.title}
                    </p>
                    <p className="text-[10px] text-[#8E857B] mt-0.5">
                      #{item.category.replace(/\s+/g, '')} · {item.voteCount} votes ·{' '}
                      {item.commentCount} comments
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Thread Detail & Comment Modal */}
      {activePost && (
        <div
          className="fixed inset-0 z-50 bg-[#120E0B]/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setActivePost(null)}
        >
          <div
            className="bg-white w-full max-w-2xl max-h-[88vh] rounded-3xl border border-[#E6DFD3] shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-[#FAF7F2] border-b border-[#EFE9DF] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs">
                <span className="px-2.5 py-0.5 rounded-full bg-[#171310] text-white font-bold">
                  Class {activePost.classNumber}
                </span>
                <span className="font-bold text-[#8A6E4E]">{activePost.category}</span>
              </div>
              <button
                type="button"
                onClick={() => setActivePost(null)}
                className="p-1.5 rounded-lg text-[#7A7168] hover:bg-[#EAE2D6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 flex-1">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-[#171310]">
                  {activePost.title}
                </h2>
                <p className="text-xs text-[#8E857B] mt-1">
                  Posted by <strong>{activePost.authorName}</strong> ·{' '}
                  {formatRelativeTime(activePost.createdAt)}
                </p>
                {activePost.problemNumber && (
                  <Link
                    to={`/dashboard/school-practice?mode=problems`}
                    className="inline-flex items-center gap-1.5 mt-2 px-3 py-1 rounded-full bg-[#FFF1E6] border border-[#FFD9B3] text-xs font-bold text-[#C84B00]"
                  >
                    <Tag className="w-3 h-3" />
                    <span>
                      Problem #{activePost.problemNumber}: {activePost.problemTitle}
                    </span>
                  </Link>
                )}
              </div>

              <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#EFE9DF] text-sm text-[#171310] whitespace-pre-line leading-relaxed">
                {activePost.content}
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleToggleVote(activePost._id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
                    activePost.hasUpvoted
                      ? 'bg-[#FFF1E6] border-[#FF6B00] text-[#FF6B00]'
                      : 'bg-white border-[#E6DFD3] text-[#5C544B]'
                  }`}
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                  <span>Upvote ({activePost.voteCount})</span>
                </button>
                <span className="text-xs font-semibold text-[#8E857B]">
                  {activePost.comments?.length || 0} Comments
                </span>
              </div>

              {/* Comments List */}
              <div className="space-y-3 pt-2 border-t border-[#EFE9DF]">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#9F8566]">
                  Student Replies &amp; Thoughts
                </h4>
                {(activePost.comments || []).length === 0 ? (
                  <p className="text-xs text-[#8E857B]">
                    No comments yet — share the first helpful hint!
                  </p>
                ) : (
                  (activePost.comments || []).map((c) => (
                    <div
                      key={c._id || `${c.authorName}-${c.createdAt}`}
                      className="p-3.5 rounded-2xl bg-[#FAF7F2]/80 border border-[#EAE2D6]"
                    >
                      <div className="flex items-center justify-between text-[11px] mb-1">
                        <span className="font-bold text-[#171310]">
                          {c.authorName}{' '}
                          <span className="text-[#9F8566] font-normal">
                            · Class {c.authorClass}
                          </span>
                        </span>
                        <span className="text-[#8E857B]">{formatRelativeTime(c.createdAt)}</span>
                      </div>
                      <p className="text-xs sm:text-sm text-[#2C241D]">{c.text}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            <form
              onSubmit={handleAddComment}
              className="p-4 bg-[#FAF7F2] border-t border-[#EFE9DF] flex items-center gap-2.5"
            >
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a helpful comment or ask a follow-up..."
                className="flex-1 px-4 py-2.5 rounded-xl bg-white border border-[#E6DFD3] text-xs sm:text-sm focus:outline-none focus:border-[#9F8566]"
              />
              <button
                type="submit"
                disabled={postingComment || !commentText.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#171310] hover:bg-[#FF6B00] text-white text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{postingComment ? 'Sending...' : 'Comment'}</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Create New Discussion Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 bg-[#120E0B]/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowCreateModal(false)}
        >
          <form
            onSubmit={handleCreatePost}
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-lg rounded-3xl border border-[#E6DFD3] shadow-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-bold text-[#171310]">
                Create Class {classNumber} Discussion
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 rounded-lg text-[#7A7168] hover:bg-[#FAF7F2] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-[#5C544B] block mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={newPost.title}
                  onChange={(e) => setNewPost({ ...newPost, title: e.target.value })}
                  placeholder="e.g. Doubt in Problem #12 or Quick trick for Fractions"
                  className="input-field !text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#5C544B] block mb-1">Topic</label>
                  <select
                    value={newPost.category}
                    onChange={(e) => setNewPost({ ...newPost, category: e.target.value })}
                    className="input-field !text-xs"
                  >
                    {CATEGORIES.filter((c) => c !== 'For You').map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-[#5C544B] block mb-1">
                    Tag a Class {classNumber} Problem (Optional)
                  </label>
                  <select
                    value={newPost.problemId}
                    onChange={(e) => setNewPost({ ...newPost, problemId: e.target.value })}
                    className="input-field !text-xs"
                  >
                    <option value="">General Discussion</option>
                    {classProblems.map((q) => (
                      <option key={q._id} value={q._id}>
                        #{q.problemNumber} · {q.topic} ({q.subjectKey})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#5C544B] block mb-1">
                  Your Thoughts / Question
                </label>
                <textarea
                  rows={4}
                  required
                  value={newPost.content}
                  onChange={(e) => setNewPost({ ...newPost, content: e.target.value })}
                  placeholder="Explain your approach, ask where you got stuck, or share study notes..."
                  className="input-field !text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 rounded-xl border border-[#E6DFD3] text-xs font-bold text-[#5C544B] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="btn-primary !py-2 !px-5 !text-xs"
              >
                {creating ? 'Posting...' : 'Publish Discussion'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
