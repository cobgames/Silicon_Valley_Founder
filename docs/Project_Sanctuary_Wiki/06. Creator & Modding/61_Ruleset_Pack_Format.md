# 61_Ruleset_Pack_Format.md

**项目名称：** Project Sanctuary  
**文档类型：** 规则包格式规范 (Ruleset Pack Format)  
**版本：** v1.0  

---

## 中文 (CN)

### 1. 目标
规则包（Ruleset Pack）是“完整玩法模式”的数据化描述，目标是：
- 让内容（卡牌/结局/角色）与引擎逻辑解耦。
- 支持 PGC 与高级 UGC 通过“配置文件”创作与迭代。
- 在保证可玩性的前提下，逐步开放更强控制能力。

### 2. 文件组成（建议）
一个规则包建议由以下文件组成（可按需精简）：
- `ruleset.json`：规则包声明（stats、tags、能力上限、默认长度、版本等）
- `cards.json`：卡牌（故事节点/事件）
- `endings.json`：结局（至少 3 个：好/坏/隐藏）
- `roles.json`（可选）：角色原型与开局标签

> 注：仓库现有数据示例为 TypeScript 常量（见 `types.ts`、`data/cards/*.ts`、`data/endings.ts`）。对创作者开放时建议导出为 JSON，并提供校验与预览运行。

### 3. 兼容性与版本
建议为每个包定义：
- `pack_id`、`version`、`min_engine_version`
- 语义化版本（SemVer），并保留迁移说明（如字段新增/弃用）

### 4. 规则能力的分级开放（建议）
- Tier 0：仅允许编辑内容字段与受限条件模板
- Tier 1+：允许更完整的条件表达、`trigger_ending`、自定义 tag、节奏控制字段

---

## English (EN)

### 1. Goal
A Ruleset Pack is a data-driven definition of a full gameplay mode:
- Decouple content (cards/endings/roles) from engine code.
- Enable PGC and advanced UGC via config-based authoring.
- Allow progressive capability unlock while maintaining playability.

### 2. Recommended Files
- `ruleset.json`
- `cards.json`
- `endings.json`
- `roles.json` (optional)

### 3. Versioning
Define `pack_id`, `version`, and `min_engine_version` (SemVer recommended).

### 4. Progressive Unlock
Tier-based authoring capabilities (Tier 0 restricted; Tier 1+ advanced).

