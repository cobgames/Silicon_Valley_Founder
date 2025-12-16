
import { Role } from '../types';

export const ROLES: Role[] = [
  {
    id: "role_default",
    name: "普通创业者",
    description: "毫无背景的草根。在这个疯狂的硅谷，平庸就是原罪。",
    price: 0,
    icon: "🤓",
    start_stats: { money: 50, sanity: 50, team: 50, hype: 10 },
    start_tags: [],
    avatar_prompt: "A generic tech startup founder glasses hoodie"
  },
  {
    id: "role_rich_kid",
    name: "煤老板之子",
    description: "除了钱一无所有。员工们表面叫你总，背地里叫你散财童子。",
    price: 100,
    icon: "🤑",
    start_stats: { money: 90, sanity: 70, team: 30, hype: 30 },
    start_tags: ["rich_kid_buff"],
    avatar_prompt: "A wealthy young man in a golden suit sunglasses"
  },
  {
    id: "role_influencer",
    name: "过气网红",
    description: "自带 500 万僵尸粉进场。懂流量，不懂代码。",
    price: 250,
    icon: "🤳",
    start_stats: { money: 40, sanity: 40, team: 30, hype: 70 },
    start_tags: ["internet_celebrity"],
    avatar_prompt: "A social media influencer taking a selfie colorful hair"
  },
  {
    id: "role_boomer",
    name: "退休大爷",
    description: "拆迁暴发户。想搞‘互联网+’，但只会用 Excel，还在群里发‘早安’表情包。",
    price: 500,
    icon: "👴",
    start_stats: { money: 80, sanity: 60, team: 20, hype: 0 },
    start_tags: ["boomer_energy"],
    avatar_prompt: "old man polo shirt holding tea cup office"
  },
  {
    id: "role_programmer",
    name: "全栈大神",
    description: "技术大牛，发际线与代码质量成反比。社交能力为负。",
    price: 800,
    icon: "👨‍💻",
    start_stats: { money: 30, sanity: 20, team: 80, hype: 10 },
    start_tags: ["tech_genius"],
    avatar_prompt: "A stereotypical hacker with dark circles hoodie matrix"
  },
  {
    id: "role_scammer",
    name: "PPT 艺术家",
    description: "前‘区块链布道者’。擅长把空气卖出黄金价。",
    price: 1200,
    icon: "🤡",
    start_stats: { money: 20, sanity: 60, team: 20, hype: 80 },
    start_tags: ["fraud_started"],
    avatar_prompt: "A shady businessman with a long nose purple suit"
  },
  {
    id: "role_lizard",
    name: "蜥蜴人",
    description: "你来自 Z 星球。这副人类皮囊有点痒，你要小心别在发布会上吐出信子。",
    price: 2000,
    icon: "🦎",
    start_stats: { money: 70, sanity: 30, team: 40, hype: 60 },
    start_tags: ["lizard_disguise"],
    avatar_prompt: "mark zuckerberg lizard eyes green skin suit"
  },
  {
    id: "role_time_traveler",
    name: "穿越者",
    description: "来自 2077 年。你知道所有风口，但你的任何举动都可能导致时间线崩塌。",
    price: 3500,
    icon: "⏳",
    start_stats: { money: 10, sanity: 40, team: 50, hype: 100 },
    start_tags: ["time_traveler"],
    avatar_prompt: "futuristic cyberpunk visor glowing clothes"
  },
  {
    id: "role_cat",
    name: "喵星人 CEO",
    description: "一只真正的橘猫。你不会写代码，只会踩键盘，但人类就是无法拒绝你。",
    price: 5000,
    icon: "🐱",
    start_stats: { money: 30, sanity: 100, team: 90, hype: 80 },
    start_tags: ["is_cat"],
    avatar_prompt: "orange tabby cat wearing a small suit and tie"
  },
  {
    id: "role_musk_fan",
    name: "火星信徒",
    description: "马斯克的狂热粉。每天发推特 @ElonMusk 求关注。",
    price: 8000, // Price increased as a joke
    icon: "🚀",
    start_stats: { money: 40, sanity: 40, team: 40, hype: 50 },
    start_tags: ["musk_noticed"],
    avatar_prompt: "A super fan with a Doge shirt space helmet"
  }
];
