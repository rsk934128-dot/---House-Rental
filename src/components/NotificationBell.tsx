import React, { useState, useEffect, useRef } from 'react';
import { AppNotification } from '../types';
import { useLanguage } from '../context/LanguageContext';
import {
  Bell,
  Check,
  CheckCheck,
  CreditCard,
  Inbox,
  MessageCircle,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

interface NotificationBellProps {
  notifications: AppNotification[];
  onMarkAsRead: (notificationId: string) => void;
  onMarkAllRead: () => void;
  onSelectNotification: (notification: AppNotification) => void;
}

export const NotificationBell: React.FC<NotificationBellProps> = ({
  notifications,
  onMarkAsRead,
  onMarkAllRead,
  onSelectNotification,
}) => {
  const { bi, formatNumber, formatDate } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [filterMode, setFilterMode] = useState<'all' | 'unread'>('all');
  const containerRef = useRef<HTMLDivElement | null>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const visibleNotifications =
    filterMode === 'unread'
      ? notifications.filter((n) => !n.read)
      : notifications;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const getTypeIcon = (type: AppNotification['type']) => {
    switch (type) {
      case 'payment':
        return <CreditCard className="w-4 h-4 text-emerald-600" />;
      case 'chat':
        return <MessageCircle className="w-4 h-4 text-teal-600" />;
      case 'inquiry':
        return <Inbox className="w-4 h-4 text-amber-600" />;
      case 'booking_status':
        return <ShieldCheck className="w-4 h-4 text-emerald-700" />;
      default:
        return <Sparkles className="w-4 h-4 text-slate-600" />;
    }
  };

  const formatTime = (iso: string) =>
    formatDate(iso, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        id="btn-notification-bell"
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={bi('নোটিফিকেশন দেখুন', 'View notifications')}
        title={bi('রিয়েল-টাইম নোটিফিকেশন', 'Real-time notifications')}
        className={`relative p-2 rounded-xl border transition-colors cursor-pointer ${
          isOpen
            ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
            : 'bg-white border-slate-200/80 hover:border-emerald-200 hover:bg-emerald-50 text-slate-600 hover:text-emerald-700'
        }`}
      >
        <Bell className="w-4 h-4 sm:w-5 sm:h-5" />
        {unreadCount > 0 && (
          <span
            id="notification-unread-badge"
            className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold font-mono tabular-nums flex items-center justify-center ring-2 ring-white"
          >
            {unreadCount > 99 ? '99+' : formatNumber(unreadCount)}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          id="notification-dropdown"
          className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-[4.25rem] sm:top-full sm:mt-2 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2 bg-slate-50/70">
            <div className="flex items-center space-x-2">
              <span className="text-sm font-bold text-slate-900">
                {bi('নোটিফিকেশন', 'Notifications')}
              </span>
              {unreadCount > 0 && (
                <span className="text-[11px] font-bold font-mono tabular-nums px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
                  {formatNumber(unreadCount)} {bi('অপঠিত', 'unread')}
                </span>
              )}
            </div>

            {unreadCount > 0 && (
              <button
                id="btn-mark-all-notifications-read"
                type="button"
                onClick={onMarkAllRead}
                className="inline-flex items-center space-x-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-900 cursor-pointer whitespace-nowrap"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>{bi('সব পঠিত করুন', 'Mark all read')}</span>
              </button>
            )}
          </div>

          {/* Filter Strip */}
          <div className="px-4 py-2 border-b border-slate-100 flex items-center gap-1.5 bg-white">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                filterMode === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {bi('সব', 'All')} ({formatNumber(notifications.length)})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('unread')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                filterMode === 'unread'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {bi('অপঠিত', 'Unread')} ({formatNumber(unreadCount)})
            </button>
          </div>

          {/* List */}
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {visibleNotifications.length === 0 ? (
              <div className="py-10 px-4 text-center space-y-1.5">
                <Bell className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs font-semibold text-slate-700">
                  {filterMode === 'unread'
                    ? bi('কোনো অপঠিত নোটিফিকেশন নেই', 'No unread notifications')
                    : bi('এখনো কোনো নোটিফিকেশন আসেনি', 'No notifications yet')}
                </p>
                <p className="text-[11px] text-slate-400">
                  {bi(
                    'আবেদন, পেমেন্ট বা চ্যাট মেসেজ এলে এখানে তাৎক্ষণিক দেখাবে।',
                    'Inquiries, payments, and chat messages will appear here in real time.'
                  )}
                </p>
              </div>
            ) : (
              visibleNotifications.slice(0, 25).map((item) => (
                <div
                  key={item.id}
                  onClick={() => {
                    if (!item.read) onMarkAsRead(item.id);
                    onSelectNotification(item);
                    setIsOpen(false);
                  }}
                  className={`px-4 py-3 flex items-start gap-3 transition-colors cursor-pointer ${
                    item.read
                      ? 'bg-white hover:bg-slate-50'
                      : 'bg-emerald-50/50 hover:bg-emerald-50'
                  }`}
                >
                  <div className="w-8 h-8 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0 mt-0.5">
                    {getTypeIcon(item.type)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {item.title}
                      </p>
                      {!item.read && (
                        <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2 leading-relaxed">
                      {item.message}
                    </p>
                    <div className="flex items-center justify-between mt-1.5">
                      <span className="text-[10px] text-slate-400">
                        {formatTime(item.createdAt)}
                      </span>
                      {!item.read && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onMarkAsRead(item.id);
                          }}
                          className="inline-flex items-center space-x-1 text-[10px] font-semibold text-emerald-700 hover:underline cursor-pointer"
                        >
                          <Check className="w-3 h-3" />
                          <span>{bi('পঠিত', 'Mark read')}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
