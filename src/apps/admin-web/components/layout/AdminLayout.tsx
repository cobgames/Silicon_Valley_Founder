import React, { useEffect, useMemo, useState } from 'react';
import { AdminSidebar } from './AdminSidebar';
import { AssetListPanel } from '../list/AssetListPanel';
import { DetailPanel } from '../detail/DetailPanel';
import { useAdminStore, SYSTEM_ASSETS_PROJECT_ID } from '../../stores/adminStore';
import { getPgcSeriesContent } from '@core/pgcContent';
import { getTextModelName, getImageModelName } from '../../services/adminAIService';
import { AIContentStudio } from '@shared/components/AIContentStudio';
import { PublishGatePanel } from './PublishGatePanel';
import { runPublishGate } from '../../services/publishGate';
import { PublishHistoryPanel } from './PublishHistoryPanel';
import { ModelSettingsPanel } from './ModelSettingsPanel';
import {
  createPublishSnapshot,
  exportPublishSnapshotsJSON,
  importPublishSnapshotsJSON,
  listPublishSnapshots,
  type PublishSnapshot,
} from '../../services/publishSnapshot';
import { getProjectMetricsSummary, type ProjectMetricsSummary } from '../../services/adminMetrics';
import {
  getProjectModelSettings,
  saveProjectModelSettings,
  type ProjectModelSettings,
} from '../../services/modelSettings';
import {
  exportStudioProjectPackageJSON,
  importStudioProjectPackageJSON,
} from '../../services/studioPackage';
import { listProjectAssetMaps, replaceProjectAssetMaps } from '@core/assetMap';
import {
  publishSnapshotToDisk,
  listDiskSnapshots,
  rollbackToCanonical,
  setCurrentDiskSnapshot,
  type DiskSnapshotItem,
} from '../../services/adminPublishApi';
import { loadMeta, saveMeta } from '@shared/services/storage';
import {
  useBulkGenerationStore,
  type BulkRunMode,
  type BulkSelectionMode,
  type BulkTarget,
} from '../../stores/bulkGenerationStore';
import { BulkGenerateDialog } from './BulkGenerateDialog';
import { LOCAL_PROMPT_COMPOSER_MODEL } from '../../services/localPromptComposer';
import { useI18n } from '@shared/i18n/useI18n';
import { LanguageSwitcher } from '@shared/components/LanguageSwitcher';
import { ReviewQueuePanel } from '../community/ReviewQueuePanel';
import { ReportsPanel } from '../community/ReportsPanel';
import { RecoConfigPanel } from '../community/RecoConfigPanel';

type WorkspaceMode = 'studio' | 'assets';

const QUICK_TEXT_MODELS = [
  { value: LOCAL_PROMPT_COMPOSER_MODEL, label: 'local-prompt-composer-v1' },
  { value: 'gemini-2.5-flash', label: 'gemini-2.5-flash' },
  { value: 'gemini-3-flash', label: 'gemini-3-flash' },
  { value: 'gemini-2.5-flash-lite', label: 'gemini-2.5-flash-lite' },
] as const;

const QUICK_IMAGE_MODELS = [
  { value: 'gemini-3-pro-image-preview', label: 'gemini-3-pro-image-preview' },
  { value: 'gemini-2.5-flash-image', label: 'gemini-2.5-flash-image' },
  { value: 'imagen-4.0-generate-001', label: 'imagen-4.0-generate-001' },
] as const;

function isProjectModelSettings(value: unknown): value is ProjectModelSettings {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as { text?: unknown; image?: unknown };
  return Boolean(candidate.text && candidate.image);
}

