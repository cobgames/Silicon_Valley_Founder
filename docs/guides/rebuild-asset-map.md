---
title: '重建默认 assetMap runbook'
status: active
owner: 'atticus'
last_updated: '2026-05-07'
source_of_truth: yes
---

# 重建默认 assetMap

## 适用范围

每次 `public/Assets/projects/` 目录下增、删、改图片素材后，都需要重建
`src/core/default-asset-map.json`。这份 JSON 是游戏内卡牌 / 角色 / 结局图的
**默认查找映射**——不重建，新机器 / 新浏览器 profile 会回落到 DiceBear fallback。

设计背景见 [ADR-0009 §4](../architecture/adr/0009-product-evolution-audit.md)。

## 前置准备

- `public/Assets/projects/` 已经按约定放好图片（命名规则见
  [add-new-card runbook](./add-new-card.md) §3）

## 操作步骤

### 1. 跑重建命令

```bash
npm run db:build-asset-map
```

控制台会输出每个游戏的 entry 数：

```
[asset-map] wrote src\core\default-asset-map.json (87.0 KB)
  midlife-reboot: 79 entries
  renjian-shuangcheng: 1 entries
  sv-founder: 123 entries
  warring-realms: 122 entries
[asset-map] total: 325 entries
```

### 2. Diff 检查

```bash
git diff src/core/default-asset-map.json
```

**预期**：

- 新增图片 → 新增 entries
- 删除图片 → 删除 entries
- 同 assetId / slot 替换更高版本（v2.1 → v3.1）→ entry 的 `localPath` 改变

**意外**：

- 大量 entries 莫名消失 → 检查脚本扫描根 `public/Assets/projects/` 是否在
- 同一 assetId 多 slot 缺失 → 检查命名是否符合 `<slot>_final_v<n>.<m>.<ext>` 或
  `<slot>/v<n>.<m>.<ext>`

### 3. 浏览器刷新验证

```bash
npm run dev:cn   # 已开就刷浏览器
```

进游戏，看新增 / 修改的卡牌是否显示新图。
不需要重启 vite——Vite 会 HMR 检测 JSON 变化。

### 4. 提交

```bash
git add public/Assets/projects/ src/core/default-asset-map.json
git commit -m "chore(assets): regenerate asset map after <changes>"
```

## 常见问题

**Q：重建后 git diff 有大量 `updatedAt` 改变？**
A：脚本每次跑都会刷新 timestamp。如果只是这种"无内容变化"的 diff，可以丢弃：

```bash
git restore src/core/default-asset-map.json   # 撤销时间戳变化
```

但通常一起 commit 也无害。

**Q：admin-web 用户编辑了图，要不要重建？**
A：admin-web 通过 localStorage `admin_asset_map_v1` 维护用户级覆盖，**不影响**
`default-asset-map.json`。重建只关心磁盘文件变化。

**Q：能不能让重建自动化（pre-commit hook / 文件监听）？**
A：暂不做。已记入 [ADR-0009 §4](../architecture/adr/0009-product-evolution-audit.md)
的"bundle.json 自描述"长期方案，届时整层 `default-asset-map.json` 会被消除。

## 验证命令

```bash
npm run db:build-asset-map
npm run typecheck
npm run build
```
