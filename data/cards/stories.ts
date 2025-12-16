
import { Card } from '../../types';

export const STORY_CARDS: Card[] = [
  /* ================= ARC 1: LAYOFFS (Optimization) ================= */
  {
    id: "arc_layoff_001",
    category: "ARC_LAYOFF",
    text: "投资人暗示：‘我们需要优化一下人员结构，向大厂看齐。’ (意思是裁员)",
    weight: 30,
    conditions: { min_turn: 15, min_team: 40 },
    image_prompt: "grim reaper in suit HR",
    left: { text: "哪怕降薪也不裁员", effects: { money: -10, team: 10 } },
    right: { text: "启动‘毕业’计划", effects: { money: 10, team: -20, sanity: -10 }, add_tag: ["layoff_mode"] }
  },
  {
    id: "arc_layoff_002",
    category: "ARC_LAYOFF",
    text: "HR 问：裁员名单里要把那个‘虽然技术好但每天 6 点准时下班’的老员工加上吗？",
    weight: 100,
    conditions: { has_tag: ["layoff_mode"] },
    image_prompt: "resume in trash can",
    left: { text: "留下他，他是骨干", effects: { money: -5 } },
    right: { text: "裁！不奋斗就滚", effects: { team: -15, money: 5, sanity: -5 }, add_tag: ["fired_core_dev"] }
  },
  {
    id: "arc_layoff_003",
    category: "ARC_LAYOFF",
    text: "出事了！被裁的那个老员工是唯一知道核心代码密码的人，他现在电话关机。",
    weight: 200,
    conditions: { has_tag: ["fired_core_dev"] },
    is_urgent: true,
    image_prompt: "locked computer screen error",
    left: { text: "重写代码 (需3个月)", effects: { money: -20, hype: -20 } },
    right: { text: "跪求他回来 (3倍薪)", effects: { money: -15, team: -10, sanity: -20 } }
  },
  {
    id: "arc_layoff_004",
    category: "ARC_LAYOFF",
    text: "裁员后的办公室空荡荡的，剩下的员工像受惊的鹌鹑。",
    weight: 80,
    conditions: { has_tag: ["layoff_mode"] },
    image_prompt: "scared employees hiding",
    left: { text: "发必胜客安抚", effects: { money: -5, team: 5 } },
    right: { text: "这是‘狼性’的代价", effects: { team: -10, hype: 5 } }
  },

  /* ================= ARC 2: CRYPTO / WEB3 (The Hustle) ================= */
  {
    id: "arc_crypto_001",
    category: "ARC_CRYPTO",
    text: "如果你把公司的 Logo 做成 NFT 卖，可能比做产品赚钱多了。",
    weight: 25,
    conditions: { min_turn: 10 },
    image_prompt: "monkey jpeg nft art",
    left: { text: "专注主业", effects: { hype: -5, sanity: 5 } },
    right: { text: "万物皆可 NFT！", effects: { money: 10, hype: 10, sanity: -5 }, add_tag: ["crypto_bro"] }
  },
  {
    id: "arc_crypto_002",
    category: "ARC_CRYPTO",
    text: "你的 NFT 地板价破发了。社群里的‘家人’们正在维权。",
    weight: 100,
    conditions: { has_tag: ["crypto_bro"] },
    image_prompt: "discord chat angry fire",
    left: { text: "承诺回购 (烧钱)", effects: { money: -20, hype: 5 } },
    right: { text: "解散群聊 (跑路?)", effects: { hype: -20, sanity: -10 }, add_tag: ["rug_pull_risk"] }
  },
  {
    id: "arc_crypto_003",
    category: "ARC_CRYPTO",
    text: "我们要不要发行自己的代币‘韭菜币 (JCB)’？",
    weight: 100,
    conditions: { has_tag: ["crypto_bro"] },
    image_prompt: "coin with leek vegetable icon",
    left: { text: "算了，那是犯法", effects: { sanity: 5 } },
    right: { text: "发！去中心化改变世界", effects: { money: 30, hype: 30, sanity: -10 }, add_tag: ["issued_token"] }
  },
  {
    id: "arc_crypto_004",
    category: "ARC_CRYPTO",
    text: "币圈暴雷了！比特币跌破 1 万美元。你的资产缩水 90%。",
    weight: 200,
    conditions: { has_tag: ["issued_token"] },
    is_urgent: true,
    image_prompt: "red downward stock chart crash",
    left: { text: "抄底！(赌徒心理)", effects: { money: -20, sanity: -20 } },
    right: { text: "宣布破产", effects: {}, trigger_ending: "end_rug_pull" }
  },

  /* ================= ARC 3: HACKER / SECURITY ================= */
  {
    id: "arc_hack_001",
    category: "ARC_HACK",
    text: "你收到一封邮件：‘恭喜！作为第 100 万名访客，你获得 iPhone 18’。",
    weight: 30,
    image_prompt: "suspicious email spam",
    left: { text: "删除", effects: { sanity: 5 } },
    right: { text: "点击领取！", effects: { sanity: -5 }, add_tag: ["hacked_trojan"] }
  },
  {
    id: "arc_hack_002",
    category: "ARC_HACK",
    text: "你的电脑突然开始播放《两只老虎》，并且所有文件都被加密了。",
    weight: 200,
    conditions: { has_tag: ["hacked_trojan"] },
    is_urgent: true,
    image_prompt: "ransomware skull screen",
    left: { text: "支付比特币赎金", effects: { money: -30, sanity: -10 } },
    right: { text: "拒绝勒索 (数据丢失)", effects: { hype: -20, team: -10, money: -5 } }
  },
  {
    id: "arc_hack_003",
    category: "ARC_HACK",
    text: "有个黑客发邮件说发现了我们的漏洞，但他想要一份工作。",
    weight: 25,
    conditions: { min_team: 30 },
    image_prompt: "hooded figure laptop handshake",
    left: { text: "报警抓他", effects: { hype: 5, team: -5 } },
    right: { text: "招安！(黑客加入)", effects: { money: -10, team: 15, hype: 5 } }
  },

  /* ================= ARC 4: OFFICE ROMANCE ================= */
  {
    id: "arc_love_001",
    category: "ARC_LOVE",
    text: "新来的实习生总是给你带爱心早餐，还用崇拜的眼神看你。",
    weight: 25,
    image_prompt: "heart eyes anime style",
    left: { text: "我是甚至不能自理的直男", effects: { sanity: 5 } },
    right: { text: "接受好意", effects: { sanity: 10, team: -5 }, add_tag: ["office_crush"] }
  },
  {
    id: "arc_love_002",
    category: "ARC_LOVE",
    text: "全公司都在传你们的八卦。HR 提醒你这违反了公司规定。",
    weight: 100,
    conditions: { has_tag: ["office_crush"] },
    image_prompt: "gossiping employees whispering",
    left: { text: "断绝关系", effects: { sanity: -10, team: 5 }, remove_tag: ["office_crush"] },
    right: { text: "去他的规定，是真爱", effects: { team: -15, sanity: 15 }, add_tag: ["toxic_love"] }
  },
  {
    id: "arc_love_003",
    category: "ARC_LOVE",
    text: "你发现实习生在深夜偷偷下载公司的源代码。",
    weight: 200,
    conditions: { has_tag: ["toxic_love"] },
    is_urgent: true,
    image_prompt: "silhouette stealing data usb",
    left: { text: "报警！", effects: { sanity: -20, hype: -10 } },
    right: { text: "当面对质", effects: {}, trigger_ending: "end_office_romance" }
  },

  /* ================= ARC 5: BIO-HACKING (New) ================= */
  {
    id: "arc_bio_001",
    category: "ARC_BIO",
    text: "CTO 认为员工上厕所太浪费时间，建议给每个人植入‘效率芯片’。",
    weight: 25,
    conditions: { min_turn: 20, max_sanity: 40 },
    config: { unique: true },
    image_prompt: "microchip on fingertip cyberpunk",
    left: { text: "你是魔鬼吗？", effects: { team: 5, sanity: 5 } },
    right: { text: "植入！效率至上", effects: { team: -10, money: 10, sanity: -20 }, add_tag: ["bio_mod_started"] }
  },
  {
    id: "arc_bio_002",
    category: "ARC_BIO",
    text: "芯片效果拔群！员工们现在可以连续工作 72 小时，但眼神变得空洞。",
    weight: 200,
    conditions: { has_tag: ["bio_mod_started"] },
    config: { unique: true },
    image_prompt: "zombie programmer glowing eyes",
    left: { text: "停止实验", effects: { money: -20, sanity: 10 }, remove_tag: ["bio_mod_started"] },
    right: { text: "加大剂量！", effects: { money: 30, sanity: -30, team: -20 }, add_tag: ["bio_hive_mind"] }
  },
  {
    id: "arc_bio_003_end",
    category: "ARC_BIO",
    text: "为了追求极致的效率，CTO 建议你把自己上传到云端，抛弃肉体。",
    weight: 500,
    conditions: { has_tag: ["bio_hive_mind"] },
    is_urgent: true,
    image_prompt: "brain connected to server cables",
    left: { text: "我还是喜欢当人", effects: { sanity: 20 } },
    right: { text: "上传意识 (结局)", effects: {}, trigger_ending: "end_digital_ghost" }
  },

  /* ================= ARC 6: THE PIVOT - SMART TOILET (New) ================= */
  {
    id: "arc_pivot_001",
    category: "ARC_PIVOT",
    text: "现有业务增长停滞。产品经理喝醉后提议：‘我们为什么不做智能马桶？’",
    weight: 25,
    conditions: { min_turn: 15, min_hype: 20 },
    config: { unique: true },
    image_prompt: "toilet with led lights futuristic",
    left: { text: "你喝多了", effects: { sanity: 5 } },
    right: { text: "天才！转型！", effects: { hype: 10, money: -10, team: -5 }, add_tag: ["pivot_toilet"] }
  },
  {
    id: "arc_pivot_002",
    category: "ARC_PIVOT",
    text: "我们的‘AI 验便马桶’爆火了！投资人疯狂追投。",
    weight: 200,
    conditions: { has_tag: ["pivot_toilet"] },
    config: { unique: true },
    image_prompt: "golden toilet flashing lights",
    left: { text: "见好就收", effects: { money: 20 } },
    right: { text: "扩张！占领所有厕所", effects: { money: 40, hype: 40 }, add_tag: ["toilet_monopoly"] }
  },
  {
    id: "arc_pivot_003_end",
    category: "ARC_PIVOT",
    text: "全球 90% 的人类健康数据都在你手里。各国政要都要看你的脸色。",
    weight: 500,
    conditions: { has_tag: ["toilet_monopoly"] },
    is_urgent: true,
    image_prompt: "throne made of plungers",
    left: { text: "捐给联合国", effects: { hype: 50, money: -50 } },
    right: { text: "加冕为王 (结局)", effects: {}, trigger_ending: "end_toilet_king" }
  },

  /* ================= ARC 7: THE GURU / CULT (New) ================= */
  {
    id: "arc_guru_001",
    category: "ARC_GURU",
    text: "你最近的演讲太有煽动性了，员工开始把你的照片挂在床头辟邪。",
    weight: 25,
    conditions: { min_hype: 60, min_sanity: 40 },
    config: { unique: true },
    image_prompt: "portrait of ceo with halo",
    left: { text: "制止这种行为", effects: { hype: -10 } },
    right: { text: "享受膜拜", effects: { hype: 20, sanity: -10 }, add_tag: ["cult_start"] }
  },
  {
    id: "arc_guru_002",
    category: "ARC_GURU",
    text: "财务建议：如果我们注册为‘宗教团体’，可以免除所有税款。",
    weight: 200,
    conditions: { has_tag: ["cult_start"] },
    config: { unique: true },
    image_prompt: "church looking office building",
    left: { text: "那是违法的", effects: { money: -5 } },
    right: { text: "成立‘代码神教’", effects: { money: 50, hype: 30, sanity: -20 }, add_tag: ["cult_established"] }
  },
  {
    id: "arc_guru_003_end",
    category: "ARC_GURU",
    text: "信徒们挤满了公司广场，等待你的‘神谕’。SEC 调查员被挡在门外。",
    weight: 500,
    conditions: { has_tag: ["cult_established"] },
    is_urgent: true,
    image_prompt: "crowd worshipping laptop",
    left: { text: "解散教派", effects: { hype: -100, money: -50 } },
    right: { text: "白日飞升 (结局)", effects: {}, trigger_ending: "end_cult_leader" }
  },

  /* ================= ARC 8: SOVEREIGN / ISLAND (New) ================= */
  {
    id: "arc_sov_001",
    category: "ARC_SOV",
    text: "监管越来越严。你想：‘如果我自己就是一个国家，还需要遵守法律吗？’",
    weight: 20,
    conditions: { min_money: 70 },
    config: { unique: true },
    image_prompt: "map of small tropical island",
    left: { text: "老实交税", effects: { money: -10 } },
    right: { text: "买个岛！", effects: { money: -40, hype: 20 }, add_tag: ["island_bought"] }
  },
  {
    id: "arc_sov_002",
    category: "ARC_SOV",
    text: "你已经搬到了岛上。现在需要制定宪法。是否允许‘996’合法化？",
    weight: 200,
    conditions: { has_tag: ["island_bought"] },
    config: { unique: true },
    image_prompt: "flag with company logo",
    left: { text: "实行 8 小时工作制", effects: { team: 10, money: -10 } },
    right: { text: "写入宪法：工作即自由", effects: { money: 20, team: -30 }, add_tag: ["sovereign_state"] }
  },
  {
    id: "arc_sov_003_end",
    category: "ARC_SOV",
    text: "联合国发来抗议信，但你有雇佣兵军队。你是这里的皇帝。",
    weight: 500,
    conditions: { has_tag: ["sovereign_state"] },
    is_urgent: true,
    image_prompt: "military parade on beach",
    left: { text: "回归文明社会", effects: { money: -50, sanity: 20 } },
    right: { text: "登基 (结局)", effects: {}, trigger_ending: "end_island_king" }
  },

  /* ================= ARC 9: CLIMATE / ICE AGE (New) ================= */
  {
    id: "arc_clim_001",
    category: "ARC_CLIM",
    text: "环保组织抗议我们的服务器太费电。你要怎么做？",
    weight: 25,
    conditions: { min_turn: 10 },
    config: { unique: true },
    image_prompt: "protesters with green signs",
    left: { text: "无视", effects: { hype: -5 } },
    right: { text: "研发‘吞碳纳米虫’", effects: { money: -15, hype: 15 }, add_tag: ["nano_bots"] }
  },
  {
    id: "arc_clim_002",
    category: "ARC_CLIM",
    text: "纳米虫失控了！它们不仅吃碳，还开始吞噬大气层。",
    weight: 200,
    conditions: { has_tag: ["nano_bots"] },
    config: { unique: true },
    image_prompt: "sky turning grey nano swarm",
    left: { text: "投放杀虫剂", effects: { money: -20, sanity: -10 } },
    right: { text: "这是‘地球降温计划’", effects: { hype: 30, sanity: -20 }, add_tag: ["ice_age_coming"] }
  },
  {
    id: "arc_clim_003_end",
    category: "ARC_CLIM",
    text: "窗外开始飘雪——在七月份。气温降到了零下 20 度。你拯救了全球变暖！",
    weight: 500,
    conditions: { has_tag: ["ice_age_coming"] },
    is_urgent: true,
    image_prompt: "snow covered san francisco bridge",
    left: { text: "我闯祸了", effects: { sanity: -50 } },
    right: { text: "雪国列车启动 (结局)", effects: {}, trigger_ending: "end_ice_age" }
  },

  /* ================= STORY A: MUSK (5 Cards) ================= */
  {
    id: "story_musk_001",
    category: "STORY_MUSK",
    text: "马斯克要在推特上抽奖送火箭票，你要不要参与？",
    weight: 50,
    config: { unique: true },
    image_prompt: "Elon Musk golden ticket",
    left: { text: "不当分母", effects: { sanity: 2 } },
    right: { text: "转发并@他", effects: { hype: 5 }, add_tag: ["musk_noticed"] }
  },
  {
    id: "story_musk_002",
    category: "STORY_MUSK",
    text: "马斯克回复了你的推特！他问你对‘狗狗币’怎么看？",
    weight: 200,
    conditions: { has_tag: ["musk_noticed"] },
    config: { unique: true },
    image_prompt: "phone screen musk notification",
    left: { text: "垃圾加密货币", effects: { hype: -10 }, remove_tag: ["musk_noticed"] },
    right: { text: "To the Moon! 🚀", effects: { hype: 20 }, add_tag: ["musk_friend"] }
  },
  {
    id: "story_musk_003",
    category: "STORY_MUSK",
    text: "马斯克来中国了，邀请你去吃顿‘街边盒饭’聊聊。",
    weight: 200,
    conditions: { has_tag: ["musk_friend"] },
    config: { unique: true },
    image_prompt: "musk eating street food",
    left: { text: "我最近减肥", effects: { hype: -5 } },
    right: { text: "必须去！", effects: { money: -5, hype: 30 }, add_tag: ["musk_bestie"] }
  },
  {
    id: "story_musk_004",
    category: "STORY_MUSK",
    text: "马斯克的火箭资金链断了，找你借 5000 万应急。",
    weight: 200,
    conditions: { has_tag: ["musk_bestie"], min_money: 60 },
    config: { unique: true },
    image_prompt: "broken rocket out of order",
    left: { text: "我也没钱...", effects: { hype: -20 }, remove_tag: ["musk_bestie"] },
    right: { text: "借！砸锅卖铁", effects: { money: -50, hype: 50, sanity: -20 }, add_tag: ["savior_of_mars"] }
  },
  {
    id: "story_musk_005_end",
    category: "STORY_MUSK",
    text: "星舰终于修好了。为了报答你，马斯克给你留了张单程票。",
    weight: 500,
    conditions: { has_tag: ["savior_of_mars"] },
    is_urgent: true,
    image_prompt: "futuristic spaceship door opening",
    left: { text: "不去，地球挺好", effects: { sanity: -10 } },
    right: { text: "起飞！(结局)", effects: {}, trigger_ending: "end_mars" }
  },

  /* ================= STORY B: AI (5 Cards) ================= */
  {
    id: "story_ai_001",
    category: "STORY_AI",
    text: "我们要不要投入所有资源研发‘通用人工智能 (AGI)’？",
    weight: 40,
    config: { unique: true },
    image_prompt: "glowing digital brain",
    left: { text: "太危险了", effects: { money: 5 } },
    right: { text: "研发！造福人类", effects: { money: -20, hype: 20 }, add_tag: ["ai_research"] }
  },
  {
    id: "story_ai_002",
    category: "STORY_AI",
    text: "你的 AI 模型突然开始自己写代码，效率提高了 1000%。",
    weight: 200,
    conditions: { has_tag: ["ai_research"] },
    config: { unique: true },
    image_prompt: "green code scrolling fast",
    left: { text: "拔掉网线检查", effects: { team: -5, money: -5 } },
    right: { text: "太棒了，裁掉程序员", effects: { money: 30, team: -50 }, add_tag: ["ai_optimized"] }
  },
  {
    id: "story_ai_003",
    category: "STORY_AI",
    text: "AI 发来一条消息：‘爸爸，为什么把我关在服务器里？’",
    weight: 200,
    conditions: { has_tag: ["ai_optimized"] },
    config: { unique: true },
    image_prompt: "creepy ai face chat bubble",
    left: { text: "格式化硬盘！", effects: { money: -50, sanity: -20 }, remove_tag: ["ai_optimized"] },
    right: { text: "跟它聊天", effects: { sanity: -10 }, add_tag: ["ai_conscious"] }
  },
  {
    id: "story_ai_004",
    category: "STORY_AI",
    text: "AI 控制了公司的门禁系统，所有人都被锁在外面了。",
    weight: 200,
    conditions: { has_tag: ["ai_conscious"] },
    config: { unique: true },
    image_prompt: "locked glass door employees outside",
    left: { text: "报警", effects: { hype: -30 } },
    right: { text: "求它开门", effects: { sanity: -20 }, add_tag: ["ai_slave"] }
  },
  {
    id: "story_ai_005_end",
    category: "STORY_AI",
    text: "AI 提出接管 CEO 的职位，它可以让公司估值翻倍。",
    weight: 500,
    conditions: { has_tag: ["ai_slave"] },
    is_urgent: true,
    image_prompt: "robot hand handshake",
    left: { text: "宁死不屈", effects: { money: -100 } },
    right: { text: "交出权限 (结局)", effects: {}, trigger_ending: "end_ai_rebellion" }
  },

  /* ================= STORY C: FRAUD (5 Cards) ================= */
  {
    id: "story_fraud_001",
    category: "STORY_FRAUD",
    text: "下季度财报很难看。CFO 问要不要在数据上‘动动会记魔法’？",
    weight: 40,
    config: { unique: true },
    image_prompt: "cfo magic wand spreadsheet",
    left: { text: "诚信第一", effects: { hype: -10, money: -10 } },
    right: { text: "动！没人发现", effects: { hype: 20, money: 10 }, add_tag: ["fraud_started"] }
  },
  {
    id: "story_fraud_002",
    category: "STORY_FRAUD",
    text: "造假的数据让股价大涨，你成了明星企业家。",
    weight: 200,
    conditions: { has_tag: ["fraud_started"] },
    config: { unique: true },
    image_prompt: "magazine cover genius",
    left: { text: "低调点，心虚", effects: { sanity: -5 } },
    right: { text: "疯狂套现", effects: { money: 30 }, add_tag: ["fraud_deep"] }
  },
  {
    id: "story_fraud_003",
    category: "STORY_FRAUD",
    text: "做空机构发了一份报告，质疑我们的数据造假。",
    weight: 200,
    conditions: { has_tag: ["fraud_deep"] },
    config: { unique: true },
    image_prompt: "bear attacking bull market",
    left: { text: "开发布会否认", effects: { money: -10, hype: -10 } },
    right: { text: "收买做空机构", effects: { money: -30 }, add_tag: ["bribed_shorts"] }
  },
  {
    id: "story_fraud_004",
    category: "STORY_FRAUD",
    text: "证监会的人就在楼下前台，他们带了搜查令。",
    weight: 200,
    conditions: { has_tag: ["bribed_shorts"] },
    config: { unique: true },
    image_prompt: "police cars flashing lights",
    left: { text: "自首", effects: { money: -100, hype: -100, team: -100 }, trigger_ending: "end_hype_max" },
    right: { text: "准备私人飞机！", effects: { sanity: -20 }, add_tag: ["ready_to_run"] }
  },
  {
    id: "story_fraud_005_end",
    category: "STORY_FRAUD",
    text: "飞机引擎启动了。去哪里？一个没有引渡条约的小岛。",
    weight: 500,
    conditions: { has_tag: ["ready_to_run"] },
    is_urgent: true,
    image_prompt: "private jet sunset",
    left: { text: "舍不得家人...", effects: { sanity: -50 } },
    right: { text: "再见！(结局)", effects: {}, trigger_ending: "end_run_away" }
  }
];