export const AdminLayout: React.FC = () => {
  const { t, formatNumber } = useI18n();
  const selectedProjectId = useAdminStore((s) => s.selectedProjectId);
  const projectData = useAdminStore((s) => s.projectData);
  const projects = useAdminStore((s) => s.projects);
  const platformResources = useAdminStore((s) => s.platformResources);
  const selectedPlatformGroup = useAdminStore((s) => s.selectedPlatformGroup);
  const selectProject = useAdminStore((s) => s.selectProject);
  const replaceProjectContent = useAdminStore((s) => s.replaceProjectContent);
  const upsertProjectContent = useAdminStore((s) => s.upsertProjectContent);
  const [workspace, setWorkspace] = useState<WorkspaceMode>('studio');
  const [gateOpen, setGateOpen] = useState(false);
  const [gateLoading, setGateLoading] = useState(false);
  const [gateReport, setGateReport] = useState<Awaited<ReturnType<typeof runPublishGate>> | null>(
    null,
  );
  const [historyOpen, setHistoryOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [snapshots, setSnapshots] = useState<PublishSnapshot[]>([]);
  const [diskSnapshots, setDiskSnapshots] = useState<DiskSnapshotItem[]>([]);
  const [currentDiskSnapshotId, setCurrentDiskSnapshotId] = useState<string | null>(null);
  const [coins, setCoins] = useState<number>(() => loadMeta().coins || 0);
  const [modelSettings, setModelSettings] = useState<ProjectModelSettings | null>(null);
  const [metrics, setMetrics] = useState<ProjectMetricsSummary | null>(null);
  const [metricsLoading, setMetricsLoading] = useState(false);
  const [reviewQueueOpen, setReviewQueueOpen] = useState(false);
  const [reportsOpen, setReportsOpen] = useState(false);
  const [recoConfigOpen, setRecoConfigOpen] = useState(false);
  const [bulkDialogTarget, setBulkDialogTarget] = useState<BulkTarget | null>(null);
  const bulkProjectId = useBulkGenerationStore((s) => s.projectId);
  const bulkPhase = useBulkGenerationStore((s) => s.phase);
  const bulkRunning = useBulkGenerationStore((s) => s.running);
  const bulkQueued = useBulkGenerationStore((s) => s.queued);
  const bulkSkipped = useBulkGenerationStore((s) => s.skipped);
  const bulkCompleted = useBulkGenerationStore((s) => s.completed);
  const bulkFailed = useBulkGenerationStore((s) => s.failed);
  const bulkCurrentAssetId = useBulkGenerationStore((s) => s.currentAssetId);
  const bulkCurrentItemPhase = useBulkGenerationStore((s) => s.currentItemPhase);
  const bulkMessage = useBulkGenerationStore((s) => s.message);
  const bulkLastOptions = useBulkGenerationStore((s) => s.lastOptions);
  const bulkStart = useBulkGenerationStore((s) => s.start);
  const bulkCancel = useBulkGenerationStore((s) => s.cancel);
  const bulkReset = useBulkGenerationStore((s) => s.reset);

  const currentProjectTitle = useMemo(() => {
    if (!selectedProjectId) return '';
    return projects.find((p) => p.id === selectedProjectId)?.title || selectedProjectId;
  }, [projects, selectedProjectId]);
  const isSystemProject = selectedProjectId === SYSTEM_ASSETS_PROJECT_ID;
  const isPgcProject = Boolean(selectedProjectId && selectedProjectId !== SYSTEM_ASSETS_PROJECT_ID);
  const studioProjectId = useMemo(() => {
    if (selectedProjectId && selectedProjectId !== SYSTEM_ASSETS_PROJECT_ID) {
      return selectedProjectId;
    }
    const firstPgc = projects.find((project) => project.id !== SYSTEM_ASSETS_PROJECT_ID);
    return firstPgc?.id || 'sv-founder';
  }, [projects, selectedProjectId]);

  const refreshProjectViews = async (projectId: string) => {
    setMetricsLoading(true);
    try {
      setModelSettings(getProjectModelSettings(projectId));
      setSnapshots(listPublishSnapshots(projectId));
      try {
        const disk = await listDiskSnapshots(projectId);
        setDiskSnapshots(disk.snapshots);
        setCurrentDiskSnapshotId(disk.currentSnapshotId);
      } catch (error) {
        console.warn('[AdminLayout] Failed to load disk snapshots:', error);
        setDiskSnapshots([]);
        setCurrentDiskSnapshotId(null);
      }
      const summary = await getProjectMetricsSummary(projectId);
      setMetrics(summary);
    } catch (error) {
      console.error('[AdminLayout] Failed to load project views:', error);
      setMetrics(null);
    } finally {
      setMetricsLoading(false);
    }
  };

  // 切换项目后清空门禁结果，避免复用旧项目状态误发布。
  useEffect(() => {
    setGateReport(null);
    if (selectedProjectId && selectedProjectId !== SYSTEM_ASSETS_PROJECT_ID) {
      refreshProjectViews(selectedProjectId);
    } else {
      setModelSettings(null);
      setSnapshots([]);
      setDiskSnapshots([]);
      setCurrentDiskSnapshotId(null);
      setMetrics(null);
    }
  }, [selectedProjectId]);

  useEffect(() => {
    if (historyOpen && selectedProjectId) {
      refreshDiskSnapshots();
    }
  }, [historyOpen, selectedProjectId]);

  useEffect(() => {
    const syncCoins = () => setCoins(loadMeta().coins || 0);
    window.addEventListener('storage', syncCoins);
    return () => window.removeEventListener('storage', syncCoins);
  }, []);

  useEffect(() => {
    if (selectedProjectId === SYSTEM_ASSETS_PROJECT_ID && workspace === 'studio') {
      setWorkspace('assets');
    }
  }, [selectedProjectId, workspace]);

  const addCoins = (amount: number) => {
    if (amount <= 0) return;
    const meta = loadMeta();
    const nextCoins = Math.max(0, Number(meta.coins || 0) + amount);
    saveMeta({ ...meta, coins: nextCoins });
    setCoins(nextCoins);
  };

  const handleRunGate = async () => {
    if (!selectedProjectId || !projectData[selectedProjectId]) {
      setGateOpen(true);
      setGateReport(null);
      return;
    }
    setGateLoading(true);
    setGateOpen(true);
    try {
      const report = await runPublishGate(selectedProjectId, projectData[selectedProjectId]);
      setGateReport(report);
    } finally {
      setGateLoading(false);
    }
  };

  const handleRollback = (snapshot: PublishSnapshot) => {
    replaceProjectContent(snapshot.projectId, snapshot.content);
    replaceProjectAssetMaps(snapshot.projectId, snapshot.assetMaps || []);
    if (isProjectModelSettings(snapshot.modelSettings)) {
      saveProjectModelSettings(snapshot.projectId, snapshot.modelSettings);
      setModelSettings(getProjectModelSettings(snapshot.projectId));
    }
    setGateReport(snapshot.gateReport);
    setHistoryOpen(false);
    window.alert(
      t(
        'admin.alert.rollbackSnapshot',
        { id: snapshot.id },
        `Rolled back to snapshot ${snapshot.id}.`,
      ),
    );
  };

  const handleExportSnapshots = () => {
    if (!selectedProjectId) return;
    const json = exportPublishSnapshotsJSON(selectedProjectId);
    const blob = new Blob([json], { type: 'application/json' });
    const href = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = href;
    link.download = `publish_snapshots_${selectedProjectId}_${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(href);
  };

  const handleImportSnapshots = async (file: File) => {
    if (!selectedProjectId) return;
    const raw = await file.text();
    const result = importPublishSnapshotsJSON(raw, { projectId: selectedProjectId });
    setSnapshots(listPublishSnapshots(selectedProjectId));
    window.alert(
      t(
        'admin.alert.importSnapshotsResult',
        { imported: result.imported, skipped: result.skipped },
        `Import completed: added ${result.imported}, skipped ${result.skipped}.`,
      ),
    );
  };

  const refreshDiskSnapshots = async () => {
    if (!selectedProjectId) return;
    try {
      const disk = await listDiskSnapshots(selectedProjectId);
      setDiskSnapshots(disk.snapshots);
      setCurrentDiskSnapshotId(disk.currentSnapshotId);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      window.alert(
        t(
          'admin.alert.loadDiskSnapshotsFailed',
          { message },
          `Failed to read disk snapshots: ${message}`,
        ),
      );
    }
  };

  const handleSetDiskCurrent = async (snapshotId: string) => {
    if (!selectedProjectId) return;
    try {
      await setCurrentDiskSnapshot(selectedProjectId, snapshotId);
      await refreshDiskSnapshots();
      window.alert(
        t(
          'admin.alert.setCurrentSnapshotSuccess',
          { snapshotId },
          `Runtime snapshot switched: ${snapshotId}`,
        ),
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      window.alert(
        t(
          'admin.alert.setCurrentSnapshotFailed',
          { message },
          `Failed to switch runtime snapshot: ${message}`,
        ),
      );
    }
  };

  const handleRollbackCanonical = async () => {
    if (!selectedProjectId) return;
    try {
      await rollbackToCanonical(selectedProjectId);
      await refreshDiskSnapshots();
      window.alert(
        t(
          'admin.alert.rollbackCanonicalSuccess',
          { projectId: selectedProjectId },
          `Rolled back to canonical: ${selectedProjectId}`,
        ),
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      window.alert(
        t(
          'admin.alert.rollbackCanonicalFailed',
          { message },
          `Failed to rollback canonical: ${message}`,
        ),
      );
    }
  };

  const handlePublish = () => {
    if (!selectedProjectId || gateReport?.projectId !== selectedProjectId || !gateReport.pass) {
      setGateOpen(true);
      return;
    }
    const content = projectData[selectedProjectId];
    if (!content) return;
    const assetMaps = listProjectAssetMaps(selectedProjectId);

    const snapshot = createPublishSnapshot({
      projectId: selectedProjectId,
      projectTitle: currentProjectTitle || selectedProjectId,
      gateReport,
      content,
      assetMaps,
      modelSettings: (modelSettings ?? undefined) as Record<string, unknown> | undefined,
    });
    setSnapshots(listPublishSnapshots(selectedProjectId));
    publishSnapshotToDisk({
      snapshotId: snapshot.id,
      projectId: selectedProjectId,
      projectTitle: currentProjectTitle || selectedProjectId,
      gateReport,
      content,
      modelSettings: (modelSettings ?? undefined) as Record<string, unknown> | undefined,
      assetMaps,
      syncCanonicalSources: true,
    })
      .then((result) => {
        refreshDiskSnapshots();
        window.alert(
          t(
            'admin.alert.publishSuccess',
            {
              snapshotId: snapshot.id,
              diskSnapshotId: result.snapshotId,
              manifestPath: result.manifestPath,
              canonicalRoot: result.canonicalRoot,
            },
            `Published.\nSnapshot: ${snapshot.id}\nDisk Snapshot: ${result.snapshotId}\nmanifest: ${result.manifestPath}\ncanonical: ${result.canonicalRoot}`,
          ),
        );
      })
      .catch((error) => {
        const message = error instanceof Error ? error.message : String(error);
        window.alert(
          t(
            'admin.alert.publishDiskFailed',
            { snapshotId: snapshot.id, message },
            `Saved local snapshot (${snapshot.id}), but disk publish failed: ${message}`,
          ),
        );
      });
  };

  const handleExportProjectPackage = () => {
    if (!isPgcProject || !selectedProjectId) return;
    const content = projectData[selectedProjectId];
    if (!content) return;
    const json = exportStudioProjectPackageJSON(selectedProjectId, content, modelSettings);
    const blob = new Blob([json], { type: 'application/json' });
    const href = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = href;
    link.download = `studio_project_${selectedProjectId}_${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(href);
  };

  const handleImportProjectPackage = async (file: File) => {
    const raw = await file.text();
    const result = importStudioProjectPackageJSON(raw);
    upsertProjectContent(result.projectId, result.content);
    selectProject(result.projectId);
    setWorkspace('assets');
    if (result.renamed) {
      window.alert(
        t(
          'admin.alert.importPackageRenamed',
          { projectId: result.projectId },
          `Imported successfully, renamed to ${result.projectId}.`,
        ),
      );
    } else {
      window.alert(
        t(
          'admin.alert.importPackageSuccess',
          { projectId: result.projectId },
          `Imported successfully: ${result.projectId}.`,
        ),
      );
    }
  };

  const textModelLabel =
    modelSettings?.text.model ||
    (isPgcProject && selectedProjectId ? getTextModelName(selectedProjectId) : getTextModelName());
  const imageModelLabel =
    modelSettings?.image.model ||
    (isPgcProject && selectedProjectId
      ? getImageModelName(selectedProjectId)
      : getImageModelName());
  const failureRate = metrics ? `${(metrics.failureRate * 100).toFixed(1)}%` : '--';
  const avgLatency = metrics ? `${metrics.averageLatencyMs}ms` : '--';
  const p95Latency = metrics ? `${metrics.p95LatencyMs}ms` : '--';
  const totalCost =
    metrics?.totalCost != null ? `${metrics.totalCost.toFixed(2)} ${metrics.currency}` : '--';
  const successRate = metrics ? `${(metrics.successRate * 100).toFixed(1)}%` : '--';
  const billingStatus = metrics?.billingStatus || 'unconfigured';
  const billingStatusLabel =
    billingStatus === 'live'
      ? t(
          'admin.billing.live',
          { source: metrics?.billingSource || 'api' },
          `Billing source: ${metrics?.billingSource || 'api'}`,
        )
      : billingStatus === 'error'
        ? t(
            'admin.billing.error',
            { message: metrics?.billingErrorMessage || 'unknown' },
            `Billing error: ${metrics?.billingErrorMessage || 'unknown'}`,
          )
        : t('admin.billing.unconfigured', undefined, 'Billing not configured');

  const handleSettingsSaved = (settings: ProjectModelSettings) => {
    setModelSettings(settings);
  };

  const handleQuickTextModelChange = (model: string) => {
    if (!selectedProjectId || !modelSettings) return;
    const saved = saveProjectModelSettings(selectedProjectId, {
      ...modelSettings,
      text: {
        ...modelSettings.text,
        provider: model === LOCAL_PROMPT_COMPOSER_MODEL ? modelSettings.text.provider : 'gemini',
        model,
      },
    });
    setModelSettings(saved);
  };

  const handleQuickImageModelChange = (model: string) => {
    if (!selectedProjectId || !modelSettings) return;
    const saved = saveProjectModelSettings(selectedProjectId, {
      ...modelSettings,
      image: {
        ...modelSettings.image,
        provider: 'gemini',
        model,
      },
    });
    setModelSettings(saved);
  };

  const handleStudioProjectRegistered = (studioProjectId: string) => {
    try {
      const content = getPgcSeriesContent(studioProjectId);
      upsertProjectContent(studioProjectId, content);
      window.alert(
        t(
          'admin.alert.studioProjectRegistered',
          { projectId: studioProjectId },
          `Registered project: ${studioProjectId}. You can select it from the top picker and tune assets in Assets workspace.`,
        ),
      );
    } catch (error) {
      console.error('[AdminLayout] Failed to mount studio runtime project into assets:', error);
      window.alert(
        t(
          'admin.alert.studioProjectMountFailed',
          { projectId: studioProjectId },
          `Project registered but failed to mount into Assets: ${studioProjectId}`,
        ),
      );
    }
  };

  const bulkForSelectedProject = Boolean(
    selectedProjectId &&
    (bulkProjectId === selectedProjectId ||
      (selectedProjectId === SYSTEM_ASSETS_PROJECT_ID &&
        String(bulkProjectId || '').startsWith('platform-'))),
  );
  const bulkBlockedByOtherProject = Boolean(
    bulkRunning &&
    bulkProjectId &&
    bulkProjectId !== selectedProjectId &&
    !(
      selectedProjectId === SYSTEM_ASSETS_PROJECT_ID &&
      String(bulkProjectId).startsWith('platform-')
    ),
  );
  const bulkProcessed = bulkCompleted + bulkFailed;
  const bulkProgress =
    bulkQueued > 0 ? Math.min(100, Math.round((bulkProcessed / bulkQueued) * 100)) : 0;
  const bulkPhaseLabelMap: Record<string, string> = {
    idle: t('admin.bulk.phase.idle', undefined, 'Idle'),
    planning: t('admin.bulk.phase.planning', undefined, 'Planning'),
    running: t('admin.bulk.phase.running', undefined, 'Running'),
    completed: t('admin.bulk.phase.completed', undefined, 'Completed'),
    cancelled: t('admin.bulk.phase.cancelled', undefined, 'Cancelled'),
    error: t('admin.bulk.phase.error', undefined, 'Error'),
  };
  const bulkPhaseLabel = bulkPhaseLabelMap[bulkPhase] || bulkPhase;
  const bulkStatusClass =
    bulkPhase === 'error'
      ? 'error'
      : bulkPhase === 'cancelled'
        ? 'cancelled'
        : bulkPhase === 'completed'
          ? 'done'
          : 'running';

  const bulkTargetLabel = (target: BulkTarget): string => {
    switch (target) {
      case 'roles':
        return t('admin.sidebar.roles');
      case 'cards':
        return t('admin.sidebar.cards');
      case 'endings':
        return t('admin.sidebar.endings');
      case 'stats':
        return t('admin.sidebar.stats');
      case 'platform_resources':
        return t('admin.sidebar.platformResources');
    }
  };

  const handleRunBulkGeneration = (options: {
    target: BulkTarget;
    selection: BulkSelectionMode;
    mode: BulkRunMode;
  }) => {
    if (!selectedProjectId) return;
    const isPlatformTarget = options.target === 'platform_resources';
    const content = projectData[selectedProjectId] || projectData[Object.keys(projectData)[0]];
    if (!content) return;
    const runProjectId = isPlatformTarget
      ? `platform-${selectedPlatformGroup || 'lounge'}`
      : selectedProjectId;
    void bulkStart(runProjectId, content, options, {
      platformResources: isPlatformTarget ? platformResources : undefined,
    });
  };

  const openBulkDialog = (target: BulkTarget) => {
    setBulkDialogTarget(target);
  };

  return (
    <div className="admin-layout">
      {/* Top bar */}
      <div className="admin-topbar">
        <div className="admin-topbar-main">
          <span className="admin-topbar-title">{t('admin.title')}</span>
          <div className="admin-topbar-controls">
            <LanguageSwitcher compact />
            <div className="admin-workspace-switch">
              <button
                className={`admin-workspace-btn ${workspace === 'studio' ? 'active' : ''}`}
                onClick={() => setWorkspace('studio')}
                disabled={isSystemProject}
                title={
                  isSystemProject
                    ? t(
                        'admin.workspace.systemProjectHint',
                        undefined,
                        'System assets project only supports Assets workspace',
                      )
                    : undefined
                }
              >
                {t('admin.workspace.studio')}
              </button>
              <button
                className={`admin-workspace-btn ${workspace === 'assets' ? 'active' : ''}`}
                onClick={() => setWorkspace('assets')}
              >
                {t('admin.workspace.assets')}
              </button>
            </div>
            <select
              className="admin-project-select"
              value={selectedProjectId || ''}
              onChange={(e) => selectProject(e.target.value)}
            >
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.id === SYSTEM_ASSETS_PROJECT_ID
                    ? t('admin.system.project')
                    : project.title}
                </option>
              ))}
            </select>
            {selectedProjectId && (
              <span className="admin-badge blue" style={{ fontSize: 11 }}>
                {selectedProjectId}
              </span>
            )}
            {isPgcProject && (
              <>
                <button
                  className="admin-btn"
                  onClick={() => setSettingsOpen(true)}
                  disabled={!selectedProjectId}
                >
                  {t('admin.modelSettings')}
                </button>
                <button
                  className="admin-btn"
                  onClick={handleExportProjectPackage}
                  disabled={!selectedProjectId || !projectData[selectedProjectId]}
                >
                  {t('admin.exportPackage')}
                </button>
                <button
                  className="admin-btn"
                  onClick={() => {
                    const input = document.createElement('input');
                    input.type = 'file';
                    input.accept = 'application/json,.json';
                    input.onchange = () => {
                      const file = input.files?.[0];
                      if (file)
                        handleImportProjectPackage(file).catch((error) => {
                          const message = error instanceof Error ? error.message : String(error);
                          window.alert(
                            t('admin.alert.importFailed', { message }, `Import failed: ${message}`),
                          );
                        });
                    };
                    input.click();
                  }}
                >
                  {t('admin.importPackage')}
                </button>
                <button
                  className="admin-btn"
                  onClick={() => setHistoryOpen(true)}
                  disabled={!selectedProjectId}
                >
                  {t('admin.publishHistory')}
                </button>
              </>
            )}
            <button className="admin-btn" onClick={() => setReviewQueueOpen(true)}>
              {t('admin.community.reviewQueue')}
            </button>
            <button className="admin-btn" onClick={() => setReportsOpen(true)}>
              {t('admin.community.reports')}
            </button>
            <button className="admin-btn" onClick={() => setRecoConfigOpen(true)}>
              {t('admin.community.recoConfig')}
            </button>
            {isPgcProject && (
              <>
                <button className="admin-btn" onClick={handleRunGate}>
                  {t('admin.publishGate')}
                </button>
                <button
                  className="admin-btn primary"
                  onClick={handlePublish}
                  disabled={
                    !selectedProjectId ||
                    gateReport?.projectId !== selectedProjectId ||
                    !gateReport.pass
                  }
                  title={
                    gateReport?.projectId === selectedProjectId && gateReport.pass
                      ? t('admin.publish.ready', undefined, 'Gate passed')
                      : t('admin.publish.needGate', undefined, 'Run publish gate first')
                  }
                >
                  {t('admin.publish')}
                </button>
              </>
            )}
            {!isSystemProject && (
              <>
                <button
                  className="admin-btn"
                  onClick={() => openBulkDialog('roles')}
                  disabled={
                    !selectedProjectId ||
                    bulkRunning ||
                    bulkBlockedByOtherProject ||
                    workspace !== 'assets'
                  }
                  title={
                    workspace !== 'assets'
                      ? t('admin.workspace.switchToAssets', undefined, 'Switch to Assets workspace')
                      : bulkBlockedByOtherProject
                        ? t(
                            'admin.bulk.processingProject',
                            { projectId: bulkProjectId || '' },
                            `Processing project ${bulkProjectId}`,
                          )
                        : t(
                            'admin.bulk.rolesHint',
                            undefined,
                            'Bulk generate role avatar/background',
                          )
                  }
                >
                  {t('admin.bulk.roles')}
                </button>
                <button
                  className="admin-btn"
                  onClick={() => openBulkDialog('cards')}
                  disabled={
                    !selectedProjectId ||
                    bulkRunning ||
                    bulkBlockedByOtherProject ||
                    workspace !== 'assets'
                  }
                  title={
                    workspace !== 'assets'
                      ? t('admin.workspace.switchToAssets', undefined, 'Switch to Assets workspace')
                      : bulkBlockedByOtherProject
                        ? t(
                            'admin.bulk.processingProject',
                            { projectId: bulkProjectId || '' },
                            `Processing project ${bulkProjectId}`,
                          )
                        : t('admin.bulk.cardsHint', undefined, 'Bulk generate card assets')
                  }
                >
                  {t('admin.bulk.cards')}
                </button>
                <button
                  className="admin-btn"
                  onClick={() => openBulkDialog('endings')}
                  disabled={
                    !selectedProjectId ||
                    bulkRunning ||
                    bulkBlockedByOtherProject ||
                    workspace !== 'assets'
                  }
                  title={
                    workspace !== 'assets'
                      ? t('admin.workspace.switchToAssets', undefined, 'Switch to Assets workspace')
                      : bulkBlockedByOtherProject
                        ? t(
                            'admin.bulk.processingProject',
                            { projectId: bulkProjectId || '' },
                            `Processing project ${bulkProjectId}`,
                          )
                        : t('admin.bulk.endingsHint', undefined, 'Bulk generate ending assets')
                  }
                >
                  {t('admin.bulk.endings')}
                </button>
                <button
                  className="admin-btn"
                  onClick={() => openBulkDialog('stats')}
                  disabled={
                    !selectedProjectId ||
                    bulkRunning ||
                    bulkBlockedByOtherProject ||
                    workspace !== 'assets'
                  }
                  title={
                    workspace !== 'assets'
                      ? t('admin.workspace.switchToAssets', undefined, 'Switch to Assets workspace')
                      : bulkBlockedByOtherProject
                        ? t(
                            'admin.bulk.processingProject',
                            { projectId: bulkProjectId || '' },
                            `Processing project ${bulkProjectId}`,
                          )
                        : t('admin.bulk.statsHint', undefined, 'Bulk generate stat icons')
                  }
                >
                  {t('admin.bulk.stats')}
                </button>
              </>
            )}
            <button
              className="admin-btn"
              onClick={() => openBulkDialog('platform_resources')}
              disabled={
                !selectedProjectId || !isSystemProject || bulkRunning || workspace !== 'assets'
              }
              title={
                workspace !== 'assets'
                  ? t('admin.workspace.switchToAssets', undefined, 'Switch to Assets workspace')
                  : t(
                      'admin.bulk.platformResourcesHint',
                      undefined,
                      'Bulk generate platform assets',
                    )
              }
            >
              {t('admin.bulk.platformResources')}
            </button>
            <span className="admin-badge yellow">
              {t('admin.coins')}: {formatNumber(coins)}
            </span>
            <button className="admin-btn" onClick={() => addCoins(100)}>
              {t('admin.add100')}
            </button>
            <button className="admin-btn" onClick={() => addCoins(1000)}>
              {t('admin.add1000')}
            </button>
          </div>
        </div>
        <div className="admin-topbar-meta">
          <label className="admin-inline-model">
            <span className="admin-topbar-model">Text:</span>
            <select
              className="admin-inline-model-select"
              value={textModelLabel}
              onChange={(e) => handleQuickTextModelChange(e.target.value)}
              disabled={!isPgcProject || !selectedProjectId || !modelSettings}
            >
              {QUICK_TEXT_MODELS.map((item) => (
                <option value={item.value} key={item.value}>
                  {item.label}
                </option>
              ))}
              {!QUICK_TEXT_MODELS.some((item) => item.value === textModelLabel) && (
                <option value={textModelLabel}>{textModelLabel}</option>
              )}
            </select>
          </label>
          <label className="admin-inline-model">
            <span className="admin-topbar-model">Image:</span>
            <select
              className="admin-inline-model-select"
              value={imageModelLabel}
              onChange={(e) => handleQuickImageModelChange(e.target.value)}
              disabled={!isPgcProject || !selectedProjectId || !modelSettings}
            >
              {QUICK_IMAGE_MODELS.map((item) => (
                <option value={item.value} key={item.value}>
                  {item.label}
                </option>
              ))}
              {!QUICK_IMAGE_MODELS.some((item) => item.value === imageModelLabel) && (
                <option value={imageModelLabel}>{imageModelLabel}</option>
              )}
            </select>
          </label>
          <div className="admin-top-metrics">
            <div className="admin-metric-card">
              <span className="admin-metric-label">
                {t('admin.metric.failureRate', undefined, 'Failure Rate')}
              </span>
              <span className="admin-metric-value">{failureRate}</span>
            </div>
            <div className="admin-metric-card">
              <span className="admin-metric-label">
                {t('admin.metric.avgLatency', undefined, 'Avg Latency')}
              </span>
              <span className="admin-metric-value">{avgLatency}</span>
            </div>
            <div className="admin-metric-card">
              <span className="admin-metric-label">
                {t('admin.metric.p95Latency', undefined, 'P95 Latency')}
              </span>
              <span className="admin-metric-value">{p95Latency}</span>
            </div>
            <div className="admin-metric-card">
              <span className="admin-metric-label">
                {t('admin.metric.totalCost', undefined, 'Total Cost')}
              </span>
              <span className="admin-metric-value">{totalCost}</span>
            </div>
            <div className="admin-metric-card">
              <span className="admin-metric-label">
                {t('admin.metric.successRate', undefined, 'Success Rate')}
              </span>
              <span className="admin-metric-value">{successRate}</span>
            </div>
            <span
              className={`admin-badge ${billingStatus === 'live' ? 'green' : billingStatus === 'error' ? 'red' : 'yellow'}`}
            >
              {billingStatusLabel}
            </span>
            {metricsLoading && <span className="admin-badge">{t('common.loading')}</span>}
          </div>
        </div>
        {bulkForSelectedProject && bulkPhase !== 'idle' && (
          <div className={`admin-bulk-progress ${bulkStatusClass}`}>
            <div className="admin-bulk-progress-head">
              <span className="admin-badge blue">
                {t('admin.bulk.materials', undefined, 'Bulk Assets')}
              </span>
              <span>
                {t('admin.bulk.status', undefined, 'Status')}: {bulkPhaseLabel}
              </span>
              <span>
                {t('admin.bulk.progress', undefined, 'Progress')}: {bulkProcessed}/{bulkQueued}
              </span>
              <span>
                {t(
                  'admin.bulk.resultSummary',
                  { success: bulkCompleted, failed: bulkFailed, skipped: bulkSkipped },
                  `Success ${bulkCompleted} / Failed ${bulkFailed} / Skipped ${bulkSkipped}`,
                )}
              </span>
              {bulkLastOptions && (
                <span>
                  {t('admin.bulk.strategy', undefined, 'Strategy')}:{' '}
                  {bulkTargetLabel(bulkLastOptions.target)} /{' '}
                  {bulkLastOptions.selection === 'all'
                    ? t('admin.bulk.selection.all', undefined, 'All')
                    : t('admin.bulk.selection.inactive', undefined, 'Inactive only')}{' '}
                  /{' '}
                  {bulkLastOptions.mode === 'batch'
                    ? 'Batch'
                    : t('admin.bulk.mode.online', undefined, 'Online')}
                </span>
              )}
              {bulkCurrentAssetId && (
                <span>
                  {t('admin.bulk.current', undefined, 'Current')}: {bulkCurrentAssetId}
                  {bulkCurrentItemPhase ? ` (${bulkCurrentItemPhase})` : ''}
                </span>
              )}
              {bulkRunning ? (
                <button className="admin-btn" onClick={bulkCancel}>
                  {t('common.cancel')}
                </button>
              ) : (
                <button className="admin-btn" onClick={bulkReset}>
                  {t('admin.bulk.clearRecords', undefined, 'Clear Records')}
                </button>
              )}
            </div>
            <div className="admin-bulk-progress-track">
              <div className="admin-bulk-progress-fill" style={{ width: `${bulkProgress}%` }} />
            </div>
            <div className="admin-bulk-progress-msg">{bulkMessage}</div>
          </div>
        )}
      </div>

      {workspace === 'studio' ? (
        <div className="admin-studio-host">
          <AIContentStudio
            projectId={studioProjectId}
            embedded
            showHeader={false}
            onProjectRegistered={handleStudioProjectRegistered}
          />
        </div>
      ) : (
        <>
          <AdminSidebar />
          <AssetListPanel />
          <DetailPanel />
        </>
      )}

      <PublishGatePanel
        open={gateOpen}
        loading={gateLoading}
        report={gateReport}
        onClose={() => setGateOpen(false)}
        onRefresh={handleRunGate}
        projectTitle={currentProjectTitle}
      />
      <PublishHistoryPanel
        open={historyOpen}
        projectTitle={currentProjectTitle}
        snapshots={snapshots}
        currentDiskSnapshotId={currentDiskSnapshotId}
        diskSnapshots={diskSnapshots}
        onClose={() => setHistoryOpen(false)}
        onRollback={handleRollback}
        onExport={handleExportSnapshots}
        onImport={handleImportSnapshots}
        onSetDiskCurrent={handleSetDiskCurrent}
        onRollbackCanonical={handleRollbackCanonical}
        onRefreshDiskSnapshots={refreshDiskSnapshots}
      />
      <BulkGenerateDialog
        open={bulkDialogTarget !== null}
        target={bulkDialogTarget}
        onClose={() => setBulkDialogTarget(null)}
        onConfirm={(options) => {
          setBulkDialogTarget(null);
          handleRunBulkGeneration(options);
        }}
      />
      <ModelSettingsPanel
        open={settingsOpen}
        projectId={selectedProjectId}
        onClose={() => setSettingsOpen(false)}
        onSaved={handleSettingsSaved}
      />
      <ReviewQueuePanel open={reviewQueueOpen} onClose={() => setReviewQueueOpen(false)} />
      <ReportsPanel open={reportsOpen} onClose={() => setReportsOpen(false)} />
      <RecoConfigPanel open={recoConfigOpen} onClose={() => setRecoConfigOpen(false)} />
    </div>
  );
};
