# 65_Creator_Tiers_And_Permissions.md

**项目名称：** Project Sanctuary  
**文档类型：** 创作者分级与权限 (Creator Tiers & Permissions)  
**版本：** v1.0

---

## 中文 (CN)

### 1. 目标

在不牺牲自由发挥的前提下，通过分级开放能力来控制：

- 可玩性（避免无解/无限循环/卡池抽空）
- 成本（避免极端生成与刷量）
- 内容风险（未成年/明星/IP/文本）

### 2. Tier 定义

**Tier 0（普通创作者）**

- 使用官方 tag 词库
- 使用条件模板（或受限 Condition）
- 不开放 `trigger_ending`、不开放 `unique/is_urgent/weight`

**Tier 1（高级创作者）**

- 开放：自定义 tag（作品内有效）、完整 Condition、`trigger_ending`、`weight/unique/is_urgent`（带上限与提示）
- 必须满足“健康规则”与更严格的发布策略

**Tier 2（官方支持/合作方）**

- 接近规则包作者能力上限（更高上限、更强发布权限）

### 3. 授权机制（建议）

采用“成长解锁 + 申请通道”的混合机制：

- 成长解锁：发布作品数、完读率、低举报率、收到贴纸/收藏等指标达标自动升级
- 申请通道：种子创作者、合作方人工授予

---

## English (EN)

### 1. Goal

Progressive capability unlock to balance freedom with safety, cost, and playability.

### 2. Tier Definitions

Tier 0 restricted, Tier 1 advanced rule control, Tier 2 partner-level.

### 3. Granting

Hybrid: growth-based unlock + application path.
