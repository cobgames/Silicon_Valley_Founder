import React, { useMemo, useState } from 'react';
import { Ending, MetaData, Relic } from '../types';
import { View } from '@shared/hooks/useGameEngine';
import { playSfx } from '@shared/services/audioManager';
import type { ResolvedStageTheme } from '@domain/theme';
import { getAssetMapImageSrc } from '@core/assetMap';
import type { ShareProfile } from '@domain/creator/packTypes';
import { resolveProjectShareProfile } from '@core/projectShareProfiles';
import {
  TheaterHeaderBar,
  TheaterScreenScaffold,
  TheaterSegmentTabs,
} from './ui/TheaterScreenScaffold';
import { EndingSpotlightView } from './EndingSpotlightView';
import { useViewportDensity } from './ui/useViewportDensity';
import { useI18n } from '@shared/i18n/useI18n';

interface GraveyardViewProps {
  meta: MetaData;
  endings: Ending[];
  relics: Relic[];
  onChangeView: (view: View) => void;
  theme?: ResolvedStageTheme;
  projectId?: string;
  seriesTitle?: string;
  shareProfile?: ShareProfile;
}

export const GraveyardView: React.FC<GraveyardViewProps> = ({
  meta,
  endings,
  relics,
  onChangeView,
  theme,
  projectId,
  seriesTitle,
  shareProfile,
}) => {
  const { t: i18nT } = useI18n();
  const { isCompact, isUltraCompact } = useViewportDensity();
  const [tab, setTab] = useState<'endings' | 'museum'>('endings');
  const [spotlightEndingId, setSpotlightEndingId] = useState<string | null>(null);
  const t: ResolvedStageTheme = theme ?? {
    bg: '#C8B88A',
    text: '#2C241B',
    label: 'GARAGE',
    accent: '#2C241B',
    ui: '#F3EFE0',
  };
  const spotlightEnding = spotlightEndingId
    ? (endings.find((ending) => ending.id === spotlightEndingId) ?? null)
    : null;
  const spotlightCover = spotlightEnding
    ? (projectId ? getAssetMapImageSrc(projectId, spotlightEnding.id, 'image') : null) ||
      `https://api.dicebear.com/7.x/identicon/svg?seed=${spotlightEnding.id}`
    : null;
  const visual = resolveProjectShareProfile(projectId, shareProfile?.style_variant).palette;

  const endingProgress = useMemo(() => {
    const total = endings.length || 1;
    return Math.round((meta.unlockedEndings.length / total) * 100);
  }, [endings.length, meta.unlockedEndings.length]);

  const relicProgress = useMemo(() => {
    const total = relics.length || 1;
    return Math.round((meta.unlockedRelics.length / total) * 100);
  }, [relics.length, meta.unlockedRelics.length]);

  if (spotlightEnding && spotlightCover) {
    return (
      <EndingSpotlightView
        ending={spotlightEnding}
        projectId={projectId}
        coverImageUrl={spotlightCover}
        seriesTitle={seriesTitle || projectId || i18nT('app.lifeTheater')}
        metaCoins={meta.coins}
        theme={t}
        shareProfile={shareProfile}
        onBack={() => setSpotlightEndingId(null)}
      />
    );
  }

  const progressLabel =
    tab === 'endings'
      ? `${i18nT('graveyard.endings', undefined, 'Endings')} ${meta.unlockedEndings.length}/${endings.length}`
      : `${i18nT('graveyard.museum', undefined, 'Museum')} ${meta.unlockedRelics.length}/${relics.length}`;
  const progressValue = tab === 'endings' ? endingProgress : relicProgress;

  return (
    <TheaterScreenScaffold
      theme={t}
      manualTouchScroll
      header={
        <TheaterHeaderBar
          title={i18nT('graveyard.archives', undefined, 'Archives')}
          coins={meta.coins}
          onBack={() => {
            playSfx('POP');
            onChangeView(View.MENU);
          }}
          backAriaLabel={i18nT('common.back')}
          compact={isCompact}
        />
      }
      toolbar={
        <div className={isUltraCompact ? 'space-y-1.5' : 'space-y-2'}>
          <TheaterSegmentTabs
            value={tab}
            options={[
              {
                value: 'endings',
                label: `${i18nT('graveyard.endings', undefined, 'Endings')} (${meta.unlockedEndings.length})`,
              },
              {
                value: 'museum',
                label: `${i18nT('graveyard.museum', undefined, 'Museum')} (${meta.unlockedRelics.length})`,
              },
            ]}
            onChange={setTab}
          />
          <div
            className="rounded-xl border backdrop-blur-sm"
            style={{
              borderColor: 'rgba(255,255,255,0.72)',
              backgroundColor: 'rgba(238,245,251,0.62)',
              padding: isUltraCompact ? '0.46rem 0.62rem' : '0.5rem 0.75rem',
            }}
          >
            <div
              className="flex items-center justify-between font-black uppercase tracking-[0.12em] text-[#435673]"
              style={{ fontSize: isUltraCompact ? 10 : 11 }}
            >
              <span>{progressLabel}</span>
              <span>{progressValue}%</span>
            </div>
            <div className="mt-2 h-2 rounded-full bg-white/70">
              <div
                className="h-2 rounded-full bg-[#111E39] transition-all duration-300"
                style={{ width: `${progressValue}%` }}
              />
            </div>
          </div>
        </div>
      }
      contentClassName={isUltraCompact ? 'pt-2' : 'pt-3'}
    >
      {tab === 'endings' ? (
        <div
          className={`grid grid-cols-2 ${isUltraCompact ? 'gap-2.5' : isCompact ? 'gap-3' : 'gap-4'} pb-[max(1.4rem,env(safe-area-inset-bottom))]`}
        >
          {endings.map((ending) => {
            const isUnlocked = meta.unlockedEndings.includes(ending.id);
            const mappedEnding = projectId
              ? getAssetMapImageSrc(projectId, ending.id, 'image')
              : null;
            const endingPreview =
              mappedEnding || `https://api.dicebear.com/7.x/identicon/svg?seed=${ending.id}`;
            return (
              <article
                key={ending.id}
                className={`aspect-[3/4] rounded-[22px] border-[3px] flex flex-col text-center relative overflow-hidden transition-all ${
                  isUnlocked ? 'scale-100 opacity-100' : 'scale-[0.985] opacity-85'
                }`}
                role={isUnlocked ? 'button' : undefined}
                tabIndex={isUnlocked ? 0 : -1}
                onClick={
                  isUnlocked
                    ? () => {
                        playSfx('POP');
                        setSpotlightEndingId(ending.id);
                      }
                    : undefined
                }
                onKeyDown={
                  isUnlocked
                    ? (event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          playSfx('POP');
                          setSpotlightEndingId(ending.id);
                        }
                      }
                    : undefined
                }
                style={{
                  borderColor: visual.cardBorder,
                  backgroundColor: isUnlocked ? visual.cardSurface : 'rgba(229,224,216,0.88)',
                  boxShadow: '0 10px 24px rgba(15,23,42,0.12)',
                  cursor: isUnlocked ? 'pointer' : 'default',
                  padding: isUltraCompact ? '0.42rem' : '0.62rem',
                }}
              >
                {isUnlocked ? (
                  <>
                    <div className="flex-1 overflow-hidden rounded-[14px] border border-white/75">
                      <img
                        src={endingPreview}
                        className="w-full h-full object-cover"
                        alt={ending.title}
                      />
                    </div>
                    <div
                      className="mt-1.5 font-black uppercase leading-tight line-clamp-2"
                      style={{ color: visual.title, fontSize: isUltraCompact ? 10 : 11 }}
                    >
                      {ending.title}
                    </div>
                  </>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center gap-2">
                    <span className="text-5xl leading-none opacity-40">?</span>
                    <span className="text-[11px] font-black uppercase tracking-[0.12em] opacity-60">
                      {i18nT('graveyard.locked', undefined, 'Locked')}
                    </span>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <div
          className={`grid grid-cols-2 ${isUltraCompact ? 'gap-2.5' : isCompact ? 'gap-3' : 'gap-4'} pb-[max(1.4rem,env(safe-area-inset-bottom))]`}
        >
          {relics.map((relic) => {
            const isUnlocked = meta.unlockedRelics.includes(relic.id);
            return (
              <article
                key={relic.id}
                className={`aspect-square rounded-[22px] border-[3px] flex flex-col items-center justify-center text-center p-3 ${
                  isUnlocked ? '' : 'opacity-45 grayscale'
                }`}
                style={{
                  borderColor: visual.cardBorder,
                  backgroundColor: isUnlocked ? visual.cardSurface : 'rgba(229,224,216,0.88)',
                  boxShadow: '0 10px 24px rgba(15,23,42,0.12)',
                  padding: isUltraCompact ? '0.56rem' : '0.75rem',
                }}
              >
                <div className="text-4xl leading-none">{relic.icon}</div>
                {isUnlocked ? (
                  <>
                    <div
                      className="mt-2 text-[11px] font-black uppercase tracking-[0.12em]"
                      style={{ color: visual.title }}
                    >
                      {relic.name}
                    </div>
                    <div
                      className="mt-1 text-[10px] leading-tight line-clamp-3"
                      style={{ color: visual.body }}
                    >
                      {relic.description}
                    </div>
                  </>
                ) : (
                  <div
                    className="mt-2 text-[11px] font-black uppercase tracking-[0.12em]"
                    style={{ color: visual.body }}
                  >
                    {i18nT('graveyard.locked', undefined, 'Locked')}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </TheaterScreenScaffold>
  );
};
