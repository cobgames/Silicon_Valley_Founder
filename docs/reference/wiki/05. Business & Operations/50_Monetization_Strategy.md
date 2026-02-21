# 50_Monetization_Strategy.md

**项目名称：** Project Sanctuary (避难所计划)
**文档类型：** 商业化与变现策略 (Monetization & Commercial Strategy)
**核心哲学：** 治愈系变现 (Healing Monetization) - 尊重用户，拒绝收割
**版本：** v1.0
**存储路径：** /Project_Sanctuary/Docs/05_Business_Strategy/50_Monetization_Strategy.md

---

## 1. 定价心理学分析 (Pricing Psychology)

作为一款主打“治愈”与“避难所”属性的产品，变现策略必须极其隐蔽且符合逻辑，避免破坏用户的心流状态。

### 1.1 锚定效应与诱饵设计 (The Decoy Effect)
* **Resident ($9.99) 锚定**：在订阅界面中，将 $9.99 的 Resident 等级标记为 "Most Popular"。通过对比 $3.99 (权益较少) 和 $19.99 (价格跨度大)，引导 70% 的付费用户流向中位区间，建立稳定的现金流。
* **Sparks 包装策略**：在购买代币时，不直接显示“购买 100 能量”，而是使用“点亮 100 颗火花”。将消费行为包装成一种对“避难所”的共建行为。

### 1.2 互惠原理 (The Reciprocity Principle)
* **先得后付**：新用户进入后赠送 3 次免费的高清 AI 生图体验。当用户体验到极致的 3D 粘土视觉反馈后，再引入 Sparks 消耗逻辑，此时用户的付费意愿将比强制付费高出 45%。
* **低额“破冰”**：设置 $0.99 的“新手欢迎礼包”（包含 200 ✨ 和 1 张保底 R 级贴纸），利用极低门槛打破用户的首次支付心理障碍。

### 1.3 损失厌恶 (Loss Aversion)
* **限时打折包**：当用户在 Gacha 商店中连续 30 次未出 SSR 时，弹出限时的“好运补给包”。利用用户“不甘心”和“即将达成”的心理，通过低价补给促成转化。

---

## 2. 促销活动规划 (Promotion & Event Planning)

活动应与季节情绪紧密挂钩，将营销包装成“节日庆典”。

### 2.1 首充优惠：The First Spark (第一抹火花)
* **内容**：首充任意档位，双倍返还 Sparks。
* **仪式感**：支付完成后，用户会收到一张 3D 粘土材质的“终身荣誉捐赠证书”，可展示在 Space 看板的徽章区域。

### 2.2 季节性限定活动：Seasonal Bloom (赛季盛放)
* **春季 [Botanical] 活动**：限时推出“樱花色”粘土贴纸。只能通过特定时段的 Gacha 获得，增加资产的稀缺性。
* **冬季 [Stellar] 观星节**：开启“星空许愿”模块。用户投递 50 ✨ 许愿，次日必得一枚特定主题贴纸。

### 2.3 联动活动：The Artist Collab (匠人联动)
* **逻辑**：邀请知名 3D 艺术家合作，推出联名款贴纸（SSR 级）。
* **模式**：限时 7 天售卖。收入的部分比例捐赠给真实世界的心理健康公益组织，提升品牌社会价值。

---

## 3. 混合变现漏斗 (Hybrid Monetization Funnel)

本项目采用 IAA (广告) + IAP (内购) + Subscription (订阅) 的平衡模型。

### 3.1 漏斗各层级转化目标
* **Level 1: F2P (免费层)**
    * 行为：观看激励视频获得 Sparks。
    * 目标：通过活跃度换取系统运行成本。
* **Level 2: One-time Buyers (单次付费层)**
    * 行为：购买 $0.99 或 $4.99 的代币包。
    * 目标：将广告用户转化为付费用户。
* **Level 3: Subscribers (订阅层)**
    * 行为：订阅 Resident / Architect。
    * 目标：建立 12 个月以上的 LTV 长期价值。

---

## 4. 区域定价差异化策略 (Regional Pricing)

针对不同购买力的市场进行价格锚定调整。

### 4.1 肯尼亚等新兴市场 (Emerging Markets)
* **策略**：降低入门门槛，支持 M-Pesa 等本地支付。
* **定价**：Wanderer 等级调整为 400 KES (约 $3) 左右，侧重于通过激励视频广告（eCPM 优化）获取利润。

### 4.2 欧洲与中国市场 (Mature Markets)
* **策略**：强调“独特身份”与“高画质特权”。
* **定价**：维持 $9.99 / $19.99 档位。侧重于出售 Architect 等级的尊贵感与 AI 生图的高级权限。

---

## 5. 商业化数据监控 KPI (Monetization KPI)

* **ARPU (每用户平均收入)**：监控总体收入水平。
* **Conversion Rate (付费转化率)**：重点关注从 `Explore` 生图到 `Supply` 购买的转化。
* **Subscription Churn (订阅流失率)**：监控 Architect 用户在完成全系列收集后的续订情况。
* **AI Cost/Revenue Ratio (AI 成本营收比)**：确保生图消耗的 Sparks 对应的收入能覆盖 API 调用成本的 3 倍以上。

---

## 6. 待办事项 (To-Do)
- [ ] 配合 `31_API_Endpoints.md` 完成 Apple/Google Pay 的支付回调逻辑联调。
- [ ] 制作 Season 1 的“首充特惠”3D 视觉素材。
- [ ] 针对肯尼亚市场进行本地支付 SDK (如 Flutterwave/M-Pesa) 的接入可行性评估。
