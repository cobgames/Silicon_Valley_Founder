---
title: "Project Sanctuary 文档入口"
status: active
owner: "docs-team"
last_updated: "2026-02-23"
source_of_truth: yes
---

# 文档入口

本文档是仓库唯一主入口。所有工程文档按领域归档到固定主树，禁止在 `docs` 根目录散点新增。

## 主树结构

- `guides/`：上手、调试、验证流程
- `product/`：产品策略与路线
- `architecture/`：系统架构与技术决策
- `engineering/`：实现方案、接口与开发规范
- `operations/`：部署、运维、应急流程
- `reference/`：参考资料（含历史 Wiki）
- `standards/`：文档治理规范与模板
- `archive/`：历史归档，不可作为实现依据

## 快速导航

- 上手指南：`docs/guides/getting-started.md`
- 测试指南：`docs/guides/testing-guide.md`
- 系统架构：`docs/architecture/system-architecture.md`
- 技术架构评审：`docs/architecture/tech-architecture-review.md`
- AI 服务实现：`docs/engineering/ai-service-implementation.md`
- 平台实现指南：`docs/engineering/platform-implementation-guide.md`
- 系统资源规范：`docs/engineering/system-assets-spec.md`
- 文档治理规则：`docs/standards/documentation-policy.md`
- 变更触发规则：`docs/standards/documentation-change-rules.md`
- 历史 Wiki：`docs/reference/wiki/README.md`
- 迁移映射：`docs/migration-map.md`
- 归档索引：`docs/archive/README.md`

## 维护要求

- 仅在本主树新增文档。
- 新文档必须使用 frontmatter，字段遵循 `docs/standards/documentation-policy.md`。
- 代码改动触发文档更新时，同 PR 必须同步更新。
- PR 合并前必须通过 `npm run docs:validate`。
