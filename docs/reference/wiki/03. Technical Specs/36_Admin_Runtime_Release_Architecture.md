# 36_Admin_Runtime_Release_Architecture.md

## 目标

- Admin 与 Runtime 分离发布。
- Admin 生成的内容与图片必须落盘为仓库真实文件。
- Runtime 只消费“已发布快照”，不依赖浏览器本地存储。

## 分层

- `apps/admin-web`：运营与制作后台（控制平面）
- `apps/admin-api`：本地写盘服务（控制平面后端）
- `apps/platform-web` / `apps/life-theater-web`：面向用户的产品运行时（数据平面）

## 当前落地（v1）

- Generate Image 原图落盘：
  - `/Assets/projects/<projectId>/originals/<assetId>/<slot>/v<promptVersion>.<imageIndex>.<ext>`
- Finalize 最终图落盘：
  - `/Assets/projects/<projectId>/final/<assetId>/<slot>_final_v<promptVersion>.<imageIndex>.<ext>`
- 发布快照写盘：
  - `/content/projects/<projectId>/snapshots/<snapshotId>/manifest.json`
  - `/content/projects/<projectId>/snapshot.current.json`
- 发布时同步 canonical 源（供构建打包）：
  - `/content/pgc/<projectId>/bundles/v1/bundle.json`
  - `/content/pgc/<projectId>/themes/*.json`
  - `/content/pgc/<projectId>/economy/shop.json`
  - `/content/pgc/<projectId>/economy/relics.json`
- Runtime 启动时会尝试读取：
  - `/content/projects/<projectId>/snapshot.current.json`
  - 并加载对应 `manifest.json` 的 `content + assetMaps` 作为运行时覆盖源。
- Runtime 支持显式快照切换（调试/灰度）：
  - `?snapshotId=<snapshotId>`
  - 或按项目：`?snapshot_<projectId>=<snapshotId>`

## 发布流程

1. Studio/Assets 完成内容与素材生成。
2. 通过发布门禁。
3. 点击发布：同时保存本地快照（回滚）+ 调用 `admin-api` 写盘快照。
4. 运行时优先读取快照指针；若不存在快照则回退 canonical 源（`content/pgc/...`）。

## 约束

- API Key 仅在 Admin 侧使用，不进入 Runtime 发布包。
- 发布包必须可重建（内容、素材、快照 ID 可追溯）。
- 若 `admin-api` 不可用，允许本地快照成功但提示“写盘发布失败”。

## 下一步（v2）

- 增加“快照回滚到 canonical 源”一键操作。
- 产物校验：素材哈希与 manifest 对齐检查。
- 增加 `snapshotId` 显式切换与 A/B 发布能力。
