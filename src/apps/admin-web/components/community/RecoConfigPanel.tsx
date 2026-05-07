import React, { useEffect, useState } from 'react';
import { useI18n } from '@shared/i18n/useI18n';

interface RecoConfigPanelProps {
  open: boolean;
  onClose: () => void;
}

interface RecoConfig {
  forYouWeights: {
    echo: number;
    gift: number;
    affinity: number;
    freshness: number;
    style: number;
  };
  familiarityRatio: number;
  exploreRatio: number;
  freshnessDecayK: number;
}

const EMPTY_CONFIG: RecoConfig = {
  forYouWeights: {
    echo: 0.35,
    gift: 0.25,
    affinity: 0.15,
    freshness: 0.15,
    style: 0.1,
  },
  familiarityRatio: 0.8,
  exploreRatio: 0.2,
  freshnessDecayK: 1.2,
};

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

export const RecoConfigPanel: React.FC<RecoConfigPanelProps> = ({ open, onClose }) => {
  const { t } = useI18n();
  const [config, setConfig] = useState<RecoConfig>(EMPTY_CONFIG);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const load = async () => {
    setIsLoading(true);
    try {
      const payload = await requestJson<{ ok: true; config: RecoConfig }>(
        '/api/admin/lounge/reco-config',
      );
      setConfig({
        ...EMPTY_CONFIG,
        ...payload.config,
        forYouWeights: {
          ...EMPTY_CONFIG.forYouWeights,
          ...(payload.config?.forYouWeights || {}),
        },
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    load().catch((error) => window.alert(error instanceof Error ? error.message : String(error)));
  }, [open]);

  const save = async () => {
    setIsSaving(true);
    try {
      await requestJson('/api/admin/lounge/reco-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      });
    } finally {
      setIsSaving(false);
    }
  };

  const updateWeight = (key: keyof RecoConfig['forYouWeights'], value: number) => {
    setConfig((prev) => ({
      ...prev,
      forYouWeights: {
        ...prev.forYouWeights,
        [key]: value,
      },
    }));
  };

  if (!open) return null;

  return (
    <div className="admin-modal-overlay">
      <div className="admin-modal">
        <div className="admin-modal-header">
          <div>
            <h3>{t('admin.community.recoConfig')}</h3>
            <p>for-you ranking</p>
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
          {isLoading ? (
            <div className="admin-empty">{t('common.loading')}</div>
          ) : (
            <div style={{ display: 'grid', gap: 10, maxWidth: 560 }}>
              {(
                [
                  ['echo', config.forYouWeights.echo],
                  ['gift', config.forYouWeights.gift],
                  ['affinity', config.forYouWeights.affinity],
                  ['freshness', config.forYouWeights.freshness],
                  ['style', config.forYouWeights.style],
                ] as Array<[keyof RecoConfig['forYouWeights'], number]>
              ).map(([key, value]) => (
                <label key={key} style={{ display: 'grid', gap: 6 }}>
                  <span style={{ color: '#cbd5e1', fontSize: 12 }}>{key}</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="1"
                    value={value}
                    onChange={(e) => updateWeight(key, Number(e.target.value || 0))}
                    style={{
                      border: '1px solid #1e2030',
                      background: '#111320',
                      color: '#e2e8f0',
                      borderRadius: 8,
                      padding: '8px 10px',
                    }}
                  />
                </label>
              ))}

              {(
                [
                  ['familiarityRatio', config.familiarityRatio],
                  ['exploreRatio', config.exploreRatio],
                  ['freshnessDecayK', config.freshnessDecayK],
                ] as Array<[keyof RecoConfig, number]>
              ).map(([key, value]) => (
                <label key={String(key)} style={{ display: 'grid', gap: 6 }}>
                  <span style={{ color: '#cbd5e1', fontSize: 12 }}>{String(key)}</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={value}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, [key]: Number(e.target.value || 0) }))
                    }
                    style={{
                      border: '1px solid #1e2030',
                      background: '#111320',
                      color: '#e2e8f0',
                      borderRadius: 8,
                      padding: '8px 10px',
                    }}
                  />
                </label>
              ))}

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
                <button className="admin-btn primary" onClick={save} disabled={isSaving}>
                  {isSaving ? t('common.processing') : t('admin.community.saveConfig')}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
