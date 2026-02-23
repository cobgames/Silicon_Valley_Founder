import React, { useEffect, useCallback } from 'react';
import { useAdminStore, selectAssets, SYSTEM_ASSETS_PROJECT_ID } from '../../stores/adminStore';
import { AssetListItem } from './AssetListItem';
import { SYSTEM_ASSET_CATEGORIES, SYSTEM_ASSET_GROUPS } from '../../types';
import { useI18n } from '@/src/i18n/useI18n';

const SYSTEM_GROUP_LABELS: Record<string, string> = {
  lounge: 'admin.system.group.lounge',
  'life-theater': 'admin.system.group.lifeTheater',
  'platform-shell': 'admin.system.group.platformShell',
};

const SYSTEM_CATEGORY_LABELS: Record<string, string> = {
  mood_icon: 'admin.system.category.moodIcon',
  mood_icon_active: 'admin.system.category.moodIconActive',
  gift_sticker: 'admin.system.category.giftSticker',
  gift_fx: 'admin.system.category.giftFx',
  lounge_state: 'admin.system.category.loungeState',
  lounge_overlay: 'admin.system.category.loungeOverlay',
  official_cover: 'admin.system.category.officialCover',
  brand_logo: 'admin.system.category.brandLogo',
  about_illustration: 'admin.system.category.aboutIllustration',
  empty_state: 'admin.system.category.emptyState',
  fallback_cover: 'admin.system.category.fallbackCover',
};

export const AssetListPanel: React.FC = () => {
  const { t } = useI18n();
  const assets = useAdminStore(selectAssets);
  const searchQuery = useAdminStore((s) => s.searchQuery);
  const setSearch = useAdminStore((s) => s.setSearch);
  const selectedAssetId = useAdminStore((s) => s.selectedAssetId);
  const selectAsset = useAdminStore((s) => s.selectAsset);
  const selectedCategory = useAdminStore((s) => s.selectedCategory);
  const selectedProjectId = useAdminStore((s) => s.selectedProjectId);
  const selectedPlatformGroup = useAdminStore((s) => s.selectedPlatformGroup);
  const selectedPlatformCategoryId = useAdminStore((s) => s.selectedPlatformCategoryId);
  const selectPlatformGroup = useAdminStore((s) => s.selectPlatformGroup);
  const selectPlatformCategory = useAdminStore((s) => s.selectPlatformCategory);

  const isSystemProject = selectedProjectId === SYSTEM_ASSETS_PROJECT_ID;
  const getSelectableAssetId = (item: (typeof assets)[number]): string => (
    item.type === 'platform_resource'
      ? (item.data.resourceId || item.data.id)
      : item.data.id
  );

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (assets.length === 0) return;
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;

      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SELECT') return;
      if ((e.target as HTMLElement)?.isContentEditable) return;

      e.preventDefault();
      const currentIdx = assets.findIndex((a) => getSelectableAssetId(a) === selectedAssetId);

      if (e.key === 'ArrowDown') {
        const next = currentIdx < assets.length - 1 ? currentIdx + 1 : 0;
        selectAsset(getSelectableAssetId(assets[next]));
      } else {
        const prev = currentIdx > 0 ? currentIdx - 1 : assets.length - 1;
        selectAsset(getSelectableAssetId(assets[prev]));
      }
    },
    [assets, selectedAssetId, selectAsset]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  return (
    <div className="admin-list-panel">
      <div className="admin-list-search" style={{ display: 'grid', gap: 8 }}>
        {isSystemProject ? (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <select
              value={selectedPlatformGroup}
              onChange={(event) => selectPlatformGroup(event.target.value)}
            >
              {SYSTEM_ASSET_GROUPS.map((groupId) => (
                <option key={groupId} value={groupId}>
                  {t(SYSTEM_GROUP_LABELS[groupId], undefined, groupId)}
                </option>
              ))}
            </select>
            <select
              value={selectedPlatformCategoryId}
              onChange={(event) => selectPlatformCategory(event.target.value)}
            >
              {SYSTEM_ASSET_CATEGORIES.map((categoryId) => (
                <option key={categoryId} value={categoryId}>
                  {t(SYSTEM_CATEGORY_LABELS[categoryId], undefined, categoryId)}
                </option>
              ))}
            </select>
          </div>
        ) : null}

        <input
          type="text"
          placeholder={`Search ${selectedCategory}... (${assets.length} items)`}
          value={searchQuery}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <div className="admin-list-items">
        {assets.length === 0 ? (
          <div className="admin-empty">
            <span>No items found</span>
          </div>
        ) : (
          assets.map((item) => (
            <AssetListItem
              key={item.data.id}
              item={item}
              isActive={getSelectableAssetId(item) === selectedAssetId}
              onClick={() => selectAsset(getSelectableAssetId(item))}
            />
          ))
        )}
      </div>
    </div>
  );
};
