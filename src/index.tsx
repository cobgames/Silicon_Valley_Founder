import React, { Suspense, lazy } from 'react';
import ReactDOM from 'react-dom/client';
import PlatformApp from './App';
import { I18nProvider } from '@shared/i18n/provider';
import { BackendReadinessGate } from '@shared/components/BackendReadinessGate';
import { ErrorBoundary } from '@shared/components/ErrorBoundary';
import { initBrowserSentry } from '@shared/services/observability/sentry';

initBrowserSentry();

// AdminRouter / LifeTheaterRouter are loaded only when the URL routes to
// them — keeps the player's first-paint bundle lean (ADR-0009 §5).
const LifeTheaterRouter = lazy(() =>
  import('@app/life-theater-web/LifeTheaterRouter').then((m) => ({
    default: m.LifeTheaterRouter,
  })),
);
const AdminRouter = lazy(() =>
  import('@app/admin-web/AdminRouter').then((m) => ({ default: m.AdminRouter })),
);

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Could not find root element');

const root = ReactDOM.createRoot(rootElement);

function resolveRootApp(): React.ComponentType {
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

const SuspenseFallback: React.FC = () => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100vh',
      color: '#7A736B',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      fontSize: 14,
      letterSpacing: 1.2,
    }}
  >
    Loading…
  </div>
);

root.render(
  <React.StrictMode>
    <ErrorBoundary boundaryName="root">
      <I18nProvider>
        <BackendReadinessGate>
          <Suspense fallback={<SuspenseFallback />}>
            <RootApp />
          </Suspense>
        </BackendReadinessGate>
      </I18nProvider>
    </ErrorBoundary>
  </React.StrictMode>,
);
