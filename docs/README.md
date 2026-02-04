# Project Sanctuary 文档中心

**欢迎来到 Project Sanctuary！** 这是一个 AI 驱动的叙事游戏生成平台。

---

## 🚀 快速导航

### 新手入门
- **[快速开始](01-Getting-Started/README.md)** - 5分钟上手指南
- **[安装指南](01-Getting-Started/Installation.md)** - 环境配置
- **[开发指南](01-Getting-Started/Development.md)** - 开发工作流

### 核心文档
- **[项目概述](CLAUDE.md)** - 项目定位和架构总览
- **[技术架构评估](TECH_ARCHITECTURE_REVIEW.md)** - 技术总监视角的架构分析
- **[跨平台路线图](CROSS_PLATFORM_ROADMAP.md)** - H5 → APP → PC 演进路线
- **[后端演进策略](BACKEND_EVOLUTION_STRATEGY.md)** - Supabase → 自建服务器迁移路线
- **[平台抽象层实施](PLATFORM_IMPLEMENTATION_GUIDE.md)** - Supabase 集成完整指南
- **[文档体系](DOCUMENTATION_SYSTEM.md)** - 文档结构说明

---

## 📚 文档分类

### 1️⃣ 架构设计
了解项目的技术架构和设计决策。

- [架构总览](02-Architecture/README.md) - 三层架构模型
- [技术架构评估](TECH_ARCHITECTURE_REVIEW.md) - 优势、问题、优化建议
- [平台抽象层](02-Architecture/Platform-Abstraction.md) - 跨平台基础
- [状态管理](02-Architecture/State-Management.md) - Zustand 状态管理
- **[平台抽象层实施指南](PLATFORM_IMPLEMENTATION_GUIDE.md)** - ✅ Supabase 集成完整教程
- **[平台快速参考](PLATFORM_QUICK_REFERENCE.md)** - ✅ API 速查手册
- **[后端演进策略](BACKEND_EVOLUTION_STRATEGY.md)** - Supabase → 自建迁移路线

### 2️⃣ 跨平台开发
从 H5 到 APP 再到 PC 的完整路线。

- [跨平台路线图](CROSS_PLATFORM_ROADMAP.md) - 完整技术路线
- [Web 平台](03-Cross-Platform/Web-Platform.md) - H5 + PWA
- [移动端平台](03-Cross-Platform/Mobile-Platform.md) - React Native
- [桌面端平台](03-Cross-Platform/Desktop-Platform.md) - Tauri 编辑器

### 3️⃣ 游戏引擎
理解核心游戏机制和引擎设计。

- [引擎总览](04-Game-Engine/README.md) - 游戏引擎架构
- [核心概念](04-Game-Engine/Core-Concepts.md) - 四维属性、卡牌、条件、标签
- [卡牌系统](04-Game-Engine/Card-System.md) - 卡牌结构和逻辑
- [条件系统](04-Game-Engine/Condition-System.md) - 条件判断机制

### 4️⃣ 游戏开发
创建和发布你的游戏。

- [项目标准](project-standard.md) - 游戏接入规范
- [创建新游戏](05-Game-Development/Creating-New-Game.md) - 完整流程
- [游戏配置格式](05-Game-Development/Game-Config-Format.md) - bundle.json 详解
- [卡牌设计指南](05-Game-Development/Card-Design-Guide.md) - 设计最佳实践

### 5️⃣ AI 集成
利用 AI 生成游戏内容。

- [AI 集成总览](06-AI-Integration/README.md) - Gemini API 使用
- [卡牌生成](06-AI-Integration/Card-Generation.md) - AI 生成卡牌
- [图片生成](06-AI-Integration/Image-Generation.md) - AI 生成图片
- [Prompt 模板](06-AI-Integration/Prompt-Templates.md) - Prompt 工程

### 6️⃣ UGC 平台
用户生成内容平台（未来）。

- [UGC 平台总览](07-UGC-Platform/README.md) - 平台架构
- [创作者工具](07-UGC-Platform/Creator-Tools.md) - 编辑器功能
- [内容审核](07-UGC-Platform/Content-Moderation.md) - 审核机制
- [变现策略](07-UGC-Platform/Monetization.md) - 订阅和货币系统

