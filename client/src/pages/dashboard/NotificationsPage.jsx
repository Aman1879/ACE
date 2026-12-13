import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  ExternalLink,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  deleteNotification,
  getNotifications,
  markAllRead,
  markRead,
} from '../../services/notificationService';
import { formatRelativeTime } from '../../utils/formatters';

const CATEGORY_TABS = [
  { id: 'all', label: 'All' },
  { id: 'unread', label: 'Unread' },
  { id: 'learning_content', label: 'Learning' },
  { id: 'new_game', label: 'Games' },
  { id: 'new_feature', label: 'Features' },
  { id: 'app_update', label: 'App Updates' },
  { id: 'maintenance', label: 'Maintenance' },
  { id: 'rewards', label: 'Rewards & Coins' },
];

export default function NotificationsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');

  const loadNotifications = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getNotifications({ limit: 80 });
      const list = Array.isArray(res?.data?.data)
        ? res.data.data
        : Array.isArray(res?.data)
        ? res.data
        : [];
      setItems(list);
    } catch {
      toast.error('Failed to load notifications.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const unreadCount = useMemo(
    () => items.filter((n) => !n.isRead).length,
    [items]
  );

  const visibleItems = useMemo(() => {
    return items.filter((n) => {
      if (category === 'unread' && n.isRead) return false;
      if (category !== 'all' && category !== 'unread') {
        const nCat = n.category || 'general';
        if (category === 'rewards') {
          if (
            nCat !== 'rewards' &&
            !['xp_earned', 'token_earned', 'badge_unlocked', 'streak_milestone', 'coin_adjustment'].includes(
              n.type
            )
          ) {
            return false;
          }
        } else if (nCat !== category && n.type !== category) {
          return false;
        }
      }
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = `${n.title || ''} ${n.message || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, category, search]);

  const handleOpenNotification = async (notif) => {
    if (!notif.isRead) {
      try {
        await markRead(notif._id);
        setItems((prev) =>
          prev.map((item) =>
            item._id === notif._id ? { ...item, isRead: true, readAt: new Date().toISOString() } : item
          )
        );
      } catch {
        // non-fatal
      }
    }
    const target = notif.deepLink || notif.data?.deepLink;
    if (target && target.startsWith('/') && target !== '/dashboard/notifications') {
      navigate(target);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllRead();
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      toast.success('All notifications marked read');
    } catch {
      toast.error('Could not mark notifications read');
    }
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    try {
      await deleteNotification(id);
      setItems((prev) => prev.filter((n) => n._id !== id));
    } catch {
      toast.error('Could not delete notification');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#1B1B1B] flex items-center gap-2.5">
            <Bell className="w-6 h-6 text-[#FF6B00]" />
            Notification Centre
          </h1>
          <p className="text-xs sm:text-sm text-[#6B7280] mt-1">
            {unreadCount > 0
              ? `${unreadCount} unread update(s) from ACE`
              : 'All announcements, rewards, and alerts caught up'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="px-4 py-2 rounded-xl bg-[#EEFBF1] border border-[#CBEFD2] text-xs font-bold text-[#2E8F43] inline-flex items-center gap-1.5"
            >
              <CheckCheck className="w-4 h-4" />
              Mark All Read
            </button>
          )}
          <button
            type="button"
            onClick={loadNotifications}
            className="p-2.5 rounded-xl bg-white border border-[#E6DFD3] text-[#1B1B1B] hover:border-[#FF6B00]"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[#FF6B00]' : ''}`} />
          </button>
        </div>
      </div>

      {/* Search & Category Chips */}
      <div className="bg-white border border-[#E6DFD3] rounded-2xl p-4 space-y-3 shadow-sm">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-[#9B9388] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search announcements or rewards..."
            className="input-field pl-10 text-xs"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {CATEGORY_TABS.map((t) => {
            const active = category === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setCategory(t.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                  active
                    ? 'bg-[#1B1B1B] text-white border-[#1B1B1B]'
                    : 'bg-[#FFFDF8] text-[#5F584F] border-[#E6DFD3] hover:border-[#FF6B00]'
                }`}
              >
                {t.label}
                {t.id === 'unread' && unreadCount > 0 ? ` (${unreadCount})` : ''}
              </button>
            );
          })}
        </div>
      </div>

      {/* Notification List */}
      {loading ? (
        <div className="bg-white border border-[#E6DFD3] rounded-2xl p-8 text-center text-xs text-[#6B7280]">
          Loading notifications...
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="bg-white border border-[#E6DFD3] rounded-2xl p-10 text-center space-y-2">
          <Bell className="w-8 h-8 text-[#D5CEC4] mx-auto" />
          <p className="text-sm font-bold text-[#1B1B1B]">No matching notifications</p>
          <p className="text-xs text-[#6B7280]">
            Announcements, quizzes, new features, streaks, and reward credits will stay stored here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleItems.map((n) => {
            const targetLink = n.deepLink || n.data?.deepLink;
            const img = n.imageUrl || n.data?.imageUrl;
            const important = Boolean(n.isImportant || n.data?.isImportant);

            return (
              <div
                key={n._id}
                role="button"
                tabIndex={0}
                onClick={() => handleOpenNotification(n)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') handleOpenNotification(n);
                }}
                className={`p-4 sm:p-5 rounded-2xl border transition-all cursor-pointer ${
                  important && !n.isRead
                    ? 'bg-[#FFF3E6] border-[#FF6B00]/50 shadow-sm'
                    : n.isRead
                    ? 'bg-white border-[#E6DFD3]'
                    : 'bg-[#FFF8F0] border-[#FFD6B8] shadow-sm'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[#FFFDF8] border border-[#E6DFD3] flex items-center justify-center text-base shrink-0">
                      {n.icon || '🔔'}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        {!n.isRead && (
                          <span className="w-2 h-2 rounded-full bg-[#FF6B00] shrink-0" />
                        )}
                        <h3 className="text-sm font-bold text-[#1B1B1B]">
                          {n.title || 'ACE Update'}
                        </h3>
                        {important && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FF6B00] text-white text-[10px] font-bold">
                            <Sparkles className="w-2.5 h-2.5" />
                            Important
                          </span>
                        )}
                        {n.category && (
                          <span className="px-2 py-0.5 rounded-full bg-[#FAF7F2] border border-[#E6DFD3] text-[10px] font-semibold uppercase text-[#6B7280]">
                            {String(n.category).replace('_', ' ')}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#5F584F] leading-relaxed mt-1.5">
                        {n.message}
                      </p>
                      {img && (
                        <img
                          src={img}
                          alt={n.title || 'Announcement visual'}
                          className="mt-3 max-h-44 rounded-xl border border-[#E6DFD3] object-cover"
                        />
                      )}
                      {targetLink && targetLink !== '/dashboard/notifications' && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#FF6B00] mt-2">
                          Open Feature <ExternalLink className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] text-[#6B7280]">
                      {formatRelativeTime(n.createdAt)}
                    </span>
                    <button
                      type="button"
                      aria-label="Delete notification"
                      onClick={(e) => handleDelete(e, n._id)}
                      className="p-1.5 rounded-lg text-[#9B9388] hover:text-red-500 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
