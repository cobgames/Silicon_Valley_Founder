# admin-web · Agent Guidance

Studio / 管理后台前端。**不允许在此处出现的内容会被普通玩家看到**——admin-web 入口
是 `/admin` 路径，由 `src/index.tsx` 路由分流，但**当前与 platform-web 同 bundle**
（[ADR-0009 §5](../../../docs/architecture/adr/0009-product-evolution-audit.md) 待优化）。

## 在这里改代码必读

### 1. localStorage 是当前 admin 状态的真理

- `admin_asset_map_v1` 存放 admin 编辑的 asset 映射
- 跨浏览器 / 跨机器**不可继承**——不要把它当成持久化层
- 真发布给玩家的数据走 `/api/snapshots/publish`（落到磁盘）
- 现状是个**已知设计债**——ADR-0009 §4 计划把权威源切到 bundle.json 自描述

### 2. 调用 admin-api 必走类型化 SDK

`services/` 下面有一组 `adminAIService.ts` `adminPublishApi.ts` 等。新 endpoint
应该：

1. 先在 `packages/api-contract/src/` 加 schema
2. 然后在 `services/<x>.ts` 里 import schema、用 `z.infer` 派生类型、写 fetch 包装
3. **不要**让组件直接 `fetch('/api/...')` —— 走 service 层

### 3. PromptWorkstation 是核心编辑器

`components/shared/PromptWorkstation.tsx` 处理 prompt 版本管理 / AI 生成 / 最终化。
改它要谨慎——它是 admin 工作流最常用的入口。新增功能优先**外挂**而非修改该文件。

### 4. 每个新组件先想"未登录用户能不能看"

admin 路由有鉴权，但要防止子组件被 platform-web 误用而泄漏管理 UI。
组件文件名前缀 `Admin*`、放在 `apps/admin-web/components/` 内、不导出到
`@shared/components/`。

## 路径速查

```
src/apps/admin-web/
├── AdminApp.tsx
├── AdminRouter.tsx
├── routes.ts
├── admin.css
├── components/
│   ├── community/         # lounge / 通知 / reports
│   ├── detail/            # 资产详情视图
│   ├── layout/            # AdminLayout / Sidebar / 模型设置
│   ├── list/              # 资产列表
│   ├── platform/          # 平台资源 manifest 管理
│   └── shared/            # 跨组件复用（PromptWorkstation / ImageGallery / VersionTimeline）
├── services/              # admin-api SDK 包装
├── stores/                # zustand 状态
└── types.ts               # admin-only 类型
```

## 常见误区

- ❌ 把 admin-only 类型导出到 `@shared/types` —— 把它们藏在 `apps/admin-web/types.ts`
- ❌ 直接读写 `core/assetMap.ts` 的 store —— 通过 `services/adminStorage.ts` 走业务 API
- ❌ 用浏览器原生 `prompt()` `confirm()` —— 用项目内的统一 modal 组件
