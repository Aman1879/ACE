import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, ExternalLink, RefreshCw, Sparkles, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  deleteNotification,
  getNotifications,
  markAllRead,
  markRead,
} from '../../services/notificationService';
import { formatRelativeTime } from '../../utils/formatters';
import {
  MobileEmptyState,
  MobileErrorState,
  MobilePullToRefresh,
  MobileSkeletonCard,
} from '../components/MobileUI';

const MOBILE_CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'unread', label: 'Unread' },
  { id: 'learning_content', label: 'Learning' },
  { id: 'new_game', label: 'Games' },
  { id: 'app_update', label: 'Updates' },
  { id: 'rewards', label: 'Rewards' },
];

export default function MobileNotificationsPage({ onUnreadSynced }) {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');

  const loadNotifications = useCallback(
    async (isRefresh = false) => {
      try {
        setError('');
        if (isRefresh) setRefreshing(true);
        else setLoading(true);

        const res = await getNotifications({ limit: 60 });
        const list = Array.isArray(res?.data?.data)
          ? res.data.data
          : Array.isArray(res?.data)
          ? res.data
          : [];
        setItems(list);
        onUnreadSynced?.(list.filter((n) => !n.isRead).length);
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load notifications.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [onUnreadSynced]
  );

  useEffect(() => {
    loadNotifications(false);
    const onUpdated = () => loadNotifications(true);
    window.addEventListener('ace-notifications-updated', onUpdated);
    return () => window.removeEventListener('ace-notifications-updated', onUpdated);
  }, [loadNotifications]);

  const unreadCount = useMemo(() => items.filter((n) => !n.isRead).length, [items]);

  const visibleItems = useMemo(() => {
    return items.filter((n) => {
      if (filter === 'all') return true;
      if (filter === 'unread') return !n.isRead;
      if (filter === 'rewards') {
        return (
          n.category === 'rewards' ||
          ['xp_earned', 'token_earned', 'badge_unlocked', 'streak_milestone', 'coin_adjustment'].includes(
            n.type
          )
        );
      }
      return n.category === filter || n.type === filter;
    });
  }, [items, filter]);

  const handleOpenNotification = async (notif) => {
    if (!notif.isRead) {
      try {
        await markRead(notif._id);
        setItems((prev) => {
          const next = prev.map((n) =>
            n._id === notif._id ? { ...n, isRead: true } : n
          );
          onUnreadSynced?.(next.filter((n) => !n.isRead).length);
          return next;
        });
      } catch {
        toast.error('Could not mark notification as read.');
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
      onUnreadSynced?.(0);
      toast.success('All notifications marked read');
    } catch {
      toast.error('Could not update notifications.');
    }
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    try {
      await deleteNotification(id);
      setItems((prev) => {
        const next = prev.filter((n) => n._id !== id);
        onUnreadSynced?.(next.filter((n) => !n.isRead).length);
        return next;
      });
    } catch {
      toast.error('Could not delete notification.');
    }
  };

  return (
    <MobilePullToRefresh
      refreshing={refreshing}
      onRefresh={() => loadNotifications(true)}
    >
      <div className="space-y-4 pb-2">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="font-serif text-2xl font-bold text-[#1B1B1B]">
              Notifications
            </h1>
            <p className="text-xs text-[#6B7280]">
              {unreadCount > 0 ? `${unreadCount} unread updates` : 'All caught up'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="h-9 px-3 rounded-full bg-[#EEFBF1] border border-[#CBEFD2] text-[11px] font-bold text-[#2E8F43] inline-flex items-center gap-1 active:scale-95 transition-transform"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Read all
              </button>
            )}
            <button
              type="button"
              onClick={() => loadNotifications(true)}
              aria-label="Refresh notifications"
              className="w-9 h-9 rounded-full bg-white border border-[#E6DFD3] flex items-center justify-center text-[#1B1B1B] active:scale-95 transition-transform"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Category Filter Strip */}
        <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar pb-0.5">
          {MOBILE_CATEGORIES.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`h-9 px-3.5 rounded-full text-xs font-bold border shrink-0 transition-colors ${
                  active
                    ? 'bg-[#1B1B1B] text-white border-[#1B1B1B]'
                    : 'bg-white text-[#5F584F] border-[#E6DFD3]'
                }`}
              >
                {tab.label}
                {tab.id === 'unread' && unreadCount > 0 ? ` (${unreadCount})` : ''}
              </button>
            );
          })}
        </div>

        {error && <MobileErrorState message={error} onRetry={() => loadNotifications(false)} />}

        {loading ? (
          <div className="space-y-3">
            <MobileSkeletonCard lines={2} />
            <MobileSkeletonCard lines={2} />
            <MobileSkeletonCard lines={2} />
          </div>
        ) : visibleItems.length === 0 ? (
          <MobileEmptyState
            icon={Bell}
            title={filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
            description="Announcements, app updates, streak milestones, and coin rewards will stay available here."
          />
        ) : (
          <div className="space-y-2.5">
            {visibleItems.map((n) => {
              const target = n.deepLink || n.data?.deepLink;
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
                  className={`p-4 rounded-2xl border transition-colors cursor-pointer ${
                    important && !n.isRead
                      ? 'bg-[#FFF3E6] border-[#FF6B00]/50 shadow-sm'
                      : n.isRead
                      ? 'bg-white border-[#EAE2D6]'
                      : 'bg-[#FFF5EC] border-[#FFD6B8] shadow-sm'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {!n.isRead && (
                        <span className="w-2 h-2 rounded-full bg-[#FF6B00] shrink-0" />
                      )}
                      <h3 className="text-sm font-bold text-[#1B1B1B] truncate">
                        {n.title || 'ACE Update'}
                      </h3>
                      {important && (
                        <span className="px-1.5 py-0.5 rounded-full bg-[#FF6B00] text-white text-[9px] font-bold inline-flex items-center gap-0.5 shrink-0">
                          <Sparkles className="w-2.5 h-2.5" />
                          Key
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[10px] font-medium text-[#6B7280]">
                        {formatRelativeTime(n.createdAt)}
                      </span>
                      <button
                        type="button"
                        aria-label="Delete notification"
                        onClick={(e) => handleDelete(e, n._id)}
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-[#9B9388] hover:text-red-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-[#5F584F] leading-relaxed mt-1.5">
                    {n.message}
                  </p>
                  {img && (
                    <img
                      src={img}
                      alt={n.title || 'Notification banner'}
                      className="mt-2.5 w-full max-h-36 object-cover rounded-xl border border-[#EAE2D6]"
                    />
                  )}
                  {target && target !== '/dashboard/notifications' && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#FF6B00] mt-2">
                      Open <ExternalLink className="w-3 h-3" />
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </MobilePullToRefresh>
  );
}
