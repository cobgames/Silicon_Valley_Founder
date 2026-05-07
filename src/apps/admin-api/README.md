# Admin API

## 文档入口

- 仓库文档入口：`docs/README.md`
- 运维与部署：`docs/operations/README.md`
- 文档治理规则：`docs/standards/documentation-policy.md`

## 适用范围

- `apps/admin-api` 服务端接口与路由模块
- 认证、钱包、AI、社交、贴纸、通知、支付相关 API
- 本地与 CN 环境联调的后端入口

## SoT 指向

- 服务接口与行为以代码与路由模块为准：`apps/admin-api/server.js`、`apps/admin-api/modules/**`
- 文档层真源：`docs/operations/README.md` 与对应专题文档

## 启动

```bash
npm --prefix apps/admin-api install
npm run admin-api:dev
```

默认地址：`http://127.0.0.1:8787`

## 最后更新时间

- 2026-02-21
