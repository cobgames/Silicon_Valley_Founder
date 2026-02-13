# Assets 三段式生产规范（Studio / Assets）

## 目标

Assets 的核心职责是把每个项目的素材生产流程标准化，并做到可追溯、可复用、可发布。

当前采用三段式流水线：

1. 提示词编排（本地规则引擎）
2. 图片生成（Gemini）
3. 后处理与落地（Finalize）

## 阶段 1：提示词编排（本地）

- 不依赖 Gemini 文本模型。
- 输入：
  - `gameStyle`
  - `themeId`
  - `slot`（`avatar` / `portrait` / `background` / `image`）
  - 原始内容提示词
- 输出：
  - `enhancedPrompt`
  - `negativePrompt`
  - 版本号（`promptVersion`）
- 模型标识：
  - `local-prompt-composer-v1`

## 阶段 2：图片生成（Gemini）

- 仅在此阶段调用 Gemini。
- 默认目标模型：
  - `gemini-3-pro-image-preview`
- 兼容模型路径：
  - Gemini Native Image 模型：`generateContent`（`IMAGE` modality）
  - Imagen 模型：`generateImages`
- 输出：
  - `imageVersion`（包含 `promptVersion`、`imageIndex`、`model`、时间戳）

## 阶段 3：后处理与落地（Finalize）

- 将阶段 2 原图转换为项目可用素材。
- 默认槽位规格：
  - `avatar`: `768x1024`, `png`
  - `portrait`: `1080x1440`, `png`
  - `background`: `1080x1920`, `webp`
  - `image`: `1024x1024`, `webp`
- 输出路径规范：
  - `/Assets/generated/{projectId}/{assetId}/{slot}_final.{ext}`
- 输出结果写入素材映射（`source = final`），供运行时直接读取。

## 发布门禁策略

- `Studio` 管理项目需通过：
  1. 流程门禁（故事 / 卡牌 / 构建）
  2. 提示词与图片版本完整性
  3. 模型一致性
  4. 素材映射门禁（local 阻断）
- `generated` 允许发布但给 warning。
- 推荐发布前执行 `Finalize`，将关键素材切换为 `final`。

## 数据追溯

每个素材槽位必须可追踪到：

- `projectId`
- `assetId`
- `slot`
- `promptVersion`
- `imageIndex`
- `imageModel`
- `finalPath`（若已 Finalize）

