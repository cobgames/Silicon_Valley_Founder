# 52_PGC_Series_Warring_Realms_Plan.md

**项目名称** Project Sanctuary  
**文档类型** PGC 系列制作任务列表（诸国权谋）  
**版本** v1.0

---

## 中文 (CN)

### 0. 目标（Definition of Done）

平台首页（Explore）展示列表可进入并测试 **诸国权谋（warring-realms）**，并达到与 sv-founder 同级别的“内容量与可玩性”：

- 角色数量、卡牌数量、结局数量 ≥ `sv-founder`
- 规则逻辑不需要改引擎（只改内容包 + Theme）
- Theme 在 Menu/Shop/Game/Ending/Graveyard 全流程生效

### 1) 系列定位与边界（制作人/产品）

- 题材：诸国权谋 / 宫廷阴谋 / 联姻与背叛 / 派系博弈
- 情绪价值：紧张、掌控感、反转、代价
- 内容边界：**不使用真实/受版权保护的 IP 名称与设定**；只做“同类型原创世界观”

### 2) 世界观与名词系统（编剧/策划）

- 诸国：3–5 个国家（地理/资源/信仰不同）
- 派系：至少 5 个（王室、军方、教会、商会、密探）
- 核心资源映射到 stats（保持引擎不变）
  - money：军饷/税收/金库
  - sanity：民心/稳定/精神消耗
  - team：盟友/随从/派系支持
  - hype：声望/传闻/正统性

### 3) 角色（Roles）任务

目标：10 个角色（与 sv-founder 对齐），每个角色要有：

- 清晰的开局优势/劣势（stats）
- 起始 tags（用于触发剧情线）
- “玩家可理解”的人设一句话

交付物：

- `content/pgc/warring-realms/bundles/v1/bundle.json` 里的 `roles[]`

### 4) 卡牌（Cards）任务：结构分层与数量

目标：70 张卡（与 sv-founder 对齐），分层建议：

- 通用局势（20）：征税、赈灾、边境、谣言、赦免、处决
- 派系冲突（20）：军方/教会/商会/密探之间的交易与背刺
- 角色专属线（20）：按起始 tags 推进
- 稀有/急迫（10）：`unique/is_urgent` 触发强事件（政变/暗杀/叛乱/婚盟）

交付物：

- `content/pgc/warring-realms/bundles/v1/bundle.json` 里的 `cards[]`

### 5) 结局（Endings）任务：结局树骨架

目标：29 个结局（与 sv-founder 对齐），起步至少保证：

- 3 个主结局：登基/流亡/被处决（好/坏/隐藏的结构）
- 若干派系结局：军阀割据/教会掌权/商会统治/影子内阁
- 至少 1 个“代价型好结局”：赢了王位但失去至亲/民心

交付物：

- `content/pgc/warring-realms/bundles/v1/bundle.json` 里的 `endings[]`

### 6) Theme（主题包）任务

起步 3 套即可，先保证“可读性/对比度/一致性”，再扩充：

- `stone_keep`（石砌城堡，基准）
- `crimson_banners`（赤旗战鼓，高对比）
- `winter_north`（北境寒夜，冷峻）

交付物：

- `content/pgc/warring-realms/themes/*.json`
- `content/pgc/warring-realms/bundles/v1/bundle.json` 的 ruleset 里声明 `default_theme_id/available_theme_ids`

### 7) QA/健康检查（技术/制作）

- 运行校验：`npm run validate:pack -- --input content/pgc/warring-realms/bundles/v1/bundle.json`
- 体验检查：同一 seed 连续跑 3 局，确认：
  - 没有“卡死”（无卡可抽）
  - 结局触发率合理（不是 10 回合必死）
  - `is_urgent` 不会淹没普通卡池

---

## English (EN)

### 0. Goal (Definition of Done)

The Explore showcase can launch and test **Warring Realms** and the series meets sv-founder-level “content volume + playability”:

- roles/cards/endings ≥ `sv-founder`
- no engine changes (content pack + themes only)
- themes apply across Menu/Shop/Game/Ending/Graveyard

### 1) Positioning & Boundaries

- Genre: feudal court intrigue, factions, betrayal, legitimacy
- Emotional value: tension, control, twists, tradeoffs
- IP boundary: no real/protected IP names or settings; original world only

### 2) Worldbuilding & Terminology

- 3–5 kingdoms + 5+ factions
- keep engine stats mapping unchanged (money/sanity/team/hype)

### 3) Roles

Deliver 10 roles with distinct starts, tags, and a clear hook line.

### 4) Cards

Deliver 70 cards with layered structure: global events, faction conflicts, role arcs, rare/urgent events.

### 5) Endings

Deliver 29 endings with at least 3 main endings + faction endings + a “costly victory” ending.

### 6) Themes

Start with 3 themes (readability first), then expand.

### 7) QA / Health Checks

Run `validate:pack`, then do multi-run seed testing to confirm balance and no dead-ends.
