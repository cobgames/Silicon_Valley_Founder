import React from 'react';
import ReactDOM from 'react-dom/client';
import PlatformApp from './App';
import { LifeTheaterRouter } from '@app/life-theater-web/LifeTheaterRouter';
import { AdminRouter } from '@app/admin-web/AdminRouter';
import { I18nProvider } from '@shared/i18n/provider';
import { BackendReadinessGate } from '@shared/components/BackendReadinessGate';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Could not find root element');

const root = ReactDOM.createRoot(rootElement);

function resolveRootApp() {
  const url = new URL(window.location.href);
  const appParam = url.searchParams.get('app');
  const path = url.pathname.replace(/\/+$/, '') || '/';

  // 兼容旧入口参数，优先级高于路径判断
  if (appParam === 'admin') return AdminRouter;
  if (appParam === 'platform') return PlatformApp;
  if (appParam === 'life-theater') return LifeTheaterRouter;

  if (path === '/admin' || path.startsWith('/admin/')) return AdminRouter;
  if (path === '/life-theater' || path.startsWith('/life-theater/')) return LifeTheaterRouter;

  // 默认主入口：platform
  return PlatformApp;
}

const RootApp = resolveRootApp();
root.render(
  <React.StrictMode>
    <I18nProvider>
      <BackendReadinessGate>
        <RootApp />
      </BackendReadinessGate>
    </I18nProvider>
  </React.StrictMode>,
);
