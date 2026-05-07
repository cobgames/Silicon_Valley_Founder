---
title: '平台快速参考'
status: active
owner: 'docs-team'
last_updated: '2026-02-21'
source_of_truth: yes
---

# 平台快速参考

## 环境模式

```bash
npm run dev:cn
npm run dev:global
npm run build:cn
npm run build:global
```

## API 与认证

- API 客户端：`services/api/client.ts`
- 鉴权头：`Authorization: Bearer <token>`
- 语言头：`x-lang: zh-CN | en-US`

## 常用入口

- 门面：`/?app=life-theater`
- 平台：`/`
- 后台：`/?app=admin`

## 排障优先级

1. 检查后端状态：`/livez`、`/readyz`
2. 检查环境变量：`.env.*`
3. 检查 token 与 region 是否一致
4. 检查数据源（CN: PG/Redis，Global: Supabase）

## 相关文档

- 平台实现指南：`docs/engineering/platform-implementation-guide.md`
- 平台测试指南：`docs/engineering/platform-test-guide.md`
- 平台抽象层：`src/platform/README.md`
