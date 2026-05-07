import React from 'react';
import type { PromptVersion } from '../../types';

interface Props {
  versions: PromptVersion[];
  activeVersion: number;
  imageCountByVersion: Record<number, number>;
  onSelect: (version: number) => void;
}

export const VersionTimeline: React.FC<Props> = ({
  versions,
  activeVersion,
  imageCountByVersion,
  onSelect,
}) => {
  if (versions.length === 0) return null;

  return (
    <div className="admin-section">
      <div className="admin-section-title">Version History</div>
      <div className="admin-timeline">
        {[...versions].reverse().map((pv) => {
          const imgCount = imageCountByVersion[pv.version] ?? 0;
          const isActive = pv.version === activeVersion;
          return (
            <div
              key={pv.version}
              className={`admin-timeline-item${isActive ? ' active' : ''}`}
              onClick={() => onSelect(pv.version)}
            >
              <span className="admin-timeline-version">v{pv.version}</span>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 12, color: '#cbd5e1' }}>{pv.model}</span>
                  {pv.isEdited && <span className="admin-badge yellow">edited</span>}
                  {imgCount > 0 && (
                    <span className="admin-badge blue">
                      {imgCount} img{imgCount > 1 ? 's' : ''}
                    </span>
                  )}
                </div>
                <div className="admin-timeline-meta">{new Date(pv.timestamp).toLocaleString()}</div>
                <div
                  style={{
                    fontSize: 11,
                    color: '#64748b',
                    marginTop: 2,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    maxWidth: 300,
                  }}
                >
                  {pv.enhancedPrompt.slice(0, 80)}...
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
