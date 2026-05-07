---
title: 'ADR-0010: 多 AI 协作的 agent guidance 双层架构（AGENTS.md + 子系统下沉）'
status: active
owner: 'atticus'
last_updated: '2026-05-07'
source_of_truth: yes
adr: 0010
adr_status: accepted
date: '2026-05-07'
authors: [atticus]
---

## Context

仓库未来同时使用多个 AI agent 协作：

- **Claude Code** —— 主编辑器（auto-discovers `CLAUDE.md`）
- **Codex / Cursor** —— review / 第二意见（auto-discovers `AGENTS.md`，OpenAI 推动的标准）
- 未来可能加入更多

原 `CLAUDE.md`（~480 行）是单文件、全部内容堆在仓库根：

- 项目定位 / 三层架构 / 目录结构 / 路径别名 / 5 维度规则 / 类型定义 / 安全约束 /
  经济系统 / 主题系统 / 技术栈 / dev 命令 / 未来路线 / Claude Code 注意事项

每次 Claude 会话都把 480 行加载到 context window，**约 3K tokens** 中绝大部分跟当下
任务无关（编辑 admin-api 时不需要读经济系统的描述）。

同时原 CLAUDE.md 是 Claude 专属——Codex 看不见。复制一份 AGENTS.md 又会内容漂移。

## Decision

采用**双层架构**：

### 第一层：AGENTS.md 是 SoT，CLAUDE.md 通过 `@AGENTS.md` import

```
仓库根/
├── AGENTS.md       ← canonical（所有 agent 都看这个）
├── CLAUDE.md       ← 第一行就 `@AGENTS.md` import，后面只放 Claude 特有补充
└── ...
```

- AGENTS.md 是 OpenAI / Cursor / Codex 等工具的约定
- CLAUDE.md 是 Claude Code 的约定
- 通过 import 共享内容，**单一来源不漂移**
- Claude 特有的内容（比如"运行 shell 命令的注意"）放 CLAUDE.md 自己的部分

### 第二层：agent guidance 按子系统下沉

```
src/apps/admin-api/AGENTS.md       ← admin-api 专属规则（路径常量计算、API contract...）
src/apps/admin-api/CLAUDE.md       ← `@AGENTS.md` 一行
src/apps/admin-web/AGENTS.md       ← admin-web 专属
src/apps/platform-web/AGENTS.md    ← 玩家前端专属
src/domain/AGENTS.md               ← 引擎纯函数纪律 / 类型字典
src/shared/services/ai/AGENTS.md   ← AI 安全约束 / provider 链
scripts/AGENTS.md                  ← 跨平台 .mjs 规则 / lib.mjs 用法
```

每个子系统 AGENTS.md 配同名 CLAUDE.md（一行 `@AGENTS.md`）。

Claude Code 的 nearest-CLAUDE.md auto-discovery 会自动加载离当前编辑文件最近的
CLAUDE.md，因此编辑 `src/apps/admin-api/server.js` 时只加载根 AGENTS.md（路径别名 / 5
铁律）+ admin-api AGENTS.md（路径常量计算坑）—— **跟手头任务严格相关的内容**，节省
3K+ tokens。

### 第三层：runbook 单独成文件，不混入 AGENTS.md

`docs/guides/<task>.md`：

- `add-new-card.md` —— 添加新卡牌 7 步
- `rebuild-asset-map.md` —— 重建 default-asset-map.json
- `publish-snapshot.md` —— 发布游戏快照

agent guidance 是"规则 / 约束 / 现状"，runbook 是"动作清单"。混在一起会让规则被
动作淹没。

## Consequences

### 收益

- **单 SoT**：所有 agent（Claude / Codex / Cursor / 未来）从 AGENTS.md 读相同规则，
  内容不漂移
- **任务相关上下文**：每个会话只加载必要的 agent guidance（节省 ~70% context）
- **教训沉淀有归属**：踩坑后写进**最近的子系统 AGENTS.md**，下个 agent 会话受益
- **跨工具协作可行**：Codex 走 AGENTS.md 路径做 review，Claude Code 走 CLAUDE.md
  路径写代码，二者读同样的规则

### 成本

- 文件数量从 1 增到 16（根 2 + 6 子系统 × 2 + 3 runbook + 本 ADR）。
  长期看是必要复杂度，不是 over-engineering
- CLAUDE.md `@AGENTS.md` import 语法是 Claude Code 独有 —— Codex 不识别
  （但 Codex 走 AGENTS.md 直接读，不需要 import）

### 不做的事

- **不**新增 `.cursor/rules/` —— Cursor 用户走 AGENTS.md
- **不**搞 skills / commands —— 等真有重复任务再固化
- **不**用 symlinks（Windows git 不友好）

## Alternatives considered

- **保留单 CLAUDE.md，让 Codex 也读它**：不可行，Codex 不查找 CLAUDE.md
- **AGENTS.md 是 symlink 到 CLAUDE.md**：Windows + git 兼容性差
- **每个文件保留完整副本，靠 lint 检查同步**：增加维护点；任何修改都得改两处
- **只在根放 AGENTS.md，不下沉子系统**：保留了 480 行加载问题；教训没归属

## Migration（已执行）

- ✅ 写根 AGENTS.md（120 行）
- ✅ CLAUDE.md 瘦身到 30 行 `@AGENTS.md` + Claude 特有附注
- ✅ 6 子系统 AGENTS.md + 同名 CLAUDE.md 一行 import
- ✅ 3 runbook 移到 `docs/guides/`
- ✅ `docs/standards/agent-guidance.md` 编码本约定
- ✅ `llms.txt` 在 "Repo guides" 顶部标注 AGENTS.md
- ✅ 本 ADR 记录决策

## Long-term

当某个子系统的 AGENTS.md 超过 200 行 → 拆。例如 admin-api 未来 JS→TS 完成后，
`AGENTS.md` 可拆 `AGENTS.md`（铁律）+ `MIGRATION.md`（迁移进度记录）。
单个 agent guidance 文件**不应**超过 200 行——否则违背"任务相关上下文"原则。
