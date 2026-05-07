# 67_Quality_Checklist.md

**项目名称：** Project Sanctuary  
**文档类型：** 作品质量与可玩性检查清单 (Quality Checklist)  
**版本：** v1.0

---

## 中文 (CN)

### 1. 结局健康

- [ ] 至少 3 个结局（好/坏/隐藏）
- [ ] 隐藏结局有明确触发路径（不是概率玄学）
- [ ] 不存在“永远无法触发任何结局”的死局

### 2. 卡池健康

- [ ] `unique` 卡数量受控（避免后期卡池抽空）
- [ ] `is_urgent` 卡数量受控且带严格条件（避免节奏被打断）
- [ ] `weight` 分布合理（避免单卡霸屏）

### 3. 规则与文本一致

- [ ] 卡面叙事与 effects 的方向一致（避免“选项文本说A，数值效果像B”）
- [ ] 标签命名一致，避免拼写差导致弧线断裂（`add_tag` 与 `has_tag`）

### 4. 发布与安全

- [ ] 工具型意图显式选择可见性范围
- [ ] 未成年/明星/IP 按护栏限制分发范围
- [ ] 文本无骚扰/露骨/仇恨等违规内容

---

## English (EN)

### 1. Ending Health

At least 3 endings; hidden ending has a clear path; no dead-end run with no endings.

### 2. Deck Health

Keep `unique`/`is_urgent` counts low; `weight` distribution reasonable.

### 3. Rule/Text Consistency

Effects align with narrative; tags are consistent.

### 4. Publishing & Safety

Tool-intent visibility selection; guardrails respected.
