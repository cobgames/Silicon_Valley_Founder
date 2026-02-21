---
title: "AI 内容生成服务 - 文档索引"
status: active
owner: "ai-team"
last_updated: "2026-02-21"
source_of_truth: yes
---

# AI 内容生成服务 - 文档索引

> 完整的项目文档导航和快速链接

---

## 📚 文档结构

### 1. 阶段报告 (stages/)

按开发阶段组织的详细完成报告：

- [阶段 1: 基础架构](./stages/stage-1-foundation.md) - 核心抽象层、配置系统
- [阶段 2: Gemini 提供商](./stages/stage-2-gemini-provider.md) - 第一个参考实现
- [阶段 3: 两阶段生成管道](./stages/stage-3-pipeline.md) - 提示词生成 → 图片生成
- [阶段 4: 基础设施层](./stages/stage-4-infrastructure.md) - 缓存、重试、队列
- [阶段 5: 多提供商支持](./stages/stage-5-providers.md) - OpenAI、Ollama、Claude 等
- [阶段 6: 业务服务层](./stages/stage-6-business-services.md) - 高级业务逻辑
- [阶段 7: 集成与 UI](./stages/stage-7-integration-ui.md) - UI 组件和集成

### 2. 进度追踪 (progress/)

项目进度和状态文档：

- [项目进度总览](./progress/overview.md) - 当前状态、完成度、里程碑
- [开发日志](./progress/changelog.md) - 详细的变更记录

### 3. 项目总结 (summary/)

高层次的项目总结文档：

- [项目最终完成报告](./summary/final-report.md) - 完整的项目总结（推荐阅读）
- [架构设计文档](./summary/architecture.md) - 系统架构说明
- [技术决策记录](./summary/technical-decisions.md) - 关键技术选型

### 4. 开发指南 (guides/)

使用和开发文档：

- [快速开始](./guides/README.md) - 快速上手指南
- [API 参考](./guides/api-reference.md) - 完整的 API 文档
- [配置指南](./guides/configuration.md) - 配置说明
- [提供商开发](./guides/provider-development.md) - 如何添加新提供商
- [故障排查](./guides/troubleshooting.md) - 常见问题解决
- [Assets 生产规范](./guides/assets-production-spec.md) - Prompt→生图→Finalize 流水线

---

## 🚀 快速导航

### 我想了解...

**项目概况**
- 👉 [项目最终完成报告](./summary/final-report.md) - 最全面的项目介绍

**如何使用**
- 👉 [快速开始指南](./guides/README.md) - 5 分钟上手
- 👉 [API 参考文档](./guides/api-reference.md) - 完整的 API 说明

**技术细节**
- 👉 [架构设计文档](./summary/architecture.md) - 系统架构
- 👉 [阶段 3: 两阶段管道](./stages/stage-3-pipeline.md) - 核心创新点

**开发扩展**
- 👉 [提供商开发指南](./guides/provider-development.md) - 添加新的 AI 提供商
- 👉 [配置指南](./guides/configuration.md) - 自定义配置

**UI 组件**
- 👉 [阶段 7: 集成与 UI](./stages/stage-7-integration-ui.md) - 7 个 UI 组件文档

---

## 📊 项目状态

| 指标 | 状态 |
|------|------|
| **完成度** | ✅ 100% (7/7 阶段) |
| **代码量** | ~9,208 行 |
| **文件数** | 35 个核心文件 |
| **UI 组件** | 7 个集成组件 |
| **提供商** | 8 个 AI 提供商 |
| **状态** | 🎉 生产就绪 |

---

## 🔗 外部链接

- [项目根目录 README](../README.md)
- [GitHub 仓库](#) (待添加)
- [在线演示](#) (待添加)

---

**最后更新**: 2025-02-05
**版本**: 1.0.0
**维护者**: Project Sanctuary Team
