# 14_Social_Interaction_System.md

**项目名称：** Project Sanctuary (避难所计划)
**文档类型：** 系统设计文档 (Systems Design)
**所属模块：** Social Interaction & Lounge (社交交互与广场系统)
**版本：** v1.0
**存储路径：** /Project_Sanctuary/Docs/01_Systems_Design/14_Social_Interaction_System.md

---

## 1. 社交哲学 (Social Philosophy)

> 说明：当前版本社交交互主要发生在 Lounge，支持贴纸赠送与风格复制；Space 为创作者看板。以下为完整设计规划，部分功能未实现。

### 1.1 无压力社交 (Pressure-Free)
* 拒绝即时通讯（IM），拒绝任何形式的文字输入。
* 所有的表达均通过“贴纸”和“拟物化反馈”完成。
* 消除“社交负担”，让用户在这里感到安全，无需担心言语冲突。

### 1.2 审美驱动 (Aesthetic-Driven)
* 社交的核心动力来自于对彼此作品/内容审美风格的认可。
* 点赞与关注不是为了数据竞赛，而是为了建立“审美群落”。

---

## 2. 纯贴纸社交规则 (Pure Sticker Social Rules)

### 2.1 留言板交互 (The Message Board)
* 用户可以在他人的 Lounge 帖子上“贴上”一张贴纸。
* 规则：当前实现不消耗 Sparks，后续可引入象征性成本。
* 视觉：贴纸会以 3D 悬浮形式出现在作品卡片上，点击可查看发送者头像。

### 2.2 情绪共鸣 (The Echoes)
* 针对他人的 AI 梦境（Explore 作品），提供 6 种预设的“情绪图标”进行点击反馈：
    * 🕊️ 宁静 (Peaceful)
    * ✨ 梦幻 (Dreamy)
    * ☕ 温暖 (Warm)
    * 🌧️ 忧郁 (Blue)
    * 🌿 治愈 (Healing)
    * 🌌 震撼 (Awe)

---

## 3. 贴纸送礼流程 (The Ritual of Gifting)

送礼不是单纯的数据转移，而是一个具有仪式感的交互过程。

### 3.1 赠送逻辑
* **资格限制**：当前实现不限制稀有度等级。
* **唯一性**：当前实现仅为前端展示，不扣除库存；后续可改为真实库存扣减。

### 3.2 送礼仪式感 (The UE Flow)
* **打包 (Packing)**：用户选择贴纸后，系统出现一个 3D 纸盒，用户手动拉动丝带完成“打包”。
* **寄出 (Sending)**：纸盒化作一只纸飞机或一团极光消失在屏幕边缘。
* **签收 (Receiving)**：接收方登录时，屏幕中心出现 3D 礼盒。用户点击盖子，伴随“啵”的一声，贴纸伴随彩色碎屑飞出。

---

## 4. 点赞与关注机制 (Engagement Mechanics)

### 4.1 关注 (Follow)
* 关注某人后，其更新的内容将优先出现在你的 Lounge 信息流中。
* 称号互动：被关注者达到一定数量，可解锁“Light House (灯塔)”等徽章展示（规划项）。

### 4.2 收藏 (Collect / Like)
* 点击爱心后，该作品会被收纳进用户的“灵感库 (Inspiration Gallery)”，不占用手机存储。

---

## 5. Lounge 信息流算法 (The Lounge Algorithm)

为了保证信息流的治愈感和新鲜度，我们使用**“情感热度算法”**而非纯粹的点击率算法。

### 5.1 排序公式 (Ranking Formula)
信息流权重 $W$ 的计算模型如下：

$$W = (S \times 0.4) + (E \times 0.3) + \frac{1}{(T + 1)^k}$$

* **$S$ (Style Score)**：基于作品使用的贴纸稀有度总分。
* **$E$ (Echoes Rate)**：近期获得情绪共鸣反馈的密度。
* **$T$ (Time Decay)**：时间衰减因子，确保新作品能获得曝光。
* **$k$**：调节参数，通常取 $1.2$，用于控制旧内容的沉寂速度。

### 5.2 发现机制 (Discovery Logic)
* **80% 熟人/相似审美**：根据用户已收藏贴纸的系列标签，推送同风格的内容。
* **20% 惊喜偶遇**：随机推送跨系列、跨地域的优秀 SSR 作品，打破信息茧房。

---

## 6. 技术与安全规范 (Technical & Safety)

* **内容过滤**：虽然禁止文字，但系统仍需通过 AI 视觉审核过滤用户自定义生成（Explore）中的违规图像。
* **反骚扰机制**：用户可一键开启“隐身模式”，此时其内容将不再出现在 Lounge 信息流中。
* **礼品记录**：后台建立完整的 `gift_transaction_log`，防止利用赠送功能进行非法交易或洗钱。

---

## 7. 待办事项 (To-Do)
- [ ] 设计 6 种“情绪共鸣”图标的 3D 动效。
- [ ] 在 `30_Database_Schema.md` 中增加 `social_relationships` 和 `gift_logs` 表。
- [ ] 针对 Lounge 的瀑布流布局进行性能优化（H5 端懒加载方案）。
