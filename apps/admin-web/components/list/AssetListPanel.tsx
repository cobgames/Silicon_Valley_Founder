import React, { useEffect, useCallback } from 'react';
import { useAdminStore, selectAssets } from '../../stores/adminStore';
import { AssetListItem } from './AssetListItem';

export const AssetListPanel: React.FC = () => {
  const assets = useAdminStore(selectAssets);
  const searchQuery = useAdminStore((s) => s.searchQuery);
  const setSearch = useAdminStore((s) => s.setSearch);
  const selectedAssetId = useAdminStore((s) => s.selectedAssetId);
  const selectAsset = useAdminStore((s) => s.selectAsset);
  const selectedCategory = useAdminStore((s) => s.selectedCategory);

  // Keyboard navigation: up/down arrows
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (assets.length === 0) return;
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;

      // Only handle if not focused on a textarea/input inside detail panel
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'TEXTAREA') return;

      e.preventDefault();
      const currentIdx = assets.findIndex((a) => a.data.id === selectedAssetId);

      if (e.key === 'ArrowDown') {
        const next = currentIdx < assets.length - 1 ? currentIdx + 1 : 0;
        selectAsset(assets[next].data.id);
      } else {
        const prev = currentIdx > 0 ? currentIdx - 1 : assets.length - 1;
        selectAsset(assets[prev].data.id);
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
      <div className="admin-list-search">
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
              isActive={item.data.id === selectedAssetId}
              onClick={() => selectAsset(item.data.id)}
            />
          ))
        )}
      </div>
    </div>
  );
};
