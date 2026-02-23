# Project Sanctuary

Project Sanctuary 是一个面向叙事游戏创作与社区分发的产品工程仓库，覆盖 H5、PC 浏览器与 iOS 壳层。

## 快速启动

```bash
npm install
npm run admin-api:dev
npm run dev
```

CN 本地联调（Docker 基础设施）：

```bash
npm run infra:cn:up
npm run db:migrate:cn
npm run admin-api:dev:cn
npm run dev:cn
```

## 文档入口

- 主文档入口：[`docs/README.md`](docs/README.md)
- 迁移映射：[`docs/migration-map.md`](docs/migration-map.md)
- 归档索引：[`docs/archive/README.md`](docs/archive/README.md)

## 常用命令

```bash
npm run dev
npm run dev:cn
npm run dev:global
npm run typecheck
npm run docs:validate
npm run assets:migrate
npm run assets:validate
npm run build:cn
npm run build:global
```

## 系统资源项目（System Assets）

- 规范文档（SoT）：[`docs/engineering/system-assets-spec.md`](docs/engineering/system-assets-spec.md)
- 资源清单路径：
  - `content/platform-assets/lounge/v1/manifest.json`
  - `content/platform-assets/life-theater/v1/manifest.json`
  - `content/platform-assets/platform-shell/v1/manifest.json`
- 迁移与校验：
  - `npm run assets:migrate`
  - `npm run assets:validate`

## CN 认证联调开关

CN 个人开发者 MVP 默认策略：

- 主登录：微信授权
- 兜底：手机号验证码
- iOS：保留 Apple 登录（按钮优先级高于微信）
- 一键登录：代码保留但默认关闭

可通过 `.env.cn.local`（或 `ops/env/cn.local.app.env`）切换：

- `AUTH_CN_WECHAT_ENABLED=true`
- `AUTH_CN_WECHAT_PROVIDER=mock|real`
- `AUTH_CN_WECHAT_ALLOW_MOCK=true`
- `AUTH_CN_SMS_PROVIDER=mock|aliyun`
- `AUTH_CN_SMS_ALLOW_MOCK=true`
- `AUTH_CN_EMAIL_TEST_LOGIN=true`（仅开发环境可用）
- `AUTH_CN_ONE_CLICK_ENABLED=false`（默认关闭）

Mock -> Real 切换步骤：

1. 填写微信与短信供应商凭证（见 `.env.cn.example`）。
2. 将 `AUTH_CN_WECHAT_PROVIDER` 改为 `real`。
3. 将 `AUTH_CN_SMS_PROVIDER` 改为 `aliyun`。
4. 需要严格禁用 Mock 时，把 `AUTH_CN_WECHAT_ALLOW_MOCK` 与 `AUTH_CN_SMS_ALLOW_MOCK` 设为 `false`。
