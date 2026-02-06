# 46_Asset_Production_SOP.md

**文档类型：** 角色视觉资产生产 SOP  
**适用范围：** `midlife-reboot` / `sv-founder` / `warring-realms`  
**版本：** v0.1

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
- 立绘：`Assets/roles/<projectId>/portraits/<roleId>.png`
- 背景：`Assets/roles/<projectId>/backgrounds/<roleId>.png`
- 台账：`tools/image_gen/manifests/asset-manifest.json`
- 审计报告：`tools/image_gen/manifests/asset-audit.json`

---

## 3. 规格标准

### 3.1 尺寸标准
- 立绘（Portrait）：`900x1200`（3:4）
- 背景（Background）：`1080x1920`（9:16）

### 3.2 提示词标准
- `avatar_prompt` 与 `portrait_prompt` 推荐包含身份一致性锚点（如 `same character identity`）。
- `background_prompt` 推荐包含无人约束（如 `no people`）。

### 3.3 命名标准
- 标准命名：`<roleId>.png`
- 兼容命名：`role_<roleId>.png`（建议迁移到标准命名）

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
- 立绘候选 >= 3 张
- 背景候选 >= 3 张

### Step 3: 人工筛选与落盘
1) 按风格一致性与可读性筛选候选图。  
2) 落盘到 `Assets/roles/<projectId>/portraits|backgrounds`。  
3) 使用标准命名覆盖旧版本。  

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
- 每个角色都存在立绘与背景资源。  
- 尺寸符合规范（至少长宽比正确，目标为精确尺寸一致）。  
- `asset-manifest` 与 `asset-audit` 已更新并可追溯。  

---

## 6. 常见问题

### Q1: 严格审计不过怎么办？
- 先看 `asset-audit.json` 的 `warnings`，定位是提示词缺失、尺寸不符还是文件缺失，再局部补齐。

### Q2: 先上测试环境可以放宽吗？
- 可以不加 `--strict` 运行审计，但上线前必须通过 `--strict`。
