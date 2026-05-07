---
title: 'ADR-0006: 测试策略：Vitest 单元 + Playwright E2E，关键路径必覆盖'
status: active
owner: 'atticus'
last_updated: '2026-05-06'
source_of_truth: yes
adr: 0006
adr_status: accepted
date: '2026-05-06'
authors: [atticus]
---

## Context

仓库当前 0 个测试文件（221 个 TS/TSX 源文件）。任何重构都没有回归保护，CI 只能跑 typecheck + build。

## Decision

引入两层测试，并要求**关键路径**必须覆盖：

### 单元 / 集成（Vitest）

- 工具：Vitest（与 Vite 共生态，零配置）
- 覆盖目标（关键路径）：
  - `src/domain/engine/`：卡牌选择、属性计算、条件判断、结局触发——这是所有游戏共享的核心
  - `src/domain/creator/validator`：Zod schema 与卡包校验
  - `src/domain/creator/packSchema` 和 `localeOverrideSchema`
  - `src/core/registry`：项目注册、动态加载
  - `src/shared/services/ai/infrastructure/`：cache / rateLimit / queue / retry 算法
  - `packages/api-contract/`：所有共享 schema

### E2E（Playwright）

- 工具：Playwright
- 覆盖目标：
  - 进入 platform-web 主页 → 选游戏 → 完成至少 5 回合 → 触发结局
  - life-theater-web 沉浸模式入口
  - admin-web 登录 → 列表页加载（可 mock 后端）
  - 至少跑通 4 个游戏的"开局可游玩"冒烟

### 不做的事

- 不追求 90%+ 行覆盖率——目标是关键路径，不是数字
- 不为 UI 组件写快照测试——成本高、抗变更弱
- 不在 admin-api 单独跑后端 E2E——统一通过 Playwright 触达

### CI 集成

- `.github/workflows/ci.yml` 新增 `test:unit` 和 `test:e2e` 步骤
- E2E 单独 job，`needs: quality` 串行
- Playwright 录视频和截图作为失败 artifact

## Consequences

- 重构有了回归保护，后续 Phase 调整都能用测试守住底线。
- 引入 vitest / @vitest/ui / @playwright/test / @testing-library/react，devDependencies 增加 ~5 项。
- CI 时长增加 ~3–5 分钟（首次 Playwright browser 下载）。
- 写测试本身需要时间——Phase 6 一次性投入；后续每个新功能默认要带测试。

## Alternatives considered

- **Jest**：生态成熟但与 Vite 兼容差，配置繁。
- **Cypress**：E2E 备选；Playwright 的多浏览器、API mocking、并行度更优。
- **不写 E2E**：节省时间但失去对"完整链路"的保护——这是本项目的核心承诺（一局游戏跑通），不能省。
