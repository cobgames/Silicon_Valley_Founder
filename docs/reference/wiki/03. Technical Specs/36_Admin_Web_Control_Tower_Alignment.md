# 36_Admin_Web_Control_Tower_Alignment.md

**文档类型：** Admin Web 对齐提案（Control Tower）  
**版本：** v0.3  
**适用范围：** `apps/admin-web` + `services/ai/*`

---

## 1. 背景与目标

基于 `services/ai/docs` 的最终目标，`apps/admin-web` 不应只做资源浏览器，而应成为 AI 生产控制台（Control Tower）：

- 统一入口：卡牌生成、故事生成、游戏构建、批量任务、历史、配置。
- 生产闭环：生成 -> 后处理 -> 归档 -> 发布门禁。
- 可追溯：提示词版本、模型参数、生成记录、发布记录可查询。

---

## 1.1 本轮落地状态（2026-02-06）

已完成：

- `admin-web` 以 AI Studio 为主工作区（Studio/Assets 双模式切换）。
- `GenerationHistory` 增加 localStorage 持久化，刷新不丢历史。
- 发布门禁（Publish Gate）可执行并阻断未通过项目发布。
- 门禁结果 UI 可视化（PASS/BLOCKED、blocker/warning 列表）。
- 发布动作接入“发布快照”，支持发布历史查看与手动回滚。
- 顶栏接入项目级指标卡（失败率、平均时延、P95、总成本、成功率）。
- 增加项目级模型关键设置面板，并驱动 prompt/image 生成参数。
- 发布快照支持 JSON 导出与导入，支持跨机器迁移后回滚。
- 成本指标切换为账单 API 口径（`VITE_BILLING_API_BASE_URL`），不再默认本地估算。

待完成：

- 历史存储为本地浏览器级，不支持多端协同与团队审批流。
- 成本口径目前以本地历史记录为准，尚未接入真实计费账单源。

---

## 2. 目标能力矩阵（对齐 docs）

| 能力域     | 目标态                           | 当前状态                                   |
| ---------- | -------------------------------- | ------------------------------------------ |
| 工作台入口 | 统一 AI Studio                   | 已接入，`Studio` 模式作为 admin 主工作区   |
| 资产管理   | 角色/卡牌/结局审阅与编辑辅助     | `apps/admin-web` 已具备                    |
| 历史管理   | 生成历史可持久化、可过滤、可追溯 | `GenerationHistory` 已 localStorage 持久化 |
| 批量任务   | 队列、暂停/恢复/取消、进度       | 组件与队列接口存在                         |
| 配置中心   | Provider/Model 可切换            | 已补项目级模型关键设置（文本+图像参数）    |
| 发布门禁   | 发布前自动检查，阻断不合格发布   | 已实现，并接入发布按钮阻断                 |
| 发布归档   | 发布快照、可回滚                 | 已实现本地快照与回滚                       |
| 运营指标   | 成本/失败率/时延可视化           | 已实现顶栏指标卡（本地口径）               |

---

## 3. 关键差距（必须补齐）

1. **工作区割裂**

- `apps/admin-web` 与 `src/components/AIContentStudio.tsx` 两套入口并行，未整合。

2. **历史持久化不足**

- `services/ai/storage/GenerationHistory.ts` 当前为内存 Map。刷新即丢失。

3. **发布门禁缺失**

- 没有项目级 “可发布/不可发布” 自动判断与阻断逻辑。

4. **文档与实现偏差**

- docs 声称生产就绪，但 `AssetStore/AssetProcessor/GenerationHistory` 仍存在 TODO。

---

## 4. 分阶段落地方案

### Phase A（本次）

- 将 `AIContentStudio` 作为 `apps/admin-web` 主工作区内核（Studio 模式）。
- 保留现有资产审阅工作区（Assets 模式）。
- 增加模式切换与统一顶栏。

### Phase B（本次）

- 给 `GenerationHistory` 增加浏览器持久化（localStorage）。
- 保持现有 API 不变，避免影响业务服务调用。

### Phase C（本次）

- 实装发布门禁（Publish Gate）：
  - 检查角色/卡牌/结局各 prompt slot 是否有可用版本与图片产物。
  - 输出 blocker/warning 清单。
  - 门禁未通过时，阻断发布流程。

---

## 5. 验收标准（DoD）

1. `?app=admin` 默认进入 Studio 工作区。
2. 可在 Studio/Assets 两种模式间切换，且不影响项目选择。
3. 生成历史刷新后仍可读取（持久化生效）。
4. 发布门禁可执行并返回结构化报告（pass/blockers/warnings）。
5. 门禁检查结果可在 UI 中查看并支持刷新重跑。

---

## 6. 风险与后续

### 风险

- 当前 `localStorage` 方案适合单机开发，不适合多端协同。
- 发布门禁暂基于本地生成记录，不等同于服务器发布审批。

### 后续建议

1. 将 `GenerationHistory` 升级为 IndexedDB 或后端存储。
2. 将发布门禁接入 CI（预发布自动失败）。
3. 引入角色/项目级发布快照（可回滚）。
4. 在 `apps/admin-web` 增加成本、时延、失败率监控卡片（按项目聚合）。
