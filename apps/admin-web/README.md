# Admin Web

## 入口与定位
- 入口参数：`/?app=admin`
- 定位：AI 生产控制台（Control Tower）

## 当前工作区
- `Studio`：基于 `src/components/AIContentStudio` 的统一 AI 生成工作区
- `Assets`：角色/卡牌/结局审阅与 Prompt 工作台

## 关键能力
- 模式切换：Studio / Assets
- 项目切换：PGC 系列项目
- Studio 运行时注册：构建后可一键注册为可运行项目，并直接试玩
- Studio 运行时持久化：运行时项目会写入本地仓库，刷新后自动恢复
- Studio 项目包：支持项目包 JSON 导出与导入（跨机器迁移/备份回滚）
- Studio 流程状态：记录故事/卡牌/构建阶段完成状态
- Assets 素材映射：支持将 AI 生成图绑定到角色/卡牌素材槽位
- 本地提示词编排：Assets 的提示词增强由本地规则引擎生成（不调用 Gemini 文本）
- 生成即生效：每次生成完成后默认自动绑定该轮第一张图为生效素材
- Finalize 后处理：可将生成图按槽位规格（尺寸/格式）输出为最终素材并映射到游戏
- 原图写盘：Generate Image 后会将每张原图按版本落盘到 `Assets/projects/.../originals/...`
- Final 写盘：Finalize 后会将最终图落盘到 `Assets/projects/.../final/...`
- 发布门禁：检查提示词版本与图片产物完整性
- 流程门禁：对 Studio 管理项目额外检查“故事/卡牌/构建”流程完成度
- 质量门禁：角色/卡牌/结局数量、卡牌结构完整性、分类覆盖检查
- 模型一致性门禁：生成产物模型与当前模型配置不一致时阻断发布
- Studio 素材门禁：Studio 管理项目必须绑定 AI generated 素材图（非 local）
- 门禁阻断：门禁不通过时“发布”按钮不可用
- 发布快照：发布时自动保存快照，可在“发布历史”执行回滚
- 磁盘发布：发布时调用 `admin-api` 生成磁盘快照与 `snapshot.current.json` 指针
- 运行快照切换：发布历史面板支持“设为运行快照 / 回退到 Canonical”
- Runtime 快照覆盖：运行时会优先读取 `snapshot.current.json`，并支持 URL 显式指定 `snapshotId`
- 快照导入导出：支持 JSON 导出与跨机器导入回滚
- 运营指标：顶栏显示失败率、平均时延、P95 时延、总成本、成功率
- 模型关键设置：项目级 Provider/Model/Temperature/MaxTokens + 图像关键参数
- 批量故事素材：拆分为“批量生成卡牌 / 批量生成结局”，支持“全部重生成 / 仅未激活”策略与进度显示、取消

## 账单口径配置
- 为使用真实账单成本，请在前端环境变量中配置：
  - `VITE_BILLING_API_BASE_URL`
  - `VITE_BILLING_API_KEY`（可选）
- 账单 API 约定：
  - `GET {VITE_BILLING_API_BASE_URL}/projects/{projectId}/summary`
  - 返回字段至少包含：`totalCost`（或 `total_cost`），可选：`currency`、`source`、`lastSyncedAt`

## 启动方式
```bash
npm run dev
```

访问：
- `http://localhost:3000/?app=admin`

## Admin API 联动
- 需同时启动 `apps/admin-api`（用于落盘与发布）：
```bash
npm run admin-api:start
```
- 前端默认请求 `http://127.0.0.1:8787`。
- 如需改地址，在 `.env.local` 设置：
  - `VITE_ADMIN_API_URL=http://127.0.0.1:8787`

## Gemini Batch 模式（调研结论）
- Gemini 官方提供 Batch API，可异步提交 `generateContent` 任务；图片生成文档也给出“批量生成图片”的批处理写法。
- 模型页显示 `gemini-2.5-flash-image`、`gemini-3-pro-image-preview` 支持 Batch API。
- Batch 属于异步离线任务（文档说明完成时限最多 24 小时），适合大批量“夜间跑图”，不适合需要即时预览与即时微调的工作流。
- 计费页显示付费层存在 Batch 模式价格项，通常低于在线模式；可作为成本优化模式，但会牺牲交互时效。
- 当前 Admin 先采用在线串行批量（可见实时进度）；后续可追加“Batch 模式开关”用于降本批处理。
- 当前版本已接入 `admin-api` 的 Batch 任务创建与轮询，且单次 Batch 会聚合多资产 requests；支持断线后按 `jobId` 恢复查询并回填结果。

## 相关文件
- `apps/admin-web/components/layout/AdminLayout.tsx`
- `apps/admin-web/components/layout/PublishGatePanel.tsx`
- `apps/admin-web/components/layout/PublishHistoryPanel.tsx`
- `apps/admin-web/components/layout/ModelSettingsPanel.tsx`
- `apps/admin-web/services/publishGate.ts`
- `apps/admin-web/services/publishSnapshot.ts`
- `apps/admin-web/services/adminMetrics.ts`
- `apps/admin-web/services/modelSettings.ts`
- `apps/admin-web/stores/bulkGenerationStore.ts`
