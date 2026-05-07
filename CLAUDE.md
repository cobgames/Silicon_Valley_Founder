# Claude Code · Project Sanctuary

> Project-level rules are kept in `AGENTS.md` (single source of truth, shared
> with Codex / Cursor / future agents). Claude Code auto-discovers this file
> and the `@AGENTS.md` import below pulls in the canonical content.

@AGENTS.md

---

## Claude-Code-specific notes

These belong to Claude Code only and are not part of the cross-agent contract:

- **Subsystem CLAUDE.md exists alongside AGENTS.md** in each major directory
  (`src/apps/*`, `src/domain/`, `src/shared/services/ai/`, `scripts/`).
  Claude Code's nearest-CLAUDE.md auto-discovery still works—each subsystem
  CLAUDE.md is a thin wrapper that does `@AGENTS.md` of the same dir.
- **When stuck, prefer reading the subsystem AGENTS.md before grepping the
  whole repo.** The subsystem files encode "what surprised people last time"
  and save context.
- When Claude Code's environment differs from Codex's (e.g. Claude can run
  shell commands, Codex may not), call out the difference at the call site
  rather than encoding it here.

---

## 项目愿景（产品视角）

本仓库的终极目标是 **AI 驱动的叙事游戏生成平台**——从 PGC 内容生产逐步演进到 UGC
创作平台。完整愿景陈述、变现模式、用户旅程见 ADR-0009 的 Context 章节
（[`docs/architecture/adr/0009-product-evolution-audit.md`](./docs/architecture/adr/0009-product-evolution-audit.md)），
当前阶段评估和路线图也在那里。

旧版 CLAUDE.md（迁移前 ~480 行的描述性长文）已被本文件替代。其中：

- **架构 / 路径别名 / 5 条铁律 / 5 个常见误区** → `AGENTS.md`
- **游戏引擎类型定义（Card/Choice/Condition/Ending）** →
  [`src/domain/AGENTS.md`](./src/domain/AGENTS.md)
- **AI 集成安全约束** →
  [`src/shared/services/ai/AGENTS.md`](./src/shared/services/ai/AGENTS.md)
- **环境变量 / dev 命令** → `AGENTS.md` "常用命令"
- **经济系统 / 主题系统** → 当前 PGC 阶段的实现细节，需要时去看
  `src/shared/data/shop.ts` `src/domain/theme/` 即可，文档化优先级低
