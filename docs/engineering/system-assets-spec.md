---
title: 系统资源项目规范（System Assets SoT）
status: active
owner: platform-foundation
last_updated: 2026-02-23
source_of_truth: yes
supersedes:
---

# 系统资源项目规范（System Assets）

## 1. 目标与范围

- 本文档是系统资源的唯一真源（SoT）。
- 系统资源与 PGC 项目平级管理，项目 ID 固定为 `platform-assets`。
- 本期覆盖分组：`lounge`、`life-theater`、`platform-shell`。

## 2. 分类模型

- 固定分类：
  - `mood_icon`
  - `mood_icon_active`
  - `gift_sticker`
  - `gift_fx`
  - `lounge_state`
  - `lounge_overlay`
  - `official_cover`
  - `brand_logo`
  - `about_illustration`
  - `empty_state`
  - `fallback_cover`

## 3. 资源定义字段（必填）

- 基础：`resourceId`, `group`, `categoryId`, `slot`, `displayName`, `status`
- 使用：`usage.surface`, `usage.component`, `usage.description`, `usage.zIndexHint?`
- 规格：`spec.width`, `spec.height`, `spec.aspectRatio`, `spec.format`, `spec.fit`, `spec.maxBytes`, `spec.retina`
- 透明与后处理：`alpha.mode`, `alpha.chromaKeyColor?`, `alpha.removeBg`, `alpha.tolerance`, `alpha.feather`, `alpha.autoDetectFromCorners`
- 视觉 QA：`qa.minContrastRatio`, `qa.outlineRequired`, `qa.safePaddingPx`, `qa.noTextWatermark`
- 生成与发布：`generation.promptTemplate`, `generation.negativePrompt?`, `generation.stylePreset`, `finalize.presetId`, `currentAssetPath`, `fallbackAssetPath`
- 治理：`owner`, `reviewer`, `lastReviewedAt`, `changeNote`, `updatedAt`

## 4. 透明背景策略矩阵

- `alpha.mode=required`：`mood_icon`, `mood_icon_active`, `gift_sticker`, `gift_fx`, `brand_logo`
- `alpha.mode=forbidden`：`official_cover`, `lounge_state`, `empty_state`, `about_illustration`, `fallback_cover`
- `alpha.mode=optional`：`lounge_overlay`

## 5. 尺寸与格式建议

- 图标：`128x128`, `png`, `contain`
- 贴纸：`256x256`, `png`, `contain`
- 特效：`512x512`, `png`, `contain`
- 封面/状态图：`1200x675`, `webp/jpg`, `cover`

## 6. 命名与目录规范

- 清单路径：`/content/platform-assets/<group>/v1/manifest.json`
- 资产路径：
  - 原图：`/Assets/platform/<group>/originals/<resourceId>/<slot>/...`
  - Final：`/Assets/platform/<group>/final/<resourceId>/...`
- `resourceId` 使用小写下划线，禁止空格与中文字符。

## 7. 发布与回滚

- `Use`：仅本地激活预览，不更新发布路径。
- `Finalize`：产出最终图并更新 manifest 的 `currentAssetPath`。
- 回滚：将 `currentAssetPath` 指回历史可用路径，并写入 `changeNote`。

## 8. 质量门禁

- `npm run assets:check`：结构/字段/规则/路径检查。
- `npm run assets:validate`：聚合校验（当前等价于 `assets:check`）。
- 发布前必须通过 `npm run typecheck` + `npm run assets:validate`。

## 9. 变更规则

- 修改资源规则、字段、分类时，必须同 PR 更新本文档。
- 新增分组/分类前，先更新本文档，再提交代码实现。
- 任何“上线完成”结论必须附校验命令与输出摘要。
