import React, { useEffect, useState } from 'react';
import { useI18n } from '@shared/i18n/useI18n';

interface ReportsPanelProps {
  open: boolean;
  onClose: () => void;
}

interface ReportItem {
  id: string;
  reporterId: string;
  postId: string | null;
  targetUserId: string | null;
  reason: string;
  detail: string;
  status: string;
  createdAt: number;
  updatedAt: number;
}

async function requestJson<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    headers: {
      Accept: 'application/json',
      ...(options?.headers || {}),
    },
    ...options,
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload?.ok === false) {
    throw new Error(payload?.error || `Request failed (${response.status})`);
  }
  return payload as T;
}

export const ReportsPanel: React.FC<ReportsPanelProps> = ({ open, onClose }) => {
  const { t, formatDateTime } = useI18n();
  const [items, setItems] = useState<ReportItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);

  const load = async (cursor?: string) => {
    const qs = new URLSearchParams();
    qs.set('limit', '30');
    if (cursor) qs.set('cursor', cursor);
    const payload = await requestJson<{
      ok: true;
      reports: ReportItem[];
      nextCursor: string | null;
    }>(`/api/admin/lounge/reports?${qs.toString()}`);

    setItems((prev) => (cursor ? [...prev, ...payload.reports] : payload.reports));
    setNextCursor(payload.nextCursor);
  };

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    load()
      .catch((error) => window.alert(error instanceof Error ? error.message : String(error)))
      .finally(() => setLoading(false));
  }, [open]);

  const resolveReport = async (reportId: string, status: 'valid' | 'invalid') => {
    await requestJson(`/api/admin/lounge/reports/${encodeURIComponent(reportId)}/resolve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status,
        reason: status === 'valid' ? 'manual_valid' : 'manual_invalid',
      }),
    });
    await load();
  };

  if (!open) return null;

  return (
    <div className="admin-modal-overlay">
      <div className="admin-modal">
        <div className="admin-modal-header">
          <div>
            <h3>{t('admin.community.reports')}</h3>
            <p>{items.length}</p>
          </div>
          <div className="admin-modal-actions">
            <button className="admin-btn" onClick={() => load()}>
              {t('common.refresh')}
            </button>
            <button className="admin-btn" onClick={onClose}>
              {t('admin.community.close')}
            </button>
          </div>
        </div>

        <div className="admin-gate-content">
          {loading ? (
            <div className="admin-empty">{t('common.loading')}</div>
          ) : items.length === 0 ? (
            <div className="admin-empty">No reports</div>
          ) : (
            <div className="admin-publish-list">
              {items.map((item) => (
                <div key={item.id} className="admin-publish-item">
                  <div className="admin-publish-item-head">
                    <span className={`admin-badge ${item.status === 'open' ? 'yellow' : 'green'}`}>
                      {item.status}
                    </span>
                    <span className="admin-badge blue">{item.id}</span>
                    <span className="admin-publish-time">{formatDateTime(item.createdAt)}</span>
                  </div>
                  <div className="admin-publish-meta" style={{ marginTop: 8 }}>
                    <span>Reporter: {item.reporterId}</span>
                    <span>Post: {item.postId || '-'}</span>
                    <span>User: {item.targetUserId || '-'}</span>
                  </div>
                  <div style={{ marginTop: 8, color: '#cbd5e1', fontSize: 12 }}>
                    Reason: {item.reason}
                    {item.detail ? ` · ${item.detail}` : ''}
                  </div>

                  {item.status === 'open' && (
                    <div style={{ marginTop: 10, display: 'flex', gap: 8 }}>
                      <button className="admin-btn" onClick={() => resolveReport(item.id, 'valid')}>
                        {t('admin.community.resolveValid')}
                      </button>
                      <button
                        className="admin-btn"
                        onClick={() => resolveReport(item.id, 'invalid')}
                      >
                        {t('admin.community.resolveInvalid')}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {nextCursor && (
            <div style={{ marginTop: 12, display: 'flex', justifyContent: 'center' }}>
              <button className="admin-btn" onClick={() => load(nextCursor)}>
                Load more
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
