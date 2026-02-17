import { RenjianShuangchengEngine } from './engine';

export const RenjianShuangchengProject = {
  id: 'renjian-shuangcheng',
  name: '人间双程 / When We Grow Old',
  version: '0.1.0',
  entryComponent: RenjianShuangchengEngine,
  onProjectExit: (data: any) => {
    console.log('Renjian Shuangcheng Project Exited. Final state:', data);
  }
};
