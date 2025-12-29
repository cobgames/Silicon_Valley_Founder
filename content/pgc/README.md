# PGC Content (官方内容)

## 中文 (CN)
本目录存放由官方（PGC）产出的“可运行内容包”，以 **JSON 数据包** 形式维护，供运行时加载。

推荐结构：
- `content/pgc/<projectId>/ruleset.json`：规则包声明（玩法模式、允许字段、默认 theme）
- `content/pgc/<projectId>/themes/<themeId>.json`：主题风格包（Design Tokens + 资源引用）
- `content/pgc/<projectId>/bundles/<bundleId>/bundle.json`：内容包（roles/cards/endings + theme 引用）

发布建议：
- 版本化：bundle 目录按 `v1/v2/...` 或语义化版本组织。
- 上线后可“热更新”：将 `bundle.json` 同步到远端存储/CDN，并在客户端按 `bundleId` 拉取与缓存；同时保留 Release 快照用于回放与审计。

校验：
- `npm run validate:pack -- --input "<path-to-bundle.json>"`（schema + health checks）

## English (EN)
This folder contains official PGC “runnable content packs” authored as JSON bundles.

Suggested layout:
- `ruleset.json`, `themes/*.json`, `bundles/*/bundle.json`

Validation:
- `npm run validate:pack -- --input "<path>"`

