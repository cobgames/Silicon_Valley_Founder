---
title: 'ADR-0008: 把 shell 脚本全部改写为 Node.mjs，消除跨平台债'
status: active
owner: 'atticus'
last_updated: '2026-05-06'
source_of_truth: yes
adr: 0008
adr_status: accepted
date: '2026-05-06'
authors: [atticus]
---

## Context

仓库的运维脚本最初在 macOS 上写的，全是 POSIX shell：

```
scripts/infra/{cn-up,cn-down,cn-reset}.sh
scripts/db/{migrate-cn,seed-cn}.sh
scripts/release/{build-cn,deploy-cn-single,rollback-cn-single}.sh
scripts/admin-api/dev-cn.sh
```

`package.json` 里 9 条 npm script 都是 `sh scripts/...`。

到 Windows 开发机上：

- PowerShell 不识别 `sh` 命令（`'sh' 不是内部或外部命令`）
- cmd.exe 同样不识别
- 必须配置 `npm config set script-shell` 指向 Git Bash，才能在 PowerShell 里跑

这是典型的"前任 Mac 用户的尾巴"，每个新 Windows 开发者都要踩一次坑。

## Decision

**把所有 9 个 `.sh` 改写为 Node `.mjs`，依赖移除（不再需要 `sh`、`bash`、Git Bash）。**

**同时清理 `package.json` 里另外两类 POSIX 残留：**

- `FOO=bar cmd` 内联 env 变量（`dev:cn` / `dev:global` / `build:cn` / `build:global`）
  → 用 [`cross-env`](https://www.npmjs.com/package/cross-env) 前缀（Windows / Mac / Linux 通吃）
- `sh -c 'npm run a & npm run b'` 并行（`dev:full`）→ 用
  [`concurrently`](https://www.npmjs.com/package/concurrently) 替代，并支持 Ctrl+C 一次干净停掉所有子进程

具体动作：

1. 新增共享辅助 `scripts/lib.mjs`：
   - `REPO_ROOT` —— 仓库根路径（替代 `ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"`)
   - `loadEnvFile(path)` / `applyEnv(map)` —— 替代 `set -a; source file; set +a`
   - `resolveEnvFileWithFallback(primary, fallback)` —— 替代 `[[ -f ... ]] || ...`
   - `run(cmd, args, opts)` —— `spawnSync` 包装，跨平台处理 `npm.cmd` / `docker.exe`
   - `capture(cmd, args)` —— 静默 spawn 用于探测（如 `docker info`、`docker inspect`）
   - `requireDockerRunning()` —— `docker info` 探测 + 友好错误
   - `pullImageWithFallback(image, mirrors)` —— 镜像主源 + CN 镜像备源
   - `waitHealthy(name)` —— 轮询容器健康状态
2. 9 个 `.sh` 一对一改成 `.mjs`，逻辑保持等价
3. `package.json`: `sh scripts/<x>.sh` → `node scripts/<x>.mjs`
4. 删除原 `.sh` 文件

跨平台关键点：

- `npm` 在 Windows 上是 `npm.cmd`；`spawn` 不带 `shell: true` 时找不到。`lib.mjs`
  里在 `process.platform === 'win32'` 时加 `.cmd` 后缀。
- 不使用 `shell: true`（防注入 + 避开 cmd.exe 的引号语义）
- 不使用 `bash`-isms：`mapfile`、heredoc、`<( ... )` 都换成 Node 同构 API（`fs.readdirSync`
  / 直接 import / `spawnSync`）

## Consequences

- **Windows / Mac / Linux 任何 shell 下 `npm run xxx` 全部直接可用**，不需要再装 Git Bash 或配 `script-shell`
- 9 条 npm script 行数 -50%（不再绕 sh 一层）
- 失去了 `set -e` / pipefail 这类 shell 内建的"出错即停"——但 `lib.mjs` 的 `run()` 默认抛错有同效
- 唯一保留 Linux 假设的两条：`release:cn:deploy` / `release:cn:rollback` 调用 `rsync`，
  那是生产部署，本就只在 Linux 服务器跑（脚本头部已注明）

## Alternatives considered

- **方案 A**：让用户跑 `npm config set script-shell "C:\Program Files\Git\bin\bash.exe"`。
  零改代码，但是个人配置，新人入坑还是踩同样的坑。
- **方案 B**：把 `sh scripts/...` 替成 `bash scripts/...`，要求所有人装 Git Bash。
  比 A 好一点，文件夹有 README 提示就能解决，但仍依赖外部工具链。
- **方案 C**（本 ADR）：彻底改写为 Node 脚本，依赖只剩 Node（已经必备）。**采纳**——
  长期债清掉，新人 onboarding 少一步说明。
