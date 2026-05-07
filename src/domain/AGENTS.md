# domain · Agent Guidance

业务核心。包含游戏引擎、创作器（schema/validator）、主题、成就。
**这个目录的代码是仓库的"硬骨头"**——所有游戏共用，单测覆盖最严，改动需要最高谨慎。

## 在这里改代码必读

### 1. 纯函数纪律

`engine/engine.ts` 的所有导出**必须是纯函数**：相同入参 → 相同结果，无副作用、
无 IO、无 `Date.now()` / `Math.random()` 直接调用。

```ts
// ❌ 不要这样
export function pickNextCard(cards: Card[], state: GameState) {
  const seed = Math.random();   // 不能！
  ...
}

// ✅ 这样
export function pickNextCard(cards: Card[], state: GameState, rng: RngLike) {
  const seed = rng.next();      // 由调用方注入
  ...
}
```

理由：测试用 `FixedRng` 注入确定序列；同样的存档可重放（save/load）；UGC 模式下要
能支持 server-side replay 验证。

### 2. 改了任何 export 必须更新单测

`src/domain/engine/engine.test.ts` 已覆盖 `clamp`、`evaluateCondition`、
`checkEnding`、`canShowCard`、`pickNextCard`、`applyChoice`。
新增导出 → 立刻写测试，不要"以后补"。

### 3. Stats 类型已通用化为 `Record<string, number>`（ADR-0009 §1）

```ts
export type Stats = Record<string, number>;
export type Effect = Record<string, number>;
export interface Condition {
  minStats?: Record<string, number>;
  maxStats?: Record<string, number>;
  // ... legacy min_money / max_sanity 字段仍可读，但新内容用 minStats/maxStats
}
```

字段不再硬编码——任何字符串都是合法 stat 键。`engine.applyChoice` /
`pickNextCard` 通过 `gameState.stats` 的 keys 自动遍历，不需要再 hardcode
"money/sanity/team/hype"。第 5 个游戏可以用 `{trust, suspicion, clue}` 这
种全新字段集，引擎不知情也不关心。

**UI 仍是 4 字段硬编码**（StatBar / MenuView）—— 引擎已通用，但默认 UI
按 sv-founder 4 字段渲染。当第 5 个游戏开发时把 UI 改成按
`ruleset.stats` / `stat_display` 通用渲染（即"§1 UI follow-up"）。

### 4. Zod schema 是创作器的真理

`creator/{packSchema,economySchema,localeOverrideSchema,projectConfigSchema}.ts`
是用户内容（卡包 / 经济 / i18n 覆盖 / 项目元数据）的合约。
**不要绕过 schema 直接 cast**——所有外来数据必须 `safeParse`。

### 5. 不要在 domain 里调 React / DOM API

domain 跑在 Node（测试）和浏览器（运行时）两种环境。**不许 `import` 任何
React / DOM 模块**。UI 状态留在 `shared/hooks/useGameEngine.ts`。

## 类型核心字典

```ts
// engine/gameTypes.ts 的关键类型（节选）

interface Card {
  id: string;
  category: string;
  text: string;
  image_prompt: string; // AI 生图的 prompt
  weight: number;
  is_urgent: boolean;
  conditions?: Condition;
  config?: { unique?: boolean }; // unique=true 同一存档不会出现两次
  left: Choice;
  right: Choice;
}

interface Choice {
  text: string;
  effects: Effect; // 属性变化
  add_tag?: string[]; // 加标签
  remove_tag?: string[]; // 减标签
  trigger_ending?: string; // 直接触发某个结局 id
}

interface Condition {
  // 卡牌出现条件 / 结局触发条件
  min_money?: number; // ⚠️ 字段名硬编码了 sv-founder 的 stats，待重构
  min_sanity?: number;
  min_team?: number;
  min_hype?: number;
  max_sanity?: number;
  has_tag?: string[];
  min_turn?: number;
  stat?: StatKey;
  op?: '<' | '<=' | '>' | '>=';
  val?: number; // 通用替代版
}

interface Ending {
  id: string;
  type: 'GOOD_END' | 'BAD_END' | 'NORMAL_END' | 'LEGENDARY_END' | 'WEIRD_END' | 'SCIFI_END';
  title: string;
  text: string;
  image_prompt: string;
  condition?: Condition;
}

interface GameState {
  stats: Stats;
  tags: string[];
  history: string[]; // 已抽过的 cardId
  turnCount: number;
  currentCard: Card | null;
  isGameOver: boolean;
  ending: Ending | null;
  seed: string;
  gameMode: GameMode;
}
```

## 路径速查

```
src/domain/
├── engine/
│   ├── engine.ts        # 纯函数（pickNextCard / applyChoice / checkEnding ...）
│   ├── engine.test.ts   # 单测（保护这层不退化）
│   ├── gameTypes.ts     # 类型定义
│   └── index.ts
├── creator/
│   ├── packSchema.ts             # 卡包 Zod schema
│   ├── packTypes.ts
│   ├── economySchema.ts          # shop / relics
│   ├── localeOverrideSchema.ts   # i18n 覆盖
│   ├── projectConfigSchema.ts    # game.config.json 的 schema
│   ├── projectConfigSchema.test.ts
│   ├── healthChecks.ts
│   ├── validator.ts
│   └── index.ts
├── theme/
│   ├── themeSchema.ts
│   ├── themeTypes.ts
│   ├── themeRuntime.ts
│   └── index.ts
└── artifacts/
    └── artifactTypes.ts
```
