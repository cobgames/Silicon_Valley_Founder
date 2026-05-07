# 20_UX_Flowchart.md

**项目名称：** Project Sanctuary (避难所计划)
**文档类型：** UX 交互设计 (User Experience Design)
**所属模块：** Global UX Flowchart & User Journey (全局交互流程图)
**版本：** v1.0
**存储路径：** /Project_Sanctuary/Docs/02_UI_UX_Design/20_UX_Flowchart.md

---

## 1. 全局架构视图 (Global Architecture)

项目采用 **"Bottom Navigation Hub" (底部导航中心)** 架构，确保用户在任何位置都能一键回退到四大核心模块。

### 1.1 核心路由流程图 (Mermaid)

```mermaid
graph LR
    Start((启动页)) --> Explore[探索: AI梦境]

    subgraph Core_Nav[核心底部导航]
        Explore <--> Supply[补给: 商店/抽卡]
        Supply <--> Space[空间: 创作者看板]
        Space <--> Lounge[广场: 社交/流媒体]
        Lounge <--> Explore
    end

    Explore --> Gen_Ritual{内容探索/流式浏览}
    Supply --> Gacha_Ritual{开箱仪式}
    Supply --> Inventory[背包/回收]
    Lounge --> Gift_Sticker[赠送贴纸]

    2. 核心用户路径拆解 (Key User Journeys)
2.1 每日治愈路径 (The Daily Healing Path)
这是用户最基础的每日活跃流程。

启动：展示 3D 粘土 Logo 动画，进入 Explore。

浏览：在 Explore 中进行网格/流式浏览，选择感兴趣的故事或项目入口。

互动：需要创作时进入 Dream 模块进行草稿编辑（当前为 UI 原型）。

结束/跳转：通过底部导航进入 Lounge 查看内容流与互动。

2.2 资产扩张路径 (The Collector Path)
这是驱动 IAP 转化和长期收集的流程。

准备：进入 Supply 模块。

充能：若 Sparks 不足，进入 Energy Bar (能量吧台) 增加 Sparks。

选购：选择卡包并触发 The Ritual (开箱仪式)。

反馈：展示新获得的贴纸。

管理：进入背包进行筛选或回收，重复卡可在回收流程中转换为 Sparks。

2.3 深度社交路径 (The Social & Gifting Path)
这是建立社区认同感的流程。

发现：在 Lounge 瀑布流中看到心仪的作品。

互动：复制生成风格参数或赠送贴纸表达共鸣。

3. 全局交互规范 (Global Interaction Standards)
3.1 导航栏逻辑 (Navigation Bar)
常驻显示：底部导航栏在四大一级页面常驻。

动效反馈：点击图标时，图标产生缩放（Squish）动效，模拟粘土被按压的感觉。

层级管理：从二级页面（如抽卡结果页、生图等待页）回退时，统一使用“向下切出”或“左侧滑出”的转场，保持层级感。

3.2 确认与警告 (Dialogues)
非侵入式弹窗：所有的二次确认（如分解贴纸、购买确认）均采用中心弹出的 3D 浮层，不跳转页面。

成功提示 (Toast)：资产到账、领取成功等提示以“漂浮的气泡”形式从屏幕底部升起并逐渐消失。

4. 异常流程处理 (Edge Cases)
网络断开：

表现：显示 3D 粘土化的“断线电缆”插画。

操作：提供“重试”按钮，保留本地未提交的生图 Prompt 文本。

资源不足 (Out of Sparks)：

表现：点击消耗按钮时，按钮产生“震动变红”反馈。

引导：弹出快捷导航窗口，提供“看广告获取”或“去商店购买”两个直达入口。

首次加载 (First-time Load)：

引导：由一个可爱的 3D 粘土向导（NPC）引导用户完成第一次 AI 生图和第一次开箱，完成后赠送新手礼包。

5. 待办事项 (To-Do)
[ ] 开发阶段：在前端路由层配置 Framer Motion 的 AnimatePresence 实现无缝转场。

[ ] UX 阶段：针对非洲等网络环境较差地区，设计“离线查看背包”功能的本地缓存策略。

[ ] UE 阶段：录制所有导航跳转的“物理撞击”音效。
```
