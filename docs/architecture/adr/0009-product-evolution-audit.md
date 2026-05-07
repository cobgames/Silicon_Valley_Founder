---
title: 'ADR-0009: 产品演进路线评估（PGC → UGC 路径审计）'
status: active
owner: 'atticus'
last_updated: '2026-05-07'
source_of_truth: yes
adr: 0009
adr_status: accepted
date: '2026-05-07'
authors: [atticus]
---

## Context

ADR-0001..0008 完成后，仓库的"目录结构 / 工具链 / 测试基础设施"已经是 2026 年
AI 项目的合理基线。但 CLAUDE.md 写下的**终极目标**是 UGC 创作平台
（用户输入主题 → AI 生成完整游戏 → 付费/订阅 → 发布分享）。

**结构治理只是地基，不是产品**。这份 ADR 是站在"能不能撑住 UGC 开放"角度做的一次
全面体检，把所有"今天看起来还能用、但开 UGC 第一周就会暴雷"的点登记并排序。

总体判断：**今天的代码做得到 PGC（4 款手工游戏稳定运营），但离 UGC 平台还差两个量级
的工作量。** 不是"功能没写"——是"基础假设和分层"还没为多租户/多用户/多并发准备好。
强行开闸三件事会在第一周压垮系统：AI 成本失控、内容审核空白、admin-api 单点崩溃。

## Decision

把所有发现登记到本 ADR，按"做完 / 立即做 / UGC 前必做 / 长期"分级，并对每个工作项
给出工作量估计、收益、与 CLAUDE.md 终极目标的关联。

后续每次架构会议都把本 ADR 拉出来勾选状态，避免任何项被默默搁置。

---

### 一、领域模型层：还没把"游戏"和"内容"彻底解耦 ✅（引擎层已完成）

**进度（2026-05-07）**：引擎与 schema 已完成通用化（commit 待入），剩 UI
（StatBar / MenuView 4 字段写死渲染）作为 §1 UI follow-up，等第 5 个游戏
开发时一并重构。

- ✅ `Stats` / `Effect` 改为 `Record<string, number>`
- ✅ `Condition` 引入 `minStats / maxStats`，legacy 字段保留兼容
- ✅ `engine.ts` 的 `applyChoice` / `pickNextCard` 不再硬编码 4 字段
- ✅ `packSchema.ts` 的 `start_stats` / `EffectSchema` / `stat_display`
  全部接受任意 string key
- ✅ 4 个 PGC bundle.json 迁移到 `minStats / maxStats`（脚本：
  [`scripts/migrate-stat-conditions.mjs`](../../../scripts/migrate-stat-conditions.mjs)）
- ⏳ UI follow-up：`shared/components/StatBar.tsx` / `shared/views/MenuView.tsx`
  当前仍按 money/sanity/team/hype 写死 4 个 StatItem，等到第 5 个游戏
  开始定义自己的属性名时一并改（不影响 engine 通用性，只影响默认显示）

**现状（迁移前）**：`domain/engine/gameTypes.ts` 把四个属性硬编码：

```ts
export interface Stats {
  money: number;
  sanity: number;
  team: number;
  hype: number;
}
export interface Effect {
  money?: number;
  sanity?: number;
  team?: number;
  hype?: number;
}
```

但 `warring-realms`（军事/经济/外交/士气）和 `midlife-reboot`（健康/幸福/财富/关系）
根本没这些字段名——目前所有游戏被迫用相同字段"伪装"自己的属性
（warring-realms 把 `money` 当 `economy` 用）。`Condition` 类型甚至有 `min_money / max_sanity`
这种 sv-founder 专属术语。

**影响**：UGC 用户没法定义自己的属性维度。"好感度/信任度/紧张度/谜题进度"的恋爱推理游戏
会被 4 维框死。grep 出几十处 `stats.money` `stats.sanity` 的硬编码。

**建议**：

```ts
export type Stats = Record<string, number>;
export interface Condition {
  minStats?: Record<string, number>;
  maxStats?: Record<string, number>;
  stat?: string;
  op?: '<' | '<=' | '>' | '>=';
  val?: number;
  has_tag?: string[];
  min_turn?: number;
}
```

`game.config.json` 加 `statKeys: string[]` —— 引擎不再知道任何具体游戏的属性名。

