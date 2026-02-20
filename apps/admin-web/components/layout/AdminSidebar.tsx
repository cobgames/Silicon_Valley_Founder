import React from 'react';
import { useAdminStore } from '../../stores/adminStore';
import type { AssetCategory } from '../../types';
import { useI18n } from '@/src/i18n/useI18n';

export const AdminSidebar: React.FC = () => {
  const { t } = useI18n();
  const projects = useAdminStore((s) => s.projects);
  const selectedProjectId = useAdminStore((s) => s.selectedProjectId);
  const selectedCategory = useAdminStore((s) => s.selectedCategory);
  const selectProject = useAdminStore((s) => s.selectProject);
  const selectCategory = useAdminStore((s) => s.selectCategory);
  const projectData = useAdminStore((s) => s.projectData);
  const categories: { key: AssetCategory; label: string; icon: string }[] = [
    { key: 'roles', label: t('admin.sidebar.roles'), icon: '👤' },
    { key: 'cards', label: t('admin.sidebar.cards'), icon: '🃏' },
    { key: 'endings', label: t('admin.sidebar.endings'), icon: '🏁' },
    { key: 'stats', label: t('admin.sidebar.stats'), icon: '🧩' },
  ];

  const currentProject = selectedProjectId ? projectData[selectedProjectId] : null;

  return (
    <div className="admin-sidebar">
      {/* Projects */}
      <div className="admin-sidebar-section">
        <div className="admin-sidebar-label">{t('admin.sidebar.projects')}</div>
        {projects.map((p) => (
          <div
            key={p.id}
            className={`admin-sidebar-item${p.id === selectedProjectId ? ' active' : ''}`}
            onClick={() => selectProject(p.id)}
          >
            <span>{p.title.slice(0, 20)}</span>
          </div>
        ))}
      </div>

      {/* Categories */}
      {currentProject && (
        <div className="admin-sidebar-section">
          <div className="admin-sidebar-label">{t('admin.sidebar.categories')}</div>
          {categories.map((cat) => {
            const bundle = currentProject.bundle;
            let count = 0;
            if (cat.key === 'roles') count = bundle.roles?.length ?? 0;
            else if (cat.key === 'cards') count = bundle.cards.length;
            else if (cat.key === 'endings') count = bundle.endings.length;
            else if (cat.key === 'stats') count = bundle.ruleset.stats?.length ?? 4;

            return (
              <div
                key={cat.key}
                className={`admin-sidebar-item${cat.key === selectedCategory ? ' active' : ''}`}
                onClick={() => selectCategory(cat.key)}
              >
                <span>{cat.icon}</span>
                <span>{cat.label}</span>
                <span className="count">{count}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
