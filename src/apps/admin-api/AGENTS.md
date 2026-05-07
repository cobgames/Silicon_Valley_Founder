# admin-api · Agent Guidance

Express + Node.js 服务。承担 AI 代理 / 资产存储 / 鉴权 / 钱包 / 社区 / 内容发布。
**当前是仓库最大的技术债**——5755 行 JS、无 typecheck、无集成测试。
全量 JS→TS 迁移见 [ADR-0007 §1](../../../docs/architecture/adr/0007-deferred-followups.md)。

## 在这里改代码必读

### 1. 路径常量计算

本服务在 `src/apps/admin-api/`。`REPO_ROOT` 必须按文件深度精确计算：

| 文件位置               | 正确公式                                                |
| ---------------------- | ------------------------------------------------------- |
| `server.js`            | `path.resolve(__dirname, '..', '..', '..')`             |
| `modules/<x>.js`       | `path.resolve(__dirname, '..', '..', '..', '..')`       |
| `modules/<sub>/<x>.js` | `path.resolve(__dirname, '..', '..', '..', '..', '..')` |

**2026-05-06 这条规则被违反过**——Phase 3 把 `apps/` 迁到 `src/apps/` 时，
`__dirname/../..` 默默指向了 `src/`，导致全部 Asset 路径错位、玩家页面回落到 fallback 图。
事故详情：ADR-0007 §1。

复用方案：长期目标是引入一个共享 `findRepoRoot()` 工具（向上找 `package.json` 同级
最近的根 `package.json`），杜绝字面层级硬编码。在那之前，**每次新建 .js / .ts 文件
都务必显式注释当前文件的层级**。

### 2. API 契约

所有 `/api/*` route **必须**用 `@sanctuary/api-contract` 的 Zod schema 校验：

```js
import { ai } from '@sanctuary/api-contract';

app.post('/api/ai/text/generate', async (req, res) => {
  const parsed = ai.AITextGenerateRequestSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: { code: 'BAD_REQUEST', ... } });
  // ... 业务逻辑
});
```

不要手写校验。任何新 endpoint 必须先在 `packages/api-contract/src/` 加 schema。

### 3. JS → TS 迁移在进行中

- 新代码写 `.ts`，老代码逐文件迁移
- 新增的 `.ts` 文件用 `tsx` 运行（admin-api 的 `npm run dev` 已支持）
- 迁移单文件时，必须新增至少一条该 route 的集成测试（vitest + supertest），先于迁移落地

### 4. 不可以做的事

- **不**直接读取前端 localStorage（数据通过 admin-web 的 POST body 传入）
- **不**在代码里出现 `/Assets/...` URL 字符串——admin-api 是文件系统读，URL 是前端的事
- **不**用 `process.env.GEMINI_API_KEY` 之外的 AI key 名（统一从
  `src/shared/services/ai/config.ts` 取）
- **不** `console.log` 完整 prompt 或 API key——debug 用 hash 或前 10 字符

### 5. 数据库

- Postgres + 强制带迁移文件（`migrations/`）
- 不直接 `INSERT/UPDATE` 业务表——通过 `modules/repository/` 的封装
- 不要新加 `runtime_state` 这种通用 KV 列——业务实体应有独立强类型表

## 常见任务

| 任务                | runbook / 命令                                                            |
| ------------------- | ------------------------------------------------------------------------- |
| 新增 `/api/*` route | 先在 `packages/api-contract/src/` 加 schema → 再加 vitest 集成测试 → 实现 |
| 启本地 dev          | `npm run admin-api:dev:cn`                                                |
| 跑 SQL 迁移         | `npm run db:migrate:cn`                                                   |
| 排查启动失败        | TODO（`docs/guides/troubleshoot-admin-api.md`）                           |
| 改 OSS / MinIO 适配 | `modules/storage/`，配置在 `ops/env/cn.local.app.env`                     |

## 路径速查

```
src/apps/admin-api/
├── server.js              # express 入口（1828 行 —— 拆分中）
├── package.json           # 独立 package（依赖：pg, ioredis, minio, ali-oss）
├── migrations/            # SQL 迁移
└── modules/
    ├── ai.js              # /api/batch/image-jobs/* （生成任务）
    ├── auth/              # 微信 / Apple / SMS
    ├── repository/        # DB 抽象（Postgres / Supabase 双实现）
    ├── storage/           # OSS 抽象（MinIO 本地 / Aliyun 生产）
    ├── social.js          # lounge / 礼物 / 通知
    ├── moderation.js      # 内容审核（CN 区合规即将上线 — ADR-0009 §8）
    ├── leaderboard.js
    ├── notifications.js
    ├── push.js            # web push
    ├── stickers.js
    ├── wallet.js          # sparks 账本
    ├── payment.js         # IAP / 支付
    ├── dataStore.js       # JSON 文件存储（开发期/兜底）
    ├── routeHelpers.js    # locale / userId 解析
    └── constants.js
```
