# Project Sanctuary - AI 驱动的叙事游戏生成平台

## 🎯 项目真实定位

**这不是一个单一游戏，而是一个 AI 驱动的叙事游戏生成平台。**

### 核心理念

通过**共享游戏引擎** + **配置驱动** + **AI 生成**，快速产出各种不同风格、不同主题的叙事卡牌游戏。

---

## 📊 项目架构

### 三层架构模型

```
┌─────────────────────────────────────────────────────────────┐
│                    展示层 (Presentation)                      │
├─────────────────────────────────────────────────────────────┤
│  apps/platform-web       │  平台入口 - 游戏列表/社区/商店   │
│  apps/life-theater-web   │  沉浸式入口 - 单游戏优化展示     │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                    游戏实例层 (Game Instances)                │
├─────────────────────────────────────────────────────────────┤
│  projects/sv-founder     │  硅谷创业 (Money/Sanity/Team/Hype)│
│  projects/midlife-reboot │  中年重启 (不同的四维属性)        │
│  projects/warring-realms │  战国时代 (不同的四维属性)        │
│  projects/[未来无限...]   │  通过配置生成的各种主题游戏       │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                    引擎层 (Engine Core)                       │
├─────────────────────────────────────────────────────────────┤
│  domain/engine           │  通用卡牌叙事引擎                 │
│  domain/creator          │  AI 生成器 + 用户编辑器           │
│  domain/artifacts        │  成就/收藏系统                    │
│  domain/theme            │  主题/风格系统                    │
└─────────────────────────────────────────────────────────────┘
```

---

## 🎮 发展阶段

### **当前阶段：PGC 内容生产**

**目标**: 通过配置文件 + AI 快速产出不同风格的游戏

**特点**:

- ✅ 共享游戏引擎（卡牌选择、属性系统、条件判断、结局触发）
- ✅ 每个游戏独立配置（属性名称、卡牌内容、故事线、结局、美术风格）
- ✅ 快速迭代（配置驱动 + AI 辅助生成内容）
- ✅ 内容创作者：项目维护者

**游戏示例**:

- **Silicon Valley Founder**: 硅谷创业（Money/Sanity/Team/Hype）
- **Midlife Reboot**: 中年重启（不同的四维属性和故事线）
- **Warring Realms**: 战国时代（不同的四维属性和历史背景）

### **终极目标：UGC 创作平台**

**目标**: AI 驱动的游戏生成平台，用户即创作者

**用户旅程**:

1. **输入创意** → 用户描述想要的游戏（主题、风格、故事方向）
2. **AI 生成配置** → 自动生成完整的游戏配置文件（属性、卡牌、结局）
3. **初始图片** → 提供少量初始图片预览
4. **付费解锁** → 用户付费/订阅生成完整图片资源
5. **迭代优化** → 不满意可以消耗货币刷新内容
6. **发布分享** → 生成的游戏可以分享给其他玩家

**变现模式**:

- 订阅制：解锁 AI 生成能力
- 货币消耗：刷新不满意的内容
- 按需付费：生成高质量图片

---

## 🏗️ 技术架构

### 目录结构（ADR-0003 已统一到 src/）

所有源码都在 `src/` 下，根目录只放配置文件、入口 HTML、文档与脚本。

