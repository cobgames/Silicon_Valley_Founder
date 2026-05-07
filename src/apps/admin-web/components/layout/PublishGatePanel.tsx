import React from 'react';
import type { PublishGateReport } from '../../services/publishGate';
import { useI18n } from '@shared/i18n/useI18n';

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
  const { t } = useI18n();
  if (!open) return null;

  return (
    <div className="admin-modal-overlay">
      <div className="admin-modal">
        <div className="admin-modal-header">
          <div>
            <h3>{t('admin.gate.title')}</h3>
            <p>{projectTitle || t('admin.gate.noProject')}</p>
          </div>
          <div className="admin-modal-actions">
            <button className="admin-btn" onClick={onRefresh} disabled={loading}>
              {loading ? t('admin.gate.rechecking') : t('admin.gate.recheck')}
            </button>
            <button className="admin-btn" onClick={onClose}>
              {t('common.close')}
            </button>
          </div>
        </div>

        {!report && !loading && (
          <div className="admin-empty">
            <span>{t('admin.gate.noResult')}</span>
          </div>
        )}

        {loading && (
          <div className="admin-empty">
            <span>{t('admin.gate.running')}</span>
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
                <span>{t('admin.gate.noIssues')}</span>
              </div>
            ) : (
              <div className="admin-gate-issues">
                {report.issues.map((issue, idx) => (
                  <div
                    key={`${issue.assetType}:${issue.assetId}:${issue.slot}:${idx}`}
                    className="admin-gate-issue"
                  >
                    <span
                      className={`admin-badge ${issue.severity === 'blocker' ? 'red' : 'yellow'}`}
                    >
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
