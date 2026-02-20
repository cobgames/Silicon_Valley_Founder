import React from 'react';
import type { Ending } from '../domain/engine/gameTypes';
import type { ShareProfile } from '../domain/creator/packTypes';
import type { ResolvedStageTheme } from '../domain/theme';
import { resolveProjectShareProfile } from '../core/projectShareProfiles';
import { EndingShareActions } from './shared/EndingShareActions';
import { TheaterHeaderBar, TheaterScreenScaffold } from './ui/TheaterScreenScaffold';
import { useViewportDensity } from './ui/useViewportDensity';
import { useI18n } from '../src/i18n/useI18n';

interface EndingSpotlightViewProps {
  ending: Ending;
  projectId?: string;
  coverImageUrl: string;
  seriesTitle: string;
  metaCoins: number;
  onBack: () => void;
  theme?: ResolvedStageTheme;
  shareProfile?: ShareProfile;
}

export const EndingSpotlightView: React.FC<EndingSpotlightViewProps> = ({
  ending,
  projectId,
  coverImageUrl,
  seriesTitle,
  metaCoins,
  onBack,
  theme,
  shareProfile,
}) => {
  const { t: i18nT } = useI18n();
  const { viewportHeight, isCompact, isUltraCompact } = useViewportDensity();
  const t: ResolvedStageTheme = theme ?? {
    bg: '#C8B88A',
    text: '#2C241B',
    label: 'GARAGE',
    accent: '#2C241B',
    ui: '#F3EFE0',
  };
  const visual = resolveProjectShareProfile(projectId, shareProfile?.style_variant).palette;
  const coverMaxHeight = isUltraCompact
    ? Math.floor(viewportHeight * 0.38)
    : isCompact
      ? Math.floor(viewportHeight * 0.44)
      : Math.floor(viewportHeight * 0.52);
  const coverMaxWidth = Math.floor(coverMaxHeight * 0.75);

  return (
    <TheaterScreenScaffold
      theme={t}
      header={(
        <TheaterHeaderBar
          title={i18nT('ending.spotlight', undefined, 'Ending Spotlight')}
          coins={metaCoins}
          onBack={onBack}
          backAriaLabel={i18nT('common.back')}
          compact={isCompact}
        />
      )}
      contentClassName={isUltraCompact ? 'pt-2 pb-2' : 'pt-4 pb-4'}
      manualTouchScroll
    >
      <section
        className="rounded-[28px] border backdrop-blur-md shadow-[0_22px_54px_rgba(15,23,42,0.25)]"
        style={{
          borderColor: visual.cardBorder,
          backgroundColor: visual.cardSurface,
          padding: isUltraCompact ? '0.6rem' : '0.75rem',
        }}
      >
        <div
          className="relative rounded-[22px] overflow-hidden border border-white/70 shadow-[0_10px_26px_rgba(15,23,42,0.24)] aspect-[3/4] mx-auto"
          style={{ width: `min(100%, ${coverMaxWidth}px)` }}
        >
          <img src={coverImageUrl} alt={ending.title} className="w-full h-full object-cover" />
          <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/42 to-transparent pointer-events-none" />
          <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black/66 via-black/26 to-transparent pointer-events-none" />
          <div
            className="absolute top-3 left-3 rounded-full border border-white/80 px-3 py-1 text-[11px] font-black uppercase tracking-[0.15em]"
            style={{ backgroundColor: visual.badgeBg, color: visual.badgeText }}
          >
            {ending.type.replace('_', ' ')}
          </div>
          <div className="absolute left-4 right-4 bottom-4 text-center">
            <h2
              className="leading-none font-black text-white drop-shadow-[0_4px_12px_rgba(0,0,0,0.62)]"
              style={{ fontSize: isUltraCompact ? 24 : isCompact ? 26 : 30 }}
            >
              {ending.title}
            </h2>
            <p
              className="mt-2 leading-snug text-white/95 drop-shadow-[0_2px_8px_rgba(0,0,0,0.56)] text-center"
              style={{ fontSize: isUltraCompact ? 14 : 15 }}
            >
              {ending.text}
            </p>
          </div>
        </div>

        <EndingShareActions
          ending={ending}
          projectId={projectId}
          seriesTitle={seriesTitle}
          coverImageUrl={coverImageUrl}
          shareProfile={shareProfile}
          compact={isUltraCompact}
          className="mt-3"
        />
      </section>
    </TheaterScreenScaffold>
  );
};
