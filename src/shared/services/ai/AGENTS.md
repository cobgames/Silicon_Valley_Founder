# services/ai · Agent Guidance

AI provider 抽象层。当前支持文本（Gemini / OpenAI / Ollama / Claude）+ 图像
（Gemini / Stable Diffusion / Banana / DiceBear）。
基础设施层（cache / retry / rateLimit / queue）已落地并有单测。
**未来面向 UGC 的关键改造在 [ADR-0009 §2](../../../../docs/architecture/adr/0009-product-evolution-audit.md)**。

## 在这里改代码必读

### 1. 安全约束（ADR-0002）

- **绝不**在浏览器代码读取任何 `*_API_KEY` / `*_SECRET` / `*_TOKEN`。
  `config.ts` 的 `getEnv()` 已内置浏览器守护，会一次性 warn 并返回 undefined。
- **绝不**在前端代码直接 `import` provider（`GeminiTextProvider` 等）。
  前端只用通过 admin-api `/api/ai/*` 代理。
- 每条 AI 调用必须用 `@sanctuary/api-contract` 的 schema 推导 request/response 类型，
  不要手写 interface（避免和服务端漂移）。

### 2. 不要泄漏 prompt

`console.log(fullPrompt)` 是禁忌——prompt 可能包含用户隐私 / 商业敏感信息。
debug 时只 log:

- prompt 的 sha256 前 12 字符
- 长度 / token 估算
- provider / model
- 用户 id（如有）

### 3. provider 失败处理

- 单个 provider 5xx → 记日志 + 走 retry
- retry 用 `infrastructure/retry.ts` 的 `withRetry`，不要写自己的循环
- 内置 `shouldRetry` 默认只重试 5xx / RateLimit / Timeout。要改默认行为需在
  ADR 留痕

### 4. 速率限制

- 当前 `infrastructure/rateLimit.ts` 的 `TokenBucket` 是**全局**的，**不是
  per-user**——这是已知不足（ADR-0009 §2 P0 项）
- 不要在新代码里依赖 per-user 限流。等 ADR-0009 §2 落地后再引入

### 5. 缓存

- 当前 `infrastructure/cache.ts` 提供 `MemoryCache` 和 `IndexedDBCache`
- 不要在 cache key 里放 base64 图片二进制——只放元数据 + provider+model+prompt 的 hash
- ADR-0009 §2 计划用 `sha256(prompt + provider + model + seed + size)` 做内容寻址，
  尚未落地

## 子目录速查

```
src/shared/services/ai/
├── index.ts                    # 公开 API
├── types.ts                    # 通用类型（GeneratedImage 等）
├── config.ts                   # 配置加载 + 浏览器守护（ADR-0002）
├── verify.ts                   # 启动时连通性自检
├── providers/
│   ├── base.ts                 # Provider 基类
│   ├── text/
│   │   ├── ITextProvider.ts
│   │   ├── GeminiTextProvider.ts
│   │   ├── OpenAITextProvider.ts
│   │   ├── ClaudeTextProvider.ts
│   │   └── OllamaTextProvider.ts
│   └── image/
│       ├── IImageProvider.ts
│       ├── GeminiImageProvider.ts
│       ├── StableDiffusionProvider.ts
│       ├── BananaProvider.ts
│       └── DiceBearProvider.ts
├── pipelines/
│   ├── ImagePipeline.ts        # 多阶段图像生成 + 后处理
│   ├── PromptEnhancer.ts
│   └── AssetProcessor.ts
├── infrastructure/             # 单测覆盖中
│   ├── cache.ts                # ✅ 单测
│   ├── retry.ts                # ✅ 单测
│   ├── rateLimit.ts            # ✅ 单测
│   ├── queue.ts                # ⏳ 复杂，待补测
│   ├── errors.ts
│   └── index.ts
├── services/
│   ├── cardGenerator.ts        # 业务：单卡牌图生成
│   ├── imageGenerator.ts
│   ├── storyGenerator.ts       # 整故事弧生成
│   ├── gameBuilder.ts          # 整游戏配置生成（UGC 关键路径）
│   └── batchService.ts
├── storage/
│   ├── AssetStore.ts
│   ├── GenerationHistory.ts
│   └── types.ts
└── docs/                       # 实现笔记（视为 SoT，docs:validate 也校验它）
```

## 常见误区

- ❌ 在 `services/cardGenerator.ts` 直接 `console.log(request.prompt)` —— 见 §2
- ❌ 写新 provider 时绕过 `providers/base.ts` —— 基类负责重试/限流接入
- ❌ 在浏览器侧引入 provider —— `services/cardGenerator.ts` 这种业务接口
  应该被 admin-api 调用，不是浏览器
