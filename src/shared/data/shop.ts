import { ShopItem } from '../types';

export const SHOP_ITEMS: ShopItem[] = [
  {
    id: 'perk_coffee',
    name: '意式浓缩',
    description: '在这个不睡觉的行业，咖啡是合法的兴奋剂。Sanity +15',
    price: 100,
    icon: '☕',
    effect: { sanity: 15 },
  },
  {
    id: 'perk_angel',
    name: '天使投资',
    description: '既然是天使，当然不在乎回报（大概）。Money +15',
    price: 150,
    icon: '👼',
    effect: { money: 15 },
  },
  {
    id: 'perk_pr',
    name: '水军套餐',
    description: '包含 1000 个好评和 50 篇通稿。Hype +15',
    price: 100,
    icon: '📢',
    effect: { hype: 15 },
  },
  {
    id: 'perk_team',
    name: '团建披萨',
    description: '没有什么是披萨解决不了的，如果有，就加芝士。Team +15',
    price: 100,
    icon: '🍕',
    effect: { team: 15 },
  },
];
