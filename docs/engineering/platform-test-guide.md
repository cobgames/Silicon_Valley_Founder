---
title: '平台测试指南'
status: active
owner: 'docs-team'
last_updated: '2026-02-21'
source_of_truth: yes
---

# 平台测试指南

## 测试目标

- 验证认证、钱包、社区、内容加载主链路
- 验证 CN 与 Global 双区构建行为

## 本地测试顺序

1. 启动基础设施（CN）：`npm run infra:cn:up`
2. 执行迁移：`npm run db:migrate:cn`
3. 启动后端：`npm run admin-api:dev:cn`
4. 启动前端：`npm run dev:cn`
5. 访问：`http://localhost:3000`

## 回归清单

- 登录/登出
- `/api/mobile/feed` 可读取
- Dream 生成链路可用
- Lounge 回响/送礼可落账
- Supply 钱包数据可刷新

## 必跑命令

```bash
npm run typecheck
npm run docs:validate
npm run build:cn
npm run build:global
```

## 相关文档

- 平台快速参考：`docs/engineering/platform-quick-reference.md`
- 平台实现指南：`docs/engineering/platform-implementation-guide.md`
