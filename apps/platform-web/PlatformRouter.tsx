import React, { useCallback, useEffect, useState } from 'react';
import { ExploreView } from '../../views/ExploreView';
import { LoungeView } from '../../views/LoungeView';
import { DreamView } from '../../views/DreamView';
import { SupplyView } from '../../views/SupplyView';
import { SpaceView } from '../../views/SpaceView';
import { ProjectContainer } from '../../views/ProjectContainer';
import { Navigation } from './components/Navigation';
import { ProjectId } from '../../core/registry';
import { loadMeta, saveMeta } from '../../services/storage';
import { MetaData } from '../../types';
import { UserInfo } from '../../src/components/UserInfo';
import { useUserStore } from '../../src/stores/userStore';
import { fetchWallet, walletToMetaPatch } from '../../services/api/endpoints';
import { useI18n } from '../../src/i18n/useI18n';
import { LanguageSwitcher } from '../../components/LanguageSwitcher';
import { registerWebPushIfPossible } from '../../services/push/webPushBridge';

type PlatformTab = 'explore' | 'lounge' | 'dream' | 'supply' | 'space';

const VALID_TABS: PlatformTab[] = ['explore', 'lounge', 'dream', 'supply', 'space'];

function resolveInitialTab(): PlatformTab {
  if (typeof window === 'undefined') return 'explore';
  const tab = new URLSearchParams(window.location.search).get('tab');
  if (!tab) return 'explore';
  return VALID_TABS.includes(tab as PlatformTab) ? (tab as PlatformTab) : 'explore';
}

export const PlatformRouter: React.FC = () => {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<PlatformTab>(() => resolveInitialTab());
  const [activeProjectId, setActiveProjectId] = useState<ProjectId | null>(null);
  const [meta, setMeta] = useState<MetaData>(loadMeta());
  const [isDesktop, setIsDesktop] = useState<boolean>(() => (
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : false
  ));
  const { user } = useUserStore();

  const openLifeTheater = useCallback(() => {
    const current = new URL(window.location.href);
    const next = new URL('/life-theater', current.origin);
    const lang = current.searchParams.get('lang');
    if (lang) {
      next.searchParams.set('lang', lang);
    }
    window.location.assign(`${next.pathname}${next.search}`);
  }, []);

  const handleProjectExit = () => {
    setActiveProjectId(null);
  };

  const updateMeta = useCallback((updates: Partial<MetaData>) => {
    setMeta((prev) => {
      const newMeta = { ...prev, ...updates };
      saveMeta(newMeta);
      return newMeta;
    });
  }, []);

  useEffect(() => {
    const handleResize = () => {
      setIsDesktop(window.innerWidth >= 1024);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (!user?.id) return () => { cancelled = true; };
    fetchWallet()
      .then((response) => {
        if (cancelled) return;
        updateMeta(walletToMetaPatch(response.wallet));
      })
      .catch((error) => {
        console.warn('[PlatformRouter] wallet sync failed:', error);
      });
    return () => {
      cancelled = true;
    };
  }, [user?.id, updateMeta]);

  useEffect(() => {
    if (!user?.id) return;
    registerWebPushIfPossible();
  }, [user?.id]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const current = new URL(window.location.href);
    const appParam = current.searchParams.get('app');
    if (appParam && appParam !== 'platform') return;
    if (current.pathname === '/life-theater' || current.pathname.startsWith('/life-theater/')) return;
    if (current.pathname === '/admin' || current.pathname.startsWith('/admin/')) return;

    current.searchParams.delete('app');
    current.searchParams.set('tab', activeTab);
    const next = `${current.pathname}?${current.searchParams.toString()}${current.hash}`;
    window.history.replaceState(null, '', next);
  }, [activeTab]);

  return (
    <>
      {/* 顶部导航栏 */}
      {!activeProjectId && (
        <header className="platform-topbar">
          <div className="platform-topbar-inner">
            <div className="platform-brand">
              <div className="platform-brand-mark" aria-hidden="true">PS</div>
              <div className="platform-brand-copy">
                <h1 className="platform-brand-title">{t('platform.header.title')}</h1>
                <p className="platform-brand-subtitle">Sanctuary Runtime</p>
              </div>
            </div>
            <div className="platform-header-actions">
              <button className="platform-entry-button" onClick={openLifeTheater}>
                {t('platform.header.lifeTheaterEntry')}
              </button>
              <LanguageSwitcher showLabel={false} compact />
              <UserInfo />
            </div>
          </div>
        </header>
      )}

      <main className={`platform-main ${isDesktop ? 'platform-main-desktop' : ''}`}>
        {activeProjectId ? (
          <ProjectContainer
            projectId={activeProjectId}
            onExit={handleProjectExit}
          />
        ) : (
          <div className={`platform-layout ${isDesktop ? 'is-desktop' : 'is-mobile'}`}>
            {isDesktop && (
              <aside className="platform-side-nav">
                <Navigation activeTab={activeTab} setActiveTab={setActiveTab} variant="desktop" />
              </aside>
            )}
            <section className="platform-content">
              {activeTab === 'explore' && (
                <ExploreView
                  onPlayProject={(id) => setActiveProjectId(id as ProjectId)}
                  meta={meta}
                  onUpdateMeta={updateMeta}
                />
              )}
              {activeTab === 'lounge' && (
                <LoungeView
                  meta={meta}
                  onUpdateMeta={updateMeta}
                />
              )}
              {activeTab === 'dream' && (
                <DreamView
                  meta={meta}
                  onUpdateMeta={updateMeta}
                />
              )}
              {activeTab === 'supply' && (
                <SupplyView
                  sparks={meta.sparks}
                  meta={meta}
                  onUpdateMeta={updateMeta}
                />
              )}
              {activeTab === 'space' && <SpaceView sparks={meta.sparks} />}
            </section>
          </div>
        )}
      </main>

      {!activeProjectId && !isDesktop && (
        <Navigation activeTab={activeTab} setActiveTab={setActiveTab} />
      )}
    </>
  );
};
