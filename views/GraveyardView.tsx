
import React, { useState } from 'react';
import { ENDINGS, RELICS } from '../constants';
import { MetaData } from '../types';
import { View } from '../hooks/useGameEngine';
import { playSfx } from '../services/audioManager';

interface GraveyardViewProps {
  meta: MetaData;
  onChangeView: (view: View) => void;
}

export const GraveyardView: React.FC<GraveyardViewProps> = ({ meta, onChangeView }) => {
    const [tab, setTab] = useState<'endings' | 'museum'>('endings');

    return (
        <div className="flex flex-col h-full bg-[#C8B88A] text-[#2C241B]">
            <div className="bg-[#2C241B] text-[#C8B88A] pt-12 pb-2 px-6 shadow-xl z-20">
                <div className="flex justify-between items-end mb-4">
                    <h2 className="font-black text-3xl uppercase tracking-widest leading-none">Archives</h2>
                    <button onClick={() => { playSfx('POP'); onChangeView(View.MENU); }} className="text-xs font-bold border border-[#C8B88A] px-3 py-1 rounded hover:bg-[#C8B88A] hover:text-[#2C241B]">
                        BACK
                    </button>
                </div>
                <div className="flex space-x-4 font-black uppercase tracking-widest text-sm">
                    <button onClick={() => setTab('endings')} className={`pb-2 border-b-4 ${tab === 'endings' ? 'border-[#FBBF24] text-[#FBBF24]' : 'border-transparent opacity-50'}`}>
                        Endings ({meta.unlockedEndings.length})
                    </button>
                    <button onClick={() => setTab('museum')} className={`pb-2 border-b-4 ${tab === 'museum' ? 'border-[#FBBF24] text-[#FBBF24]' : 'border-transparent opacity-50'}`}>
                        Museum ({meta.unlockedRelics.length})
                    </button>
                </div>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 bg-[#C8B88A]">
                {tab === 'endings' && (
                     <div className="grid grid-cols-2 gap-4 pb-10">
                        {ENDINGS.map(ending => {
                            const isUnlocked = meta.unlockedEndings.includes(ending.id);
                            return (
                                <div key={ending.id} className={`aspect-[3/4] rounded-xl border-4 border-[#2C241B] flex flex-col p-3 text-center relative overflow-hidden transition-all
                                    ${isUnlocked ? 'bg-[#F3EFE0] rotate-0 scale-100' : 'bg-[#b0a076] rotate-1 opacity-70 scale-95'}
                                `}>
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
                                            <span className="text-4xl font-black opacity-20 text-[#2C241B]">?</span>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}

                {tab === 'museum' && (
                    <div className="grid grid-cols-2 gap-4 pb-10">
                         {RELICS.map(relic => {
                             const isUnlocked = meta.unlockedRelics.includes(relic.id);
                             return (
                                 <div key={relic.id} className={`aspect-square rounded-full border-4 flex flex-col items-center justify-center text-center p-2
                                     ${isUnlocked ? 'bg-[#2C241B] border-[#FBBF24] text-[#FBBF24] shadow-lg' : 'bg-[#b0a076] border-[#2C241B] text-[#2C241B] opacity-30 grayscale'}
                                 `}>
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
