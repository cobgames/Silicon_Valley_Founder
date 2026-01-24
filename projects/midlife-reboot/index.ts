import { MidlifeRebootEngine } from './engine';

export const MidlifeRebootProject = {
  id: 'midlife-reboot',
  name: 'Midlife Reboot / 中年再启',
  version: '0.1.0',
  entryComponent: MidlifeRebootEngine,
  onProjectExit: (data: any) => {
    console.log('Midlife Reboot Project Exited. Final state:', data);
  }
};