**工作量**：~1.5 天（grep 替换硬编码 + 补测试 + 改各游戏 config）。
**收益**：UGC 真正能跑的前提条件之一。

---

### 二、AI 集成层：架构干净，但 UGC 边界缺 🎯

**现状（亮点）**：

- `services/ai/{providers,pipelines,infrastructure,services}` 分层清晰
- Provider 多源（Gemini/OpenAI/Ollama/Claude/SD/Banana/DiceBear）
- `infrastructure/{cache,retry,rateLimit,queue}` 设计周到，已有单测
- ADR-0002 已把 key 移到服务端

**缺口**：

1. **没有 per-user 配额/计费**。`infrastructure/rateLimit.ts` 是全局令牌桶，不是 per-user。
   UGC 一开放，单个恶意用户能在 1 小时内烧光月度 API 预算。
2. **没有 prompt 内容审核**。用户输入违规内容直接到 Gemini → 账号封禁。
3. **没有内容寻址**。同一个 prompt 用户重生成 N 次 = 烧 N 次 token，不去重。
4. **没有 provider 故障切换**。Gemini 5xx 时整个生成链断。
5. **`/api/ai/*` 服务端代理还没真正落地**。ADR-0002 已声明此约束，但 admin-api 只有
   `/api/batch/image-jobs/*` 这种间接路径，缺标准 endpoint。前端目前在浏览器里调
   provider SDK——安全上还没真正闭环，依赖的是 `services/ai/config.ts` 那个浏览器守护
   "拒绝读 `*_API_KEY`"，绕过的成本很低。

**建议**：

- **P0**（上线前必做）：
  - ⭐️ 真正落地 `/api/ai/text/generate` `/api/ai/image/generate` 端点
    （用 `packages/api-contract` 已经写好的 schema）
  - ⭐️ admin-api 路由层强制：每个请求带 userId（已有 auth 中间件）→ 进入 per-user
    限流桶 → 写一条 ledger 到 `wallet_ledger` 表（已有）扣 sparks
  - 🎯 Provider 故障切换：在 `services/ai/services/imageGenerator.ts` 外包一层
    "provider chain with circuit breaker"，主 provider 5xx 自动切到次顺位

- **P1**（UGC 开放前）：
  - 🎯 Prompt 审核：调阿里云内容安全 / 火山引擎审核（CN 区合规要求）+ OpenAI
    moderation（global 区）
  - 🎯 内容寻址：图片用 `sha256(prompt + provider + model + seed + size)` 当 key，
    命中缓存直接复用

---

### 三、admin-api 是当前最大的单点和债务 ⭐️

**现状**：

1. **5755 行 JS**，无 typecheck，无集成测试。这次 Phase 3 漏改路径常量就是因为没人能 catch
   （ADR-0007 §1）
2. **single-process express**，没分模块、没分服务边界。`server.js` 1828 行，
   `modules/social.js` 1741 行
3. **同时承担**：AI 代理（image jobs）/ 资产存储（MinIO/OSS）/ 鉴权（微信/Apple/SMS）/
   钱包/支付/账本 / 社区（lounge / 礼物 / 通知）/ 内容发布（snapshots）/ 后台管理操作
4. **数据库**用 `runtime_state` 这种"通用 KV 表"，schema 不强类型——长期会变沼泽

**影响**：

- 任何一处 bug → 整个服务崩 → 所有 app 不可用
- 一个新功能要改 server.js 上千行的中部，merge conflict 频发
- 上 UGC 后，并发图生成会让单进程的 Node 队列起飞

**建议（分两步）**：

**Step 1（短期，2–3 周）**：完成 ADR-0007 §1 的 admin-api JS→TS 全量迁移。
让 typecheck + api-contract 共享 schema 接管"接口正确性"。集成测试至少覆盖
`/api/ai/*` 和 `/api/snapshots/*`。

**Step 2（中期）**：按职责拆服务：

```
                 ┌─────────────────────┐
                 │  api-gateway (新)   │  ← 鉴权 / 限流 / 审计
                 └────────┬────────────┘
                          │
   ┌──────────────────────┼──────────────────────┬─────────────┐
   ↓                      ↓                      ↓             ↓
ai-service          asset-service          social-service   admin-cms
(prompt→image)      (MinIO/OSS+CDN)        (lounge/通知)    (manifest发布)
```

