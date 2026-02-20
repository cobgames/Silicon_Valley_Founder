import React, { useEffect, useState } from 'react';
import { View as GameViewType, useGameEngine } from '../../hooks/useGameEngine';
import { MenuView } from '../../views/MenuView';
import { ShopView } from '../../views/ShopView';
import { GameView } from '../../views/GameView';
import { EndingView } from '../../views/EndingView';
import { GraveyardView } from '../../views/GraveyardView';
import type { ResolvedStageTheme } from '../../domain/theme';
import { getPgcSeriesContent, hydrateSeriesFromPublishedSnapshot } from '../../core/pgcContent';
import { useI18n } from '../../src/i18n/useI18n';

interface PgcSeriesEngineProps {
  seriesId: string;
  onExit: (data: any) => void;
}

export const PgcSeriesEngine: React.FC<PgcSeriesEngineProps> = ({ seriesId, onExit }) => {
  const { locale, t } = useI18n();
  const [hydrating, setHydrating] = useState(true);
  const series = getPgcSeriesContent(seriesId, locale);

  const resolveSnapshotOverride = () => {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    return (
      params.get(`snapshot_${seriesId}`) ||
      params.get('snapshotId') ||
      null
    );
  };

  useEffect(() => {
    let disposed = false;
    setHydrating(true);
    const snapshotId = resolveSnapshotOverride() || undefined;
    hydrateSeriesFromPublishedSnapshot(seriesId, snapshotId ? { snapshotId } : undefined)
      .catch((error) => {
        console.warn(`[PgcSeriesEngine] snapshot hydration failed for ${seriesId}:`, error);
      })
      .finally(() => {
        if (!disposed) {
          setHydrating(false);
        }
      });
    return () => {
      disposed = true;
    };
  }, [seriesId]);
  const engine = useGameEngine({
    roles: series.bundle.roles ?? [],
    cards: series.bundle.cards,
    endings: series.bundle.endings,
    relics: series.relics,
    ruleset: series.bundle.ruleset,
    themes: series.themes,
    defaultThemeId: series.defaultThemeId,
  });

  if (hydrating) {
    return (
      <div className="h-full w-full flex items-center justify-center bg-black text-white">
        {t('common.loading')}...
      </div>
    );
  }

  const handleBackToPlatform = () => {
    onExit({ coins: engine.meta.coins });
  };

  const seriesTitle = series.bundle.ruleset.title ?? seriesId;
  const shareProfile = series.bundle.ruleset.share_profile;
  const shopItems = series.shopItems.length > 0 ? series.shopItems : [];
  const relics = series.relics.length > 0 ? series.relics : [];

  switch (engine.view) {
    case GameViewType.MENU:
      return (
        <MenuView
          meta={engine.meta}
          role={engine.selectedRole}
          roleIndex={engine.selectedRoleIndex}
          onSelectRole={engine.selectRole}
          onPrepareGame={engine.prepareGame}
          onChangeView={engine.setView}
          theme={engine.theme as ResolvedStageTheme}
          ruleset={series.bundle.ruleset}
          projectId={seriesId}
          onExit={handleBackToPlatform}
        />
      );
    case GameViewType.SHOP:
      return (
        <ShopView
          meta={engine.meta}
          role={engine.selectedRole}
          items={shopItems}
          selectedPerks={engine.selectedPerks}
          activeSeed={engine.activeSeed}
          onTogglePerk={engine.togglePerk}
          onLaunch={engine.launchGame}
          onChangeView={engine.setView}
          theme={engine.theme as ResolvedStageTheme}
          ruleset={series.bundle.ruleset}
          projectId={seriesId}
        />
      );
    case GameViewType.GAME:
      return engine.gameState ? (
        <GameView
          gameState={engine.gameState}
          role={engine.selectedRole}
          theme={engine.theme as ResolvedStageTheme}
          ruleset={series.bundle.ruleset}
          prevStats={engine.prevStats}
          triggerShake={engine.triggerShake}
          projectedEffect={engine.projectedEffect}
          setProjectedEffect={engine.setProjectedEffect}
          onChoice={engine.handleChoice}
          onQuit={handleBackToPlatform}
          onExportState={engine.exportGameState}
          onImportState={engine.importGameState}
          projectId={seriesId}
        />
      ) : null;
    case GameViewType.ENDING:
      return engine.gameState ? (
        <EndingView
          gameState={engine.gameState}
          role={engine.selectedRole}
          theme={engine.theme as ResolvedStageTheme}
          seriesTitle={seriesTitle}
          projectId={seriesId}
          metaCoins={engine.meta.coins}
          shareProfile={shareProfile}
          onChangeView={(v) => (v === GameViewType.MENU ? handleBackToPlatform() : engine.setView(v))}
        />
      ) : null;
    case GameViewType.GRAVEYARD:
      return (
        <GraveyardView
          meta={engine.meta}
          endings={series.bundle.endings}
          relics={relics}
          theme={engine.theme as ResolvedStageTheme}
          projectId={seriesId}
          seriesTitle={seriesTitle}
          shareProfile={shareProfile}
          onChangeView={engine.setView}
        />
      );
    default:
      return null;
  }
};
