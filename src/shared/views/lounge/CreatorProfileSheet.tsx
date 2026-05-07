import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Ban, Flag, Loader2, UserPlus, UserRoundCheck, X } from 'lucide-react';
import { loungeService } from '@shared/services/loungeService';
import type { LoungePost } from '../../types';
import { SafeImage } from '@shared/components/SafeImage';
import { useI18n } from '@shared/i18n/useI18n';
import { useUserStore } from '@shared/stores/userStore';

interface CreatorProfileSheetProps {
  open: boolean;
  userId: string | null;
  onClose: () => void;
  onRequireAuth: () => void;
  onUpdated?: () => void;
}

export const CreatorProfileSheet: React.FC<CreatorProfileSheetProps> = ({
  open,
  userId,
  onClose,
  onRequireAuth,
  onUpdated,
}) => {
  const { t } = useI18n();
  const { user } = useUserStore();
  const [isLoading, setIsLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [profile, setProfile] = useState<any | null>(null);
  const [posts, setPosts] = useState<LoungePost[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !userId) return;
    let cancelled = false;

    setIsLoading(true);
    setError(null);

    Promise.all([
      loungeService.getCreatorProfile(userId),
      loungeService.getCreatorPosts(userId, { limit: 6 }),
    ])
      .then(([profileRes, postRes]) => {
        if (cancelled) return;
        setProfile(profileRes.profile);
        setPosts(postRes.posts);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : String(err));
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, userId]);

  const requireAuth = () => {
    if (user?.id) return true;
    onRequireAuth();
    return false;
  };

  const handleFollowToggle = async () => {
    if (!profile?.userId) return;
    if (!requireAuth()) return;

    try {
      setBusy(true);
      if (profile.isFollowing) {
        await loungeService.unfollow(profile.userId);
      } else {
        await loungeService.follow(profile.userId);
      }
      const refreshed = await loungeService.getCreatorProfile(profile.userId);
      setProfile(refreshed.profile);
      onUpdated?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleBlockToggle = async () => {
    if (!profile?.userId) return;
    if (!requireAuth()) return;

    try {
      setBusy(true);
      if (profile.isBlocked) {
        await loungeService.unblock(profile.userId);
      } else {
        await loungeService.block(profile.userId);
      }
      const refreshed = await loungeService.getCreatorProfile(profile.userId);
      setProfile(refreshed.profile);
      onUpdated?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleReport = async () => {
    if (!profile?.userId) return;
    if (!requireAuth()) return;
    const reason = window.prompt(t('lounge.profile.reportPrompt'));
    if (!reason) return;

    try {
      setBusy(true);
      await loungeService.report({ targetUserId: profile.userId, reason, detail: '' });
      onUpdated?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[240] bg-black/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-6"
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
              <h3 className="text-lg font-black text-[#3f3a34]">{t('lounge.profile.title')}</h3>
              <button onClick={onClose} className="p-2 rounded-lg hover:bg-[#f5f4f1]">
                <X size={18} />
              </button>
            </div>

            {isLoading ? (
              <div className="py-16 grid place-items-center text-[#7a736c]">
                <Loader2 className="animate-spin" />
              </div>
            ) : error ? (
              <div className="py-8 text-sm text-red-600">{error}</div>
            ) : profile ? (
              <>
                <div className="mt-4 flex items-center gap-3">
                  <img
                    src={profile.userAvatar}
                    className="w-14 h-14 rounded-2xl object-cover bg-[#f3efe8]"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-black text-[#3f3a34] truncate">{profile.userName}</div>
                    <div className="text-xs text-[#7a736c]">
                      Lv.{profile.level} · XP {profile.xp}
                    </div>
                    <div className="mt-1 flex gap-1.5 flex-wrap">
                      {(profile.badges || []).slice(0, 4).map((badge: string) => (
                        <span
                          key={badge}
                          className="text-[10px] px-2 py-0.5 rounded-full bg-[#f3efe8] text-[#6f6860]"
                        >
                          {badge}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-4 gap-2 text-center">
                  <div className="rounded-xl bg-[#f8f6f2] p-2">
                    <div className="text-[11px] text-[#8a847d]">{t('lounge.profile.posts')}</div>
                    <div className="font-bold">{profile.totalPosts}</div>
                  </div>
                  <div className="rounded-xl bg-[#f8f6f2] p-2">
                    <div className="text-[11px] text-[#8a847d]">
                      {t('lounge.profile.followers')}
                    </div>
                    <div className="font-bold">{profile.followers}</div>
                  </div>
                  <div className="rounded-xl bg-[#f8f6f2] p-2">
                    <div className="text-[11px] text-[#8a847d]">{t('lounge.profile.echoes')}</div>
                    <div className="font-bold">{profile.totalEchoes}</div>
                  </div>
                  <div className="rounded-xl bg-[#f8f6f2] p-2">
                    <div className="text-[11px] text-[#8a847d]">{t('lounge.profile.gifts')}</div>
                    <div className="font-bold">{profile.totalGifts}</div>
                  </div>
                </div>

                {profile.moodPortrait ? (
                  <div className="mt-4 rounded-xl bg-[#f8f6f2] p-3">
                    <div className="text-[12px] font-bold text-[#4a453f] mb-2">
                      {t('lounge.profile.moodPortrait')}
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <div className="text-[11px] text-[#8a847d] mb-1">
                          {t('lounge.profile.last7')}
                        </div>
                        <div className="flex gap-1 flex-wrap">
                          {(profile.moodPortrait.top7 || []).map((row: any) => (
                            <span
                              key={`m7_${row.type}`}
                              className="text-[10px] px-2 py-0.5 rounded-full bg-white text-[#5a524a]"
                            >
                              {t(`lounge.echo.${row.type}` as any)} {row.count}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-[#8a847d] mb-1">
                          {t('lounge.profile.last30')}
                        </div>
                        <div className="flex gap-1 flex-wrap">
                          {(profile.moodPortrait.top30 || []).map((row: any) => (
                            <span
                              key={`m30_${row.type}`}
                              className="text-[10px] px-2 py-0.5 rounded-full bg-white text-[#5a524a]"
                            >
                              {t(`lounge.echo.${row.type}` as any)} {row.count}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : null}

                <div className="mt-4 grid grid-cols-3 gap-2">
                  <button
                    disabled={busy}
                    onClick={handleFollowToggle}
                    className="h-10 rounded-xl bg-[#a6dcc8] hover:bg-[#9ad3be] text-[#1f2f2b] text-sm font-bold flex items-center justify-center gap-1"
                  >
                    {profile.isFollowing ? <UserRoundCheck size={15} /> : <UserPlus size={15} />}
                    {profile.isFollowing
                      ? t('lounge.profile.unfollow')
                      : t('lounge.profile.follow')}
                  </button>
                  <button
                    disabled={busy}
                    onClick={handleBlockToggle}
                    className="h-10 rounded-xl bg-[#f3efe8] hover:bg-[#e8e1d6] text-[#4a453f] text-sm font-bold flex items-center justify-center gap-1"
                  >
                    <Ban size={15} />
                    {profile.isBlocked ? t('lounge.profile.unblock') : t('lounge.profile.block')}
                  </button>
                  <button
                    disabled={busy}
                    onClick={handleReport}
                    className="h-10 rounded-xl bg-[#f3efe8] hover:bg-[#e8e1d6] text-[#4a453f] text-sm font-bold flex items-center justify-center gap-1"
                  >
                    <Flag size={15} />
                    {t('lounge.profile.report')}
                  </button>
                </div>

                <div className="mt-5">
                  <div className="text-sm font-bold text-[#4a453f] mb-2">
                    {t('lounge.profile.recentWorks')}
                  </div>
                  {posts.length === 0 ? (
                    <div className="text-xs text-[#8a847d]">{t('lounge.profile.noWorks')}</div>
                  ) : (
                    <div className="grid grid-cols-3 gap-2">
                      {posts.map((post) => (
                        <div
                          key={post.id}
                          className="rounded-xl overflow-hidden border border-black/5 bg-[#f8f6f2]"
                        >
                          <SafeImage
                            src={post.imageUrl}
                            className="w-full aspect-square object-cover"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : null}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
