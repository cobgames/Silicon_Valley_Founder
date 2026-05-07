---
title: "文档维护规范"
status: active
owner: "ai-team"
last_updated: "2026-02-21"
source_of_truth: no
---

# 文档维护规范

> AI 内容生成服务的文档组织和维护规则

---

## 📋 核心规则

### 1. 命名规范

**目录和文件名**: 必须使用英文
- ✅ `docs/stages/stage-1-foundation.md`
- ✅ `docs/guides/README.md`
- ❌ `docs/阶段报告/阶段1-基础架构.md`

**文档内容**: 必须使用中文
- ✅ 标题、正文、代码注释使用中文
- ✅ 代码示例中的变量名可以使用英文
- ❌ 文档正文使用英文

### 2. 目录结构

```
services/ai/docs/
├── INDEX.md                  # 文档索引（入口）
├── stages/                   # 阶段报告
│   ├── stage-1-foundation.md
│   ├── stage-2-gemini-provider.md
│   ├── stage-3-pipeline.md
│   ├── stage-4-infrastructure.md
│   ├── stage-5-providers.md
│   ├── stage-6-business-services.md
│   └── stage-7-integration-ui.md
├── progress/                 # 进度追踪
│   ├── overview.md           # 进度总览
│   └── changelog.md          # 变更日志
├── summary/                  # 项目总结
│   ├── final-report.md       # 最终完成报告
│   ├── architecture.md       # 架构设计
│   └── technical-decisions.md # 技术决策
└── guides/                   # 使用指南
    ├── README.md             # 快速开始
    ├── api-reference.md      # API 参考
    ├── configuration.md      # 配置指南
    ├── provider-development.md # 提供商开发
    └── troubleshooting.md    # 故障排查
```

---

## 📝 文档类型

### 1. 阶段报告 (stages/)

**用途**: 记录每个开发阶段的详细完成情况

**命名格式**: `stage-{number}-{name}.md`
- 示例: `stage-1-foundation.md`

**必需章节**:
- 📋 阶段概述
- 🎯 交付物清单
- 🔧 技术实现
- ✅ 测试
- 📊 统计数据
- 🎉 阶段总结

### 2. 进度文档 (progress/)

**用途**: 追踪项目整体进度和变更

**文件**:
- `overview.md` - 项目进度总览
- `changelog.md` - 详细变更记录

**更新频率**: 每个阶段完成后更新

### 3. 总结文档 (summary/)

**用途**: 高层次的项目总结和设计文档

**文件**:
- `final-report.md` - 项目最终完成报告
- `architecture.md` - 系统架构说明
- `technical-decisions.md` - 技术决策记录

**特点**: 面向新用户和决策者

### 4. 使用指南 (guides/)

**用途**: 实用的使用和开发文档

**文件**:
- `README.md` - 快速开始指南
- `api-reference.md` - API 参考文档
- `configuration.md` - 配置说明
- `provider-development.md` - 提供商开发指南
- `troubleshooting.md` - 故障排查

**特点**: 面向开发者，包含代码示例

---

## 🔄 维护流程

### 新增阶段报告

1. 在 `docs/stages/` 创建新文件
2. 使用模板结构
3. 更新 `docs/INDEX.md` 添加链接
4. 更新 `docs/progress/overview.md` 更新进度
5. 更新 `docs/progress/changelog.md` 记录变更

### 更新进度

1. 编辑 `docs/progress/overview.md`
2. 更新进度百分比
3. 更新里程碑状态
4. 添加新的统计数据

### 记录变更

1. 编辑 `docs/progress/changelog.md`
2. 按日期添加新条目
3. 分类记录（新增/改进/修复）
4. 更新版本号

---

## ✅ 文档检查清单

### 创建新文档时

- [ ] 文件名使用英文
- [ ] 文件名使用小写和连字符
- [ ] 文档内容使用中文
- [ ] 包含必需的章节
- [ ] 代码示例格式正确
- [ ] 更新相关索引

### 更新文档时

- [ ] 保持命名规范一致
- [ ] 更新"最后更新"日期
- [ ] 更新版本号（如适用）
- [ ] 检查内部链接有效性
- [ ] 更新相关文档的引用

---

## 📚 文档模板

### 阶段报告模板

```markdown
# 阶段 X: [阶段名称] - 完成报告

> [简短描述]

---

## 📋 阶段概述

**目标**: [阶段目标]

**完成日期**: YYYY-MM-DD

**状态**: ✅ 已完成

---

## 🎯 交付物清单

[列出所有交付物]

---

## 🔧 技术实现

[详细的技术说明]

---

## ✅ 测试

[测试情况]

---

## 📊 统计数据

[代码统计、功能覆盖等]

---

## 🎉 阶段总结

[总结和下一步]

---

**完成日期**: YYYY-MM-DD
**阶段状态**: ✅ 已完成
**下一步**: [下一阶段]
```

---

## 🔗 相关资源

- [Markdown 语法指南](https://www.markdownguide.org/)
- [GitHub Flavored Markdown](https://github.github.com/gfm/)
- [项目文档索引](./INDEX.md)

---

**最后更新**: 2025-02-05
**维护者**: Project Sanctuary Team
