import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Settings, ShoppingCart } from 'lucide-react';
import './life-theater.css';
import type { LifeTheaterRoute } from './routes';
import { lifeTheaterTheme } from './theme';
import { ProjectContainer } from '@shared/views/ProjectContainer';
import { hasProject, ProjectId } from '@core/registry';
import { useUserStore } from '@shared/stores/userStore';
import { useI18n } from '@shared/i18n/useI18n';
import { LanguageSwitcher } from '@shared/components/LanguageSwitcher';
import { getReleaseRegion } from '@shared/config/releaseRegion';
import { resolveOfficialProjectCover, resolvePlatformAssetPath } from '@core/platformAssets';

type ThemeCard = {
  id: string;
  title: string;
  subtitle: string;
  tagline: string;
  blurb: string;
  background: string;
  projectId: ProjectId;
};

function buildThemeCards(t: (key: string) => string): ThemeCard[] {
  return [
    {
      id: 'renjian-shuangcheng',
      title: t('life.card.renjian.title'),
      subtitle: t('life.card.renjian.subtitle'),
      tagline: t('life.card.renjian.tagline'),
      blurb: t('life.card.renjian.blurb'),
      background: resolveOfficialProjectCover('renjian-shuangcheng'),
      projectId: 'renjian-shuangcheng',
    },
    {
      id: 'midlife-reboot',
      title: t('life.card.midlife.title'),
      subtitle: t('life.card.midlife.subtitle'),
      tagline: t('life.card.midlife.tagline'),
      blurb: t('life.card.midlife.blurb'),
      background: resolveOfficialProjectCover('midlife-reboot'),
      projectId: 'midlife-reboot',
    },
    {
      id: 'silicon-valley-gold-rush',
      title: t('life.card.sv.title'),
      subtitle: t('life.card.sv.subtitle'),
      tagline: t('life.card.sv.tagline'),
      blurb: t('life.card.sv.blurb'),
      background: resolveOfficialProjectCover('sv-founder'),
      projectId: 'sv-founder',
    },
    {
      id: 'warring-realms',
      title: t('life.card.warring.title'),
      subtitle: t('life.card.warring.subtitle'),
      tagline: t('life.card.warring.tagline'),
      blurb: t('life.card.warring.blurb'),
      background: resolveOfficialProjectCover('warring-realms'),
      projectId: 'warring-realms',
    },
  ];
}

const LOGO_SRC = resolvePlatformAssetPath('life_theater_logo', {
  group: 'life-theater',
  fallback: '/Assets/life-theater/life-theater-logo.png',
});
const STORY_SRC = resolvePlatformAssetPath('life_theater_about_story', {
  group: 'life-theater',
  fallback: '/Assets/life-theater/life-theater-about-story.png',
});
const MISSION_SRC = resolvePlatformAssetPath('life_theater_about_mission', {
  group: 'life-theater',
  fallback: '/Assets/life-theater/life-theater-about-mission.png',
});
const TROUPE_DIRECTOR_SRC = resolvePlatformAssetPath('life_theater_about_director', {
  group: 'life-theater',
  fallback: '/Assets/life-theater/life-theater-about-director.png',
});
const TROUPE_CODER_SRC = resolvePlatformAssetPath('life_theater_about_coder', {
  group: 'life-theater',
  fallback: '/Assets/life-theater/life-theater-about-coder.png',
});
const TROUPE_ARTIST_SRC = resolvePlatformAssetPath('life_theater_about_artist', {
  group: 'life-theater',
  fallback: '/Assets/life-theater/life-theater-about-artist.png',
});

interface LifeTheaterAppProps {
  route: LifeTheaterRoute;
  onRouteChange: (route: LifeTheaterRoute) => void;
}

