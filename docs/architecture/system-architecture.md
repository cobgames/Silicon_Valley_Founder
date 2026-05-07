---
title: 'Project Sanctuary 平台架构设计指南 (v1.0)'
status: active
owner: 'docs-team'
last_updated: '2026-02-21'
source_of_truth: yes
---

# Project Sanctuary 平台架构设计指南 (v1.0)

## 1. 核心哲学：宿主与插件 (Host & Plugin)

Project Sanctuary 不仅仅是一个游戏集合，它是一个**内容分发容器**。为了实现极致的解耦，我们采用了“宿主-插件”架构：

- **Host (平台层)**：负责用户身份、全局货币 (Sparks)、导航逻辑和基础 UI 框架。
- **Plugin (项目层)**：每个项目（如《硅谷创业者》）都是一个自治的实体，拥有自己的状态机、视图流和交互逻辑。

## 2. 关键设计模式：Project Bridge

我们通过 `views/ProjectContainer.tsx` 实现项目沙盒化。项目不直接访问平台状态，而是通过**回调接口**与平台通讯。

- **解耦优势**：修改游戏逻辑不会破坏平台导航；添加新游戏只需在 `core/registry.ts` 注册，无需改动主业务代码。
- **性能优势**：`ProjectContainer` 使用 `Suspense` 包裹，`entryComponent` 可选用 `React.lazy` 实现按需加载。

## 3. 技术栈选型

- **UI 渲染**：React 19 (使用 Concurrent Mode 优化渲染性能)。
- **构建工具**：Vite。
- **样式方案**：Tailwind CSS（通过 CDN 注入，配合自定义全局样式）。
- **动效**：Framer Motion。
- **确定性逻辑**：Seeded RNG (Mulberry32) 确保游戏过程可回溯、可分享。
- **音效系统**：Web Audio API 实时合成音效，无需加载昂贵的音频文件。

## 4. 未来扩展方向

- **AI 运行时**：集成 Gemini API 动态生成游戏卡片。
- **动态分发**：支持从远程 URL 加载项目 Bundle。
- **跨平台支持**：架构天然适配 Capacitor 等 Web 容器转化为原生应用。
