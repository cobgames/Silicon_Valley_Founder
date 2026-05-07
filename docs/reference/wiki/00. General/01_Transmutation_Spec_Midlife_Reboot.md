# 01_Transmutation_Spec_Midlife_Reboot.md

**项目名称：** Project Sanctuary (避难所计划)
**文档类型：** 转译说明书 (Transmutation Spec)
**母体项目：** sv-founder
**目标主题：** 中年再出发 / 职场二次起步
**项目名称：** 《中年再启 / Midlife Reboot》
**副标题：** “稳住节奏，重建体面”
**版本：** v0.1 (制作人草案)
**存储路径：** /Project_Sanctuary/Docs/00_General/01_Transmutation_Spec_Midlife_Reboot.md

---

## 0. 目的与边界

**目的：** 将 sv-founder 的结构完整性转译为一个“情绪与系统本质不同”的新项目，避免换皮。
**边界：** 不改引擎结构与基础交互，只改内容、语义、规则阈值、风格与结局结构。

---

## 1. 核心锚点与一句话定义

**锚点：** 30-45 岁职场人“二次起步”的现实困境与心理重建。
**一句话定义：** “在人生的第二幕里，把身心与体面一起从头搭起来。”

**核心情绪：**

- 主色：真实、克制、带一点自嘲的温暖
- 禁忌：过度鸡汤、虚假的爽感、逆天成功学

**目标用户：**

- 30-45 岁，经历职业或家庭结构变化的人群
- 对“稳定/体面/价值感”敏感但仍愿意尝试

---

## 2. 四维属性转译 (必改)

> 目标：让玩家的行为逻辑与风险收益结构发生变化。

| 原属性 | 新名称   | 含义                   | 典型风险               | 典型收益           |
| ------ | -------- | ---------------------- | ---------------------- | ------------------ |
| money  | 现金流   | 可用资源与缓冲能力     | 现金流断裂导致选择受限 | 购买学习/资源缓冲  |
| sanity | 稳定性   | 精神与生活秩序         | 情绪崩盘/拖延/焦虑     | 维持长期规划执行力 |
| team   | 支持系统 | 家庭/朋友/同事的支持度 | 孤立无援、信任损耗     | 协作机会、转介绍   |
| hype   | 能见度   | 行业内可见度/口碑      | 被误解/负面传播        | 新机会与更好议价   |

**UI 呈现建议：**

- money -> “现金流”
- sanity -> “稳定性”
- team -> “支持度”
- hype -> “能见度”

---

## 3. 情绪曲线与叙事结构

**节奏结构：**

- **起步期 (0-20 回合)**：迷茫与挫折、现实压力显性化
- **调整期 (20-50 回合)**：决策复杂化，关系与资源出现博弈
- **再出发期 (50+ 回合)**：选择更清晰，代价更真实，结局更有重量

**叙事语气：**

- 平实、克制、带轻微幽默
- 以“现实人称视角”替代“梗文化话术”

---

## 4. 角色与身份原型 (建议 6-8 个)

**角色目标：** 让每个角色的“初始标签与属性”体现现实路径差异。

### R01 被裁的中层管理者

- **定位**：稳定被打断，急需现金流与支持系统
- **建议起始**：money 45 / sanity 55 / team 40 / hype 20
- **起始标签**：`laid_off`, `mid_manager`, `mortgage`
- **avatar_prompt**： “middle-aged manager, warm light, calm face, office casual”

### R02 返乡再出发者

- **定位**：回到小城，支持度上升但机会减少
- **建议起始**：money 50 / sanity 60 / team 60 / hype 15
- **起始标签**：`returning_home`, `family_pressure`
- **avatar_prompt**： “returning hometown, soft daylight, simple clothes, calm”

### R03 照护者重返职场

- **定位**：时间被切割，稳定性易波动
- **建议起始**：money 35 / sanity 45 / team 70 / hype 10
- **起始标签**：`caregiver`, `resume_gap`, `support_system`
- **avatar_prompt**： “caregiver, warm indoor light, gentle eyes, quiet strength”

### R04 传统行业转型工程师

- **定位**：技术底子稳，但技能更新压力大
- **建议起始**：money 55 / sanity 50 / team 45 / hype 25
- **起始标签**：`skill_gap`, `long_game`
- **avatar_prompt**： “senior engineer, workshop vibe, muted colors, focused”

### R05 自由职业多线并行者

- **定位**：现金流波动大，但能见度可提升
- **建议起始**：money 40 / sanity 50 / team 30 / hype 45
- **起始标签**：`side_hustle`, `networking`
- **avatar_prompt**： “freelancer workspace, laptop, coffee, soft warm light”

