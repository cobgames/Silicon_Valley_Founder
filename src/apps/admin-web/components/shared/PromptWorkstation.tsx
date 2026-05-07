import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useGenerationStore } from '../../stores/generationStore';
import { ImageGallery } from './ImageGallery';
import { VersionTimeline } from './VersionTimeline';
import { getImageCountsByPromptVersion } from '../../services/adminStorage';
import type { PromptSlot, ImageVersion } from '../../types';
import type { StatKey } from '@domain/engine/gameTypes';
import { clearAssetMap, getAssetMap, setFinalAssetMap, setGeneratedAssetMap } from '@core/assetMap';
import {
  finalizeGeneratedImage,
  getSlotFinalizeSpec,
  type FinalizeSpec,
} from '../../services/assetFinalizer';
import {
  getAdminApiInfo,
  revealPathInFinder,
  saveGeneratedFinalToDisk,
} from '../../services/adminPublishApi';
import { useI18n } from '@shared/i18n/useI18n';

interface Props {
  projectId: string;
  assetId: string;
  promptSlot: PromptSlot;
  originalPrompt: string;
  gameStyle: string;
  themeId: string;
  assetType?: 'role' | 'card' | 'ending' | 'stat';
  assetCategory?: string;
  endingType?: string;
  statKey?: StatKey;
  assetTitle?: string;
  assetNarrative?: string;
  leftChoiceText?: string;
  rightChoiceText?: string;
  statLabels?: Partial<Record<StatKey, string>>;
  statContextSummary?: string;
  label?: string;
  assetScope?: 'project' | 'platform';
  resourceGroup?: string;
  resourceId?: string;
  platformFinalizeSpecOverride?: Partial<FinalizeSpec>;
  platformPostProcessOverride?: FinalizePostProcess;
  onFinalizedAsset?: (payload: {
    relativePath: string;
    absolutePath?: string;
    promptVersion: number;
    imageIndex: number;
    mimeType: string;
  }) => void;
  onMappedAsset?: (payload: {
    source: 'generated' | 'final';
    relativePath: string;
    absolutePath?: string;
    promptVersion: number;
    imageIndex: number;
    mimeType: string;
  }) => void | Promise<void>;
}

const EMPTY_SLOT_STATE = {
  promptVersions: [],
  activePromptVersion: 0,
  imageVersions: [],
  promptStatus: 'idle' as const,
  imageStatus: 'idle' as const,
  error: null as string | null,
};

type FinalizePostProcess = NonNullable<Parameters<typeof finalizeGeneratedImage>[0]['postProcess']>;

