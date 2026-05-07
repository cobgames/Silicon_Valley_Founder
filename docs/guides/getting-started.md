---
title: '快速开始'
status: active
owner: 'docs-team'
last_updated: '2026-02-21'
source_of_truth: yes
---

# 快速开始

## 前置要求

- Node.js 18+
- npm
- Docker Desktop（CN 本地联调建议）

## 本地启动（通用）

```bash
npm install
npm run admin-api:dev
npm run dev
```

## 本地启动（CN 真实持久化）

```bash
npm run infra:cn:up
npm run db:migrate:cn
npm run admin-api:dev:cn
npm run dev:cn
```

## 推荐阅读顺序

1. `README.md`
2. `docs/README.md`
3. `docs/architecture/system-architecture.md`
4. `docs/engineering/platform-implementation-guide.md`
5. `docs/operations/README.md`
