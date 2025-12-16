
import React from 'react';
import { useGameEngine, View } from './hooks/useGameEngine';
import { MenuView } from './views/MenuView';
import { ShopView } from './views/ShopView';
import { GameView } from './views/GameView';
import { EndingView } from './views/EndingView';
import { GraveyardView } from './views/GraveyardView';

const App: React.FC = () => {
  const game = useGameEngine();

  // Route Rendering
  const renderCurrentView = () => {
    switch (game.view) {
      case View.MENU:
        return (
          <MenuView 
            meta={game.meta}
            role={game.selectedRole}
            roleIndex={game.selectedRoleIndex}
            onSelectRole={game.selectRole}
            onPrepareGame={game.prepareGame}
            onChangeView={game.setView}
          />
        );
      case View.SHOP:
        return (
          <ShopView 
            meta={game.meta}
            role={game.selectedRole}
            selectedPerks={game.selectedPerks}
            activeSeed={game.activeSeed}
            onTogglePerk={game.togglePerk}
            onLaunch={game.launchGame}
            onChangeView={game.setView}
          />
        );
      case View.GAME:
        if (!game.gameState) return null;
        return (
          <GameView 
             gameState={game.gameState}
             role={game.selectedRole}
             theme={game.theme}
             prevStats={game.prevStats}
             triggerShake={game.triggerShake}
             projectedEffect={game.projectedEffect}
             setProjectedEffect={game.setProjectedEffect}
             onChoice={game.handleChoice}
             onQuit={() => { game.setView(View.MENU); }}
          />
        );
      case View.ENDING:
        if (!game.gameState) return null;
        return (
          <EndingView 
             gameState={game.gameState}
             role={game.selectedRole}
             onChangeView={game.setView}
          />
        );
      case View.GRAVEYARD:
        return (
          <GraveyardView 
            meta={game.meta}
            onChangeView={game.setView}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="h-full w-full max-w-md mx-auto shadow-2xl relative font-sans overflow-hidden">
      {renderCurrentView()}
    </div>
  );
};

export default App;
