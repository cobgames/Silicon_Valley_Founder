# 快速开始

欢迎来到 Project Sanctuary！本指南将帮助你在 5 分钟内启动项目。

---

## 📋 前置要求

### 必需
- **Node.js**: 18.0 或更高版本
- **npm** 或 **pnpm**: 最新版本
- **Git**: 用于版本控制

### 推荐
- **VS Code**: 推荐的代码编辑器
- **VS Code 插件**:
  - ESLint
  - Prettier
  - TypeScript and JavaScript Language Features

---

## 🚀 快速启动

### 1. 克隆项目

```bash
git clone <repository-url>
cd Silicon_Valley_Founder
```

### 2. 安装依赖

```bash
npm install
```

或使用 pnpm（推荐，更快）:

```bash
pnpm install
```

### 3. 配置环境变量

创建 `.env.local` 文件：

```bash
cp .env.example .env.local
```

编辑 `.env.local`，添加你的 Gemini API Key：

```
GEMINI_API_KEY=your_api_key_here
```

> 💡 **获取 API Key**: 访问 [Google AI Studio](https://ai.google.dev/) 获取免费的 Gemini API Key

### 4. 启动开发服务器

```bash
npm run dev
```

服务器将在 `http://localhost:3000` 启动。

### 5. 打开浏览器

访问 `http://localhost:3000`，你应该能看到平台首页。

---

## 🎮 体验游戏

### 方式 1: 平台模式
1. 访问 `http://localhost:3000`
2. 浏览游戏列表
3. 点击任意游戏开始

### 方式 2: 直接进入游戏
访问 `http://localhost:3000?app=life-theater` 进入沉浸式游戏模式。

---

## 📁 项目结构

```
Silicon_Valley_Founder/
├── apps/                  # 应用入口
│   ├── platform-web/      # 平台模式
│   └── life-theater-web/  # 沉浸模式
├── projects/              # 游戏项目
│   ├── sv-founder/        # 硅谷创业者
│   ├── midlife-reboot/    # 中年重启
│   └── warring-realms/    # 战国时代
├── domain/                # 游戏引擎
├── components/            # UI 组件
├── views/                 # 视图
├── services/              # 业务服务
├── data/                  # 游戏数据
└── content/               # 游戏内容
```

---

## 🛠️ 常用命令

### 开发
```bash
npm run dev              # 启动开发服务器 (localhost:3000)
npm run dev:lan          # 启动局域网服务器 (0.0.0.0:8000)
```

### 构建
```bash
npm run build            # 生产构建
npm run preview          # 预览生产构建
```

### 代码质量
```bash
npm run typecheck        # TypeScript 类型检查
npm run lint             # ESLint 检查 (如果配置)
```

### 工具
```bash
npm run validate:pack -- --input <path>   # 验证游戏配置
```

---

## 🎯 下一步

### 新手推荐路径

#### 1. 了解项目
- 📖 阅读 [项目概述](../CLAUDE.md)
- 🏗️ 了解 [技术架构](../TECH_ARCHITECTURE_REVIEW.md)

#### 2. 探索代码
- 🎮 查看 `projects/sv-founder/` 了解游戏结构
- 🎨 查看 `components/` 了解 UI 组件
- ⚙️ 查看 `domain/engine/` 了解游戏引擎

#### 3. 创建你的第一个游戏
- 📝 跟随 [创建新游戏](../05-Game-Development/Creating-New-Game.md) 教程
- 🎴 学习 [卡牌设计](../05-Game-Development/Card-Design-Guide.md)

#### 4. 深入学习
- 🤖 探索 [AI 集成](../06-AI-Integration/README.md)
- 📱 了解 [跨平台开发](../CROSS_PLATFORM_ROADMAP.md)

---

## 🐛 常见问题

### 问题 1: 端口被占用

**错误信息**: `Port 3000 is already in use`

**解决方案**:
```bash
# 方法 1: 使用其他端口
npm run dev -- --port 3001

# 方法 2: 杀死占用端口的进程
# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# macOS/Linux
lsof -ti:3000 | xargs kill -9
```

### 问题 2: 依赖安装失败

**错误信息**: `npm ERR! peer dependency conflict`

**解决方案**:
```bash
# 使用 legacy-peer-deps
npm install --legacy-peer-deps

# 或者使用 pnpm (推荐)
pnpm install
```

### 问题 3: TypeScript 错误

**错误信息**: `Cannot find module '@/...'`

**解决方案**:
1. 确保 `tsconfig.json` 配置正确
2. 重启 VS Code
3. 运行 `npm run typecheck` 检查

### 问题 4: Gemini API 错误

**错误信息**: `API key not valid`

**解决方案**:
1. 检查 `.env.local` 文件是否存在
2. 确认 API Key 正确
3. 重启开发服务器

---

## 💡 开发技巧

### 1. 热重载
修改代码后，浏览器会自动刷新。如果没有，尝试：
- 刷新浏览器 (Ctrl/Cmd + R)
- 重启开发服务器

### 2. 调试
使用浏览器开发者工具：
- Chrome DevTools: F12 或 Ctrl/Cmd + Shift + I
- React DevTools: 安装浏览器扩展

### 3. 代码格式化
推荐使用 Prettier：
```bash
npm install -D prettier
npx prettier --write .
```

### 4. Git 工作流
```bash
# 创建新分支
git checkout -b feature/my-feature

# 提交更改
git add .
git commit -m "feat: add new feature"

# 推送到远程
git push origin feature/my-feature
```

---

## 📚 相关文档

- [安装指南](Installation.md) - 详细的安装说明
- [开发指南](Development.md) - 开发工作流和最佳实践
- [项目概述](../CLAUDE.md) - 项目定位和架构
- [技术架构](../TECH_ARCHITECTURE_REVIEW.md) - 技术架构详解

---

## 🆘 获取帮助

### 遇到问题？
1. 查看 [故障排查](../10-Operations/Troubleshooting.md)
2. 搜索 [GitHub Issues](https://github.com/.../issues)
3. 提交新的 Issue

### 需要支持？
- 📧 Email: support@...
- 💬 Discord: ...
- 📖 文档: [docs/README.md](../README.md)

---

**恭喜！** 🎉 你已经成功启动了 Project Sanctuary。现在开始探索和创建吧！