export const LifeTheaterApp: React.FC<LifeTheaterAppProps> = ({ route, onRouteChange }) => {
  const { t } = useI18n();
  const themeCards = useMemo(() => buildThemeCards(t), [t]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [activeProjectId, setActiveProjectId] = useState<ProjectId | null>(null);
  const [dragX, setDragX] = useState(0);
  const startX = useRef<number | null>(null);
  const isDragging = useRef(false);

  // 用户状态
  const {
    user,
    authConfig,
    loadAuthConfig,
    signIn,
    signUp,
    signOut,
    sendSmsCode,
    getWechatAuthUrl,
    signInWithSms,
    signInWithOneClick,
    signInWithWechat,
    signInWithApple,
    isLoading,
    error,
    clearError,
  } = useUserStore();
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [smsCode, setSmsCode] = useState('');
  const [smsHint, setSmsHint] = useState<string | null>(null);
  const [cnAuthTab, setCnAuthTab] = useState<'phone' | 'email'>('phone');

  const releaseRegion = useMemo(() => getReleaseRegion(), []);
  const isCnRegion = (authConfig?.region || releaseRegion) === 'cn';
  const isIos =
    typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent || '');
  const canUseWechat = isCnRegion && Boolean(authConfig?.methods?.wechat ?? true);
  const canUseApple = isCnRegion && isIos && Boolean(authConfig?.methods?.apple ?? true);
  const canUseOneClick = isCnRegion && Boolean(authConfig?.methods?.oneClick);
  const canUseEmailTest = isCnRegion && Boolean(authConfig?.methods?.emailPassword);

  const activeCard = useMemo(() => themeCards[activeIndex], [activeIndex, themeCards]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const projectId = params.get('project');
    if (!projectId || !hasProject(projectId)) return;
    const nextProjectId = projectId as ProjectId;
    const index = themeCards.findIndex((card) => card.projectId === nextProjectId);
    if (index >= 0) setActiveIndex(index);
    setActiveProjectId(nextProjectId);
    window.dispatchEvent(
      new CustomEvent('ending-share-metric', {
        detail: {
          event: 'share_deeplink_open',
          projectId: nextProjectId,
          endingId: params.get('ending') || null,
          source: params.get('source') || null,
          entry: params.get('entry') || null,
          timestamp: Date.now(),
        },
      }),
    );
  }, [themeCards]);

  useEffect(() => {
    loadAuthConfig().catch(() => {
      // Ignore auth config load failure and use release-region fallback.
    });
  }, [loadAuthConfig]);

  useEffect(() => {
    if (!canUseEmailTest && cnAuthTab !== 'phone') {
      setCnAuthTab('phone');
    }
  }, [canUseEmailTest, cnAuthTab]);

  const goPrev = () => {
    setActiveIndex((prev) => (prev - 1 + themeCards.length) % themeCards.length);
  };

  const goNext = () => {
    setActiveIndex((prev) => (prev + 1) % themeCards.length);
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    isDragging.current = true;
    startX.current = event.clientX;
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging.current || startX.current === null) return;
    setDragX(event.clientX - startX.current);
  };

  const handlePointerUp = () => {
    if (!isDragging.current) return;
    if (dragX < -60) {
      goNext();
    } else if (dragX > 60) {
      goPrev();
    }
    setDragX(0);
    isDragging.current = false;
    startX.current = null;
  };

  const cardOffset = Math.max(-60, Math.min(60, dragX / 2));

  const panel = route === 'home' || route === 'about' ? null : route;
  const isAbout = route === 'about';
  const bgSrc = activeCard.background;
  const isInProject = Boolean(activeProjectId);

  const themeStyle: React.CSSProperties = {
    color: lifeTheaterTheme.text,
    ['--life-theater-dot' as any]: lifeTheaterTheme.dotInactive,
    ['--life-theater-dot-active' as any]: lifeTheaterTheme.dotActive,
  };

  const handleEnterTheme = () => {
    onRouteChange('home');
    setActiveProjectId(activeCard.projectId);
  };

  const openPlatform = (tab: 'explore' | 'lounge' | 'dream' | 'supply' = 'explore') => {
    const current = new URL(window.location.href);
    const next = new URL('/', current.origin);
    const lang = current.searchParams.get('lang');
    if (lang) {
      next.searchParams.set('lang', lang);
    }
    next.searchParams.set('tab', tab);
    window.location.assign(`${next.pathname}?${next.searchParams.toString()}`);
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    setSmsHint(null);
    try {
      if (authMode === 'signin') {
        await signIn(email, password);
      } else {
        await signUp(email, password);
      }
      // 认证成功后清空表单
      setEmail('');
      setPassword('');
    } catch (error) {
      // 错误已在 store 中处理
    }
  };

  const handleSendSmsCode = async () => {
    clearError();
    setSmsHint(null);
    try {
      const response = await sendSmsCode(phone);
      const tip = response.devCode
        ? t(
            'auth.smsSentWithCode',
            { code: response.devCode, sec: response.expiresInSec },
            `验证码 ${response.devCode}（${response.expiresInSec}s）`,
          )
        : t(
            'auth.smsSent',
            { sec: response.expiresInSec },
            `验证码已发送（${response.expiresInSec}s）`,
          );
      setSmsHint(tip);
    } catch {
      // Error already handled by store.
    }
  };

  const handleSmsSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    setSmsHint(null);
    try {
      await signInWithSms(phone, smsCode);
      setSmsCode('');
    } catch {
      // Error already handled by store.
    }
  };

  const handleOneClickSignIn = async () => {
    clearError();
    setSmsHint(null);
    try {
      if (isIos) {
        const bridge = (window as any)?.SanctuaryOneClickBridge;
        if (bridge?.signIn) {
          try {
            const payload = await bridge.signIn();
            if (payload?.credentialToken && payload?.traceId) {
              await signInWithOneClick({
                credentialToken: payload.credentialToken,
                traceId: payload.traceId,
                channel: 'ios',
              });
              return;
            }
          } catch {
            // Fall through to server-side preauth/verify flow.
          }
        }
      }

      await signInWithOneClick({ channel: isIos ? 'ios' : 'h5' });
    } catch {
      // Error already handled by store.
    }
  };

  const handleWechatSignIn = async () => {
    clearError();
    setSmsHint(null);
    try {
      const ua = String(navigator.userAgent || '').toLowerCase();
      const isMobile = /android|iphone|ipad|ipod|mobile/.test(ua);
      const inWechat = /micromessenger/.test(ua);
      const channel: 'h5' | 'pc' | 'ios' = isIos ? 'ios' : isMobile || inWechat ? 'h5' : 'pc';
      const redirectUri =
        typeof window !== 'undefined'
          ? `${window.location.origin}${window.location.pathname}`
          : undefined;
      const start = await getWechatAuthUrl(redirectUri, channel);

      if (channel === 'ios') {
        const bridge = (window as any)?.SanctuaryWechatBridge;
        if (bridge?.signIn) {
          const payload = await bridge.signIn(start.sdkPayload || {});
          const code = String(payload?.code || (start.sdkPayload as any)?.mockCode || '').trim();
          const state = String(payload?.state || start.state || '').trim();
          if (!code || !state) {
            throw new Error(t('auth.wechatUnavailable'));
          }
          await signInWithWechat(code, state, {
            channel: 'ios',
            traceId: String(payload?.traceId || start.traceId || '').trim() || undefined,
          });
          return;
        }
      }

      const mockCode = String((start.sdkPayload as any)?.mockCode || '').trim();
      if (mockCode) {
        await signInWithWechat(mockCode, start.state, {
          channel,
          traceId: start.traceId,
        });
        return;
      }

      if (start.url) {
        window.location.assign(start.url);
        return;
      }

      throw new Error(t('auth.wechatUnavailable'));
    } catch {
      // Error already handled by store.
    }
  };

  const handleAppleSignIn = async () => {
    clearError();
    setSmsHint(null);
    try {
      const bridge = (window as any)?.SanctuaryAppleAuthBridge;
      if (bridge?.signIn) {
        const payload = await bridge.signIn();
        await signInWithApple(payload?.identityToken || '', payload?.authorizationCode);
        return;
      }
      setSmsHint(t('auth.appleBridgeMissing'));
    } catch {
      // Error already handled by store.
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch {
      // Error state is already handled by store.
    }
  };

  const userPrimaryName = user?.displayName || user?.phone || user?.email || '';
  const userSecondaryName = user?.phone || user?.email || '';
  const userAvatarChar = (userPrimaryName || 'U').slice(0, 1).toUpperCase();

  if (isInProject && activeProjectId) {
    return (
      <div className="life-theater-project">
        <ProjectContainer projectId={activeProjectId} onExit={() => setActiveProjectId(null)} />
      </div>
    );
  }

  return (
    <div
      className="life-theater-root relative h-full w-full overflow-hidden"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      style={{ touchAction: 'pan-y', ...themeStyle }}
    >
      <div
        className="absolute inset-0 bg-center bg-cover"
        style={{ backgroundImage: `url(${bgSrc})` }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-white/70" />

      <header className="life-theater-header relative z-20">
        <button
          className="life-theater-logo-button"
          onClick={() => onRouteChange('about')}
          aria-label={t('life.header.aboutAria')}
        >
          <img src={LOGO_SRC} alt="Life Theater" className="life-theater-logo" />
        </button>
        <div className="life-theater-top-actions">
          <button
            className="life-theater-icon-button"
            onClick={() => onRouteChange('store')}
            aria-label={t('life.header.storeAria')}
          >
            <ShoppingCart className="h-5 w-5 text-slate-800" />
          </button>
          <button
            className="life-theater-icon-button"
            onClick={() => onRouteChange('settings')}
            aria-label={t('life.header.settingsAria')}
          >
            <Settings className="h-5 w-5 text-slate-800" />
          </button>
        </div>
      </header>

      <main className="relative z-10 flex h-full flex-col justify-end pb-6">
        <div className="relative z-20 flex flex-col items-center gap-3 px-6 pb-4">
          <div
            className="life-theater-caption w-full"
            style={{ transform: `translateX(${cardOffset}px)` }}
          >
            <div className="text-xs font-bold uppercase tracking-[0.28em] text-slate-600">
              {t('life.hero.title')}
            </div>
            <h2 className="mt-2 text-[28px] font-black tracking-wide text-slate-900">
              {activeCard.title}
            </h2>
            <p className="mt-2 text-sm font-semibold text-slate-700">{activeCard.subtitle}</p>
            <p className="mt-2 text-sm text-slate-600">{activeCard.tagline}</p>
            <p className="mt-3 text-xs text-slate-500">{activeCard.blurb}</p>
            <div className="mt-4 flex flex-col gap-3">
              <button className="life-theater-cta" onClick={handleEnterTheme}>
                {t('life.hero.enterTheme')}
              </button>
              <button className="life-theater-cta-secondary" onClick={() => openPlatform('dream')}>
                {t('life.hero.goCreator')}
              </button>
              <div className="life-theater-launch-strip">
                <div className="life-theater-launch-title">{t('life.hero.launchTitle')}</div>
                <p>{t('life.hero.launchDesc')}</p>
                <button className="life-theater-launch-link" onClick={() => openPlatform('supply')}>
                  {t('life.hero.launchCta')}
                </button>
              </div>
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>{t('life.hero.swipeHint')}</span>
                <span>
                  {t('life.hero.progress', { current: activeIndex + 1, total: themeCards.length })}
                </span>
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            {themeCards.map((card, index) => (
              <span
                key={card.id}
                className={`life-theater-dot ${index === activeIndex ? 'is-active' : ''}`}
              />
            ))}
          </div>
        </div>
      </main>

      {isAbout && (
        <section className="life-theater-about">
          <button
            className="life-theater-about-close"
            onClick={() => onRouteChange('home')}
            aria-label={t('common.close')}
          >
            ✕
          </button>
          <div className="life-theater-about-content">
            <div className="life-theater-about-header">
              <img src={LOGO_SRC} alt="Life Theater Logo" className="life-theater-about-logo" />
              <h1 className="life-theater-about-title">LIFE THEATER</h1>
            </div>

            <div className="life-theater-about-section">
              <img src={STORY_SRC} alt="Our story" className="life-theater-about-illustration" />
              <div className="life-theater-about-text">
                <h2 className="life-theater-about-heading">{t('life.about.storyTitle')}</h2>
                <p className="life-theater-about-copy">{t('life.about.storyLine1')}</p>
                <p className="life-theater-about-copy">{t('life.about.storyLine2')}</p>
              </div>
            </div>

            <div className="life-theater-about-section">
              <img src={MISSION_SRC} alt="Mission" className="life-theater-about-illustration" />
              <div className="life-theater-about-text">
                <h2 className="life-theater-about-heading">{t('life.about.missionTitle')}</h2>
                <p className="life-theater-about-copy">{t('life.about.missionLine1')}</p>
                <p className="life-theater-about-copy">{t('life.about.missionLine2')}</p>
              </div>
            </div>

            <div className="life-theater-about-troupe-block">
              <h2 className="life-theater-about-heading">{t('life.about.troupeTitle')}</h2>
              <div className="life-theater-about-troupe">
                <div className="life-theater-about-card">
                  <img
                    src={TROUPE_DIRECTOR_SRC}
                    alt="The Director"
                    className="life-theater-about-avatar"
                  />
                  <h3>{t('life.about.director')}</h3>
                  <p>{t('life.about.directorDesc')}</p>
                </div>
                <div className="life-theater-about-card">
                  <img
                    src={TROUPE_CODER_SRC}
                    alt="The Coder"
                    className="life-theater-about-avatar"
                  />
                  <h3>{t('life.about.coder')}</h3>
                  <p>{t('life.about.coderDesc')}</p>
                </div>
                <div className="life-theater-about-card">
                  <img
                    src={TROUPE_ARTIST_SRC}
                    alt="The Artist"
                    className="life-theater-about-avatar"
                  />
                  <h3>{t('life.about.artist')}</h3>
                  <p>{t('life.about.artistDesc')}</p>
                </div>
              </div>
            </div>

            <div className="life-theater-about-footer">
              <div className="life-theater-about-socials">
                <span>𝕏</span>
                <span>IG</span>
                <span>✉</span>
              </div>
              <p>{t('life.about.versionNote')}</p>
            </div>
          </div>
        </section>
      )}

      {panel && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/40 px-6">
          <div className="life-theater-modal w-full max-w-sm">
            {panel === 'store' ? (
              // Store 面板
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-black text-slate-900">{t('life.store.title')}</h3>
                  <button
                    className="rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white"
                    onClick={() => onRouteChange('home')}
                  >
                    {t('common.close')}
                  </button>
                </div>
                <div className="space-y-4">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-black uppercase tracking-widest text-slate-500">
                      {t('life.store.launchBenefitTitle')}
                    </p>
                    <p className="mt-2 text-sm font-semibold text-slate-700">
                      {t('life.store.launchBenefitDesc')}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <p className="text-xs font-black uppercase tracking-widest text-slate-500">
                      {t('life.store.paymentEntryTitle')}
                    </p>
                    <p className="mt-2 text-sm text-slate-700">
                      {t('life.store.paymentEntryDesc')}
                    </p>
                  </div>
                  <button className="life-theater-cta" onClick={() => openPlatform('supply')}>
                    {t('life.store.enterSupply')}
                  </button>
                </div>
              </div>
            ) : (
              // Settings 面板 - 包含用户认证
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-black text-slate-900 uppercase tracking-wider">
                    {t('life.settings.title')}
                  </h3>
                  <button
                    className="rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white hover:bg-slate-800 transition-colors"
                    onClick={() => onRouteChange('home')}
                  >
                    {t('common.close')}
                  </button>
                </div>

                {/* 用户认证区域 */}
                <div className="space-y-4">
                  {user ? (
                    // 已登录状态
                    <div className="space-y-4">
                      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-slate-700 to-slate-900 flex items-center justify-center text-white font-bold text-lg">
                            {userAvatarChar}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-bold text-slate-900 truncate">
                              {userPrimaryName}
                            </div>
                            <div className="text-xs text-slate-500 truncate">
                              {userSecondaryName}
                            </div>
                          </div>
                        </div>
                        <button
                          onClick={handleSignOut}
                          className="w-full py-2 px-4 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
                        >
                          {t('life.settings.signOut')}
                        </button>
                      </div>
                    </div>
                  ) : (
                    // 未登录状态
                    <div className="space-y-4">
                      <div className="text-center mb-4">
                        <h4 className="text-sm font-bold text-slate-900 mb-1">
                          {isCnRegion
                            ? t('auth.cnTitle')
                            : authMode === 'signin'
                              ? t('life.settings.welcomeBack')
                              : t('life.settings.createAccount')}
                        </h4>
                        <p className="text-xs text-slate-500">
                          {isCnRegion
                            ? t('auth.cnHint')
                            : authMode === 'signin'
                              ? t('life.settings.signInHint')
                              : t('life.settings.signUpHint')}
                        </p>
                      </div>

                      {error && (
                        <div className="p-3 rounded-xl bg-red-50 border border-red-200">
                          <p className="text-xs text-red-700">{error}</p>
                        </div>
                      )}
                      {smsHint && (
                        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                          <p className="text-xs text-emerald-700">{smsHint}</p>
                        </div>
                      )}

                      {isCnRegion ? (
                        <div className="space-y-3">
                          {canUseEmailTest && (
                            <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setCnAuthTab('phone');
                                  clearError();
                                  setSmsHint(null);
                                }}
                                disabled={isLoading}
                                className={`rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
                                  cnAuthTab === 'phone'
                                    ? 'bg-white text-slate-900 shadow-sm'
                                    : 'text-slate-500 hover:text-slate-700'
                                }`}
                              >
                                {t('auth.tab.phone')}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setCnAuthTab('email');
                                  clearError();
                                  setSmsHint(null);
                                }}
                                disabled={isLoading}
                                className={`rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
                                  cnAuthTab === 'email'
                                    ? 'bg-white text-slate-900 shadow-sm'
                                    : 'text-slate-500 hover:text-slate-700'
                                }`}
                              >
                                {t('auth.tab.emailTest')}
                              </button>
                            </div>
                          )}

                          {cnAuthTab === 'phone' ? (
                            <div className="space-y-3">
                              {canUseOneClick && (
                                <button
                                  type="button"
                                  onClick={handleOneClickSignIn}
                                  disabled={isLoading}
                                  className="w-full rounded-xl border border-emerald-200 bg-emerald-50 py-2.5 px-4 text-sm font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                                >
                                  {t('auth.oneClick')}
                                </button>
                              )}
                              {canUseApple && (
                                <button
                                  type="button"
                                  onClick={handleAppleSignIn}
                                  disabled={isLoading}
                                  className="w-full py-2.5 px-4 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50"
                                >
                                  {t('auth.signInWithApple')}
                                </button>
                              )}
                              {canUseWechat && (
                                <button
                                  type="button"
                                  onClick={handleWechatSignIn}
                                  disabled={isLoading}
                                  className="w-full py-2.5 px-4 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 text-sm font-semibold hover:bg-emerald-100 disabled:opacity-50"
                                >
                                  {t('auth.signInWithWechat')}
                                </button>
                              )}
                              <form onSubmit={handleSmsSignIn} className="space-y-3">
                                <div>
                                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                    {t('auth.phone')}
                                  </label>
                                  <input
                                    type="tel"
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                                    placeholder="+86 13800000000"
                                    required
                                    disabled={isLoading}
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                    {t('auth.smsCode')}
                                  </label>
                                  <div className="flex gap-2">
                                    <input
                                      type="text"
                                      value={smsCode}
                                      onChange={(e) => setSmsCode(e.target.value)}
                                      className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                                      placeholder="123456"
                                      inputMode="numeric"
                                      autoComplete="one-time-code"
                                      pattern="\\d{4,8}"
                                      required
                                      disabled={isLoading}
                                    />
                                    <button
                                      type="button"
                                      onClick={handleSendSmsCode}
                                      disabled={isLoading || !phone.trim()}
                                      className="px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 disabled:opacity-50"
                                    >
                                      {t('auth.sendCode')}
                                    </button>
                                  </div>
                                </div>
                                <button
                                  type="submit"
                                  disabled={isLoading}
                                  className="w-full py-3 px-4 rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-slate-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                  {isLoading
                                    ? `${t('common.processing')}...`
                                    : t('auth.signInWithSms')}
                                </button>
                              </form>
                            </div>
                          ) : (
                            <div className="space-y-3">
                              <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2">
                                <p className="text-xs text-amber-800">
                                  {t('auth.emailTestOnlyHint')}
                                </p>
                              </div>
                              <form onSubmit={handleAuth} className="space-y-3">
                                <div>
                                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                    {t('life.settings.email')}
                                  </label>
                                  <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                                    placeholder="your@email.com"
                                    required
                                    disabled={isLoading}
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                    {t('life.settings.password')}
                                  </label>
                                  <input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                                    placeholder="••••••••"
                                    required
                                    disabled={isLoading}
                                    minLength={8}
                                  />
                                </div>
                                <button
                                  type="submit"
                                  disabled={isLoading}
                                  className="w-full py-3 px-4 rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-slate-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                  {isLoading
                                    ? `${t('common.processing')}...`
                                    : authMode === 'signin'
                                      ? t('life.settings.signIn')
                                      : t('life.settings.signUp')}
                                </button>
                              </form>
                              <div className="text-center">
                                <button
                                  onClick={() => {
                                    setAuthMode(authMode === 'signin' ? 'signup' : 'signin');
                                    clearError();
                                  }}
                                  disabled={isLoading}
                                  className="text-xs text-slate-600 hover:text-slate-900 font-semibold"
                                >
                                  {authMode === 'signin'
                                    ? t('life.settings.switchToSignUp')
                                    : t('life.settings.switchToSignIn')}
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        <>
                          <form onSubmit={handleAuth} className="space-y-3">
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                {t('life.settings.email')}
                              </label>
                              <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                                placeholder="your@email.com"
                                required
                                disabled={isLoading}
                              />
                            </div>

                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                {t('life.settings.password')}
                              </label>
                              <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                                placeholder="••••••••"
                                required
                                disabled={isLoading}
                                minLength={6}
                              />
                            </div>

                            <button
                              type="submit"
                              disabled={isLoading}
                              className="w-full py-3 px-4 rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-slate-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {isLoading
                                ? `${t('common.processing')}...`
                                : authMode === 'signin'
                                  ? t('life.settings.signIn')
                                  : t('life.settings.signUp')}
                            </button>
                          </form>

                          <div className="text-center">
                            <button
                              onClick={() => {
                                setAuthMode(authMode === 'signin' ? 'signup' : 'signin');
                                clearError();
                              }}
                              disabled={isLoading}
                              className="text-xs text-slate-600 hover:text-slate-900 font-semibold"
                            >
                              {authMode === 'signin'
                                ? t('life.settings.switchToSignUp')
                                : t('life.settings.switchToSignIn')}
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {/* 其他设置选项 */}
                  <div className="pt-4 border-t border-slate-200">
                    <div className="space-y-2">
                      <button className="w-full text-left px-4 py-2.5 rounded-xl hover:bg-slate-50 transition-colors">
                        <div className="text-sm font-semibold text-slate-900">
                          {t('life.settings.preferencesTitle')}
                        </div>
                        <div className="text-xs text-slate-500">
                          {t('life.settings.preferencesDesc')}
                        </div>
                      </button>
                      <div className="px-4 py-2">
                        <LanguageSwitcher compact />
                      </div>
                      <button className="w-full text-left px-4 py-2.5 rounded-xl hover:bg-slate-50 transition-colors">
                        <div className="text-sm font-semibold text-slate-900">
                          {t('life.settings.aboutTitle')}
                        </div>
                        <div className="text-xs text-slate-500">{t('common.version')} 1.0.2</div>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
