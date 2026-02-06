import React from 'react';
import ReactDOM from 'react-dom/client';
import PlatformApp from './App';
import { LifeTheaterRouter } from './apps/life-theater-web/LifeTheaterRouter';
import { AdminRouter } from './apps/admin-web/AdminRouter';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error("Could not find root element");

const root = ReactDOM.createRoot(rootElement);
const appParam = new URLSearchParams(window.location.search).get('app');
// 默认使用 life-theater，通过 ?app=platform 切换到平台模式，?app=admin 切换到管理工具
const RootApp = appParam === 'admin' ? AdminRouter : appParam === 'platform' ? PlatformApp : LifeTheaterRouter;
root.render(
  <React.StrictMode>
    <RootApp />
  </React.StrictMode>
);
