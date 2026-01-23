import React from 'react';
import { PgcSeriesEngine } from '../pgc-series/PgcSeriesEngine';

interface WarringRealmsEngineProps {
  onExit: (data: any) => void;
}

export const WarringRealmsEngine: React.FC<WarringRealmsEngineProps> = ({ onExit }) => {
  return <PgcSeriesEngine seriesId="warring-realms" onExit={onExit} />;
};

