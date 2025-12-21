# NEXUS 项目接入标准 (Standard Operating Procedure)

为了保证平台体验的一致性，所有接入 NEXUS 的项目必须遵循以下标准：

## 1. 目录规范
项目应位于 `src/projects/[project-id]/` 目录下：
- `index.ts`：项目描述符（入口）。
- `engine.tsx`：项目主运行时逻辑。
- `assets/`：项目私有资源。

## 2. 接口契约
项目入口必须导出符合 `ProjectManifest` 接口的对象：
```typescript
export const MyNewProject = {
  id: 'unique-id',
  name: 'Display Name',
  entryComponent: MyEngine, // 接收 onExit prop
  onProjectExit: (data) => { /* 处理收益转化 */ }
};
```

## 3. UI 准则
- **全屏响应**：项目必须适配 `h-full w-full` 容器，不应有外部 Margin。
- **退出机制**：必须在显著位置提供“退出/返回”按钮，调用 `onExit` 回调。
- **沉浸感**：进入项目后，平台 Header 和 Nav 会自动隐藏。

## 4. 资源限制
- 单个项目首屏 Bundle 建议控制在 500KB 以内。
- 图像建议使用 CDN 或高度压缩的 WebP 格式。
