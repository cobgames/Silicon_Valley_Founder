# Admin API

## 作用
- 为 `apps/admin-web` 提供本地写盘能力（原图、Final 素材、发布快照）。
- 提供 Gemini Batch 作业管理（创建、轮询、取消、断线恢复查询）。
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
- `POST /api/batch/image-jobs/create`
  - 创建图片 Batch 作业（支持单次提交多资产 `requests[]`，返回 `jobId` 与 Gemini 远端作业名）。
- `GET /api/batch/image-jobs/status?projectId=<id>&jobId=<jobId>`
  - 轮询并刷新作业状态；成功后返回图片 base64（可回填到素材库）。
- `GET /api/batch/image-jobs/list?projectId=<id>`
  - 拉取项目级 Batch 作业历史（用于断线恢复）。
- `POST /api/batch/image-jobs/cancel`
  - 取消指定 Batch 作业。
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
- `GEMINI_API_KEY`（Batch 必填）

补充：
- 服务启动时会尝试读取仓库根目录 `.env.local` / `.env` 并注入未设置的环境变量。
- Batch 作业持久化路径：`/content/projects/<projectId>/batch-jobs/*.json`。