```
Silicon_Valley_Founder/
├── src/
│   ├── index.tsx                # 应用根入口（被 index.html 引用）
│   ├── App.tsx                  # 平台主应用导出
│   │
│   ├── apps/                    # 各应用入口（每个 app 自治）
│   │   ├── platform-web/        # 平台模式：游戏列表 / 社区 / 商店
│   │   ├── life-theater-web/    # 沉浸模式：单游戏深度体验
│   │   ├── admin-web/           # 管理后台
│   │   ├── admin-api/           # Node 服务（独立 package.json）
│   │   └── mobile-shell/        # iOS / 移动壳层（独立 package.json）
│   │
│   ├── shared/                  # 跨 app 共享
│   │   ├── components/          # UI 组件
│   │   ├── views/               # 全页面视图
│   │   ├── hooks/               # React hooks
│   │   ├── stores/              # Zustand stores
│   │   ├── services/            # 业务服务（含 AI、平台抽象）
│   │   ├── i18n/                # 国际化
│   │   ├── data/                # 运行时数据（stickers / shop / relics 等）
│   │   ├── config/              # 客户端配置
│   │   ├── types/               # 类型定义入口
│   │   └── constants.ts
│   │
│   ├── domain/                  # 业务核心
│   │   ├── engine/              # 通用卡牌叙事引擎
│   │   ├── creator/             # 创作者工具（未来 UGC 核心）
│   │   ├── theme/               # 主题/风格系统
│   │   └── artifacts/           # 成就/收藏系统
│   │
│   ├── core/                    # 核心系统（registry / 资产映射 / PGC 内容索引）
│   ├── projects/                # 游戏实例（sv-founder / warring-realms / ...）
│   └── content/                 # 编辑型内容（PGC 卡包、平台资产 manifest）
│
├── docs/                        # 文档（含 architecture/adr/）
├── tools/                       # 构建/验证脚本（i18n、卡包、资产）
├── scripts/                     # Bash/迁移脚本 + playground
├── ops/                         # 部署 / Docker / 环境模板
├── public/
├── index.html                   # Vite 入口（引用 /src/index.tsx）
├── vite.config.ts
├── tsconfig.json
└── package.json
```

### 路径别名（ADR-0003）

| 别名          | 物理路径         | 用途                                       |
| ------------- | ---------------- | ------------------------------------------ |
| `@/*`         | `src/*`          | 通用兜底，避免使用，倾向用下面更具体的别名 |
| `@app/*`      | `src/apps/*`     | 跨 app 引用                                |
| `@shared/*`   | `src/shared/*`   | 跨 app 共享代码                            |
| `@domain/*`   | `src/domain/*`   | 业务核心                                   |
| `@projects/*` | `src/projects/*` | 游戏实例                                   |
| `@content/*`  | `src/content/*`  | 编辑型内容                                 |
| `@core/*`     | `src/core/*`     | 注册表 / 平台资产解析                      |

---

## 🎲 核心游戏引擎

### 通用机制 (`domain/engine/`)

所有游戏共享相同的核心机制：

#### 1. 四维属性系统

- 每个游戏有 4 个核心属性（0-100）
- 属性名称、图标、颜色由游戏配置定义
- 示例：
  - **SV Founder**: Money, Sanity, Team, Hype
  - **Midlife Reboot**: Health, Happiness, Wealth, Relationships
  - **Warring Realms**: Military, Economy, Diplomacy, Morale

#### 2. 卡牌系统

```typescript
interface Card {
  id: string;
  category: string; // 卡牌分类
  text: string; // 卡牌描述
  image_prompt: string; // AI 图片生成提示
  left: Choice; // 左选择
  right: Choice; // 右选择
  conditions?: Condition; // 出现条件
  weight: number; // 权重
}

interface Choice {
  text: string; // 选择文本
  effects: Effect; // 属性效果
  add_tag?: string[]; // 添加标签
  remove_tag?: string[]; // 移除标签
  trigger_ending?: string; // 触发结局
}
```

#### 3. 条件系统

```typescript
interface Condition {
  min_money?: number; // 最小金钱
  max_sanity?: number; // 最大理智
  has_tag?: string[]; // 需要标签
  min_turn?: number; // 最小回合数
  stat?: StatKey; // 属性判断
  op?: '<' | '<=' | '>' | '>=';
  val?: number;
}
```

#### 4. 标签系统

- 动态追踪游戏状态
- 示例：`has_cofounder`, `raised_series_a`, `burned_out`
- 影响卡牌出现和结局触发

#### 5. 结局系统

