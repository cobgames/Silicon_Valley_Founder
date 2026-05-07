---
title: 'ADR-0007: 治理重构后的延期事项'
status: active
owner: 'atticus'
last_updated: '2026-05-06'
source_of_truth: yes
adr: 0007
adr_status: accepted
date: '2026-05-06'
authors: [atticus]
---

## Context

ADR-0001 至 ADR-0006 涵盖了一次性大规模治理重构（lint/strict TS/迁移源码到 src/ /
配置驱动 /契约 package /测试基础设施）。这次重构是为了让仓库符合 2026 年 AI
驱动产品工程的基线规范。

但有几件事范围太大或风险过高，无法塞进同一次重构 PR。这份 ADR 把它们集中登记，
并标注完成所需的前置条件，避免遗忘。

## Decision

下列工作显式延期，并按"完成所需的前置条件"分组：

### 1. `apps/admin-api` JS → TS 全量迁移

**当前**: `src/apps/admin-api/server.js` (1828 行) + `modules/*.js` 共 5755 行 JS。
不参与前端 typecheck；与前端类型零共享（已被 ADR-0005 的 `@sanctuary/api-contract`
缓解，但还不够）。

**前置条件**：

- ✅ `packages/api-contract` 已就绪（ADR-0005）
- ⏳ 为 admin-api 加一份 `tsconfig.json` 与 `npm run dev`（用 `tsx`）
- ⏳ 写最小的 admin-api 集成测试（至少 `/healthz` 与一个 `/api/ai/*` route）
- ⏳ 然后逐文件 `*.js → *.ts`，每提交一文件跑一次集成测试

**优先级**：中（**2026-05-06 起调高**）。AI key 安全已通过 ADR-0002 的浏览器守护与
vite define 移除关闭，但下面的真实事故说明仅靠"前端 typecheck 绿"无法守住 admin-api：

#### 真实事故（2026-05-06）：Phase 3 漏改路径常量

**起因**：ADR-0003 把 `apps/admin-api/` 整体迁到 `src/apps/admin-api/`，**目录深度多了一层**。
但 `server.js` 与 `modules/social.js` 内部都用 `path.resolve(__dirname, '..', '..')` 这类
"硬编码到根目录的层级"来构造 `REPO_ROOT`，迁移后 `REPO_ROOT` 实际指向 `src/`，不是仓库根。

**为什么没在 PR 阶段炸出来**：

- admin-api 是纯 JS，不在 `tsc --noEmit` 的图里，typecheck 看不到
- `npm run build`（vite）只构建前端，不跑 admin-api
- 测试套件没有 admin-api 集成测试
- 巧合性掩盖：内容路径 `'content/foo'` 拼到错的 `REPO_ROOT`（`src/`）后变成 `src/content/foo`，
  恰好就是 Phase 3 把 `content/` 也搬进来后的新位置——**错路径碰上对结果**
- 只有 `Assets/` 路径暴露：因为 `Assets/` 当时还在仓库根（没动），错的 `REPO_ROOT` 拼出来变成
  `src/Assets/` 不存在；后来又把 `Assets/` 搬进 `public/Assets/`，问题彻底显形

**症状**：admin-api 启动不报错（仅打开文件失败时有 console.warn），但
`/api/admin/platform-assets/manifest`、`/api/assets/save-*` 等所有依赖磁盘路径的接口悄悄返回空数据；
前端表现为**所有图片回落到 fallback**。

**修复**（已完成于 2026-05-06）：

- `server.js` `REPO_ROOT` 多 1 个 `..`；`ASSET_ROOT`/`PLATFORM_ASSET_ROOT` 加 `public/` 前缀；
  `SNAPSHOT_ROOT`/`PGC_ROOT`/`BATCH_JOB_ROOT`/`PLATFORM_CONTENT_ROOT` 加 `src/` 前缀
- `modules/social.js` `REPO_ROOT` 多 1 个 `..`；`LOUNGE_MANIFEST_PATH` 加 `src/` 前缀

**教训（落到本项延期项的"完成定义"里）**：

- 完成 admin-api JS→TS 不只是"类型共享"——更是"让大规模目录重构有 typecheck 兜底"。
  TS 项目里 `path.resolve(__dirname, '..', '..')` 这种字面层级和 `import.meta.url` 不会被 typecheck
  抓出来，但**新增 admin-api 集成测试是必须项**——不靠类型，靠"接口实跑能不能读到磁盘文件"
