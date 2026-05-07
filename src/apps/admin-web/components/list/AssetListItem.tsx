import React from 'react';
import type { AssetItem } from '../../types';
import { getAssetId, getAssetLabel, getAssetCategory } from '../../types';
import { useGenerationStore } from '../../stores/generationStore';
import { useAdminStore } from '../../stores/adminStore';
import { getAssetMap } from '@core/assetMap';
import type { AssetMapSlot } from '@core/assetMap';

interface Props {
  item: AssetItem;
  isActive: boolean;
  onClick: () => void;
}

function endingTypeBadgeClass(type: string): string {
  switch (type) {
    case 'GOOD_END':
    case 'LEGENDARY_END':
      return 'green';
    case 'BAD_END':
      return 'red';
    case 'WEIRD_END':
    case 'SCIFI_END':
      return 'purple';
    default:
      return '';
  }
}

function useSlotStatus(
  projectId: string | null,
  assetId: string,
  assetType: string,
): 'none' | 'prompt' | 'image' {
  const slots = useGenerationStore((s) => s.slots);
  if (!projectId) return 'none';

  const trackedSlots: AssetMapSlot[] =
    assetType === 'role' ? ['avatar', 'portrait', 'background'] : ['image'];

  // 优先使用 AssetMap：进入项目时就能直接识别哪些资源已激活（Use/Finalize/Local）。
  const hasActivatedMap = trackedSlots.some((slot) =>
    Boolean(getAssetMap(projectId, assetId, slot)),
  );
  if (hasActivatedMap) return 'image';

  // 回退到本地生成历史（仅用于提示“有生成记录但未激活”）。
  const hasImageHistory = trackedSlots.some((slot) => {
    const key = `${projectId}:${assetId}:${slot}`;
    return (slots[key]?.imageVersions.length ?? 0) > 0;
  });
  if (hasImageHistory) return 'image';

  const hasPromptHistory = trackedSlots.some((slot) => {
    const key = `${projectId}:${assetId}:${slot}`;
    return (slots[key]?.promptVersions.length ?? 0) > 0;
  });
  if (hasPromptHistory) return 'prompt';

  return 'none';
}

export const AssetListItem: React.FC<Props> = ({ item, isActive, onClick }) => {
  const id = getAssetId(item);
  const label = getAssetLabel(item);
  const category = getAssetCategory(item);
  const projectId = useAdminStore((s) => s.selectedProjectId);
  const slotProjectId =
    item.type === 'platform_resource' ? `platform-${item.data.group || 'lounge'}` : projectId;
  const slotAssetType = item.type === 'platform_resource' ? 'card' : item.type;
  const status = useSlotStatus(slotProjectId, id, slotAssetType);

  return (
    <div className={`admin-list-item${isActive ? ' active' : ''}`} onClick={onClick}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        {/* Status dot */}
        {status !== 'none' && (
          <span
            style={{
              width: 6,
              height: 6,
              borderRadius: '50%',
              flexShrink: 0,
              background: status === 'image' ? '#34d399' : '#fbbf24',
            }}
            title={status === 'image' ? '已激活/已生成图片' : '已有增强提示词'}
          />
        )}
        <span className="admin-list-item-id">{id}</span>
      </div>
      <span className="admin-list-item-label">{label}</span>
      <div className="admin-list-item-meta">
        {item.type === 'card' && <span className="admin-badge">{category}</span>}
        {item.type === 'ending' && (
          <span className={`admin-badge ${endingTypeBadgeClass(category)}`}>{category}</span>
        )}
        {item.type === 'role' && (
          <span className="admin-badge blue">
            {item.data.icon} {item.data.price === 0 ? 'Free' : `${item.data.price}c`}
          </span>
        )}
        {item.type === 'stat' && (
          <span className="admin-badge yellow">
            {item.data.icon || '🧩'} {item.data.key}
          </span>
        )}
        {item.type === 'platform_resource' && (
          <span className="admin-badge purple">
            {item.data.categoryId} · {item.data.status}
          </span>
        )}
      </div>
    </div>
  );
};
