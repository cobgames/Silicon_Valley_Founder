---
title: 'Project Sanctuary 项目接入标准 (Standard Operating Procedure)'
status: active
owner: 'docs-team'
last_updated: '2026-02-21'
source_of_truth: yes
---

# Project Sanctuary 项目接入标准 (Standard Operating Procedure)

为了保证平台体验的一致性，所有接入 Project Sanctuary 的项目必须遵循以下标准：

## 1. 目录规范

项目应位于 `projects/[project-id]/` 目录下：

- `index.ts`：项目描述符（入口）。
- `engine.tsx`：项目主运行时逻辑。
  如使用 PGC 玩法数据，建议放在 `content/pgc/[series-id]/`。
  如需图片或精灵资源，统一放在 `Assets/` 并通过绝对路径引用（如 `/Assets/...`）。

## 2. 注册规范

在 `core/registry.ts` 的 `ProjectRegistry` 中注册新项目条目。

## 3. 接口契约

项目入口需导出一个项目描述符对象（当前未强类型约束）：

```typescript
export const MyNewProject = {
  id: 'unique-id',
  name: 'Display Name',
  version: '0.1.0',
  entryComponent: MyEngine, // 接收 onExit prop
  onProjectExit: (data) => {
    /* 可选：处理退出回调 */
  },
};
```

## 4. UI 准则

- **全屏响应**：项目必须适配 `h-full w-full` 容器，不应有外部 Margin。
- **退出机制**：必须在显著位置提供“退出/返回”按钮，调用 `onExit` 回调。
- **沉浸感**：进入项目后，平台仅保留项目画面，底部导航会隐藏。

## 5. 资源限制

- 单个项目首屏 Bundle 建议控制在 500KB 以内。
- 图像建议使用 CDN 或高度压缩的 WebP 格式。

## 6. AI 生图与资产落盘规范（新）

- 菜单与开局阶段遵循「Life Theater 暖色漫画 + 轻玻璃层」视觉规则，禁止重度暗罩压背景。
- 资产尺寸标准：
  - `avatar`: `768x1024`（3:4）
  - `portrait`: `1080x1440`（3:4）
  - `background`: `1080x1920`（9:16）
  - `image`: `1024x1024`（1:1）
- 存储标准：
  - 原图缓存：`Assets/generated/<projectId>/<assetId>/`
  - Final 资源：`Assets/projects/<projectId>/<assetType>/<assetId>/`
- 提示词标准：
  - `avatar_prompt` 必须包含身份锚点与纯色背景约束（`same character identity` + `solid flat background color`）。
  - `background_prompt` 必须包含无人约束（`character-free` / `no people`）。
  - 同一角色 `avatar/portrait` 必须复用同一身份描述，保证形象一致性。