不是要立刻拆——是给未来 UGC 起量时**预留拆分边界**。今天可以**逻辑上**先拆模块 +
强 schema，物理上仍单进程。

---

### 四、内容/快照管线缺一个"reproducible build" ✅（schema + runtime 已落地）

**进度（2026-05-07）**：bundle 自描述层已接入，sv-founder 填了 1 张示范卡。
分阶段把 `default-asset-map.json` 中的条目逐步迁回 bundle.json 是后续工作
（不阻塞——两者 fallback 链共存，迁移可在任何时候做）。

- ✅ `Card.image` / `Ending.image` / `Role.images.{avatar|portrait|background}`
  字段（schema + types）
- ✅ `src/core/bundleAssetMap.ts` 把 bundle 声明转成 AssetMapEntry，接
  入 `getAssetMap` fallback 链；`pgcContent.ts` 在静态 + 快照加载时
  各调一次 `registerBundleAssetMap`
- ✅ `npm run validate:bundle-images` 校验声明的文件实际存在
- ✅ 9 条测试覆盖 extraction + fallback precedence
- ⏳ 把 `default-asset-map.json` 2927 行条目逐步迁回 bundle.json（每张
  卡上加一行 `"image": { "path": "..." }`），完成后即可移除
  `scripts/db/build-default-assetmap.mjs` 这一层
- ⏳ admin-web 编辑流改为直接 PATCH bundle.json（admin-api 端点尚未实现）

**现状**：5 个层次都在管"卡牌 X 用哪张图"，没有单一权威来源（SoT）：

| 层  | 位置                                                  | 用途                               |
| --- | ----------------------------------------------------- | ---------------------------------- |
| 1   | `src/content/pgc/<game>/bundles/v1/bundle.json`       | 设计时定的卡牌                     |
| 2   | `public/Assets/projects/<game>/{originals,final}/...` | 图片素材                           |
| 3   | `src/core/default-asset-map.json`                     | commit 4d3670c 加的手工映射兜底    |
| 4   | localStorage `admin_asset_map_v1`                     | admin-web 用户在浏览器里维护的覆盖 |
| 5   | `content/projects/<game>/snapshots/.../manifest.json` | admin "Publish" 写出的发布快照     |

**问题**：

- `default-asset-map.json` 跟 `bundle.json` 是冗余信息（assetId 列表）
- localStorage 跨机器无法继承（这次踩的坑）
- snapshot 不在 git → 重启环境数据可能丢
- 任何变更需要走 admin-web 的 publish 流程才能落地——本地开发摩擦大

**建议**：让 `bundle.json` 自描述每张卡的 image asset path，把 `default-asset-map.json`
这层抽掉：

```json5
{
  cards: [
    {
      id: 'card_dev_001',
      image: {
        path: '/Assets/projects/sv-founder/originals/card_dev_001/image/v2.1.jpg',
      },
    },
  ],
}
```

加 `npm run validate:bundle` 步骤检查每张卡的 `image.path` 文件存在。

**好处**：

- bundle.json 是单一权威来源
- 不需要 localStorage 兜底，不需要 admin-web 发布，新机器开箱即玩
- admin-web 编辑时直接改 bundle.json 而不是 localStorage（用 admin-api 的 PATCH
  端点落到磁盘）
- snapshot 机制变成"打包某次提交的整个 bundle.json + Assets/" → 可放 OSS 不进 git

**工作量**：bundle 改造 1 天 + admin-web 改造 2–3 天。

---

### 五、前端架构：渐进可优化 ⭐️

**亮点**：

- React.lazy + per-game chunk 已落地（ADR-0004）
- Vendor 拆分（react/motion/icons/supabase/state 各自分包）

**问题**：

1. **大视图臃肿**（ADR-0007 §3）：`SupplyView.tsx` 31KB / `LoungeView.tsx` 23KB
2. **admin-web 跟 platform-web 同 bundle**——普通玩家访问主页就被迫下载几百 KB 的
   admin 代码。`src/index.tsx` 里三个 Router 都是顶层 import，**没有按 app 路由懒加载**。
3. **没有错误边界 / 加载边界**——任何一个 chunk 加载失败页面就白屏
4. **测试薄弱**：59 个单测主要在 `domain/`，UI 组件零覆盖

**建议**：

