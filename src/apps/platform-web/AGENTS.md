# platform-web · Agent Guidance

玩家入口（"大厅" / 探索 / 商店 / 进游戏）。直接面向终端用户。

## 在这里改代码必读

### 1. 这里是玩家代码，不是 admin

- **不要 `import` 任何 `@app/admin-web/*`** —— 那会把 admin bundle 带进玩家页面
- **不要写需要鉴权的逻辑** —— platform-web 的请求不带 admin token

### 2. 任何用户可见的图都用 `<SafeImage>`

`@shared/components/SafeImage.tsx` 自带错误兜底 + 渐显过渡。
原始 `<img>` 会让加载失败时静默白框。

### 3. 卡牌图片解析链路

游戏内卡牌图通过 `getAssetMapImageSrc(projectId, card.id, 'image')` 拿（见
`@core/assetMap`）。优先级：

1. localStorage `admin_asset_map_v1`（admin 在浏览器里改过的）
2. `snapshotAssetMapStore`（包含 `default-asset-map.json` 启动时灌的默认 + admin
   "Publish" 后 hydrate 的 snapshot）
3. 都没命中 → fallback 到 `GameCard.tsx` 里的 DiceBear avatar SVG

`default-asset-map.json` 由 `scripts/db/build-default-assetmap.mjs` 扫
`public/Assets/projects/` 生成；改 Assets 目录后跑 `npm run db:build-asset-map`
重建。

### 4. 路由懒加载（计划中）

当前 `src/index.tsx` 顶层 `import` 了 `AdminRouter` / `LifeTheaterRouter`，玩家
也会下载它们。[ADR-0009 §5](../../../docs/architecture/adr/0009-product-evolution-audit.md)
计划把它们改成 `React.lazy()`。新增 sibling app 时直接走 lazy。

### 5. 大视图拆分

`SupplyView.tsx` (31KB) `LoungeView.tsx` (23KB) `MenuView.tsx` (15KB) 已记入
[ADR-0007 §3](../../../docs/architecture/adr/0007-deferred-followups.md) 待拆分。
**改这些视图的功能时**，按"先写快照测试，再抽 section / dialog / sheet"路线走，
顺手降低耦合。

## 路径速查

```
src/apps/platform-web/
├── PlatformApp.tsx
├── PlatformRouter.tsx
├── platform.css
├── components/
│   └── Navigation.tsx
└── ...
```

主要视图在 `@shared/views/`（与 life-theater-web 复用）：

```
src/shared/views/
├── DreamView.tsx          # 进游戏前的入场动画
├── ExploreView.tsx        # 探索 / 浏览
├── GameView.tsx           # 游戏主界面
├── EndingView.tsx
├── EndingSpotlightView.tsx
├── GraveyardView.tsx      # 历史结局收藏
├── LoungeView.tsx         # 社区
├── MenuView.tsx
├── ShopView.tsx
├── SpaceView.tsx          # 个人空间
├── SupplyView.tsx
├── ProjectContainer.tsx   # 包装具体游戏的 lazy entry
├── lounge/                # lounge 子视图
├── shared/
└── ui/
```

## 常见误区

- ❌ 在玩家组件里直接 `fetch('/api/admin/...')` —— admin 路径需要 admin token
- ❌ 写新 view 时直接 `console.error('debug', user)` —— 用 SafeImage / 全局 ErrorBoundary
  （ErrorBoundary 计划中，ADR-0009 §5）
- ❌ 在 view 里直接 `useGameEngine` 操作 —— 通过 `views/ProjectContainer.tsx` 启动
