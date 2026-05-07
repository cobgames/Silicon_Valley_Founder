import React, { useState, useEffect } from 'react';
import { GameState, Role, Stats, Choice } from '../types';
import { View } from '@shared/hooks/useGameEngine';
import { StatBar } from '@shared/components/StatBar';
import { GameCard } from '@shared/components/GameCard';
import { VFXLayer } from '@shared/components/VFXLayer';
import { playSfx } from '@shared/services/audioManager';
import type { RulesetManifest } from '@domain/creator/packTypes';
import { GameSave } from '@shared/components/GameSave';
import { useUserStore } from '@shared/stores/userStore';
import { getAssetMapImageSrc } from '@core/assetMap';
import { useViewportDensity } from './ui/useViewportDensity';
import { useI18n } from '@shared/i18n/useI18n';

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
  // 新增：保存/加载功能
  onExportState?: () => any;
  onImportState?: (state: any) => boolean;
  projectId?: string;
}

export const GameView: React.FC<GameViewProps> = ({
  gameState,
  role,
  theme,
  ruleset,
  prevStats,
  triggerShake,
  projectedEffect,
  setProjectedEffect,
  onChoice,
  onQuit,
  onExportState,
  onImportState,
  projectId,
}) => {
  const { t } = useI18n();
  const { user } = useUserStore();
  const cloudSaveEnabled = (import.meta.env.VITE_BACKEND_TYPE || 'supabase') !== 'postgres';
  const { isCompact, isUltraCompact } = useViewportDensity();
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const mappedAvatar = projectId ? getAssetMapImageSrc(projectId, role.id, 'avatar') : null;
  const mappedBackground = projectId ? getAssetMapImageSrc(projectId, role.id, 'background') : null;
  const avatarSrc =
    mappedAvatar ||
    `https://api.dicebear.com/7.x/avataaars/svg?seed=${role.avatar_prompt}&backgroundColor=transparent`;

  // 处理加载游戏
  const handleLoadGame = (loadedState: any) => {
    if (onImportState) {
      const success = onImportState(loadedState);
      if (success) {
        playSfx('START');
      } else {
        alert(t('game.loadFailed', undefined, 'Failed to load game, please retry'));
      }
    }
  };

  const cardFrameHeight = isUltraCompact
    ? 'min(43svh, 304px)'
    : isCompact
      ? 'min(50svh, 420px)'
      : 'min(56svh, 520px)';
  const quoteFontSize = isUltraCompact ? 16 : isCompact ? 17 : 20;
  const footerPanelPadding = isUltraCompact ? '0.58rem 0.74rem' : '0.85rem 0.95rem';
  const footerAvatarSize = isUltraCompact ? 38 : 44;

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
      className="flex flex-col h-full min-h-0 relative transition-all duration-1000 ease-in-out overflow-hidden"
      style={{
        backgroundColor: theme.bg,
        color: theme.text,
        ...theme.style,
      }}
    >
      {mappedBackground && (
        <div
          className="absolute inset-0 bg-cover bg-center pointer-events-none"
          style={{ backgroundImage: `url(${mappedBackground})` }}
        />
      )}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundColor: 'rgba(242,247,252,0.08)',
          backdropFilter: 'blur(3px) saturate(0.88)',
          WebkitBackdropFilter: 'blur(3px) saturate(0.88)',
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(16,24,38,0.14) 100%)',
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-[35%] pointer-events-none"
        style={{
          background:
            'linear-gradient(to top, rgba(13,24,42,0.18), rgba(13,24,42,0.02) 72%, rgba(13,24,42,0))',
        }}
      />
      <VFXLayer
        stats={gameState.stats}
        prevStats={prevStats}
        triggerShake={triggerShake}
        ruleset={ruleset}
      />

      {/* Stage Indicator */}
      <div
        className="absolute left-0 right-0 flex justify-center pointer-events-none z-20"
        style={{ top: isUltraCompact ? 6 : 10 }}
      >
        <div
          className="rounded-full border backdrop-blur-sm shadow-[0_8px_18px_rgba(0,0,0,0.12)]"
          style={{
            backgroundColor: 'rgba(250,244,236,0.55)',
            borderColor: 'rgba(255,255,255,0.65)',
            padding: isUltraCompact ? '0.2rem 0.72rem' : '0.26rem 0.98rem',
          }}
        >
          <span
            className="text-[10px] font-black uppercase tracking-[0.2em] opacity-50"
            style={{ color: theme.text }}
          >
            {theme.label}
          </span>
        </div>
      </div>

      {/* Exit Button */}
      <button
        onClick={() => {
          playSfx('POP');
          setShowExitConfirm(true);
        }}
        className="absolute z-50 rounded-full border shadow-[0_8px_24px_rgba(15,23,42,0.16)] flex items-center justify-center hover:scale-105 active:scale-95 transition-transform"
        style={{
          borderColor: 'rgba(255,255,255,0.75)',
          backgroundColor: 'rgba(245,240,232,0.9)',
          color: '#4A433D',
          top: isUltraCompact ? 10 : 14,
          right: isUltraCompact ? 10 : 16,
          width: isUltraCompact ? 42 : 48,
          height: isUltraCompact ? 42 : 48,
        }}
      >
        <span
          className="font-bold leading-none mb-0.5"
          style={{ fontSize: isUltraCompact ? 22 : 24 }}
        >
          ✕
        </span>
      </button>

      {/* 保存/加载按钮 */}
      {cloudSaveEnabled && user && onExportState && onImportState && projectId && (
        <div
          className="absolute z-50"
          style={{ top: isUltraCompact ? 12 : 16, left: isUltraCompact ? 12 : 16 }}
        >
          <GameSave projectId={projectId} gameState={onExportState()} onLoad={handleLoadGame} />
        </div>
      )}

      {/* Exit Modal */}
      {showExitConfirm && (
        <div className="absolute inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-6">
          <div
            className="p-6 rounded-3xl border w-full max-w-xs text-center backdrop-blur-md shadow-[0_24px_54px_rgba(15,23,42,0.35)]"
            style={{
              backgroundColor: 'rgba(229,236,245,0.92)',
              borderColor: 'rgba(255,255,255,0.72)',
              color: '#2B3549',
            }}
          >
            <h3 className="text-xl font-black uppercase mb-4 tracking-wider">
              {t('game.abandon', undefined, 'Abandon?')}
            </h3>
            <div className="flex flex-col gap-3">
              <button
                onClick={() => setShowExitConfirm(false)}
                className="w-full py-3 font-bold uppercase rounded-full shadow-md"
                style={{ backgroundColor: '#111E39', color: '#F3F7FF' }}
              >
                {t('game.resume', undefined, 'Resume')}
              </button>
              <button
                onClick={() => {
                  playSfx('GAME_OVER');
                  onQuit();
                }}
                className="w-full py-3 border font-bold uppercase rounded-full"
                style={{
                  borderColor: '#7E8CA2',
                  color: '#2B3549',
                  backgroundColor: 'rgba(255,255,255,0.6)',
                }}
              >
                {t('game.quit', undefined, 'Quit')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex-none relative z-30">
        <StatBar
          stats={gameState.stats}
          projectedEffect={projectedEffect}
          ruleset={ruleset}
          projectId={projectId}
          compact={isCompact}
          ultraCompact={isUltraCompact}
        />
      </div>

      {/* Main Card Area */}
      <div className="flex-1 min-h-0 flex flex-col items-center justify-center px-3 relative z-20 pt-0.5 pb-1">
        <div className="mb-2 w-full max-w-[360px] text-center min-h-[3.5rem] flex items-center justify-center">
          <h2
            className="rounded-3xl border font-bold leading-snug transition-colors duration-500 backdrop-blur-sm shadow-[0_10px_24px_rgba(15,23,42,0.14)]"
            style={{
              color: '#1F2A44',
              backgroundColor: 'rgba(248,251,255,0.84)',
              borderColor: 'rgba(255,255,255,0.82)',
              padding: isUltraCompact ? '0.52rem 0.9rem' : '0.6rem 1.25rem',
              fontSize: quoteFontSize,
            }}
          >
            "{gameState.currentCard?.text || '...'}"
          </h2>
        </div>

        <div className="w-full flex justify-center items-center flex-1 min-h-0">
          {gameState.currentCard && (
            <div className="w-full" style={{ maxWidth: 352, height: cardFrameHeight }}>
              <GameCard
                key={`${gameState.currentCard.id}-${gameState.turnCount}`}
                card={gameState.currentCard}
                projectId={projectId}
                onSwipe={onChoice}
                onHover={(choice) => setProjectedEffect(choice?.effects)}
                fitContainer
                compact={isCompact}
                ultraCompact={isUltraCompact}
              />
            </div>
          )}
        </div>

        <div className="absolute bottom-2 opacity-45 text-[10px] font-black tracking-[0.15em] hidden md:block text-[#2E3D57]">
          {t('game.controlsHint', undefined, 'USE ARROW KEYS OR DRAG')}
        </div>
      </div>

      {/* Footer */}
      <div
        className="mx-3 mb-3 flex justify-between items-center rounded-[24px] border shadow-[0_14px_30px_rgba(15,23,42,0.22)] z-20 transition-colors duration-500 backdrop-blur-sm"
        style={{
          backgroundColor: 'rgba(228,236,246,0.82)',
          borderColor: 'rgba(255,255,255,0.78)',
          color: '#2E3C53',
          padding: footerPanelPadding,
        }}
      >
        <div className="flex items-center space-x-3">
          <div
            className="rounded-full border flex items-center justify-center overflow-hidden shadow-[0_6px_12px_rgba(15,23,42,0.14)]"
            style={{
              backgroundColor: 'rgba(255,255,255,0.82)',
              borderColor: 'rgba(255,255,255,0.72)',
              width: footerAvatarSize,
              height: footerAvatarSize,
            }}
          >
            <img src={avatarSrc} className="w-full h-full object-cover" />
          </div>
          <div className="flex flex-col">
            <span
              className="font-black uppercase tracking-[0.2em] opacity-70"
              style={{ fontSize: isUltraCompact ? 9 : 10 }}
            >
              {t('game.founder', undefined, 'FOUNDER')}
            </span>
            <span
              className="font-black leading-none"
              style={{ fontSize: isUltraCompact ? 15 : 16 }}
            >
              {role.name}
            </span>
          </div>
        </div>

        <div className="text-right">
          <span
            className="font-black uppercase tracking-[0.2em] opacity-70"
            style={{ fontSize: isUltraCompact ? 9 : 10 }}
          >
            {t('ending.survived', undefined, 'SURVIVED')}
          </span>
          <div className="flex items-baseline justify-end">
            <span
              className="font-black mr-1"
              style={{ color: '#111E39', fontSize: isUltraCompact ? 30 : 34 }}
            >
              {gameState.turnCount}
            </span>
            <span
              className="font-black tracking-[0.08em]"
              style={{ fontSize: isUltraCompact ? 10 : 12 }}
            >
              {t('game.days', undefined, 'DAYS')}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