- **P1**：
  - ⭐️ `index.tsx` 把 `AdminRouter` / `LifeTheaterRouter` 改成
    `lazy(() => import('@app/admin-web/AdminRouter'))` —— 30 分钟工作量，可观收益
  - 🎯 写 `ErrorBoundary` + 全局 `<Suspense fallback={...}>` 套件（Sentry 接入也属于这块）
  - 🎯 大视图按 ADR-0007 §3 的"先写快照测试，再抽组件"路线推

---

### 六、可观测性：基本是黑洞 🎯

**现状**：

- `console.log/warn/error` 散落（ESLint 给了 250 多条 warning，跟这有关）
- 没有结构化日志
- 没有 metrics（请求量、AI 调用量、生成成功率、p99 延迟）
- 没有 tracing
- 没有错误聚合（Sentry / Bugsnag / Datadog）

**影响**：出问题靠用户截图反馈。AI 任务失败你不知道。这次 admin-api 路径 bug 沉默了多久没人知道。

**建议**：

- **P1**：
  - ⭐️ 接 Sentry（前后端都接，免费层够小团队用）—— 5 分钟工作量
  - 🎯 admin-api 加结构化日志（pino），包含 traceId/userId/projectId/route
  - 🎯 关键业务事件埋点（"生成图请求"、"卡包发布成功"）—— 后续做 dashboard 才有数据

---

### 七、配置/环境/分区策略 ⭐️

**观察**：

- 同时支持 `cn`（Postgres+Redis+MinIO+admin-api）和 `global`（Supabase）两套后端
- 同一仓库出两个 build：`build:cn` / `build:global`
- env 变量分裂为 `cn.local.app.env` / `cn.prod.app.env` / 全局 `.env`

**隐患**：

- **CN 区代码与 global 区代码在同一 bundle 里** → global 用户也下载了 CN 微信登录的 KB
- 双区运维要点没文档化（下次新机器上 CN 区会忘记 OSS_DRIVER 的取值）
- AI provider 选型也跟分区耦合（CN 用国内合规模型 vs global 用 Gemini）

**建议**：

- **P2**：
  - ⭐️ 在 `docs/operations/` 写一份"双区 cheat sheet"，列出每个 env 变量在 cn / global
    下的取值
  - 🎯 用 Vite 的 `import.meta.env.VITE_RELEASE_REGION` + 条件 `import()` 让区域专属代码
    （微信登录 / supabase auth）真正按需加载

---

### 八、安全 & 合规盲点 ✅（AI 代理审核 + secret hardening 已完成）

**进度（2026-05-07）**：

- ✅ **CN 区文本审核骨架**：`modules/contentSafety/` 的 `ContentSafetyChecker`
  接口 + mock keyword matcher + Aliyun Green adapter skeleton + 按
  `CONTENT_SAFETY_PROVIDER` 选 backend 的 factory
- ✅ **AI 代理强制审核**：`POST /api/ai/text/generate` 与
  `POST /api/ai/image/generate` 在限流后 / 扣 sparks 前调
  `safety.checkText(prompt)`，违规返 422 `ai/content_blocked` + 不扣账 +
  不调 provider
- ✅ **secret hardening**：`tokenService.assertProductionSecretsHardened()`
  在 production 模式下校验 `AUTH_ACCESS_SECRET` / `AUTH_REFRESH_SECRET`
  非 dev placeholder 且 ≥ 32 字符；不达标拒绝启动
- ⏳ Aliyun Green API 实际签名 + 调用（当前 skeleton 在 unconfigured /
  unimplemented 时 fail-open，留 TODO 注释指向具体迁移点）
- ⏳ Volcengine 火山引擎审核 adapter（保留 enum 路径，工厂回退到 mock）
- ⏳ social.ts 的 `lightweightModerationCheck` 与 service-level checker
  的统一（目前两者并存——前者关键词 + 内置在 publish 流，后者用于 AI
  代理）；下一轮可统一到 `contentSafety.checkText`
- ⏳ 实名认证强制链路 / GDPR 删除权 / Prompt 注入防御（独立项）

按发布即风险排：

1. **CN 区**：
   - 内容审核（文本+图片）— **未做**，UGC 一开就违法
   - 实名认证 — auth 模块有微信/SMS，但没看到强制实名链路
   - 数据出境 — Gemini API 调用走的是 google.com，CN 用户内容出境，可能违 PIPL
