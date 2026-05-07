import React, { useEffect, useMemo, useState } from 'react';
import type { BulkRunMode, BulkSelectionMode, BulkTarget } from '../../stores/bulkGenerationStore';
import { useI18n } from '@shared/i18n/useI18n';

interface Props {
  open: boolean;
  target: BulkTarget | null;
  onClose: () => void;
  onConfirm: (options: {
    target: BulkTarget;
    selection: BulkSelectionMode;
    mode: BulkRunMode;
  }) => void;
}

export const BulkGenerateDialog: React.FC<Props> = ({ open, target, onClose, onConfirm }) => {
  const { t } = useI18n();
  const [selection, setSelection] = useState<BulkSelectionMode>('inactive');
  const [mode, setMode] = useState<BulkRunMode>('online');

  useEffect(() => {
    if (!open) return;
    setSelection('inactive');
    setMode('online');
  }, [open, target]);

  const title = useMemo(() => {
    if (target === 'roles') return t('admin.bulkDialog.title.roles');
    if (target === 'cards') return t('admin.bulkDialog.title.cards');
    if (target === 'endings') return t('admin.bulkDialog.title.endings');
    if (target === 'stats') return t('admin.bulkDialog.title.stats');
    if (target === 'platform_resources') return t('admin.bulkDialog.title.platformResources');
    return t('admin.bulkDialog.title.default');
  }, [target, t]);

  if (!open || !target) return null;

  return (
    <div className="admin-modal-overlay">
      <div className="admin-modal" style={{ width: 'min(640px, 95vw)' }}>
        <div className="admin-modal-header">
          <div>
            <h3>{title}</h3>
            <p>{t('admin.bulkDialog.subtitle')}</p>
          </div>
          <div className="admin-modal-actions">
            <button className="admin-btn" onClick={onClose}>
              {t('common.close')}
            </button>
          </div>
        </div>

        <div className="admin-gate-content" style={{ display: 'grid', gap: 12 }}>
          <div className="admin-model-section">
            <div className="admin-section-title">{t('admin.bulkDialog.scope')}</div>
            <label className="admin-radio-row">
              <input
                type="radio"
                name="bulk-scope"
                checked={selection === 'inactive'}
                onChange={() => setSelection('inactive')}
              />
              <span>{t('admin.bulkDialog.scope.inactive')}</span>
              <small>{t('admin.bulkDialog.scope.inactiveDesc')}</small>
            </label>
            <label className="admin-radio-row">
              <input
                type="radio"
                name="bulk-scope"
                checked={selection === 'all'}
                onChange={() => setSelection('all')}
              />
              <span>{t('admin.bulkDialog.scope.all')}</span>
              <small>{t('admin.bulkDialog.scope.allDesc')}</small>
            </label>
          </div>

          <div className="admin-model-section">
            <div className="admin-section-title">{t('admin.bulkDialog.mode')}</div>
            <label className="admin-radio-row">
              <input
                type="radio"
                name="bulk-mode"
                checked={mode === 'online'}
                onChange={() => setMode('online')}
              />
              <span>{t('admin.bulkDialog.mode.online')}</span>
              <small>{t('admin.bulkDialog.mode.onlineDesc')}</small>
            </label>
            <label className="admin-radio-row">
              <input
                type="radio"
                name="bulk-mode"
                checked={mode === 'batch'}
                onChange={() => setMode('batch')}
              />
              <span>{t('admin.bulkDialog.mode.batch')}</span>
              <small>{t('admin.bulkDialog.mode.batchDesc')}</small>
            </label>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button className="admin-btn" onClick={onClose}>
              {t('common.cancel')}
            </button>
            <button
              className="admin-btn primary"
              onClick={() => onConfirm({ target, selection, mode })}
            >
              {t('admin.bulkDialog.start')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
