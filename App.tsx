
import React, { useState } from 'react';
import { ExploreView } from './views/ExploreView';
import { LoungeView } from './views/LoungeView';
import { DreamView } from './views/DreamView';
import { SupplyView } from './views/SupplyView';
import { SpaceView } from './views/SpaceView';
import { ProjectContainer } from './views/ProjectContainer';
import { Navigation } from './components/Navigation';
import { ProjectId } from './core/registry';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'explore' | 'lounge' | 'dream' | 'supply' | 'space'>('explore');
  const [activeProjectId, setActiveProjectId] = useState<ProjectId | null>(null);
  const [sparks, setSparks] = useState(420);

  const handleProjectExit = () => {
    setActiveProjectId(null);
    // 这里可以触发平台数据的刷新
  };

  return (
    <div className="h-full w-full max-w-md mx-auto shadow-2xl relative font-sans overflow-hidden flex flex-col bg-[#FDF6E3]">
      {/* Platform Header: Only show when not in a project */}
      {!activeProjectId && (
        <header className="flex-none p-4 flex justify-between items-center bg-[#FDF6E3]/80 backdrop-blur-md z-50">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-[#5D4037] rounded-lg flex items-center justify-center text-[#FDF6E3] font-black italic">S</div>
            <span className="font-black tracking-tight text-[#5D4037]">SANCTUARY</span>
          </div>
          <div className="flex items-center gap-2 bg-white/50 px-3 py-1 rounded-full border border-[#5D4037]/10 shadow-sm">
            <span className="text-sm font-bold text-[#5D4037]">✨ {sparks}</span>
          </div>
        </header>
      )}

      {/* Content Area */}
      <main className="flex-1 overflow-hidden relative">
        {activeProjectId ? (
          <ProjectContainer 
            projectId={activeProjectId} 
            onExit={handleProjectExit} 
          />
        ) : (
          <>
            {activeTab === 'explore' && <ExploreView onPlayProject={(id) => setActiveProjectId(id as ProjectId)} />}
            {activeTab === 'lounge' && <LoungeView />}
            {activeTab === 'dream' && <DreamView />}
            {activeTab === 'supply' && <SupplyView sparks={sparks} setSparks={setSparks} />}
            {activeTab === 'space' && <SpaceView sparks={sparks} />}
          </>
        )}
      </main>

      {/* Navigation: Only show when not in a project */}
      {!activeProjectId && (
        <Navigation activeTab={activeTab} setActiveTab={setActiveTab} />
      )}
    </div>
  );
};

export default App;
