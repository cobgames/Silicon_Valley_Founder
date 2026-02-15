import React, { useEffect, useMemo, useState } from 'react';
import type { BulkRunMode, BulkSelectionMode, BulkTarget } from '../../stores/bulkGenerationStore';

interface Props {
  open: boolean;
  target: BulkTarget | null;
  onClose: () => void;
  onConfirm: (options: { target: BulkTarget; selection: BulkSelectionMode; mode: BulkRunMode }) => void;
}

export const BulkGenerateDialog: React.FC<Props> = ({ open, target, onClose, onConfirm }) => {
  const [selection, setSelection] = useState<BulkSelectionMode>('inactive');
  const [mode, setMode] = useState<BulkRunMode>('online');

  useEffect(() => {
    if (!open) return;
    setSelection('inactive');
    setMode('online');
  }, [open, target]);

  const title = useMemo(() => {
    if (target === 'roles') return '批量生成角色（Avatar + Background）';
    if (target === 'cards') return '批量生成卡牌';
    if (target === 'endings') return '批量生成结局';
    if (target === 'stats') return '批量生成四维图标';
    return '批量生成';
  }, [target]);

  if (!open || !target) return null;

  return (
    <div className="admin-modal-overlay">
      <div className="admin-modal" style={{ width: 'min(640px, 95vw)' }}>
        <div className="admin-modal-header">
          <div>
            <h3>{title}</h3>
            <p>选择处理范围与执行模式。</p>
          </div>
          <div className="admin-modal-actions">
            <button className="admin-btn" onClick={onClose}>关闭</button>
          </div>
        </div>

        <div className="admin-gate-content" style={{ display: 'grid', gap: 12 }}>
          <div className="admin-model-section">
            <div className="admin-section-title">处理范围</div>
            <label className="admin-radio-row">
              <input
                type="radio"
                name="bulk-scope"
                checked={selection === 'inactive'}
                onChange={() => setSelection('inactive')}
              />
              <span>只生成未激活素材</span>
              <small>仅处理当前没有 active 映射的槽位（按 slot 判断）。</small>
            </label>
            <label className="admin-radio-row">
              <input
                type="radio"
                name="bulk-scope"
                checked={selection === 'all'}
                onChange={() => setSelection('all')}
              />
              <span>全部重新生成</span>
              <small>忽略当前激活状态，统一重跑并覆盖映射。</small>
            </label>
          </div>

          <div className="admin-model-section">
            <div className="admin-section-title">执行模式</div>
            <label className="admin-radio-row">
              <input
                type="radio"
                name="bulk-mode"
                checked={mode === 'online'}
                onChange={() => setMode('online')}
              />
              <span>在线模式（实时）</span>
              <small>即时执行，实时反馈进度与错误。</small>
            </label>
            <label className="admin-radio-row">
              <input
                type="radio"
                name="bulk-mode"
                checked={mode === 'batch'}
                onChange={() => setMode('batch')}
              />
              <span>Batch 模式（异步）</span>
              <small>通过 admin-api 调用 Gemini Batch API，适合离线降本生产。</small>
            </label>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button className="admin-btn" onClick={onClose}>取消</button>
            <button
              className="admin-btn primary"
              onClick={() => onConfirm({ target, selection, mode })}
            >
              开始执行
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