### R06 体制内转型者

- **定位**：稳定性强，但市场能见度低
- **建议起始**：money 60 / sanity 70 / team 50 / hype 10
- **起始标签**：`stable_path`, `good_reputation`
- **avatar_prompt**： “steady professional, neutral tone, calm demeanor, tidy desk”

### R07 创业失败的前老板

- **定位**：能见度与关系仍在，但压力与债务高
- **建议起始**：money 30 / sanity 40 / team 55 / hype 50
- **起始标签**：`risk_play`, `debt`, `good_reputation`
- **avatar_prompt**： “former founder, tired but composed, muted palette, dusk light”

---

## 5. 标签体系重构 (示例)

**核心标签群：**

- 身份类：`laid_off`, `returning_home`, `caregiver`, `mid_manager`
- 压力类：`family_pressure`, `mortgage`, `health_alarm`
- 机会类：`referral`, `mentor`, `gov_grant`, `side_hustle`, `upskill`
- 风险类：`ageism`, `salary_cut`, `skill_gap`, `burnout`
- 策略类：`resume_gap`, `networking`, `long_game`, `boundary`, `stable_path`, `risk_play`
- 资源类：`debt`, `support_system`
- 口碑类：`good_reputation`

**要求：** 标签重叠率低于旧项目 40%，形成新的叙事链条。

---

## 6. 结局结构与分布 (建议)

**结局类型建议分布：**

- GOOD_END: 20%
- NORMAL_END: 40%
- BAD_END: 30%
- WEIRD_END/LEGENDARY_END: 10%

**结局调性：**

- “现实但有尊严”的收束
- “爽文/逆袭”仅作为低概率彩蛋（归入 WEIRD/LEGENDARY）

**彩蛋结局样例 (低概率)：**

1. **《体面逆袭》**：多年积累的口碑在一次关键机会中爆发，你拿回了议价权与尊严。
2. **《贵人出现》**：一个被遗忘的关系突然伸手，让你跨过了“最后一道坎”。
3. **《迟到的签名》**：你没有暴富，但拿到了能证明自我价值的一纸签约。

**彩蛋触发建议 (草案)：**

- **基础门槛**：触发时刻 `turnCount >= 45`，避免早期爽感破坏基调。
- **属性阈值**：`cashflow >= 70` 且 `stability >= 60`（用“稳中有余”触发，不是极限爆发）。
- **标签条件**（满足其一或组合）：`mentor` / `referral` / `long_game` / `good_reputation`。
- **负面排除**：若存在 `burnout` 或 `health_alarm`，强制不触发彩蛋。
- **概率控制**：在满足条件后，触发概率控制在 3%-5%。

---

## 7. 风格与美术锚点

**风格方向：** 温暖写实、低饱和、带手作质感

- **色板**：驼色、灰蓝、木质暖棕、低饱和绿
- **材质**：纸张、布料、木纹、旧金属
- **光照**：傍晚/室内暖光、阴影柔和

**关键词示例 (Prompt 锚点)：**

- “soft warm light, paper texture, muted colors, quiet office, worn notebook”
- “wood grain, dusty sunlight, calm atmosphere, minimal clutter”

**禁止方向：** 赛博、霓虹、过度鲜艳、强烈未来感

**风格锚点词库 (可复用模板)：**

- **场景**：quiet office, small meeting room, home desk, late night desk, coffee shop corner
- **材质**：paper texture, wood grain, linen fabric, brushed metal
- **光线**：warm dusk light, soft indoor light, diffused sunlight, gentle shadow
- **情绪**：calm, restrained, hopeful, grounded, quiet confidence
- **构图**：minimal clutter, centered subject, soft depth of field

---

## 8. 音效与情绪感知

- 轻微纸张/木质敲击
- 低频、缓慢节奏的 Lo-fi
- 音效密度降低，强调“克制感”

---

## 9. 商业化主题与话题性判断

**话题性支点：**

- 中年焦虑、再就业、家庭责任与自我价值
- “体面”与“现实妥协”的冲突

**商业化切入：**

- 主题包可售：如“再出发工具箱”“职场复盘册”
- 会员权益可包装为“稳定性支持”“资源补给”
- 付费愿意为“身份认同与情绪陪伴”买单

**风险：** 情绪过于现实可能导致压抑，需要“温暖与希望”平衡。

---

## 10. 差异化验收指标 (DoD)

- 新标签与旧项目重叠率 < 40%
- 结局类型分布明显不同（GOOD/WEIRD 降低）
- 四维属性均值/方差与母体明显偏移
- 文案语气抽样评审通过率 > 80%

