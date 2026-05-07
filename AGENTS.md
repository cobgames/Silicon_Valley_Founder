# Agent Guidance · Project Sanctuary

> **AI agents (Claude Code, Codex, Cursor, …) should read this file as the
> canonical project-level rules.** `CLAUDE.md` re-imports this file via
> `@AGENTS.md` so Claude Code's auto-discovery picks the same content.

## What this repo is

AI 驱动的叙事卡牌游戏生成平台。当前阶段 **PGC**（4 款手工游戏稳定运营），
终极目标 **UGC**（用户即创作者，参见 `CLAUDE.md` 项目愿景与 ADR-0009 路线评估）。

## Where to read next (task-routed)

按你要做什么读对应文件，避免把所有上下文一次性塞进窗口：

| 你要做什么                    | 先读                                                                                 |
| ----------------------------- | ------------------------------------------------------------------------------------ |
| 任何代码改动前                | [`docs/architecture/adr/README.md`](./docs/architecture/adr/README.md)（决策史）     |
| 编辑 admin-api（Node 服务）   | [`src/apps/admin-api/AGENTS.md`](./src/apps/admin-api/AGENTS.md)                     |
| 编辑 admin-web（Studio）      | [`src/apps/admin-web/AGENTS.md`](./src/apps/admin-web/AGENTS.md)                     |
| 编辑 platform-web（玩家入口） | [`src/apps/platform-web/AGENTS.md`](./src/apps/platform-web/AGENTS.md)               |
| 改游戏引擎核心                | [`src/domain/AGENTS.md`](./src/domain/AGENTS.md)                                     |
| 改 AI 服务 / provider         | [`src/shared/services/ai/AGENTS.md`](./src/shared/services/ai/AGENTS.md)             |
| 写 / 改运维脚本               | [`scripts/AGENTS.md`](./scripts/AGENTS.md)                                           |
| 改文档                        | [`docs/standards/documentation-policy.md`](./docs/standards/documentation-policy.md) |
| 添加新卡牌                    | [`docs/guides/add-new-card.md`](./docs/guides/add-new-card.md)                       |
| 重建默认 assetMap             | [`docs/guides/rebuild-asset-map.md`](./docs/guides/rebuild-asset-map.md)             |
| 发布游戏快照                  | [`docs/guides/publish-snapshot.md`](./docs/guides/publish-snapshot.md)               |

## Path aliases（ADR-0003）

| 别名                      | 物理路径                             |
| ------------------------- | ------------------------------------ |
| `@/*`                     | `src/*`                              |
| `@app/*`                  | `src/apps/*`                         |
| `@shared/*`               | `src/shared/*`                       |
| `@domain/*`               | `src/domain/*`                       |
| `@projects/*`             | `src/projects/*`                     |
| `@content/*`              | `src/content/*`                      |
| `@core/*`                 | `src/core/*`                         |
| `@sanctuary/api-contract` | `packages/api-contract/src/index.ts` |

## 5 条铁律

1. **绝不**在客户端 bundle 注入 `*_API_KEY` / `*_SECRET` / `*_TOKEN`（ADR-0002）。
   AI 调用必须经过 admin-api 代理 `/api/ai/*`。
2. **绝不**写 `.sh` 脚本——所有运维脚本是 `.mjs`，跨平台（ADR-0008）。
3. **绝不**在 npm script 里写 `VAR=value cmd`——用 `cross-env`（ADR-0008）。
4. **每个独立 Node 进程**新建时，路径常量必须有集成测试覆盖
   （ADR-0007 §1 事故教训：admin-api 因 `__dirname/../..` 字面层级在
   ADR-0003 src/ 迁移后默默指错根目录）。
5. **改 `game.config.json` / `bundle.json` 后必须**跑
   `npm run validate:projects` 和 `npm run validate:pack`。

## 5 个常见误区

> 这些是历史上踩过的坑，不要再踩。

- ❌ `vite` 不会自动把根目录的任何文件夹暴露成 URL——只有 `public/` 下的。
  静态资源放 `public/Assets/...`，URL 是 `/Assets/...`。
- ❌ `Vite + cmd.exe` 上 `shell: true` 会吃掉 `{}` `<` `>` 等字符。
  `scripts/lib.mjs` 已只对 `npm.cmd` / `npx.cmd` 启用 shell（详见
  [`scripts/AGENTS.md`](./scripts/AGENTS.md)）。
- ❌ `Stats` / `Effect` 类型当前 hardcode 了 `money/sanity/team/hype` 字段名。
  扩到第 5 个游戏时**不要**再加新字段——按 ADR-0009 §1 计划改成
  `Record<string, number>`。
- ❌ 浏览器 localStorage `admin_asset_map_v1` 跨机器不继承。
  写跨机器协作的功能不要依赖它，要走 `default-asset-map.json` 或 admin-api。
- ❌ `git mv` 整个有运行进程读写的目录会 Permission denied（Windows 文件锁）。
  需要时先停 dev server / admin-api，或用 `cp -r` + `git rm` + `git add` 路线。

## 常用命令

```bash
# 启动（同时起 admin-api + 前端）
npm run dev:full

# 三联校验（CI 必过）
npm run verify        # lint + format + typecheck

# 测试
npm run test:run      # 单元测试
npm run test:e2e      # Playwright

# 构建
npm run build

# 文档校验
npm run docs:validate

# 项目校验
npm run validate:projects
npm run validate:pack -- --input <path>
```

## Conventional commit prefixes

`feat:` / `fix:` / `chore:` / `docs:` / `refactor:` / `test:` / `perf:`。
治理重构、依赖升级用 `chore:`；功能性 bug 修复用 `fix:`；新功能用 `feat:`。

## How to encode a new lesson

发现一个非显然的坑后，按归属写进**最近的子系统 AGENTS.md**——不要只写在 commit
message 里。如果是跨子系统的规则变更，更新本文件并起一份 ADR。

## 终极目标 / 当前评估

- 项目愿景：[`CLAUDE.md`](./CLAUDE.md)（Claude 视角的产品定位）
- 当前到 UGC 的差距评估与优先级路线：[ADR-0009](./docs/architecture/adr/0009-product-evolution-audit.md)
- 已显式延期的工作：[ADR-0007](./docs/architecture/adr/0007-deferred-followups.md)
