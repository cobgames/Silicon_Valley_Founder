# 数据同步协议 (Data Sync Protocol)

平台与项目之间存在两种数据：**全局元数据 (Meta)** 和 **项目临时状态 (State)**。

## 1. 货币转换逻辑
为了鼓励用户多玩不同的游戏，我们定义了“收益转换公式”：
- **项目收益 (Coins)**：仅在单个游戏内有效，用于购买游戏内道具或解锁角色。
- **平台能量 (Sparks)**：通过完成游戏、达成结局获得。
- **结算公式示例**：`Total_Sparks += (Turns_Survived * 0.1) + (End_Type_Bonus)`。

## 2. 共享持久化
- 平台通过 `localStorage` 维护一个名为 `nexus_sv_founder_v1` 的 JSON 对象。
- 项目在启动时读取该 Meta，在退出 (`onExit`) 时更新并保存。

## 3. 解锁体系 (Achievements)
- `MetaData.unlockedEndings` 记录了所有已达成的结局 ID。
- 平台会根据此数组在 `SpaceView` (成就馆) 中展示对应的奖杯或遗物。
