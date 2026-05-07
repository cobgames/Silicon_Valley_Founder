---
title: '数据同步协议 (Data Sync Protocol)'
status: active
owner: 'docs-team'
last_updated: '2026-02-21'
source_of_truth: yes
---

# 数据同步协议 (Data Sync Protocol)

平台与项目之间存在两类数据：**全局元数据 (Meta)** 和 **项目运行时状态 (State)**。

## 1. 货币与结算逻辑

- **项目收益 (Coins)**：在 PGC 引擎内使用与结算，写入 `MetaData.coins`。
- **平台能量 (Sparks)**：由平台持久化在 `MetaData.sparks`，用于 Supply 抽卡、能量购买与回收结算。
- **退出回调**：项目退出时通过 `onExit` 传递 `finalData`（当前 PGC 引擎会传 `{ coins }`），平台当前不做跨币种自动转换。

## 2. 共享持久化

- 平台通过 `localStorage` 维护一个名为 `nexus_sv_founder_v1` 的 JSON 对象（见 `services/storage.ts`）。
- `loadMeta/saveMeta` 同时被平台层与游戏引擎调用：平台更新视图偏好与库存，游戏引擎更新 coins、结局与遗物。

## 3. 解锁体系 (Achievements)

- `MetaData.unlockedEndings` 与 `MetaData.unlockedRelics` 记录已达成结局与解锁遗物。
- 目前解锁展示在游戏内 `GraveyardView`，`SpaceView` 为创作者看板与数据展示。
