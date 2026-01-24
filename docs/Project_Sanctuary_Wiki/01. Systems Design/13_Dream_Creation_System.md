# 13_Dream_Creation_System.md

**项目名称：** Project Sanctuary (避难所计划)
**文档类型：** 系统设计文档 (Systems Design)
**所属模块：** Dream Creation & AI Explore (梦境生成与 AI 探索)
**版本：** v1.0
**存储路径：** /Project_Sanctuary/Docs/01_Systems_Design/13_Dream_Creation_System.md

---

## 1. 系统概述 (System Overview)

### 1.1 系统定位
梦境生成系统位于 App 的核心入口“Explore”模块。用户消耗极少量的 Sparks，通过输入简单的词汇或选择预设的情绪，由系统后台调用大模型（如 Stable Diffusion / Midjourney API）生成符合本项目统一美学（Cozy 3D Clay）的插画内容。

### 1.2 核心目标
* **低门槛创作**：用户无需学习复杂的 Prompt 工程，只需输入“猫、月亮、咖啡”，即可获得大师级作品。
* **视觉统一性**：无论用户输入什么，输出结果必须严格符合 3D 粘土治愈风格，严防风格崩坏。
* **过程治愈化**：将漫长的 AI 生成等待时间转化为一种“仪式感”的 UE 体验。

---

## 2. Prompt 拼接逻辑 (Prompt Engineering Architecture)

系统采用“四层三段式”拼接法，确保生成结果的稳定与高质量。用户输入的关键词仅作为“核心变量”。

### 2.1 基础风格层 (The Style Foundation - 系统隐藏)
* **核心内容**：定义 3D 粘土、柔和光影、拟物材质。
* **关键描述词**：`Masterpiece, best quality, cozy 3D clay style, soft clay textures, tilt-shift photography, miniature world, soft studio lighting, ambient occlusion, octan render, high detail, pastel color palette.`

### 2.2 用户意图层 (The User Intent - 动态输入)
* **输入来源**：用户手动输入的文本，或从预设词库中点选的主语。
* **拼接逻辑**：系统会自动对用户输入的简单词汇进行“叙事化修饰”。
    * 例：用户输入“猫”，系统转化为 `A chubby cute clay cat, sitting comfortably.`

### 2.3 环境氛围层 (The Atmosphere Modifier - 随机/选择)
* **控制变量**：根据用户选择的“情绪（Mood）”或系统随机分配的季节、时间段。
* **预设配置**：
    * **Midnight Glow**: `Deep blue night background, glowing star dust, soft moonlight reflection.`
    * **Rainy Day**: `Reflective puddles, translucent raindrops, cozy indoor atmosphere behind glass.`
    * **Warm Garden**: `Sunlight filtering through leaves, tiny floating pollen, lush greenery.`

### 2.4 负面提示层 (Negative Prompt - 系统锁定)
* **作用**：排除非本项目风格的元素。
* **内容**：`2D, flat design, sketch, realistic photography, human, scary, dark, messy, sharp edges, low resolution, distorted textures, neon colors.`

---

## 3. 生图仪式感：UE 等待表现 (The Ritual of Waiting)

由于 AI 生成通常需要 5-15 秒，我们设计了“梦境编织”交互，消除焦虑，增加趣味。

### 3.1 视觉表现：编织进行时 (Visuals)
* **背景展示**：屏幕中央出现一个巨大的、半透明的“光之球”或“梦境织机”。
* **物理动画**：
    * 几只粘土捏成的小手（或光束）在屏幕四周忙碌，不断向中心“抛掷”彩色的粘土块。
    * 粘土块在中心碰撞、融合、塑形，形状在不断变幻（模拟 AI 降噪过程）。
* **进度感知**：随着百分比增加，中心的物体轮廓越来越清晰。

### 3.2 触觉与听觉反馈 (Haptics & Audio)
* **音效**：播放极其轻柔的 ASMR 音效，如揉搓粘土的“滋滋”声、轻微的碰撞声、气泡破碎声。
* **震动**：随着生成的关键阶段（25%, 50%, 75%, 100%），手机发出节奏感极强的短促震动（Haptic Tick）。

### 3.3 互动机制：收集光点
* **玩法**：在等待期间，用户可以点击屏幕上随机浮现的“灵感光点”。
* **反馈**：点击后光点炸裂，并在卡面背景上增加一些装饰性粒子（不影响最终出图，但提供操控感）。

---

## 4. 产出展示与交互 (Output & Interaction)

### 4.1 揭幕时刻 (The Reveal)
* 生成完成后，光球炸裂，最终图像伴随白光平滑弹出。
* 图像背景会根据画面主色调自动生成一层动态的毛玻璃投影。

### 4.2 收藏动作
* **Save to Draft/Local**：用户点击收藏，系统将图像保存为草稿或本地资源（当前版本不写入 Space）。
* **Mint as Sticker**：(付费特权) 用户可以将自己生成的图片“封装”成一张独有的、不可交易的数字贴纸。

---

## 5. 经济与限制 (System Constraints)

* **Sparks 消耗**：
    * 普通生成（512x512）：2 ✨ (旨在鼓励高频尝试)。
    * 高级生成（1024x1024 + 细节增强）：10 ✨ (Resident 会员免费)。
* **生图上限**：
    * 普通用户：同时只能进行 1 个生图任务。
    * Architect 会员：可同时进行 3 个生图任务。

---

## 6. 待办事项 (To-Do)
- [ ] 调试 Stable Diffusion 的 LoRA 模型，确保 3D 粘土风格的一致性。
- [ ] 录制 5 组不同材质的 ASMR 等待音效。
- [ ] 设计 3 组针对不同“情绪”的背景 Prompt 模板。
