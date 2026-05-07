---
title: 'Project Sanctuary - 技术架构评估报告'
status: active
owner: 'docs-team'
last_updated: '2026-02-21'
source_of_truth: yes
---

# Project Sanctuary - 技术架构评估报告

**评估日期**: 2026-02-04
**评估人**: 技术总监视角
**项目阶段**: PGC 内容生产阶段 → UGC 平台演进

---

## 📊 执行摘要

### 项目定位

Project Sanctuary 是一个 **AI 驱动的叙事游戏生成平台**，通过共享游戏引擎 + 配置驱动 + AI 生成，快速产出不同风格的叙事卡牌游戏。

### 当前架构评分

| 维度           | 评分            | 说明                                  |
| -------------- | --------------- | ------------------------------------- |
| **代码质量**   | ⭐⭐⭐⭐☆ (4/5) | TypeScript 严格类型，结构清晰         |
| **可扩展性**   | ⭐⭐⭐⭐☆ (4/5) | 引擎与内容分离良好，注册机制完善      |
| **跨平台准备** | ⭐⭐⭐☆☆ (3/5)  | 当前 H5 优先，需要架构调整支持 APP/PC |
| **AI 集成**    | ⭐⭐☆☆☆ (2/5)   | 仅用于图片生成，内容生成能力不足      |
| **性能优化**   | ⭐⭐⭐⭐☆ (4/5) | Vite + React 19，动态加载机制良好     |
| **文档完整性** | ⭐⭐⭐☆☆ (3/5)  | 设计文档丰富，但技术文档需更新        |

**总体评价**: 架构基础扎实，但需要针对跨平台和 UGC 目标进行战略性重构。

---

## 🏗️ 当前架构分析

### 1. 架构优势 ✅

#### A. 清晰的三层架构

```
展示层 (apps/)
    ↓
游戏实例层 (projects/)
    ↓
引擎层 (domain/)
```

**优点**:

- 职责分离清晰
- 新游戏添加成本低
- 核心引擎可复用

#### B. 配置驱动设计

- `PgcSeriesEngine` 通过配置加载游戏
- `core/pgcContent.ts` 自动扫描内容目录
- 支持热更新和动态加载

#### C. 类型安全

- 严格的 TypeScript 类型系统
- Zod 运行时验证
- 完善的类型定义 (`domain/engine/gameTypes.ts`)

#### D. 性能优化

- Vite 快速构建
- React 19 Concurrent Mode
- 动态 import 按需加载

### 2. 架构问题 ⚠️

#### A. 跨平台支持不足

**当前问题**:

- 代码高度耦合 Web API (localStorage, window, DOM)
- 没有平台抽象层
- 样式系统依赖 CSS (不适合原生 APP)

**影响**:

- 转 APP 需要大量重构
- 编辑器无法复用到桌面端

#### B. 状态管理分散

**当前问题**:

- 游戏状态在 `useGameEngine` hook 中
- 平台状态在各个组件中
- 没有统一的状态管理方案

**影响**:

- 状态同步困难
- 调试复杂
- 无法实现云存档

#### C. AI 能力未充分利用

**当前问题**:

- Gemini API 仅用于图片生成
- 没有卡牌内容生成
- 没有故事线生成

**影响**:

- PGC 内容创作效率低
- 无法实现 UGC 自动生成

#### D. 缺少后端架构

**当前问题**:

- 所有数据存储在 localStorage
- 没有用户系统
- 没有支付系统
- 没有内容审核

**影响**:

- 无法实现 UGC 平台
- 无法变现
- 数据安全风险

---

## 🎯 架构优化建议

### 优先级 1: 平台抽象层 (立即执行)

#### 目标

为跨平台做准备，抽象所有平台相关 API。

#### 实施方案

**创建平台抽象层**:

```typescript
// platform/
├── types.ts              // 平台接口定义
├── web/                  // Web 实现
│   ├── storage.ts
│   ├── network.ts
│   └── ui.ts
├── mobile/               // 移动端实现 (未来)
│   ├── storage.ts
│   ├── network.ts
│   └── ui.ts
└── desktop/              // 桌面端实现 (未来)
    ├── storage.ts
    ├── network.ts
    └── ui.ts
```

**平台接口定义**:

```typescript
// platform/types.ts
export interface IPlatformStorage {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
  clear(): Promise<void>;
}

export interface IPlatformNetwork {
  fetch(url: string, options?: RequestInit): Promise<Response>;
  upload(file: File): Promise<string>;
}

export interface IPlatformUI {
  showToast(message: string): void;
  showDialog(options: DialogOptions): Promise<boolean>;
  vibrate(pattern: number[]): void;
}

export interface IPlatform {
  storage: IPlatformStorage;
  network: IPlatformNetwork;
  ui: IPlatformUI;
  type: 'web' | 'mobile' | 'desktop';
}
```

