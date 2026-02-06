# 45_Visual_Upgrade_Roadmap.md

**主题：** 角色立绘与专属背景的视觉升级路线  
**范围：** sv-founder / midlife-reboot / warring-realms  
**版本：** v0.1  

---

## 1. 总体目标

1) 角色立绘升级为真实图片驱动（统一风格、可复用提示词）。  
2) 角色专属背景统一为 1080x1920 竖屏构图（与人生小剧场首页背景一致）。  
3) 角色选择、游戏流程改为“真实图片驱动”，逐步替换当前的占位/生成头像逻辑。  

---

## 2. 实施路线（分三步）

**阶段 1：角色提示词入库（本次执行）**  
- 在每个角色配置中新增：  
  - `portrait_prompt`：角色立绘提示词（人物主体）  
  - `background_prompt`：角色专属背景提示词  
- 统一风格与结构，便于 Gemini-3-Pro-Image-Preview 批量生成。  
- 阶段出口检查：  
  - `python tools/image_gen/prompt_version_sync.py`  
  - `python tools/image_gen/build_asset_manifest.py`  
  - `python tools/image_gen/asset_audit.py --strict`  

**阶段 2：角色选择界面图片驱动**  
- 角色卡片显示真实立绘与背景图。  
- 约定图片尺寸与文件命名，建立一致的加载与 fallback 机制。  

**阶段 3：游戏全流程图片驱动**  
- Menu / Game / Ending / Share 等所有关键场景使用真实图片资产。  
- 输出统一的资产清单与替换策略。  

---

## 3. 资产规格与命名约定（用于生成与替换）

**角色立绘（Portrait）**  
- 推荐尺寸：**900x1200**（3:4）  
- 使用场景：角色选择 / 角色详情 / 分享卡  
- 建议输出：人物主体清晰、背景简洁（便于后续抠图或叠加）  

**角色专属背景（Background）**  
- 推荐尺寸：**1080x1920**（9:16）  
- 使用场景：角色选择主背景、游戏主界面过渡  
- 风格：与角色设定一致，但避免出现人物主体  

**推荐存储路径**  
- 立绘：`Assets/roles/<projectId>/portraits/role_<roleId>.png`  
- 背景：`Assets/roles/<projectId>/backgrounds/role_<roleId>.png`  

---

## 4. 生成提示词规范（Gemini 侧）

**立绘通用结构**  
```
full-body character illustration, clean linework, soft lighting, muted palette,
cinematic composition, subtle texture, high detail, no heavy motion blur,
focus on character, minimal background
```

**背景通用结构**  
```
atmospheric environment illustration, no people, cinematic lighting, muted palette,
clear depth layers, subtle textures, readable shapes, 9:16 vertical composition
```

> 说明：实际提示词已按角色写入 `bundle.json`，可直接用于 Gemini 生成。
