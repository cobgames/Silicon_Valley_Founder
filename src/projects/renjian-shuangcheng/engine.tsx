import React from 'react';
import { PgcSeriesEngine } from '../pgc-series/PgcSeriesEngine';

interface RenjianShuangchengEngineProps {
  onExit: (data: any) => void;
}

export const RenjianShuangchengEngine: React.FC<RenjianShuangchengEngineProps> = ({ onExit }) => {
  return <PgcSeriesEngine seriesId="renjian-shuangcheng" onExit={onExit} />;
};
