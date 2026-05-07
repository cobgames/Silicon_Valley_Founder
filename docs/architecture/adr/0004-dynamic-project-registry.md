---
title: 'ADR-0004: 游戏注册表改为动态加载 + 配置驱动'
status: active
owner: 'atticus'
last_updated: '2026-05-06'
source_of_truth: yes
adr: 0004
adr_status: accepted
date: '2026-05-06'
authors: [atticus]
---

## Context

`core/registry.ts` 静态 `import` 所有 project（sv-founder / warring-realms / midlife-reboot / renjian-shuangcheng）。后果：

1. 首屏 bundle 把所有游戏代码全部打进去，违反"按需加载"原则。
2. UGC 平台目标（用户上传配置即生成游戏）无法落地——静态导入意味着新游戏必须改代码、重新构建。
3. 当前各 project 仅有 `engine.tsx + index.ts`，"配置驱动"是口号而非事实，硬编码在 TSX 里。

## Decision

1. 每个 project 必须包含 `game.config.json`，由 Zod schema 校验。该 schema 包含：
   - `meta`（id, name, version, theme 引用）
   - `stats`（4 维属性的 name/icon/color/range）
   - `cards` 路径或内联
   - `endings`
   - `theme` 引用
2. `core/registry.ts` 改为动态加载：
   ```ts
   const projectLoaders: Record<string, () => Promise<ProjectModule>> = {
     'sv-founder': () => import('@projects/sv-founder'),
     'warring-realms': () => import('@projects/warring-realms'),
     // ...
   };
   ```
3. `engine.tsx` 退化为"读取 `game.config.json` + 渲染共享引擎"，不再持有业务硬编码。
4. 新增 `npm run validate:projects`，遍历所有 project 的 `game.config.json` 跑 Zod 校验，作为 CI 步骤之一。
5. 运行时项目（`registerRuntimeProject`）继续支持，但要求传入的 ProjectDescriptor 也通过同一个 Zod schema。

## Consequences

- 首屏只下载当前进入的游戏，bundle size 可控。
- UGC 落地路径打开：用户提交一份 JSON 即得到一个可玩游戏。
- 4 个现有游戏需要从 `engine.tsx` 抽出业务到 `game.config.json`——这是最大的迁移工作量。
- AI 内容生成器（`services/ai/services/gameBuilder.ts`）可以直接产出符合 schema 的配置。

## Alternatives considered

- **保留静态 + 加 lazy()**：减小首屏 bundle 但 UGC 无法落地。
- **完全运行时（无静态）**：失去了 IDE 跳转和编译期校验，过激。
