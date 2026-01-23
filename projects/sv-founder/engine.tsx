import React from 'react';
import { PgcSeriesEngine } from '../pgc-series/PgcSeriesEngine';

interface SVFounderEngineProps {
  onExit: (data: any) => void;
}

/**
 * SVFounderEngine is a thin wrapper over the reusable PGC series engine.
 */
export const SVFounderEngine: React.FC<SVFounderEngineProps> = ({ onExit }) => {
  return <PgcSeriesEngine seriesId="sv-founder" onExit={onExit} />;
};

