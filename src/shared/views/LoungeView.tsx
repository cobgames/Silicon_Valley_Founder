import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell,
  Eye,
  Gift,
  Loader2,
  RefreshCw,
  Share2,
  Sparkles,
  Trophy,
  UserRound,
  Wand2,
  X,
} from 'lucide-react';
import type { LoungePost, Sticker, MetaData } from '../types';
import { loungeService } from '@shared/services/loungeService';
import { playSfx } from '@shared/services/audioManager';
import { SafeImage } from '@shared/components/SafeImage';
import { ALL_STICKERS } from '@shared/data/stickers';
import { walletToMetaPatch } from '@shared/services/api/endpoints';
import { useI18n } from '@shared/i18n/useI18n';
import { useUserStore } from '@shared/stores/userStore';
import { AuthModal } from '@shared/components/AuthModal';
import type { EchoType } from '@shared/services/api/types';
import { CreatorProfileSheet } from './lounge/CreatorProfileSheet';
import { NotificationInbox } from './lounge/NotificationInbox';
import { LeaderboardSheet } from './lounge/LeaderboardSheet';
import { MoodResponseBar } from './lounge/MoodResponseBar';
import { GiftStickerWallSheet } from './lounge/GiftStickerWallSheet';
import { GiftTrajectoryLayer, type GiftBurst } from './lounge/GiftTrajectoryLayer';
import { resolveGiftStickerPath } from '@core/platformAssets';

interface LoungeViewProps {
  meta: MetaData;
  onUpdateMeta: (updates: Partial<MetaData>) => void;
}

const ECHO_OPTIONS: Array<{ type: EchoType; icon: string; labelKey: string }> = [
  { type: 'peaceful', icon: '🕊️', labelKey: 'lounge.echo.peaceful' },
  { type: 'dreamy', icon: '✨', labelKey: 'lounge.echo.dreamy' },
  { type: 'warm', icon: '☕', labelKey: 'lounge.echo.warm' },
  { type: 'blue', icon: '🌧️', labelKey: 'lounge.echo.blue' },
  { type: 'healing', icon: '🌿', labelKey: 'lounge.echo.healing' },
  { type: 'awe', icon: '🌌', labelKey: 'lounge.echo.awe' },
];

function formatRelativeTime(ts?: number, locale = 'zh-CN') {
  if (!ts) return '--';
  const deltaMs = Date.now() - ts;
  const min = Math.max(1, Math.floor(deltaMs / 60_000));
  if (min < 60) return locale.startsWith('en') ? `${min}m ago` : `${min}分钟前`;
  const hour = Math.floor(min / 60);
  if (hour < 24) return locale.startsWith('en') ? `${hour}h ago` : `${hour}小时前`;
  const day = Math.floor(hour / 24);
  return locale.startsWith('en') ? `${day}d ago` : `${day}天前`;
}

function toShareText(post: LoungePost) {
  return `${post.title}\nPrompt: ${post.generationData.prompt}\nSeed: ${post.generationData.seed}`;
}

function deriveGiftPreview(post: LoungePost) {
  if (post.giftPreview?.items?.length) {
    return post.giftPreview;
  }
  const grouped = new Map<string, { id: string; emoji: string; count: number }>();
  (post.placedStickers || []).forEach((item) => {
    const key = `${String(item.stickerId || '')}:${String(item.emoji || '')}`;
    if (!grouped.has(key)) {
      grouped.set(key, {
        id: String(item.stickerId || item.id || key),
        emoji: String(item.emoji || '✨'),
        count: 0,
      });
    }
    grouped.get(key)!.count += 1;
  });
  const items = Array.from(grouped.values())
    .slice(0, 3)
    .map((item, idx) => ({
      ...item,
      size: 44,
      rotation: idx === 0 ? -8 : idx === 1 ? 7 : 0,
      zIndex: 10 + idx,
    }));
  return {
    items,
    overflow: Math.max(0, (post.placedStickers || []).length - items.length),
    total: (post.placedStickers || []).length,
  };
}

