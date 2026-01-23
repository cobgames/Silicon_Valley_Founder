
import React, { useState } from 'react';
import { Ending, MetaData, Relic } from '../types';
import { View } from '../hooks/useGameEngine';
import { playSfx } from '../services/audioManager';
import type { ResolvedStageTheme } from '../domain/theme';

interface GraveyardViewProps {
  meta: MetaData;
  endings: Ending[];
  relics: Relic[];
  onChangeView: (view: View) => void;
  theme?: ResolvedStageTheme;
}

export const GraveyardView: React.FC<GraveyardViewProps> = ({ meta, endings, relics, onChangeView, theme }) => {
    const [tab, setTab] = useState<'endings' | 'museum'>('endings');
    const t: ResolvedStageTheme = theme ?? {
      bg: '#C8B88A',
      text: '#2C241B',
      label: 'GARAGE',
      accent: '#2C241B',
      ui: '#F3EFE0'
    };

    return (
        <div className="flex flex-col h-full transition-colors duration-500" style={{ backgroundColor: t.bg, color: t.text }}>
            <div className="pt-12 pb-2 px-6 shadow-xl z-20" style={{ backgroundColor: t.accent, color: t.bg }}>
                <div className="flex justify-between items-end mb-4">
                    <h2 className="font-black text-3xl uppercase tracking-widest leading-none">Archives</h2>
                    <button
                      onClick={() => { playSfx('POP'); onChangeView(View.MENU); }}
                      className="text-xs font-bold border px-3 py-1 rounded hover:brightness-110 active:scale-95 transition-all"
                      style={{ borderColor: t.bg, color: t.bg }}
                    >
                        BACK
                    </button>
                </div>
                <div className="flex space-x-4 font-black uppercase tracking-widest text-sm">
                    <button
                      onClick={() => setTab('endings')}
                      className={`pb-2 border-b-4 ${tab === 'endings' ? '' : 'border-transparent opacity-50'}`}
                      style={tab === 'endings' ? { borderColor: t.ui, color: t.ui } : undefined}
                    >
                        Endings ({meta.unlockedEndings.length})
                    </button>
                    <button
                      onClick={() => setTab('museum')}
                      className={`pb-2 border-b-4 ${tab === 'museum' ? '' : 'border-transparent opacity-50'}`}
                      style={tab === 'museum' ? { borderColor: t.ui, color: t.ui } : undefined}
                    >
                        Museum ({meta.unlockedRelics.length})
                    </button>
                </div>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4" style={{ backgroundColor: t.bg }}>
                {tab === 'endings' && (
                     <div className="grid grid-cols-2 gap-4 pb-10">
                        {endings.map(ending => {
                            const isUnlocked = meta.unlockedEndings.includes(ending.id);
                            return (
                                <div
                                  key={ending.id}
                                  className={`aspect-[3/4] rounded-xl border-4 flex flex-col p-3 text-center relative overflow-hidden transition-all ${isUnlocked ? 'rotate-0 scale-100' : 'rotate-1 opacity-70 scale-95'}`}
                                  style={{ borderColor: t.accent, backgroundColor: isUnlocked ? t.ui : 'rgba(0,0,0,0.12)' }}
                                >
                                    {isUnlocked ? (
                                        <>
                                            <div className="flex-1 flex items-center justify-center">
                                                <img src={`https://api.dicebear.com/7.x/identicon/svg?seed=${ending.id}`} className="w-16 h-16 opacity-80" />
                                            </div>
                                            <div className="font-black uppercase text-xs mb-1 leading-tight">{ending.title}</div>
                                            <div className="text-[10px] font-serif italic line-clamp-3 leading-tight opacity-70">{ending.text}</div>
                                        </>
                                    ) : (
                                        <div className="flex items-center justify-center h-full">
                                            <span className="text-4xl font-black opacity-20" style={{ color: t.text }}>?</span>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}

                {tab === 'museum' && (
                    <div className="grid grid-cols-2 gap-4 pb-10">
                         {relics.map(relic => {
                             const isUnlocked = meta.unlockedRelics.includes(relic.id);
                             return (
                                 <div
                                   key={relic.id}
                                   className={`aspect-square rounded-full border-4 flex flex-col items-center justify-center text-center p-2 ${isUnlocked ? 'shadow-lg' : 'opacity-30 grayscale'}`}
                                   style={
                                     isUnlocked
                                       ? { backgroundColor: t.accent, borderColor: t.ui, color: t.ui }
                                       : { backgroundColor: 'rgba(0,0,0,0.12)', borderColor: t.accent, color: t.text }
                                   }
                                 >
                                     <div className="text-4xl mb-1 drop-shadow-md">{relic.icon}</div>
                                     {isUnlocked ? (
                                         <>
                                            <div className="font-bold text-[10px] uppercase tracking-wider">{relic.name}</div>
                                            <div className="text-[8px] opacity-70 leading-tight mt-1 px-2">{relic.description}</div>
                                         </>
                                     ) : (
                                         <div className="font-bold text-xs uppercase tracking-wider opacity-50">LOCKED</div>
                                     )}
                                 </div>
                             )
                         })}
                    </div>
                )}
            </div>
        </div>
    );
};
