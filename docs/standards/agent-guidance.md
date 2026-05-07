---
title: 'Agent Guidance（AI 协作）治理规则'
status: active
owner: 'atticus'
last_updated: '2026-05-07'
source_of_truth: yes
---

# Agent Guidance 治理规则

本仓库为 AI agent（Claude Code / Codex / Cursor / 未来）提供分层的指引。
本文件是这套机制的**治理规则**——任何对 agent guidance 文件的修改都应符合本规则。

设计背景：[ADR-0010](../architecture/adr/0010-agent-guidance-architecture.md)。

## 文件层级

### 根级（仓库根目录）

| 文件        | 角色                                       | 谁读                           |
| ----------- | ------------------------------------------ | ------------------------------ |
| `AGENTS.md` | **Canonical**，跨 agent 单一来源           | Claude / Codex / Cursor / 任意 |
| `CLAUDE.md` | 通过 `@AGENTS.md` import + Claude 特有补充 | Claude Code                    |
| `README.md` | 给人类的快速上手                           | 人                             |
| `llms.txt`  | AI agent 工具的 well-known 导航文件        | 工具自动发现                   |

**原则**：Claude / Codex 看到的项目级规则**必须**完全相同——所以两者都直接或间接
读 AGENTS.md。

### 子系统级（各代码目录）

每个有专属规则的子系统在其根目录放一对：

```
<subsystem>/
├── AGENTS.md   ← canonical（子系统的领域规则、踩过的坑、子目录速查）
└── CLAUDE.md   ← 一行 `@AGENTS.md`
```

当前覆盖：

- `src/apps/admin-api/`
- `src/apps/admin-web/`
- `src/apps/platform-web/`
- `src/domain/`
- `src/shared/services/ai/`
- `scripts/`

**何时新建一对**：当子系统超过 5 个文件 + 有不显然的规则 → 必加。
仅有 1-2 个工具脚本的目录不需要。

### 操作动作（runbook）

放 `docs/guides/<task>.md`，**不要**混进 AGENTS.md。

- AGENTS.md 是"什么是错的、什么必须遵守、当前现状"
- runbook 是"做 X 的具体步骤 1..N"

## 内容约束

### 单文件 ≤ 200 行

超过 200 行说明范围太大。拆分思路：

- 把"踩坑历史"挪到 ADR
- 把"操作动作"挪到 `docs/guides/<task>.md`
- 把"长期路线"挪到 ADR-0009 或新 ADR
- 把"类型字典"挪到 `<subsystem>/index.ts` 的 doc comment

### 必有章节

子系统 AGENTS.md 推荐结构：

```md
# <subsystem> · Agent Guidance

<一句话定位 + 与终极目标的关系>

## 在这里改代码必读

### 1. <最容易踩的规则>

### 2. <第二容易踩的规则>

### ...

## 路径速查

<目录树 + 每个文件干什么>

## 常见误区

- ❌ <反例 1> —— <为什么错>
- ❌ <反例 2>
```

### 链接而非复制

引用 ADR / 其他 AGENTS.md / runbook 用相对链接，**不要**复制内容过来。
内容飘移成本远大于 click-through。

### 教训必须就近落地

发现一个新坑 → **写进最近的子系统 AGENTS.md** → 下次 agent 会话不再踩。
不要只写在 commit message 或 Slack 里，那等于丢失。

如果是跨子系统的规则变更 → 起一份 ADR + 更新根 AGENTS.md。

## 何时新增 ADR vs 改 AGENTS.md

| 改动类型                                  | 写入                                           |
| ----------------------------------------- | ---------------------------------------------- |
| 修一个具体规则 / 加一条踩坑记录           | 对应 AGENTS.md                                 |
| 引入新工具 / 新依赖 / 新工作流            | ADR + 更新相关 AGENTS.md                       |
| 修改决策本身（比如"为什么用 X 而不是 Y"） | ADR                                            |
| 新增子系统 + 它的规则                     | 该子系统下新 AGENTS.md + CLAUDE.md，不需要 ADR |

## 维护检查（推荐做但当前未自动化）

后续可加 lint 步骤：

- 每个 `<subsystem>/AGENTS.md` 必须有同名 `<subsystem>/CLAUDE.md`
- 每个 `<subsystem>/CLAUDE.md` 应当只是 `@AGENTS.md` 一行（多于 3 行触发警告）
- 单文件 ≤ 200 行
- 内部链接（相对 / `@`-import）必须解析

当前手工保证。落地自动化等之后真踩问题再做。

## 工具行为说明

| 工具                 | 自动发现规则                                      |
| -------------------- | ------------------------------------------------- |
| Claude Code          | 找最近的 `CLAUDE.md`；支持 `@path/to/file` import |
| Codex / OpenAI tools | 找最近的 `AGENTS.md`（OpenAI 标准）               |
| Cursor               | `.cursor/rules/` 优先；否则读 `AGENTS.md`         |
| 未来工具             | 大概率约定 `AGENTS.md`（行业方向）                |

所以**新内容默认写到 AGENTS.md**，CLAUDE.md 只放 Claude 真正独有的东西
（90% 情况下不需要写）。
