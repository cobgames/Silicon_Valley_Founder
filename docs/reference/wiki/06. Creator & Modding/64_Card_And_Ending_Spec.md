# 64_Card_And_Ending_Spec.md

**项目名称：** Project Sanctuary  
**文档类型：** 卡牌与结局规格 (Card & Ending Spec)  
**版本：** v1.0

---

## 中文 (CN)

### 1. Card（卡牌/事件节点）

参考类型定义：`types.ts:39`

必填字段：

- `id`：唯一 ID（建议命名规范：小写 + 下划线 + 语义化前缀）
- `category`：类别/弧线归属（用于组织与筛选）
- `text`：卡面叙事文本
- `weight`：基础权重
- `image_prompt`：配图提示词（或引用已有图片）
- `left` / `right`：两个选择（文本 + effects + 可选 tag/ending）

可选字段：

- `conditions`：出现条件（见 `62_Condition_Reference.md`）
- `is_urgent`：紧急卡（强插入，慎用）
- `config.unique`：唯一卡（只出现一次）

Choice 结构（见 `types.ts:30`）：

- `effects`：对 stats 的增减
- `add_tag` / `remove_tag`
- `trigger_ending`：选择后直接触发结局（Tier 1+）

### 2. Ending（结局）

参考类型定义：`types.ts:66`

建议至少 3 个结局：

- 好结局 / 坏结局 / 隐藏结局

字段：

- `id`、`title`、`type`、`text`、`image_prompt`
- `condition`（可选）：结局判定条件
- `source_story`（可选）：来源弧线/主题备注

### 3. 推荐的 ID 与标签命名规范

为便于跨端与后端存储：

- 全小写
- 使用 `_` 分隔
- 语义前缀：`card_`、`end_`、`tag_`、`role_` 等

---

## English (EN)

### 1. Card

See `types.ts:39`. Required: `id`, `category`, `text`, `weight`, `image_prompt`, `left/right`.

### 2. Ending

See `types.ts:66`. Recommend at least 3 endings.

### 3. Naming

Lowercase, underscore-separated, semantic prefixes.