**使用方式**:

```typescript
// 替换直接使用 localStorage
// 旧代码
localStorage.setItem('key', 'value');

// 新代码
import { platform } from '@/platform';
await platform.storage.set('key', 'value');
```

---

### 优先级 2: 统一状态管理 (1-2周)

#### 目标

建立统一的状态管理方案，支持云同步和调试。

#### 技术选型

**方案 A: Zustand (推荐)**

- 轻量级 (3KB)
- TypeScript 友好
- 支持中间件 (持久化、DevTools)
- 学习曲线低

**方案 B: Redux Toolkit**

- 功能强大
- 生态丰富
- 但较重 (适合大型应用)

**推荐使用 Zustand**:

```typescript
// stores/
├── platformStore.ts      // 平台全局状态
├── gameStore.ts          // 游戏状态
├── userStore.ts          // 用户状态
└── middleware/
    ├── persist.ts        // 持久化中间件
    └── sync.ts           // 云同步中间件
```

**示例**:

```typescript
// stores/platformStore.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface PlatformState {
  coins: number;
  sparks: number;
  addCoins: (amount: number) => void;
  addSparks: (amount: number) => void;
}

export const usePlatformStore = create<PlatformState>()(
  persist(
    (set) => ({
      coins: 0,
      sparks: 0,
      addCoins: (amount) => set((state) => ({ coins: state.coins + amount })),
      addSparks: (amount) => set((state) => ({ sparks: state.sparks + amount })),
    }),
    {
      name: 'platform-storage',
      storage: createPlatformStorage(), // 使用平台抽象层
    },
  ),
);
```

---

### 优先级 3: 组件库标准化 (2-3周)

#### 目标

建立跨平台 UI 组件库，支持 Web/Mobile/Desktop。

#### 技术选型

**方案 A: React Native Web (推荐用于 APP)**

- 一套代码，Web + Mobile
- 性能优秀
- 生态成熟

**方案 B: Tauri + React (推荐用于 Desktop)**

- Rust 后端 + Web 前端
- 体积小、性能好
- 适合桌面编辑器

**方案 C: Electron (备选)**

- 生态最成熟
- 但体积大

#### 组件库架构

```typescript
// ui/
├── primitives/           // 基础组件 (跨平台)
│   ├── Button/
│   ├── Input/
│   ├── Card/
│   └── Modal/
├── game/                 // 游戏专用组件
│   ├── GameCard/
│   ├── StatBar/
│   └── ChoiceButton/
└── editor/               // 编辑器组件
    ├── CardEditor/
    ├── ConfigEditor/
    └── PreviewPanel/
```

**跨平台组件示例**:

```typescript
// ui/primitives/Button/Button.tsx
import { Platform } from '@/platform';

export const Button: React.FC<ButtonProps> = ({ children, onClick }) => {
  if (Platform.type === 'web') {
    return <button className="..." onClick={onClick}>{children}</button>;
  } else if (Platform.type === 'mobile') {
    return <TouchableOpacity onPress={onClick}>{children}</TouchableOpacity>;
  } else {
    return <DesktopButton onClick={onClick}>{children}</DesktopButton>;
  }
};
```

---

### 优先级 4: 后端架构设计 (3-4周)

#### 目标

建立完整的后端系统，支持 UGC 平台。

#### 技术栈推荐

**后端框架**:

- **Node.js + NestJS** (推荐)
  - TypeScript 全栈
  - 模块化架构
  - 内置依赖注入

- **备选: Go + Gin**
  - 性能更好
  - 但需要学习新语言

**数据库**:

- **PostgreSQL** (主数据库)
  - 用户、游戏、订单、内容

- **Redis** (缓存)
  - 会话、热点数据

**对象存储**:

- **AWS S3 / 阿里云 OSS**
  - 图片、资源文件

**消息队列**:

- **Redis / RabbitMQ**
  - AI 生成任务队列

#### 后端架构

```
backend/
├── src/
│   ├── modules/
│   │   ├── auth/           # 用户认证
│   │   ├── user/           # 用户管理
│   │   ├── game/           # 游戏管理
│   │   ├── content/        # 内容管理 (UGC)
│   │   ├── payment/        # 支付系统
│   │   ├── ai/             # AI 生成服务
│   │   └── moderation/     # 内容审核
│   ├── common/
│   │   ├── guards/         # 权限守卫
│   │   ├── interceptors/   # 拦截器
│   │   └── filters/        # 异常过滤器
│   └── config/             # 配置
├── prisma/                 # 数据库 Schema
└── test/                   # 测试
```

