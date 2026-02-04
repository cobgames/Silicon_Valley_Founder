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
import { UserInfo } from '../../src/components/UserInfo';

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
      {/* 顶部导航栏 */}
      {!activeProjectId && (
        <header className="sticky top-0 z-50 bg-white/10 backdrop-blur-lg border-b border-white/20">
          <div className="container mx-auto px-4 py-4 flex justify-between items-center">
            <h1 className="text-2xl font-bold text-white">Project Sanctuary</h1>
            <UserInfo />
          </div>
        </header>
      )}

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
