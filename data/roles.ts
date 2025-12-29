
import { Role } from '../types';

export const ROLES: Role[] = [
  {
    id: "role_default",
    name: "草根创业者",
    description: "在这个疯狂的硅谷，平凡就是最大的罪过。你只有一台旧电脑和一腔热血。",
    price: 0,
    icon: "🤓",
    start_stats: { money: 40, sanity: 50, team: 30, hype: 10 },
    start_tags: ["newbie"],
    avatar_prompt: "young tech founder geeky glasses hoodie"
  },
  {
    id: "role_programmer",
    name: "全栈大神",
    description: "发际线与代码质量成反比。你可以一个人干掉一个师，但沟通能力是负数。",
    price: 500,
    icon: "👨‍💻",
    start_stats: { money: 20, sanity: 30, team: 80, hype: 5 },
    start_tags: ["tech_genius", "introvert"],
    avatar_prompt: "hacker cyber punk dark circles keyboard"
  },
  {
    id: "role_rich_kid",
    name: "煤老板之子",
    description: "钱对你来说只是数字。你来创业只是为了向老爸证明你不只会花钱。",
    price: 1500,
    icon: "🤑",
    start_stats: { money: 95, sanity: 80, team: 20, hype: 40 },
    start_tags: ["rich_kid_buff", "arrogant"],
    avatar_prompt: "wealthy young man silk suit gold watch"
  },
  {
    id: "role_influencer",
    name: "过气网红",
    description: "懂流量，不懂逻辑。自带 500 万僵尸粉进场。",
    price: 2000,
    icon: "🤳",
    start_stats: { money: 30, sanity: 40, team: 10, hype: 90 },
    start_tags: ["clout_chaser", "internet_celebrity"],
    avatar_prompt: "beauty influencer ring light selfie"
  },
  {
    id: "role_scammer",
    name: "PPT 建筑师",
    description: "产品还没写一行，你就已经想好了敲钟时的演讲稿。你的特长是‘重新定义’。",
    price: 2500,
    icon: "🤥",
    start_stats: { money: 50, sanity: 60, team: 10, hype: 70 },
    start_tags: ["scammer_vibes", "fraud_expert"],
    avatar_prompt: "slick salesman sharp suit fake smile"
  },
  {
    id: "role_musk_fan",
    name: "火星信徒",
    description: "你每天要看三次马斯克的推特。你认为如果你够努力，他就会带你去殖民火星。",
    price: 3000,
    icon: "🚀",
    start_stats: { money: 20, sanity: 40, team: 20, hype: 60 },
    start_tags: ["musk_follower"],
    avatar_prompt: "tech bro space x tshirt cheering"
  },
  {
    id: "role_boomer",
    name: "退休高管",
    description: "你还记得用软盘的时代。你认为现在的年轻人都不够‘硬核’。",
    price: 4000,
    icon: "👴",
    start_stats: { money: 80, sanity: 60, team: 40, hype: 20 },
    start_tags: ["boomer_energy"],
    avatar_prompt: "old man gray hair high end suit glasses"
  },
  {
    id: "role_lizard",
    name: "匿名蜥蜴人",
    description: "你的人类伪装天衣无缝。你的目标是观察（并最终控制）这个文明的经济。",
    price: 5000,
    icon: "🦎",
    start_stats: { money: 100, sanity: 100, team: 10, hype: 10 },
    start_tags: ["lizard_disguise"],
    avatar_prompt: "man with slightly green skin reptilian eyes"
  },
  {
    id: "role_time_traveler",
    name: "时间旅行者",
    description: "你来自 2077 年。你知道哪个币会涨，哪家公司会倒，但时间管理局盯着你。",
    price: 8000,
    icon: "⏳",
    start_stats: { money: 10, sanity: 20, team: 10, hype: 30 },
    start_tags: ["time_traveler"],
    avatar_prompt: "futuristic person glowing blue eyes tech gear"
  },
  {
    id: "role_cat",
    name: "喵星 CEO",
    description: "人类无法拒绝你的可爱。你只需要卖萌，投资人就会乖乖掏钱。",
    price: 15000,
    icon: "🐱",
    start_stats: { money: 10, sanity: 100, team: 90, hype: 80 },
    start_tags: ["is_cat"],
    avatar_prompt: "tabby cat wearing tie sitting at desk"
  }
];