#### 核心 API 设计

**用户系统**:

```
POST   /api/auth/register
POST   /api/auth/login
POST   /api/auth/refresh
GET    /api/user/profile
PATCH  /api/user/profile
```

**游戏系统**:

```
GET    /api/games                    # 游戏列表
GET    /api/games/:id                # 游戏详情
POST   /api/games                    # 创建游戏 (UGC)
PATCH  /api/games/:id                # 更新游戏
DELETE /api/games/:id                # 删除游戏
POST   /api/games/:id/publish        # 发布游戏
```

**AI 生成**:

```
POST   /api/ai/generate-game         # 生成完整游戏
POST   /api/ai/generate-cards        # 生成卡牌
POST   /api/ai/generate-image        # 生成图片
GET    /api/ai/jobs/:id              # 查询生成任务
```

**支付系统**:

```
POST   /api/payment/create-order     # 创建订单
POST   /api/payment/webhook          # 支付回调
GET    /api/payment/orders           # 订单列表
```

---

## 🚀 跨平台技术路线

### 阶段 1: H5 优化 (当前)

**目标**: 完善 H5 体验，为跨平台做准备

**任务**:

- ✅ 实现平台抽象层
- ✅ 统一状态管理
- ✅ 组件库标准化
- ✅ PWA 支持 (离线缓存、安装)

**时间**: 2-3 周

---

### 阶段 2: 移动端 APP (3-6个月)

#### 方案 A: React Native (推荐)

**优势**:

- 一套代码，iOS + Android
- 性能接近原生
- 可复用大部分 React 代码

**架构**:

```
project-sanctuary-mobile/
├── src/
│   ├── shared/           # 与 Web 共享的代码
│   │   ├── domain/       # 游戏引擎 (100% 复用)
│   │   ├── stores/       # 状态管理 (100% 复用)
│   │   └── services/     # 业务逻辑 (80% 复用)
│   ├── mobile/           # 移动端特有代码
│   │   ├── screens/      # 页面
│   │   ├── components/   # 组件
│   │   └── navigation/   # 导航
│   └── platform/
│       └── mobile/       # 移动端平台实现
└── ios/                  # iOS 原生代码
└── android/              # Android 原生代码
```

**实施步骤**:

1. 搭建 React Native 项目
2. 迁移 domain 层 (游戏引擎)
3. 重写 UI 层 (使用 React Native 组件)
4. 集成原生能力 (推送、支付、分享)
5. 测试和优化

**时间**: 3-4 个月

#### 方案 B: Capacitor (备选)

**优势**:

- Web 代码直接打包
- 开发成本低

**劣势**:

- 性能不如 React Native
- 用户体验略差

---

### 阶段 3: 桌面端编辑器 (6-9个月)

#### 方案: Tauri + React (推荐)

**优势**:

- Rust 后端，性能优秀
- 体积小 (< 10MB)
- 安全性高
- 可复用 Web 代码

**架构**:

```
project-sanctuary-desktop/
├── src-tauri/            # Rust 后端
│   ├── src/
│   │   ├── commands/     # 前端调用的命令
│   │   ├── ai/           # AI 生成服务
│   │   └── fs/           # 文件系统操作
│   └── Cargo.toml
├── src/                  # React 前端
│   ├── editor/           # 编辑器 UI
│   │   ├── GameEditor/
│   │   ├── CardEditor/
│   │   └── AssetManager/
│   └── shared/           # 与 Web 共享代码
└── package.json
```

**核心功能**:

- 游戏配置编辑器
- 卡牌编辑器 (可视化)
- AI 生成集成
- 资源管理器
- 实时预览
- 导出/发布

**实施步骤**:

1. 搭建 Tauri 项目
2. 开发编辑器 UI
3. 集成 AI 生成
4. 实现预览功能
5. 打包和分发

**时间**: 3-4 个月

---

## 📋 技术债务清单

### 高优先级 🔴

1. **平台抽象层缺失**
   - 影响: 无法跨平台
   - 工作量: 1 周
   - 负责人: 前端架构师

2. **状态管理分散**
   - 影响: 难以维护和调试
   - 工作量: 1-2 周
   - 负责人: 前端开发

3. **缺少后端系统**
   - 影响: 无法实现 UGC 和变现
   - 工作量: 4-6 周
   - 负责人: 后端架构师

### 中优先级 🟡

4. **AI 能力不足**
   - 影响: PGC 效率低，无法实现 UGC 自动生成
   - 工作量: 2-3 周
   - 负责人: AI 工程师

