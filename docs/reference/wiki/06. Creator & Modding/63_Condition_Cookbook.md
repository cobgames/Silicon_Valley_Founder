# 63_Condition_Cookbook.md

**项目名称：** Project Sanctuary  
**文档类型：** 条件与标签 Cookbook（可复制范例）  
**版本：** v1.0

---

## 中文 (CN)

> 本页提供“照抄就能用”的常见规则模式，面向 Tier 0/1 创作者。

### 1) 三段式弧线（Arc）连锁

目标：用 tag 把一条故事线串起来（起 → 承 → 转/终）。

- 起：玩家做出选择后 `add_tag: ["arc_started"]`
- 承：后续卡 `conditions: { has_tag: ["arc_started"] }`
- 终：终局卡 `conditions: { has_tag: ["arc_started"], min_turn: 20 }` 并在选项中 `trigger_ending`

### 2) “隐藏结局”的最小做法（好/坏/隐藏）

目标：确保至少 3 个结局存在，并且隐藏结局需要额外条件。

- 好结局：`condition: { min_team: 60, min_hype: 60 }`
- 坏结局：`condition: { stat: "money", op: "<=", val: 0 }`
- 隐藏结局：`condition: { has_tag: ["secret_key"], min_turn: 25, min_sanity: 40 }`

### 3) 低成本门槛：让“救命牌”更容易出现

目标：当某个 stat 很低时，让提供正向效果的卡更容易出现。

说明：现有引擎会在 `stats[stat] < 20` 且卡的任一选项能提升该 stat 时增加权重（见 `services/gameLogic.ts`）。创作者只需确保卡牌确实提供正向 effects。

### 4) 用 `unique` 控制“只出现一次”的关键节点

目标：关键剧情只出现一次，避免重复刷屏。

建议：

- 只有“剧情推进节点”使用 `config: { unique: true }`
- 不要把大量普通卡设为 unique，否则后期卡池会被抽空

### 5) 用 `is_urgent` 做“强制插入”的紧急事件（慎用）

目标：当触发某种危险状态时，把紧急卡强制插入。

建议：

- `is_urgent` 卡必须带严格条件（如 `has_tag` + `min_turn`），并控制数量。
- 一旦存在符合条件的 `is_urgent` 卡，引擎会优先返回该卡（见 `services/gameLogic.ts`）。

---

## English (EN)

> Copy-paste patterns for Tier 0/1 creators.

### 1) Arc chaining via tags

Use `add_tag` and `has_tag` to create a three-act arc (start → mid → end).

### 2) Minimal 3 endings (good/bad/hidden)

Define 3 endings; gate the hidden ending behind an extra tag and thresholds.

### 3) “Rescue card” behavior

The engine boosts weights of cards that can improve stats below 20 (see `services/gameLogic.ts`).

### 4) Use `unique` for key beats

Mark only key progression beats as `unique`.

### 5) Use `is_urgent` sparingly

Urgent cards override normal selection when eligible.