const GiftVisual: React.FC<{
  id: string;
  emoji: string;
  className?: string;
}> = ({ id, emoji, className }) => {
  const [errored, setErrored] = useState(false);
  const src = resolveGiftStickerPath(id, '');
  if (!src || errored) {
    return <span className={className}>{emoji}</span>;
  }
  return (
    <img
      src={src}
      alt={id}
      className={className || 'w-9 h-9 object-contain'}
      onError={() => setErrored(true)}
    />
  );
};

export const LoungeView: React.FC<LoungeViewProps> = ({ meta, onUpdateMeta }) => {
  const { t, locale } = useI18n();
  const { user } = useUserStore();
  const [posts, setPosts] = useState<LoungePost[]>([]);
  const [activeTab, setActiveTab] = useState<'for_you' | 'following' | 'latest'>('for_you');
  const [isLoading, setIsLoading] = useState(true);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [stickerDrawerOpen, setStickerDrawerOpen] = useState(false);
  const [selectedPost, setSelectedPost] = useState<LoungePost | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [profileUserId, setProfileUserId] = useState<string | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [giftWallPost, setGiftWallPost] = useState<LoungePost | null>(null);
  const [giftWallOpen, setGiftWallOpen] = useState(false);
  const [activeMoodByPost, setActiveMoodByPost] = useState<Record<string, EchoType | null>>({});
  const [giftBursts, setGiftBursts] = useState<GiftBurst[]>([]);

  const isLoggedIn = Boolean(user?.id);

  const requireAuth = useCallback(() => {
    if (isLoggedIn) return true;
    setShowAuthModal(true);
    return false;
  }, [isLoggedIn]);

  const loadFeed = useCallback(
    async (opts?: { reset?: boolean }) => {
      const reset = opts?.reset ?? true;
      if (reset) {
        setIsLoading(true);
      } else {
        setIsFetchingMore(true);
      }

      try {
        const response = await loungeService.getPosts({
          tab: activeTab,
          sort: activeTab === 'latest' ? 'latest' : undefined,
          cursor: reset ? undefined : nextCursor || undefined,
          limit: 20,
        });
        if (reset) {
          setPosts(response.posts);
        } else {
          setPosts((prev) => [...prev, ...response.posts]);
        }
        setNextCursor(response.nextCursor);
      } finally {
        setIsLoading(false);
        setIsFetchingMore(false);
      }
    },
    [activeTab, nextCursor],
  );

  const syncUnread = useCallback(async () => {
    if (!isLoggedIn) {
      setUnreadCount(0);
      return;
    }
    try {
      const response = await loungeService.getNotifications({ limit: 1 });
      setUnreadCount(response.unread);
    } catch {
      setUnreadCount(0);
    }
  }, [isLoggedIn]);

  useEffect(() => {
    setNextCursor(null);
    loadFeed({ reset: true });
  }, [activeTab, loadFeed]);

  useEffect(() => {
    syncUnread();
  }, [syncUnread]);

  const handleStyleSync = async (post: LoungePost) => {
    try {
      const { prompt, seed, style } = post.generationData;
      await navigator.clipboard.writeText(
        `Prompt: ${prompt}\nSeed: ${seed}\nStyle: ${style || ''}`,
      );
      setToast(`${t('lounge.toast.styleAcquired')} ✨`);
      playSfx('SUCCESS');
    } catch {
      setToast(t('share.actionFailed'));
    }
    setTimeout(() => setToast(null), 2500);
  };

  const handleShare = async (post: LoungePost) => {
    const text = toShareText(post);
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: post.title, text });
        setToast(t('lounge.toast.shared'));
      } catch {
        // Ignore cancel.
      }
    } else {
      try {
        await navigator.clipboard.writeText(text);
        setToast(t('lounge.toast.sharedCopied'));
      } catch {
        setToast(t('share.actionFailed'));
      }
    }
    setTimeout(() => setToast(null), 2000);
  };

  const handleSendEcho = async (post: LoungePost, echoType: EchoType) => {
    if (!requireAuth()) return;
    try {
      const response = await loungeService.echo(post.id, echoType);
      setPosts((prev) => prev.map((p) => (p.id === post.id ? { ...p, ...response.post } : p)));
      setActiveMoodByPost((prev) => ({ ...prev, [post.id]: echoType }));
      setToast(
        `${t('lounge.toast.echoSent')} ${ECHO_OPTIONS.find((i) => i.type === echoType)?.icon || ''}`,
      );
      playSfx('SUCCESS');
      setTimeout(() => setToast(null), 1800);
    } catch (error) {
      setToast(error instanceof Error ? error.message : t('lounge.toast.echoFailed'));
      setTimeout(() => setToast(null), 2200);
    }
  };

  const handleOpenGift = (post: LoungePost) => {
    if (!requireAuth()) return;
    setSelectedPost(post);
    setStickerDrawerOpen(true);
  };

  const handleOpenGiftWall = (post: LoungePost) => {
    setGiftWallPost(post);
    setGiftWallOpen(true);
  };

  const handleGiftSticker = async (sticker: Sticker) => {
    if (!selectedPost) return;
    if (!requireAuth()) return;
    if ((meta.inventory?.[sticker.id] || 0) <= 0) {
      setToast(t('lounge.toast.inventoryInsufficient'));
      setTimeout(() => setToast(null), 2200);
      return;
    }

    try {
      setIsSubmitting(true);
      const response = await loungeService.giftSticker(selectedPost.id, sticker.id);
      setPosts((prev) =>
        prev.map((p) => (p.id === selectedPost.id ? { ...p, ...response.post } : p)),
      );
      onUpdateMeta(walletToMetaPatch(response.senderWallet));
      playSfx('POP');
      const burstId = `gift_burst_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const burst: GiftBurst = {
        id: burstId,
        emoji: sticker.emoji,
        toX: -80 + Math.floor(Math.random() * 160),
        toY: -180 - Math.floor(Math.random() * 140),
      };
      setGiftBursts((prev) => [...prev, burst]);
      window.setTimeout(() => {
        setGiftBursts((prev) => prev.filter((item) => item.id !== burstId));
      }, 900);
      setToast(`${t('lounge.toast.giftSent')} 🎁`);
    } catch (error) {
      setToast(error instanceof Error ? error.message : t('lounge.toast.giftFailed'));
    } finally {
      setIsSubmitting(false);
      setStickerDrawerOpen(false);
      setSelectedPost(null);
      setTimeout(() => setToast(null), 2200);
    }
  };

  const openCreatorProfile = (userId: string) => {
    setProfileUserId(userId);
    setProfileOpen(true);
  };

  const availableStickers = useMemo(
    () => ALL_STICKERS.filter((sticker) => (meta.inventory?.[sticker.id] || 0) > 0),
    [meta.inventory],
  );

  return (
    <div className="h-full flex flex-col bg-[#f7f6f2] overflow-hidden">
      <header className="px-4 sm:px-6 pt-6 pb-3 border-b border-black/5 bg-white/85 backdrop-blur">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-3xl sm:text-4xl font-black text-[#3f3a34] tracking-tight">
              {t('lounge.title')}
            </h2>
            <p className="text-xs sm:text-sm font-semibold text-[#7a736c]">
              {t('lounge.subtitle')}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              className="relative p-2.5 rounded-xl bg-white border border-black/5 hover:bg-[#f5f4f1]"
              onClick={() => setNoticeOpen(true)}
              title={t('lounge.notifications.title')}
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-[#ef4444] text-white text-[10px] font-bold grid place-items-center">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>
            <button
              className="p-2.5 rounded-xl bg-white border border-black/5 hover:bg-[#f5f4f1]"
              onClick={() => setLeaderboardOpen(true)}
              title={t('lounge.leaderboard.title')}
            >
              <Trophy size={18} />
            </button>
            <button
              className="p-2.5 rounded-xl bg-white border border-black/5 hover:bg-[#f5f4f1]"
              onClick={() => loadFeed({ reset: true })}
              title={t('common.refresh')}
            >
              <RefreshCw size={18} />
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 bg-[#f1eee8] p-1 rounded-2xl">
          {[
            { id: 'for_you', key: 'lounge.tab.forYou' },
            { id: 'following', key: 'lounge.tab.following' },
            { id: 'latest', key: 'lounge.tab.latest' },
          ].map((tab) => (
            <button
              key={tab.id}
              className={`h-10 rounded-xl text-sm font-bold transition whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-white text-[#2f2a24] shadow-sm'
                  : 'text-[#726c66] hover:text-[#3f3a34]'
              }`}
              onClick={() => setActiveTab(tab.id as 'for_you' | 'following' | 'latest')}
            >
              {t(tab.key as any)}
            </button>
          ))}
        </div>
      </header>

      <div className="flex-1 overflow-y-auto no-scrollbar px-4 sm:px-6 py-4 pb-24">
        {isLoading ? (
          <div className="h-full flex flex-col items-center justify-center opacity-30">
            <Loader2 className="animate-spin mb-4" />
            <p className="text-xs">{t('common.loading')}</p>
          </div>
        ) : posts.length === 0 ? (
          <div className="h-full grid place-items-center text-sm text-[#7a736c]">
            {t('lounge.empty')}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {posts.map((post) => {
                const preview = deriveGiftPreview(post);
                return (
                  <motion.article
                    key={post.id}
                    layout
                    className="rounded-2xl overflow-hidden bg-white shadow-sm border border-black/5"
                  >
                    <div className="relative aspect-[4/3] bg-[#e9e4dd]">
                      <SafeImage src={post.imageUrl} className="w-full h-full object-cover" />
                      <div className="absolute inset-x-3 bottom-3 flex items-end gap-2 pointer-events-none">
                        {preview.items.slice(0, 3).map((item, idx) => (
                          <div
                            key={`${post.id}_${item.id}_${idx}`}
                            className="w-12 h-12 rounded-xl bg-white/92 backdrop-blur shadow flex items-center justify-center text-2xl"
                            style={{
                              transform: `rotate(${Number(item.rotation || 0)}deg)`,
                              zIndex: Number(item.zIndex || 10 + idx),
                            }}
                          >
                            <GiftVisual
                              id={item.id}
                              emoji={item.emoji}
                              className="w-10 h-10 object-contain"
                            />
                          </div>
                        ))}
                        {preview.overflow > 0 ? (
                          <div className="px-2.5 h-7 rounded-full bg-black/65 text-white text-xs font-bold flex items-center">
                            +{preview.overflow}
                          </div>
                        ) : null}
                      </div>
                    </div>

                    <div className="p-3.5">
                      <h4 className="text-base font-black text-[#3f3a34] line-clamp-2">
                        {post.title}
                      </h4>
                      <button
                        className="mt-1 flex items-center gap-2 text-xs text-[#7a736c] hover:text-[#3f3a34]"
                        onClick={() => openCreatorProfile(post.userId)}
                      >
                        <img src={post.userAvatar} className="w-5 h-5 rounded-full" />
                        <span>@{post.userName}</span>
                        <span>·</span>
                        <span>{formatRelativeTime(post.createdAt, locale)}</span>
                      </button>

                      <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-[#5f5851]">
                        <div className="rounded-xl bg-[#f8f6f2] px-2.5 py-1.5">
                          {t('lounge.echoes')}: {post.echoesCount || 0}
                        </div>
                        <div className="rounded-xl bg-[#f8f6f2] px-2.5 py-1.5">
                          {t('lounge.gifts')}: {post.giftCount || 0}
                        </div>
                      </div>

                      <div className="mt-3">
                        <MoodResponseBar
                          breakdown={{
                            peaceful: Number(post.echoBreakdown?.peaceful || 0),
                            dreamy: Number(post.echoBreakdown?.dreamy || 0),
                            warm: Number(post.echoBreakdown?.warm || 0),
                            blue: Number(post.echoBreakdown?.blue || 0),
                            healing: Number(post.echoBreakdown?.healing || 0),
                            awe: Number(post.echoBreakdown?.awe || 0),
                          }}
                          total={Number(post.echoesCount || 0)}
                          activeType={activeMoodByPost[post.id] || null}
                          onSend={(mood) => handleSendEcho(post, mood)}
                          disabled={isSubmitting}
                        />
                      </div>

                      <div className="mt-3 grid grid-cols-5 gap-1.5">
                        <button
                          className="h-9 rounded-xl bg-[#f3efe8] text-[#3f3a34] hover:bg-[#e8e2d8] grid place-items-center"
                          onClick={() => handleOpenGift(post)}
                          title={t('lounge.action.gift')}
                        >
                          <Gift size={16} />
                        </button>
                        <button
                          className="h-9 rounded-xl bg-[#f3efe8] text-[#3f3a34] hover:bg-[#e8e2d8] grid place-items-center"
                          onClick={() => handleOpenGiftWall(post)}
                          title={t('lounge.giftWall.title')}
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          className="h-9 rounded-xl bg-[#f3efe8] text-[#3f3a34] hover:bg-[#e8e2d8] grid place-items-center"
                          onClick={() => handleStyleSync(post)}
                          title={t('lounge.action.copyStyle')}
                        >
                          <Wand2 size={16} />
                        </button>
                        <button
                          className="h-9 rounded-xl bg-[#f3efe8] text-[#3f3a34] hover:bg-[#e8e2d8] grid place-items-center"
                          onClick={() => handleShare(post)}
                          title={t('lounge.action.share')}
                        >
                          <Share2 size={16} />
                        </button>
                        <button
                          className="h-9 rounded-xl bg-[#f3efe8] text-[#3f3a34] hover:bg-[#e8e2d8] grid place-items-center"
                          onClick={() => openCreatorProfile(post.userId)}
                          title={t('lounge.action.profile')}
                        >
                          <UserRound size={16} />
                        </button>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>

            {nextCursor && (
              <div className="flex justify-center mt-5">
                <button
                  disabled={isFetchingMore}
                  className="px-4 py-2 rounded-xl bg-white border border-black/5 hover:bg-[#f8f6f2] disabled:opacity-60"
                  onClick={() => loadFeed({ reset: false })}
                >
                  {isFetchingMore ? t('common.loading') : t('lounge.loadMore')}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <AnimatePresence>
        {stickerDrawerOpen && (
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            className="fixed bottom-0 inset-x-0 bg-white rounded-t-[1.75rem] shadow-2xl z-[220] p-5 pb-10"
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-black text-[#3f3a34] text-base">{t('lounge.selectSticker')}</h3>
              <button
                onClick={() => setStickerDrawerOpen(false)}
                className="p-2 rounded-lg hover:bg-[#f5f4f1]"
              >
                <X size={18} />
              </button>
            </div>
            <div className="grid grid-cols-5 sm:grid-cols-6 gap-3">
              {availableStickers.map((s) => (
                <button
                  key={s.id}
                  onClick={() => handleGiftSticker(s)}
                  disabled={isSubmitting}
                  className="aspect-square bg-[#f8f6f2] rounded-2xl flex items-center justify-center text-3xl border border-black/5 hover:border-[#a6dcc8]"
                  title={`${s.name} x ${meta.inventory?.[s.id] || 0}`}
                >
                  <GiftVisual id={s.id} emoji={s.emoji} className="w-11 h-11 object-contain" />
                </button>
              ))}
            </div>
            {availableStickers.length === 0 && (
              <p className="text-xs text-[#6f6860] mt-4">{t('lounge.noStickerHint')}</p>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <GiftStickerWallSheet
        open={giftWallOpen}
        post={giftWallPost}
        onClose={() => setGiftWallOpen(false)}
      />

      <GiftTrajectoryLayer bursts={giftBursts} />

      <CreatorProfileSheet
        open={profileOpen}
        userId={profileUserId}
        onClose={() => setProfileOpen(false)}
        onRequireAuth={() => setShowAuthModal(true)}
        onUpdated={() => {
          loadFeed({ reset: true });
          setProfileOpen(false);
        }}
      />

      <NotificationInbox
        open={noticeOpen}
        onClose={() => {
          setNoticeOpen(false);
          syncUnread();
        }}
        onRequireAuth={() => setShowAuthModal(true)}
      />

      <LeaderboardSheet open={leaderboardOpen} onClose={() => setLeaderboardOpen(false)} />

      {showAuthModal && <AuthModal onClose={() => setShowAuthModal(false)} />}

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 bg-[#3f3a34] text-white px-5 py-2.5 rounded-2xl shadow-xl flex items-center gap-2 z-[300]"
          >
            <Sparkles size={14} className="text-[#a6dcc8]" />
            <span className="text-xs font-bold tracking-wide whitespace-nowrap">{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
