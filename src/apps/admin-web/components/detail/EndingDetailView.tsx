import React from 'react';
import type { Ending } from '@domain/engine/gameTypes';
import type { RulesetManifest } from '@domain/creator/packTypes';
import { PromptWorkstation } from '../shared/PromptWorkstation';
import {
  buildEndingStatContextSummary,
  getPromptStatLabels,
} from '../../services/statPromptContext';

interface Props {
  ending: Ending;
  ruleset?: RulesetManifest;
  projectId: string;
  gameStyle: string;
  themeId: string;
}

function endingTypeColor(type: string): string {
  switch (type) {
    case 'GOOD_END':
      return '#34d399';
    case 'LEGENDARY_END':
      return '#fbbf24';
    case 'BAD_END':
      return '#f87171';
    case 'NORMAL_END':
      return '#94a3b8';
    case 'WEIRD_END':
      return '#a78bfa';
    case 'SCIFI_END':
      return '#22d3ee';
    default:
      return '#94a3b8';
  }
}

export const EndingDetailView: React.FC<Props> = ({
  ending,
  ruleset,
  projectId,
  gameStyle,
  themeId,
}) => {
  const statLabels = getPromptStatLabels(ruleset);
  const statContextSummary = buildEndingStatContextSummary(ending, statLabels);

  return (
    <div className="admin-detail-panel">
      <div className="admin-detail-header">
        <h2 style={{ color: endingTypeColor(ending.type) }}>{ending.title}</h2>
        <p>
          <span className="admin-badge" style={{ color: endingTypeColor(ending.type) }}>
            {ending.type}
          </span>
        </p>
      </div>

      {/* Basic info */}
      <div className="admin-section">
        <div className="admin-section-title">Basic Info</div>
        <div className="admin-kv-grid">
          <span className="admin-kv-key">ID</span>
          <span className="admin-kv-val" style={{ fontFamily: 'monospace' }}>
            {ending.id}
          </span>
          <span className="admin-kv-key">Type</span>
          <span className="admin-kv-val" style={{ color: endingTypeColor(ending.type) }}>
            {ending.type}
          </span>
          {ending.source_story && (
            <>
              <span className="admin-kv-key">Source Story</span>
              <span className="admin-kv-val">{ending.source_story}</span>
            </>
          )}
        </div>
      </div>

      {/* Story text */}
      <div className="admin-section">
        <div className="admin-section-title">Story Text</div>
        <div className="admin-prompt-box" style={{ fontFamily: 'inherit', maxHeight: 300 }}>
          {ending.text}
        </div>
      </div>

      {/* Conditions */}
      {ending.condition && Object.keys(ending.condition).length > 0 && (
        <div className="admin-section">
          <div className="admin-section-title">Trigger Conditions</div>
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            {Object.entries(ending.condition)
              .filter(([, v]) => v !== undefined)
              .map(([key, val]) => (
                <span key={key} className="admin-badge yellow">
                  {key}: {Array.isArray(val) ? val.join(', ') : String(val)}
                </span>
              ))}
          </div>
        </div>
      )}

      {/* Image Prompt Workstation */}
      <PromptWorkstation
        projectId={projectId}
        assetId={ending.id}
        promptSlot="image"
        originalPrompt={ending.image_prompt}
        gameStyle={gameStyle}
        themeId={themeId}
        assetType="ending"
        endingType={ending.type}
        assetTitle={ending.title}
        assetNarrative={ending.text}
        statLabels={statLabels}
        statContextSummary={statContextSummary}
        label="Image"
      />
    </div>
  );
};