---

## 11. 转译执行流程 (建议)

1. 建立标签映射表与禁用词清单
2. 对角色与卡牌文本批量重写（保留结构，重写语义）
3. 手工抽样 20-30 张卡牌校验情绪与语气
4. 结局阈值与分布调整

---

## 12. 下一步明确动作

- 确认项目名称与副标题
- 确定四维属性的新 UI 文案
- 产出 20-30 张试跑卡牌与 3 个结局草案
- 进行第一次“本质变化”评审

---

## 13. 卡牌草案 (第一批 20 张)

**说明：** 默认权重 `weight = 100`，数值增减以 `money/sanity/team/hype` 表示（对应现金流/稳定性/支持度/能见度）。

### C01 裁员通知

- **id**: `mr_core_001` / **category**: `CORE`
- **text**: “部门裁撤名单上有你。邮件里的语气很客气，现实一点也不客气。”
- **left**: 先领补偿、稳住现金流
  - effects: money +10, sanity +5, hype -5
  - add_tag: `laid_off`
- **right**: 争取更好的条件
  - effects: money +15, sanity -5, team -5
  - add_tag: `laid_off`
- **image_prompt**: “quiet office, empty desk, warm dusk light, muted colors”

### C02 简历空档

- **id**: `mr_core_002` / **category**: `CORE`
- **text**: “空档期要怎么写？你知道面试官只看三秒。”
- **left**: 稍微粉饰
  - effects: hype +10, sanity -5
  - add_tag: `resume_gap`
- **right**: 坦诚说明
  - effects: team +5, sanity +5, hype -5
  - add_tag: `good_reputation`
- **image_prompt**: “resume on wooden desk, soft light, paper texture”

### C03 家庭餐桌

- **id**: `mr_family_001` / **category**: `FAMILY`
- **text**: “饭桌上的话题总会绕回你的工作，孩子看着你。”
- **left**: 直说近况并给出计划
  - effects: team +10, sanity -5
  - add_tag: `family_pressure`
- **right**: 转移话题
  - effects: sanity +5, team -5
  - add_tag: `family_pressure`
- **image_prompt**: “warm dinner table, muted colors, family silhouettes”

### C04 技能补课

- **id**: `mr_skill_001` / **category**: `SKILL`
- **text**: “新岗位要求的工具你没用过，但你知道这是硬伤。”
- **left**: 报名系统课程
  - effects: money -10, sanity +5, hype +5
  - add_tag: `upskill`
- **right**: 自学硬啃
  - effects: sanity -5, team +5
  - add_tag: `long_game`
- **image_prompt**: “notebook, online course screen, soft warm light”

### C05 熟人内推

- **id**: `mr_opportunity_001` / **category**: `OPPORTUNITY`
- **text**: “老同事说可以内推，但薪资会比以前低一截。”
- **left**: 接受降薪，先回到轨道
  - effects: money -5, team +10, hype +5
  - add_tag: `referral`, `salary_cut`
- **right**: 保持价位，坚持谈判
  - effects: hype +5, sanity -5
  - add_tag: `long_game`
- **image_prompt**: “cafe meeting, quiet conversation, muted palette”

### C06 体检警报

- **id**: `mr_health_001` / **category**: `HEALTH`
- **text**: “体检报告上有几项被圈了出来，你盯着它看了很久。”
- **left**: 预约检查并调整作息
  - effects: money -5, sanity +10
  - add_tag: `health_alarm`
  - remove_tag: `burnout`
- **right**: 先不管，等忙完再说
  - effects: sanity -10
  - add_tag: `burnout`
- **image_prompt**: “medical report, soft light, quiet room”

### C07 副业启动

- **id**: `mr_opportunity_002` / **category**: `OPPORTUNITY`
- **text**: “朋友提议一起做个小副业，赚点稳定现金流。”
- **left**: 试着做一阵
  - effects: money +5, sanity -5, hype +5
  - add_tag: `side_hustle`
- **right**: 专注主线
  - effects: sanity +5, team +5
  - add_tag: `long_game`
- **image_prompt**: “late night desk, side project, muted colors”

### C08 导师会谈

- **id**: `mr_relation_001` / **category**: `RELATION`
- **text**: “一位前辈愿意指导你，但他的话不太好听。”
- **left**: 接受建议，调整方向
  - effects: team +10, sanity +5
  - add_tag: `mentor`
- **right**: 坚持自己的路
  - effects: hype +5, team -10
  - add_tag: `skill_gap`
- **image_prompt**: “mentor meeting, warm desk lamp, notebook”

