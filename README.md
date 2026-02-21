# Project Sanctuary

Project Sanctuary 是一个面向叙事游戏创作与社区分发的产品工程仓库，覆盖 H5、PC 浏览器与 iOS 壳层。

## 快速启动

```bash
npm install
npm run admin-api:dev
npm run dev
```

CN 本地联调（Docker 基础设施）：

```bash
npm run infra:cn:up
npm run db:migrate:cn
npm run admin-api:dev:cn
npm run dev:cn
```

## 文档入口

- 主文档入口：[`docs/README.md`](docs/README.md)
- 迁移映射：[`docs/migration-map.md`](docs/migration-map.md)
- 归档索引：[`docs/archive/README.md`](docs/archive/README.md)

## 常用命令

```bash
npm run dev
npm run dev:cn
npm run dev:global
npm run typecheck
npm run docs:validate
npm run build:cn
npm run build:global
```