### 7️⃣ API 参考
详细的 API 文档。

- [平台 API](08-API-Reference/Platform-API.md) - 平台抽象层 API
- [游戏引擎 API](08-API-Reference/Game-Engine-API.md) - 引擎接口
- [Store API](08-API-Reference/Store-API.md) - 状态管理 API
- [后端 API](08-API-Reference/Backend-API.md) - RESTful API（未来）

### 8️⃣ 设计规范
产品设计和美术规范。

- [系统设计](Project_Sanctuary_Wiki/01.%20Systems%20Design/) - 经济、Gacha、社交系统
- [UI/UX 设计](Project_Sanctuary_Wiki/02.%20UIUXDesign/) - 界面规范
- [美术资源](Project_Sanctuary_Wiki/04.%20Art%20%26%20Assets/) - 美术风格和资源规范
- [创作者工具](Project_Sanctuary_Wiki/06.%20Creator%20%26%20Modding/) - UGC 工具设计

### 9️⃣ 运营部署
生产环境部署和运营。

- [部署指南](10-Operations/Deployment.md) - 部署流程
- [监控指南](10-Operations/Monitoring.md) - 性能监控
- [故障排查](10-Operations/Troubleshooting.md) - 常见问题

---

## 🎯 按角色导航

### 👨‍💻 前端开发
1. [快速开始](01-Getting-Started/README.md)
2. [架构总览](TECH_ARCHITECTURE_REVIEW.md)
3. [创建新游戏](05-Game-Development/Creating-New-Game.md)
4. [平台 API](08-API-Reference/Platform-API.md)

### 🎨 游戏设计师
1. [游戏引擎总览](04-Game-Engine/README.md)
2. [卡牌设计指南](05-Game-Development/Card-Design-Guide.md)
3. [系统设计文档](Project_Sanctuary_Wiki/01.%20Systems%20Design/)
4. [UI/UX 规范](Project_Sanctuary_Wiki/02.%20UIUXDesign/)

### 🤖 AI 工程师
1. [AI 集成总览](06-AI-Integration/README.md)
2. [卡牌生成](06-AI-Integration/Card-Generation.md)
3. [图片生成](06-AI-Integration/Image-Generation.md)
4. [Prompt 模板](06-AI-Integration/Prompt-Templates.md)

### 🏗️ 架构师
1. [技术架构评估](TECH_ARCHITECTURE_REVIEW.md)
2. [跨平台路线图](CROSS_PLATFORM_ROADMAP.md)
3. [平台抽象层](02-Architecture/Platform-Abstraction.md)
4. [状态管理](02-Architecture/State-Management.md)

### 📱 移动端开发
1. [跨平台路线图](CROSS_PLATFORM_ROADMAP.md)
2. [移动端平台](03-Cross-Platform/Mobile-Platform.md)
3. [平台抽象层](02-Architecture/Platform-Abstraction.md)

