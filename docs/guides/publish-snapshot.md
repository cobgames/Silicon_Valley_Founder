---
title: '发布游戏快照 runbook'
status: active
owner: 'atticus'
last_updated: '2026-05-07'
source_of_truth: yes
---

# 发布游戏快照

## 适用范围

把 admin-web 编辑过的卡包 + assetMap 固化为运行时玩家可见的"快照"。
快照机制让玩家版本和编辑版本解耦——admin 修了 1000 张卡可以批量灌进一次发布。

**当前状态（2026-05-07）**：

- admin-web "Publish" 按钮 + admin-api `/api/snapshots/publish` 已实现
- 但本地仓库**没有任何已发布的 snapshot 文件**（`src/content/projects/` 目录不存在）
- 玩家进游戏看到的图依赖 `src/core/default-asset-map.json`（commit 4d3670c 引入的兜底）

完整设计意图与未来重构方向见 [ADR-0009 §4](../architecture/adr/0009-product-evolution-audit.md)。

## 前置准备

- admin-api 在跑（`npm run admin-api:dev:cn`）
- admin-web 可访问（`http://127.0.0.1:3000/admin`）
- 已用 admin-web 完成对某个游戏的编辑

## 操作步骤（admin 流程）

### 1. 进 admin-web 选项目

`http://127.0.0.1:3000/admin` → 选要发布的项目（sv-founder / warring-realms / ...）

### 2. 检查 publish gate

admin-web 的 layout 会拉一份 `gateReport`——列出"必须修完才能发布"的内容：

- 没有 image_prompt 的卡
- 引用了不存在结局 id 的选择
- 等等

修干净再发布。

### 3. 点 "Publish"

会触发 `POST /api/snapshots/publish`，admin-api 会：

1. 读 admin-web 传来的 `content`（PgcSeriesContent）
2. 读 admin-web 传来的 `assetMaps`（来自浏览器 localStorage 的所有 admin 编辑）
3. 写 `src/content/projects/<projectId>/snapshots/<snapshotId>/manifest.json`
4. 写指针 `src/content/projects/<projectId>/snapshot.current.json`
5. （如果 `syncCanonicalSources: true`）也把 bundle 写回 `src/content/pgc/<id>/bundles/v1/bundle.json`

### 4. 玩家端验证

刷新 `http://127.0.0.1:3000/`，进游戏，确认看到刚发布的内容。

游戏端 hydrate 流程：

1. `PgcSeriesEngine` 调 `hydrateSeriesFromPublishedSnapshot(seriesId)`
2. fetch `/content/projects/<seriesId>/snapshot.current.json`（Vite 直接 serve `src/content/`
   下的文件，因为它在 vite root 内的 `import.meta.glob` 等机制覆盖）
3. fetch manifest，调 `replaceSnapshotAssetMaps(seriesId, manifest.assetMaps)`
4. 游戏内 `getAssetMapImageSrc` 命中 snapshot 区，覆盖默认 assetMap

### 5. 提交（可选）

如果要把这次发布固化到 git：

```bash
git add src/content/projects/<projectId>/
git commit -m "chore(<projectId>): publish snapshot <snapshotId>"
```

注意：snapshots 当前**不在 .gitignore**，意味着可以选择 commit 也可选择不 commit。
ADR-0009 §4 的长期方向是把发布物从 git 里搬出（放 OSS）。

## 常见问题

**Q：admin-web 没人维护 localStorage，快照能发吗？**
A：发不了——`assetMaps` 数组会是空的。游戏端拿到的 manifest 没有 entry，不会覆盖
默认 assetMap。这种情况下不发也可以——`default-asset-map.json` 已经够开发期用。

**Q：能不能直接基于 bundle.json 一键打 snapshot，跳过 admin-web？**
A：可以做，但还没做。属于 ADR-0009 §4 的"bundle.json 自描述 image path"路线。
届时这个 runbook 会缩水到一行 `npm run db:build-snapshot`。

**Q：快照发坏了怎么 rollback？**
A：admin-api 提供 `/api/snapshots/list` 和 `/api/snapshots/set-current` 端点。
admin-web 的 UI 会有快照列表，选历史版本切换。

**Q：MinIO 里的图怎么进发布快照？**
A：admin-web "Publish" 时会读 admin 浏览器 localStorage 里的 `admin_asset_map_v1`。
那里的 entry 通常引用 MinIO 上的 finalPath。**MinIO 是中间产物存储，最终图最好走
"final → 落到 `public/Assets/projects/`"路径**，让 git 跟踪可重现。MinIO 适合
临时 / 草稿 / 历史版本归档。

## 验证命令

```bash
# admin-api 健康
curl http://127.0.0.1:8787/healthz

# 看已有快照
curl http://127.0.0.1:8787/api/snapshots/list?projectId=sv-founder
```
