---
title: 'ADR-0003: 全部源码迁入 src/，启用分层别名'
status: active
owner: 'atticus'
last_updated: '2026-05-06'
source_of_truth: yes
adr: 0003
adr_status: accepted
date: '2026-05-06'
authors: [atticus]
---

## Context

当前仓库存在"双轨目录"问题：根级 `components/`、`views/`、`hooks/`、`services/`、`data/`、`types.ts`、`global.d.ts` 与 `src/components/`、`src/stores/`、`src/platform/` 并存；`apps/` 在根而其他源码分散。CLAUDE.md 描述的三层架构（展示/实例/引擎）在物理目录上没有体现，新增代码每次都要二选一。

## Decision

所有源码迁入 `src/`，目标终态：

```
src/
├── apps/                       # 各应用入口
│   ├── platform-web/
│   ├── life-theater-web/
│   ├── admin-web/
│   ├── admin-api/              # Node 服务（保留独立 package.json）
│   └── mobile-shell/
├── shared/                     # 跨 app 共享
│   ├── components/
│   ├── views/
│   ├── hooks/
│   ├── stores/
│   ├── services/
│   ├── i18n/
│   └── types/
├── domain/                     # 业务核心
│   ├── engine/
│   ├── creator/
│   ├── theme/
│   └── artifacts/
├── projects/                   # 游戏实例
└── content/                    # 游戏数据 + 平台资产
```

路径别名重写（vite.config.ts + tsconfig.json）：

| 旧    | 新                               |
| ----- | -------------------------------- |
| `@/*` | `@/*`（仍指向 `src/`）           |
| —     | `@app/*` → `src/apps/*`          |
| —     | `@shared/*` → `src/shared/*`     |
| —     | `@domain/*` → `src/domain/*`     |
| —     | `@projects/*` → `src/projects/*` |
| —     | `@content/*` → `src/content/*`   |

迁移用 codemod 脚本批量改 import，不手工改。

## Consequences

- 目录意图与代码层级对齐；新人/AI 看到 import 路径前缀就知道层级。
- 一次性的大 PR，diff 庞大但语义清晰（仅文件移动 + import 替换）。
- CLAUDE.md、`docs/architecture/system-architecture.md` 必须同 PR 更新。
- IDE goto-definition 在迁移期会短暂失效（合并别名后恢复）。

## Alternatives considered

- **方案 B（折中）**：仅把 `components/views/hooks/services/types` 收进 `src/shared/`，保留根级 `apps/projects/content/domain/`。改动小一半但保留两个根目录概念。**未采纳**——既然要做就一次到位。
- **保留根级，只整理 src/**：治标不治本。

## Errata（2026-05-06）

本 ADR 落地时**漏审了一类风险**：仓库内**独立 Node 进程**（`src/apps/admin-api/`）的
JS 文件用 `path.resolve(__dirname, '..', '..')` 字面层级算 `REPO_ROOT`，目录搬家后该常量
默默指错（指向 `src/` 而不是仓库根）。前端 `tsc --noEmit` / `vite build` / vitest 全绿，
事故只在静态资产加载时显形（详见 ADR-0007 §1 "真实事故 2026-05-06"）。

**对本 ADR 的"完成定义"补一条**：迁移涉及目录深度变化时，必须对仓库内**每个独立
`package.json` 或独立 Node 进程入口**逐一审计其相对路径计算。今后类似迁移须把这条
列入 PR checklist。
