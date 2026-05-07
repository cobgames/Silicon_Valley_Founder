---
title: 'ADR-0001: 收紧 TypeScript 与启用 Lint'
status: active
owner: 'atticus'
last_updated: '2026-05-06'
source_of_truth: yes
adr: 0001
adr_status: accepted
date: '2026-05-06'
authors: [atticus]
---

## Context

仓库已积累 220+ TS/TSX 文件，但：

- `tsconfig.json` 未启用 `strict`、`noUnusedLocals`、`noFallthroughCasesInSwitch`
- 仓库根缺少 ESLint / Prettier / EditorConfig
- 没有 git pre-commit 钩子，类型/格式问题在 PR review 才暴露
- `.github/workflows/` 仅有 `docs-quality.yml`，无代码侧 CI

随着代码量增长与 AI 协作占比提升，缺少自动化护栏会让回归成本快速上升。

## Decision

1. 引入 ESLint 9 (flat config) + typescript-eslint + react-hooks 插件，规则以"渐进收紧"为原则——先抓住会破环境的错误，警告不阻塞。
2. 引入 Prettier，`.prettierrc` 锁定格式（100 列宽、单引号、尾逗号 all）。
3. 引入 `.editorconfig` 统一 IDE 行为。
4. 引入 `simple-git-hooks` + `lint-staged`，pre-commit 跑 lint + prettier check。
5. 启用 `tsconfig.json` 的 `strict`、`noUnusedLocals`、`noFallthroughCasesInSwitch`、`noImplicitReturns`（Phase 2 实施，本 ADR 仅声明方向）。
6. 新增 `.github/workflows/ci.yml`：lint + format check + typecheck + build。

## Consequences

- 新代码、新 PR 必须通过 lint + format + typecheck，杜绝低质量回归。
- 历史代码需要在 Phase 2 集中修复 strict 暴露的错误。
- AI 协作（Claude）拥有清晰的"什么是错的"信号，更不容易写出风格不一致的代码。
- 增加约 6 个 devDependencies；CI 时长增加约 1–2 分钟。

## Alternatives considered

- **Biome 替代 ESLint+Prettier**：一体化更快，但 React 生态规则覆盖不如 typescript-eslint，PR 审计经验少；暂不采纳。
- **不开 strict**：维持现状最省事，但与"AI 项目规范"目标矛盾。
