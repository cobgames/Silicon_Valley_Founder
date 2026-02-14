# 46_Asset_Production_SOP.md

**文档类型：** 角色视觉资产生产 SOP  
**适用范围：** `midlife-reboot` / `sv-founder` / `warring-realms`  
**版本：** v0.2

---

## 1. 目标

建立可重复执行的视觉资产生产闭环，确保：
- 角色立绘与背景图风格一致、尺寸一致、命名一致。
- 每个角色提示词与产物可追溯。
- 进入前端接入前完成自动化审计。

---

## 2. 输入与输出

### 2.1 输入
- 角色配置：`content/pgc/<projectId>/bundles/<bundleId>/bundle.json`
- 关键字段：
  - `avatar_prompt`
  - `portrait_prompt`
  - `background_prompt`

### 2.2 输出
- Avatar Final：`Assets/projects/<projectId>/roles/<roleId>/avatar_final.png`
- Portrait Final：`Assets/projects/<projectId>/roles/<roleId>/portrait_final.png`
- Background Final：`Assets/projects/<projectId>/roles/<roleId>/background_final.webp`
- 台账：`tools/image_gen/manifests/asset-manifest.json`
- 审计报告：`tools/image_gen/manifests/asset-audit.json`

---

## 3. 规格标准

### 3.1 尺寸标准
- 头像（Avatar）：`768x1024`（3:4）
- 立绘（Portrait）：`1080x1440`（3:4）
- 背景（Background）：`1080x1920`（9:16）
- 卡牌图（Image）：`1024x1024`（1:1）

### 3.2 提示词标准
- `avatar_prompt` 必须包含身份一致性锚点（`same character identity`）。
- `avatar_prompt` 必须包含纯色底板约束（`solid flat background color`）。
- `portrait_prompt` 必须与 avatar 共用同一身份锚点。
- `background_prompt` 必须包含无人约束（`no people` / `character-free`）。
- `midlife-reboot` 要求每个角色固定不同纯色底板（用于 UI 识别）。

### 3.3 命名标准
- 原图：`<slot>_v<promptVersion>_<imageIndex>.<ext>`
- Final：`<slot>_final.<ext>`
- `<slot>` 仅允许：`avatar`、`portrait`、`background`、`image`

---

## 4. 执行流程

### Step 1: 维护角色提示词
1) 编辑 `bundle.json` 中角色 prompts。  
2) 确认角色身份描述稳定，避免每轮描述漂移。  
3) 执行版本同步：  
`python tools/image_gen/prompt_version_sync.py`  

### Step 2: 批量生成候选图
1) 使用 Web Studio 或 CLI 产图。  
2) 为每个角色至少产出：
- Avatar 候选 >= 3 张
- 立绘候选 >= 3 张
- 背景候选 >= 3 张

### Step 3: 人工筛选与落盘
1) 按风格一致性与可读性筛选候选图。  
2) Final 产物落盘到 `Assets/projects/<projectId>/...`。  
3) 原图缓存保留在 `Assets/generated/<projectId>/...`。  

### Step 4: 自动化台账与审计
1) 生成台账：
`python tools/image_gen/build_asset_manifest.py`  
2) 执行审计：
`python tools/image_gen/asset_audit.py --strict`  

### Step 5: 接入与回归
1) 仅当 `strict_ready == roles_total` 才进入前端接入。  
2) 对角色选择页与游戏流程做视觉回归。  

---

## 5. 交付门槛（Definition of Done）

- 每个角色都有 `avatar_prompt/portrait_prompt/background_prompt`。  
- 每个角色都存在 Avatar / Portrait / Background 资源。  
- 尺寸符合规范（必须精确匹配目标尺寸）。  
- `asset-manifest` 与 `asset-audit` 已更新并可追溯。  
- 菜单页视觉回归通过（背景清晰、主次按钮样式一致、3:4 角色卡可读）。  

---

## 6. 常见问题

### Q1: 严格审计不过怎么办？
- 先看 `asset-audit.json` 的 `warnings`，定位是提示词缺失、尺寸不符还是文件缺失，再局部补齐。

### Q2: 先上测试环境可以放宽吗？
- 可以不加 `--strict` 运行审计，但上线前必须通过 `--strict`。
