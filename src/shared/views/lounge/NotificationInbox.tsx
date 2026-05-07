import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, Loader2, MailCheck, X } from 'lucide-react';
import { loungeService } from '@shared/services/loungeService';
import type { NotificationItem } from '@shared/services/api/types';
import { useI18n } from '@shared/i18n/useI18n';
import { useUserStore } from '@shared/stores/userStore';

interface NotificationInboxProps {
  open: boolean;
  onClose: () => void;
  onRequireAuth: () => void;
}

export const NotificationInbox: React.FC<NotificationInboxProps> = ({
  open,
  onClose,
  onRequireAuth,
}) => {
  const { t, formatDateTime } = useI18n();
  const { user } = useUserStore();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [unread, setUnread] = useState(0);

  const load = async (cursor?: string) => {
    if (!user?.id) return;
    if (cursor) {
      setIsLoadingMore(true);
    } else {
      setIsLoading(true);
    }
    try {
      const response = await loungeService.getNotifications({ cursor, limit: 20 });
      setItems((prev) => (cursor ? [...prev, ...response.items] : response.items));
      setNextCursor(response.nextCursor);
      setUnread(response.unread);
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    if (!user?.id) return;
    load();
  }, [open, user?.id]);

  const handleRead = async (id: string) => {
    if (!user?.id) return;
    try {
      const response = await loungeService.readNotification(id);
      setItems((prev) => prev.map((item) => (item.id === id ? { ...item, read: true } : item)));
      setUnread(response.unread);
    } catch {
      // Ignore single item failure.
    }
  };

  const handleReadAll = async () => {
    if (!user?.id) return;
    const response = await loungeService.readAllNotifications();
    setItems((prev) => prev.map((item) => ({ ...item, read: true })));
    setUnread(response.unread);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[245] bg-black/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-6"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            className="w-full sm:max-w-xl bg-white rounded-t-[1.75rem] sm:rounded-2xl p-5 sm:p-6 max-h-[84vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-black text-[#3f3a34]">
                  {t('lounge.notifications.title')}
                </h3>
                <p className="text-xs text-[#7a736c]">
                  {t('lounge.notifications.unread', { count: unread })}
                </p>
              </div>
              <button onClick={onClose} className="p-2 rounded-lg hover:bg-[#f5f4f1]">
                <X size={18} />
              </button>
            </div>

            {!user?.id ? (
              <div className="py-14 text-center">
                <p className="text-sm text-[#7a736c] mb-3">
                  {t('lounge.notifications.loginRequired')}
                </p>
                <button
                  className="h-10 px-4 rounded-xl bg-[#a6dcc8] text-[#1f2f2b] font-bold"
                  onClick={onRequireAuth}
                >
                  {t('user.loginSignup')}
                </button>
              </div>
            ) : (
              <>
                <div className="mt-3 flex justify-end">
                  <button
                    className="h-9 px-3 rounded-xl bg-[#f3efe8] hover:bg-[#e8e1d6] text-sm text-[#4a453f] font-semibold flex items-center gap-1"
                    onClick={handleReadAll}
                    disabled={unread === 0}
                  >
                    <MailCheck size={14} />
                    {t('lounge.notifications.readAll')}
                  </button>
                </div>

                {isLoading ? (
                  <div className="py-16 grid place-items-center text-[#7a736c]">
                    <Loader2 className="animate-spin" />
                  </div>
                ) : items.length === 0 ? (
                  <div className="py-14 text-center text-sm text-[#7a736c]">
                    <Bell className="mx-auto mb-2 opacity-50" />
                    {t('lounge.notifications.empty')}
                  </div>
                ) : (
                  <div className="mt-3 space-y-2">
                    {items.map((item) => (
                      <button
                        key={item.id}
                        className={`w-full text-left rounded-xl border p-3 transition ${
                          item.read
                            ? 'bg-[#faf8f5] border-black/5'
                            : 'bg-[#f2fbf7] border-[#b6e7d3]'
                        }`}
                        onClick={() => handleRead(item.id)}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-sm font-bold text-[#3f3a34]">{item.title}</div>
                            <div className="text-xs text-[#6f6860] mt-0.5">{item.body}</div>
                          </div>
                          {!item.read && (
                            <span className="w-2 h-2 rounded-full bg-[#22c55e] mt-1" />
                          )}
                        </div>
                        <div className="text-[11px] text-[#8b857e] mt-1.5">
                          {formatDateTime(item.createdAt)}
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {nextCursor && (
                  <div className="mt-4 flex justify-center">
                    <button
                      className="h-9 px-4 rounded-xl bg-[#f3efe8] hover:bg-[#e8e1d6] text-sm font-semibold"
                      onClick={() => load(nextCursor)}
                      disabled={isLoadingMore}
                    >
                      {isLoadingMore ? t('common.loading') : t('lounge.loadMore')}
                    </button>
                  </div>
                )}
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
