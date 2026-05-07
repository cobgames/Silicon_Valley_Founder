# 32_AI_Pipeline_Config.md

**项目名称：** Project Sanctuary (避难所计划)
**文档类型：** AI 管线接入与提示词工程配置 (AI Pipeline & Prompt Engineering)
**核心技术：** Google Gemini (文本/逻辑层) + Midjourney/Stable Diffusion (图像/视觉层)
**版本：** v1.0
**存储路径：** /Project_Sanctuary/Docs/03_Technical_Specs/32_AI_Pipeline_Config.md

---

## 1. AI 协作架构 (AI Collaboration Architecture)

本项目采用“逻辑编织者 + 视觉实现者”的双模型管线方案，确保用户输入的低质量关键词能转化为高质量、符合品牌美学的 3D 粘土梦境。

- **Google Gemini (The Weaver)**: 负责理解用户输入的非结构化词汇，将其扩展为富有诗意的中文隐喻（用于前端叙事）和精确的英文绘画 Prompt（用于生成引擎）。
- **Midjourney / SDXL (The Painter)**: 负责执行图像生成。通过预设的“风格锚点”参数，强制输出 3D 粘土治愈风格。

---

## 2. Google Gemini 提示词工程 (Textual Engineering)

### 2.1 系统角色定义 (System Instruction)

> 你是 Project Sanctuary 的“梦境编织师”。你拥有治愈人心的灵魂和极高的审美。当用户输入碎片的关键词时，你需要将其转化为一段富有哲理、温暖的中文隐喻，并编写一段适合 3D 渲染器的英文绘画描述词。

### 2.2 Prompt 模板 (Prompt Template)

系统向 Gemini 发送的完整 Payload 结构：

```text
[CONTEXT]:
Project Style: 3D Clay, Healing, Cozy, Soft Lighting.
Current Mood: {{user_selected_mood}}

[USER INPUT]:
{{user_keywords}}

[OUTPUT FORMAT (JSON)]:
{
  "metaphor_cn": "不超过30字的中文治愈文案",
  "visual_description_en": "Detailed English image prompt focusing on objects and atmosphere",
  "color_palette": ["hex_code_1", "hex_code_2"],
  "atmosphere_intensity": 1-10
}

2.3 Gemini 参数预设 (Parameters)
Model: gemini-1.5-flash (兼顾低延迟与理解力)

Temperature: 0.8 (提升隐喻文案的文学性与灵动感)

Top_P: 0.95

Safety Settings: HATE_SPEECH: BLOCK_LOW, HARASSMENT: BLOCK_LOW, SEXUALLY_EXPLICIT: BLOCK_ONLY_HIGH.

3. 图像生成配置 (Visual Generation - Midjourney)
为了保证视觉资产的绝对统一，Midjourney 的调用将强制附加特定的参数后缀。

3.1 风格锚点 (The "Cozy Clay" Anchor)
任何发往绘画模型的 Prompt 必须强制合并以下后缀：

... in the style of cozy 3D clay, miniature world, soft tactile surfaces, ambient occlusion, studio lighting with soft shadows, pastel color tones, Octane Render, 8k, highly detailed --ar 9:16 --v 6.0 --stylize 250

3.2 参数定义 (MJ Parameters)
Aspect Ratio (--ar): 9:16 (适配移动端全屏展示)。

Version (--v): 6.0 (保证对物体材质的精准控制)。

Stylize (--s): 250 (平衡 AI 的艺术发挥与用户输入的一致性)。

Chaos (--c): 10 (保持画面的稳定性，避免构图过于诡异)。

4. 自动化管线流程 (The Pipeline Flow)
4.1 核心流程步骤图 (Mermaid)
graph LR
    A[用户输入: 咖啡/雨天] --> B[Gemini 1.5 Flash]
    B --> C{JSON 输出}
    C -->|metaphor_cn| D[前端展示: 治愈文案]
    C -->|visual_description_en| E[MJ API / SDXL]
    E --> F[合并风格锚点]
    F --> G[生成 3D 粘土图]
    G --> H[Supabase Storage]
    H --> I[用户内容流呈现 (Explore/Lounge)]

4.2 负面提示词库 (Global Negative Prompts)
系统默认排除以下元素以防止风格崩坏：

2D, flat design, sketch, photo, realistic, human, face, creepy, messy, dark, sharp, low quality, grainy, blurry, neon, text, watermark.

5. 性能与成本优化 (Optimization)
5.1 缓存机制 (Prompt Caching)
逻辑：针对高频重复的关键词组合（如“猫、月亮”），系统在 Redis 中缓存生成的图片地址，缓存有效期 24 小时。

目的：减少 API 调用成本，实现“秒开”体验。

5.2 降级方案 (Graceful Degradation)
若 MJ API 响应超过 20 秒，系统自动回退至 Stable Diffusion (Lightning) 节点进行快速生成。

若所有生图节点失效，系统从本地 pre_generated_library 中随机推送一张符合 Mood 标签的精选图。

6. 待办事项 (To-Do)
[ ] 在 Google AI Studio 中完成 100 组“中转英”测试，微调 Gemini 的文学性。

[ ] 导出 Midjourney 的专用参数文件存入 /configs/mj_config.json。

[ ] 在 30_Database_Schema.md 中增加 ai_usage_log 表，监控 Token 消耗与成本。
```