2. **Global 区**：
   - GDPR 删除权 — 用户删账号时 Postgres + MinIO 都要清，没看到统一 cascade
3. **跨区**：
   - admin-api `auth_*_secret` 现在是手工填，**长度没强制**（环境变量没有最小长度校验）
   - AI prompt 注入：用户能不能让"扮演 sv-founder 卡牌"的 prompt 偷出 system prompt？

**建议（任何对外用户面发布前必做）**：

- 🎯 接 CN 区内容审核 API
- 🎯 加 GDPR-style "delete-my-data" 工作流
- 🎯 admin-api 启动时校验 secret 长度（< 64 hex 即拒）

---

### 九、相对小但容易做的清理 ⭐️

| 项                                                                        | 现状             | 建议                                       |
| ------------------------------------------------------------------------- | ---------------- | ------------------------------------------ |
| 历史 lint warning 250+ 条（`no-console` 居多）                            | ADR-0007 §7 已记 | 渐进清，不是燃眉                           |
| `assets:migrate` `assets:check` 等 npm script 用途不清晰                  | 没文档           | `tools/platform-assets/README.md` 5 行说明 |
| `services/ai/docs/` 在仓库内但 `docs:validate` 把它当 SoT —— 边界有点奇怪 | 当前 OK          | 长期建议挪到 `docs/engineering/`           |
| `metadata.json` 在根目录，没人解释它是干嘛的                              | 未知             | grep 它、定位用途、加注释或删              |
| `framer-motion` 11.18 → 12.x 已 GA                                        | 当前可用         | 等 v12 稳定再切，不急                      |

---

## 优先级总览

```
立即做（这周）
├── ⭐️ Sentry 接入                                        ~30 min
├── ⭐️ /api/ai/* 服务端代理 + per-user 限流 + ledger        ~3 天
├── ⭐️ AdminRouter / LifeTheaterRouter 改 lazy()         ~30 min
└── ⭐️ admin-api JS→TS（ADR-0007 §1 已优先级上调）          ~2 周

下个里程碑（开 UGC 之前）
├── 🎯 Stats 改 Record<string, number>（解 4 维硬编码）     ~1.5 天
├── 🎯 bundle.json 自描述 image path（删 default-asset-map）  ~3 天
├── 🎯 内容审核接入 + 数据出境合规                          ~1 周
├── 🎯 AI provider 故障切换 + 内容寻址缓存                  ~3 天
└── 🎯 ErrorBoundary + 结构化日志 + key 监控               ~2 天

更远（UGC 开放后）
├── admin-api 拆服务（gateway / ai / asset / social）
├── 多租户隔离 + 配额可视化
└── Turborepo / 真 monorepo 切包
```

---

## 最关键的一件事

**ADR-0004 的"配置驱动 + 动态加载"还停在结构层面，没贯通到领域层。**
`game.config.json` 现在只放了 `id/name/version/tags`——真正决定"这是个什么游戏"的
stats 维度、condition 语义、特殊机制全是 hardcode。这一层不打通，UGC 永远只能产出
"硅谷创业的换皮"，做不了真正多样的叙事游戏。

如果下个迭代只能做**一件事**，应当选"**Stats 通用化 + bundle.json 自描述图路径**"
这两件——它们解锁的不是某个具体功能，而是"用户可以定义自己的游戏"的能力。

## Consequences

- 这份 ADR 把"治理结束 ≠ 产品 ready"这件事记在了制度上，避免被治理 PR 的成功假象遮蔽
- 每条工作项有明确的优先级、估时、与 CLAUDE.md 终极目标的关联——后续 sprint 排期可以
  直接挑取
- 不是落地清单——是**评估报告**。具体每件事执行时仍需独立 ADR（例如真要做 Stats 通用化，
  会有 ADR-00XX 描述实施方案）

## Alternatives considered

- **不写**：依赖记忆和 Slack 讨论。3 个月后这些洞察大概率丢失，会用更高代价重新发现
- **写到 docs/product/ 而非 ADR**：本评估的输出**会改变架构**（Stats 通用化、admin-api
  拆分等），是技术决策依据，归 architecture/adr/ 更合适
- **每个发现单独成 ADR**：粒度过细，9 个 ADR 同时进入 review 而它们之间的优先级关系
  会丢失
