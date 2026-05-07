# 01_Game_Loop_Diagram.md

**项目名称：** Project Sanctuary
**文档类型：** 核心循环设计 (Core Game Loop)
**版本：** v1.0
**存储路径：** /Project_Sanctuary/Docs/00_General/01_Game_Loop_Diagram.md

---

## 1. 核心循环总览 (The Grand Loop)

项目遵循“资源获取 -> 情感消耗 -> 资产沉淀 -> 社交反馈”的四大阶段。

### 1.1 逻辑流程图 (Mermaid)

```mermaid
graph TD
    %% 阶段一：资源获取
    A[用户入场/登录] --> B{获取 Sparks 能量}
    B -->|法币购买| B1[Membership / Energy Packs]
    B -->|时间交换| B2[IAA 激励广告]
    B -->|每日赠送| B3[Daily Log-in]

    %% 阶段二：核心行为
    B1 & B2 & B3 --> C[消耗 Sparks]
    C --> D[Explore: AI 生图/交互]
    C --> E[Supply: 盲盒抽卡]

    %% 阶段三：资产产出
    D --> F[产出: 个人梦境故事]
    E --> G[产出: 贴纸资产]

    %% 阶段四：沉淀与反馈
    F & G --> H[Space: 创作者看板/项目管理]
    H --> I[Lounge: 社交展示与点赞]
    I --> J[获得情感满足/成就感]

    %% 循环闭合
    G -->|重复/多余资产| K[Recycle: 资源分解]
    K --> B
    J --> A

    2. 三层循环架构拆解 (Three-Layer Loop)
2.1 核心微循环 (The Micro Loop: 5-10分钟)
这是用户每次打开 App 都会经历的行为。

动作：领取/购买少量 Sparks -> 进入 Explore 模块进行一次 AI 交互或生图。

反馈：获得视觉上的治愈（AI 生成的精美插图）与简短的情感叙事。

目标：提供即时的多巴胺释放与压力缓解。

2.2 经济中循环 (The Economy Loop: 24小时-7天)
这是驱动用户持续回流的动力。

动作：累积每日领取的 Sparks -> 前往 Supply 商店进行“十连抽”或购买“主题卡包”。

反馈：获得不同稀有度的贴纸（N/R/SR/SSR/SP）。

决策：保留稀有卡片，将重复的低级卡片进行 Recycle (分解)，返还 Sparks 以准备下一次抽卡。

目标：通过随机性（Gacha）和资产收集欲，建立长期留存。

2.3 社交长循环 (The Social Loop: 每个赛季/30天+)
这是建立品牌忠诚度和社区粘性的关键。

动作：在 Space 查看作品数据与项目进展 -> 在 Lounge 互动或赠送贴纸。

反馈：获得他人的点赞、关注，以及集齐赛季图鉴（Collection）后的专属头衔/背景奖励。

目标：将个人资产转化为社交资本，建立“审美认同圈”。

3. 关键转化节点 (Conversion Points)
从 Ads 到 Sparks：为免费玩家提供基础动力，通过“激励视频”确保其能够参与核心循环。

从 Sparks 到 Stickers：通过“撕开包装袋”的拟物交互（UE），将数值消耗转化为“资产获得感”。

从 Stickers 到 Lounge/Gifting：将贴纸作为社交互动资产，完成从“物品”到“关系”的转化。

4. 异常处理与干预 (Intervention)
资源枯竭：当用户 Sparks 为 0 且不愿付费时，系统通过“每日低保”和“分享奖励”将用户拉回循环。

收集倦怠：当用户重复率过高时，通过“赛季更新 (New Pack)”和“限时兑换活动”注入新鲜感，打破僵局。

5. 制作人自检项 (Checklist)
[ ] 闭环校验：是否存在只产出不消耗，或只消耗无产出的死胡同？

[ ] 情感校验：每一个环节的视觉和音效是否符合 00_Project_Bible.md 中的“治愈”定义？

[ ] 数值校验：Sparks 的回收率是否能支撑用户在不付费的情况下保持最低限度的活跃？
```
