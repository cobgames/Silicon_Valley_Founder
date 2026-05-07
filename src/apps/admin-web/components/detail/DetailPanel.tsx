import React from 'react';
import { useAdminStore, selectCurrentAsset } from '../../stores/adminStore';
import { RoleDetailView } from './RoleDetailView';
import { CardDetailView } from './CardDetailView';
import { EndingDetailView } from './EndingDetailView';
import { StatDetailView } from './StatDetailView';
import { PlatformResourceDetailView } from '../platform/PlatformResourceDetailView';
import {
  resolveProjectDefaultThemeId,
  resolveProjectGameStyle,
} from '../../services/projectStyleProfile';

export const DetailPanel: React.FC = () => {
  const asset = useAdminStore(selectCurrentAsset);
  const selectedProjectId = useAdminStore((s) => s.selectedProjectId);
  const projectData = useAdminStore((s) => s.projectData);
  const setPlatformResources = useAdminStore((s) => s.setPlatformResources);

  if (!asset) {
    return (
      <div className="admin-detail-panel">
        <div className="admin-empty">
          <span>Select an asset to view details</span>
        </div>
      </div>
    );
  }

  if (asset.type === 'platform_resource') {
    return (
      <PlatformResourceDetailView
        resource={asset.data}
        onResourcesChanged={(resources) => setPlatformResources(resources)}
      />
    );
  }

  if (!selectedProjectId) {
    return (
      <div className="admin-detail-panel">
        <div className="admin-empty">
          <span>Select a project to continue</span>
        </div>
      </div>
    );
  }

  const content = projectData[selectedProjectId];
  const ruleset = content?.bundle.ruleset;
  const defaultThemeId = resolveProjectDefaultThemeId(
    selectedProjectId,
    content?.defaultThemeId ?? ruleset?.default_theme_id ?? 'default',
  );
  const gameStyle = resolveProjectGameStyle(selectedProjectId, ruleset);

  switch (asset.type) {
    case 'role':
      return (
        <RoleDetailView
          role={asset.data}
          ruleset={ruleset}
          projectId={selectedProjectId}
          gameStyle={gameStyle}
          themeId={defaultThemeId}
        />
      );
    case 'card':
      return (
        <CardDetailView
          card={asset.data}
          ruleset={ruleset}
          projectId={selectedProjectId}
          gameStyle={gameStyle}
          themeId={defaultThemeId}
        />
      );
    case 'ending':
      return (
        <EndingDetailView
          ending={asset.data}
          ruleset={ruleset}
          projectId={selectedProjectId}
          gameStyle={gameStyle}
          themeId={defaultThemeId}
        />
      );
    case 'stat':
      return (
        <StatDetailView
          stat={asset.data}
          ruleset={ruleset}
          projectId={selectedProjectId}
          gameStyle={gameStyle}
          themeId={defaultThemeId}
        />
      );
  }
};
