
import React from 'react';
import { View as GameViewType, useGameEngine } from '../../hooks/useGameEngine';
import { MenuView } from '../../views/MenuView';
import { ShopView } from '../../views/ShopView';
import { GameView } from '../../views/GameView';
import { EndingView } from '../../views/EndingView';
import { GraveyardView } from '../../views/GraveyardView';
import type { ResolvedStageTheme } from '../../domain/theme';

interface SVFounderEngineProps {
  onExit: (data: any) => void;
}

/**
 * SVFounderEngine 充当了原有游戏 App.tsx 的角色
 * 但它现在受控于平台容器
 */
export const SVFounderEngine: React.FC<SVFounderEngineProps> = ({ onExit }) => {
  const engine = useGameEngine();

  const handleBackToPlatform = () => {
    onExit({ coins: engine.meta.coins });
  };

  switch (engine.view) {
    case GameViewType.MENU:
      return (
        <MenuView 
          meta={engine.meta}
          role={engine.selectedRole}
          roleIndex={engine.selectedRoleIndex}
          onSelectRole={engine.selectRole}
          onPrepareGame={engine.prepareGame}
          onChangeView={engine.setView}
          // 特别注意：我们将 MenuView 的返回功能改为直接退出引擎
          onExit={handleBackToPlatform}
        />
      );
    case GameViewType.SHOP:
      return (
        <ShopView 
          meta={engine.meta}
          role={engine.selectedRole}
          selectedPerks={engine.selectedPerks}
          activeSeed={engine.activeSeed}
          onTogglePerk={engine.togglePerk}
          onLaunch={engine.launchGame}
          onChangeView={engine.setView}
        />
      );
    case GameViewType.GAME:
      return engine.gameState ? (
        <GameView 
          gameState={engine.gameState}
          role={engine.selectedRole}
          theme={engine.theme as ResolvedStageTheme}
          prevStats={engine.prevStats}
          triggerShake={engine.triggerShake}
          projectedEffect={engine.projectedEffect}
          setProjectedEffect={engine.setProjectedEffect}
          onChoice={engine.handleChoice}
          onQuit={handleBackToPlatform}
          debugTheme={engine.debugTheme}
        />
      ) : null;
    case GameViewType.ENDING:
      return engine.gameState ? (
        <EndingView 
          gameState={engine.gameState}
          role={engine.selectedRole}
          onChangeView={(v) => v === GameViewType.MENU ? handleBackToPlatform() : engine.setView(v)}
        />
      ) : null;
    case GameViewType.GRAVEYARD:
      return (
        <GraveyardView 
          meta={engine.meta}
          onChangeView={engine.setView}
        />
      );
    default:
      return null;
  }
};
