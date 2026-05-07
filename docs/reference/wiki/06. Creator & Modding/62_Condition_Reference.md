# 62_Condition_Reference.md

**项目名称：** Project Sanctuary  
**文档类型：** 条件语法参考 (Condition Reference)  
**版本：** v1.0

---

## 中文 (CN)

### 1. Condition 是什么？

`Condition` 用于描述“某张卡/某个结局在什么情况下成立”。

在现有实现中（见 `types.ts:18`、`services/gameLogic.ts:6`）：

- `Condition` 内的字段是 **AND 关系**：每个被填写的约束都必须满足。
- `has_tag` 采用 **必须全部包含**（`every`）。

### 2. 字段列表（当前实现）

Stats 相关：

- `min_money`, `min_sanity`, `min_team`, `min_hype`
- `max_sanity`（当前仅支持 sanity 的 max）

回合相关：

- `min_turn`

标签相关：

- `has_tag: string[]`（必须都存在）

单一 stat 比较（Legacy 兼容表达）：

- `stat: 'money'|'sanity'|'team'|'hype'`
- `op: '<'|'<='|'>'|'>='`
- `val: number`

### 3. 重要注意事项（坑点）

在当前实现中，`min_*`/`max_*`/`min_turn` 使用了“真值判断”：

- `min_money: 0`、`min_turn: 0`、`max_sanity: 0` 会被当成“未填写”，不会生效。
- 如果你需要与 0 比较，建议使用 `stat/op/val` 表达，例如：`{ stat: "money", op: "<=", val: 0 }`。

> 建议：后续若要面向创作者开放配置，可在引擎侧改成 `!== undefined` 的判断，避免 0 值陷阱。

### 4. 例子（来自示例/PGC）

1. 标签驱动：

- `conditions: { has_tag: ["chasing_truth"] }`（见 `docs/Project_Sanctuary_Wiki/06. Creator & Modding/examples/sample_bundle.json`）

2. 回合门槛：

- `conditions: { has_tag: ["chasing_truth"], min_turn: 2 }`（见 `docs/Project_Sanctuary_Wiki/06. Creator & Modding/examples/sample_bundle.json`）

3. 组合 + 单值比较：

- `condition: { stat: "sanity", op: "<=", val: 0 }`（见 `docs/Project_Sanctuary_Wiki/06. Creator & Modding/examples/sample_bundle.json`）

---

## English (EN)

### 1. What is a Condition?

`Condition` defines when a card/ending is eligible.

In the current implementation (`types.ts:18`, `services/gameLogic.ts:6`):

- All specified fields are evaluated as **AND**.
- `has_tag` requires **all tags** to be present.

### 2. Fields

- `min_money`, `min_sanity`, `min_team`, `min_hype`
- `max_sanity` (only sanity max is supported currently)
- `min_turn`
- `has_tag: string[]`
- Legacy single-stat comparison: `stat`, `op`, `val`

### 3. Gotcha: `0` Values

Current checks treat `0` as “unset” due to truthy checks. Use `stat/op/val` for comparisons against 0.

### 4. Examples

See examples in `docs/Project_Sanctuary_Wiki/06. Creator & Modding/examples/sample_bundle.json`.
