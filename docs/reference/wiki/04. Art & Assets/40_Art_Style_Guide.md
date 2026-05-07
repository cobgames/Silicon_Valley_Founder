# 40_Art_Style_Guide.md

**项目名称：** Project Sanctuary (避难所计划)
**文档类型：** 美术风格指南 (Art Style Guide)
**核心视觉：** Cozy Minimalism / 3D Clay Tactility
**版本：** v1.0
**存储路径：** /Project_Sanctuary/Docs/04_Art_Assets/40_Art_Style_Guide.md

---

## 1. 核心视觉定义: Cozy Minimalism

### 1.1 风格理念

"Cozy Minimalism" (治愈系极简主义) 是本项目的视觉灵魂。它结合了北欧极简的构图与手工粘土的温暖触感。

- **减法原则**：UI 界面保持绝对克制，减少不必要的装饰线条，留白率保持在 40% 以上。
- **温度原则**：所有视觉对象必须呈现“非工业化”的质感。避免生硬的几何图形，拥抱圆润、微瑕、具有物理温度的形态。

### 1.2 视觉支柱

- **触感 (Tactility)**：用户应当能通过视觉“感受到”物体的软硬与纹理。
- **光影 (Atmosphere)**：模拟柔和的室内自然光，使用软阴影 (Soft Shadows) 营造深度感。
- **微距感 (Macro Look)**：画面具有类似移轴摄影的景深效果，使数字资产看起来像桌面上的精美微缩模型。

---

## 2. 色板规范 (Color Palette)

色彩旨在降低大脑的视觉疲劳，提升“心理舒适度”。

### 2.1 品牌主基色 (Core Neutrals)

- **Sanctuary Cream (#FDF8F5)**: 页面主背景色。模仿未涂层的高级纸张质感，比纯白更温暖。
- **Clay Grey (#E5E0DD)**: 次要容器色。模拟潮湿粘土的自然灰色，用于阴影和深度区分。

### 2.3 情感强调色 (Emotional Accents)

- **Sage Green (#A8B5A2)**: 代表“成长与治愈”。用于 [Botanical Whispers] 系列及确认按钮。
- **Dusky Rose (#D99C8C)**: 代表“温暖与爱意”。用于 [Midnight Glow] 系列及社交通知。
- **Terracotta (#B56B58)**: 代表“土地与稳固”。用于 [Artisan's Heart] 系列。
- **Midnight Blue (#4A4E69)**: 代表“深度与思考”。用于文字主色及 [Stellar Maps] 强调色。

---

## 3. 字体规范 (Typography)

字体选择必须兼顾“亲和力”与“跨端可读性”。

### 3.1 标题字体 (Display Font)

- **推荐字体**: _Quicksand (Bold)_ 或 _Fredoka One_.
- **特征**: 圆润、无衬线、具有卡通但高级的质感。
- **应用场景**: 模块标题、成就称号、巨大的 Sparks 数值。

### 3.2 正文字体 (Body Font)

- **推荐字体**: _Inter_ 或 _Nunito_.
- **特征**: 极高的可读性，在小屏幕 H5 环境下依然清晰。
- **应用场景**: 叙事隐喻文案、系统描述、UI 按钮文本。

---

## 4. 3D 资产制作标准 (3D Asset Standards)

### 4.1 粘土材质细节

- **指纹瑕疵 (Fingerprints)**：在高稀有度贴纸的法线贴图 (Normal Map) 中加入轻微的指纹按压痕迹，模拟手工捏造感。
- **倒角 (Beveling)**：严禁出现 90 度直角。所有边缘必须进行大半径圆角处理，赋予物体“Q 弹”的视觉反馈。

### 4.2 渲染策略

- **环境光遮蔽 (AO)**：增强物体接触面的阴影，提升“存在感”。
- **次表面散射 (SSS)**：对于植物、液体、梦境气泡，必须开启 SSS 效果，呈现出通透、温润的质感。

---

## 5. UI 视觉语言 (UI Visual Language)

- **圆角率 (Corner Radius)**: 全局容器统一使用 `24px` - `32px` 的大圆角。
- **层级影深 (Shadows)**:
  - _Level 1 (静止)_: `0 4px 12px rgba(0,0,0,0.05)`
  - _Level 2 (悬浮)_: `0 12px 24px rgba(0,0,0,0.1)`
- **模糊效果 (Backdrop Blur)**: 二级浮窗统一使用 `blur(15px)`，模拟磨砂玻璃或半透明塑料质感。

---

## 6. 待办事项 (To-Do)

- [ ] 导出 Figma 样式库并同步至 Supabase 前端项目。
- [ ] 为 S1 的 6 个卡包分别制定一套“子色板”。
- [ ] 制作 3 组典型的“Cozy Minimalism”界面 Mockup 用于品牌宣发。
