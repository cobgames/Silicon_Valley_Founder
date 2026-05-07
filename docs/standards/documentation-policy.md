---
title: '文档治理总则'
status: active
owner: 'docs-team'
last_updated: '2026-02-21'
source_of_truth: yes
---

# 文档治理总则

## 适用范围

适用于仓库内全部工程文档：`docs/**`、各子系统 `README.md`、`services/ai/docs/**`、`tools/**` 相关文档。

## 信息架构规则

- 文档主入口唯一：`docs/README.md`。
- `docs` 根目录只允许入口/兼容/映射文件，不允许新增散点业务文档。
- 新文档必须归入主树目录：`guides/product/architecture/engineering/operations/reference/standards/archive`。

## Frontmatter 强制字段

所有受治理文档必须包含如下字段：

- `title`
- `status`：`active | deprecated | archived | draft`
- `owner`
- `last_updated`：ISO 日期（`YYYY-MM-DD`）
- `source_of_truth`：`yes | no`
- `supersedes`：可选，用于替代关系

## 生命周期定义

- `active`：可作为实现依据。
- `deprecated`：可读但不再更新，必须指向替代文档。
- `archived`：仅历史追溯，不进入主导航。
- `draft`：草稿，不作为实施依据。

## 单一真源（SoT）

- 每个主题只能有一份 `source_of_truth=yes`。
- 非真源文档必须引用真源，不得复制规则正文。
- SoT 冲突必须在同一 PR 内消除。
