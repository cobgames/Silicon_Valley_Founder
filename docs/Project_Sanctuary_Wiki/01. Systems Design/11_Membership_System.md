# 11_Membership_System.md

**项目名称：** Project Sanctuary
**文档类型：** 系统设计文档 (Systems Design)
**所属模块：** Membership (会员订阅体系)
**版本：** v1.0
**存储路径：** /Project_Sanctuary/Docs/01_Systems_Design/11_Membership_System.md

---

## 1. 概述 (System Overview)

### 1.1 设计目标
* **商业化目标**：建立稳定的订阅制现金流（Recurring Revenue），提高用户的 LTV（生命周期价值）。
* **用户体验目标**：通过分层权益，让不同付费能力的玩家都能找到适合自己的定位，消除“强迫付费”的抵触感。
* **情感链接**：将会员身份化、社区化，让“Architect”等称号成为社交名片。

### 1.2 核心机制
* **周期**：所有会员均为月度订阅（Monthly Subscription）。
* **权益领取**：代币（Sparks）奖励需每日登录领取（Daily Login），未登录不予补发，以此提升 DAU。
* **身份继承**：高级别会员自动包含低级别会员的所有基础权益（如去广告）。

---

## 2. 会员等级与权益 (Tier Details)

### 2.1 等级一：Wanderer (旅人)
* **核心定位**：入门级体验，消除基础体验障碍。
* **定价**：$3.99 / 月。
* **每日权益**：
    * 每日领取 30 ✨ Sparks。
* **特权权益**：
    * **No-Ads**：完全移除 App 内所有插屏与激励视频广告。
    * **Wanderer Badge**：个人主页显示铜质徽章。
* **视觉描述 (Art Direction)**：
    * 材质：做旧的红铜（Aged Copper）。
    * 风格：复古借书证或邮戳纹理，带有粗糙的粘土边缘。

### 2.2 等级二：Resident (居民)
* **核心定位**：核心付费点，主打性价比，满足高频生图需求。
* **定价**：$9.99 / 月 (标记为 "BEST VALUE")。
* **每日权益**：
    * 每日领取 100 ✨ Sparks。
* **特权权益**：
    * **4K Ultra HD**：解锁 AI 生图的 4K 高清渲染选项。
    * **Supply Discount**：在 Supply 商店购买能量包或盲盒时享受 95 折。
    * **Resident Badge**：个人主页显示铂金/白金色徽章。
* **视觉描述 (Art Direction)**：
    * 材质：磨砂铂金或暖白色瓷质感（Platinum/Ceramic）。
    * 风格：极简北欧风，表面有丝绸般的漫反射光泽。

### 2.3 等级三：Architect (造梦师)
* **核心定位**：顶层特权，为重度创作者和社交核心玩家设计。
* **定价**：$19.99 / 月。
* **每日权益**：
    * 每日领取 300 ✨ Sparks。
* **特权权益**：
    * **Architect Exclusive Assets**：每月免费获赠一套本赛季限定的 SSR 动态贴纸（不进入抽卡池）。
    * **Maximum Discount**：在 Supply 商店购买所有商品享受 85 折优惠。
    * **Dynamic Frame**：在 Lounge 广场发言时，头像带有独特的流光特效边框。
    * **Architect Badge**：黑金镭射身份标识。
* **视觉描述 (Art Direction)**：
    * 材质：黑金全息镭射（Black Gold Holographic）。
    * 风格：高科技与古典融合，随手机晃动会有类似 SP 闪卡的物理光感。

---

## 3. UE 交互与视觉反馈 (Interaction & Feedback)

### 3.1 柜台展示交互 (Carousel)
* **焦点态**：居中的会员卡片自动放大（Scale: 1.1），背后的环境光根据卡片材质改变（如 Wanderer 对应暖橘光，Architect 对应紫金光）。
* **滑动感**：增加物理阻尼感，滑动时伴随轻微的纸张摩擦声效。

### 3.2 支付与激活流程
* **订阅动作**：点击购买调起原生 IAP（App Store / Google Play）。
* **激活仪式感**：支付成功后，屏幕中心出现一张空白卡片，一个巨大的红色“ACTIVE”或“CERTIFIED”印章从屏幕上方重重落下，伴随震动反馈。
* **日常领取**：每日首次登录进入应用首页或 Supply 时，会员权益 Sparks 以“能量瓶”掉落的形式出现，用户点击收集。

---

## 4. 后端逻辑要求 (Technical Requirements)

### 4.1 校验逻辑
* 服务器每日 UTC 00:00 刷新领取状态。
* 订阅过期后的 24 小时为“宽限期（Grace Period）”，期间权益保留，24 小时后自动回退至普通用户状态。

### 4.2 价格策略同步
* 系统需支持区域定价（Regional Pricing），根据用户 IP 自动转换货币单位（如 KES、CNY、EUR）。

---

## 5. 待办事项 (To-Do)
- [ ] 配合 `10_Economy_System.md` 进行代币产出压力测试，确保 Architect 每日 300 ✨ 不会导致经济崩坏。
- [ ] 美术输出三张会员卡的 3D 粘土模型图存入 `/assets/ui/membership/`。
