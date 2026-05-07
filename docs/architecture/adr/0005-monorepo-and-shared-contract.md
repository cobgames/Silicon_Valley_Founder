---
title: 'ADR-0005: npm workspaces + 共享 Zod 契约 package'
status: active
owner: 'atticus'
last_updated: '2026-05-06'
source_of_truth: yes
adr: 0005
adr_status: accepted
date: '2026-05-06'
authors: [atticus]
---

## Context

仓库目前是"伪 monorepo"：

- `apps/admin-api`、`apps/mobile-shell` 各有独立 `package.json`
- `apps/platform-web`、`apps/life-theater-web`、`apps/admin-web` 共用根 `package.json`
- `apps/admin-api/modules/*.js` 用 JS 写，前端用 TS——API 边界没有共享类型
- 各 app 跨级 import 全靠 `@/*` 别名，依赖关系不显式

## Decision

切到 npm workspaces（已是默认安装的工具，不引入新依赖）：

```
silicon-valley-founder/
├── apps/                       # 应用（各有 package.json）
│   ├── platform-web/
│   ├── life-theater-web/
│   ├── admin-web/
│   ├── admin-api/
│   └── mobile-shell/
├── packages/                   # 共享 package
│   ├── domain/                 # 抽自 src/domain
│   ├── api-contract/           # 共享 Zod schema：API request/response 类型
│   └── shared-ui/              # 抽自 src/shared/components（可选，先骨架）
├── package.json                # workspace root
```

具体动作：

1. 根 `package.json` 加 `"workspaces": ["apps/*", "packages/*"]`
2. `apps/admin-api/modules/*.js` 全部转 TS，使用 `tsx` 运行
3. 新建 `packages/api-contract/`：用 Zod 定义 `/api/*` 所有请求/响应 schema，前后端都从它 `import { ... } from '@sanctuary/api-contract'`
4. admin-api 的路由 handler 用 schema 校验请求；前端 SDK 用 schema 推导类型
5. 各 app 在自己的 `package.json` 显式声明依赖（包括对 `packages/*` 的依赖），不再靠根目录别名跨级访问

## Consequences

- 真正的关注点分离：每个 app 边界明确、依赖显式。
- 前后端类型不再漂移——同一个 Zod schema 是 SoT。
- 多个 lockfile 合并为单一 root lockfile（`apps/admin-api/package-lock.json` 合并掉）。
- 引入 `tsx` 在 admin-api 跑 TS（已是 devDependency，零成本）。
- 大重构 PR；CLAUDE.md、`docs/architecture/system-architecture.md` 必须更新。

## Alternatives considered

- **切到 pnpm**：磁盘和速度更优，但引入新工具+新 CI 配置。本仓库规模下 npm workspaces 够用。
- **Turborepo / Nx**：缓存收益明显，但本仓库 build 时长还没到必要。可作为后续 ADR。
- **保留 admin-api JS**：避免迁移成本；放弃了类型共享，未来债越积越多。

## 实施进度（2026-05-06 更新）

**已落地**：

- ✅ npm workspaces 启用（`packages/*`），`packages/api-contract` 作为第一个 workspace package 加入
- ✅ `@sanctuary/api-contract` 提供 Zod schemas + 推导 TS 类型；前端可直接 import
- ✅ `vite.config.ts` 与 `tsconfig.json` 都加入 `@sanctuary/api-contract` 别名
- ✅ 首批 schema：`/api/ai/text/generate`、`/api/ai/image/generate`、通用 `ApiError`、`Pagination`

**延期到后续 PR**：

- ⏳ `apps/admin-api/modules/*.js`（5755 行 JS）→ TS 全量迁移。当前 admin-api 仍以纯 JS 运行；
  服务端可通过 `tsx` 即时消费 `packages/api-contract` 的 TS 源，无需先编译。
- ⏳ 把 admin-api 也声明为 workspace 成员（`apps/*` 进入 workspaces 列表）。需要先清理 admin-api 的 `package-lock.json`，并核对依赖。
- ⏳ 抽 `packages/domain/`、`packages/shared-ui/`。当前 `src/domain/` 与 `src/shared/` 的分层已足够清晰，
  不立即抽包，等到有跨仓库复用诉求时再说。
- ⏳ 把每个现有 `/api/*` route handler 都接到 `api-contract` 的 schema —— 渐进进行，
  每接入一个就在 admin-api 加 `tsx --import` + `safeParse(req.body)` 一次。

**判断标准**：上面 ⏳ 项目的工作量是这次结构治理 PR 的 1.5–2 倍，且无单元测试保护，强行一次性迁移
风险高于收益。先把"契约 + workspaces + 一个端点"打通，剩余按需推进。
