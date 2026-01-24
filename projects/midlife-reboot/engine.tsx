import React from 'react';
import { PgcSeriesEngine } from '../pgc-series/PgcSeriesEngine';

interface MidlifeRebootEngineProps {
  onExit: (data: any) => void;
}

export const MidlifeRebootEngine: React.FC<MidlifeRebootEngineProps> = ({ onExit }) => {
  return <PgcSeriesEngine seriesId="midlife-reboot" onExit={onExit} />;
};
