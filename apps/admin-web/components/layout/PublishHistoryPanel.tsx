import React from 'react';
import type { PublishSnapshot } from '../../services/publishSnapshot';

interface Props {
  open: boolean;
  projectTitle?: string;
  snapshots: PublishSnapshot[];
  onClose: () => void;
  onRollback: (snapshot: PublishSnapshot) => void;
  onExport: () => void;
  onImport: (file: File) => void;
}

export const PublishHistoryPanel: React.FC<Props> = ({
  open,
  projectTitle,
  snapshots,
  onClose,
  onRollback,
  onExport,
  onImport,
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
            <button className="admin-btn" onClick={onClose}>关闭</button>
          </div>
        </div>

        <div className="admin-gate-content">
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