### 💻 桌面端开发
1. [桌面端平台](03-Cross-Platform/Desktop-Platform.md)
2. [创作者工具](07-UGC-Platform/Creator-Tools.md)
3. [Tauri 集成](03-Cross-Platform/Desktop-Platform.md#tauri-集成)

---

## 📖 推荐阅读路径

### 路径 1: 新人入门 (1-2天)
1. ✅ [快速开始](01-Getting-Started/README.md)
2. ✅ [项目概述](CLAUDE.md)
3. ✅ [创建新游戏](05-Game-Development/Creating-New-Game.md)
4. ✅ [游戏引擎总览](04-Game-Engine/README.md)

### 路径 2: 深入架构 (3-5天)
1. ✅ [技术架构评估](TECH_ARCHITECTURE_REVIEW.md)
2. ✅ [三层架构](02-Architecture/README.md)
3. ✅ [平台抽象层](02-Architecture/Platform-Abstraction.md)
4. ✅ [状态管理](02-Architecture/State-Management.md)
5. ✅ [跨平台路线图](CROSS_PLATFORM_ROADMAP.md)

### 路径 3: 游戏开发实战 (1周)
1. ✅ [游戏引擎详解](04-Game-Engine/)
2. ✅ [创建新游戏](05-Game-Development/Creating-New-Game.md)
3. ✅ [游戏配置格式](05-Game-Development/Game-Config-Format.md)
4. ✅ [卡牌设计指南](05-Game-Development/Card-Design-Guide.md)
5. ✅ [AI 集成](06-AI-Integration/)

---

## 🔍 搜索文档

### 按主题搜索
- **架构**: [技术架构评估](TECH_ARCHITECTURE_REVIEW.md), [跨平台路线图](CROSS_PLATFORM_ROADMAP.md)
- **游戏引擎**: [引擎总览](04-Game-Engine/README.md), [卡牌系统](04-Game-Engine/Card-System.md)
- **开发指南**: [创建新游戏](05-Game-Development/Creating-New-Game.md), [项目标准](project-standard.md)
- **AI**: [AI 集成](06-AI-Integration/README.md), [卡牌生成](06-AI-Integration/Card-Generation.md)
- **跨平台**: [移动端](03-Cross-Platform/Mobile-Platform.md), [桌面端](03-Cross-Platform/Desktop-Platform.md)

### 按文件类型搜索
- **Markdown 文档**: `docs/**/*.md`
- **设计文档**: `docs/Project_Sanctuary_Wiki/`
- **代码示例**: 各文档中的代码块

---

## 🛠️ 开发资源

### 常用命令
```bash
npm run dev              # 启动开发服务器
npm run build            # 生产构建
npm run typecheck        # 类型检查
npm run validate:pack    # 验证游戏配置
```

### 关键文件
- `CLAUDE.md` - 项目总览
- `package.json` - 依赖和脚本
- `vite.config.ts` - Vite 配置
- `tsconfig.json` - TypeScript 配置

### 外部资源
- [React 文档](https://react.dev/)
- [TypeScript 文档](https://www.typescriptlang.org/)
- [Vite 文档](https://vitejs.dev/)
- [Gemini API 文档](https://ai.google.dev/)

---

## 📝 贡献文档

### 文档规范
- 使用 Markdown 格式
- 遵循 [文档规范](DOCUMENTATION_SYSTEM.md#文档规范)
- 添加代码示例
- 保持简洁清晰

### 提交流程
1. Fork 项目
2. 创建文档分支
3. 编写/更新文档
4. 提交 PR
5. 等待审查

---

## 🆘 获取帮助

### 遇到问题？
1. 查看 [故障排查](10-Operations/Troubleshooting.md)
2. 搜索相关文档
3. 查看代码注释
4. 提交 Issue

### 联系方式
- GitHub Issues: [项目 Issues](https://github.com/...)
- 技术讨论: [Discussions](https://github.com/.../discussions)

---

## 📊 文档状态

### 完成度
- ✅ 核心文档: 100%
- ✅ 架构文档: 100%
- ✅ 跨平台文档: 100%
- ✅ 后端集成文档: 100% (新增)
- ✅ 平台抽象层: 100% (新增)
- 🚧 游戏引擎文档: 30%
- 🚧 AI 集成文档: 20%
- 📝 UGC 平台文档: 0%
- 📝 API 参考文档: 0%

### 最近更新
- 2026-02-04: ✅ 完成平台抽象层实施（Supabase 集成）
- 2026-02-04: ✅ 创建后端演进策略文档
- 2026-02-04: ✅ 创建移动端技术对比文档
- 2026-02-04: 创建技术架构评估文档
- 2026-02-04: 创建跨平台路线图
- 2026-02-04: 创建文档体系说明
- 2026-02-04: 更新项目概述 (CLAUDE.md)

---

## 🎯 下一步

### 推荐行动
1. 📖 阅读 [快速开始](01-Getting-Started/README.md)
2. 🏗️ 了解 [技术架构](TECH_ARCHITECTURE_REVIEW.md)
3. 🎮 尝试 [创建新游戏](05-Game-Development/Creating-New-Game.md)
4. 🤖 探索 [AI 集成](06-AI-Integration/README.md)

**祝你开发愉快！** 🚀
