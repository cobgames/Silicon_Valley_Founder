# Platform Web

## 文档入口

- 仓库文档入口：`docs/README.md`
- 工程文档：`docs/engineering/platform-implementation-guide.md`
- 文档治理规则：`docs/standards/documentation-policy.md`

## 适用范围

- `apps/platform-web` 主产品 Web 壳层
- H5/PC 响应式路由、导航与页面容器
- 默认主入口路径：`/`

## SoT 指向

- 以代码实现为准：`apps/platform-web/PlatformApp.tsx`、`apps/platform-web/PlatformRouter.tsx`
- 平台联动约束以 `docs/engineering/platform-quick-reference.md` 为准

## 启动

```bash
npm run dev
```

访问：`http://localhost:3000/`

## 最后更新时间

- 2026-02-21
