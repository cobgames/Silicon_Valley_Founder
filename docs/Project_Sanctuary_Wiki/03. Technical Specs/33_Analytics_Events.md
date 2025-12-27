# 33_Analytics_Events.md

**项目名称：** Project Sanctuary (避难所计划)
**文档类型：** 数据埋点与分析规格书 (Analytics & Events Definition)
**监控目标：** 用户留存、转化漏斗、AI 消耗 ROI、资产流转效率
**版本：** v1.0
**存储路径：** /Project_Sanctuary/Docs/03_Technical_Specs/33_Analytics_Events.md

---

## 1. 埋点设计原则 (Design Principles)

为了确保数据的精确性与可分析性，本项目所有埋点需遵循以下原则：
* **原子性**：每个事件仅记录一个核心动作。
* **一致性**：跨平台（H5/Web/Mobile）使用统一的事件命名标准。
* **参数化**：关键属性（如稀有度、消耗额）通过参数（Properties）传入，而非创建新事件。

---

## 2. 核心事件清单 (Core Events List)

### 2.1 用户生命周期与权限 (User Lifecycle)
* **`user_signup`**
    * 触发时机：用户完成首次账号创建并进入 Explore 页面。
    * 关键属性：`method` (Google/Apple/Guest), `region` (国家代码), `channel` (广告来源)。
* **`membership_upgrade`**
    * 触发时机：支付回调成功，用户等级发生跳变。
    * 关键属性：`tier` (Wanderer/Resident/Architect), `order_id`, `is_first_time` (是否首冲)。
* **`session_start`**
    * 触发时机：用户打开 App 并建立有效连接。
    * 关键属性：`membership_status`, `device_model`, `sparks_at_start` (期初余额)。

### 2.2 经济与商业化 (Economy & Monetization)
* **`sparks_earned`**
    * 触发时机：Sparks 余额增加。
    * 关键属性：`source` (ad_reward/purchase/recycle/bonus), `amount`。
* **`ad_reward_complete`**
    * 触发时机：激励视频广告播放完毕并成功下发奖励。
    * 关键属性：`ad_platform`, `ad_unit_id`, `reward_value`。
* **`iap_purchase_intent`**
    * 触发时机：点击购买按钮，弹出支付系统的瞬间。
    * 关键属性：`product_id`, `price`。

### 2.3 盲盒与资产流转 (Gacha & Assets)
* **`gacha_draw_start`**
    * 触发时机：用户点击确认抽卡按钮。
    * 关键属性：`pack_id`, `draw_type` (1x/10x), `sparks_consumed`。
* **`gacha_draw_result`**
    * 触发时机：开箱仪式结束，结果存入数据库。
    * 关键属性：`sticker_ids` (ID数组), `highest_rarity` (本次最高稀有度), `new_stickers_count` (新解锁数量)。
* **`sticker_recycle`**
    * 触发时机：确认分解贴纸。
    * 关键属性：`total_stickers`, `sparks_returned`, `rarity_dist` (各稀有度数量占比)。

### 2.4 AI 梦境创作 (AI Dream Generation)
* **`dream_gen_request`**
    * 触发时机：点击“编织梦境”按钮。
    * 关键属性：`prompt_length`, `mood_tag`, `is_hd` (是否开启高清)。
* **`dream_gen_success`**
    * 触发时机：AI 生图成功并在前端渲染完成。
    * 关键属性：`duration_ms` (生成耗时), `model_engine` (Gemini/MJ/SD)。
* **`dream_save_to_space`**
    * 触发时机：生图结束后点击保存。
    * 关键属性：`dream_id`。

### 2.5 社交交互 (Social Interaction)
* **`sticker_gift_sent`**
    * 触发时机：送礼动画完成。
    * 关键属性：`sticker_id`, `rarity`, `receiver_id`, `is_reciprocal` (是否为互关好友)。
* **`echo_sent`**
    * 触发时机：在 Lounge 广场点击情感图标。
    * 关键属性：`target_dream_id`, `echo_type` (1-6)。

---

## 3. 全局公共参数 (Global Properties)

每个事件发送时，系统后台将自动追加以下参数：
* **`distinct_id`**：用户唯一 UUID。
* **`app_version`**：当前版本号。
* **`platform`**：H5 / iOS / Android。
* **`network_type`**：WiFi / 4G / 5G。
* **`is_member`**：布尔值，是否为订阅会员。

---

## 4. 分析指标定义 (Analysis Metrics)

基于上述埋点，运营看板将计算以下核心指标：
1.  **Gacha Conversion (抽卡转化率)**：`gacha_draw_start` / `Supply_page_view`。
2.  **AI ROI (生图投产比)**：`sparks_spent (dream_gen)` vs `ad_revenue + subscription_revenue`。
3.  **Social Stickiness (社交粘性)**：平均每人每日产生的 `echo_sent` 与 `sticker_gift_sent` 次数。
4.  **Recycle Ratio (循环率)**：`sparks_earned (recycle)` / `sparks_spent (gacha)`。

---

## 5. 待办事项 (To-Do)
- [ ] 配合开发在 `Explore` 滑动翻页处增加 `page_dwell_time` 埋点，评估内容吸引力。
- [ ] 联调 Firebase/Amplitude 接收端，确保 `gacha_draw_10x` 等事件能够正确上报。
- [ ] 针对肯尼亚市场进行埋点丢包测试，设计断网补发（Local Storage Sync）逻辑。