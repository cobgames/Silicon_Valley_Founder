import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Loader2, Trophy, X } from 'lucide-react';
import { loungeService } from '@shared/services/loungeService';
import type { LeaderboardEntry } from '@shared/services/api/types';
import { useI18n } from '@shared/i18n/useI18n';

interface LeaderboardSheetProps {
  open: boolean;
  onClose: () => void;
}

export const LeaderboardSheet: React.FC<LeaderboardSheetProps> = ({ open, onClose }) => {
  const { t, formatNumber } = useI18n();
  const [type, setType] = useState<'works' | 'creators'>('works');
  const [period, setPeriod] = useState<'day' | 'week'>('day');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const load = async (cursor?: string) => {
    if (cursor) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }
    try {
      const response = await loungeService.getLeaderboard({
        type,
        period,
        cursor,
        limit: 20,
      });
      setEntries((prev) => (cursor ? [...prev, ...response.entries] : response.entries));
      setNextCursor(response.nextCursor);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    load();
  }, [open, type, period]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[246] bg-black/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-6"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            className="w-full sm:max-w-2xl bg-white rounded-t-[1.75rem] sm:rounded-2xl p-5 sm:p-6 max-h-[88vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-[#3f3a34]">{t('lounge.leaderboard.title')}</h3>
              <button onClick={onClose} className="p-2 rounded-lg hover:bg-[#f5f4f1]">
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 flex items-center gap-2">
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#f1eee8]">
                <button
                  className={`h-8 px-3 rounded-lg text-sm font-semibold ${type === 'works' ? 'bg-white text-[#2f2a24]' : 'text-[#766f67]'}`}
                  onClick={() => setType('works')}
                >
                  {t('lounge.leaderboard.works')}
                </button>
                <button
                  className={`h-8 px-3 rounded-lg text-sm font-semibold ${type === 'creators' ? 'bg-white text-[#2f2a24]' : 'text-[#766f67]'}`}
                  onClick={() => setType('creators')}
                >
                  {t('lounge.leaderboard.creators')}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#f1eee8] ml-auto">
                <button
                  className={`h-8 px-3 rounded-lg text-sm font-semibold ${period === 'day' ? 'bg-white text-[#2f2a24]' : 'text-[#766f67]'}`}
                  onClick={() => setPeriod('day')}
                >
                  {t('lounge.leaderboard.day')}
                </button>
                <button
                  className={`h-8 px-3 rounded-lg text-sm font-semibold ${period === 'week' ? 'bg-white text-[#2f2a24]' : 'text-[#766f67]'}`}
                  onClick={() => setPeriod('week')}
                >
                  {t('lounge.leaderboard.week')}
                </button>
              </div>
            </div>

            {loading ? (
              <div className="py-16 grid place-items-center text-[#7a736c]">
                <Loader2 className="animate-spin" />
              </div>
            ) : entries.length === 0 ? (
              <div className="py-14 text-center text-sm text-[#7a736c]">
                {t('lounge.leaderboard.empty')}
              </div>
            ) : (
              <div className="mt-4 space-y-2">
                {entries.map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-xl border border-black/5 bg-[#faf8f5] p-3 flex items-center gap-3"
                  >
                    <div className="w-7 text-center font-black text-[#3f3a34]">#{entry.rank}</div>
                    {entry.imageUrl ? (
                      <img src={entry.imageUrl} className="w-11 h-11 rounded-lg object-cover" />
                    ) : (
                      <img
                        src={entry.userAvatar}
                        className="w-11 h-11 rounded-lg object-cover bg-[#eee9e1]"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-[#3f3a34] truncate">
                        {entry.title || entry.userName}
                      </div>
                      <div className="text-xs text-[#7a736c] truncate">@{entry.userName}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-black text-[#2f6f58]">
                        {formatNumber(entry.score)}
                      </div>
                      <div className="text-[11px] text-[#7a736c] flex items-center gap-1 justify-end">
                        <Trophy size={12} />
                        {t('lounge.leaderboard.score')}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {nextCursor && (
              <div className="mt-4 flex justify-center">
                <button
                  className="h-9 px-4 rounded-xl bg-[#f3efe8] hover:bg-[#e8e1d6] text-sm font-semibold"
                  onClick={() => load(nextCursor)}
                  disabled={loadingMore}
                >
                  {loadingMore ? t('common.loading') : t('lounge.loadMore')}
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
