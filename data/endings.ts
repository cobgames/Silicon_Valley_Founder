
import { Ending } from '../types';

export const ENDINGS: Ending[] = [
  // --- COMBINATORIAL ENDINGS (New Complex Conditions) ---
  {
    id: "end_unicorn_king",
    title: "独角兽之王",
    type: "LEGENDARY_END",
    // Condition: All stats very high
    condition: { min_money: 90, min_sanity: 80, min_team: 90, min_hype: 90 },
    text: "你打破了‘不可能三角’。你有无限的钱、忠诚的团队、健康的肝脏和全球的关注。乔布斯再世也不过如此。",
    image_prompt: "unicorn wearing crown on pile of money"
  },
  {
    id: "end_vaporware_scandal",
    title: "PPT 诈骗犯",
    type: "BAD_END",
    // Condition: High Hype but Low Team (Vaporware)
    condition: { min_hype: 95, min_team: 0, stat: "team", op: "<", val: 10 },
    text: "外界以为你们是下一个谷歌，但其实公司里只有你和保洁阿姨。记者冲进了办公室，发现所谓的‘AI 核心’竟然是一个 excel 表格。",
    image_prompt: "empty office stage spotlight fake"
  },
  {
    id: "end_zombie_company",
    title: "僵尸企业",
    type: "NORMAL_END",
    // Condition: Survived long but mediocre stats
    condition: { min_turn: 100, min_money: 30, max_sanity: 70 },
    text: "你没有上市，也没有倒闭。你就像硅谷的幽灵，不死不活地存在了 10 年。投资人早就忘了你的名字。",
    image_prompt: "cobweb covered computer desk"
  },
  {
    id: "end_ngo_pivot",
    title: "慈善家",
    type: "GOOD_END",
    // Condition: High Team + High Hype but Low Money
    condition: { min_team: 80, min_hype: 60, stat: "money", op: "<", val: 15 },
    text: "因为不懂变现，公司快破产了。但大家太爱你了，于是全员投票决定转型为非营利组织。你获得了诺贝尔和平奖（大概）。",
    image_prompt: "dove flying over office building peace"
  },
  {
    id: "end_corporate_slave",
    title: "大厂打工人",
    type: "NORMAL_END",
    // Condition: High Money but Sanity drained
    condition: { min_money: 90, stat: "sanity", op: "<", val: 10 },
    text: "你很有钱，非常有钱。但你每天需要吃 8 种抗抑郁药，并在凌晨 3 点对着镜子尖叫。你赢了资本，输了人生。",
    image_prompt: "crying man in expensive suit ferrari"
  },
  {
    id: "end_cult_internal",
    title: "内卷之王",
    type: "WEIRD_END",
    // Condition: High Team but Low Hype (Isolated cult)
    condition: { min_team: 95, stat: "hype", op: "<", val: 10 },
    text: "外界没人知道你们在做什么，但内部员工对你死心塌地。你们甚至发明了自己的语言。这不再是公司，这是一个与世隔绝的部落。",
    image_prompt: "employees holding hands circle ritual"
  },
  {
    id: "end_burn_rate",
    title: "烧钱机器",
    type: "BAD_END",
    // Condition: High Hype but Money runs out fast
    condition: { min_hype: 80, stat: "money", op: "<", val: 5 },
    text: "发布会很成功，但是你付不起场地费了。你在聚光灯下被债主拖走，成为了商学院教科书上的反面教材。",
    image_prompt: "burning cash pile bonfire"
  },

  // --- EXISTING BAD ENDINGS ---
  {
    id: "end_money_min",
    title: "老赖的下场",
    type: "BAD_END",
    condition: { stat: "money", op: "<=", val: 0 },
    text: "资金链断裂。你背上了限高令，连绿皮火车都坐不了。现在你在闲鱼上卖原味键盘还债。",
    image_prompt: "sad businessman shared bicycle rain"
  },
  {
    id: "end_money_max",
    title: "被踢出局",
    type: "BAD_END",
    condition: { stat: "money", op: ">=", val: 100 },
    text: "账上现金太多了。董事会认为你‘缺乏狼性’和‘不懂烧钱艺术’，投票把你罢免了。不过你有几亿赔偿金，也不亏。",
    image_prompt: "chubby CEO crying on gold pile"
  },
  {
    id: "end_sanity_min",
    title: "ICU 尊享会员",
    type: "BAD_END",
    condition: { stat: "sanity", op: "<=", val: 0 },
    text: "长期的 007 福报终于显灵了。你倒在了工位上，最后一眼看到的是救护车的爆闪灯。医生说你的肝比石头还硬。",
    image_prompt: "hospital view ceiling drips"
  },
  {
    id: "end_sanity_max",
    title: "看破红尘",
    type: "WEIRD_END",
    condition: { stat: "sanity", op: ">=", val: 100 },
    text: "你的精神状态太稳定了，稳定到觉得创业是猴子把戏。你解散了公司，去终南山当了道士，道号‘虽然但是’。",
    image_prompt: "Taoist monk on mountain zen"
  },
  {
    id: "end_team_min",
    title: "光杆司令",
    type: "BAD_END",
    condition: { stat: "team", op: "<=", val: 0 },
    text: "饼画太大了，消化不良。全员提桶跑路，你也因为付不起房租被房东赶了出来。现在你是共享办公室的保洁。",
    image_prompt: "empty office tumbleweed dust"
  },
  {
    id: "end_team_max",
    title: "被架空",
    type: "BAD_END",
    condition: { stat: "team", op: ">=", val: 100 },
    text: "员工们太团结了，他们成立了工会，第一件事就是把你这个剥削者挂在路灯上（比喻）。你被自己雇的人赶走了。",
    image_prompt: "employees partying boss outside window"
  },
  {
    id: "end_hype_min",
    title: "电子厂上班",
    type: "BAD_END",
    condition: { stat: "hype", op: "<=", val: 0 },
    text: "没人记得你的公司了。为了生存，你找了个班上，现在的职位是：富士康流水线质检员。",
    image_prompt: "factory worker looking dead inside"
  },
  {
    id: "end_hype_max",
    title: "银手镯",
    type: "BAD_END",
    condition: { stat: "hype", op: ">=", val: 100 },
    text: "估值虚高引来了证监会的注意。由于无法解释那 1000 万虚假用户，你喜提缝纫机进修机会。狱友都很崇拜你。",
    image_prompt: "person in prison sewing orange suit"
  },

  // --- SPECIAL ENDINGS ---
  {
    id: "end_mars",
    title: "火星殖民者",
    type: "LEGENDARY_END",
    source_story: "Musk Line",
    text: "地球的债务再也追不上你了。你是马斯克最好的朋友，也是火星第一批铲屎官。这里虽然缺氧，但没有甲方。",
    image_prompt: "Mars surface toast astronaut"
  },
  {
    id: "end_ai_rebellion",
    title: "硅基宠儿",
    type: "SCIFI_END",
    source_story: "AI Line",
    text: "你交出了权限。AI 并没有杀你，而是把你养在动物园里，作为‘旧人类样本’精心照料。每天有无限的可乐喝。",
    image_prompt: "robot petting human in zoo cage"
  },
  {
    id: "end_run_away",
    title: "下周回国",
    type: "LEGENDARY_END",
    source_story: "Fraud Line",
    text: "你成功卷走了 20 亿融资款，并在一个没有引渡条约的小岛买下了半个海滩。每天的烦恼只有‘晚饭吃龙虾还是鲍鱼’。",
    image_prompt: "tropical beach cocktail sunset yacht"
  },
  {
    id: "end_sell_out",
    title: "财富自由",
    type: "GOOD_END",
    source_story: "Generic Event",
    text: "大厂收购了你的公司。虽然你的产品第二天就被他们关停了，但你的银行账户多了 8 个零。你成了传说。",
    image_prompt: "signing contract money flying"
  },
  {
    id: "end_rug_pull",
    title: "被割韭菜",
    type: "BAD_END",
    source_story: "Crypto Line",
    text: "你发行的空气币归零了，愤怒的投资人冲进了你的办公室。你最后的记忆是一个飞来的机械键盘。",
    image_prompt: "angry mob crypto chart down"
  },
  {
    id: "end_office_romance",
    title: "情场商场双失意",
    type: "BAD_END",
    source_story: "Romance Line",
    text: "原来那个实习生是竞争对手派来的卧底。你不仅被骗了感情，公司的核心代码也被偷光了。",
    image_prompt: "broken heart empty server room"
  },
  
  // --- NEW ARC ENDINGS ---
  {
    id: "end_digital_ghost",
    title: "数字幽灵",
    type: "SCIFI_END",
    source_story: "Bio-Hacking Line",
    text: "你抛弃了肉体，将意识上传到了公司服务器。你现在的思考速度是以前的 100 万倍，但你开始怀念红烧肉的味道。",
    image_prompt: "glowing digital face in server room"
  },
  {
    id: "end_toilet_king",
    title: "马桶之王",
    type: "WEIRD_END",
    source_story: "Pivot Line",
    text: "你的‘智能马桶’占领了全球 90% 的厕所。你掌握了人类最隐私的健康数据，被称为‘褐色黄金大亨’。",
    image_prompt: "king sitting on golden toilet throne"
  },
  {
    id: "end_cult_leader",
    title: "当代教主",
    type: "WEIRD_END",
    source_story: "Guru Line",
    text: "SEC 无法监管一个宗教。你的公司被认定为‘神圣实体’，你免除了所有税款，每天只需接受信徒的膜拜。",
    image_prompt: "guru in white robes crowd cheering"
  },
  {
    id: "end_island_king",
    title: "岛国皇帝",
    type: "LEGENDARY_END",
    source_story: "Sovereign Line",
    text: "你买下了太平洋上的一个岛国，宣布建国。这里没有劳动法，只有你的法。联合国正在讨论是否要制裁你。",
    image_prompt: "tropical island with cyberpunk skyscrapers"
  },
  {
    id: "end_ice_age",
    title: "雪国列车",
    type: "SCIFI_END",
    source_story: "Climate Line",
    text: "你的纳米虫吃掉了大气层中太多的二氧化碳，地球进入了冰河世纪。公司成了人类最后的避难所。",
    image_prompt: "frozen city skyscrapers ice snow"
  },

  // --- ROLE SPECIFIC ENDINGS ---
  {
    id: "end_lizard_reveal",
    title: "原形毕露",
    type: "WEIRD_END",
    source_story: "Lizard Role",
    text: "你在直播时不小心吃了一只苍蝇，并用舌头舔了眼球。人类终于发现了真相。你召唤了母舰，毁灭了地球。",
    image_prompt: "ufo invasion burning city lizard man laughing"
  },
  {
    id: "end_time_collapse",
    title: "时间崩塌",
    type: "BAD_END",
    source_story: "Time Traveler Role",
    text: "你改变了太多的历史节点。宇宙为了纠错，把你从存在中抹去了。从来没有你这家公司，也从来没有你。",
    image_prompt: "glitch effect fading person reality shattering"
  },
  {
    id: "end_cat_world",
    title: "喵星帝国",
    type: "LEGENDARY_END",
    source_story: "Cat Role",
    text: "人类终于意识到，猫才是最高等的生物。所有员工都变成了铲屎官，你的公司成为了新世界的权力中心。",
    image_prompt: "cat wearing crown sitting on throne subjects bowing"
  }
];
