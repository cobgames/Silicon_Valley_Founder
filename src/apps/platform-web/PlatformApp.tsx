import React from 'react';
import './platform.css';
import { PlatformRouter } from './PlatformRouter';

export const PlatformApp: React.FC = () => {
  return (
    <div className="platform-shell platform-shell-responsive" data-surface="h5-pc">
      <PlatformRouter />
    </div>
  );
};
