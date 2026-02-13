
import React from 'react';
import { GameState, Role } from '../types';
import { View } from '../hooks/useGameEngine';
import { ShareCard } from '../components/ShareCard';
import { playSfx } from '../services/audioManager';
import type { ResolvedStageTheme } from '../domain/theme';

interface EndingViewProps {
  gameState: GameState;
  role: Role;
  onChangeView: (view: View) => void;
  theme?: ResolvedStageTheme;
  seriesTitle?: string;
  projectId?: string;
}

export const EndingView: React.FC<EndingViewProps> = ({ gameState, role, onChangeView, theme, seriesTitle, projectId }) => {
    if (!gameState.ending) return null;

    const t: ResolvedStageTheme = theme ?? {
      bg: '#C8B88A',
      text: '#2C241B',
      label: 'GARAGE',
      accent: '#2C241B',
      ui: '#F3EFE0'
    };

    return (
      <div className="flex flex-col h-full p-6 text-center justify-center items-center overflow-y-auto transition-colors duration-500" style={{ backgroundColor: t.bg, color: t.text }}>
        <div className="w-full max-w-sm">
           <ShareCard gameState={gameState} role={role} ending={gameState.ending} seriesTitle={seriesTitle} projectId={projectId} />
        </div>

        <div className="w-full max-w-sm flex gap-3 mt-4">
            <button 
                onClick={() => { playSfx('POP'); onChangeView(View.MENU); }}
                className="flex-1 py-4 font-black text-xl uppercase tracking-widest rounded-xl shadow-xl hover:scale-105 transition-transform border-b-4 border-r-4 border-black"
                style={{ backgroundColor: t.accent, color: t.bg }}
            >
                FINISH
            </button>
            <button
                onClick={() => { playSfx('POP'); onChangeView(View.GRAVEYARD); }}
                className="flex-none px-4 border-4 rounded-xl flex items-center justify-center hover:brightness-110 active:scale-95 transition-all"
                style={{ backgroundColor: t.ui, borderColor: t.accent, color: t.text }}
            >
                🏛️
            </button>
        </div>
        <p className="mt-4 text-[10px] font-black opacity-40 uppercase tracking-widest">
            Click finish to return to Sanctuary
        </p>
      </div>
    );
};
