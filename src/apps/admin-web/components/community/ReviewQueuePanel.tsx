import React, { useEffect, useState } from 'react';
import { useI18n } from '@shared/i18n/useI18n';

interface ReviewQueuePanelProps {
  open: boolean;
  onClose: () => void;
}

interface ReviewQueueItem {
  id: string;
  source: string;
  status: string;
  reportId: string | null;
  postId: string | null;
  createdAt: number;
  post: {
    id: string;
    userId: string;
    title: string;
    imageUrl: string;
    reviewState: string;
    visibility: string;
  } | null;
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

export const ReviewQueuePanel: React.FC<ReviewQueuePanelProps> = ({ open, onClose }) => {
  const { t, formatDateTime } = useI18n();
  const [items, setItems] = useState<ReviewQueueItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);

  const load = async (cursor?: string) => {
    const qs = new URLSearchParams();
    qs.set('limit', '30');
    if (cursor) qs.set('cursor', cursor);

    const payload = await requestJson<{
      ok: true;
      queue: ReviewQueueItem[];
      nextCursor: string | null;
    }>(`/api/admin/lounge/review-queue?${qs.toString()}`);

    setItems((prev) => (cursor ? [...prev, ...payload.queue] : payload.queue));
    setNextCursor(payload.nextCursor);
  };

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    load()
      .catch((error) => {
        window.alert(error instanceof Error ? error.message : String(error));
      })
      .finally(() => setLoading(false));
  }, [open]);

  const reviewPost = async (postId: string, action: 'approve' | 'reject') => {
    await requestJson(`/api/admin/lounge/review/${encodeURIComponent(postId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action,
        reason: action === 'approve' ? 'manual_pass' : 'manual_reject',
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
            <h3>{t('admin.community.reviewQueue')}</h3>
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
            <div className="admin-empty">No pending items</div>
          ) : (
            <div className="admin-publish-list">
              {items.map((item) => (
                <div key={item.id} className="admin-publish-item">
                  <div className="admin-publish-item-head">
                    <span className="admin-badge blue">{item.source}</span>
                    <span className="admin-badge">{item.id}</span>
                    <span className="admin-publish-time">{formatDateTime(item.createdAt)}</span>
                  </div>
                  {item.post && (
                    <div style={{ display: 'flex', gap: 10, marginTop: 8, alignItems: 'center' }}>
                      <img
                        src={item.post.imageUrl}
                        alt={item.post.title}
                        style={{
                          width: 72,
                          height: 48,
                          borderRadius: 8,
                          objectFit: 'cover',
                          border: '1px solid #1e2030',
                        }}
                      />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ color: '#e2e8f0', fontWeight: 600 }}>{item.post.title}</div>
                        <div style={{ color: '#94a3b8', fontSize: 12 }}>{item.post.userId}</div>
                      </div>
                    </div>
                  )}
                  {item.postId && (
                    <div style={{ marginTop: 10, display: 'flex', gap: 8 }}>
                      <button
                        className="admin-btn"
                        onClick={() => reviewPost(item.postId as string, 'approve')}
                      >
                        {t('admin.community.approve')}
                      </button>
                      <button
                        className="admin-btn"
                        onClick={() => reviewPost(item.postId as string, 'reject')}
                      >
                        {t('admin.community.reject')}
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
