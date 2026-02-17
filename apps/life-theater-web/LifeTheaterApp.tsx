import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Settings, ShoppingCart } from 'lucide-react';
import './life-theater.css';
import type { LifeTheaterRoute } from './routes';
import { lifeTheaterTheme } from './theme';
import { ProjectContainer } from '../../views/ProjectContainer';
import { hasProject, ProjectId } from '../../core/registry';
import { useUserStore } from '../../src/stores/userStore';

type ThemeCard = {
  id: string;
  title: string;
  subtitle: string;
  tagline: string;
  blurb: string;
  background: string;
  projectId: ProjectId;
};

const THEME_CARDS: ThemeCard[] = [
  {
    id: 'renjian-shuangcheng',
    title: 'WHEN WE GROW OLD',
    subtitle: 'From first rain to silver hair',
    tagline: 'A lifetime romance told in gentle choices.',
    blurb: '乡村年少、城市重逢、婚恋磨合，到白首并肩的唯美长线叙事。',
    background: '/Assets/life-theater/life-theater-bg-midlife-placeholder.png',
    projectId: 'renjian-shuangcheng'
  },
  {
    id: 'midlife-reboot',
    title: 'MIDLIFE REBOOT',
    subtitle: 'Slow down, then restart',
    tagline: 'A second-act reset for grown-ups.',
    blurb: 'Short, grounded choices. Quiet wins. Real changes.',
    background: '/Assets/life-theater/life-theater-bg-midlife-placeholder.png',
    projectId: 'midlife-reboot'
  },
  {
    id: 'silicon-valley-gold-rush',
    title: 'SILICON VALLEY GOLD RUSH',
    subtitle: 'Do not fear the next road',
    tagline: 'Disrupting sleep, one bug at a time.',
    blurb: 'Founders, forks, and a long night before launch.',
    background: '/Assets/life-theater/life-theater-bg-sv-placeholder.png',
    projectId: 'sv-founder'
  },
  {
    id: 'warring-realms',
    title: 'WARRING REALMS',
    subtitle: 'Thrones of whispers',
    tagline: 'Feudal intrigue, one decree at a time.',
    blurb: 'Allegiances shift. The crown never sleeps.',
    background: '/Assets/life-theater/life-theater-bg-warring-placeholder.png',
    projectId: 'warring-realms'
  }
];

const LOGO_SRC = '/Assets/life-theater/life-theater-logo.png';
const STORY_SRC = '/Assets/life-theater/life-theater-about-story.png';
const MISSION_SRC = '/Assets/life-theater/life-theater-about-mission.png';
const TROUPE_DIRECTOR_SRC = '/Assets/life-theater/life-theater-about-director.png';
const TROUPE_CODER_SRC = '/Assets/life-theater/life-theater-about-coder.png';
const TROUPE_ARTIST_SRC = '/Assets/life-theater/life-theater-about-artist.png';

interface LifeTheaterAppProps {
  route: LifeTheaterRoute;
  onRouteChange: (route: LifeTheaterRoute) => void;
}

