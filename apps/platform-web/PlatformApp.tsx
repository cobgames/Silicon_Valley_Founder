import React from 'react';
import './platform.css';
import { PlatformRouter } from './PlatformRouter';

export const PlatformApp: React.FC = () => {
  return (
    <div className="platform-shell">
      <PlatformRouter />
    </div>
  );
};