5. **组件库不统一**
   - 影响: 跨平台困难
   - 工作量: 2-3 周
   - 负责人: UI 工程师

6. **文档过时**
   - 影响: 新人上手困难
   - 工作量: 1 周
   - 负责人: 技术文档工程师

### 低优先级 🟢

7. **测试覆盖率低**
   - 影响: 重构风险高
   - 工作量: 持续进行
   - 负责人: QA + 开发

8. **性能监控缺失**
   - 影响: 无法发现性能问题
   - 工作量: 1 周
   - 负责人: DevOps

---

## 🎯 技术路线图

### Q1 2026 (当前季度)

**目标**: 完善 H5 平台，为跨平台做准备

- ✅ 平台抽象层
- ✅ 统一状态管理
- ✅ 组件库标准化
- ✅ 后端架构设计
- ✅ AI 卡牌生成器

### Q2 2026

**目标**: 启动移动端开发，完善 AI 能力

- 🔲 React Native 项目搭建
- 🔲 移动端 UI 开发
- 🔲 AI 故事线生成
- 🔲 后端 MVP 上线
- 🔲 用户系统和支付

### Q3 2026

**目标**: 移动端 Beta，启动桌面编辑器

- 🔲 移动端 Beta 测试
- 🔲 Tauri 编辑器开发
- 🔲 UGC 平台 MVP
- 🔲 内容审核系统

### Q4 2026

**目标**: 全平台上线

- 🔲 移动端正式发布
- 🔲 桌面编辑器 Beta
- 🔲 UGC 平台正式上线
- 🔲 社区功能完善

---

## 💡 关键建议

### 1. 立即行动项

**本周**:

- 创建平台抽象层目录结构
- 引入 Zustand 状态管理
- 更新技术文档

**本月**:

- 完成平台抽象层实现
- 重构核心组件使用新架构
- 设计后端 API

### 2. 技术选型建议

| 需求     | 推荐方案            | 理由                        |
| -------- | ------------------- | --------------------------- |
| 移动端   | React Native        | 性能好，可复用代码          |
| 桌面端   | Tauri + React       | 轻量、安全、可复用 Web 代码 |
| 状态管理 | Zustand             | 轻量、TypeScript 友好       |
| 后端     | NestJS + PostgreSQL | TypeScript 全栈，架构清晰   |
| AI 服务  | Gemini API          | 成本低，能力强              |

### 3. 团队建议

**当前阶段需要**:

- 1 名前端架构师 (负责跨平台架构)
- 2 名前端开发 (H5 + 移动端)
- 1 名后端架构师 (设计后端系统)
- 1 名后端开发 (实现 API)
- 1 名 AI 工程师 (AI 生成服务)
- 1 名 UI/UX 设计师

**未来需要**:

- 1 名 DevOps (CI/CD、监控)
- 1 名 QA (测试)
- 1 名技术文档工程师

---

## 📊 风险评估

### 技术风险

| 风险              | 概率 | 影响 | 缓解措施                       |
| ----------------- | ---- | ---- | ------------------------------ |
| 跨平台性能问题    | 中   | 高   | 提前做性能测试，选择成熟方案   |
| AI 生成质量不稳定 | 高   | 中   | 人工审核 + 用户刷新机制        |
| 后端开发延期      | 中   | 高   | 分阶段上线，MVP 优先           |
| 移动端审核被拒    | 低   | 高   | 提前了解审核规则，准备备选方案 |

### 业务风险

| 风险           | 概率 | 影响 | 缓解措施              |
| -------------- | ---- | ---- | --------------------- |
| UGC 内容质量低 | 高   | 中   | 内容审核 + 评分系统   |
| 用户留存率低   | 中   | 高   | 社区功能 + 激励机制   |
| 变现困难       | 中   | 高   | 多种变现模式 + 订阅制 |
| 竞品出现       | 低   | 中   | 快速迭代，建立护城河  |

---

## 📝 总结

### 当前架构优势

- ✅ 代码质量高，TypeScript 严格类型
- ✅ 引擎与内容分离良好
- ✅ 配置驱动，易于扩展
- ✅ 性能优化到位

### 需要改进的地方

- ⚠️ 缺少平台抽象层，跨平台困难
- ⚠️ 状态管理分散，难以维护
- ⚠️ AI 能力不足，无法支撑 UGC
- ⚠️ 缺少后端系统，无法变现

### 下一步行动

1. **立即**: 创建平台抽象层
2. **本周**: 引入 Zustand 状态管理
3. **本月**: 设计后端架构
4. **下季度**: 启动移动端开发

**结论**: 当前架构基础扎实，但需要战略性重构以支持跨平台和 UGC 目标。建议按照本文档的路线图逐步推进。
