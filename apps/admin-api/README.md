# Admin API

## 作用
- 为 `apps/admin-web` 提供本地写盘能力（原图、Final 素材、发布快照）。
- 让 Admin 产物真正落到仓库目录，进入可发布的源代码/资源链路。

## 启动
```bash
cd /Users/maxb/Documents/cob_projects/Silicon_Valley_Founder/apps/admin-api
npm install
npm run start
```

默认监听：
- `http://127.0.0.1:8787`

## 核心接口
- `POST /api/assets/save-original`
  - 将 Gemini 原图按版本落盘到：
  - `/Assets/projects/<projectId>/originals/<assetId>/<slot>/v<promptVersion>.<imageIndex>.<ext>`
- `POST /api/assets/save-final`
  - 将 Finalize 结果落盘到：
  - `/Assets/projects/<projectId>/final/<assetId>/<slot>_final_v<promptVersion>.<imageIndex>.<ext>`
- `POST /api/snapshots/publish`
  - 写入：
  - `/content/projects/<projectId>/snapshots/<snapshotId>/manifest.json`
  - `/content/projects/<projectId>/snapshot.current.json`
  - 并可同步更新 canonical 源：
  - `/content/pgc/<projectId>/bundles/v1/bundle.json`
  - `/content/pgc/<projectId>/themes/*.json`
  - `/content/pgc/<projectId>/economy/shop.json`
  - `/content/pgc/<projectId>/economy/relics.json`
- `POST /api/fs/reveal`
  - 在 Finder/文件管理器中定位路径。
- `GET /api/snapshots/list?projectId=<id>`
  - 返回磁盘快照列表与当前运行快照。
- `POST /api/snapshots/set-current`
  - 设置运行时快照指针（`snapshot.current.json`）。
- `POST /api/snapshots/rollback-canonical`
  - 一键回退到 canonical（删除快照指针）。

## 环境变量
- `ADMIN_API_HOST`（默认 `127.0.0.1`）
- `ADMIN_API_PORT`（默认 `8787`）
- `ADMIN_API_MAX_BODY`（默认 `25mb`）
