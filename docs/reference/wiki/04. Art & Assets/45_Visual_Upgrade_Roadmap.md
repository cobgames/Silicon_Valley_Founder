# 45_Visual_Upgrade_Roadmap.md

**主题：** 角色立绘与专属背景的视觉升级路线（对齐 Life Theater 首页风格）  
**范围：** sv-founder / midlife-reboot / warring-realms  
**版本：** v0.3  

---

## 1. 总体目标

1) 角色立绘升级为真实图片驱动（统一风格、可复用提示词）。  
2) 角色专属背景统一为 1080x1920 竖屏构图（与人生小剧场首页背景一致）。  
3) 角色选择、游戏流程改为“真实图片驱动”，逐步替换当前的占位/生成头像逻辑。  
4) 菜单页 UI 对齐视觉母版：低饱和暖色 + 2D 漫画线稿 + 轻玻璃信息层。  

---

## 2. 实施路线（分三步）

**阶段 1：角色提示词入库（已执行）**  
- 在每个角色配置中维护：`avatar_prompt / portrait_prompt / background_prompt`。  
- 统一风格锚点与身份锚点，便于 Gemini-3-Pro-Image-Preview 批量生成。  
- 阶段出口检查：  
  - `python tools/image_gen/prompt_version_sync.py`  
  - `python tools/image_gen/build_asset_manifest.py`  
  - `python tools/image_gen/asset_audit.py --strict`  

**阶段 2：角色选择界面图片驱动（进行中）**  
- 角色卡片显示真实立绘与背景图。  
- UI 统一“半透明信息层 + 深蓝主 CTA + 浅色次级按钮”。  

**阶段 3：游戏全流程图片驱动（待执行）**  
- Menu / Game / Ending / Share 等关键场景使用真实图片资产。  
- 输出统一资产清单、命名约束、替换与回滚策略。  

---

## 3. 资产规格与命名约定（用于生成与替换）

**角色头像（Avatar）**  
- 最终尺寸：**768x1024**（3:4）  
- 使用场景：角色选择主卡、顶部头像、底部状态头像  
- 生成要求：人物胸像、纯色平面背景、无环境元素  

**角色立绘（Portrait）**  
- 最终尺寸：**1080x1440**（3:4）  
- 使用场景：角色详情 / 分享卡 / 宣发裁切  
- 生成要求：全身或半身完整姿态，可带少量道具  

**角色专属背景（Background）**  
- 最终尺寸：**1080x1920**（9:16）  
- 使用场景：角色选择背景、游戏主界面背景  
- 生成要求：场景叙事，不出现人物  

**事件图（Card Image）**  
- 最终尺寸：**1024x1024**（1:1）  
- 使用场景：卡牌主视觉  
- 生成要求：单一焦点、缩略图可读性高  

**推荐存储路径**  
- 原图缓存：`Assets/generated/<projectId>/<assetId>/<slot>_v<version>_<index>.<ext>`  
- Final 产物：`Assets/projects/<projectId>/<assetType>/<assetId>/<slot>_final.<ext>`  

---

## 4. 菜单页视觉母版（必须遵守）

1) 背景图保持清晰，禁止全屏深色遮罩；仅允许底部信息区渐变。  
2) 标题与正文使用统一 UI 字体体系，禁止 `font-mono` 主标题风格。  
3) 主 CTA 使用深蓝胶囊按钮，次级按钮使用浅色磨砂按钮。  
4) Avatar 选择卡为 3:4 竖向构图，左右箭头使用圆形磨砂按钮。  
5) 角色信息区使用半透明玻璃卡层，禁止厚重黑边街机风。  

---

## 5. 生成提示词规范（Gemini 侧）

**Avatar 通用结构（3:4）**
```text
same character identity: <identity anchor>.
satirical 2D editorial cartoon style, clean thick outlines, soft flat shading.
bust portrait only, centered subject, readable face.
solid flat background color (<hex>), no gradient, no texture, no environment.
```

**Portrait 通用结构（3:4）**
```text
same character identity: <identity anchor>.
full-body character illustration, clean linework, muted low-saturation palette.
pose + props reflect narrative role, clear silhouette, production-ready asset.
```

**Background 通用结构（9:16）**
```text
character-free environment concept art, same style family with avatar/portrait.
layered depth, readable prop storytelling, no people.
9:16 vertical composition, mobile-first readability.
```

**负面提示词最小集合（按槽位叠加）**
```text
low quality, blurry, watermark, logo, signature, text overlay,
duplicate face, deformed anatomy, oversaturated neon colors
```

---

## 6. 卡牌与结局（Image 槽位）专项规则

### 6.1 当前状态（midlife-reboot）
- 已统一为：2D 漫画线稿 + 低饱和暖色 + 粗描边。  
- 问题在于：部分 `image_prompt` 仍偏“静物场景描述”，社会议题与叙事冲突表达不足。  

### 6.2 卡牌图（Card Image）规则
- 目标：表达“一个决定瞬间”，不是静态风景。  
- 必须包含：
  1) 主体人物（或清晰人物行为痕迹）  
  2) 社会议题锚点（裁员、年龄焦虑、房贷、照护压力、再就业、体检风险等）  
  3) 2-3 个可读道具（工牌、KPI表、账单、体检单、offer 邮件、工位杂物）  
  4) 左/右选择的冲突感（观感上能看出“取舍”）  
- 构图：`1:1`，单一焦点，缩略图强可读。  

### 6.3 结局图（Ending Image）规则
- 目标：表达“收束后的情绪结论”，像章节封面。  
- 必须包含：
  1) 终局符号（舞台灯、空椅、握手、信封、晨光桌面等）  
  2) 结局类型语义（GOOD/BAD/WEIRD/LEGENDARY）  
  3) 更简洁的构图与更强的情绪对比（比卡牌更“定格”）  
- 构图：`1:1`，高辨识轮廓，低杂讯。  

### 6.4 代码执行规则（已落地）
- `PromptWorkstation` 已支持 `assetType=card|ending` 上下文。  
- `localPromptComposer` 在 `slot=image` 时：
  - 卡牌：自动注入 `category` 社会议题锚点 + 决策冲突语句  
  - 结局：自动注入 `ending.type` 情绪锚点 + 终局构图约束  
  - 负面词按 card/ending 分别加强（避免空镜、拼贴、无焦点）  

> 说明：`midlife-reboot` 已启用“每角色固定纯色 avatar 底板”策略；卡牌/结局生成逻辑已升级为叙事型语义增强。
