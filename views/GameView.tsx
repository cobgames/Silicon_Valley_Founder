
import React, { useState, useEffect } from 'react';
import { GameState, Role, Stats, Choice } from '../types';
import { View } from '../hooks/useGameEngine';
import { StatBar } from '../components/StatBar';
import { GameCard } from '../components/GameCard';
import { VFXLayer } from '../components/VFXLayer';
import { playSfx } from '../services/audioManager';
import { Palette, X as XIcon } from 'lucide-react';

interface GameViewProps {
  gameState: GameState;
  role: Role;
  theme: any;
  // VFX
  prevStats: Stats | null;
  triggerShake: boolean;
  projectedEffect: any;
  setProjectedEffect: (effect: any) => void;
  // Actions
  onChoice: (dir: 'left' | 'right') => void;
  onQuit: () => void;
  debugTheme?: {
    themeId: string;
    themeIds: string[];
    setThemeId: (id: string) => void;
  };
}

export const GameView: React.FC<GameViewProps> = ({ 
    gameState, role, theme, prevStats, triggerShake, projectedEffect, setProjectedEffect, onChoice, onQuit, debugTheme
}) => {
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [showThemePanel, setShowThemePanel] = useState(false);

  // Keyboard Control
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameState.isGameOver) return;
      if (e.key === 'ArrowLeft') {
        onChoice('left');
        playSfx('POP');
      } else if (e.key === 'ArrowRight') {
        onChoice('right');
        playSfx('POP');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState, onChoice]);

  return (
    <div 
        className="flex flex-col h-full relative transition-all duration-1000 ease-in-out"
        style={{ 
            backgroundColor: theme.bg, 
            color: theme.text,
            ...theme.style
        }}
    >
      <VFXLayer stats={gameState.stats} prevStats={prevStats} triggerShake={triggerShake} />

      {/* Stage Indicator */}
      <div className="absolute top-2 left-0 right-0 flex justify-center pointer-events-none z-0">
          <div className="px-4 py-1 bg-black/10 backdrop-blur-sm rounded-full border border-black/5">
              <span className="text-[10px] font-black uppercase tracking-[0.2em] opacity-50" style={{ color: theme.text }}>
                  {theme.label}
              </span>
          </div>
      </div>

      {/* Exit Button */}
      <button 
        onClick={() => { playSfx('POP'); setShowExitConfirm(true); }}
        className="absolute top-4 right-4 z-50 w-10 h-10 rounded-full border-2 shadow-lg flex items-center justify-center hover:scale-110 active:scale-90 transition-transform"
        style={{ backgroundColor: theme.accent, borderColor: theme.ui, color: theme.ui }}
      >
        <span className="font-bold text-lg leading-none mb-0.5">✕</span>
      </button>

      {/* Theme Debug Button (sv-founder testing) */}
      {debugTheme && (
        <button
          onClick={() => { playSfx('POP'); setShowThemePanel(true); }}
          className="absolute top-4 left-4 z-50 w-10 h-10 rounded-full border-2 shadow-lg flex items-center justify-center hover:scale-110 active:scale-90 transition-transform"
          style={{ backgroundColor: theme.ui, borderColor: theme.accent, color: theme.text }}
          aria-label="Theme"
          title="Theme"
        >
          <Palette size={18} strokeWidth={2.5} />
        </button>
      )}

      {/* Exit Modal */}
      {showExitConfirm && (
        <div className="absolute inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="p-6 rounded-2xl border-4 shadow-2xl w-full max-w-xs text-center" style={{ backgroundColor: theme.ui, borderColor: theme.accent, color: theme.text }}>
             <h3 className="text-xl font-black uppercase mb-4 tracking-wider">Abandon?</h3>
             <div className="flex flex-col gap-3">
               <button onClick={() => setShowExitConfirm(false)} className="w-full py-3 font-bold uppercase rounded-xl shadow-md" style={{ backgroundColor: theme.accent, color: theme.bg }}>Resume</button>
               <button onClick={() => { playSfx('GAME_OVER'); onQuit(); }} className="w-full py-3 border-2 font-bold uppercase rounded-xl" style={{ borderColor: theme.accent, color: theme.text }}>Quit</button>
             </div>
          </div>
        </div>
      )}

      {/* Theme Panel */}
      {debugTheme && showThemePanel && (
        <div className="absolute inset-0 z-[65] bg-black/60 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="w-full max-w-sm rounded-2xl border-4 shadow-2xl p-5" style={{ backgroundColor: theme.ui, borderColor: theme.accent, color: theme.text }}>
            <div className="flex items-center justify-between mb-4">
              <div className="font-black uppercase tracking-widest text-xs opacity-70">Theme</div>
              <button onClick={() => setShowThemePanel(false)} className="w-8 h-8 rounded-full flex items-center justify-center border" style={{ borderColor: theme.accent }}>
                <XIcon size={16} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {debugTheme.themeIds.map((id) => (
                <button
                  key={id}
                  onClick={() => {
                    playSfx('SUCCESS');
                    debugTheme.setThemeId(id);
                  }}
                  className="px-3 py-2 rounded-xl border text-xs font-black uppercase tracking-wide transition-all hover:scale-[1.02] active:scale-[0.98]"
                  style={{
                    borderColor: id === debugTheme.themeId ? theme.accent : 'rgba(0,0,0,0.15)',
                    backgroundColor: id === debugTheme.themeId ? theme.accent : 'rgba(255,255,255,0.6)',
                    color: id === debugTheme.themeId ? theme.bg : theme.text
                  }}
                >
                  {id}
                </button>
              ))}
            </div>
            <div className="mt-4 text-[11px] opacity-70 leading-snug">
              This is a testing panel. Selected theme is saved locally as <code>sv_founder_theme_debug</code>.
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex-none relative z-30 pt-4">
        <StatBar stats={gameState.stats} projectedEffect={projectedEffect} />
      </div>

      {/* Main Card Area */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 relative z-10 pt-2 pb-4">
        <div className="mb-4 w-full max-w-xs text-center min-h-[4rem] flex items-center justify-center">
             <h2 className="text-lg md:text-xl font-serif font-bold leading-snug drop-shadow-sm transition-colors duration-500" style={{ color: theme.text }}>
                "{gameState.currentCard?.text || "..."}"
             </h2>
        </div>

        <div className="w-full flex justify-center items-center">
            {gameState.currentCard && (
            <GameCard 
                key={`${gameState.currentCard.id}-${gameState.turnCount}`}
                card={gameState.currentCard}
                onSwipe={onChoice}
                onHover={(choice) => setProjectedEffect(choice?.effects)}
            />
            )}
        </div>
        
        <div className="absolute bottom-4 opacity-30 text-[10px] font-black tracking-[0.2em] hidden md:block">
            USE ARROW KEYS OR DRAG
        </div>
      </div>

      {/* Footer */}
      <div className="p-4 pb-8 flex justify-between items-center rounded-t-3xl border-t-4 shadow-2xl z-20 transition-colors duration-500"
         style={{ backgroundColor: theme.accent, borderColor: 'black', color: theme.bg }}
      >
         <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-full border-2 border-black flex items-center justify-center overflow-hidden" style={{ backgroundColor: theme.ui }}>
                 <img 
                    src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${role.avatar_prompt}&backgroundColor=transparent`}
                    className="w-8 h-8"
                 />
            </div>
            <div className="flex flex-col">
                <span className="text-[10px] font-black uppercase tracking-widest opacity-60">FOUNDER</span>
                <span className="font-bold text-sm leading-none">{role.name}</span>
            </div>
         </div>

         <div className="text-right">
             <span className="text-[10px] font-black uppercase tracking-widest opacity-60">SURVIVED</span>
             <div className="flex items-baseline justify-end">
                <span className="text-3xl font-mono font-black mr-1" style={{ color: '#FBBF24' }}>{gameState.turnCount}</span>
                <span className="text-xs font-bold">DAYS</span>
             </div>
         </div>
      </div>
    </div>
  );
};
