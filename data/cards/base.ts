
import { Card } from '../../types';

export const GENERIC_CARDS: Card[] = [
  {
    id: "gen_001",
    category: "MANAGEMENT",
    text: "你的联合创始人想在办公室养一只‘解压羊驼’，以此提升团队士气。",
    weight: 30,
    image_prompt: "alpaca in office wearing tie",
    left: { text: "太乱了，拒绝", effects: { team: -10, sanity: 5 } },
    right: { text: "准了！(可爱)", effects: { team: 20, money: -5, sanity: 10 } }
  },
  {
    id: "gen_002",
    category: "TECH",
    text: "一位大神程序员表示，如果再不把代码从 PHP 迁移到 Rust，他明天就辞职。",
    weight: 30,
    image_prompt: "angry programmer laptop broken",
    left: { text: "PHP 是最好的语言", effects: { team: -20, sanity: -5 } },
    right: { text: "听你的，迁移！", effects: { team: 15, money: -15, sanity: -10 } }
  },
  {
    id: "gen_003",
    category: "FINANCE",
    text: "一个自称‘天使’的投资人想用 10 万块买你 50% 的股份。他看起来像个骗子。",
    weight: 40,
    image_prompt: "shady businessman briefcase cash",
    left: { text: "滚远点", effects: { hype: 5 } },
    right: { text: "救急要紧", effects: { money: 10, team: -10, hype: -10 } }
  },
  {
    id: "gen_004",
    category: "HYPE",
    text: "你在推特上发表了关于‘元宇宙已死’的激进言论，引起了巨大争议。",
    weight: 35,
    image_prompt: "social media notification fire",
    left: { text: "删帖认怂", effects: { hype: -15, sanity: 5 } },
    right: { text: "硬刚到底", effects: { hype: 25, sanity: -15 } }
  },
  {
    id: "gen_005",
    category: "HEALTH",
    text: "你已经连续 48 小时没睡觉了。面前的咖啡杯开始对你说话。",
    weight: 45,
    image_prompt: "talking coffee cup steam face",
    left: { text: "强撑着写代码", effects: { sanity: -20, money: 5 } },
    right: { text: "立刻睡觉", effects: { sanity: 20, hype: -10 } }
  },
  {
    id: "gen_006",
    category: "LEGAL",
    text: "某大厂状告我们的 Logo 侵权，因为他们也用了一个圆形。",
    weight: 30,
    image_prompt: "court gavel building",
    left: { text: "破财消灾", effects: { money: -20, hype: -5 } },
    right: { text: "法庭见！", effects: { money: -10, sanity: -15, hype: 10 } }
  }
];