- 任何"算到根目录"的常量应被一个共享 helper 替换（例如 `findRepoRoot()` 由 `package.json` 标记反查），
  这样目录搬家不破坏路径
- ADR-0003（src/ 迁移）的"完成定义"要补一条：**对仓库内每个独立 `package.json` / 独立 Node 进程的入口，
  都要确认其相对路径计算与新深度匹配**。今天这条没列，所以漏了 admin-api。

### 2. `src/apps/*` 进入 npm workspaces

**当前**: 仅 `packages/*` 是 workspace 成员；apps 的 `package.json` 是手工管理。

**前置条件**：

- ⏳ 每个 app 的 `package.json` 必须列出**它实际**用到的依赖（目前都从根继承）
- ⏳ 清理 `src/apps/admin-api/package-lock.json`（与根 lockfile 的依赖会冲突合并）
- ⏳ 跑 `npm ls` 清盘任何 unmet peer

**优先级**：低。当前结构在功能上没问题。变成真 workspace 主要是为发布/独立版本控制。

### 3. 大视图拆分（`SupplyView.tsx` 31KB / `LoungeView.tsx` 23KB / `MenuView.tsx` 15KB）

**当前**: 这些视图把 7–10 个本可独立的组件耦合在一个文件里。可读性下降，单测困难。

**前置条件**：

- ⏳ 为每个视图先写"渲染快照"测试，固定输出
- ⏳ 按"section / dialog / sheet"为单位抽出
- ⏳ 抽出后回归 E2E 必须通过

**优先级**：低 — 不影响行为，仅改善可维护性。等下次需要修改该视图功能时顺手做。

### 4. i18n 补完

**当前**: `tools/i18n-check.ts` 已经存在并能跑，但仍有未翻译的硬编码中文/英文穿插。

**前置条件**：

- ⏳ `npm run i18n:check` 找出所有缺失 key
- ⏳ 为每条加 `MessageKey` 与 zh-CN/en-US 翻译

**优先级**：中。跨地区运营前必须完成。

### 5. mobile-shell（Capacitor）整合

**当前**: `src/apps/mobile-shell/` 有 Capacitor 配置但未与主应用打通。

**前置条件**：

- ⏳ 决定 H5 容器策略：纯 webview 还是部分原生模块（推送 / 支付 / IAP）
- ⏳ 与 admin-api 的认证流（微信 / Apple Sign-In）端到端联调
- ⏳ TestFlight 配置

**优先级**：取决于是否近期发 iOS。

### 6. 关键路径测试覆盖再深一层

ADR-0006 落地的覆盖：

- ✅ `domain/engine/engine.ts`
- ✅ `domain/creator/projectConfigSchema.ts`
- ✅ `packages/api-contract/src/ai.ts` 与 `common.ts`
- ✅ `shared/services/ai/infrastructure/{cache,retry,rateLimit}.ts`

后续推进：

- ⏳ `domain/creator/{validator, packSchema, economySchema, localeOverrideSchema}.ts`
- ⏳ `core/registry.ts` —— 需要 `@testing-library/react` + mock projects
- ⏳ `shared/services/ai/infrastructure/queue.ts` —— 需要 fake timers + 任务图编排
- ⏳ `shared/hooks/useGameEngine.ts` —— 需要 React 渲染 hook 测试
- ⏳ Playwright 加"完整一局 sv-founder"端到端 spec

### 7. 历史 lint 警告清零（306 条）

ADR-0001 把 `no-useless-escape`、`@typescript-eslint/no-unused-expressions` 暂降为 warning。
最终目标是把它们重新拉回 error 并清零。

**优先级**：低 —— 不影响功能；按文件批次清理。

## Consequences

- 这份 ADR 让任何后续接手者一眼看清"还差什么"，避免误以为治理工作已经全部到位。
- 每条延期都标了优先级与前置条件，下一个有空档的 PR 可以挑感兴趣的一项推进。

## Alternatives considered

- **塞进同一个 PR**：本治理重构 PR 已经横跨 lint / strict TS / src 大迁移 / 配置驱动 /
  契约 / 测试 6 大块；继续加只会让 review 不可能。
- **不写下来**：依赖记忆 / commit history 不可靠，3 个月后等于丢失。
