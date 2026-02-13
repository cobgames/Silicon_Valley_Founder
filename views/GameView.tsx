
import React, { useState, useEffect } from 'react';
import { GameState, Role, Stats, Choice } from '../types';
import { View } from '../hooks/useGameEngine';
import { StatBar } from '../components/StatBar';
import { GameCard } from '../components/GameCard';
import { VFXLayer } from '../components/VFXLayer';
import { playSfx } from '../services/audioManager';
import { ThemeDebugPanel } from '../components/ThemeDebugPanel';
import type { RulesetManifest } from '../domain/creator/packTypes';
import { GameSave } from '../src/components/GameSave';
import { useUserStore } from '../src/stores/userStore';
import { getAssetMapImageSrc } from '../core/assetMap';

interface GameViewProps {
  gameState: GameState;
  role: Role;
  theme: any;
  ruleset?: RulesetManifest;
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
  // 新增：保存/加载功能
  onExportState?: () => any;
  onImportState?: (state: any) => boolean;
  projectId?: string;
}

export const GameView: React.FC<GameViewProps> = ({
    gameState, role, theme, ruleset, prevStats, triggerShake, projectedEffect, setProjectedEffect, onChoice, onQuit, debugTheme,
    onExportState, onImportState, projectId
}) => {
  const { user } = useUserStore();
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const mappedAvatar = projectId ? getAssetMapImageSrc(projectId, role.id, 'avatar') : null;
  const avatarSrc = mappedAvatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${role.avatar_prompt}&backgroundColor=transparent`;

  // 处理加载游戏
  const handleLoadGame = (loadedState: any) => {
    if (onImportState) {
      const success = onImportState(loadedState);
      if (success) {
        playSfx('START');
      } else {
        alert('加载游戏失败，请重试');
      }
    }
  };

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
      <VFXLayer stats={gameState.stats} prevStats={prevStats} triggerShake={triggerShake} ruleset={ruleset} />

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

      {/* 保存/加载按钮 */}
      {user && onExportState && onImportState && projectId && (
        <div className="absolute top-4 left-4 z-50">
          <GameSave
            projectId={projectId}
            gameState={onExportState()}
            onLoad={handleLoadGame}
          />
        </div>
      )}

      {/* Theme Debug Button (sv-founder testing) */}
      <ThemeDebugPanel theme={theme} debugTheme={debugTheme} position="top-left" />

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

      {/* Header */}
      <div className="flex-none relative z-30 pt-4">
        <StatBar stats={gameState.stats} projectedEffect={projectedEffect} ruleset={ruleset} />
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
                projectId={projectId}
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
                    src={avatarSrc}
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
