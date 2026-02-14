import React from 'react';
import type { PublishSnapshot } from '../../services/publishSnapshot';

interface Props {
  open: boolean;
  projectTitle?: string;
  snapshots: PublishSnapshot[];
  currentDiskSnapshotId?: string | null;
  diskSnapshots?: Array<{ snapshotId: string; createdAt: number }>;
  onClose: () => void;
  onRollback: (snapshot: PublishSnapshot) => void;
  onExport: () => void;
  onImport: (file: File) => void;
  onSetDiskCurrent: (snapshotId: string) => void;
  onRollbackCanonical: () => void;
  onRefreshDiskSnapshots: () => void;
}

export const PublishHistoryPanel: React.FC<Props> = ({
  open,
  projectTitle,
  snapshots,
  currentDiskSnapshotId,
  diskSnapshots,
  onClose,
  onRollback,
  onExport,
  onImport,
  onSetDiskCurrent,
  onRollbackCanonical,
  onRefreshDiskSnapshots,
}) => {
  if (!open) return null;

  return (
    <div className="admin-modal-overlay">
      <div className="admin-modal">
        <div className="admin-modal-header">
          <div>
            <h3>发布历史与回滚</h3>
            <p>{projectTitle || '未选择项目'}</p>
          </div>
          <div className="admin-modal-actions">
            <button
              className="admin-btn"
              onClick={() => {
                const input = document.createElement('input');
                input.type = 'file';
                input.accept = 'application/json,.json';
                input.onchange = () => {
                  const file = input.files?.[0];
                  if (file) onImport(file);
                };
                input.click();
              }}
            >
              导入 JSON
            </button>
            <button className="admin-btn" onClick={onExport}>导出 JSON</button>
            <button className="admin-btn" onClick={onRefreshDiskSnapshots}>刷新磁盘快照</button>
            <button className="admin-btn" onClick={onRollbackCanonical}>回退到 Canonical</button>
            <button className="admin-btn" onClick={onClose}>关闭</button>
          </div>
        </div>

        <div className="admin-gate-content">
          <div style={{ marginBottom: 10, fontSize: 12, color: '#94a3b8' }}>
            当前运行快照：
            <span style={{ marginLeft: 6, color: '#e2e8f0' }}>
              {currentDiskSnapshotId || 'Canonical（未启用快照指针）'}
            </span>
          </div>
          {Array.isArray(diskSnapshots) && diskSnapshots.length > 0 && (
            <div style={{ marginBottom: 14, border: '1px solid #1e2030', borderRadius: 8, padding: 10 }}>
              <div style={{ fontSize: 12, color: '#cbd5e1', marginBottom: 8 }}>
                磁盘快照（admin-api）
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {diskSnapshots.map((item) => (
                  <button
                    key={item.snapshotId}
                    className="admin-btn"
                    onClick={() => onSetDiskCurrent(item.snapshotId)}
                    title={item.createdAt ? new Date(item.createdAt).toLocaleString() : item.snapshotId}
                  >
                    {item.snapshotId}
                    {currentDiskSnapshotId === item.snapshotId ? ' (CURRENT)' : ''}
                  </button>
                ))}
              </div>
            </div>
          )}
          {snapshots.length === 0 ? (
            <div className="admin-empty">
              <span>暂无发布快照记录</span>
            </div>
          ) : (
            <div className="admin-publish-list">
              {snapshots.map((snapshot) => (
                <div key={snapshot.id} className="admin-publish-item">
                  <div className="admin-publish-item-head">
                    <span className={`admin-badge ${snapshot.gateReport.pass ? 'green' : 'red'}`}>
                      {snapshot.gateReport.pass ? 'PASS' : 'BLOCKED'}
                    </span>
                    <span className="admin-badge blue">{snapshot.id}</span>
                    <span className="admin-publish-time">
                      {new Date(snapshot.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <div className="admin-publish-meta">
                    <span>Checks: {snapshot.gateReport.summary.totalChecks}</span>
                    <span>Blockers: {snapshot.gateReport.summary.blockers}</span>
                    <span>Warnings: {snapshot.gateReport.summary.warnings}</span>
                  </div>
                  <div style={{ marginTop: 8 }}>
                    <button
                      className="admin-btn"
                      onClick={() => onRollback(snapshot)}
                      title="回滚到该版本"
                    >
                      回滚到此版本
                    </button>
                    <button
                      className="admin-btn"
                      style={{ marginLeft: 6 }}
                      onClick={() => onSetDiskCurrent(snapshot.id)}
                      title="切换运行时使用该磁盘快照"
                    >
                      设为运行快照
                    </button>
                    {currentDiskSnapshotId === snapshot.id && (
                      <span className="admin-badge green" style={{ marginLeft: 6 }}>
                        CURRENT
                      </span>
                    )}
                    {Array.isArray(diskSnapshots) && !diskSnapshots.some((item) => item.snapshotId === snapshot.id) && (
                      <span className="admin-badge yellow" style={{ marginLeft: 6 }}>
                        磁盘未找到
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
