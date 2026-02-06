import React from 'react';
import type { AssetItem } from '../../types';
import { getAssetId, getAssetLabel, getAssetCategory } from '../../types';
import { useGenerationStore } from '../../stores/generationStore';
import { useAdminStore } from '../../stores/adminStore';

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

/**
 * Check if an asset has any generation data in the in-memory store.
 * Only shows status for items that have been loaded (visited) during this session.
 */
function useSlotStatus(projectId: string | null, assetId: string, assetType: string): 'none' | 'prompt' | 'image' {
  const slots = useGenerationStore((s) => s.slots);
  if (!projectId) return 'none';

  // Check the primary slot for each asset type
  const primarySlot = assetType === 'role' ? 'avatar' : 'image';
  const key = `${projectId}:${assetId}:${primarySlot}`;
  const slot = slots[key];

  if (!slot) return 'none';
  if (slot.imageVersions.length > 0) return 'image';
  if (slot.promptVersions.length > 0) return 'prompt';
  return 'none';
}

export const AssetListItem: React.FC<Props> = ({ item, isActive, onClick }) => {
  const id = getAssetId(item);
  const label = getAssetLabel(item);
  const category = getAssetCategory(item);
  const projectId = useAdminStore((s) => s.selectedProjectId);
  const status = useSlotStatus(projectId, id, item.type);

  return (
    <div className={`admin-list-item${isActive ? ' active' : ''}`} onClick={onClick}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        {/* Status dot */}
        {status !== 'none' && (
          <span
            style={{
              width: 6, height: 6, borderRadius: '50%', flexShrink: 0,
              background: status === 'image' ? '#34d399' : '#fbbf24',
            }}
            title={status === 'image' ? 'Has generated images' : 'Has enhanced prompt'}
          />
        )}
        <span className="admin-list-item-id">{id}</span>
      </div>
      <span className="admin-list-item-label">{label}</span>
      <div className="admin-list-item-meta">
        {item.type === 'card' && (
          <span className="admin-badge">{category}</span>
        )}
        {item.type === 'ending' && (
          <span className={`admin-badge ${endingTypeBadgeClass(category)}`}>
            {category}
          </span>
        )}
        {item.type === 'role' && (
          <span className="admin-badge blue">{item.data.icon} {item.data.price === 0 ? 'Free' : `${item.data.price}c`}</span>
        )}
      </div>
    </div>
  );
};
