
import React from 'react';
import { GameState, Role } from '../types';
import { View } from '../hooks/useGameEngine';
import { ShareCard } from '../components/ShareCard';
import { playSfx } from '../services/audioManager';

interface EndingViewProps {
  gameState: GameState;
  role: Role;
  onChangeView: (view: View) => void;
}

export const EndingView: React.FC<EndingViewProps> = ({ gameState, role, onChangeView }) => {
    if (!gameState.ending) return null;

    return (
      <div className="flex flex-col h-full bg-[#C8B88A] text-[#2C241B] p-6 text-center justify-center items-center overflow-y-auto">
        <div className="w-full max-w-sm">
           <ShareCard gameState={gameState} role={role} ending={gameState.ending} />
        </div>

        <div className="w-full max-w-sm flex gap-3 mt-4">
            <button 
                onClick={() => { playSfx('POP'); onChangeView(View.MENU); }}
                className="flex-1 py-4 bg-[#2C241B] text-[#C8B88A] font-black text-xl uppercase tracking-widest rounded-xl shadow-xl hover:scale-105 transition-transform border-b-4 border-r-4 border-black"
            >
                FINISH
            </button>
            <button
                onClick={() => { playSfx('POP'); onChangeView(View.GRAVEYARD); }}
                className="flex-none px-4 bg-[#C8B88A] border-4 border-[#2C241B] rounded-xl flex items-center justify-center hover:bg-[#2C241B] hover:text-[#C8B88A]"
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
