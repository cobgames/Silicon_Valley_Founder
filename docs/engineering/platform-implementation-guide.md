---
title: '平台实现指南'
status: active
owner: 'docs-team'
last_updated: '2026-02-21'
source_of_truth: yes
---

# 平台实现指南

## 适用范围

- 前端平台壳：`apps/platform-web`
- 门面入口：`apps/life-theater-web`
- 平台抽象层：`src/platform`
- 用户态 API 客户端：`services/api`

## 实施路径

1. 确认区域配置与认证策略（CN/Global）。
2. 完成平台壳路由与导航接入。
3. 接入真实 API（替换 mock）。
4. 联调钱包、社区、AI 生成主链路。
5. 通过 `typecheck`、`docs:validate`、构建验证。

## 关键文件

- `src/platform/index.ts`
- `src/platform/auth/supabase.ts`
- `src/platform/auth/cnAuth.ts`
- `src/stores/userStore.ts`
- `services/api/client.ts`
- `apps/platform-web/PlatformApp.tsx`
- `apps/platform-web/PlatformRouter.tsx`

## 验证命令

```bash
npm run typecheck
npm run docs:validate
npm run build:cn
npm run build:global
```

## 相关文档

- 平台抽象层：`src/platform/README.md`
- 平台快速参考：`docs/engineering/platform-quick-reference.md`
- 系统架构：`docs/architecture/system-architecture.md`
- 后端演进：`docs/architecture/backend-evolution-strategy.md`
