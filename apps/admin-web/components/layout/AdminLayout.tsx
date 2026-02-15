import React, { useEffect, useMemo, useState } from 'react';
import { AdminSidebar } from './AdminSidebar';
import { AssetListPanel } from '../list/AssetListPanel';
import { DetailPanel } from '../detail/DetailPanel';
import { useAdminStore } from '../../stores/adminStore';
import { getPgcSeriesContent } from '@/core/pgcContent';
import { getTextModelName, getImageModelName } from '../../services/adminAIService';
import { AIContentStudio } from '@/src/components/AIContentStudio';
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
import { listProjectAssetMaps, replaceProjectAssetMaps } from '@/core/assetMap';
import {
  publishSnapshotToDisk,
  listDiskSnapshots,
  rollbackToCanonical,
  setCurrentDiskSnapshot,
  type DiskSnapshotItem,
} from '../../services/adminPublishApi';
import { loadMeta, saveMeta } from '@/services/storage';
import {
  useBulkGenerationStore,
  type BulkRunMode,
  type BulkSelectionMode,
  type BulkTarget,
} from '../../stores/bulkGenerationStore';
import { BulkGenerateDialog } from './BulkGenerateDialog';
import { LOCAL_PROMPT_COMPOSER_MODEL } from '../../services/localPromptComposer';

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
  const selectedProjectId = useAdminStore((s) => s.selectedProjectId);
  const projectData = useAdminStore((s) => s.projectData);
  const projects = useAdminStore((s) => s.projects);
  const selectProject = useAdminStore((s) => s.selectProject);
  const replaceProjectContent = useAdminStore((s) => s.replaceProjectContent);
  const upsertProjectContent = useAdminStore((s) => s.upsertProjectContent);
  const [workspace, setWorkspace] = useState<WorkspaceMode>('studio');
  const [gateOpen, setGateOpen] = useState(false);
  const [gateLoading, setGateLoading] = useState(false);
  const [gateReport, setGateReport] = useState<Awaited<ReturnType<typeof runPublishGate>> | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [snapshots, setSnapshots] = useState<PublishSnapshot[]>([]);
  const [diskSnapshots, setDiskSnapshots] = useState<DiskSnapshotItem[]>([]);
  const [currentDiskSnapshotId, setCurrentDiskSnapshotId] = useState<string | null>(null);
  const [coins, setCoins] = useState<number>(() => loadMeta().coins || 0);
  const [modelSettings, setModelSettings] = useState<ProjectModelSettings | null>(null);
  const [metrics, setMetrics] = useState<ProjectMetricsSummary | null>(null);
  const [metricsLoading, setMetricsLoading] = useState(false);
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
    if (selectedProjectId) {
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
    window.alert(`已回滚到快照 ${snapshot.id}。`);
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
    window.alert(`导入完成：新增 ${result.imported}，跳过 ${result.skipped}`);
  };

  const refreshDiskSnapshots = async () => {
    if (!selectedProjectId) return;
    try {
      const disk = await listDiskSnapshots(selectedProjectId);
      setDiskSnapshots(disk.snapshots);
      setCurrentDiskSnapshotId(disk.currentSnapshotId);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      window.alert(`读取磁盘快照失败：${message}`);
    }
  };

  const handleSetDiskCurrent = async (snapshotId: string) => {
    if (!selectedProjectId) return;
    try {
      await setCurrentDiskSnapshot(selectedProjectId, snapshotId);
      await refreshDiskSnapshots();
      window.alert(`已切换运行快照：${snapshotId}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      window.alert(`切换运行快照失败：${message}`);
    }
  };

  const handleRollbackCanonical = async () => {
    if (!selectedProjectId) return;
    try {
      await rollbackToCanonical(selectedProjectId);
      await refreshDiskSnapshots();
      window.alert(`已回退到 Canonical：${selectedProjectId}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      window.alert(`回退 Canonical 失败：${message}`);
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
      modelSettings: modelSettings ?? undefined,
    });
    setSnapshots(listPublishSnapshots(selectedProjectId));
    publishSnapshotToDisk({
      snapshotId: snapshot.id,
      projectId: selectedProjectId,
      projectTitle: currentProjectTitle || selectedProjectId,
      gateReport,
      content,
      modelSettings: modelSettings ?? undefined,
      assetMaps,
      syncCanonicalSources: true,
    })
      .then((result) => {
        refreshDiskSnapshots();
        window.alert(
          `项目已发布。\n快照: ${snapshot.id}\n磁盘快照: ${result.snapshotId}\nmanifest: ${result.manifestPath}\ncanonical: ${result.canonicalRoot}`
        );
      })
      .catch((error) => {
        const message = error instanceof Error ? error.message : String(error);
        window.alert(`本地快照已保存（${snapshot.id}），但写盘发布失败：${message}`);
      });
  };

  const handleExportProjectPackage = () => {
    if (!selectedProjectId) return;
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
      window.alert(`项目包导入成功，因重名已重命名为 ${result.projectId}`);
    } else {
      window.alert(`项目包导入成功：${result.projectId}`);
    }
  };

  const textModelLabel = modelSettings?.text.model || (selectedProjectId ? getTextModelName(selectedProjectId) : getTextModelName());
  const imageModelLabel = modelSettings?.image.model || (selectedProjectId ? getImageModelName(selectedProjectId) : getImageModelName());
  const failureRate = metrics ? `${(metrics.failureRate * 100).toFixed(1)}%` : '--';
  const avgLatency = metrics ? `${metrics.averageLatencyMs}ms` : '--';
  const p95Latency = metrics ? `${metrics.p95LatencyMs}ms` : '--';
  const totalCost = metrics?.totalCost != null ? `${metrics.totalCost.toFixed(2)} ${metrics.currency}` : '--';
  const successRate = metrics ? `${(metrics.successRate * 100).toFixed(1)}%` : '--';
  const billingStatus = metrics?.billingStatus || 'unconfigured';
  const billingStatusLabel = billingStatus === 'live'
    ? `账单源: ${metrics?.billingSource || 'api'}`
    : billingStatus === 'error'
      ? `账单异常: ${metrics?.billingErrorMessage || 'unknown'}`
      : '账单未接入';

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
      window.alert(`已注册项目：${studioProjectId}。可在顶部项目选择器切换并进入 Assets 微调素材。`);
    } catch (error) {
      console.error('[AdminLayout] Failed to mount studio runtime project into assets:', error);
      window.alert(`项目已注册但挂载到 Assets 失败：${studioProjectId}`);
    }
  };

  const bulkForSelectedProject = Boolean(selectedProjectId && bulkProjectId === selectedProjectId);
  const bulkBlockedByOtherProject = Boolean(bulkRunning && bulkProjectId && bulkProjectId !== selectedProjectId);
  const bulkProcessed = bulkCompleted + bulkFailed;
  const bulkProgress = bulkQueued > 0 ? Math.min(100, Math.round((bulkProcessed / bulkQueued) * 100)) : 0;
  const bulkPhaseLabelMap: Record<string, string> = {
    idle: '空闲',
    planning: '扫描中',
    running: '执行中',
    completed: '已完成',
    cancelled: '已取消',
    error: '异常',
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
        return '角色';
      case 'cards':
        return '卡牌';
      case 'endings':
        return '结局';
      case 'stats':
        return '四维图标';
    }
  };

  const handleRunBulkGeneration = (
    options: { target: BulkTarget; selection: BulkSelectionMode; mode: BulkRunMode }
  ) => {
    if (!selectedProjectId) return;
    const content = projectData[selectedProjectId];
    if (!content) return;
    void bulkStart(selectedProjectId, content, options);
  };

  const openBulkDialog = (target: BulkTarget) => {
    setBulkDialogTarget(target);
  };

  return (
    <div className="admin-layout">
      {/* Top bar */}
      <div className="admin-topbar">
        <div className="admin-topbar-main">
          <span className="admin-topbar-title">Admin Control Tower</span>
          <div className="admin-topbar-controls">
            <div className="admin-workspace-switch">
              <button
                className={`admin-workspace-btn ${workspace === 'studio' ? 'active' : ''}`}
                onClick={() => setWorkspace('studio')}
              >
                Studio
              </button>
              <button
                className={`admin-workspace-btn ${workspace === 'assets' ? 'active' : ''}`}
                onClick={() => setWorkspace('assets')}
              >
                Assets
              </button>
            </div>
            <select
              className="admin-project-select"
              value={selectedProjectId || ''}
              onChange={(e) => selectProject(e.target.value)}
            >
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.title}
                </option>
              ))}
            </select>
            {selectedProjectId && (
              <span className="admin-badge blue" style={{ fontSize: 11 }}>
                {selectedProjectId}
              </span>
            )}
            <button className="admin-btn" onClick={() => setSettingsOpen(true)} disabled={!selectedProjectId}>
              模型设置
            </button>
            <button className="admin-btn" onClick={handleExportProjectPackage} disabled={!selectedProjectId || !projectData[selectedProjectId]}>
              导出项目包
            </button>
            <button
              className="admin-btn"
              onClick={() => {
                const input = document.createElement('input');
                input.type = 'file';
                input.accept = 'application/json,.json';
                input.onchange = () => {
                  const file = input.files?.[0];
                  if (file) handleImportProjectPackage(file).catch((error) => {
                    const message = error instanceof Error ? error.message : String(error);
                    window.alert(`导入失败：${message}`);
                  });
                };
                input.click();
              }}
            >
              导入项目包
            </button>
            <button className="admin-btn" onClick={() => setHistoryOpen(true)} disabled={!selectedProjectId}>
              发布历史
            </button>
            <button className="admin-btn" onClick={handleRunGate}>
              发布门禁
            </button>
            <button
              className="admin-btn primary"
              onClick={handlePublish}
              disabled={!selectedProjectId || gateReport?.projectId !== selectedProjectId || !gateReport.pass}
              title={gateReport?.projectId === selectedProjectId && gateReport.pass ? '门禁已通过' : '请先通过门禁检查'}
            >
              发布
            </button>
            <button
              className="admin-btn"
              onClick={() => openBulkDialog('roles')}
              disabled={!selectedProjectId || bulkRunning || bulkBlockedByOtherProject || workspace !== 'assets'}
              title={workspace !== 'assets'
                ? '请切换到 Assets 工作区'
                : bulkBlockedByOtherProject
                  ? `正在处理项目 ${bulkProjectId}`
                  : '批量生成角色 avatar/background'}
            >
              批量生成角色
            </button>
            <button
              className="admin-btn"
              onClick={() => openBulkDialog('cards')}
              disabled={!selectedProjectId || bulkRunning || bulkBlockedByOtherProject || workspace !== 'assets'}
              title={workspace !== 'assets'
                ? '请切换到 Assets 工作区'
                : bulkBlockedByOtherProject
                  ? `正在处理项目 ${bulkProjectId}`
                  : '批量生成卡牌素材'}
            >
              批量生成卡牌
            </button>
            <button
              className="admin-btn"
              onClick={() => openBulkDialog('endings')}
              disabled={!selectedProjectId || bulkRunning || bulkBlockedByOtherProject || workspace !== 'assets'}
              title={workspace !== 'assets'
                ? '请切换到 Assets 工作区'
                : bulkBlockedByOtherProject
                  ? `正在处理项目 ${bulkProjectId}`
                  : '批量生成结局素材'}
            >
              批量生成结局
            </button>
            <button
              className="admin-btn"
              onClick={() => openBulkDialog('stats')}
              disabled={!selectedProjectId || bulkRunning || bulkBlockedByOtherProject || workspace !== 'assets'}
              title={workspace !== 'assets'
                ? '请切换到 Assets 工作区'
                : bulkBlockedByOtherProject
                  ? `正在处理项目 ${bulkProjectId}`
                  : '批量生成四维图标'}
            >
              批量生成四维图标
            </button>
            <span className="admin-badge yellow">Coins: ${coins}</span>
            <button className="admin-btn" onClick={() => addCoins(100)}>+100 Coins</button>
            <button className="admin-btn" onClick={() => addCoins(1000)}>+1000 Coins</button>
          </div>
        </div>
        <div className="admin-topbar-meta">
          <label className="admin-inline-model">
            <span className="admin-topbar-model">Text:</span>
            <select
              className="admin-inline-model-select"
              value={textModelLabel}
              onChange={(e) => handleQuickTextModelChange(e.target.value)}
              disabled={!selectedProjectId || !modelSettings}
            >
              {QUICK_TEXT_MODELS.map((item) => (
                <option value={item.value} key={item.value}>{item.label}</option>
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
              disabled={!selectedProjectId || !modelSettings}
            >
              {QUICK_IMAGE_MODELS.map((item) => (
                <option value={item.value} key={item.value}>{item.label}</option>
              ))}
              {!QUICK_IMAGE_MODELS.some((item) => item.value === imageModelLabel) && (
                <option value={imageModelLabel}>{imageModelLabel}</option>
              )}
            </select>
          </label>
          <div className="admin-top-metrics">
            <div className="admin-metric-card">
              <span className="admin-metric-label">失败率</span>
              <span className="admin-metric-value">{failureRate}</span>
            </div>
            <div className="admin-metric-card">
              <span className="admin-metric-label">平均时延</span>
              <span className="admin-metric-value">{avgLatency}</span>
            </div>
            <div className="admin-metric-card">
              <span className="admin-metric-label">P95时延</span>
              <span className="admin-metric-value">{p95Latency}</span>
            </div>
            <div className="admin-metric-card">
              <span className="admin-metric-label">总成本</span>
              <span className="admin-metric-value">{totalCost}</span>
            </div>
            <div className="admin-metric-card">
              <span className="admin-metric-label">成功率</span>
              <span className="admin-metric-value">{successRate}</span>
            </div>
            <span className={`admin-badge ${billingStatus === 'live' ? 'green' : billingStatus === 'error' ? 'red' : 'yellow'}`}>
              {billingStatusLabel}
            </span>
            {metricsLoading && <span className="admin-badge">加载中</span>}
          </div>
        </div>
        {bulkForSelectedProject && bulkPhase !== 'idle' && (
          <div className={`admin-bulk-progress ${bulkStatusClass}`}>
            <div className="admin-bulk-progress-head">
              <span className="admin-badge blue">
                批量素材
              </span>
              <span>
                状态：{bulkPhaseLabel}
              </span>
              <span>
                进度：{bulkProcessed}/{bulkQueued}
              </span>
              <span>
                成功 {bulkCompleted} / 失败 {bulkFailed} / 跳过 {bulkSkipped}
              </span>
              {bulkLastOptions && (
                <span>
                  策略：{bulkTargetLabel(bulkLastOptions.target)} / {bulkLastOptions.selection === 'all' ? '全部重生成' : '仅未激活'} / {bulkLastOptions.mode === 'batch' ? 'Batch' : '在线'}
                </span>
              )}
              {bulkCurrentAssetId && (
                <span>
                  当前：{bulkCurrentAssetId}{bulkCurrentItemPhase ? ` (${bulkCurrentItemPhase})` : ''}
                </span>
              )}
              {bulkRunning ? (
                <button className="admin-btn" onClick={bulkCancel}>取消</button>
              ) : (
                <button className="admin-btn" onClick={bulkReset}>清空记录</button>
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
            projectId={selectedProjectId || 'sv-founder'}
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
    </div>
  );
};
