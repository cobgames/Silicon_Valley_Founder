# Mobile Shell (Capacitor iOS)

## 文档入口

- 仓库文档入口：`docs/README.md`
- 运维与发布：`docs/operations/README.md`
- 文档治理规则：`docs/standards/documentation-policy.md`

## 适用范围

- iOS 壳层打包与桥接模块
- IAP 验签桥接与 Push/Apple/WeChat/One-Click 登录桥接

## SoT 指向

- 壳层行为以代码为准：`apps/mobile-shell/src/*.js`、`apps/mobile-shell/capacitor.config.json`
- 钱包与认证业务约束以后端模块为准

## 快速使用

```bash
cd apps/mobile-shell
npm install
npm run build:web
npm run sync:ios
npm run open:ios
```

## 最后更新时间

- 2026-02-21
