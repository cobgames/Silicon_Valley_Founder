import React, { useState } from 'react';
import { ExploreView } from '../../views/ExploreView';
import { LoungeView } from '../../views/LoungeView';
import { DreamView } from '../../views/DreamView';
import { SupplyView } from '../../views/SupplyView';
import { SpaceView } from '../../views/SpaceView';
import { ProjectContainer } from '../../views/ProjectContainer';
import { Navigation } from './components/Navigation';
import { ProjectId } from '../../core/registry';
import { loadMeta, saveMeta } from '../../services/storage';
import { MetaData } from '../../types';

export const PlatformRouter: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'explore' | 'lounge' | 'dream' | 'supply' | 'space'>('explore');
  const [activeProjectId, setActiveProjectId] = useState<ProjectId | null>(null);
  const [meta, setMeta] = useState<MetaData>(loadMeta());

  const handleProjectExit = () => {
    setActiveProjectId(null);
  };

  const updateMeta = (updates: Partial<MetaData>) => {
    const newMeta = { ...meta, ...updates };
    setMeta(newMeta);
    saveMeta(newMeta);
  };

  return (
    <>
      <main className="platform-main">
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
                sparks={meta.sparks} 
                meta={meta} 
                onUpdateMeta={updateMeta} 
              />
            )}
            {activeTab === 'space' && <SpaceView sparks={meta.sparks} />}
          </>
        )}
      </main>

      {!activeProjectId && (
        <Navigation activeTab={activeTab} setActiveTab={setActiveTab} />
      )}
    </>
  );
};
