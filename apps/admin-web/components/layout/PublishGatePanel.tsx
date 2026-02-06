import React from 'react';
import type { PublishGateReport } from '../../services/publishGate';

interface Props {
  open: boolean;
  loading: boolean;
  report: PublishGateReport | null;
  onClose: () => void;
  onRefresh: () => void;
  projectTitle?: string;
}

export const PublishGatePanel: React.FC<Props> = ({
  open,
  loading,
  report,
  onClose,
  onRefresh,
  projectTitle,
}) => {
  if (!open) return null;

  return (
    <div className="admin-modal-overlay">
      <div className="admin-modal">
        <div className="admin-modal-header">
          <div>
            <h3>发布门禁检查</h3>
            <p>{projectTitle || '未选择项目'}</p>
          </div>
          <div className="admin-modal-actions">
            <button className="admin-btn" onClick={onRefresh} disabled={loading}>
              {loading ? '检查中...' : '重新检查'}
            </button>
            <button className="admin-btn" onClick={onClose}>关闭</button>
          </div>
        </div>

        {!report && !loading && (
          <div className="admin-empty">
            <span>暂无检查结果</span>
          </div>
        )}

        {loading && (
          <div className="admin-empty">
            <span>正在执行门禁检查...</span>
          </div>
        )}

        {report && !loading && (
          <div className="admin-gate-content">
            <div className="admin-gate-summary">
              <span className={`admin-badge ${report.pass ? 'green' : 'red'}`}>
                {report.pass ? 'PASS' : 'BLOCKED'}
              </span>
              <span className="admin-badge blue">Checks: {report.summary.totalChecks}</span>
              <span className="admin-badge green">Passed: {report.summary.passedChecks}</span>
              <span className="admin-badge red">Blockers: {report.summary.blockers}</span>
              <span className="admin-badge yellow">Warnings: {report.summary.warnings}</span>
            </div>

            {report.issues.length === 0 ? (
              <div className="admin-empty">
                <span>未发现门禁问题，可进入发布流程。</span>
              </div>
            ) : (
              <div className="admin-gate-issues">
                {report.issues.map((issue, idx) => (
                  <div key={`${issue.assetType}:${issue.assetId}:${issue.slot}:${idx}`} className="admin-gate-issue">
                    <span className={`admin-badge ${issue.severity === 'blocker' ? 'red' : 'yellow'}`}>
                      {issue.severity}
                    </span>
                    <span className="admin-gate-asset">
                      {issue.assetType} / {issue.assetId} / {issue.slot}
                    </span>
                    <span className="admin-gate-message">{issue.message}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
