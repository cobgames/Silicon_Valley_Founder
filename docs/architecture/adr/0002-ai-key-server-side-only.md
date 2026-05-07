---
title: 'ADR-0002: AI Key 仅服务端持有，禁止注入客户端'
status: active
owner: 'atticus'
last_updated: '2026-05-06'
source_of_truth: yes
adr: 0002
adr_status: accepted
date: '2026-05-06'
authors: [atticus]
---

## Context

`vite.config.ts` 当前通过 `define` 把 `GEMINI_API_KEY` 注入到客户端 bundle：

```ts
'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY),
```

问题：

1. 任何拿到生产 bundle 的人都能直接抽出 Gemini key，零成本盗刷。
2. `services/ai/config.ts` 的 `getEnv()` 同时尝试 `process.env` 和 `import.meta.env`，意味着浏览器代码也直接持 key 调 Gemini，没有任何配额、审计、计费、内容审核能力。
3. 后端 `apps/admin-api/server.js` 已有 `GEMINI_API_KEY` 与 `/api/batch/image-jobs/*` 等代理路由，能力已经存在，只是前端没走它。

## Decision

1. 立即移除 `vite.config.ts` 中的 `process.env.*` define。
2. `services/ai/config.ts` 增加运行时守护：浏览器环境下读取任何 `*_API_KEY` 都返回 `undefined` 并 `console.warn`，强迫客户端走代理。
3. 客户端 AI 调用统一通过 `/api/ai/*`（admin-api 转发），由服务端持 key、做配额、做审计。
4. `.env.local` 与 `.env.example` 中 `GEMINI_API_KEY` **不再**使用 `VITE_` 前缀；`VITE_GEMINI_API_KEY` 标记为废弃并最终删除。
5. AI 服务网关化（Phase 5 落地完整契约）：admin-api 新增 `/api/ai/text/generate`、`/api/ai/image/generate`、`/api/ai/cards/generate` 等端点，前端 SDK 仅调这些端点。

## Consequences

- 关闭 key 泄漏面，符合任何商业化 AI 项目的最低安全标准。
- 前端不能再直接调 Gemini → 失去了离线/无后端的便利模式。开发者本地仍可起 admin-api 走完整路径。
- 增加后端代理层维护成本（被 Phase 5 的统一契约消化）。
- 需要补一份"AI 调用如何接入"的开发指南。

## Alternatives considered

- **加 BFF 网关**：方向对，但本质就是让 admin-api 承担这个角色，无需引入新进程。
- **保留客户端 key 但限速 / 限域**：Gemini 的 IAM 不支持基于域名的 key restriction（仅基于 referer，可伪造），不可靠。