### C09 房贷重算

- **id**: `mr_finance_001` / **category**: `FINANCE`
- **text**: “银行打来电话，提出可以延长还款周期。”
- **left**: 拉长周期换空间
  - effects: money +10, sanity -5
  - add_tag: `mortgage`
- **right**: 卖掉一部分资产
  - effects: money +15, sanity -10
  - add_tag: `mortgage`
- **image_prompt**: “mortgage papers, muted beige tones, soft light”

### C10 工具升级

- **id**: `mr_skill_002` / **category**: `SKILL`
- **text**: “新系统上线，你被安排去做接口对接。”
- **left**: 求助年轻同事
  - effects: team +10, sanity -5
  - add_tag: `support_system`
- **right**: 自己扛到凌晨
  - effects: sanity -10
  - add_tag: `burnout`
- **image_prompt**: “old laptop, sticky notes, late night light”

### C11 学费压力

- **id**: `mr_family_002` / **category**: `FAMILY`
- **text**: “孩子的课外班要续费，你看着账单犹豫。”
- **left**: 砍掉开支
  - effects: money +10, sanity -5, team -5
  - add_tag: `family_pressure`
- **right**: 接临时兼职
  - effects: money +5, sanity -10
  - add_tag: `side_hustle`
- **image_prompt**: “tuition receipt, warm indoor light, paper texture”

### C12 低薪 Offer

- **id**: `mr_opportunity_003` / **category**: `OPPORTUNITY`
- **text**: “面试通过了，但薪资低于预期。”
- **left**: 先接下来
  - effects: money +5, hype +5
  - add_tag: `salary_cut`
- **right**: 正式还价
  - effects: hype +10, sanity -5, team -5
  - add_tag: `good_reputation`
- **image_prompt**: “job offer letter, quiet office, muted colors”

### C13 行业沙龙

- **id**: `mr_core_003` / **category**: `CORE`
- **text**: “周末有场行业沙龙，你不知道值不值得去。”
- **left**: 去露个面
  - effects: hype +10, money -5, sanity -5
  - add_tag: `networking`
- **right**: 把时间留给家人
  - effects: sanity +5, hype -5
  - add_tag: `family_pressure`
- **image_prompt**: “small conference room, soft light, muted palette”

### C14 年龄偏见

- **id**: `mr_risk_001` / **category**: `RISK`
- **text**: “有人暗示你‘更适合稳定岗位’。”
- **left**: 用成果回应
  - effects: hype +5, sanity -5
  - add_tag: `ageism`, `good_reputation`
- **right**: 正面交锋
  - effects: sanity +5, team -5
  - add_tag: `ageism`
- **image_prompt**: “office corridor, muted tones, subtle tension”

### C15 救火项目

- **id**: `mr_core_004` / **category**: `CORE`
- **text**: “临时项目要救火，经理点名让你顶上。”
- **left**: 硬上，顶住
  - effects: team +10, sanity -10, hype +5
  - add_tag: `long_game`
- **right**: 守住边界
  - effects: sanity +10, hype -5
  - add_tag: `boundary`
- **image_prompt**: “late office, warm lamp, papers scattered”

### C16 亲友借款

- **id**: `mr_finance_002` / **category**: `FINANCE`
- **text**: “现金流快见底了，你想起了一个老朋友。”
- **left**: 开口求助
  - effects: team +10, sanity -5
  - add_tag: `support_system`
- **right**: 高息贷款
  - effects: money +15, sanity -10
  - add_tag: `debt`
- **image_prompt**: “phone call, warm light, quiet room”

### C17 伴侣建议

- **id**: `mr_relation_002` / **category**: `RELATION`
- **text**: “伴侣建议你去重新系统学习，你有点不甘心。”
- **left**: 接受建议
  - effects: money -10, sanity +5, team +10
  - add_tag: `upskill`
- **right**: 坚持旧路径
  - effects: hype +5, team -10
  - add_tag: `skill_gap`
- **image_prompt**: “home desk, warm light, books, quiet mood”

### C18 行业分享

- **id**: `mr_opportunity_004` / **category**: `OPPORTUNITY`
- **text**: “一个小型论坛邀请你做分享，报酬不高。”
- **left**: 上台分享
  - effects: hype +15, sanity -5
  - add_tag: `good_reputation`
- **right**: 谢绝
  - effects: sanity +5
  - add_tag: `long_game`
- **image_prompt**: “small stage, soft spotlight, warm tones”

### C19 作息守护

- **id**: `mr_core_005` / **category**: `CORE`
- **text**: “你发现自己已经很久没按时吃饭了。”
- **left**: 固定作息
  - effects: sanity +10, team +5
  - remove_tag: `burnout`