```typescript
interface Ending {
  id: string;
  type: EndingType; // success/failure/neutral
  title: string;
  description: string;
  condition: Condition; // 触发条件
}
```

---

## 🤖 AI 集成

### 安全约束（ADR-0002）

- **绝不**在客户端 bundle 注入任何 `*_API_KEY` / `*_SECRET` / `*_TOKEN`
- 浏览器侧调用 AI 必须经过 `apps/admin-api` 的 `/api/ai/*` 代理
- `services/ai/config.ts` 已内置浏览器守护：浏览器读取敏感变量会被拒绝并 warn

### 当前使用

- **Gemini API**: 生成卡牌内容与图片（admin-api 持 key）
- **配置**: `.env.local` 中放 `GEMINI_API_KEY`（无 `VITE_` 前缀；不会进客户端 bundle）

### 未来规划

```typescript
// services/ai/
├── cardGenerator.ts       // AI 生成卡牌内容
├── imageGenerator.ts      // AI 生成图片
├── storyGenerator.ts      // AI 生成故事线
└── gameBuilder.ts         // AI 生成完整游戏配置
```

**AI 生成流程（未来）**:

```
用户输入主题 → AI 生成配置 → 生成初始卡牌 → 生成预览图 → 用户付费解锁完整内容
```

---

## 💰 经济系统

### 双货币系统

```typescript
interface MetaData {
  coins: number; // 游戏内货币（玩游戏获得）
  sparks: number; // 高级货币（充值/订阅）
  // ...
}
```

### 变现点（未来）

- **创建游戏**: 消耗 Sparks
- **刷新内容**: 消耗 Sparks 重新生成卡牌/图片
- **生成图片**: 消耗 Sparks 生成高质量图片
- **订阅制**: 月费解锁无限生成

---

## 🎨 主题系统

每个游戏有独立的：

- **视觉风格**: 颜色、字体、UI 风格
- **美术风格**: 写实/卡通/像素/水墨等
- **叙事基调**: 严肃/幽默/黑暗/温馨

配置示例：

```json
{
  "theme": {
    "primaryColor": "#6366f1",
    "style": "modern-tech",
    "artStyle": "realistic",
    "tone": "satirical"
  }
}
```

---

## 🛠️ 技术栈

### 核心依赖

```json
{
  "react": "^19.2.3",
  "react-dom": "^19.2.3",
  "typescript": "~5.8.2",
  "vite": "^6.2.0",
  "lucide-react": "0.475.0", // 图标
  "framer-motion": "11.11.17", // 动画
  "zod": "^3.25.76" // 数据验证
}
```

### 开发工具

- **TypeScript 5.8**: 严格类型检查
- **Vite 6.2**: 快速构建和 HMR
- **tsx**: TypeScript 执行工具
- **路径别名**: `@/*` 映射到项目根目录

---

## 📝 开发工作流

### 运行应用

```bash
npm run dev              # localhost:3000 开发服务器
npm run dev:lan          # 0.0.0.0:8000 局域网访问
npm run build            # 生产构建
npm run preview          # 预览生产构建
npm run typecheck        # TypeScript 类型检查
```

### 验证工具

```bash
npm run validate:pack -- --input <path>   # 验证卡包 JSON
```

### 换皮工具

```bash
npm run reskin:warring-realms   # 生成战国时代变体
```

---

## 🎯 开发指南

### 添加新游戏（当前方式）

1. **创建游戏目录**

```bash
mkdir projects/my-new-game
```

2. **创建游戏描述符** (`projects/my-new-game/index.ts`)

```typescript
export const MyNewGameProject = {
  id: 'my-new-game',
  name: 'My New Game',
  version: '1.0.0',
  entryComponent: MyNewGameEngine,
  onProjectExit: (data: any) => {
    // 游戏退出时的处理
  },
};
```

3. **定义游戏配置**

- 创建卡牌数据 (`data/cards/`)
- 定义属性名称和图标
- 配置结局条件
- 设置美术风格

