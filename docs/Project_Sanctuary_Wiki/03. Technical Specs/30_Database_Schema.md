# 30_Database_Schema.md

**项目名称：** Project Sanctuary (避难所计划)
**文档类型：** 数据库架构设计 (Database Schema)
**核心技术：** Supabase (PostgreSQL)
**版本：** v1.0
**存储路径：** /Project_Sanctuary/Docs/03_Technical_Specs/30_Database_Schema.md

---

## 1. 用户与核心经济表 (Users & Economy)

### 1.1 profiles (用户基础信息表)
* **id**: `uuid` (Primary Key, references auth.users) - 用户唯一标识。
* **username**: `text` (Unique) - 用户名/昵称。
* **avatar_url**: `text` - 3D 粘土头像地址。
* **membership_tier**: `enum` ('free', 'wanderer', 'resident', 'architect') - 会员等级。
* **membership_expires_at**: `timestamp` - 会员到期时间。
* **sparks_balance**: `int8` (Default: 0) - 当前 Sparks 代币余额。
* **created_at**: `timestamp` - 账号创建时间。
* **last_login_at**: `timestamp` - 最后登录时间。

### 1.2 sparks_transactions (代币流水表)
* **id**: `uuid` (PK) - 交易 ID。
* **user_id**: `uuid` (FK -> profiles.id) - 所属用户。
* **amount**: `int8` - 变动金额（正数为产出，负数为消耗）。
* **reason**: `text` - 变动原因（'gacha', 'ai_gen', 'recycle', 'topup', 'daily_bonus'）。
* **created_at**: `timestamp` - 交易时间。

---

## 2. 贴纸资产与抽卡表 (Assets & Gacha)

### 2.1 stickers (贴纸定义表 - Master List)
* **id**: `int8` (PK) - 贴纸全局唯一 ID。
* **pack_id**: `int8` (FK -> gacha_packs.id) - 所属卡包 ID。
* **name**: `text` - 贴纸名称。
* **rarity**: `enum` ('N', 'R', 'SR', 'SSR', 'SP') - 稀有度。
* **image_url**: `text` - 静态资源路径。
* **animation_url**: `text` - 动态资源（SR/SSR/SP）路径。
* **metaphor_text**: `text` - 叙事隐喻文案。
* **tags**: `jsonb` - 风格标签（如 ["cozy", "blue"]）。

### 2.2 user_inventory (用户背包表)
* **id**: `uuid` (PK)。
* **user_id**: `uuid` (FK -> profiles.id)。
* **sticker_id**: `int8` (FK -> stickers.id)。
* **quantity**: `int4` (Default: 1) - 持有数量。
* **is_locked**: `bool` (Default: false) - 是否锁定（防止误分解）。
* **updated_at**: `timestamp` - 获得或最后变动时间。

### 2.3 gacha_packs (卡包定义表)
* **id**: `int8` (PK)。
* **season**: `int4` - 所属赛季（如 S1）。
* **name**: `text` - 卡包名称（如 [Botanical Whispers]）。
* **price**: `int4` (Default: 100) - 单抽价格。
* **is_active**: `bool` - 是否当前在售。

### 2.4 gacha_logs (抽卡记录与保底审计)
* **id**: `uuid` (PK)。
* **user_id**: `uuid` (FK -> profiles.id)。
* **pack_id**: `int8` (FK -> gacha_packs.id)。
* **result_sticker_id**: `int8` (FK -> stickers.id)。
* **pity_counter_ssr**: `int4` - 产出时的 SSR 累进计数器值（用于审计）。
* **created_at**: `timestamp`。

---

## 3. 梦境创作与社交表 (Dreams & Social)

### 3.1 dreams (AI 生成作品表)
* **id**: `uuid` (PK)。
* **user_id**: `uuid` (FK -> profiles.id)。
* **image_url**: `text` - 生成的图片路径。
* **prompt**: `text` - 原始输入关键词。
* **full_prompt**: `text` - 拼接后的完整 Prompt。
* **mood_tag**: `text` - 发布时选择的心情。
* **is_public**: `bool` (Default: false) - 是否发布到 Lounge。
* **echoes_count**: `int8` (Default: 0) - 获得的情绪共鸣点赞总数。
* **created_at**: `timestamp`。

### 3.2 social_interactions (社交交互记录表)
* **id**: `uuid` (PK)。
* **sender_id**: `uuid` (FK -> profiles.id)。
* **receiver_id**: `uuid` (FK -> profiles.id)。
* **target_dream_id**: `uuid` (FK -> dreams.id, Nullable) - 针对作品的点赞。
* **interaction_type**: `enum` ('echo', 'sticker_message', 'gift') - 交互类型。
* **payload**: `jsonb` - 附加数据（如送礼的贴纸 ID、点赞的图标类型）。
* **created_at**: `timestamp`。

---

## 4. 图鉴与成就表 (Collections & Achievements)

### 4.1 user_collection_stats (图鉴进度表)
* **user_id**: `uuid` (Composite PK, FK -> profiles.id)。
* **pack_id**: `int8` (Composite PK, FK -> gacha_packs.id)。
* **unlocked_count**: `int4` - 已解锁的不同贴纸种类数。
* **is_completed**: `bool` - 是否全图鉴完成。

### 4.2 achievements (成就定义表)
* **id**: `text` (PK) - 成就唯一键（如 'big_spender_l1'）。
* **title**: `text` - 成就名称。
* **description**: `text` - 达成描述。
* **reward_sparks**: `int4` - 奖励金额。

### 4.3 user_achievements (用户成就获得表)
* **user_id**: `uuid` (Composite PK)。
* **achievement_id**: `text` (Composite PK)。
* **unlocked_at**: `timestamp`。

---

## 5. 核心关联与性能优化 (Indexes & Relations)

* **索引优化**：
    * `user_inventory` 的 `user_id` 与 `sticker_id` 建立复合索引，加速背包渲染。
    * `dreams` 的 `is_public` 与 `created_at` 建立降序索引，加速 Lounge 信息流查询。
* **Row Level Security (RLS) 策略**：
    * `profiles`: 用户仅能修改自己的资料，他人仅能读取。
    * `user_inventory`: 严格限制仅所有者可见/操作。
    * `social_interactions`: 所有人可写（发送请求），仅接收者可读（私密交互）。
* **触发器 (Triggers)**：
    * 当 `gacha_logs` 插入新行时，自动更新 `user_inventory` 中的数量及 `user_collection_stats` 进度。
    * 当 `membership_tier` 更新时，自动触发向用户发送一封 3D 粘土信件（通知系统）。