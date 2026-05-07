# 35_AI_Toolchain_Governance.md

**项目名称：** Project Sanctuary (避难所计划)  
**文档类型：** AI 工具链治理规范 (AI Toolchain Governance)  
**版本：** v0.3

---

## 1. 目标与范围

本规范用于统一管理当前 AI 辅助工具链，覆盖：

- 图像生成工具（Python CLI + Web Studio）
- 模型选型与参数边界
- 配置规范、目录规范、产物追踪
- 安全与发布检查

适用目录：

- `tools/image_gen/`
- `tools/image_gen/web/`
- `content/pgc/*/bundles/*/bundle.json`（提示词来源）

---

## 2. 工具分层

### 2.1 生产层（Creator Tools）

- Python CLI：批量和脚本化产图
- Web Studio：可视化调参与人工筛选

### 2.2 规则层（Policy）

- 模型白名单
- 参数白名单与字段映射
- 命名、尺寸、目录约束

### 2.3 资产层（Asset Registry）

- 角色提示词来源：`avatar_prompt / portrait_prompt / background_prompt`
- 资产台账：`tools/image_gen/manifests/asset-manifest.json`

---

## 3. 模型策略矩阵

### 3.1 Imagen 路径（`generateImages`）

- 适合：批量稳定产图、严格参数控制
- 关键参数：`aspect_ratio`, `number_of_images`, `output_mime_type`

### 3.2 Gemini Native 路径（`generateContent`）

- 模型：`gemini-2.5-flash-image`, `gemini-3-pro-image-preview`
- 适合：复杂语义构图与文本渲染
- 关键参数：`aspectRatio`, `imageSize`, `thinkingLevel`, `mediaResolution`
- 限制：Gemini API 对部分图片参数不支持，需服务端兼容层过滤

---

## 4. 配置规范

### 4.1 基础字段（统一）

- `api_key`
- `proxy_url`（可选）
- `model`
- `output_dir`
- `default_image_config`

### 4.3 提示词版本字段（角色级）

- `prompt_versions.avatar_prompt`
- `prompt_versions.portrait_prompt`
- `prompt_versions.background_prompt`

每个字段结构：

- `version`（int，>=1）
- `last_updated`（YYYY-MM-DD）
- `hash`（`sha256:xxxxxxxxxxxxxxxx`）

### 4.2 字段命名策略

- 配置文件推荐：snake_case（便于跨工具一致）
- Web 请求允许：camelCase
- 服务端/CLI 负责归一化映射，避免人为改写

---

## 5. 目录与命名规范

### 5.1 生成产物

- Python：`tools/image_gen/outputs/`
- Web：`tools/image_gen/web/outputs/`

### 5.2 角色目标资产目录

- 原图缓存：`Assets/generated/<projectId>/<assetId>/`
- Final 产物：`Assets/projects/<projectId>/<assetType>/<assetId>/`

### 5.3 文件命名

- 原图：`<slot>_v<promptVersion>_<imageIndex>.<ext>`
- Final：`<slot>_final.<ext>`
- 槽位白名单：`avatar | portrait | background | image`

---

## 6. 台账与追踪

### 6.1 台账文件

- `tools/image_gen/manifests/asset-manifest.json`
- `tools/image_gen/manifests/asset-audit.json`

### 6.2 台账生成

- 命令：`python tools/image_gen/build_asset_manifest.py`
- 命令：`python tools/image_gen/asset_audit.py`
- 数据来源：
  - 角色配置：`content/pgc/*/bundles/*/bundle.json`
  - 资产目录：`Assets/roles/`

### 6.3 状态定义

- `ready`：立绘与背景都存在
- `partial`：只存在其一
- `pending`：两者都缺失

---

## 7. 安全与质量检查

### 7.1 安全红线

- `config.example.json` 禁止真实 API Key
- `config.json` 保持 git ignore

### 7.2 质量检查清单

- 模型参数是否在白名单
- 生成结果是否写入 meta（提示词与参数可追溯）
- 台账状态是否可解释（ready/partial/pending）
- 角色资源是否满足尺寸规范（avatar `768x1024`、portrait `1080x1440`、background `1080x1920`、image `1024x1024`）
- 提示词是否具备身份一致性与背景无人约束（identity anchor / no people）
- avatar 是否包含纯色底板约束（solid flat background）
- `midlife-reboot` 是否满足“每角色固定纯色底板”策略
- `prompt_versions` 是否存在且与当前提示词 hash 一致

### 7.3 建议执行命令

1. `python tools/image_gen/prompt_version_sync.py`
2. `python tools/image_gen/build_asset_manifest.py`
3. `python tools/image_gen/asset_audit.py --strict`
4. 仅当 `strict_ready == roles_total` 时进入 UI 接入与提测

---

## 8. 发布流程（建议）

1. 更新角色提示词（内容侧）
2. 使用 Web Studio / CLI 生成候选图
3. 人工筛选并落位到 `Assets/roles/<projectId>/...`
4. 生成并提交 `asset-manifest.json`
5. 在 UI 中接入真实资产并做回归检查

---

## 9. Gemini 生图提示词规范（执行口径）

### 9.1 Avatar（3:4）

- 必填锚点：
  - `same character identity: ...`
  - `bust portrait only`
  - `solid flat background color (<hex>)`
- 禁止项：
  - `environment scene`
  - `transparent background`
  - `alpha channel cutout`

### 9.2 Portrait（3:4）

- 必填锚点：
  - 与 avatar 同一 identity 描述
  - `full-body` 或 `half-body` 明确姿态
  - 道具服务叙事，但不遮挡主体轮廓

### 9.3 Background（9:16）

- 必填锚点：
  - `character-free` / `no people`
  - 层次化景深与道具叙事
- 移动端竖屏可读构图

### 9.4 Image（Card / Ending, 1:1）

- Card：
  - 必须包含“事件瞬间 + 社会议题锚点 + 道具叙事”。
  - 禁止纯静物空镜与无焦点画面。
- Ending：
  - 必须包含“终局符号 + 情绪收束 + 类型语义（GOOD/BAD/WEIRD/LEGENDARY）”。
  - 构图优先“封面感”，避免信息过载。

### 9.5 上下文增强策略（Admin）

- `PromptWorkstation` 传入资产上下文：
  - card：`category`、`text`、`left/right choice`
  - ending：`type`、`title`、`text`
- `localPromptComposer` 在 `slot=image` 自动拼接上下文语义锚点并附加差异化 negative prompt。
