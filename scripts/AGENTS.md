# scripts · Agent Guidance

仓库脚本目录。运维 / 迁移 / 一次性工具放这里。

## 在这里写脚本必读

### 1. 跨平台 .mjs 强制（ADR-0008）

- **绝不**写新的 `.sh` 脚本——历史 9 个 `.sh` 已全部改写为 `.mjs`
- **绝不**用 `bash` / `sh` 特有语法（heredoc / `set -a; source` / `mapfile` / `<( ... )`）
- 写脚本就是 ESM `.mjs`，对外通过 `node scripts/<...>.mjs` 调用，
  package.json npm script 写 `"node scripts/<...>.mjs"` 而不是 `"sh ..."`

### 2. 用 `lib.mjs` 共享原语

`scripts/lib.mjs` 提供：

- `REPO_ROOT` —— 仓库根的绝对路径（用 `import.meta.url` + `fileURLToPath` 安全解析）
- `loadEnvFile(path)` / `applyEnv(map)` —— `KEY=VALUE` 文件加载
- `resolveEnvFileWithFallback(primary, fallback)` —— 主路径 → 示例文件 fallback
- `run(cmd, args, options)` —— `spawnSync` 包装，inherit stdio
- `capture(cmd, args, options)` —— 静默 spawn 用于探测
- `requireDockerRunning()` —— `docker info` 健康检查
- `pullImageWithFallback(image, mirrors)` —— 镜像主源 + 备源
- `waitHealthy(containerName)` —— 容器健康轮询
- `INFRA_PATHS` / `composeArgs(...)` —— compose 文件 + env 文件标准前缀

新脚本**必须**用 `lib.mjs` 的 `run` / `capture`，不要自己 `spawn`。

### 3. Windows 兼容关键

`lib.mjs` 的 `run` / `capture` 已处理：

- `npm` / `npx` / `pnpm` / `yarn` 在 Windows 上是 `.cmd` 文件，必须 `shell: true`
- `docker` / `curl` / `tar` 是 `.exe`，**必须** `shell: false`（否则 `{}` `<` `>` 字符
  被 cmd.exe 吃掉）
- `lib.mjs::needsShellOnWindows()` 已收窄到只对 `.cmd` shim 启用 shell

**永远不要**自己写 `spawnSync(cmd, args, { shell: true })`——会重新引入 ADR-0008
修过的 bug。

### 4. `npm.cmd` 跑出来会有 DEP0190 warning

Node 25+ 对 `shell: true + args 数组` 拼接发 deprecation warning。这是已知瑕疵，
不影响功能。如果未来要消除，引入 `cross-spawn`（5KB devDep，专治此问题）。

### 5. 一次性脚本归档

- 一次性迁移脚本放 `scripts/migrations/<YYYY-MM>-<topic>.mjs`，文件头注释说明何时用过
- 跑过一次后**不要删**——对应 PR 的 review 上下文需要它

## 子目录速查

```
scripts/
├── lib.mjs                            # 共享原语（必读）
├── infra/
│   ├── cn-up.mjs                      # 起本地 Docker（pg+redis+minio）
│   ├── cn-down.mjs
│   └── cn-reset.mjs
├── db/
│   ├── migrate-cn.mjs                 # SQL 迁移
│   ├── seed-cn.mjs                    # 种子数据
│   ├── restore-minio.mjs              # 从 .tgz 恢复 MinIO 卷
│   ├── backup-minio.mjs               # 打 MinIO 卷快照
│   └── build-default-assetmap.mjs     # 扫 public/Assets/projects/ 生成默认 assetMap
├── admin-api/
│   └── dev-cn.mjs                     # 起 admin-api（载入 cn env）
├── release/
│   ├── build-cn.mjs                   # 构建 CN 区前端 + 安装 admin-api 生产依赖
│   ├── deploy-cn-single.mjs           # 单机部署（仅 Linux 生产）
│   └── rollback-cn-single.mjs
├── migrations/                        # 一次性迁移脚本（不删）
│   ├── 2026-05-rewrite-imports.mjs
│   └── 2026-05-fix-overrewrites.mjs
└── playground/                        # 手工冒烟用 HTML，不是测试套件
    ├── README.md
    ├── test-platform.html
    └── test-game-save.html
```

## 常见误区

- ❌ 写 `child_process.exec('command with args')` —— 用 `lib.mjs::run`
- ❌ 写 `process.cwd()` 假设是仓库根 —— 用 `lib.mjs::REPO_ROOT`
- ❌ 写 `fs.readFileSync('.env')` 自己解析 —— 用 `lib.mjs::loadEnvFile`
- ❌ 在脚本顶部直接调 docker 而不先 `requireDockerRunning()` —— 错误信息会很神秘
