
import React, { useState, useEffect } from 'react';
import { ExploreView } from './views/ExploreView';
import { LoungeView } from './views/LoungeView';
import { DreamView } from './views/DreamView';
import { SupplyView } from './views/SupplyView';
import { SpaceView } from './views/SpaceView';
import { ProjectContainer } from './views/ProjectContainer';
import { Navigation } from './components/Navigation';
import { ProjectId } from './core/registry';
import { loadMeta, saveMeta } from './services/storage';
import { MetaData } from './types';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'explore' | 'lounge' | 'dream' | 'supply' | 'space'>('explore');
  const [activeProjectId, setActiveProjectId] = useState<ProjectId | null>(null);
  const [meta, setMeta] = useState<MetaData>(loadMeta());
  const [sparks, setSparks] = useState(420);

  const handleProjectExit = () => {
    setActiveProjectId(null);
  };

  const updateMeta = (updates: Partial<MetaData>) => {
    const newMeta = { ...meta, ...updates };
    setMeta(newMeta);
    saveMeta(newMeta);
  };

  return (
    <div className="h-full w-full max-w-md mx-auto shadow-2xl relative font-sans overflow-hidden flex flex-col bg-[#FDFCF8]">
      {/* Content Area */}
      <main className="flex-1 overflow-hidden relative">
        {activeProjectId ? (
          <ProjectContainer 
            projectId={activeProjectId} 
            onExit={handleProjectExit} 
          />
        ) : (
          <>
            {activeTab === 'explore' && (
              <ExploreView 
                onPlayProject={(id) => setActiveProjectId(id as ProjectId)} 
                meta={meta}
                onUpdateMeta={updateMeta}
              />
            )}
            {activeTab === 'lounge' && <LoungeView />}
            {activeTab === 'dream' && <DreamView />}
            {activeTab === 'supply' && (
              <SupplyView 
                sparks={sparks} 
                setSparks={setSparks} 
                meta={meta} 
                onUpdateMeta={updateMeta} 
              />
            )}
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
