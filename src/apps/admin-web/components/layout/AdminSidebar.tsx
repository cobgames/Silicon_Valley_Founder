import React from 'react';
import { useAdminStore, SYSTEM_ASSETS_PROJECT_ID } from '../../stores/adminStore';
import type { AssetCategory } from '../../types';
import { SYSTEM_ASSET_CATEGORIES, SYSTEM_ASSET_GROUPS } from '../../types';
import { useI18n } from '@shared/i18n/useI18n';

const REGULAR_CATEGORIES: { key: AssetCategory; labelKey: string; icon: string }[] = [
  { key: 'roles', labelKey: 'admin.sidebar.roles', icon: '👤' },
  { key: 'cards', labelKey: 'admin.sidebar.cards', icon: '🃏' },
  { key: 'endings', labelKey: 'admin.sidebar.endings', icon: '🏁' },
  { key: 'stats', labelKey: 'admin.sidebar.stats', icon: '🧩' },
];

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

export const AdminSidebar: React.FC = () => {
  const { t } = useI18n();
  const projects = useAdminStore((s) => s.projects);
  const selectedProjectId = useAdminStore((s) => s.selectedProjectId);
  const selectedCategory = useAdminStore((s) => s.selectedCategory);
  const selectedPlatformGroup = useAdminStore((s) => s.selectedPlatformGroup);
  const selectedPlatformCategoryId = useAdminStore((s) => s.selectedPlatformCategoryId);
  const selectProject = useAdminStore((s) => s.selectProject);
  const selectCategory = useAdminStore((s) => s.selectCategory);
  const selectPlatformGroup = useAdminStore((s) => s.selectPlatformGroup);
  const selectPlatformCategory = useAdminStore((s) => s.selectPlatformCategory);
  const projectData = useAdminStore((s) => s.projectData);
  const platformResources = useAdminStore((s) => s.platformResources);

  const isSystemProject = selectedProjectId === SYSTEM_ASSETS_PROJECT_ID;
  const currentProject = selectedProjectId ? projectData[selectedProjectId] : null;

  return (
    <div className="admin-sidebar">
      <div className="admin-sidebar-section">
        <div className="admin-sidebar-label">{t('admin.sidebar.projects')}</div>
        {projects.map((p) => (
          <div
            key={p.id}
            className={`admin-sidebar-item${p.id === selectedProjectId ? ' active' : ''}`}
            onClick={() => selectProject(p.id)}
          >
            <span>
              {(p.id === SYSTEM_ASSETS_PROJECT_ID ? t('admin.system.project') : p.title).slice(
                0,
                28,
              )}
            </span>
          </div>
        ))}
      </div>

      {isSystemProject ? (
        <>
          <div className="admin-sidebar-section">
            <div className="admin-sidebar-label">
              {t('admin.sidebar.resourceGroups', undefined, 'Resource Groups')}
            </div>
            {SYSTEM_ASSET_GROUPS.map((groupId) => {
              const count = platformResources.filter((item) => item.group === groupId).length;
              return (
                <div
                  key={groupId}
                  className={`admin-sidebar-item${groupId === selectedPlatformGroup ? ' active' : ''}`}
                  onClick={() => selectPlatformGroup(groupId)}
                >
                  <span>{t(SYSTEM_GROUP_LABELS[groupId], undefined, groupId)}</span>
                  <span className="count">{count}</span>
                </div>
              );
            })}
          </div>

          <div className="admin-sidebar-section">
            <div className="admin-sidebar-label">{t('admin.sidebar.categories')}</div>
            {SYSTEM_ASSET_CATEGORIES.map((categoryId) => {
              const count = platformResources.filter(
                (item) => item.group === selectedPlatformGroup && item.categoryId === categoryId,
              ).length;
              return (
                <div
                  key={categoryId}
                  className={`admin-sidebar-item${
                    selectedCategory === 'platform_resources' &&
                    categoryId === selectedPlatformCategoryId
                      ? ' active'
                      : ''
                  }`}
                  onClick={() => {
                    selectCategory('platform_resources');
                    selectPlatformCategory(categoryId);
                  }}
                >
                  <span>{t(SYSTEM_CATEGORY_LABELS[categoryId], undefined, categoryId)}</span>
                  <span className="count">{count}</span>
                </div>
              );
            })}
          </div>
        </>
      ) : null}

      {!isSystemProject && currentProject ? (
        <div className="admin-sidebar-section">
          <div className="admin-sidebar-label">{t('admin.sidebar.categories')}</div>
          {REGULAR_CATEGORIES.map((cat) => {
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
                <span>{t(cat.labelKey)}</span>
                <span className="count">{count}</span>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
};