4. **注册到路由**

- 在 `apps/platform-web/PlatformRouter.tsx` 注册
- 或在 `apps/life-theater-web/LifeTheaterRouter.tsx` 注册

### 修改游戏内容

**卡牌**:

- 编辑 `data/cards/*.json`
- 遵循 `domain/engine/gameTypes.ts` 的类型定义
- 使用 `npm run validate:pack` 验证

**属性平衡**:

- 调整卡牌的 `effects` 值
- 修改商店物品价格 (`data/shop.ts`)

**结局**:

- 修改结局触发条件
- 调整结局文本和类型

---

## 🚀 未来开发路线

### 阶段一：标准化配置（1-2周）

- [ ] 定义统一的游戏配置格式 (`game.config.json`)
- [ ] 实现游戏注册中心 (`core/registry.ts`)
- [ ] 动态加载游戏机制

### 阶段二：AI 生成能力（2-3周）

- [ ] AI 卡牌生成器 (`services/ai/cardGenerator.ts`)
- [ ] AI 故事线生成器 (`services/ai/storyGenerator.ts`)
- [ ] 批量图片生成优化

### 阶段三：创作者编辑器（3-4周）

- [ ] 游戏创建向导
- [ ] 可视化卡牌编辑器
- [ ] 实时预览功能
- [ ] 内容刷新机制

### 阶段四：UGC 平台（4-6周）

- [ ] 用户游戏发布系统
- [ ] 社区浏览和评分
- [ ] 订阅和货币系统
- [ ] 游戏市场

---

## 📚 设计文档

完整设计文档位于 `docs/Project_Sanctuary_Wiki/`：

- `01. Systems Design/` - 游戏系统设计
- `02. UIUXDesign/` - UI/UX 规范
- `03. Technical Specs/` - 技术规范
- `04. Art & Assets/` - 美术资源规范
- `06. Creator & Modding/` - 创作者工具文档

---

## 🔑 环境变量

创建 `.env.local`（参考 `.env.example`）：

服务端（不进客户端 bundle）：

```
GEMINI_API_KEY=your_api_key_here
# 其它后端凭证：OPENAI_API_KEY、CLAUDE_API_KEY、PGPASSWORD、AUTH_ACCESS_SECRET 等
```

客户端可见（`VITE_` 前缀，禁止放凭证）：

```
VITE_PLATFORM_TYPE=web
VITE_BACKEND_TYPE=supabase
VITE_RELEASE_REGION=global
VITE_AUTH_STRATEGY=supabase
VITE_SUPABASE_URL=https://xxx.supabase.co
VITE_SUPABASE_ANON_KEY=...   # anon key 是设计上可暴露的
```

---

## 💡 Claude Code 开发注意事项

### 核心原则

1. **引擎与内容分离**: 游戏逻辑在 `domain/`，内容在 `projects/`
2. **配置驱动**: 尽可能通过配置文件而非硬编码
3. **类型安全**: 严格遵循 TypeScript 类型定义
4. **可扩展性**: 新游戏应该易于添加，无需修改核心代码

### 开发规范

- **先读后改**: 修改前始终先读取现有文件
- **保持一致**: 新游戏遵循现有游戏的结构
- **验证数据**: 使用 Zod 进行运行时验证
- **路径别名**: 使用 `@/` 从项目根目录导入
- **文档优先**: 参考 Wiki 文档了解设计意图

### 关键文件

- `domain/engine/gameTypes.ts` - 核心类型定义
- `projects/*/index.ts` - 游戏入口
- `core/registry.ts` - 游戏注册（未来）
- `services/ai/*` - AI 生成服务（未来）

---

## 🎯 项目愿景

**从 PGC 到 UGC，从内容平台到创作平台**

最终目标是让任何人都能通过简单的描述，借助 AI 的力量，创造出独特的叙事游戏体验。这不仅是一个游戏平台，更是一个**故事生成器**、**创意孵化器**。
