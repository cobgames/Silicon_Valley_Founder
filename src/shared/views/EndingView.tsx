import React from 'react';
import { GameState, Role } from '../types';
import { View } from '@shared/hooks/useGameEngine';
import { playSfx } from '@shared/services/audioManager';
import type { ResolvedStageTheme } from '@domain/theme';
import { getAssetMapImageSrc } from '@core/assetMap';
import type { ShareProfile } from '@domain/creator/packTypes';
import { resolveProjectShareProfile } from '@core/projectShareProfiles';
import { EndingShareActions } from './shared/EndingShareActions';
import { TheaterHeaderBar, TheaterScreenScaffold } from './ui/TheaterScreenScaffold';
import { useViewportDensity } from './ui/useViewportDensity';
import { useI18n } from '@shared/i18n/useI18n';

interface EndingViewProps {
  gameState: GameState;
  role: Role;
  onChangeView: (view: View) => void;
  theme?: ResolvedStageTheme;
  seriesTitle?: string;
  projectId?: string;
  metaCoins?: number;
  shareProfile?: ShareProfile;
}

export const EndingView: React.FC<EndingViewProps> = ({
  gameState,
  role,
  onChangeView,
  theme,
  projectId,
  seriesTitle,
  metaCoins = 0,
  shareProfile,
}) => {
  const { t: i18nT } = useI18n();
  const { viewportHeight, isCompact, isUltraCompact } = useViewportDensity();
  if (!gameState.ending) return null;

  const t: ResolvedStageTheme = theme ?? {
    bg: '#C8B88A',
    text: '#2C241B',
    label: 'GARAGE',
    accent: '#2C241B',
    ui: '#F3EFE0',
  };
  const mappedBackground = projectId ? getAssetMapImageSrc(projectId, role.id, 'background') : null;
  const mappedEnding = projectId
    ? getAssetMapImageSrc(projectId, gameState.ending.id, 'image')
    : null;
  const mappedAvatar = projectId ? getAssetMapImageSrc(projectId, role.id, 'avatar') : null;
  const fallbackAvatar = `https://api.dicebear.com/7.x/avataaars/svg?seed=${role.avatar_prompt}&backgroundColor=transparent`;
  const endingCover = mappedEnding || mappedBackground || mappedAvatar || fallbackAvatar;
  const rewardCoins = gameState.turnCount;
  const shareSeriesTitle = seriesTitle || projectId || 'Life Theater';
  const visual = resolveProjectShareProfile(projectId, shareProfile?.style_variant).palette;
  const coverMaxHeight = isUltraCompact
    ? Math.floor(viewportHeight * 0.38)
    : isCompact
      ? Math.floor(viewportHeight * 0.44)
      : Math.floor(viewportHeight * 0.52);
  const coverMaxWidth = Math.floor(coverMaxHeight * 0.75);

  const footer = (
    <div
      className="rounded-[24px] border backdrop-blur-md shadow-[0_16px_36px_rgba(15,23,42,0.2)]"
      style={{
        borderColor: 'rgba(255,255,255,0.65)',
        backgroundColor: 'rgba(214,228,240,0.72)',
        padding: isUltraCompact ? '0.52rem' : '0.68rem',
      }}
    >
      <div className="flex gap-2.5">
        <button
          onClick={() => {
            playSfx('POP');
            onChangeView(View.MENU);
          }}
          className="flex-1 rounded-full font-black uppercase tracking-[0.14em] transition-all hover:brightness-105 active:scale-[0.985]"
          style={{
            backgroundColor: '#111E39',
            color: '#F3F7FF',
            boxShadow: '0 10px 24px rgba(17, 30, 57, 0.32)',
            height: isUltraCompact ? 52 : 60,
            fontSize: isUltraCompact ? 18 : 20,
          }}
        >
          {i18nT('ending.finish', undefined, 'Finish')}
        </button>
        <button
          onClick={() => {
            playSfx('POP');
            onChangeView(View.GRAVEYARD);
          }}
          className="flex-none rounded-full border text-[22px] flex items-center justify-center transition-all hover:brightness-105 active:scale-[0.985]"
          style={{
            borderColor: 'rgba(255,255,255,0.75)',
            backgroundColor: 'rgba(247,251,255,0.9)',
            color: '#2E3C53',
            width: isUltraCompact ? 52 : 60,
            height: isUltraCompact ? 52 : 60,
          }}
          aria-label="Open Graveyard"
        >
          🏆
        </button>
      </div>
    </div>
  );

  return (
    <TheaterScreenScaffold
      theme={t}
      backgroundImage={mappedBackground}
      header={
        <TheaterHeaderBar
          coins={metaCoins}
          onBack={() => {
            playSfx('POP');
            onChangeView(View.MENU);
          }}
          backAriaLabel={i18nT('common.back')}
          compact={isCompact}
        />
      }
      contentClassName={isUltraCompact ? 'pt-1 pb-1' : 'pt-2 pb-2'}
      footer={footer}
    >
      <div className="flex justify-center">
        <section
          className="w-full rounded-[26px] border backdrop-blur-md shadow-[0_22px_54px_rgba(15,23,42,0.25)]"
          style={{
            borderColor: visual.cardBorder,
            backgroundColor: visual.cardSurface,
            padding: isUltraCompact ? '0.56rem' : '0.72rem',
            maxWidth: isUltraCompact ? 440 : 520,
          }}
        >
          <div
            className="relative rounded-[20px] overflow-hidden border border-white/70 shadow-[0_10px_26px_rgba(15,23,42,0.24)] aspect-[3/4] mx-auto"
            style={{ width: `min(100%, ${coverMaxWidth}px)` }}
          >
            <img
              src={endingCover}
              alt={gameState.ending.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/42 to-transparent pointer-events-none" />
            <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-black/64 via-black/25 to-transparent pointer-events-none" />
            <div
              className="absolute top-3 left-3 rounded-full border border-white/80 px-3 py-1 font-black uppercase tracking-[0.15em]"
              style={{
                backgroundColor: visual.badgeBg,
                color: visual.badgeText,
                fontSize: isUltraCompact ? 10 : 11,
              }}
            >
              {gameState.ending.type.replace('_', ' ')}
            </div>
            <div className="absolute left-4 right-4 bottom-4 text-center">
              <h2
                className="leading-none font-black text-white drop-shadow-[0_4px_12px_rgba(0,0,0,0.62)]"
                style={{ fontSize: isUltraCompact ? 30 : isCompact ? 34 : 40 }}
              >
                {gameState.ending.title}
              </h2>
              <p
                className="mt-2 leading-snug text-white/95 drop-shadow-[0_2px_8px_rgba(0,0,0,0.56)] text-center"
                style={{ fontSize: isUltraCompact ? 14 : 16 }}
              >
                {gameState.ending.text}
              </p>
            </div>
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <div className="rounded-xl border bg-white/72 border-white/75 px-2 py-2 text-center">
              <div
                className="uppercase tracking-[0.12em] font-black text-[#607089]"
                style={{ fontSize: isUltraCompact ? 9 : 10 }}
              >
                {i18nT('ending.survived', undefined, 'Survived')}
              </div>
              <div
                className="leading-none font-black text-[#1D2942]"
                style={{ fontSize: isUltraCompact ? 28 : 32 }}
              >
                {gameState.turnCount}
              </div>
            </div>
            <div className="rounded-xl border bg-white/72 border-white/75 px-2 py-2 text-center">
              <div
                className="uppercase tracking-[0.12em] font-black text-[#607089]"
                style={{ fontSize: isUltraCompact ? 9 : 10 }}
              >
                {i18nT('ending.reward', undefined, 'Reward')}
              </div>
              <div
                className="leading-none font-black text-[#1D2942]"
                style={{ fontSize: isUltraCompact ? 28 : 32 }}
              >
                +{rewardCoins}
              </div>
            </div>
          </div>

          <EndingShareActions
            ending={gameState.ending}
            projectId={projectId}
            seriesTitle={shareSeriesTitle}
            coverImageUrl={endingCover}
            shareProfile={shareProfile}
            compact={isUltraCompact}
            className="mt-2.5"
          />
        </section>
      </div>
    </TheaterScreenScaffold>
  );
};
