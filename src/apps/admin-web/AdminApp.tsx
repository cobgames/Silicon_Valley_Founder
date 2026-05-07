import React, { useEffect } from 'react';
import { useAdminStore } from './stores/adminStore';
import { AdminLayout } from './components/layout/AdminLayout';
import { parseHash } from './routes';
import './admin.css';

const AdminApp: React.FC = () => {
  const init = useAdminStore((s) => s.init);
  const selectProject = useAdminStore((s) => s.selectProject);
  const selectCategory = useAdminStore((s) => s.selectCategory);
  const selectAsset = useAdminStore((s) => s.selectAsset);
  const seriesIds = useAdminStore((s) => s.seriesIds);

  useEffect(() => {
    init();
  }, [init]);

  // Restore navigation from hash on init
  useEffect(() => {
    if (seriesIds.length === 0) return;
    const route = parseHash(window.location.hash);
    if (route.projectId && seriesIds.includes(route.projectId)) {
      selectProject(route.projectId);
      selectCategory(route.category);
      if (route.assetId) selectAsset(route.assetId);
    }
  }, [seriesIds, selectProject, selectCategory, selectAsset]);

  return (
    <div className="admin-root">
      <AdminLayout />
    </div>
  );
};

export default AdminApp;
