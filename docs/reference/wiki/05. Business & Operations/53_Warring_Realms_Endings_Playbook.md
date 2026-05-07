# 53_Warring_Realms_Endings_Playbook.md

**项目名称** Project Sanctuary  
**文档类型** PGC 结局设计与爽点手册（诸国权谋）  
**版本** v1.0

---

## 中文 (CN)

### 1. 使用方式（给制作人/策划/编剧）

- 本表用于把“结局”从结果做成“爽点目标”：每局都让玩家明确在追什么、赌什么、翻什么。
- `触发方式`分两类：
  - `Condition`：由 stats/turn/标签条件直接触发（偏“局势崩盘/登顶”结局）
  - `Trigger Card`：由剧情线末端卡牌触发（偏“故事线终章”结局）

### 2. 结局总览（29）

| Ending ID                  | 标题     | 类型      | 触发方式                                     | 爽点关键词（指导写作）           |
| -------------------------- | -------- | --------- | -------------------------------------------- | -------------------------------- |
| `wr_end_unicorn_king`      | 真王加冕 | LEGENDARY | Condition                                    | 四维拉满、王座臣服、爽到极致     |
| `wr_end_vaporware_scandal` | 假诏翻车 | BAD       | Condition                                    | 打脸反噬、当众社死、权谋翻车     |
| `wr_end_zombie_company`    | 空壳王朝 | NORMAL    | Condition                                    | 苟住但不赢、拖成尸体、冷幽默尾刀 |
| `wr_end_ngo_pivot`         | 仁义立国 | GOOD      | Condition                                    | 以小搏大、民心归你、正向爽感     |
| `wr_end_corporate_slave`   | 金丝囚笼 | BAD       | Condition                                    | 表面赢麻、实则囚笼、代价爽痛     |
| `wr_end_cult_internal`     | 内斗称王 | WEIRD     | Condition                                    | 把盟友磨成渣、赢内斗输世界       |
| `wr_end_burn_rate`         | 烽火烧尽 | BAD       | Condition                                    | 声望换命、烧穿金库、破灭式爽     |
| `wr_end_money_min`         | 破产流亡 | BAD       | Condition                                    | 金库归零、落荒而逃、惨爽         |
| `wr_end_money_max`         | 金库之王 | GOOD      | Condition                                    | 税盐在手、诸侯低头、硬核爽       |
| `wr_end_sanity_min`        | 疯王     | BAD       | Condition                                    | 赢局输心、疑神疑鬼、疯批爽       |
| `wr_end_sanity_max`        | 仁政千秋 | GOOD      | Condition                                    | 稳如泰山、民心铁板、治国爽       |
| `wr_end_team_min`          | 众叛亲离 | BAD       | Condition                                    | 工具人反噬、背刺收束、刀落爽     |
| `wr_end_team_max`          | 万众归心 | GOOD      | Condition                                    | 联盟成拳、旗帜同向、集结爽       |
| `wr_end_hype_min`          | 臭名昭著 | BAD       | Condition                                    | 名声崩盘、人人喊打、逆风爽痛     |
| `wr_end_hype_max`          | 天命所归 | GOOD      | Condition / Trigger Card                     | 舆论即王权、封神登顶、爽文核心   |
| `wr_end_mars`              | 登天远征 | LEGENDARY | Trigger Card: `wr_story_musk_005_end.right`  | 不争王位争天、跳出棋盘、超纲爽   |
| `wr_end_ai_rebellion`      | 预言反噬 | SCIFI     | Trigger Card: `wr_story_ai_005_end.right`    | 天命机关、棋手现身、反转爽       |
| `wr_end_run_away`          | 连夜出逃 | LEGENDARY | Trigger Card: `wr_story_fraud_005_end.right` | 卷款跑路、极限翻盘、黑爽         |
| `wr_end_sell_out`          | 卖国封侯 | NORMAL    | Condition                                    | 利益最大化、道德崩坏、现实爽     |
| `wr_end_rug_pull`          | 一夜卷款 | BAD       | Trigger Card: `wr_arc_crypto_004.right`      | 造势收割、瞬间蒸发、黑色爽点     |
| `wr_end_office_romance`    | 联姻翻车 | BAD       | Trigger Card: `wr_arc_love_003.right`        | 借婚上位反被吃、打脸爽           |
| `wr_end_digital_ghost`     | 禁术化身 | SCIFI     | Trigger Card: `wr_arc_bio_003_end.right`     | 禁术登神、丢人性、超自然爽       |
| `wr_end_toilet_king`       | 盐铁之王 | WEIRD     | Trigger Card: `wr_arc_pivot_003_end.right`   | 俗到极致就是权力、荒诞爽         |
| `wr_end_cult_leader`       | 封圣称王 | WEIRD     | Trigger Card: `wr_arc_guru_003_end.right`    | 借信仰登顶、封神爽               |
| `wr_end_island_king`       | 孤岛建国 | LEGENDARY | Trigger Card: `wr_arc_sov_003_end.right`     | 立旗称王、另起炉灶、离谱爽       |
| `wr_end_ice_age`           | 长冬降临 | SCIFI     | Trigger Card: `wr_arc_clim_003_end.right`    | 世界级灾变、史诗末日爽           |
| `wr_end_lizard_reveal`     | 影子之手 | WEIRD     | Trigger Card: `wr_role_lizard_003_end.right` | 反转：你才是幕后、爽点爆炸       |
| `wr_end_time_collapse`     | 时局崩塌 | BAD       | Trigger Card: `wr_role_time_003_end.right`   | 改局过头、棋盘碎裂、崩坏爽       |
| `wr_end_cat_world`         | 异邦执政 | LEGENDARY | Trigger Card: `wr_role_cat_004_end.right`    | 外交压制、异邦入主、反差爽       |

### 3. 下一轮内容迭代建议（爽文专项）

- 每个“Trigger Card 结局”补齐 3 段结构：**铺垫**（1–2 张卡）→ **加码**（1 张卡）→ **收束**（1 张 End 卡触发结局）。
- 每个“Condition 结局”在卡池里增加 2–3 张“可控手段卡”，让玩家感觉是“我操作出来的”，而不是随机到死。

---

## English (EN)

### Purpose

Turn endings into intentional “payoff targets” for a爽文 (power-fantasy) experience: fast escalation, sharp reversals, and clear tradeoffs.

### Endings (29)

Use the table above as the single source of truth for each ending’s payoff and trigger path.
