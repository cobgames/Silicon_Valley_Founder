import React, { useEffect, useMemo, useState } from 'react';
import { AdminSidebar } from './AdminSidebar';
import { AssetListPanel } from '../list/AssetListPanel';
import { DetailPanel } from '../detail/DetailPanel';
import { useAdminStore } from '../../stores/adminStore';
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

type WorkspaceMode = 'studio' | 'assets';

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
  const [workspace, setWorkspace] = useState<WorkspaceMode>('studio');
  const [gateOpen, setGateOpen] = useState(false);
  const [gateLoading, setGateLoading] = useState(false);
  const [gateReport, setGateReport] = useState<Awaited<ReturnType<typeof runPublishGate>> | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [snapshots, setSnapshots] = useState<PublishSnapshot[]>([]);
  const [modelSettings, setModelSettings] = useState<ProjectModelSettings | null>(null);
  const [metrics, setMetrics] = useState<ProjectMetricsSummary | null>(null);
  const [metricsLoading, setMetricsLoading] = useState(false);

  const currentProjectTitle = useMemo(() => {
    if (!selectedProjectId) return '';
    return projects.find((p) => p.id === selectedProjectId)?.title || selectedProjectId;
  }, [projects, selectedProjectId]);

  const refreshProjectViews = async (projectId: string) => {
    setMetricsLoading(true);
    try {
      setModelSettings(getProjectModelSettings(projectId));
      setSnapshots(listPublishSnapshots(projectId));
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
      setMetrics(null);
    }
  }, [selectedProjectId]);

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

  const handlePublish = () => {
    if (!selectedProjectId || gateReport?.projectId !== selectedProjectId || !gateReport.pass) {
      setGateOpen(true);
      return;
    }
    const content = projectData[selectedProjectId];
    if (!content) return;

    const snapshot = createPublishSnapshot({
      projectId: selectedProjectId,
      projectTitle: currentProjectTitle || selectedProjectId,
      gateReport,
      content,
      modelSettings: modelSettings ?? undefined,
    });
    setSnapshots(listPublishSnapshots(selectedProjectId));
    window.alert(`项目 ${currentProjectTitle || selectedProjectId} 发布快照已保存：${snapshot.id}`);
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

  return (
    <div className="admin-layout">
      {/* Top bar */}
      <div className="admin-topbar">
        <span className="admin-topbar-title">Admin Control Tower</span>
        <div className="admin-topbar-right">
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
          <span>Text: {textModelLabel}</span>
          <span style={{ color: '#334155' }}>|</span>
          <span>Image: {imageModelLabel}</span>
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
      </div>

      {workspace === 'studio' ? (
        <div className="admin-studio-host">
          <AIContentStudio
            projectId={selectedProjectId || 'sv-founder'}
            embedded
            showHeader={false}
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
        onClose={() => setHistoryOpen(false)}
        onRollback={handleRollback}
        onExport={handleExportSnapshots}
        onImport={handleImportSnapshots}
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
