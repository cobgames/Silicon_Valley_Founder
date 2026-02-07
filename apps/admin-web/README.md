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
- 发布门禁：检查提示词版本与图片产物完整性
- 门禁阻断：门禁不通过时“发布”按钮不可用
- 发布快照：发布时自动保存快照，可在“发布历史”执行回滚
- 快照导入导出：支持 JSON 导出与跨机器导入回滚
- 运营指标：顶栏显示失败率、平均时延、P95 时延、总成本、成功率
- 模型关键设置：项目级 Provider/Model/Temperature/MaxTokens + 图像关键参数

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

## 相关文件
- `apps/admin-web/components/layout/AdminLayout.tsx`
- `apps/admin-web/components/layout/PublishGatePanel.tsx`
- `apps/admin-web/components/layout/PublishHistoryPanel.tsx`
- `apps/admin-web/components/layout/ModelSettingsPanel.tsx`
- `apps/admin-web/services/publishGate.ts`
- `apps/admin-web/services/publishSnapshot.ts`
- `apps/admin-web/services/adminMetrics.ts`
- `apps/admin-web/services/modelSettings.ts`
