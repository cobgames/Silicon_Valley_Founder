---
title: '添加新卡牌 runbook'
status: active
owner: 'atticus'
last_updated: '2026-05-07'
source_of_truth: yes
---

# 添加新卡牌

## 适用范围

为现有的 4 个游戏（sv-founder / warring-realms / midlife-reboot / renjian-shuangcheng）
添加新卡牌。**不**适用于新建一个全新游戏（那个流程要先建 `src/projects/<id>/` +
`game.config.json` + `src/content/pgc/<id>/` 目录树）。

## 前置准备

- 想清楚卡牌触发条件、左右选择的属性影响、是否触发某个结局
- 准备一段 `image_prompt`（AI 生图用的英文描述）
- 可选：准备已生成好的图片文件（PNG / JPG / WebP）

## 操作步骤

### 1. 在 bundle.json 添加卡牌

编辑 `src/content/pgc/<gameId>/bundles/v1/bundle.json` 的 `cards` 数组，加一条：

```json5
{
  id: 'card_<unique_kebab>',
  category: 'ROLE_DEV', // 与现有 category 保持一致
  text: '卡牌正文（玩家会读到的）',
  image_prompt: 'english prompt for AI image gen',
  weight: 100,
  is_urgent: false,
  conditions: {
    // 出现条件（可选）。详见 src/domain/AGENTS.md 的 Condition 类型
    has_tag: ['tech_genius'],
  },
  left: {
    text: '左滑选项的文字',
    effects: { team: -10, sanity: 5 }, // 当前字段名硬编码（ADR-0009 §1）
  },
  right: {
    text: '右滑选项的文字',
    effects: { team: 20, sanity: -10 },
    add_tag: ['raised_series_a'],
    trigger_ending: 'ending_unicorn', // 可选
  },
}
```

### 2. 校验 bundle 合法性

```bash
npm run validate:pack -- --input src/content/pgc/<gameId>/bundles/v1/bundle.json
```

任何 schema 报错都必须修——别绕过。

### 3.（可选）放置图片素材

如果手头有图，按命名约定放入 `public/Assets/projects/<gameId>/`：

```
# 原始图：
public/Assets/projects/<gameId>/originals/<cardId>/image/v1.1.<ext>

# 后期处理的最终版：
public/Assets/projects/<gameId>/final/<cardId>/image_final_v1.1.<ext>
```

约定细节见 [`scripts/db/build-default-assetmap.mjs`](../../scripts/db/build-default-assetmap.mjs)
的注释（version 排序规则等）。

### 4. 重建默认 assetMap

```bash
npm run db:build-asset-map
```

会重新生成 `src/core/default-asset-map.json`。
对应 runbook：[`rebuild-asset-map.md`](./rebuild-asset-map.md)。

### 5. 起 dev 服务测试

```bash
npm run dev:full
```

进游戏，触发卡牌出现条件，确认：

- 卡牌正文显示正确
- 左右滑出选项文字
- 左右选择后属性变化符合预期
- 卡牌图正常加载（如果有图）

### 6. 提交

```bash
git add src/content/pgc/<gameId>/bundles/v1/bundle.json \
        public/Assets/projects/<gameId>/ \
        src/core/default-asset-map.json
git commit -m "feat(<gameId>): add card_<id>"
```

## 常见问题

**Q：卡牌没出现，怎么 debug？**
A：先 grep `bundle.json` 确认 id 在数组里。再看 `conditions`——条件不满足就不会出。
可以临时把 `conditions` 删掉再试一次定位是否条件问题。

**Q：图片显示成 DiceBear 头像？**
A：默认 assetMap 没生效。检查：

1. 文件是否在 `public/Assets/projects/<gameId>/originals/<cardId>/image/v*.{png,jpg}`
2. 跑过 `npm run db:build-asset-map` 没
3. `src/core/default-asset-map.json` 里有没有该 entry

**Q：触发条件用 `min_money` 等字段，但游戏属性叫 `economy`？**
A：当前 Condition 类型字段名硬编码了 sv-founder 的属性名，其它游戏借用字段。
ADR-0009 §1 计划改为通用 `Record<string, number>`。在那之前，按 sv-founder 的字段名写。

## 验证命令

```bash
npm run validate:pack -- --input src/content/pgc/<gameId>/bundles/v1/bundle.json
npm run validate:projects
npm run typecheck
```
