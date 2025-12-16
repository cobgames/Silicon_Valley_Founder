
import { Card } from '../../types';

export const ROLE_CARDS: Card[] = [
  // 1. PROGRAMMER (Tech Genius)
  {
    id: "role_dev_001",
    category: "ROLE_DEV",
    conditions: { has_tag: ["tech_genius"] },
    text: "服务器报错 500。你能在一分钟内修好它，但需要献祭你的发际线。",
    weight: 100,
    image_prompt: "hacker matrix code rain",
    left: { text: "找个实习生背锅", effects: { team: -10, sanity: 5 } },
    right: { text: "亲自修复 (掉发)", effects: { team: 20, sanity: -10, hype: 5 } }
  },
  {
    id: "role_dev_002",
    category: "ROLE_DEV",
    conditions: { has_tag: ["tech_genius"] },
    text: "产品经理提了一个‘根据手机壳颜色改变 App 主题’的需求。",
    weight: 100,
    image_prompt: "product manager stupid idea",
    left: { text: "拿键盘砸他", effects: { sanity: 10, team: -10 } },
    right: { text: "含泪做完", effects: { sanity: -20, money: 5 } }
  },
  {
    id: "role_dev_003",
    category: "ROLE_DEV",
    conditions: { has_tag: ["tech_genius"] },
    text: "你的机械键盘轴体坏了，没有那清脆的咔哒声你无法思考。",
    weight: 80,
    image_prompt: "broken mechanical keyboard key",
    left: { text: "用薄膜键盘凑合", effects: { sanity: -15, team: -5 } },
    right: { text: "定制 HHKB (3000元)", effects: { money: -5, sanity: 15 } }
  },

  // 2. RICH KID (Rich Kid Buff)
  {
    id: "role_rich_001",
    category: "ROLE_RICH",
    conditions: { has_tag: ["rich_kid_buff"] },
    text: "老爸打电话来：‘崽，钱还够花吗？不够我再打 500 万。’",
    weight: 80,
    image_prompt: "dad calling piles of cash",
    left: { text: "我要靠自己！", effects: { sanity: 10, money: -5 } },
    right: { text: "谢谢爸爸！", effects: { money: 30, hype: -5, team: -5 } } // Team hates nepotism
  },
  {
    id: "role_rich_002",
    category: "ROLE_RICH",
    conditions: { has_tag: ["rich_kid_buff"] },
    text: "你觉得办公室太寒酸，想把椅子全换成赫曼米勒 (Herman Miller)。",
    weight: 80,
    image_prompt: "luxury office chair gold",
    left: { text: "还是坐板凳吧", effects: { team: -5 } },
    right: { text: "换！全员顶配", effects: { money: -20, team: 20, hype: 10 } }
  },

  // 3. INFLUENCER (Internet Celebrity)
  {
    id: "role_inf_001",
    category: "ROLE_INF",
    conditions: { has_tag: ["internet_celebrity"] },
    text: "要在公司开例会时开直播吗？粉丝们想看‘霸道总裁’的一天。",
    weight: 100,
    image_prompt: "streaming phone setup office",
    left: { text: "专注工作", effects: { hype: -10, team: 5 } },
    right: { text: "老铁们双击666", effects: { hype: 20, team: -10, sanity: -5 } }
  },
  {
    id: "role_inf_002",
    category: "ROLE_INF",
    conditions: { has_tag: ["internet_celebrity"] },
    text: "有粉丝爆料你曾经在初中时没写作业。你要塌房了？",
    weight: 80,
    image_prompt: "scandal newspaper headline",
    left: { text: "装死不回应", effects: { hype: -15 } },
    right: { text: "直播道歉并带货", effects: { hype: 10, money: 10, sanity: -10 } }
  },

  // 4. BOOMER (Retired, Old School)
  {
    id: "role_boomer_001",
    category: "ROLE_BOOMER",
    conditions: { has_tag: ["boomer_energy"] },
    text: "你在公司大群里发了一张‘早安，奋斗！’的荷花表情包。",
    weight: 100,
    image_prompt: "lotus flower good morning text",
    left: { text: "觉得很温馨", effects: { team: -10, sanity: 5 } }, // Gen Z hates this
    right: { text: "发红包致歉", effects: { money: -5, team: 10 } }
  },
  {
    id: "role_boomer_002",
    category: "ROLE_BOOMER",
    conditions: { has_tag: ["boomer_energy"] },
    text: "设计师把 PPT 字体做太小了，你完全看不见。",
    weight: 80,
    image_prompt: "old man squinting at monitor",
    left: { text: "换 30 号字！加粗！", effects: { hype: -10, team: -5 } }, // Ugly design
    right: { text: "戴上老花镜", effects: { sanity: -5 } }
  },
  {
    id: "role_boomer_003",
    category: "ROLE_BOOMER",
    conditions: { has_tag: ["boomer_energy"] },
    text: "员工建议买‘人体工学椅’，你觉得那是乱花钱。",
    weight: 80,
    image_prompt: "wooden stool vs ergonomic chair",
    left: { text: "坐硬板凳对腰好", effects: { team: -20, money: 5 } },
    right: { text: "现在的年轻人真娇气...", effects: { money: -10, team: 5 } }
  },

  // 5. LIZARD PERSON (Alien Disguise)
  {
    id: "role_lizard_001",
    category: "ROLE_LIZARD",
    conditions: { has_tag: ["lizard_disguise"] },
    text: "你的伪装皮肤有点干裂了，如果不保养可能会在会议上掉皮。",
    weight: 100,
    image_prompt: "human skin mask peeling off",
    left: { text: "去厕所涂胶水", effects: { sanity: 10, team: -5 } },
    right: { text: "不管，掉就掉", effects: { hype: -20, team: -20, sanity: -10 } }
  },
  {
    id: "role_lizard_002",
    category: "ROLE_LIZARD",
    conditions: { has_tag: ["lizard_disguise"] },
    text: "光明会总部发来密电：‘需要更多人类数据来训练主脑’。",
    weight: 80,
    image_prompt: "illuminati pyramid eye hologram",
    left: { text: "拒绝，我有良心", effects: { money: -20, sanity: 10 } },
    right: { text: "出售用户隐私", effects: { money: 50, hype: -10, team: -10 } }
  },
  {
    id: "role_lizard_003_end",
    category: "ROLE_LIZARD",
    text: "你在直播时不小心眨了一下瞬膜（眼睑）。弹幕炸了：‘他是蜥蜴人！’",
    weight: 200,
    conditions: { has_tag: ["lizard_disguise"] },
    is_urgent: true,
    image_prompt: "reptile eye close up",
    left: { text: "那是特效！", effects: { hype: -30 } },
    right: { text: "不再伪装 (结局)", effects: {}, trigger_ending: "end_lizard_reveal" }
  },

  // 6. TIME TRAVELER (Future Knowledge)
  {
    id: "role_time_001",
    category: "ROLE_TIME",
    conditions: { has_tag: ["time_traveler"] },
    text: "你记得明天某只股票会暴涨 500%。",
    weight: 100,
    image_prompt: "stock ticker green arrow future",
    left: { text: "全仓买入！", effects: { money: 30, sanity: -10 } }, // Stressful to mess with time
    right: { text: "不能干涉历史", effects: { sanity: 5, money: -5 } }
  },
  {
    id: "role_time_002",
    category: "ROLE_TIME",
    conditions: { has_tag: ["time_traveler"] },
    text: "你现在的产品在 2030 年会导致人类智商下降 50%。",
    weight: 80,
    image_prompt: "dystopian future dumb people",
    left: { text: "立刻停运", effects: { money: -20, hype: -20 } },
    right: { text: "管他呢，赚钱要紧", effects: { money: 20, sanity: -20 } }
  },
  {
    id: "role_time_003_end",
    category: "ROLE_TIME",
    text: "时间管理局的特工找到了你。‘你对时间线的干扰太多了。’",
    weight: 200,
    conditions: { has_tag: ["time_traveler"], min_turn: 30 },
    is_urgent: true,
    image_prompt: "men in black with neuralyzer",
    left: { text: "逃跑！去侏罗纪", effects: { sanity: -20, team: -20 } },
    right: { text: "接受抹除 (结局)", effects: {}, trigger_ending: "end_time_collapse" }
  },

  // 7. CAT CEO (Meow)
  {
    id: "role_cat_001",
    category: "ROLE_CAT",
    conditions: { has_tag: ["is_cat"] },
    text: "需要签署一份融资协议。但你只想在文件上磨爪子。",
    weight: 100,
    image_prompt: "cat scratching paper contract",
    left: { text: "按个爪印 (签名)", effects: { money: 20, hype: 10 } }, // Cute factor
    right: { text: "撕碎它！", effects: { money: -10, sanity: 10 } }
  },
  {
    id: "role_cat_002",
    category: "ROLE_CAT",
    conditions: { has_tag: ["is_cat"] },
    text: "开会时，一只红色的激光笔点出现在墙上。你控制不住自己。",
    weight: 80,
    image_prompt: "cat chasing red laser pointer",
    left: { text: "保持高冷 CEO 形象", effects: { sanity: -20 } },
    right: { text: "扑过去！抓！", effects: { team: 10, hype: 10, sanity: 20 } } // Employees love it
  },
  {
    id: "role_cat_003",
    category: "ROLE_CAT",
    conditions: { has_tag: ["is_cat"] },
    text: "键盘暖烘烘的，你想在服务器机柜上睡一觉。",
    weight: 80,
    image_prompt: "cat sleeping on server rack",
    left: { text: "去睡猫窝", effects: { sanity: -5 } },
    right: { text: "睡机柜 (导致过热)", effects: { sanity: 20, money: -10, team: -5 } }
  },
  {
    id: "role_cat_004_end",
    category: "ROLE_CAT",
    text: "你在全球直播中发出了一声完美的‘喵’。全世界都被萌化了。",
    weight: 200,
    conditions: { has_tag: ["is_cat"], min_hype: 80 },
    is_urgent: true,
    image_prompt: "cat on tv screen cute",
    left: { text: "我要小鱼干", effects: { money: -5 } },
    right: { text: "登基！(结局)", effects: {}, trigger_ending: "end_cat_world" }
  }
];