export const LifeTheaterApp: React.FC<LifeTheaterAppProps> = ({ route, onRouteChange }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [activeProjectId, setActiveProjectId] = useState<ProjectId | null>(null);
  const [dragX, setDragX] = useState(0);
  const startX = useRef<number | null>(null);
  const isDragging = useRef(false);

  // 用户状态
  const { user, signIn, signUp, signOut, isLoading, error, clearError } = useUserStore();
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const activeCard = useMemo(() => THEME_CARDS[activeIndex], [activeIndex]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const projectId = params.get('project');
    if (!projectId || !hasProject(projectId)) return;
    const nextProjectId = projectId as ProjectId;
    const index = THEME_CARDS.findIndex((card) => card.projectId === nextProjectId);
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
      })
    );
  }, []);

  const goPrev = () => {
    setActiveIndex((prev) => (prev - 1 + THEME_CARDS.length) % THEME_CARDS.length);
  };

  const goNext = () => {
    setActiveIndex((prev) => (prev + 1) % THEME_CARDS.length);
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
    ['--life-theater-dot-active' as any]: lifeTheaterTheme.dotActive
  };

  const handleEnterTheme = () => {
    onRouteChange('home');
    setActiveProjectId(activeCard.projectId);
  };

  const openPlatform = (tab: 'explore' | 'lounge' | 'dream' | 'supply' = 'explore') => {
    const params = new URLSearchParams(window.location.search);
    params.set('app', 'platform');
    params.set('tab', tab);
    window.location.assign(`${window.location.pathname}?${params.toString()}`);
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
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

  const handleSignOut = async () => {
    await signOut();
  };

  if (isInProject && activeProjectId) {
    return (
      <div className="life-theater-project">
        <ProjectContainer
          projectId={activeProjectId}
          onExit={() => setActiveProjectId(null)}
        />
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
        <button className="life-theater-logo-button" onClick={() => onRouteChange('about')} aria-label="About Life Theater">
          <img src={LOGO_SRC} alt="Life Theater" className="life-theater-logo" />
        </button>
        <div className="life-theater-top-actions">
          <button
            className="life-theater-icon-button"
            onClick={() => onRouteChange('store')}
            aria-label="Store"
          >
            <ShoppingCart className="h-5 w-5 text-slate-800" />
          </button>
          <button
            className="life-theater-icon-button"
            onClick={() => onRouteChange('settings')}
            aria-label="Settings"
          >
            <Settings className="h-5 w-5 text-slate-800" />
          </button>
        </div>
      </header>

      <main className="relative z-10 flex h-full flex-col justify-end pb-6">
        <div className="relative z-20 flex flex-col items-center gap-3 px-6 pb-4">
          <div className="life-theater-caption w-full" style={{ transform: `translateX(${cardOffset}px)` }}>
          <div className="text-xs font-bold uppercase tracking-[0.28em] text-slate-600">
            Life Theater
          </div>
          <h2 className="mt-2 text-[28px] font-black tracking-wide text-slate-900">
            {activeCard.title}
          </h2>
          <p className="mt-2 text-sm font-semibold text-slate-700">{activeCard.subtitle}</p>
          <p className="mt-2 text-sm text-slate-600">{activeCard.tagline}</p>
          <p className="mt-3 text-xs text-slate-500">{activeCard.blurb}</p>
          <div className="mt-4 flex flex-col gap-3">
            <button className="life-theater-cta" onClick={handleEnterTheme}>进入该主题</button>
            <button className="life-theater-cta-secondary" onClick={() => openPlatform('dream')}>
              去创作中心
            </button>
            <div className="life-theater-launch-strip">
              <div className="life-theater-launch-title">首发活动</div>
              <p>新用户 1 次完整生成 + 2 张预览图免费</p>
              <button
                className="life-theater-launch-link"
                onClick={() => openPlatform('supply')}
              >
                补给与会员入口
              </button>
            </div>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Swipe left/right to browse</span>
              <span>{activeIndex + 1}/{THEME_CARDS.length}</span>
            </div>
          </div>
          </div>
          <div className="flex gap-2">
            {THEME_CARDS.map((card, index) => (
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
            aria-label="Close"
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
                <h2 className="life-theater-about-heading">OUR STORY</h2>
                <p className="life-theater-about-copy">Born from the collective sigh of adulting.</p>
                <p className="life-theater-about-copy">We turn life&apos;s chaotic script into playable punchlines.</p>
              </div>
            </div>

            <div className="life-theater-about-section">
              <img src={MISSION_SRC} alt="Mission" className="life-theater-about-illustration" />
              <div className="life-theater-about-text">
                <h2 className="life-theater-about-heading">MISSION</h2>
                <p className="life-theater-about-copy">To provide therapeutic absurdity.</p>
                <p className="life-theater-about-copy">
                  Healing your sanity, one <span className="life-theater-about-emphasis">terrible decision</span> at a time.
                </p>
              </div>
            </div>

            <div className="life-theater-about-troupe-block">
              <h2 className="life-theater-about-heading">THE TROUPE</h2>
              <div className="life-theater-about-troupe">
                <div className="life-theater-about-card">
                  <img src={TROUPE_DIRECTOR_SRC} alt="The Director" className="life-theater-about-avatar" />
                  <h3>The Director</h3>
                  <p>Stressed visionary</p>
                </div>
                <div className="life-theater-about-card">
                  <img src={TROUPE_CODER_SRC} alt="The Coder" className="life-theater-about-avatar" />
                  <h3>The Coder</h3>
                  <p>Caffeinated developer</p>
                </div>
                <div className="life-theater-about-card">
                  <img src={TROUPE_ARTIST_SRC} alt="The Artist" className="life-theater-about-avatar" />
                  <h3>The Artist</h3>
                  <p>Chaotic creative</p>
                </div>
              </div>
            </div>

            <div className="life-theater-about-footer">
              <div className="life-theater-about-socials">
                <span>𝕏</span>
                <span>IG</span>
                <span>✉</span>
              </div>
              <p>Version 1.0.2 - Made with slightly less panic.</p>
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
                  <h3 className="text-lg font-black text-slate-900">Store</h3>
                  <button
                    className="rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white"
                    onClick={() => onRouteChange('home')}
                  >
                    Close
                  </button>
                </div>
                <div className="space-y-4">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-black uppercase tracking-widest text-slate-500">Launch Benefit</p>
                    <p className="mt-2 text-sm font-semibold text-slate-700">
                      新用户可免费完成 1 次完整故事生成，并获得 2 张预览图。
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <p className="text-xs font-black uppercase tracking-widest text-slate-500">Payment Entry</p>
                    <p className="mt-2 text-sm text-slate-700">
                      H5/PC 支持微信与支付宝；iOS 客户端使用 IAP。
                    </p>
                  </div>
                  <button
                    className="life-theater-cta"
                    onClick={() => openPlatform('supply')}
                  >
                    进入补给与会员
                  </button>
                </div>
              </div>
            ) : (
              // Settings 面板 - 包含用户认证
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-black text-slate-900 uppercase tracking-wider">Settings</h3>
                  <button
                    className="rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white hover:bg-slate-800 transition-colors"
                    onClick={() => onRouteChange('home')}
                  >
                    Close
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
                            {user.email[0].toUpperCase()}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-bold text-slate-900 truncate">
                              {user.email.split('@')[0]}
                            </div>
                            <div className="text-xs text-slate-500 truncate">{user.email}</div>
                          </div>
                        </div>
                        <button
                          onClick={handleSignOut}
                          className="w-full py-2 px-4 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
                        >
                          Sign Out
                        </button>
                      </div>
                    </div>
                  ) : (
                    // 未登录状态
                    <div className="space-y-4">
                      <div className="text-center mb-4">
                        <h4 className="text-sm font-bold text-slate-900 mb-1">
                          {authMode === 'signin' ? 'Welcome Back' : 'Create Account'}
                        </h4>
                        <p className="text-xs text-slate-500">
                          {authMode === 'signin' ? 'Sign in to save your progress' : 'Join to unlock cloud saves'}
                        </p>
                      </div>

                      {error && (
                        <div className="p-3 rounded-xl bg-red-50 border border-red-200">
                          <p className="text-xs text-red-700">{error}</p>
                        </div>
                      )}

                      <form onSubmit={handleAuth} className="space-y-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Email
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
                            Password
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
                          {isLoading ? 'Processing...' : authMode === 'signin' ? 'Sign In' : 'Sign Up'}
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
                          {authMode === 'signin' ? "Don't have an account? Sign Up" : 'Already have an account? Sign In'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* 其他设置选项 */}
                  <div className="pt-4 border-t border-slate-200">
                    <div className="space-y-2">
                      <button className="w-full text-left px-4 py-2.5 rounded-xl hover:bg-slate-50 transition-colors">
                        <div className="text-sm font-semibold text-slate-900">Preferences</div>
                        <div className="text-xs text-slate-500">Customize your experience</div>
                      </button>
                      <button className="w-full text-left px-4 py-2.5 rounded-xl hover:bg-slate-50 transition-colors">
                        <div className="text-sm font-semibold text-slate-900">About</div>
                        <div className="text-xs text-slate-500">Version 1.0.2</div>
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
