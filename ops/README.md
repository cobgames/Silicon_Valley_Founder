---
title: 'Ops 入口 (Docker / 对象存储 / 环境)'
status: active
owner: 'atticus'
last_updated: '2026-05-06'
source_of_truth: yes
---

# ops/

本仓库的部署 / 运行时基础设施都在这里。**所有源码相关的文件都放在 `src/`，
此目录只放 Docker、env 模板、备份产物。**

## 目录

```
ops/
├── docker/                                  # docker compose 配置
│   ├── compose.cn.local.yml                 # CN 区本地一键起服（Postgres + Redis + MinIO）
│   ├── compose.cn.singlehost.yml            # CN 区生产单机部署（含 admin-api、nginx）
│   └── nginx.cn.singlehost.conf
├── env/                                     # 环境变量模板（不存真凭证，*.example）
│   ├── cn.local.app.env.example             # admin-api 本地用：DB / Redis / MinIO
│   ├── cn.local.infra.env.example           # docker-compose 用：端口、root 凭证
│   └── cn.prod.app.env.example              # 生产 admin-api 用（OSS_DRIVER=aliyun 等）
└── backups/                                 # 运行时数据快照（git LFS 候选）
    └── minio-volume-backups/
        └── *.tgz
```

## 本地一键起本地基础设施

```bash
# 起 Postgres / Redis / MinIO（compose.cn.local.yml）
npm run infra:cn:up

# 跑 SQL 迁移
npm run db:migrate:cn

# 起 admin-api（读 ops/env/cn.local.app.env）
npm run admin-api:dev:cn

# 起前端（默认 CN 模式）
npm run dev:cn
```

停 + 清干净：

```bash
npm run infra:cn:down       # 仅停容器
npm run infra:cn:reset      # 停 + 删卷（注意：会删 MinIO 数据）
```

## 对象存储抽象

存储桥在 `src/apps/admin-api/modules/storage/`：

| 驱动     | 实现                  | 用于             |
| -------- | --------------------- | ---------------- |
| `minio`  | `minioStorage.js`     | 本地 / CN 区单机 |
| `aliyun` | `aliyunOssStorage.js` | CN 区生产        |

切换由 `OSS_DRIVER` env var 决定（见 `cn.local.app.env.example`、`cn.prod.app.env.example`）。

### 本地默认（MinIO）

- API: `http://127.0.0.1:9000`
- Console: `http://127.0.0.1:9001`（用户名 / 密码 = `minioadmin` / `minioadmin`）
- 默认 bucket: `sanctuary-dev`（在 `cn.local.infra.env.example` 中配置）
- 卷快照目录: `ops/backups/minio-volume-backups/`

### 切到生产 OSS

`ops/env/cn.prod.app.env.example` 已示例好阿里云 OSS 的所需变量：

```
OSS_DRIVER=aliyun
ALI_OSS_REGION=cn-hangzhou
ALI_OSS_BUCKET=...
ALI_OSS_ACCESS_KEY_ID=...
ALI_OSS_ACCESS_KEY_SECRET=...
ALI_OSS_ENDPOINT=oss-cn-hangzhou.aliyuncs.com
```

## 路径变更（迁移后）

ADR-0003 之后的路径调整：

| 旧                           | 新                                  |
| ---------------------------- | ----------------------------------- |
| `apps/admin-api/server.js`   | `src/apps/admin-api/server.js`      |
| `data/minio-volume-backups/` | `ops/backups/minio-volume-backups/` |

`ops/docker/*.yml` 与 `scripts/infra/*.mjs` / `scripts/db/*.mjs` / `scripts/release/*.mjs` / `scripts/admin-api/*.mjs` 已同步更新到新路径。

> 历史脚本本是 POSIX `.sh`（Mac 上写的）。ADR-0008 把它们全部改写成 `.mjs`，PowerShell / cmd / bash 任何 shell 下 `npm run xxx` 都能跑，无需 Git Bash。

## 切勿忘记

- `OSS_DRIVER`、`MINIO_*`、`ALI_OSS_*`、`AUTH_*_SECRET` 这些是**服务端凭证**，绝不允许进入客户端 bundle（参见 ADR-0002）。
- 任何 `*.env` 文件都列在 `.gitignore`；提交模板时使用 `*.env.example`。
- 数据卷备份（`ops/backups/`）建议未来上 git LFS——目前 `.tgz` 直接进 git，卷大后会拖慢 clone。
