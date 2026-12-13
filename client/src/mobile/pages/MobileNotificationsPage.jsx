import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Bell, CheckCheck, RefreshCw, Trash2 } from 'lucide-react';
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

export default function MobileNotificationsPage({ onUnreadSynced }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all'); // 'all' | 'unread'

  const loadNotifications = useCallback(async (isRefresh = false) => {
    try {
      setError('');
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const res = await getNotifications({ limit: 40 });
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
  }, [onUnreadSynced]);

  useEffect(() => {
    loadNotifications(false);
  }, [loadNotifications]);

  const unreadCount = useMemo(
    () => items.filter((n) => !n.isRead).length,
    [items]
  );

  const visibleItems = useMemo(
    () => (filter === 'unread' ? items.filter((n) => !n.isRead) : items),
    [items, filter]
  );

  const handleMarkRead = async (notif) => {
    if (notif.isRead) return;
    try {
      await markRead(notif._id);
      setItems((prev) => {
        const next = prev.map((n) => (n._id === notif._id ? { ...n, isRead: true } : n));
        onUnreadSynced?.(next.filter((n) => !n.isRead).length);
        return next;
      });
    } catch {
      toast.error('Could not mark notification as read.');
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

        {/* Filter Chips */}
        <div className="flex items-center gap-2">
          {[
            { id: 'all', label: `All (${items.length})` },
            { id: 'unread', label: `Unread (${unreadCount})` },
          ].map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`h-9 px-4 rounded-full text-xs font-bold border transition-colors ${
                  active
                    ? 'bg-[#1B1B1B] text-white border-[#1B1B1B]'
                    : 'bg-white text-[#5F584F] border-[#E6DFD3]'
                }`}
              >
                {tab.label}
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
            description="Streak milestones, test results, coin rewards and reminders will appear here."
          />
        ) : (
          <div className="space-y-2.5">
            {visibleItems.map((n) => (
              <div
                key={n._id}
                role="button"
                tabIndex={0}
                onClick={() => handleMarkRead(n)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') handleMarkRead(n);
                }}
                className={`p-4 rounded-2xl border transition-colors cursor-pointer ${
                  n.isRead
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
              </div>
            ))}
          </div>
        )}
      </div>
    </MobilePullToRefresh>
  );
}
