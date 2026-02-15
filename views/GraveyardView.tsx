
import React, { useMemo, useState } from 'react';
import { Ending, MetaData, Relic } from '../types';
import { View } from '../hooks/useGameEngine';
import { playSfx } from '../services/audioManager';
import type { ResolvedStageTheme } from '../domain/theme';
import { getAssetMapImageSrc } from '../core/assetMap';
import {
  TheaterHeaderBar,
  TheaterScreenScaffold,
  TheaterSegmentTabs,
} from './ui/TheaterScreenScaffold';

interface GraveyardViewProps {
  meta: MetaData;
  endings: Ending[];
  relics: Relic[];
  onChangeView: (view: View) => void;
  theme?: ResolvedStageTheme;
  projectId?: string;
}

export const GraveyardView: React.FC<GraveyardViewProps> = ({ meta, endings, relics, onChangeView, theme, projectId }) => {
    const [tab, setTab] = useState<'endings' | 'museum'>('endings');
    const t: ResolvedStageTheme = theme ?? {
      bg: '#C8B88A',
      text: '#2C241B',
      label: 'GARAGE',
      accent: '#2C241B',
      ui: '#F3EFE0'
    };

    const endingProgress = useMemo(() => {
      const total = endings.length || 1;
      return Math.round((meta.unlockedEndings.length / total) * 100);
    }, [endings.length, meta.unlockedEndings.length]);

    const relicProgress = useMemo(() => {
      const total = relics.length || 1;
      return Math.round((meta.unlockedRelics.length / total) * 100);
    }, [relics.length, meta.unlockedRelics.length]);

    const progressLabel = tab === 'endings'
      ? `Endings ${meta.unlockedEndings.length}/${endings.length}`
      : `Museum ${meta.unlockedRelics.length}/${relics.length}`;
    const progressValue = tab === 'endings' ? endingProgress : relicProgress;

    return (
      <TheaterScreenScaffold
        theme={t}
        debugScroll
        debugLabel="ARCHIVES"
        manualTouchScroll
        header={(
          <TheaterHeaderBar
            title="Archives"
            coins={meta.coins}
            onBack={() => { playSfx('POP'); onChangeView(View.MENU); }}
            backAriaLabel="Back"
          />
        )}
        toolbar={(
          <div className="space-y-2">
            <TheaterSegmentTabs
              value={tab}
              options={[
                { value: 'endings', label: `Endings (${meta.unlockedEndings.length})` },
                { value: 'museum', label: `Museum (${meta.unlockedRelics.length})` },
              ]}
              onChange={setTab}
            />
            <div className="rounded-xl border px-3 py-2 backdrop-blur-sm" style={{ borderColor: 'rgba(255,255,255,0.72)', backgroundColor: 'rgba(238,245,251,0.62)' }}>
              <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-[0.12em] text-[#435673]">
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
        )}
        contentClassName="pt-4"
      >
        {tab === 'endings' ? (
          <div className="grid grid-cols-2 gap-4 pb-[max(2rem,env(safe-area-inset-bottom))]">
            {endings.map((ending) => {
              const isUnlocked = meta.unlockedEndings.includes(ending.id);
              const mappedEnding = projectId ? getAssetMapImageSrc(projectId, ending.id, 'image') : null;
              const endingPreview = mappedEnding || `https://api.dicebear.com/7.x/identicon/svg?seed=${ending.id}`;
              return (
                <article
                  key={ending.id}
                  className={`aspect-[3/4] rounded-[22px] border-[3px] flex flex-col p-2.5 text-center relative overflow-hidden transition-all ${
                    isUnlocked ? 'scale-100 opacity-100' : 'scale-[0.985] opacity-85'
                  }`}
                  style={{
                    borderColor: '#7B746C',
                    backgroundColor: isUnlocked ? 'rgba(246,250,255,0.84)' : 'rgba(229,224,216,0.88)',
                    boxShadow: '0 10px 24px rgba(15,23,42,0.12)',
                  }}
                >
                  {isUnlocked ? (
                    <>
                      <div className="flex-1 overflow-hidden rounded-[14px] border border-white/75">
                        <img src={endingPreview} className="w-full h-full object-cover" alt={ending.title} />
                      </div>
                      <div className="mt-2 font-black uppercase text-[11px] leading-tight text-[#24304A] line-clamp-2">{ending.title}</div>
                    </>
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center gap-2">
                      <span className="text-5xl leading-none opacity-40">?</span>
                      <span className="text-[11px] font-black uppercase tracking-[0.12em] opacity-60">Locked</span>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 pb-[max(2rem,env(safe-area-inset-bottom))]">
            {relics.map((relic) => {
              const isUnlocked = meta.unlockedRelics.includes(relic.id);
              return (
                <article
                  key={relic.id}
                  className={`aspect-square rounded-[22px] border-[3px] flex flex-col items-center justify-center text-center p-3 ${
                    isUnlocked ? '' : 'opacity-45 grayscale'
                  }`}
                  style={{
                    borderColor: '#7B746C',
                    backgroundColor: isUnlocked ? 'rgba(246,250,255,0.84)' : 'rgba(229,224,216,0.88)',
                    boxShadow: '0 10px 24px rgba(15,23,42,0.12)',
                  }}
                >
                  <div className="text-4xl leading-none">{relic.icon}</div>
                  {isUnlocked ? (
                    <>
                      <div className="mt-2 text-[11px] font-black uppercase tracking-[0.12em] text-[#24304A]">{relic.name}</div>
                      <div className="mt-1 text-[10px] leading-tight text-[#4B5A70] line-clamp-3">{relic.description}</div>
                    </>
                  ) : (
                    <div className="mt-2 text-[11px] font-black uppercase tracking-[0.12em] text-[#4B5A70]">Locked</div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </TheaterScreenScaffold>
    );
};
