import React from 'react';
import { AdminSidebar } from './AdminSidebar';
import { AssetListPanel } from '../list/AssetListPanel';
import { DetailPanel } from '../detail/DetailPanel';
import { useAdminStore } from '../../stores/adminStore';
import { getTextModelName, getImageModelName } from '../../services/adminAIService';

export const AdminLayout: React.FC = () => {
  const selectedProjectId = useAdminStore((s) => s.selectedProjectId);

  return (
    <div className="admin-layout">
      {/* Top bar */}
      <div className="admin-topbar">
        <span className="admin-topbar-title">Asset Admin</span>
        <div className="admin-topbar-right">
          {selectedProjectId && (
            <span className="admin-badge blue" style={{ fontSize: 11 }}>
              {selectedProjectId}
            </span>
          )}
          <span>Text: {getTextModelName()}</span>
          <span style={{ color: '#334155' }}>|</span>
          <span>Image: {getImageModelName()}</span>
        </div>
      </div>

      {/* Three columns */}
      <AdminSidebar />
      <AssetListPanel />
      <DetailPanel />
    </div>
  );
};
