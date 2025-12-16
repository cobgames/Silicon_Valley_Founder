
import { Card } from '../../types';

export const GENERIC_CARDS: Card[] = [
  /* ================= LATE GAME CRISES (Turn > 40) ================= */
  {
    id: "crisis_001",
    category: "CRISIS",
    text: "【突发】全球云服务宕机！我们的 App 打不开了。",
    weight: 50,
    conditions: { min_turn: 40 },
    image_prompt: "globe with red cross error",
    left: { text: "发公告安抚", effects: { hype: -10 } },
    right: { text: "杀个程序员祭天", effects: { team: -30, sanity: -10 } }
  },
  {
    id: "crisis_002",
    category: "CRISIS",
    text: "【反垄断】政府认为你的公司构成了垄断，面临巨额罚款。",
    weight: 50,
    conditions: { min_turn: 50, min_money: 50 },
    image_prompt: "judge gavel smashed piggy bank",
    left: { text: "认罚 (痛失半壁江山)", effects: { money: -50, sanity: -20 } },
    right: { text: "聘请顶级律师团", effects: { money: -20, hype: -10 } }
  },
  {
    id: "crisis_003",
    category: "CRISIS",
    text: "【中年危机】你发现自己 35 岁了，发际线后移，体检报告全是红灯。",
    weight: 60,
    conditions: { min_turn: 45 },
    image_prompt: "mirror reflection old tired",
    left: { text: "退休养生", effects: {}, trigger_ending: "end_sanity_max" },
    right: { text: "向天再借五百年！", effects: { sanity: -20, team: 10 } }
  },

  /* ================= GENERIC ================= */
  {
    id: "gen_001",
    category: "GENERIC",
    text: "公司的咖啡机坏了，程序员们正在暴动，代码效率降低 50%。",
    weight: 20,
    image_prompt: "broken coffee machine smoke",
    left: { text: "喝白开水更健康", effects: { team: -10, sanity: -5 } },
    right: { text: "买台意大利进口机", effects: { money: -5, team: 10 } }
  },
  {
    id: "gen_002",
    category: "GENERIC",
    text: "投资人听说‘元宇宙’凉了，想让你把产品里的虚拟人删掉。",
    weight: 20,
    image_prompt: "angry investor pointing at chart",
    left: { text: "删！听金主的", effects: { team: -5, hype: -5, money: 5 } },
    right: { text: "不，那是未来！", effects: { hype: 5, money: -5 } }
  },
  {
    id: "gen_003",
    category: "GENERIC",
    text: "实习生不小心把测试数据库的数据同步到了生产环境。",
    weight: 20,
    image_prompt: "terrified intern red screen",
    left: { text: "回滚数据 (停服半天)", effects: { hype: -10, sanity: 5 } },
    right: { text: "假装是新特性", effects: { hype: 10, sanity: -10, team: -5 } }
  },
  {
    id: "gen_004",
    category: "GENERIC",
    text: "竞品公司推出了和我们一模一样的功能，还完全免费。",
    weight: 20,
    image_prompt: "two identical smartphones",
    left: { text: "我们也免费！(烧钱)", effects: { money: -15, hype: 10 } },
    right: { text: "发律师函谴责", effects: { sanity: -5, hype: 5 } }
  },
  {
    id: "gen_005",
    category: "GENERIC",
    text: "HR 建议周末去沙漠徒步团建，美其名曰‘磨炼狼性’。",
    weight: 20,
    image_prompt: "exhausted employees in desert",
    left: { text: "批准，狼性文化！", effects: { team: -20, sanity: -10, money: -5 } },
    right: { text: "发超市卡最实惠", effects: { team: 10, money: -5 } }
  },
  {
    id: "gen_006",
    category: "GENERIC",
    text: "设计师问 Logo 要不要改成‘五彩斑斓的黑’。",
    weight: 20,
    image_prompt: "graphic designer chaotic colors",
    left: { text: "你被开除了", effects: { team: -5, sanity: 5 } },
    right: { text: "很有创意，改！", effects: { hype: 5, team: -5 } }
  },
  {
    id: "gen_007",
    category: "GENERIC",
    text: "流量突然暴涨，服务器崩了！这是机会也是危机。",
    weight: 25,
    image_prompt: "server rack on fire",
    left: { text: "不管，等自然回落", effects: { hype: -20 } },
    right: { text: "紧急扩容 (烧钱)", effects: { money: -15, hype: 15 } }
  },
  {
    id: "gen_008",
    category: "GENERIC",
    text: "有个 15 岁的天才少年来面试，但他要求带宠物羊驼上班。",
    weight: 20,
    image_prompt: "kid coding with alpaca",
    left: { text: "不行，有味儿", effects: { team: 0 } },
    right: { text: "天才有特权", effects: { team: 5, sanity: -5, hype: 5 } }
  },
  {
    id: "gen_009",
    category: "GENERIC",
    text: "没钱发工资了。财务建议先发‘期权’画饼顶替一下。",
    weight: 50,
    conditions: { stat: "money", op: "<", val: 20 },
    image_prompt: "pie chart drawing instead of cash",
    left: { text: "实话实说，缓发", effects: { team: -10, sanity: -5 } },
    right: { text: "期权更值钱！", effects: { team: -20, sanity: -10, hype: 5 } }
  },
  {
    id: "gen_010",
    category: "GENERIC",
    text: "公司楼下出现了一只流浪猫，员工们想收养它。",
    weight: 20,
    image_prompt: "cute orange tabby cat",
    left: { text: "不行，影响工作", effects: { team: -10 } },
    right: { text: "任命为‘首席卖萌官’", effects: { sanity: 15, money: -2 } }
  },
  {
    id: "gen_011",
    category: "GENERIC",
    text: "自媒体写了篇黑稿《这家公司是怎么骗钱的》，阅读量 10万+。",
    weight: 20,
    image_prompt: "smartphone article angry emoji",
    left: { text: "花钱删帖", effects: { money: -10, hype: 5 } },
    right: { text: "黑红也是红", effects: { hype: 20, sanity: -10 } }
  },
  {
    id: "gen_012",
    category: "GENERIC",
    text: "办公室租约到期，房东要涨价 50%。",
    weight: 20,
    image_prompt: "greedy landlord",
    left: { text: "搬去郊区仓库", effects: { money: 5, team: -15, hype: -5 } },
    right: { text: "含泪续租", effects: { money: -15, team: 5 } }
  },
  {
    id: "gen_013",
    category: "GENERIC",
    text: "CTO 提议把架构重构成 Rust 语言，说这样‘比较酷’。",
    weight: 20,
    image_prompt: "developer crab shirt",
    left: { text: "别折腾了", effects: { team: -5 } },
    right: { text: "重构！技术驱动", effects: { money: -10, sanity: -10, team: 5 } }
  },
  {
    id: "gen_014",
    category: "GENERIC",
    text: "你是想做 To B (给企业) 还是 To C (给用户)？",
    weight: 15,
    config: { unique: true },
    image_prompt: "crossroads sign post",
    left: { text: "To B (舔客户)", effects: { money: 10, sanity: -10 } },
    right: { text: "To C (烧钱)", effects: { money: -20, hype: 20 } }
  },
  {
    id: "gen_015",
    category: "GENERIC",
    text: "我们要不要实行‘大小周’工作制？(单双休轮换)",
    weight: 20,
    image_prompt: "calendar red crosses",
    left: { text: "严格双休", effects: { team: 15, money: -5 } },
    right: { text: "大小周！", effects: { team: -15, money: 5 } }
  },
  {
    id: "gen_016",
    category: "GENERIC",
    text: "有人建议在厕所安装计时器，防止员工带薪拉屎。",
    weight: 20,
    image_prompt: "bathroom door timer",
    left: { text: "装！效率第一", effects: { team: -20, sanity: -5 } },
    right: { text: "太变态了，驳回", effects: { team: 5 } }
  },
  {
    id: "gen_017",
    category: "GENERIC",
    text: "年底了，要不要举办豪华年会抽奖？",
    weight: 30,
    conditions: { min_turn: 20 },
    image_prompt: "festive stage confetti",
    left: { text: "每人发注彩票", effects: { team: -10, money: 2 } },
    right: { text: "特等奖特斯拉", effects: { money: -20, team: 20 } }
  },
  {
    id: "gen_018",
    category: "GENERIC",
    text: "你的合伙人想把公司名字印在文化衫上，强制大家穿。",
    weight: 20,
    image_prompt: "ugly oversized t-shirt logo",
    left: { text: "太丑了，别", effects: { sanity: 5, team: 5 } },
    right: { text: "穿！这是团魂", effects: { team: -10, hype: -5 } }
  },
  {
    id: "gen_019",
    category: "GENERIC",
    text: "我们要不要招聘一个‘首席道歉官’？专门负责公关危机。",
    weight: 20,
    image_prompt: "person bowing deeply",
    left: { text: "没必要", effects: { money: 5 } },
    right: { text: "招！", effects: { money: -5, hype: 5 } }
  },
  {
    id: "gen_020",
    category: "GENERIC",
    text: "由于久坐，你的腰间盘突出了。",
    weight: 20,
    image_prompt: "xray of crooked spine",
    left: { text: "站着办公", effects: { sanity: -5, team: -5 } },
    right: { text: "去做按摩 (公款)", effects: { money: -5, sanity: 10 } }
  },
  {
    id: "gen_021",
    category: "GENERIC",
    text: "产品经理提议把 App 图标的红色改得‘更红一点’。",
    weight: 20,
    image_prompt: "two identical red icons",
    left: { text: "滚", effects: { team: -5, sanity: 5 } },
    right: { text: "改！细节决定成败", effects: { team: -5, money: -2 } }
  },
  {
    id: "gen_022",
    category: "GENERIC",
    text: "隔壁公司倒闭了，他们的二手人体工学椅很便宜。",
    weight: 20,
    image_prompt: "pile of office chairs",
    left: { text: "全买了", effects: { money: -5, team: 10 } },
    right: { text: "晦气，不要", effects: { sanity: 5 } }
  },
  {
    id: "gen_023",
    category: "GENERIC",
    text: "要不要花钱买点‘假用户’数据，让报表好看点？",
    weight: 20,
    image_prompt: "robot finger clicking like",
    left: { text: "那是造假，不行", effects: { hype: -5 } },
    right: { text: "买！", effects: { money: -5, hype: 15 }, add_tag: ["fake_data"] }
  },
  {
    id: "gen_024",
    category: "GENERIC",
    text: "为了省电，行政建议夏天空调开 28 度。",
    weight: 20,
    image_prompt: "thermostat 28 degrees",
    left: { text: "同意，环保", effects: { team: -15, money: 2 } },
    right: { text: "开 18 度！冻死我", effects: { money: -5, team: 10 } }
  },
  {
    id: "gen_025",
    category: "GENERIC",
    text: "有个大 V 想给我们做推广，报价 50 万。",
    weight: 20,
    conditions: { min_money: 60 },
    image_prompt: "influencer holding phone",
    left: { text: "太贵了", effects: { hype: -5 } },
    right: { text: "投！", effects: { money: -20, hype: 20 } }
  },
  {
    id: "gen_026",
    category: "GENERIC",
    text: "我们是不是该把‘不作恶’写进公司价值观？",
    weight: 15,
    config: { unique: true },
    image_prompt: "stone tablet dont be evil",
    left: { text: "没必要立牌坊", effects: { money: 5 } },
    right: { text: "写上！", effects: { hype: 5, money: -5 } }
  },
  {
    id: "gen_027",
    category: "GENERIC",
    text: "你的头发掉得太厉害了，要不要植发？",
    weight: 20,
    conditions: { max_sanity: 30 },
    image_prompt: "bald man mirror",
    left: { text: "光头变强了", effects: { hype: -5 } },
    right: { text: "植！(3万一根)", effects: { money: -10, sanity: 20 } }
  },
  {
    id: "gen_028",
    category: "GENERIC",
    text: "为了融资，要不要把你的户口迁到开曼群岛？",
    weight: 15,
    image_prompt: "passport tropical island",
    left: { text: "我是中国人", effects: { hype: 10, money: -5 } },
    right: { text: "迁！国际化", effects: { money: 10, hype: -5 } }
  },
  {
    id: "gen_029",
    category: "GENERIC",
    text: "由于压力过大，你在办公室里哭了起来。",
    weight: 20,
    conditions: { max_sanity: 20 },
    image_prompt: "person crying under desk",
    left: { text: "擦干泪继续干", effects: { sanity: -5, team: 5 } },
    right: { text: "请假一周", effects: { sanity: 20, money: -5, team: -5 } }
  },
  {
    id: "gen_030",
    category: "GENERIC",
    text: "由于业绩好，投资人送了你一辆保时捷。",
    weight: 15,
    conditions: { min_hype: 80 },
    image_prompt: "car key luxury",
    left: { text: "卖了充公", effects: { money: 20, team: 10, sanity: -10 } },
    right: { text: "自用，爽！", effects: { sanity: 20, team: -10 } }
  },
  {
    id: "gen_031",
    category: "GENERIC",
    text: "我们要不要做‘区块链’手机？",
    weight: 20,
    image_prompt: "smartphone bitcoin logo",
    left: { text: "那是智商税", effects: { money: 5 } },
    right: { text: "做！", effects: { money: -15, hype: 15 } }
  },
  {
    id: "gen_032",
    category: "GENERIC",
    text: "办公室里要不要养鱼？风水先生说能招财。",
    weight: 20,
    image_prompt: "fish tank golden fish",
    left: { text: "迷信", effects: { sanity: 5 } },
    right: { text: "养！锦鲤", effects: { money: -2, sanity: 5 } }
  },
  {
    id: "gen_033",
    category: "GENERIC",
    text: "要不要给员工配‘升降桌’？",
    weight: 20,
    image_prompt: "standing desk",
    left: { text: "太贵了", effects: { team: -5 } },
    right: { text: "配！腰很重要", effects: { money: -5, team: 10 } }
  },
  {
    id: "gen_034",
    category: "GENERIC",
    text: "你要不要去读个 MBA 镀金？",
    weight: 20,
    image_prompt: "diploma scroll",
    left: { text: "没用，浪费时间", effects: { team: 5 } },
    right: { text: "去！扩充人脉", effects: { money: -10, hype: 10 } }
  },
  {
    id: "gen_035",
    category: "GENERIC",
    text: "我们要不要把公司卖给大厂，然后套现？",
    weight: 40,
    conditions: { min_hype: 90, min_money: 50 },
    image_prompt: "handshake big suit",
    left: { text: "不卖，我要上市", effects: { money: -10, hype: 10 } },
    right: { text: "卖！(触发结局)", effects: {}, trigger_ending: "end_sell_out" }
  },
  {
    id: "gen_036",
    category: "GENERIC",
    text: "一个自称‘时间管理大师’的人来面试 CTO。",
    weight: 20,
    image_prompt: "man looking at watch",
    left: { text: "滚", effects: { team: 5 } },
    right: { text: "我们需要高效率", effects: { team: -10, hype: 5 } }
  },
  {
    id: "gen_037",
    category: "GENERIC",
    text: "行政采购了一批超便宜的速溶咖啡，味道像刷锅水。",
    weight: 20,
    image_prompt: "bad coffee mug disgusting",
    left: { text: "省钱要紧", effects: { team: -10, money: 2 } },
    right: { text: "换现磨咖啡！", effects: { team: 10, money: -5 } }
  },

  /* ================= NEW GENERIC CARDS (038 - 067) ================= */
  {
    id: "gen_038",
    category: "GENERIC",
    text: "新来的实习生不知道怎么退出 Vim 编辑器，已经卡在界面 3 个小时了。",
    weight: 20,
    image_prompt: "computer screen terminal text",
    left: { text: "拔电源重启", effects: { sanity: -5, team: -5 } },
    right: { text: "教他 :wq", effects: { team: 5, sanity: 5 } }
  },
  {
    id: "gen_039",
    category: "GENERIC",
    text: "Jira 系统崩了！没人知道今天该干什么。",
    weight: 20,
    image_prompt: "confused employees party",
    left: { text: "手动写周报", effects: { team: -20, sanity: -10 } },
    right: { text: "放假一天！", effects: { team: 20, money: -5 } }
  },
  {
    id: "gen_040",
    category: "GENERIC",
    text: "要不要给全员配发 Patagonia 马甲？这是 VC 圈的入场券。",
    weight: 20,
    image_prompt: "fleece vest clothing",
    left: { text: "太丑了", effects: { hype: -5 } },
    right: { text: "买！融资神器", effects: { money: -10, hype: 10 } }
  },
  {
    id: "gen_041",
    category: "GENERIC",
    text: "前端组因为‘Tab 还是 Space’缩进问题打起来了。",
    weight: 20,
    image_prompt: "keyboard fighting cartoon",
    left: { text: "强制用 Tabs", effects: { team: -10 } },
    right: { text: "配置 Prettier", effects: { money: -2, team: 10 } }
  },
  {
    id: "gen_042",
    category: "GENERIC",
    text: "用户强烈要求增加‘暗黑模式’ (Dark Mode)。",
    weight: 20,
    image_prompt: "moon icon phone screen",
    left: { text: "没那闲工夫", effects: { hype: -10 } },
    right: { text: "开发！护眼", effects: { team: -10, hype: 10 } }
  },
  {
    id: "gen_043",
    category: "GENERIC",
    text: "有个极品 .io 域名正在拍卖，只要 5000 美金。",
    weight: 20,
    image_prompt: "website address bar",
    left: { text: "太贵了", effects: { money: 5 } },
    right: { text: "买！品牌升级", effects: { money: -15, hype: 15 } }
  },
  {
    id: "gen_044",
    category: "GENERIC",
    text: "新招的产品总监只喝‘无麸质’的进口依云水。",
    weight: 20,
    image_prompt: "fancy water bottle",
    left: { text: "给他自来水", effects: { team: -5, money: 5 } },
    right: { text: "满足他...", effects: { money: -5, sanity: -5 } }
  },
  {
    id: "gen_045",
    category: "GENERIC",
    text: "CTO 不小心 `git push --force` 覆盖了主分支代码。",
    weight: 25,
    image_prompt: "fire in server room panic",
    left: { text: "开除 CTO", effects: { team: -20, sanity: 5 } },
    right: { text: "加班恢复", effects: { team: -10, sanity: -20 } }
  },
  {
    id: "gen_046",
    category: "GENERIC",
    text: "员工抱怨机械键盘声音太吵，影响午休。",
    weight: 20,
    image_prompt: "earplugs sleeping person",
    left: { text: "禁止午休", effects: { team: -30, sanity: -10 } },
    right: { text: "发降噪耳机", effects: { money: -10, team: 10 } }
  },
  {
    id: "gen_047",
    category: "GENERIC",
    text: "要不要在办公室放个乒乓球桌？",
    weight: 20,
    image_prompt: "ping pong table office",
    left: { text: "那是噪音源", effects: { sanity: 5 } },
    right: { text: "硅谷标配！", effects: { money: -5, team: 10 } }
  },
  {
    id: "gen_048",
    category: "GENERIC",
    text: "由于使用了 Tailwind CSS，你的 HTML class 长度超过了屏幕宽度。",
    weight: 20,
    image_prompt: "long code string monitor",
    left: { text: "换回 CSS", effects: { team: -15, money: -10 } },
    right: { text: "忍忍就习惯了", effects: { sanity: -5, team: 5 } }
  },
  {
    id: "gen_049",
    category: "GENERIC",
    text: "销售总监为了签单，承诺了客户 10 个根本不存在的功能。",
    weight: 30,
    image_prompt: "salesman lying fingers crossed",
    left: { text: "退单！诚信第一", effects: { money: -20, sanity: 10 } },
    right: { text: "逼开发做出来", effects: { team: -30, money: 30 } }
  },
  {
    id: "gen_050",
    category: "GENERIC",
    text: "有个大客户还在用 IE11 浏览器，要求兼容。",
    weight: 25,
    image_prompt: "internet explorer logo dust",
    left: { text: "加钱才做", effects: { money: 20, sanity: -20 } },
    right: { text: "拒绝！拥抱现代", effects: { money: -10, team: 10 } }
  },
  {
    id: "gen_051",
    category: "GENERIC",
    text: "要不要举办‘黑客马拉松’？通宵写代码。",
    weight: 20,
    image_prompt: "pizza boxes energy drinks night",
    left: { text: "太伤身体", effects: { team: 5 } },
    right: { text: "搞！创新精神", effects: { team: -10, hype: 15, sanity: -10 } }
  },
  {
    id: "gen_052",
    category: "GENERIC",
    text: "Pantry 里的零食被吃光了，剩下全是没人要的‘甘草糖’。",
    weight: 15,
    image_prompt: "black candy jar empty",
    left: { text: "不补货了", effects: { team: -5, money: 5 } },
    right: { text: "进货！巧克力", effects: { money: -5, team: 10 } }
  },
  {
    id: "gen_053",
    category: "GENERIC",
    text: "你想出了一个‘Uber for Dog Walking’的绝妙点子。",
    weight: 15,
    image_prompt: "dog with smartphone leash",
    left: { text: "专注主业", effects: { sanity: 5 } },
    right: { text: "立刻转型！", effects: { money: -20, hype: 10, sanity: -10 } }
  },
  {
    id: "gen_054",
    category: "GENERIC",
    text: "投资人路演时，你的 AirPods 没电了，场面一度尴尬。",
    weight: 20,
    image_prompt: "battery low icon red",
    left: { text: "外放！", effects: { hype: -10, sanity: -10 } },
    right: { text: "假装是静默演示", effects: { hype: 5, sanity: -5 } }
  },
  {
    id: "gen_055",
    category: "GENERIC",
    text: "Slack 挂了，办公室突然变得异常安静。",
    weight: 20,
    image_prompt: "quiet office tumbleweed",
    left: { text: "享受宁静", effects: { sanity: 10, team: 5 } },
    right: { text: "催运维修好", effects: { sanity: -5 } }
  },
  {
    id: "gen_056",
    category: "GENERIC",
    text: "我们号称是‘敏捷开发’，但实际上每天都在开 3 小时的会。",
    weight: 30,
    image_prompt: "meeting room sleeping people",
    left: { text: "取消所有会议", effects: { team: 20, sanity: 10 } },
    right: { text: "这就是流程！", effects: { team: -20, sanity: -20 } }
  },
  {
    id: "gen_057",
    category: "GENERIC",
    text: "React 报了 500 个 `useEffect` 依赖警告。",
    weight: 20,
    image_prompt: "yellow warning text screen",
    left: { text: "禁用 Linter", effects: { sanity: 10, team: -5 } },
    right: { text: "逐个修复", effects: { sanity: -20, team: -10 } }
  },
  {
    id: "gen_058",
    category: "GENERIC",
    text: "网太慢了，要不要买 Starlink (星链)？",
    weight: 20,
    image_prompt: "satellite dish roof",
    left: { text: "用手机热点凑合", effects: { team: -10 } },
    right: { text: "买！致敬马斯克", effects: { money: -15, team: 10 } }
  },
  {
    id: "gen_059",
    category: "GENERIC",
    text: "一个 VC 提出只要给他 10% 的股份，他就能给你拉来‘中东土豪’。",
    weight: 30,
    image_prompt: "oil sheikh handshake money",
    left: { text: "骗子吧", effects: { sanity: 5 } },
    right: { text: "成交！", effects: { money: 50, team: -10, hype: 10 } }
  },
  {
    id: "gen_060",
    category: "GENERIC",
    text: "你的‘10x 工程师’虽然产出极高，但他辱骂其他同事是‘菜鸡’。",
    weight: 30,
    conditions: { min_team: 20 },
    image_prompt: "arrogant developer shouting",
    left: { text: "忍了，为了代码", effects: { team: -30, money: 10 } },
    right: { text: "开除他！", effects: { team: 20, money: -10 } }
  },
  {
    id: "gen_061",
    category: "GENERIC",
    text: "我们依赖的开源库作者删库跑路了。",
    weight: 40,
    image_prompt: "404 not found github",
    left: { text: "自己造轮子", effects: { money: -20, team: -20 } },
    right: { text: "寻找替代品", effects: { money: -10, hype: -5 } }
  },
  {
    id: "gen_062",
    category: "GENERIC",
    text: "因为用了 Electron，你的‘Hello World’应用占了 5GB 内存。",
    weight: 20,
    image_prompt: "ram memory full red bar",
    left: { text: "用户电脑太烂", effects: { hype: -10 } },
    right: { text: "优化一下...", effects: { money: -10, team: -10 } }
  },
  {
    id: "gen_063",
    category: "GENERIC",
    text: "要不要在 LinkedIn 上发一篇《我在裁员中学到了什么》的鸡汤文？",
    weight: 20,
    image_prompt: "linkedin logo tears",
    left: { text: "太矫情了", effects: { sanity: 5 } },
    right: { text: "发！打造人设", effects: { hype: 15, team: -10 } }
  },
  {
    id: "gen_064",
    category: "GENERIC",
    text: "为了团建，大家提议去玩‘剧本杀’。",
    weight: 20,
    image_prompt: "detective hat magnifying glass",
    left: { text: "加班更重要", effects: { team: -10 } },
    right: { text: "去！我是凶手", effects: { team: 10, money: -5 } }
  },
  {
    id: "gen_065",
    category: "GENERIC",
    text: "有人提议把早会改成‘平板支撑 (Plank)’早会，以此缩短时间。",
    weight: 20,
    image_prompt: "people planking floor gym",
    left: { text: "好主意！", effects: { team: -10, sanity: 10 } },
    right: { text: "我腰不行", effects: { team: 5 } }
  },
  {
    id: "gen_066",
    category: "GENERIC",
    text: "公司 Wi-Fi 密码贴在墙上太不安全了。",
    weight: 15,
    image_prompt: "sticky note password 123456",
    left: { text: "改成微积分题", effects: { sanity: -5, team: -5 } },
    right: { text: "定期更换", effects: { sanity: -5 } }
  },
  {
    id: "gen_067",
    category: "GENERIC",
    text: "你的 MacBook 转接头坏了，现在无法连接投影仪。",
    weight: 20,
    image_prompt: "broken dongle white cable",
    left: { text: "手画 PPT", effects: { hype: -10, team: 5 } },
    right: { text: "借实习生的用", effects: { sanity: -5 } }
  }
];
