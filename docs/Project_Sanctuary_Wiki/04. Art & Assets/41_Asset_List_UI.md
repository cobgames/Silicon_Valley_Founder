# 41_Asset_List_UI.md

**项目名称：** Project Sanctuary (避难所计划)
**文档类型：** UI 资产清单与控件规范 (UI Assets & Controls List)
**核心视觉：** Cozy Minimalism / Tactile 3D Buttons
**版本：** v1.0
**存储路径：** /Project_Sanctuary/Docs/04_Art_Assets/41_Asset_List_UI.md

---

## 1. 全局导航图标 (Global Navigation Icons)

这些图标位于底部导航栏，是用户最高频的交互触点。采用 SVG 路径配合 3D 渲染的 PNG 叠加态。

* **Explore (探索)**：一个带有厚度的圆润望远镜，镜片处有微弱光晕。
* **Supply (补给)**：一个粘土捏制的补给小推车。
* **Space (空间)**：一个带有折线图的粘土看板/数据面板图标。
* **Lounge (广场)**：两个交织在一起的粘土气泡。

---

## 2. 功能性图标清单 (Functional Icons)

所有图标分为“静态态”与“激活态（Active/Pressed）”。

### 2.1 基础动作 (Action Icons)
* **Echo (情绪共鸣/点赞)**：一个心形粘土块。激活时从红色变为带有金色边缘的发光态。
* **Share (分享)**：一只纸飞机的侧影，具有物理厚度感。
* **Recycle (回收)**：两个循环箭头的弧线，线条呈现半透明粘土质感。
* **Gift (赠送)**：一个系着蝴蝶结的微型正方体礼盒。
* **Edit (编辑)**：一只斜插在粘土块里的羽毛笔。

### 2.2 状态与数值 (Status Icons)
* **Sparks (火花/代币)**：六角星芒状的金色粒子，边缘模糊（Glow）。
* **Membership Status (会员标志)**：
    * **Wanderer**: 铜质指南针图标。
    * **Resident**: 铂金质感的小钥匙图标。
    * **Architect**: 黑金镭射质感的蓝图卷轴图标。
* **Lock (锁定)**：一个圆润的挂锁，锁梁部分有明显的金属反光。

---

## 3. 按钮样式规范 (Button Styles)

按钮是交互体感的灵魂，必须体现“回弹”与“厚度”。

### 3.1 Primary Button (主行动按钮)
* **应用场景**：编织梦境、确认抽卡、购买会员。
* **视觉特征**：深色背景（如 Midnight Blue），带有 4px 的底部投影以模拟厚度。
* **交互动效**：点击时 `translateY(2px)`，阴影收缩，模拟物理按压。

### 3.2 Secondary Button (次要按钮)
* **应用场景**：取消、返回、查看详情。
* **视觉特征**：浅灰色 (#E5E0DD) 或半透明磨砂质感，细边框。

### 3.3 Special: AI Generate Button (生图按钮)
* **视觉特征**：渐变色背景（Sage Green 到 Dusky Rose），表面带有流动的粒子动画。
* **交互反馈**：长按时按钮会像呼吸一样膨胀。

---

## 4. 通用控件列表 (Common UI Controls)

### 4.1 3D 模态框 (Tactile Modals)
* **外形**：巨大圆角（32px），背景为 `Sanctuary Cream`，带有深色外发光。
* **转场**：从屏幕中心“噗”地弹出（Spring 动画）。

### 4.2 粘土滑块 (Clay Sliders)
* **应用场景**：调节 AI 生图的参数强度、调节音量。
* **设计**：轨道是凹陷的粘土槽，滑块是一个圆滚滚的粘土球。

### 4.3 标签组件 (Tags)
* **设计**：圆角矩形，背景色根据 Mood 自动切换，字体颜色保持高对比度。

---

## 5. 导出与技术规范 (Export Specs)

* **Icons**: 
    * 基础矢量：导出为 `.svg`。
    * 3D 效果层：导出为 512x512 的透明 `.png` 或 `.webp`。
* **Buttons**: 使用 CSS 代码实现动态阴影与形变，减少切图依赖。
* **命名规则**: 按照 `ui_[type]_[name]_[state].png` 命名（如 `ui_icon_spark_active.png`）。

---

## 6. 待办事项 (To-Do)
- [ ] 导出 20 个核心功能图标的 SVG 路径存入 `/assets/ui/svg/`。
- [ ] 在 Framer Motion 中配置主按钮的 `whileTap` 物理反馈参数。
- [ ] 为不同分辨率的设备（iOS/Android）准备 @2x 和 @3x 的高清切图包。
