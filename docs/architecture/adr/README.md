---
title: 'Architectural Decision Records (ADR)'
status: active
owner: 'docs-team'
last_updated: '2026-05-06'
source_of_truth: yes
---

# Architectural Decision Records

本目录记录对仓库架构、目录结构、依赖、构建/部署、约定有显著影响的决策。每个 ADR 都是一次"决定的存证"——决定何时做出、为什么、有哪些备选、影响是什么。

## 何时新建 ADR

- 修改根目录结构（迁移大块代码、新增/合并顶级目录）
- 切换核心依赖、构建工具、运行时（如 npm → pnpm、Vite → 其它）
- 修改安全敏感的边界（凭证、鉴权、跨域）
- 引入或废弃跨 app 的共享 package
- 改变测试 / CI / 发布策略

## 模板

```markdown
---
adr: NNNN
title: 决策标题（动词开头）
status: proposed | accepted | superseded | deprecated
date: YYYY-MM-DD
authors: [name]
supersedes: NNNN # 可选
---

## Context

为什么要做这件事。背景、问题、约束。

## Decision

我们决定做什么。

## Consequences

正面后果（收益）。
负面后果（成本、技术债、需要持续维护的东西）。

## Alternatives considered

其它备选方案，以及为什么没选。
```

## 索引

- [0001 - 收紧 TypeScript 与启用 Lint](./0001-stricter-typescript-and-lint.md) — accepted, 2026-05-06
- [0002 - AI Key 仅服务端持有，禁止注入客户端](./0002-ai-key-server-side-only.md) — accepted, 2026-05-06
- [0003 - 全部源码迁入 src/，启用分层别名](./0003-unify-source-under-src.md) — accepted, 2026-05-06
- [0004 - 游戏注册表改为动态加载 + 配置驱动](./0004-dynamic-project-registry.md) — accepted, 2026-05-06
- [0005 - npm workspaces + 共享 Zod 契约 package](./0005-monorepo-and-shared-contract.md) — accepted, 2026-05-06
- [0006 - 测试策略：Vitest 单元 + Playwright E2E，关键路径必覆盖](./0006-test-strategy.md) — accepted, 2026-05-06
- [0007 - 治理重构后的延期事项](./0007-deferred-followups.md) — accepted, 2026-05-06
- [0008 - 把 shell 脚本全部改写为 Node.mjs，消除跨平台债](./0008-cross-platform-scripts.md) — accepted, 2026-05-06
- [0009 - 产品演进路线评估（PGC → UGC 路径审计）](./0009-product-evolution-audit.md) — accepted, 2026-05-07
- [0010 - 多 AI 协作的 agent guidance 双层架构](./0010-agent-guidance-architecture.md) — accepted, 2026-05-07
- [0011 - P0 实施进度（Sentry / lazy 路由 / AI 代理 / admin-api TS 化）](./0011-p0-implementation-progress.md) — accepted, 2026-05-07
