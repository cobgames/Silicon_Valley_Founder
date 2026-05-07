import React from 'react';
import type { RulesetManifest } from '@domain/creator/packTypes';
import type { StatAsset } from '../../types';
import { PromptWorkstation } from '../shared/PromptWorkstation';
import { getPromptStatLabels } from '../../services/statPromptContext';

interface Props {
  stat: StatAsset;
  ruleset?: RulesetManifest;
  projectId: string;
  gameStyle: string;
  themeId: string;
}

export const StatDetailView: React.FC<Props> = ({
  stat,
  ruleset,
  projectId,
  gameStyle,
  themeId,
}) => {
  const statLabels = getPromptStatLabels(ruleset);
  const statContextSummary = `当前生成对象：${stat.label}（${stat.key}）图标。要求与四维体系一致，可用于顶部属性栏小尺寸展示。`;

  return (
    <div className="admin-detail-panel">
      <div className="admin-detail-header">
        <h2>
          {stat.icon || '🧩'} {stat.label}
        </h2>
        <p>{stat.description}</p>
      </div>

      <div className="admin-section">
        <div className="admin-section-title">Basic Info</div>
        <div className="admin-kv-grid">
          <span className="admin-kv-key">Asset ID</span>
          <span className="admin-kv-val" style={{ fontFamily: 'monospace' }}>
            {stat.id}
          </span>
          <span className="admin-kv-key">Stat Key</span>
          <span className="admin-kv-val">{stat.key}</span>
          <span className="admin-kv-key">Usage</span>
          <span className="admin-kv-val">Game StatBar 顶部四维图标（小尺寸高可读）</span>
        </div>
      </div>

      <PromptWorkstation
        projectId={projectId}
        assetId={stat.id}
        promptSlot="image"
        originalPrompt={stat.originalPrompt}
        gameStyle={gameStyle}
        themeId={themeId}
        assetType="stat"
        assetCategory={stat.key}
        assetTitle={stat.label}
        assetNarrative={stat.description}
        statLabels={statLabels}
        statContextSummary={statContextSummary}
        statKey={stat.key}
        label="Stat Icon"
      />
    </div>
  );
};
