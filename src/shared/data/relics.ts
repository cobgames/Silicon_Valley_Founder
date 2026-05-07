import { Relic } from '../types';

export const RELICS: Relic[] = [
  {
    id: 'relic_gold_pot',
    name: '第一桶金',
    description: '证明你曾富有过。虽然最后可能都赔光了。',
    icon: '⚱️',
    condition: { stat_max_reached: 'money' },
  },
  {
    id: 'relic_mars_ticket',
    name: '火星船票',
    description: '它是单程的。希望你喜欢吃土豆。',
    icon: '🎫',
    condition: { ending_id: 'end_mars' },
  },
  {
    id: 'relic_broken_key',
    name: 'F5 键帽',
    description: '纪念那些在此刻崩溃的服务器和程序员。',
    icon: '⌨️',
    condition: { ending_id: 'end_sanity_min' }, // ICU Ending
  },
  {
    id: 'relic_neural_chip',
    name: '神经芯片',
    description: '它还在跳动，仿佛有自己的意识。',
    icon: '💾',
    condition: { ending_id: 'end_ai_rebellion' },
  },
  {
    id: 'relic_toilet_paper',
    name: '金箔手纸',
    description: '马桶帝国的至高权杖。',
    icon: '🧻',
    condition: { ending_id: 'end_toilet_king' },
  },
  {
    id: 'relic_island_flag',
    name: '建国旗帜',
    description: '你自己设计的国旗，审美非常独特。',
    icon: '🏴‍☠️',
    condition: { ending_id: 'end_island_king' },
  },
  {
    id: 'relic_cat_nip',
    name: '极品猫薄荷',
    description: '统治人类的秘密武器。',
    icon: '🌿',
    condition: { ending_id: 'end_cat_world' },
  },
  {
    id: 'relic_unicorn',
    name: '独角兽角',
    description: '只有最完美的创始人才能拥有它。',
    icon: '🦄',
    condition: { ending_id: 'end_unicorn_king' },
  },
];
