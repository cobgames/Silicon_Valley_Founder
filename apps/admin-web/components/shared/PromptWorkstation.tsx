import React, { useEffect, useState, useCallback } from 'react';
import { useGenerationStore } from '../../stores/generationStore';
import { ImageGallery } from './ImageGallery';
import { VersionTimeline } from './VersionTimeline';
import { getImageCountsByPromptVersion } from '../../services/adminStorage';
import type { PromptSlot } from '../../types';

interface Props {
  projectId: string;
  assetId: string;
  promptSlot: PromptSlot;
  originalPrompt: string;
  gameStyle: string;
  themeId: string;
  label?: string;
}

export const PromptWorkstation: React.FC<Props> = ({
  projectId,
  assetId,
  promptSlot,
  originalPrompt,
  gameStyle,
  themeId,
  label,
}) => {
  const getSlot = useGenerationStore((s) => s.getSlot);
  const loadSlot = useGenerationStore((s) => s.loadSlot);
  const generatePrompt = useGenerationStore((s) => s.generatePrompt);
  const updateEnhancedPrompt = useGenerationStore((s) => s.updateEnhancedPrompt);
  const generateImage = useGenerationStore((s) => s.generateImage);
  const setActivePromptVersion = useGenerationStore((s) => s.setActivePromptVersion);

  const slot = getSlot(projectId, assetId, promptSlot);

  const [editText, setEditText] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [imgCounts, setImgCounts] = useState<Record<number, number>>({});

  // Load persisted data on mount / when asset changes
  useEffect(() => {
    loadSlot(projectId, assetId, promptSlot);
  }, [projectId, assetId, promptSlot, loadSlot]);

  // Load image counts for timeline when versions change
  useEffect(() => {
    if (slot.promptVersions.length > 0) {
      const vers = slot.promptVersions.map((p) => p.version);
      getImageCountsByPromptVersion(projectId, assetId, promptSlot, vers).then(setImgCounts);
    }
  }, [projectId, assetId, promptSlot, slot.promptVersions.length, slot.imageVersions.length]);

  // Sync edit text when active version changes
  const activePV = slot.promptVersions.find((p) => p.version === slot.activePromptVersion);
  useEffect(() => {
    if (activePV) {
      setEditText(activePV.enhancedPrompt);
      setIsEditing(false);
    }
  }, [activePV?.version, activePV?.enhancedPrompt]);

  const handleGeneratePrompt = useCallback(() => {
    generatePrompt(projectId, assetId, promptSlot, originalPrompt, gameStyle, themeId);
  }, [projectId, assetId, promptSlot, originalPrompt, gameStyle, themeId, generatePrompt]);

  const handleSaveEdit = useCallback(() => {
    if (activePV) {
      updateEnhancedPrompt(projectId, assetId, promptSlot, activePV.version, editText);
      setIsEditing(false);
    }
  }, [projectId, assetId, promptSlot, activePV, editText, updateEnhancedPrompt]);

  const handleGenerateImage = useCallback(() => {
    generateImage(projectId, assetId, promptSlot);
  }, [projectId, assetId, promptSlot, generateImage]);

  return (
    <div className="admin-workstation">
      <div className="admin-workstation-header">
        <span className="admin-workstation-title">
          {label ?? promptSlot} Prompt
        </span>

        {/* Version selector */}
        {slot.promptVersions.length > 1 && (
          <select
            style={{
              background: '#0f1117',
              color: '#cbd5e1',
              border: '1px solid #1e2030',
              borderRadius: 4,
              padding: '2px 6px',
              fontSize: 11,
            }}
            value={slot.activePromptVersion}
            onChange={(e) =>
              setActivePromptVersion(projectId, assetId, promptSlot, Number(e.target.value))
            }
          >
            {slot.promptVersions.map((pv) => (
              <option key={pv.version} value={pv.version}>
                v{pv.version} — {new Date(pv.timestamp).toLocaleString()}
                {pv.isEdited ? ' (edited)' : ''}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Original prompt (read-only) */}
      <div style={{ marginBottom: 10 }}>
        <div style={{ fontSize: 11, color: '#64748b', marginBottom: 4 }}>Original Prompt</div>
        <div className="admin-prompt-box">{originalPrompt}</div>
      </div>

      {/* Enhanced prompt area */}
      {activePV ? (
        <div style={{ marginBottom: 10 }}>
          <div style={{ fontSize: 11, color: '#64748b', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
            Enhanced Prompt (v{activePV.version})
            {activePV.isEdited && <span className="admin-badge yellow">edited</span>}
            <span style={{ marginLeft: 'auto', fontSize: 10, color: '#475569' }}>
              {activePV.model} — {new Date(activePV.timestamp).toLocaleString()}
            </span>
          </div>

          {isEditing ? (
            <div>
              <textarea
                className="admin-textarea"
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                rows={4}
              />
              <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                <button className="admin-btn primary" onClick={handleSaveEdit}>Save</button>
                <button
                  className="admin-btn"
                  onClick={() => {
                    setEditText(activePV.enhancedPrompt);
                    setIsEditing(false);
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div>
              <div className="admin-prompt-box">{activePV.enhancedPrompt}</div>
              {activePV.negativePrompt && (
                <div style={{ marginTop: 6 }}>
                  <div style={{ fontSize: 10, color: '#64748b', marginBottom: 2 }}>Negative Prompt</div>
                  <div className="admin-prompt-box" style={{ maxHeight: 80 }}>
                    {activePV.negativePrompt}
                  </div>
                </div>
              )}
              <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                <button className="admin-btn" onClick={() => setIsEditing(true)}>Edit</button>
                <button
                  className="admin-btn"
                  onClick={handleGeneratePrompt}
                  disabled={slot.promptStatus === 'generating'}
                >
                  {slot.promptStatus === 'generating' ? (
                    <><div className="admin-spinner" /> Regenerating...</>
                  ) : (
                    'Regenerate Prompt'
                  )}
                </button>
                <button
                  className="admin-btn primary"
                  onClick={handleGenerateImage}
                  disabled={slot.imageStatus === 'generating'}
                >
                  {slot.imageStatus === 'generating' ? (
                    <><div className="admin-spinner" /> Generating...</>
                  ) : (
                    'Generate Image'
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div style={{ marginTop: 10 }}>
          <button
            className="admin-btn primary"
            onClick={handleGeneratePrompt}
            disabled={slot.promptStatus === 'generating'}
          >
            {slot.promptStatus === 'generating' ? (
              <><div className="admin-spinner" /> Generating...</>
            ) : (
              'Generate Enhanced Prompt'
            )}
          </button>
        </div>
      )}

      {/* Error display */}
      {slot.error && (
        <div style={{ marginTop: 8, padding: '8px 12px', borderRadius: 6, background: '#450a0a', color: '#f87171', fontSize: 12 }}>
          {slot.error}
        </div>
      )}

      {/* Image gallery */}
      {slot.imageVersions.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <ImageGallery images={slot.imageVersions} promptVersion={slot.activePromptVersion} />
        </div>
      )}

      {/* Version timeline */}
      {slot.promptVersions.length > 1 && (
        <div style={{ marginTop: 16 }}>
          <VersionTimeline
            versions={slot.promptVersions}
            activeVersion={slot.activePromptVersion}
            imageCountByVersion={imgCounts}
            onSelect={(ver) => setActivePromptVersion(projectId, assetId, promptSlot, ver)}
          />
        </div>
      )}
    </div>
  );
};
