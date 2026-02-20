import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell,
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
import { loungeService } from '../services/loungeService';
import { playSfx } from '../services/audioManager';
import { SafeImage } from '../components/SafeImage';
import { ALL_STICKERS } from '../data/stickers';
import { walletToMetaPatch } from '../services/api/endpoints';
import { useI18n } from '../src/i18n/useI18n';
import { useUserStore } from '../src/stores/userStore';
import { AuthModal } from '../src/components/AuthModal';
import type { EchoType } from '../services/api/types';
import { CreatorProfileSheet } from './lounge/CreatorProfileSheet';
import { NotificationInbox } from './lounge/NotificationInbox';
import { LeaderboardSheet } from './lounge/LeaderboardSheet';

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

  const isLoggedIn = Boolean(user?.id);

  const requireAuth = useCallback(() => {
    if (isLoggedIn) return true;
    setShowAuthModal(true);
    return false;
  }, [isLoggedIn]);

  const loadFeed = useCallback(async (opts?: { reset?: boolean }) => {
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
  }, [activeTab, nextCursor]);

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
      await navigator.clipboard.writeText(`Prompt: ${prompt}\nSeed: ${seed}\nStyle: ${style || ''}`);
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
      setToast(`${t('lounge.toast.echoSent')} ${ECHO_OPTIONS.find((i) => i.type === echoType)?.icon || ''}`);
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
      setPosts((prev) => prev.map((p) => (p.id === selectedPost.id ? { ...p, ...response.post } : p)));
      onUpdateMeta(walletToMetaPatch(response.senderWallet));
      playSfx('POP');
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
    [meta.inventory]
  );

  return (
    <div className="h-full flex flex-col bg-[#f7f6f2] overflow-hidden">
      <header className="px-4 sm:px-6 pt-6 pb-3 border-b border-black/5 bg-white/85 backdrop-blur">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-3xl sm:text-4xl font-black text-[#3f3a34] tracking-tight">{t('lounge.title')}</h2>
            <p className="text-xs sm:text-sm font-semibold text-[#7a736c]">{t('lounge.subtitle')}</p>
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
          <div className="h-full grid place-items-center text-sm text-[#7a736c]">{t('lounge.empty')}</div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {posts.map((post) => (
                <motion.article
                  key={post.id}
                  layout
                  className="rounded-2xl overflow-hidden bg-white shadow-sm border border-black/5"
                >
                  <div className="relative aspect-[4/3] bg-[#e9e4dd]">
                    <SafeImage src={post.imageUrl} className="w-full h-full object-cover" />
                    {post.placedStickers?.map((ps) => (
                      <motion.div
                        key={ps.id}
                        initial={{ scale: 0.8, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="absolute text-xl drop-shadow pointer-events-none"
                        style={{ left: `${ps.x}%`, top: `${ps.y}%` }}
                      >
                        {ps.emoji}
                      </motion.div>
                    ))}
                  </div>

                  <div className="p-3.5">
                    <h4 className="text-base font-black text-[#3f3a34] line-clamp-2">{post.title}</h4>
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

                    <div className="mt-3 grid grid-cols-6 gap-1.5">
                      {ECHO_OPTIONS.map((echo) => (
                        <button
                          key={`${post.id}_${echo.type}`}
                          onClick={() => handleSendEcho(post, echo.type)}
                          className="h-8 rounded-lg bg-[#f8f6f2] hover:bg-[#ece7de] text-sm"
                          title={t(echo.labelKey as any)}
                        >
                          {echo.icon}
                        </button>
                      ))}
                    </div>

                    <div className="mt-3 grid grid-cols-4 gap-1.5">
                      <button
                        className="h-9 rounded-xl bg-[#f3efe8] text-[#3f3a34] hover:bg-[#e8e2d8] grid place-items-center"
                        onClick={() => handleOpenGift(post)}
                        title={t('lounge.action.gift')}
                      >
                        <Gift size={16} />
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
              ))}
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
              <button onClick={() => setStickerDrawerOpen(false)} className="p-2 rounded-lg hover:bg-[#f5f4f1]">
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
                  {s.emoji}
                </button>
              ))}
            </div>
            {availableStickers.length === 0 && (
              <p className="text-xs text-[#6f6860] mt-4">{t('lounge.noStickerHint')}</p>
            )}
          </motion.div>
        )}
      </AnimatePresence>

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

      <LeaderboardSheet
        open={leaderboardOpen}
        onClose={() => setLeaderboardOpen(false)}
      />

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
