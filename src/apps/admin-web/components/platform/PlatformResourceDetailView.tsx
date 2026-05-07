import React, { useEffect, useMemo, useState } from 'react';
import type { FinalizeSpec } from '../../services/assetFinalizer';
import type { PlatformResourceAsset } from '../../types';
import {
  SYSTEM_ASSET_GROUPS as GROUP_OPTIONS,
  SYSTEM_ASSET_CATEGORIES as CATEGORY_OPTIONS,
} from '../../types';
import { PromptWorkstation } from '../shared/PromptWorkstation';
import { getAssetMap } from '@core/assetMap';
import { useAdminStore } from '../../stores/adminStore';
import {
  mapManifestToAssets,
  normalizePlatformResourceAsset,
  type PlatformResourceManifest,
  patchPlatformResource,
  triggerPlatformResourceRegenerate,
} from '../../services/platformResourceService';

interface PlatformResourceDetailViewProps {
  resource: PlatformResourceAsset;
  onResourcesChanged: (resources: PlatformResourceAsset[]) => void;
}

function normalizeDraft(resource: PlatformResourceAsset): PlatformResourceAsset {
  return normalizePlatformResourceAsset(resource);
}

export const PlatformResourceDetailView: React.FC<PlatformResourceDetailViewProps> = ({
  resource,
  onResourcesChanged,
}) => {
  const [draft, setDraft] = useState<PlatformResourceAsset>(normalizeDraft(resource));
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string>('');
  const resourceRevisionKey = useMemo(
    () =>
      [
        resource.resourceId,
        resource.group,
        resource.categoryId,
        resource.slot,
        resource.status,
        resource.currentAssetPath,
        resource.updatedAt,
        resource.lastReviewedAt,
      ].join('|'),
    [
      resource.resourceId,
      resource.group,
      resource.categoryId,
      resource.slot,
      resource.status,
      resource.currentAssetPath,
      resource.updatedAt,
      resource.lastReviewedAt,
    ],
  );

  useEffect(() => {
    setDraft(normalizeDraft(resource));
    setNotice('');
  }, [resourceRevisionKey]);

  const title = useMemo(
    () => draft.displayName?.['zh-CN'] || draft.displayName?.['en-US'] || draft.resourceId,
    [draft],
  );

  const platformProjectId = `platform-${draft.group || 'lounge'}`;

  const applyManifestToResources = (manifest: PlatformResourceManifest) => {
    const merged = [
      ...useAdminStore.getState().platformResources.filter((item) => item.group !== manifest.group),
      ...mapManifestToAssets(manifest),
    ];
    onResourcesChanged(merged);
  };

  const platformFinalizeSpecOverride = useMemo<Partial<FinalizeSpec>>(() => {
    const nextFormat = draft.spec.format === 'svg' ? 'png' : draft.spec.format;
    return {
      width: Number(draft.spec.width || 1024),
      height: Number(draft.spec.height || 1024),
      fit: draft.spec.fit,
      format: (nextFormat || 'webp') as FinalizeSpec['format'],
      quality: nextFormat === 'png' ? 1 : 0.92,
    };
  }, [draft.spec]);

  const platformPostProcessOverride = useMemo(() => {
    if (draft.alpha.mode === 'forbidden') {
      return {
        removeSolidBg: false,
      };
    }
    const shouldRemove = draft.alpha.mode === 'required' || draft.alpha.removeBg;
    if (!shouldRemove) {
      return {
        removeSolidBg: false,
      };
    }
    return {
      removeSolidBg: true,
      bgColorHex: draft.alpha.chromaKeyColor || undefined,
      tolerance: Number(draft.alpha.tolerance || 58),
      feather: Number(draft.alpha.feather || 28),
      autoDetectFromCorners: Boolean(draft.alpha.autoDetectFromCorners),
    };
  }, [draft.alpha]);

  const labelStyle: React.CSSProperties = {
    fontSize: 12,
    color: '#cbd5e1',
    fontWeight: 600,
    letterSpacing: '0.01em',
  };

  const controlStyle: React.CSSProperties = {
    padding: '9px 10px',
    borderRadius: 10,
    border: '1px solid #2b3751',
    background: '#111827',
    color: '#f1f5f9',
    minHeight: 40,
    boxSizing: 'border-box',
    outline: 'none',
  };

  const textareaStyle: React.CSSProperties = {
    width: '100%',
    padding: 10,
    borderRadius: 10,
    border: '1px solid #2b3751',
    background: '#111827',
    color: '#f1f5f9',
    resize: 'vertical',
    boxSizing: 'border-box',
    outline: 'none',
    lineHeight: 1.5,
  };

  const updateDraft = (patch: Partial<PlatformResourceAsset>) => {
    setDraft((prev) => {
      const next = {
        ...prev,
        ...patch,
      };
      if (patch.promptTemplate || patch.generation?.promptTemplate) {
        const promptTemplate = String(
          patch.promptTemplate || patch.generation?.promptTemplate || '',
        ).trim();
        next.promptTemplate = promptTemplate;
        next.generation = {
          ...prev.generation,
          ...(patch.generation || {}),
          promptTemplate,
        };
      }
      return next;
    });
  };

  const saveResourceMeta = async () => {
    setBusy(true);
    setNotice('');
    try {
      const manifest = await patchPlatformResource({
        group: draft.group,
        resourceId: draft.resourceId,
        patch: {
          group: draft.group,
          categoryId: draft.categoryId,
          slot: draft.slot,
          displayName: draft.displayName,
          localeText: draft.localeText,
          usage: draft.usage,
          spec: draft.spec,
          alpha: draft.alpha,
          qa: draft.qa,
          generation: {
            ...draft.generation,
            promptTemplate: draft.promptTemplate,
          },
          finalize: draft.finalize,
          promptTemplate: draft.promptTemplate,
          fallbackAssetPath: draft.fallbackAssetPath,
          currentAssetPath: draft.currentAssetPath,
          status: draft.status,
          owner: draft.owner,
          reviewer: draft.reviewer,
          lastReviewedAt: draft.lastReviewedAt || Date.now(),
          changeNote: draft.changeNote,
        },
      });
      applyManifestToResources(manifest);
      setNotice('系统资源元数据已保存');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : '保存失败');
    } finally {
      setBusy(false);
    }
  };

  const triggerRegenerate = async () => {
    setBusy(true);
    setNotice('');
    try {
      const manifest = await triggerPlatformResourceRegenerate({
        group: draft.group,
        resourceId: draft.resourceId,
        promptTemplate: draft.promptTemplate,
      });
      applyManifestToResources(manifest);
      setNotice('已登记再生成任务');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : '再生成触发失败');
    } finally {
      setBusy(false);
    }
  };

  const publishCurrentFinal = async () => {
    setBusy(true);
    setNotice('');
    try {
      const mapped = getAssetMap(platformProjectId, draft.resourceId, 'image');
      const finalPath = mapped?.finalPath || mapped?.localPath || mapped?.generatedPath;
      if (!finalPath) {
        throw new Error('未找到可发布的最终图，请先生成并 Finalize。');
      }
      const manifest = await patchPlatformResource({
        group: draft.group,
        resourceId: draft.resourceId,
        patch: {
          currentAssetPath: finalPath,
          status: 'active',
          lastReviewedAt: Date.now(),
        },
      });
      applyManifestToResources(manifest);
      setNotice(`已发布资源路径：${finalPath}`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : '发布失败');
    } finally {
      setBusy(false);
    }
  };

  const applyFinalizedAssetToManifest = async (payload: {
    relativePath: string;
    absolutePath?: string;
    promptVersion: number;
    imageIndex: number;
    mimeType: string;
  }) => {
    const relativePath = String(payload.relativePath || '').trim();
    if (!relativePath || !relativePath.startsWith('/Assets/')) return;
    if (draft.currentAssetPath === relativePath && draft.status === 'active') return;

    try {
      const manifest = await patchPlatformResource({
        group: draft.group,
        resourceId: draft.resourceId,
        patch: {
          currentAssetPath: relativePath,
          status: 'active',
          lastReviewedAt: Date.now(),
        },
      });
      applyManifestToResources(manifest);
      setNotice(`已应用 Final：${relativePath}`);
    } catch (error) {
      console.warn('[PlatformResourceDetailView] failed to apply finalized asset:', error);
      setNotice(error instanceof Error ? error.message : '应用 Final 资源失败');
    }
  };

  return (
    <div className="admin-detail-panel">
      <div className="admin-detail-header">
        <div>
          <div className="admin-detail-title">{title}</div>
          <div className="admin-detail-subtitle">
            {draft.resourceId} · {draft.group} · {draft.categoryId}
          </div>
        </div>
      </div>

      <div
        style={{
          padding: '12px 16px 16px',
          display: 'grid',
          gap: 12,
          border: '1px solid #1e293b',
          borderRadius: 14,
          background: '#0f172a',
          boxShadow: '0 10px 24px rgba(2, 6, 23, 0.38)',
          marginBottom: 16,
        }}
      >
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 8 }}>
          <label style={{ display: 'grid', gap: 6 }}>
            <span style={labelStyle}>Group</span>
            <select
              value={draft.group}
              disabled
              onChange={(event) => updateDraft({ group: event.target.value })}
              style={controlStyle}
            >
              {GROUP_OPTIONS.map((groupId) => (
                <option key={groupId} value={groupId}>
                  {groupId}
                </option>
              ))}
            </select>
          </label>
          <label style={{ display: 'grid', gap: 6 }}>
            <span style={labelStyle}>Category</span>
            <select
              value={draft.categoryId}
              onChange={(event) => updateDraft({ categoryId: event.target.value })}
              style={controlStyle}
            >
              {CATEGORY_OPTIONS.map((categoryId) => (
                <option key={categoryId} value={categoryId}>
                  {categoryId}
                </option>
              ))}
            </select>
          </label>
          <label style={{ display: 'grid', gap: 6 }}>
            <span style={labelStyle}>Slot</span>
            <input
              value={draft.slot}
              onChange={(event) => updateDraft({ slot: event.target.value })}
              style={controlStyle}
            />
          </label>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 8 }}>
          <label style={{ display: 'grid', gap: 6 }}>
            <span style={labelStyle}>Display Name (zh-CN)</span>
            <input
              value={draft.displayName?.['zh-CN'] || ''}
              onChange={(event) =>
                updateDraft({
                  displayName: {
                    ...(draft.displayName || {}),
                    'zh-CN': event.target.value,
                  },
                  localeText: {
                    ...(draft.localeText || {}),
                    'zh-CN': event.target.value,
                  },
                })
              }
              style={controlStyle}
            />
          </label>
          <label style={{ display: 'grid', gap: 6 }}>
            <span style={labelStyle}>Display Name (en-US)</span>
            <input
              value={draft.displayName?.['en-US'] || ''}
              onChange={(event) =>
                updateDraft({
                  displayName: {
                    ...(draft.displayName || {}),
                    'en-US': event.target.value,
                  },
                  localeText: {
                    ...(draft.localeText || {}),
                    'en-US': event.target.value,
                  },
                })
              }
              style={controlStyle}
            />
          </label>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 8 }}>
          <label style={{ display: 'grid', gap: 6 }}>
            <span style={labelStyle}>Usage Surface</span>
            <input
              value={draft.usage.surface}
              onChange={(event) =>
                updateDraft({ usage: { ...draft.usage, surface: event.target.value } })
              }
              style={controlStyle}
            />
          </label>
          <label style={{ display: 'grid', gap: 6 }}>
            <span style={labelStyle}>Usage Component</span>
            <input
              value={draft.usage.component}
              onChange={(event) =>
                updateDraft({ usage: { ...draft.usage, component: event.target.value } })
              }
              style={controlStyle}
            />
          </label>
          <label style={{ display: 'grid', gap: 6 }}>
            <span style={labelStyle}>Usage ZIndex</span>
            <input
              value={draft.usage.zIndexHint ?? ''}
              onChange={(event) =>
                updateDraft({
                  usage: {
                    ...draft.usage,
                    zIndexHint: event.target.value === '' ? undefined : Number(event.target.value),
                  },
                })
              }
              style={controlStyle}
            />
          </label>
        </div>

        <label style={{ display: 'grid', gap: 6 }}>
          <span style={labelStyle}>Usage Description</span>
          <input
            value={draft.usage.description}
            onChange={(event) =>
              updateDraft({ usage: { ...draft.usage, description: event.target.value } })
            }
            style={controlStyle}
          />
        </label>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: 8 }}>
          <label style={{ display: 'grid', gap: 6 }}>
            <span style={labelStyle}>Spec Width</span>
            <input
              value={draft.spec.width}
              onChange={(event) =>
                updateDraft({ spec: { ...draft.spec, width: Number(event.target.value || 0) } })
              }
              style={controlStyle}
            />
          </label>
          <label style={{ display: 'grid', gap: 6 }}>
            <span style={labelStyle}>Spec Height</span>
            <input
              value={draft.spec.height}
              onChange={(event) =>
                updateDraft({ spec: { ...draft.spec, height: Number(event.target.value || 0) } })
              }
              style={controlStyle}
            />
          </label>
          <label style={{ display: 'grid', gap: 6 }}>
            <span style={labelStyle}>Spec Ratio</span>
            <input
              value={draft.spec.aspectRatio}
              onChange={(event) =>
                updateDraft({ spec: { ...draft.spec, aspectRatio: event.target.value } })
              }
              style={controlStyle}
            />
          </label>
          <label style={{ display: 'grid', gap: 6 }}>
            <span style={labelStyle}>Spec Max Bytes</span>
            <input
              value={draft.spec.maxBytes}
              onChange={(event) =>
                updateDraft({ spec: { ...draft.spec, maxBytes: Number(event.target.value || 0) } })
              }
              style={controlStyle}
            />
          </label>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: 8 }}>
          <label style={{ display: 'grid', gap: 6 }}>
            <span style={labelStyle}>Spec Format</span>
            <select
              value={draft.spec.format}
              onChange={(event) =>
                updateDraft({
                  spec: {
                    ...draft.spec,
                    format: event.target.value as PlatformResourceAsset['spec']['format'],
                  },
                })
              }
              style={controlStyle}
            >
              <option value="png">png</option>
              <option value="jpg">jpg</option>
              <option value="webp">webp</option>
              <option value="svg">svg</option>
            </select>
          </label>
          <label style={{ display: 'grid', gap: 6 }}>
            <span style={labelStyle}>Spec Fit</span>
            <select
              value={draft.spec.fit}
              onChange={(event) =>
                updateDraft({
                  spec: {
                    ...draft.spec,
                    fit: event.target.value as PlatformResourceAsset['spec']['fit'],
                  },
                })
              }
              style={controlStyle}
            >
              <option value="contain">contain</option>
              <option value="cover">cover</option>
            </select>
          </label>
          <label style={{ display: 'grid', gap: 6 }}>
            <span style={labelStyle}>Retina</span>
            <input
              value={(draft.spec.retina || []).join(',')}
              onChange={(event) =>
                updateDraft({
                  spec: {
                    ...draft.spec,
                    retina: event.target.value
                      .split(',')
                      .map((item) => Number(item.trim()))
                      .filter((item) => Number.isFinite(item) && item > 0),
                  },
                })
              }
              style={controlStyle}
            />
          </label>
          <label style={{ display: 'grid', gap: 6 }}>
            <span style={labelStyle}>Finalize Preset</span>
            <input
              value={draft.finalize.presetId}
              onChange={(event) => updateDraft({ finalize: { presetId: event.target.value } })}
              style={controlStyle}
            />
          </label>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,minmax(0,1fr))', gap: 8 }}>
          <label style={{ display: 'grid', gap: 6 }}>
            <span style={labelStyle}>Alpha Mode</span>
            <select
              value={draft.alpha.mode}
              onChange={(event) =>
                updateDraft({
                  alpha: {
                    ...draft.alpha,
                    mode: event.target.value as PlatformResourceAsset['alpha']['mode'],
                  },
                })
              }
              style={controlStyle}
            >
              <option value="required">required</option>
              <option value="optional">optional</option>
              <option value="forbidden">forbidden</option>
            </select>
          </label>
          <label style={{ display: 'grid', gap: 6 }}>
            <span style={labelStyle}>Chroma Key</span>
            <input
              value={draft.alpha.chromaKeyColor || ''}
              onChange={(event) =>
                updateDraft({
                  alpha: {
                    ...draft.alpha,
                    chromaKeyColor: event.target.value,
                  },
                })
              }
              style={controlStyle}
            />
          </label>
          <label style={{ display: 'grid', gap: 6 }}>
            <span style={labelStyle}>Remove BG</span>
            <select
              value={draft.alpha.removeBg ? 'true' : 'false'}
              onChange={(event) =>
                updateDraft({
                  alpha: {
                    ...draft.alpha,
                    removeBg: event.target.value === 'true',
                  },
                })
              }
              style={controlStyle}
            >
              <option value="true">true</option>
              <option value="false">false</option>
            </select>
          </label>
          <label style={{ display: 'grid', gap: 6 }}>
            <span style={labelStyle}>Tolerance</span>
            <input
              value={draft.alpha.tolerance}
              onChange={(event) =>
                updateDraft({
                  alpha: { ...draft.alpha, tolerance: Number(event.target.value || 0) },
                })
              }
              style={controlStyle}
            />
          </label>
          <label style={{ display: 'grid', gap: 6 }}>
            <span style={labelStyle}>Feather</span>
            <input
              value={draft.alpha.feather}
              onChange={(event) =>
                updateDraft({ alpha: { ...draft.alpha, feather: Number(event.target.value || 0) } })
              }
              style={controlStyle}
            />
          </label>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: 8 }}>
          <label style={{ display: 'grid', gap: 6 }}>
            <span style={labelStyle}>QA Contrast</span>
            <input
              value={draft.qa.minContrastRatio}
              onChange={(event) =>
                updateDraft({
                  qa: { ...draft.qa, minContrastRatio: Number(event.target.value || 0) },
                })
              }
              style={controlStyle}
            />
          </label>
          <label style={{ display: 'grid', gap: 6 }}>
            <span style={labelStyle}>QA Outline</span>
            <select
              value={draft.qa.outlineRequired ? 'true' : 'false'}
              onChange={(event) =>
                updateDraft({ qa: { ...draft.qa, outlineRequired: event.target.value === 'true' } })
              }
              style={controlStyle}
            >
              <option value="true">true</option>
              <option value="false">false</option>
            </select>
          </label>
          <label style={{ display: 'grid', gap: 6 }}>
            <span style={labelStyle}>QA Safe Padding</span>
            <input
              value={draft.qa.safePaddingPx}
              onChange={(event) =>
                updateDraft({ qa: { ...draft.qa, safePaddingPx: Number(event.target.value || 0) } })
              }
              style={controlStyle}
            />
          </label>
          <label style={{ display: 'grid', gap: 6 }}>
            <span style={labelStyle}>QA No Watermark</span>
            <select
              value={draft.qa.noTextWatermark ? 'true' : 'false'}
              onChange={(event) =>
                updateDraft({ qa: { ...draft.qa, noTextWatermark: event.target.value === 'true' } })
              }
              style={controlStyle}
            >
              <option value="true">true</option>
              <option value="false">false</option>
            </select>
          </label>
        </div>

        <label style={{ display: 'grid', gap: 6 }}>
          <span style={labelStyle}>Prompt Template</span>
          <textarea
            value={draft.promptTemplate}
            onChange={(event) =>
              updateDraft({
                promptTemplate: event.target.value,
                generation: {
                  ...draft.generation,
                  promptTemplate: event.target.value,
                },
              })
            }
            rows={4}
            style={textareaStyle}
          />
        </label>

        <label style={{ display: 'grid', gap: 6 }}>
          <span style={labelStyle}>Negative Prompt</span>
          <textarea
            value={draft.generation.negativePrompt || ''}
            onChange={(event) =>
              updateDraft({
                generation: {
                  ...draft.generation,
                  negativePrompt: event.target.value,
                },
              })
            }
            rows={2}
            style={textareaStyle}
          />
        </label>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: 8 }}>
          <label style={{ display: 'grid', gap: 6 }}>
            <span style={labelStyle}>Style Preset</span>
            <input
              value={draft.generation.stylePreset}
              onChange={(event) =>
                updateDraft({
                  generation: { ...draft.generation, stylePreset: event.target.value },
                })
              }
              style={controlStyle}
            />
          </label>
          <label style={{ display: 'grid', gap: 6 }}>
            <span style={labelStyle}>Owner</span>
            <input
              value={draft.owner}
              onChange={(event) => updateDraft({ owner: event.target.value })}
              style={controlStyle}
            />
          </label>
          <label style={{ display: 'grid', gap: 6 }}>
            <span style={labelStyle}>Reviewer</span>
            <input
              value={draft.reviewer}
              onChange={(event) => updateDraft({ reviewer: event.target.value })}
              style={controlStyle}
            />
          </label>
          <label style={{ display: 'grid', gap: 6 }}>
            <span style={labelStyle}>Status</span>
            <select
              value={draft.status}
              onChange={(event) =>
                updateDraft({ status: event.target.value as PlatformResourceAsset['status'] })
              }
              style={controlStyle}
            >
              <option value="draft">draft</option>
              <option value="pending">pending</option>
              <option value="active">active</option>
              <option value="archived">archived</option>
            </select>
          </label>
        </div>

        <label style={{ display: 'grid', gap: 6 }}>
          <span style={labelStyle}>Change Note</span>
          <input
            value={draft.changeNote || ''}
            onChange={(event) => updateDraft({ changeNote: event.target.value })}
            style={controlStyle}
          />
        </label>

        <label style={{ display: 'grid', gap: 6 }}>
          <span style={labelStyle}>Fallback Asset Path</span>
          <input
            value={draft.fallbackAssetPath || ''}
            onChange={(event) => updateDraft({ fallbackAssetPath: event.target.value })}
            style={controlStyle}
          />
        </label>

        <div style={{ display: 'grid', gap: 6, fontSize: 12, color: '#94a3b8' }}>
          <div>当前资源路径：{draft.currentAssetPath || '未发布'}</div>
          <div>最近审核：{new Date(draft.lastReviewedAt || Date.now()).toLocaleString()}</div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="admin-btn" onClick={saveResourceMeta} disabled={busy}>
            保存元数据
          </button>
          <button className="admin-btn" onClick={triggerRegenerate} disabled={busy}>
            重新生成
          </button>
          <button className="admin-btn primary" onClick={publishCurrentFinal} disabled={busy}>
            发布当前 Final
          </button>
        </div>

        {notice ? (
          <div
            style={{
              fontSize: 12,
              color: '#cbd5e1',
              background: '#1f2937',
              border: '1px solid #334155',
              borderRadius: 10,
              padding: '8px 10px',
            }}
          >
            {notice}
          </div>
        ) : null}
      </div>

      <PromptWorkstation
        projectId={platformProjectId}
        assetId={draft.resourceId}
        promptSlot="image"
        originalPrompt={draft.promptTemplate || title}
        gameStyle="platform_resource"
        themeId={draft.group || 'lounge'}
        assetType="card"
        assetCategory="platform_resource"
        assetTitle={title}
        assetNarrative={draft.displayName?.['en-US'] || draft.displayName?.['zh-CN'] || ''}
        assetScope="platform"
        resourceGroup={draft.group || 'lounge'}
        resourceId={draft.resourceId}
        platformFinalizeSpecOverride={platformFinalizeSpecOverride}
        platformPostProcessOverride={platformPostProcessOverride}
        onFinalizedAsset={applyFinalizedAssetToManifest}
      />
    </div>
  );
};