export const PromptWorkstation: React.FC<Props> = ({
  projectId,
  assetId,
  promptSlot,
  originalPrompt,
  gameStyle,
  themeId,
  assetType,
  assetCategory,
  endingType,
  statKey,
  assetTitle,
  assetNarrative,
  leftChoiceText,
  rightChoiceText,
  statLabels,
  statContextSummary,
  label,
  assetScope = 'project',
  resourceGroup,
  resourceId,
  platformFinalizeSpecOverride,
  platformPostProcessOverride,
  onFinalizedAsset,
  onMappedAsset,
}) => {
  const { t, formatDateTime } = useI18n();
  const slotKey = `${projectId}:${assetId}:${promptSlot}`;
  const slot = useGenerationStore((s) => s.slots[slotKey] ?? EMPTY_SLOT_STATE);
  const loadSlot = useGenerationStore((s) => s.loadSlot);
  const generatePrompt = useGenerationStore((s) => s.generatePrompt);
  const updateEnhancedPrompt = useGenerationStore((s) => s.updateEnhancedPrompt);
  const generateImage = useGenerationStore((s) => s.generateImage);
  const setActivePromptVersion = useGenerationStore((s) => s.setActivePromptVersion);

  const [editText, setEditText] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [imgCounts, setImgCounts] = useState<Record<number, number>>({});
  const [mappedAsset, setMappedAsset] = useState<ReturnType<typeof getAssetMap> | null>(null);
  const [finalizingImageKey, setFinalizingImageKey] = useState<string | null>(null);
  const [assetPipelineError, setAssetPipelineError] = useState<string | null>(null);
  const [imageGenerationStartedAt, setImageGenerationStartedAt] = useState<number | null>(null);
  const [imageGenerationElapsedSec, setImageGenerationElapsedSec] = useState(0);
  const [lastImageSuccessAt, setLastImageSuccessAt] = useState<number | null>(null);
  const [lastImageErrorAt, setLastImageErrorAt] = useState<number | null>(null);
  const [promptGenerationStartedAt, setPromptGenerationStartedAt] = useState<number | null>(null);
  const [promptGenerationElapsedSec, setPromptGenerationElapsedSec] = useState(0);
  const [lastPromptSuccessAt, setLastPromptSuccessAt] = useState<number | null>(null);
  const [lastPromptErrorAt, setLastPromptErrorAt] = useState<number | null>(null);
  const lastSyncedMappedKeyRef = useRef<string>('');
  const resolvedAssetScope: 'project' | 'platform' =
    assetScope === 'platform' ? 'platform' : 'project';
  const finalizeSpec =
    resolvedAssetScope === 'platform' && platformFinalizeSpecOverride
      ? { ...getSlotFinalizeSpec(promptSlot), ...platformFinalizeSpecOverride }
      : getSlotFinalizeSpec(promptSlot);

  const refreshAssetMap = useCallback(() => {
    setMappedAsset(getAssetMap(projectId, assetId, promptSlot));
  }, [projectId, assetId, promptSlot]);

  // Load persisted data on mount / when asset changes
  useEffect(() => {
    loadSlot(projectId, assetId, promptSlot);
  }, [projectId, assetId, promptSlot, loadSlot]);

  useEffect(() => {
    refreshAssetMap();
  }, [refreshAssetMap]);

  useEffect(() => {
    if (!onMappedAsset || !mappedAsset) return;
    if (!(mappedAsset.source === 'generated' || mappedAsset.source === 'final')) return;

    const relativePath =
      mappedAsset.source === 'final' ? mappedAsset.finalPath : mappedAsset.generatedPath;
    if (!relativePath) return;
    const absolutePath =
      mappedAsset.source === 'final'
        ? mappedAsset.finalAbsolutePath
        : mappedAsset.generatedAbsolutePath;
    const mimeType = mappedAsset.mimeType || 'image/png';
    const syncKey = [
      mappedAsset.source,
      relativePath,
      mappedAsset.promptVersion,
      mappedAsset.imageIndex,
    ].join('|');
    if (lastSyncedMappedKeyRef.current === syncKey) return;
    lastSyncedMappedKeyRef.current = syncKey;
    void onMappedAsset({
      source: mappedAsset.source,
      relativePath,
      absolutePath,
      promptVersion: mappedAsset.promptVersion ?? 0,
      imageIndex: mappedAsset.imageIndex ?? 0,
      mimeType,
    });
  }, [mappedAsset, onMappedAsset]);

  useEffect(() => {
    if (slot.imageStatus === 'done') refreshAssetMap();
  }, [slot.imageStatus, refreshAssetMap]);

  useEffect(() => {
    if (slot.imageStatus === 'generating') {
      setImageGenerationStartedAt((prev) => prev ?? Date.now());
      return;
    }
    if (slot.imageStatus === 'done') {
      setLastImageSuccessAt(Date.now());
      setImageGenerationStartedAt(null);
      setImageGenerationElapsedSec(0);
      return;
    }
    if (slot.imageStatus === 'error') {
      setLastImageErrorAt(Date.now());
      setImageGenerationStartedAt(null);
      setImageGenerationElapsedSec(0);
      return;
    }
    setImageGenerationStartedAt(null);
    setImageGenerationElapsedSec(0);
  }, [slot.imageStatus]);

  useEffect(() => {
    if (slot.promptStatus === 'generating') {
      setPromptGenerationStartedAt((prev) => prev ?? Date.now());
      return;
    }
    if (slot.promptStatus === 'done') {
      setLastPromptSuccessAt(Date.now());
      setPromptGenerationStartedAt(null);
      setPromptGenerationElapsedSec(0);
      return;
    }
    if (slot.promptStatus === 'error') {
      setLastPromptErrorAt(Date.now());
      setPromptGenerationStartedAt(null);
      setPromptGenerationElapsedSec(0);
      return;
    }
    setPromptGenerationStartedAt(null);
    setPromptGenerationElapsedSec(0);
  }, [slot.promptStatus]);

  useEffect(() => {
    if (!imageGenerationStartedAt) return;
    const timer = window.setInterval(() => {
      setImageGenerationElapsedSec(
        Math.max(0, Math.floor((Date.now() - imageGenerationStartedAt) / 1000)),
      );
    }, 500);
    return () => window.clearInterval(timer);
  }, [imageGenerationStartedAt]);

  useEffect(() => {
    if (!promptGenerationStartedAt) return;
    const timer = window.setInterval(() => {
      setPromptGenerationElapsedSec(
        Math.max(0, Math.floor((Date.now() - promptGenerationStartedAt) / 1000)),
      );
    }, 500);
    return () => window.clearInterval(timer);
  }, [promptGenerationStartedAt]);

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
    generatePrompt(projectId, assetId, promptSlot, originalPrompt, gameStyle, themeId, {
      assetType,
      assetCategory,
      endingType,
      statKey,
      assetTitle,
      assetNarrative,
      leftChoiceText,
      rightChoiceText,
      statLabels,
      statContextSummary,
    });
  }, [
    projectId,
    assetId,
    promptSlot,
    originalPrompt,
    gameStyle,
    themeId,
    assetType,
    assetCategory,
    endingType,
    statKey,
    assetTitle,
    assetNarrative,
    leftChoiceText,
    rightChoiceText,
    statLabels,
    statContextSummary,
    generatePrompt,
  ]);

  const handleSaveEdit = useCallback(() => {
    if (activePV) {
      updateEnhancedPrompt(projectId, assetId, promptSlot, activePV.version, editText);
      setIsEditing(false);
    }
  }, [projectId, assetId, promptSlot, activePV, editText, updateEnhancedPrompt]);

  const handleGenerateImage = useCallback(() => {
    generateImage(projectId, assetId, promptSlot, {
      scope: resolvedAssetScope,
      resourceGroup,
      resourceId: resourceId || assetId,
    });
  }, [
    projectId,
    assetId,
    promptSlot,
    generateImage,
    resolvedAssetScope,
    resourceGroup,
    resourceId,
  ]);

  const handleUseGeneratedAsset = useCallback(
    (image: ImageVersion) => {
      setAssetPipelineError(null);
      setGeneratedAssetMap({
        projectId,
        assetId,
        slot: promptSlot,
        promptVersion: image.promptVersion,
        imageIndex: image.imageIndex,
        imageBase64: image.imageBase64,
        generatedPath: image.originalPath,
        generatedAbsolutePath: image.originalAbsolutePath,
        mimeType: image.mimeType || 'image/png',
      });
      refreshAssetMap();
    },
    [projectId, assetId, promptSlot, refreshAssetMap],
  );

  const handleFinalizeGeneratedAsset = useCallback(
    async (image: ImageVersion) => {
      const imageKey = `${image.promptVersion}.${image.imageIndex}`;
      setFinalizingImageKey(imageKey);
      setAssetPipelineError(null);
      try {
        const finalized = await finalizeGeneratedImage({
          projectId,
          assetId,
          slot: promptSlot,
          promptVersion: image.promptVersion,
          imageIndex: image.imageIndex,
          imageBase64: image.imageBase64,
          sourceMimeType: image.mimeType || 'image/png',
          spec: resolvedAssetScope === 'platform' ? platformFinalizeSpecOverride : undefined,
          postProcess: resolvedAssetScope === 'platform' ? platformPostProcessOverride : undefined,
        });
        let persisted: {
          relativePath: string;
          absolutePath?: string;
        } = {
          relativePath: finalized.outputPath,
        };
        try {
          const diskSaved = await saveGeneratedFinalToDisk({
            projectId,
            assetId,
            slot: promptSlot,
            promptVersion: finalized.promptVersion,
            imageIndex: finalized.imageIndex,
            base64: finalized.outputBase64,
            mimeType: finalized.outputMimeType,
            width: finalized.width,
            height: finalized.height,
            scope: resolvedAssetScope,
            resourceGroup,
            resourceId: resourceId || assetId,
          });
          persisted = {
            relativePath: diskSaved.relativePath,
            absolutePath: diskSaved.absolutePath,
          };
        } catch (saveError) {
          const detail = saveError instanceof Error ? saveError.message : String(saveError);
          setAssetPipelineError(`Finalize 已生效（使用内存映射），但写盘失败：${detail}`);
        }
        setFinalAssetMap({
          projectId,
          assetId,
          slot: promptSlot,
          promptVersion: finalized.promptVersion,
          imageIndex: finalized.imageIndex,
          finalPath: persisted.relativePath,
          finalAbsolutePath: persisted.absolutePath,
          finalBase64: finalized.outputBase64,
          mimeType: finalized.outputMimeType,
          finalWidth: finalized.width,
          finalHeight: finalized.height,
          finalFormat: finalized.format,
        });
        refreshAssetMap();
        if (onFinalizedAsset) {
          onFinalizedAsset({
            relativePath: persisted.relativePath,
            absolutePath: persisted.absolutePath,
            promptVersion: finalized.promptVersion,
            imageIndex: finalized.imageIndex,
            mimeType: finalized.outputMimeType,
          });
        }
      } catch (error) {
        const detail = error instanceof Error ? error.message : 'Finalize 失败。';
        const base = getAdminApiInfo().baseUrl;
        setAssetPipelineError(`${detail}（请确认 admin-api 已启动：${base}）`);
      } finally {
        setFinalizingImageKey(null);
      }
    },
    [
      projectId,
      assetId,
      promptSlot,
      refreshAssetMap,
      resolvedAssetScope,
      resourceGroup,
      resourceId,
      onFinalizedAsset,
      platformFinalizeSpecOverride,
      platformPostProcessOverride,
    ],
  );

  const handleClearMap = useCallback(() => {
    setAssetPipelineError(null);
    clearAssetMap(projectId, assetId, promptSlot);
    refreshAssetMap();
  }, [projectId, assetId, promptSlot, refreshAssetMap]);

  const inferMimeTypeFromBase64 = useCallback((base64: string): string => {
    const head = String(base64 || '').slice(0, 20);
    if (head.startsWith('iVBOR')) return 'image/png';
    if (head.startsWith('/9j/')) return 'image/jpeg';
    if (head.startsWith('UklGR')) return 'image/webp';
    return 'image/png';
  }, []);

  const toFileExt = useCallback((mimeType: string): 'png' | 'jpg' | 'webp' => {
    if (mimeType === 'image/jpeg') return 'jpg';
    if (mimeType === 'image/webp') return 'webp';
    return 'png';
  }, []);

  const downloadBase64Image = useCallback((base64: string, mimeType: string, filename: string) => {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  }, []);

  const mappedImage =
    mappedAsset && (mappedAsset.source === 'generated' || mappedAsset.source === 'final')
      ? slot.imageVersions.find(
          (item) =>
            item.promptVersion === mappedAsset.promptVersion &&
            item.imageIndex === mappedAsset.imageIndex,
        ) || null
      : null;

  const handleOpenMappedPreview = useCallback(() => {
    if (!mappedAsset) return;
    const mime =
      mappedAsset.mimeType ||
      inferMimeTypeFromBase64(mappedAsset.finalBase64 || mappedAsset.imageBase64 || '');
    const base64 =
      mappedAsset.source === 'final' ? mappedAsset.finalBase64 : mappedAsset.imageBase64;
    if (!base64) return;
    const win = window.open('', '_blank');
    if (!win) return;
    win.document.title = `${assetId}.${promptSlot}`;
    win.document.body.style.margin = '0';
    win.document.body.style.background = '#111827';
    win.document.body.innerHTML = `
      <img alt="preview" src="data:${mime};base64,${base64}" style="max-width:100vw;max-height:100vh;display:block;margin:0 auto;" />
    `;
  }, [mappedAsset, inferMimeTypeFromBase64, assetId, promptSlot]);

  const handleRevealMappedPath = useCallback(async () => {
    const pathValue = mappedAsset?.finalAbsolutePath || mappedAsset?.finalPath;
    if (!pathValue) return;
    try {
      await revealPathInFinder(pathValue);
    } catch (error) {
      window.alert(
        error instanceof Error
          ? error.message
          : t('admin.prompt.revealPathFailed', undefined, 'Failed to open path'),
      );
    }
  }, [mappedAsset]);

  const handleRevealOriginalPath = useCallback(async (image: ImageVersion) => {
    const pathValue = image.originalAbsolutePath || image.originalPath;
    if (!pathValue) return;
    try {
      await revealPathInFinder(pathValue);
    } catch (error) {
      window.alert(
        error instanceof Error
          ? error.message
          : t('admin.prompt.revealPathFailed', undefined, 'Failed to open path'),
      );
    }
  }, []);

  const handleCopyMappedPath = useCallback(async () => {
    if (!mappedAsset?.finalPath) return;
    try {
      await navigator.clipboard.writeText(mappedAsset.finalPath);
      window.alert(
        t(
          'admin.prompt.pathCopied',
          { path: mappedAsset.finalPath },
          `Path copied: ${mappedAsset.finalPath}`,
        ),
      );
    } catch {
      window.alert(
        t(
          'admin.prompt.copyFailed',
          { path: mappedAsset.finalPath },
          `Copy failed, copy manually: ${mappedAsset.finalPath}`,
        ),
      );
    }
  }, [mappedAsset]);

  const handleDownloadMappedOriginal = useCallback(() => {
    if (!mappedImage) return;
    const mimeType = inferMimeTypeFromBase64(mappedImage.imageBase64);
    const ext = toFileExt(mimeType);
    const filename = `${projectId}_${assetId}_${promptSlot}_v${mappedImage.promptVersion}.${mappedImage.imageIndex}.${ext}`;
    downloadBase64Image(mappedImage.imageBase64, mimeType, filename);
  }, [
    mappedImage,
    inferMimeTypeFromBase64,
    toFileExt,
    projectId,
    assetId,
    promptSlot,
    downloadBase64Image,
  ]);

  const handleDownloadMappedFinal = useCallback(() => {
    if (!mappedAsset?.finalBase64) return;
    const mimeType = mappedAsset.mimeType || inferMimeTypeFromBase64(mappedAsset.finalBase64);
    const ext = toFileExt(mimeType);
    const filename = `${projectId}_${assetId}_${promptSlot}_v${mappedAsset.promptVersion}.${mappedAsset.imageIndex}_final.${ext}`;
    downloadBase64Image(mappedAsset.finalBase64, mimeType, filename);
  }, [
    mappedAsset,
    inferMimeTypeFromBase64,
    toFileExt,
    projectId,
    assetId,
    promptSlot,
    downloadBase64Image,
  ]);

  const handleDownloadAllCurrentVersion = useCallback(() => {
    if (slot.imageVersions.length === 0) return;
    slot.imageVersions.forEach((image) => {
      const mimeType = inferMimeTypeFromBase64(image.imageBase64);
      const ext = toFileExt(mimeType);
      const filename = `${projectId}_${assetId}_${promptSlot}_v${image.promptVersion}.${image.imageIndex}.${ext}`;
      downloadBase64Image(image.imageBase64, mimeType, filename);
    });
  }, [
    slot.imageVersions,
    inferMimeTypeFromBase64,
    toFileExt,
    projectId,
    assetId,
    promptSlot,
    downloadBase64Image,
  ]);

  return (
    <div className="admin-workstation">
      <div className="admin-workstation-header">
        <span className="admin-workstation-title">
          {label ?? promptSlot} {t('admin.prompt.prompt', undefined, 'Prompt')}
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
                v{pv.version} — {formatDateTime(pv.timestamp)}
                {pv.isEdited ? ` (${t('admin.prompt.edited', undefined, 'edited')})` : ''}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Original prompt (read-only) */}
      <div style={{ marginBottom: 10 }}>
        <div style={{ fontSize: 11, color: '#64748b', marginBottom: 4 }}>
          {t('admin.prompt.originalPrompt', undefined, 'Original Prompt')}
        </div>
        <div className="admin-prompt-box">{originalPrompt}</div>
      </div>

      {/* Enhanced prompt area */}
      {activePV ? (
        <div style={{ marginBottom: 10 }}>
          <div
            style={{
              fontSize: 11,
              color: '#64748b',
              marginBottom: 4,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            {t('admin.prompt.enhancedPrompt', undefined, 'Enhanced Prompt')} (v{activePV.version})
            {activePV.isEdited && (
              <span className="admin-badge yellow">
                {t('admin.prompt.edited', undefined, 'edited')}
              </span>
            )}
            <span style={{ marginLeft: 'auto', fontSize: 10, color: '#475569' }}>
              {activePV.model} — {formatDateTime(activePV.timestamp)}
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
                <button className="admin-btn primary" onClick={handleSaveEdit}>
                  {t('common.save')}
                </button>
                <button
                  className="admin-btn"
                  onClick={() => {
                    setEditText(activePV.enhancedPrompt);
                    setIsEditing(false);
                  }}
                >
                  {t('common.cancel')}
                </button>
              </div>
            </div>
          ) : (
            <div>
              <div className="admin-prompt-box">{activePV.enhancedPrompt}</div>
              {activePV.negativePrompt && (
                <div style={{ marginTop: 6 }}>
                  <div style={{ fontSize: 10, color: '#64748b', marginBottom: 2 }}>
                    {t('admin.prompt.negativePrompt', undefined, 'Negative Prompt')}
                  </div>
                  <div className="admin-prompt-box" style={{ maxHeight: 80 }}>
                    {activePV.negativePrompt}
                  </div>
                </div>
              )}
              <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                <button className="admin-btn" onClick={() => setIsEditing(true)}>
                  {t('admin.prompt.edit', undefined, 'Edit')}
                </button>
                <button
                  className="admin-btn"
                  onClick={handleGeneratePrompt}
                  disabled={slot.promptStatus === 'generating'}
                >
                  {slot.promptStatus === 'generating' ? (
                    <>
                      <div className="admin-spinner" />{' '}
                      {t('admin.prompt.regenerating', undefined, 'Regenerating...')}
                    </>
                  ) : (
                    t('admin.prompt.regeneratePrompt', undefined, 'Regenerate Prompt')
                  )}
                </button>
                <button
                  className="admin-btn primary"
                  onClick={handleGenerateImage}
                  disabled={slot.imageStatus === 'generating'}
                >
                  {slot.imageStatus === 'generating' ? (
                    <>
                      <div className="admin-spinner" />{' '}
                      {t('admin.prompt.generating', undefined, 'Generating...')}
                    </>
                  ) : (
                    t('admin.prompt.generateImage', undefined, 'Generate Image')
                  )}
                </button>
              </div>
              <div className="admin-inline-feedback-wrap">
                {slot.promptStatus === 'generating' && (
                  <div className="admin-inline-feedback info">
                    {t(
                      'admin.prompt.generatingPromptWait',
                      { sec: promptGenerationElapsedSec },
                      `Generating prompt, waited ${promptGenerationElapsedSec}s`,
                    )}
                  </div>
                )}
                {slot.promptStatus === 'done' && lastPromptSuccessAt && (
                  <div className="admin-inline-feedback success">
                    {t(
                      'admin.prompt.promptDoneAt',
                      {
                        time: formatDateTime(lastPromptSuccessAt),
                        version: slot.activePromptVersion,
                      },
                      `Prompt done at ${formatDateTime(lastPromptSuccessAt)} (v${slot.activePromptVersion})`,
                    )}
                  </div>
                )}
                {slot.promptStatus === 'error' && lastPromptErrorAt && (
                  <div className="admin-inline-feedback error">
                    {t(
                      'admin.prompt.promptFailedAt',
                      { time: formatDateTime(lastPromptErrorAt) },
                      `Prompt failed at ${formatDateTime(lastPromptErrorAt)}`,
                    )}
                  </div>
                )}
              </div>
              <div className="admin-inline-feedback-wrap">
                {slot.imageStatus === 'generating' && (
                  <div className="admin-inline-feedback info">
                    {t(
                      'admin.prompt.generatingImageWait',
                      { sec: imageGenerationElapsedSec },
                      `Generating image, waited ${imageGenerationElapsedSec}s`,
                    )}
                  </div>
                )}
                {slot.imageStatus === 'done' && lastImageSuccessAt && (
                  <div className="admin-inline-feedback success">
                    {t(
                      'admin.prompt.imageDoneAt',
                      {
                        time: formatDateTime(lastImageSuccessAt),
                        count: slot.imageVersions.length,
                        version: slot.activePromptVersion,
                      },
                      `Image done at ${formatDateTime(lastImageSuccessAt)}. Saved ${slot.imageVersions.length} originals (v${slot.activePromptVersion})`,
                    )}
                  </div>
                )}
                {slot.imageStatus === 'error' && lastImageErrorAt && (
                  <div className="admin-inline-feedback error">
                    {t(
                      'admin.prompt.imageFailedAt',
                      { time: formatDateTime(lastImageErrorAt) },
                      `Image failed at ${formatDateTime(lastImageErrorAt)}`,
                    )}
                  </div>
                )}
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
              <>
                <div className="admin-spinner" />{' '}
                {t('admin.prompt.generating', undefined, 'Generating...')}
              </>
            ) : (
              t('admin.prompt.generateEnhancedPrompt', undefined, 'Generate Enhanced Prompt')
            )}
          </button>
        </div>
      )}

      {/* Error display */}
      {slot.error && (
        <div
          style={{
            marginTop: 8,
            padding: '8px 12px',
            borderRadius: 6,
            background: '#450a0a',
            color: '#f87171',
            fontSize: 12,
          }}
        >
          {slot.error}
        </div>
      )}

      {/* Image gallery */}
      {slot.imageVersions.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <div style={{ marginBottom: 8, display: 'flex', justifyContent: 'flex-end' }}>
            <button className="admin-btn" onClick={handleDownloadAllCurrentVersion}>
              {t(
                'admin.prompt.downloadAllCurrentVersion',
                undefined,
                'Download all originals of current version',
              )}
            </button>
          </div>
          <ImageGallery
            images={slot.imageVersions}
            promptVersion={slot.activePromptVersion}
            activeImageKey={
              mappedAsset?.source === 'generated' || mappedAsset?.source === 'final'
                ? `${mappedAsset.promptVersion}.${mappedAsset.imageIndex}`
                : null
            }
            onUseAsAsset={handleUseGeneratedAsset}
            onFinalizeAsAsset={handleFinalizeGeneratedAsset}
            finalizingImageKey={finalizingImageKey}
            onRevealImagePath={handleRevealOriginalPath}
          />
        </div>
      )}

      {/* Asset mapping controls */}
      <div style={{ marginTop: 12, borderTop: '1px solid #1e2030', paddingTop: 10 }}>
        <div style={{ fontSize: 11, color: '#64748b', marginBottom: 6 }}>
          {t('admin.prompt.assetMapping', undefined, 'AI Asset Mapping')}
        </div>
        <div style={{ fontSize: 12, color: '#cbd5e1', marginBottom: 6 }}>
          {t('admin.prompt.assetSource', undefined, 'Current asset source')}:
          {mappedAsset ? (
            <span style={{ marginLeft: 6 }}>
              {mappedAsset.source === 'generated'
                ? `Generated v${mappedAsset.promptVersion}.${mappedAsset.imageIndex}`
                : mappedAsset.source === 'final'
                  ? `Final ${mappedAsset.finalWidth || '-'}x${mappedAsset.finalHeight || '-'} (${t('admin.prompt.logicPath', undefined, 'logical path')}: ${mappedAsset.finalPath || '-'})`
                  : t(
                      'admin.prompt.localAssetBlocked',
                      undefined,
                      'Local (non-AI), publish gate may block',
                    )}
            </span>
          ) : (
            <span style={{ marginLeft: 6, color: '#94a3b8' }}>
              {t('admin.prompt.unmapped', undefined, 'Unmapped')}
            </span>
          )}
        </div>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
          <span style={{ fontSize: 12, color: '#94a3b8' }}>
            {t(
              'admin.prompt.useFinalizeHint',
              { width: finalizeSpec.width, height: finalizeSpec.height },
              `\"Use\" links original image directly. \"Finalize\" outputs ${finalizeSpec.width}x${finalizeSpec.height} final asset.`,
            )}
          </span>
          {(mappedAsset?.source === 'generated' || mappedAsset?.source === 'final') && (
            <button className="admin-btn" onClick={handleOpenMappedPreview}>
              Open Preview
            </button>
          )}
          {mappedAsset?.source === 'generated' && mappedImage && (
            <button className="admin-btn" onClick={handleDownloadMappedOriginal}>
              {t('admin.prompt.downloadCurrentOriginal', undefined, 'Download current original')}
            </button>
          )}
          {mappedAsset?.source === 'final' && mappedAsset.finalBase64 && (
            <button className="admin-btn" onClick={handleDownloadMappedFinal}>
              {t('admin.prompt.downloadFinal', undefined, 'Download Final')}
            </button>
          )}
          {mappedAsset?.source === 'final' &&
            (mappedAsset.finalAbsolutePath || mappedAsset.finalPath) && (
              <button className="admin-btn" onClick={handleRevealMappedPath}>
                {t('admin.prompt.openPath', undefined, 'Open Path')}
              </button>
            )}
          {mappedAsset?.source === 'final' && mappedAsset.finalPath && (
            <button className="admin-btn" onClick={handleCopyMappedPath}>
              {t('admin.prompt.copyFinalPath', undefined, 'Copy Final Path')}
            </button>
          )}
          <button className="admin-btn" onClick={handleClearMap}>
            Clear
          </button>
        </div>
        {mappedAsset?.source === 'final' && (
          <div style={{ marginTop: 6, fontSize: 12, color: '#94a3b8' }}>
            {t(
              'admin.prompt.finalPathHint',
              undefined,
              'Hint: /Assets/... is a logical in-project path. Browser runtime will not auto-write disk files. Use \"Download Final\" to save locally.',
            )}
          </div>
        )}
        {assetPipelineError && (
          <div style={{ marginTop: 6, color: '#fda4af', fontSize: 12 }}>{assetPipelineError}</div>
        )}
      </div>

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
