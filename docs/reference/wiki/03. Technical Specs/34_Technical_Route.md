# 34_Technical_Route.md

**项目名称：** Project Sanctuary  
**文档类型：** 技术路线 / 架构路线 (Technical Route)  
**版本：** v1.0

---

## 中文 (CN)

### 1. 边界声明（独立项目）

Project Sanctuary 是一个**完全独立**的产品与技术工程。本路线文档不假设任何外部平台/宿主/插件体系，也不依赖其他项目的架构前提。若仓库中存在历史/示例性代码或文档概念，仅视为可参考素材，必须在本项目范围内重新论证后才能采用。

### 2. 首发形态（同一套代码，多端交付）

首发同时覆盖：

- **H5（移动端优先）**：核心体验载体。
- **PWA**：离线缓存、快捷入口、可选推送（视平台能力与政策）。
- **套壳 App（WebView）**：统一 iOS/Android 容器能力（推送、IAP/支付桥、文件系统权限、Haptics 等），作为增强交付形态。

设计原则：

- **App-like** 优先（沉浸式强交互），不以 SEO/SSR 为目标。
- **渐进增强**：按设备能力分级动效/音频/模糊/粒子，保证低端机可用。

### 3. 前端技术选型与分层

建议路线（以可维护/可扩展为优先）：

- **React + TypeScript**：业务与组件层。
- **动效层**：以 Framer Motion 统一“仪式感”节奏，避免多套动画系统混用。
- **数据层**：服务端状态（请求/缓存/重试/失效）与 UI 状态分离。
- **能力层（Device Capabilities）**：音频、触觉、推送、文件系统等统一封装，按端降级。

关键分层（概念）：

- `Domain`：规则包/卡牌/结局/标签/作品等核心模型。
- `Services`：生成服务、内容审核、资产服务、埋点、推荐/分发。
- `UI`：Explore/Dream/Supply/Space/Lounge 等模块的交互与表现。

### 4. 后端路线（“资产与经济一致性”优先）

后端的第一原则：**所有经济与资产变更必须可审计、可回放、可追责**。

建议采用：

- **PostgreSQL** 为唯一事实源（余额、库存、抽卡日志、送礼日志、生成任务、作品发布版本）。
- **受控写入 API**：扣费/发货/回收/送礼/发布等敏感操作只允许走服务端事务。
- **幂等性**：所有扣费/发货类接口必须支持 `idempotency_key`，避免重试导致重复扣费/重复发货。

### 5. AI 生成路线（可插拔 Provider）

首发使用“现成提供 API 的图像生成服务”，但必须从第一天就按“可替换”设计：

- `ImageGenProvider` 抽象：提交任务、查询状态、取回结果、取消任务、成本估算。
- 任务化：生成不是同步返回，而是 `job -> status -> result` 流程。
- 护栏：缓存/去重、限流/配额、失败兜底（精选库）、内容审核链路。

### 6. 规则包与创作者生态（数据驱动 + 分级开放）

Project Sanctuary 的核心玩法模板（分支叙事 + 结局收集）应被“规则包（Ruleset Pack）”化：

- 规则包定义：允许的 stats、可用 tags、条件语法、卡牌结构、结局结构、权重与唯一性等。
- UGC 默认只开放“叙事皮肤 + 受限规则”；高级创作者/官方支持逐步开放更多控制权（自定义 tag、`trigger_ending`、`weight/unique/is_urgent`）。

### 7. 资产管线（强约束）

资产命名与目录结构必须升级为强约束：

- 本地/CI 扫描校验：命名、格式、分辨率、压缩质量、引用一致性。
- 自动生成 `asset-manifest`：作为前端加载与后端种子数据的唯一来源之一。
- “文件名=业务语义”与数据库字段（如 `image_url`）严格一致。

### 8. 观测与运营（先把“可控”做出来）

- 埋点 SDK：本地队列、断网补发、采样、隐私开关。
- 官方内容运营（Keeper）策略配置化：频控、分群、素材池、实验参数。
- 风控：UGC 发布分级 + 三层护栏 + 举报/屏蔽闭环。

---

## English (EN)

### 1. Boundary (Independent Project)

Project Sanctuary is a **fully independent** product and codebase. This technical route does not assume any external host/platform/plugin architecture. Any “platform-like” concepts found in the repository should be treated as optional reference material and must be re-validated within this project.

### 2. Launch Targets (One Codebase, Multi-Delivery)

The first release targets:

- **Mobile-first H5** as the primary runtime.
- **PWA** for offline caching, installable entry point, and optional push (policy-dependent).
- **WebView-wrapped App** for unified native capabilities (push, IAP/payment bridge, filesystem permissions, haptics).

Principles:

- App-like UX over SEO/SSR.
- Progressive enhancement with performance tiers.

### 3. Frontend Stack & Layers

Recommended direction:

- **React + TypeScript** for product UI and domain logic.
- **Framer Motion** as the single motion system for “ritual-like” interactions.
- Separate server state (fetch/cache/retry) from UI state.
- A unified capability layer for audio/haptics/push/filesystem with graceful fallbacks.

### 4. Backend (Consistency First)

Rule #1: all economy/asset mutations must be **auditable, replayable, and accountable**.

Suggested approach:

- **PostgreSQL** as the source of truth.
- Controlled write APIs with transactional guarantees.
- Idempotent payment/asset endpoints via `idempotency_key`.

### 5. AI Generation (Pluggable Providers)

Start with a ready-made image generation API, but design for provider replacement from day one:

- `ImageGenProvider` abstraction (submit/status/result/cancel/cost).
- Job-based workflow, not synchronous responses.
- Guardrails: caching/dedup, rate limits/quotas, graceful fallback library, moderation.

### 6. Ruleset Packs & Creator Ecosystem

The core gameplay template (branching narrative + ending collection) should be encapsulated as **Ruleset Packs**:

- Define allowed stats, tags, condition grammar, card/ending structure, weight/uniqueness policies.
- UGC starts with narrative skin + restricted rules; advanced creators gain more control gradually.

### 7. Asset Pipeline (Hard Constraints)

Asset naming and directory conventions must be enforced:

- Local/CI validation for naming/format/resolution/compression and reference integrity.
- Auto-generated `asset-manifest` as a single source of truth for both frontend and backend seeds.

### 8. Observability & Ops

- Analytics SDK with offline queue and privacy toggles.
- Config-driven official ops (“Keeper”): frequency control, segmentation, asset pools, experiments.
- Safety: graded publishing + guardrails + report/block loop.
