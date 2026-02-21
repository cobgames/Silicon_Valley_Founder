# 31_API_Endpoints.md

**项目名称：** Project Sanctuary (避难所计划)
**文档类型：** API 接口定义规格书 (API Specifications)
**核心协议：** HTTPS / JSON / JWT Auth
**版本：** v1.0
**存储路径：** /Project_Sanctuary/Docs/03_Technical_Specs/31_API_Endpoints.md

---

## 1. 全局通讯规范 (Global Standards)

* **Base URL**: `https://<project-id>.supabase.co/functions/v1/`
* **Authentication**: 所有请求需在 Header 中携带 `Authorization: Bearer <JWT_TOKEN>`。
* **Response Structure**:
    * **Success**: `{ "code": 200, "data": { ... }, "msg": "success" }`
    * **Error**: `{ "code": 400/401/500, "msg": "error_detail" }`

---

## 2. 用户与经济模块 (User & Economy)

### 2.1 获取用户资料
* **Endpoint**: `GET /user/profile`
* **功能**: 返回用户基础信息、会员状态及 Sparks 余额。
* **返回关键字段**: `username`, `membership_tier`, `membership_expires_at`, `sparks_balance`。

### 2.2 领取每日奖励
* **Endpoint**: `POST /user/daily-bonus`
* **功能**: 检查并领取今日的签到 Sparks 或会员每日补贴。
* **业务逻辑**: 服务器校验 `last_bonus_claim_at`，成功后更新 `sparks_balance` 并写入 `sparks_transactions`。

---

## 3. 盲盒开箱模块 (Gacha & Supply)

### 3.1 获取在线卡包列表
* **Endpoint**: `GET /gacha/packs`
* **功能**: 获取当前赛季所有可购买的卡包（Packs）信息。
* **返回关键字段**: `pack_id`, `name`, `price`, `is_active`, `cover_image_url`。

### 3.2 执行抽卡仪式 (The Ritual)
* **Endpoint**: `POST /gacha/draw`
* **参数**: 
    * `pack_id`: 卡包 ID。
    * `count`: 抽取次数（1 或 10）。
* **业务逻辑**: 
    * 扣除 Sparks 余额（按 `pack.price * count` 计算）。
    * 服务器运行 `12_Gacha_Sticker_System.md` 定义的随机算法及保底逻辑。
* **返回关键字段**: `results` (Array of sticker_id, rarity, is_new), `pity_progress`。

---

## 4. 梦境生图模块 (AI Dream & Explore)

### 4.1 发起生图任务
* **Endpoint**: `POST /dream/generate`
* **参数**: 
    * `prompt`: 用户输入的关键词。
    * `mood`: 选择的心情标签。
    * `is_hd`: 是否开启 4K 高清（消耗更多 Sparks）。
* **业务逻辑**: 
    * 扣除代币 -> 调用 AI 模型接口 -> 生成图片存储至 Storage -> 写入 `dreams` 表。
* **返回关键字段**: `dream_id`, `image_url`, `metaphor_text`。

### 4.2 获取广场流 (Lounge Feed)
* **Endpoint**: `GET /dream/feed`
* **参数**: `page`, `limit`, `sort_by` ('latest', 'hot')。
* **功能**: 根据算法返回公开展示的梦境作品列表。

---

## 5. 背包与回收模块 (Inventory & Recycle)

### 5.1 获取用户背包
* **Endpoint**: `GET /inventory/list`
* **参数**: `filter_rarity`, `page`。
* **功能**: 返回用户当前拥有的所有贴纸及数量。

### 5.2 贴纸分解回收
* **Endpoint**: `POST /recycle/decompose`
* **参数**: `sticker_ids` (Array of UUIDs)。
* **业务逻辑**: 
    * 校验所有权 -> 销毁/减少贴纸数量 -> 按照 `14_Recycle_System_Spec.md` 规则返还 Sparks。
* **返回关键字段**: `sparks_added`, `new_balance`。

---

## 6. 社交交互模块 (Social Interaction)

### 6.1 发送情感共鸣 (Echo)
* **Endpoint**: `POST /social/echo`
* **参数**: `target_dream_id`, `echo_type` (1-6 种图标)。
* **功能**: 对他人的作品点赞/表达情绪。

### 6.2 赠送贴纸礼盒
* **Endpoint**: `POST /social/gift`
* **参数**: `receiver_id`, `inventory_item_id`。
* **业务逻辑**: 
    * 服务器执行“资产转移”事务。
    * 写入 `social_interactions` 表。

---

## 7. 异常处理码 (Error Codes)

* **40001**: Sparks 余额不足。
* **40002**: 会员已过期，无法使用特定功能。
* **40003**: 资产已锁定（is_locked），无法分解。
* **50001**: AI 生图队列拥堵，请稍后重试。

---

## 8. 待办事项 (To-Do)
- [ ] 在 `30_Database_Schema.md` 中增加 `api_logs` 表，记录高频接口调用耗时。
- [ ] 针对 `POST /gacha/draw` 实现幂等性设计，防止用户由于网络重试导致多次扣费。
- [ ] 完善 Supabase RLS (Row Level Security) 策略，确保接口层之外的数据物理隔离。
