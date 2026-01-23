import { WarringRealmsEngine } from './engine';

export const WarringRealmsProject = {
  id: 'warring-realms',
  name: '诸国权谋 / Warring Realms',
  version: '1.0.0',
  entryComponent: WarringRealmsEngine,
  onProjectExit: (data: any) => {
    console.log('Warring Realms Project Exited. Final state:', data);
  }
};

