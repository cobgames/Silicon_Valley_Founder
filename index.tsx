import React from 'react';
import ReactDOM from 'react-dom/client';
import PlatformApp from './App';
import { LifeTheaterRouter } from './apps/life-theater-web/LifeTheaterRouter';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error("Could not find root element");

const root = ReactDOM.createRoot(rootElement);
const appParam = new URLSearchParams(window.location.search).get('app');
const RootApp = appParam === 'life-theater' ? LifeTheaterRouter : PlatformApp;
root.render(
  <React.StrictMode>
    <RootApp />
  </React.StrictMode>
);
