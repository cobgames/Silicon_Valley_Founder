import React from 'react';
import type { Role, StatKey } from '@domain/engine/gameTypes';
import type { RulesetManifest } from '@domain/creator/packTypes';
import { PromptWorkstation } from '../shared/PromptWorkstation';
import { buildRoleStatContextSummary, getPromptStatLabels } from '../../services/statPromptContext';

interface Props {
  role: Role;
  ruleset?: RulesetManifest;
  projectId: string;
  gameStyle: string;
  themeId: string;
}

export const RoleDetailView: React.FC<Props> = ({
  role,
  ruleset,
  projectId,
  gameStyle,
  themeId,
}) => {
  const statDisplay = ruleset?.stat_display ?? {};
  const statLabels = getPromptStatLabels(ruleset);
  const statContextSummary = buildRoleStatContextSummary(role, statLabels);

  return (
    <div className="admin-detail-panel">
      <div className="admin-detail-header">
        <h2>
          {role.icon} {role.name}
        </h2>
        <p>{role.description}</p>
      </div>

      {/* Basic info */}
      <div className="admin-section">
        <div className="admin-section-title">Basic Info</div>
        <div className="admin-kv-grid">
          <span className="admin-kv-key">ID</span>
          <span className="admin-kv-val" style={{ fontFamily: 'monospace' }}>
            {role.id}
          </span>
          <span className="admin-kv-key">Price</span>
          <span className="admin-kv-val">{role.price === 0 ? 'Free' : `${role.price} coins`}</span>
          <span className="admin-kv-key">Start Tags</span>
          <span className="admin-kv-val">
            {role.start_tags.length > 0
              ? role.start_tags.map((t) => (
                  <span key={t} className="admin-badge" style={{ marginRight: 4 }}>
                    {t}
                  </span>
                ))
              : '—'}
          </span>
        </div>
      </div>

      {/* Stats */}
      <div className="admin-section">
        <div className="admin-section-title">Starting Stats</div>
        {(Object.entries(role.start_stats) as [StatKey, number][]).map(([key, value]) => {
          const display = statDisplay[key];
          return (
            <div className="admin-stat-bar" key={key} style={{ marginBottom: 6 }}>
              <span style={{ width: 100 }}>
                {display ? `${display.icon} ${display.label}` : key}
              </span>
              <div className="admin-stat-bar-track">
                <div className="admin-stat-bar-fill" style={{ width: `${value}%` }} />
              </div>
              <span style={{ width: 30, textAlign: 'right', fontFamily: 'monospace' }}>
                {value}
              </span>
            </div>
          );
        })}
      </div>

      {/* Avatar Prompt Workstation */}
      <PromptWorkstation
        projectId={projectId}
        assetId={role.id}
        promptSlot="avatar"
        originalPrompt={role.avatar_prompt}
        gameStyle={gameStyle}
        themeId={themeId}
        assetType="role"
        assetTitle={role.name}
        assetNarrative={role.description}
        statLabels={statLabels}
        statContextSummary={statContextSummary}
        label="Avatar"
      />

      {/* Portrait Prompt Workstation */}
      {role.portrait_prompt && (
        <PromptWorkstation
          projectId={projectId}
          assetId={role.id}
          promptSlot="portrait"
          originalPrompt={role.portrait_prompt}
          gameStyle={gameStyle}
          themeId={themeId}
          assetType="role"
          assetTitle={role.name}
          assetNarrative={role.description}
          statLabels={statLabels}
          statContextSummary={statContextSummary}
          label="Portrait"
        />
      )}

      {/* Background Prompt Workstation */}
      {role.background_prompt && (
        <PromptWorkstation
          projectId={projectId}
          assetId={role.id}
          promptSlot="background"
          originalPrompt={role.background_prompt}
          gameStyle={gameStyle}
          themeId={themeId}
          assetType="role"
          assetTitle={role.name}
          assetNarrative={role.description}
          statLabels={statLabels}
          statContextSummary={statContextSummary}
          label="Background"
        />
      )}
    </div>
  );
};