- **right**: 再扛一阵
  - effects: money +5, sanity -10
  - add_tag: `burnout`
- **image_prompt**: “simple meal, warm light, quiet room”

### C20 冒险邀约

- **id**: `mr_opportunity_005` / **category**: `OPPORTUNITY`
- **text**: “老同学邀你加入一家公司，风险高但空间大。”
- **left**: 试一把
  - effects: hype +10, money -10, sanity -5
  - add_tag: `risk_play`
- **right**: 走稳妥路线
  - effects: team +10, money +5
  - add_tag: `stable_path`
- **image_prompt**: “night city, muted colors, quiet decision mood”

---

## 14. 结局草案 (第一批 5 个)

**说明：** 条件使用引擎支持的 Condition 字段，彩蛋结局需在流程中避免 `burnout` / `health_alarm` 触发。

### E01 稳定落地

- **id**: `end_midlife_stable`
- **type**: `NORMAL_END`
- **condition**: `min_money: 60`, `min_sanity: 60`, `min_team: 50`, `min_turn: 40`
- **text**: “你没有逆天翻盘，但你的节奏重新被你拿回。体面、稳定、可持续。”
- **image_prompt**: “warm office, wooden desk, soft dusk light, muted palette”

### E02 回到轨道

- **id**: `end_midlife_reframe`
- **type**: `GOOD_END`
- **condition**: `min_sanity: 70`, `min_team: 60`, `has_tag: [mentor, good_reputation]`
- **text**: “你用稳健的方式重建了职业与自我。新的位置不耀眼，但真正属于你。”
- **image_prompt**: “handshake, quiet office, soft light, paper texture”

### E03 过载停机

- **id**: `end_midlife_exhausted`
- **type**: `BAD_END`
- **condition**: `max_sanity: 20`, `min_turn: 25`
- **text**: “你决定先停下来。不是失败，是为了不再伤害自己。”
- **image_prompt**: “dim room, empty chair, muted colors, quiet night”

### E04 体面逆袭 (彩蛋)

- **id**: `end_midlife_legendary`
- **type**: `LEGENDARY_END`
- **condition**: `min_money: 80`, `min_sanity: 70`, `min_hype: 70`, `has_tag: [good_reputation, long_game]`, `min_turn: 50`
- **text**: “多年积累在某个节点突然回响，你拿回了议价权与尊严。”
- **image_prompt**: “soft spotlight, subtle stage, warm tones, quiet confidence”

### E05 贵人出现 (彩蛋)

- **id**: `end_midlife_patron`
- **type**: `WEIRD_END`
- **condition**: `min_team: 80`, `min_hype: 60`, `has_tag: [referral]`, `min_turn: 45`
- **text**: “一个被遗忘的关系突然伸手，你跨过了那道反复卡住的门槛。”
- **image_prompt**: “quiet cafe, envelope on table, warm light, muted colors”

---

## 15. 落地补充 (已写入规则集)

- **兜底结局**：四维上限/下限、`burnout`/`health_alarm` 两类强制结局。
- **后期卡池**：新增 18 张中后期卡牌（`min_turn: 20/30/40/50`），波动幅度更大。
- **突发结局**：两张唯一卡触发“突然停机/意外邀约”。
- **终盘高压线**：新增 2 张终盘卡（`min_turn: 55`），强制收束体验。
- **主线权重**：`mr_arc_*` 主线卡权重提升至 120。
- **彩蛋爽感线**：新增低概率主旨分享卡，触发彩蛋结局 `end_midlife_flash`。
- **后期波动加权**：`min_turn >= 40` 的卡牌数值幅度约提升 1.5 倍。

---

## 16. 主线故事线清单 (中后期)

- **复盘链**：`mr_arc_001` → `mr_arc_002` → `mr_arc_003`（复盘/学习/岗位机会）
- **带队链**：`mr_arc_004`（带队抉择）
- **债务链**：`mr_arc_005`（还款分岔）
- **家庭链**：`mr_arc_006`（边界与承诺）
- **稳定链**：`mr_arc_007`（稳定路线 vs 高曝光）
- **健康链**：`mr_arc_008`（恢复与加速）

## 17. 终盘高压线 (终局抉择)

- **稳定 offer**：`mr_final_001`（现金流告急时的硬分岔）
- **停机抉择**：`mr_final_002`（过劳触发的终局选择）

## 18. 彩蛋爽感线 (低概率)

- **主旨分享**：`mr_easter_001` → 结局 `end_midlife_flash`
