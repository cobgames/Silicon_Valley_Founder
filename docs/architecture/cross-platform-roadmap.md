---
title: 'Project Sanctuary - 跨平台技术路线图'
status: active
owner: 'docs-team'
last_updated: '2026-02-21'
source_of_truth: yes
---

# Project Sanctuary - 跨平台技术路线图

**版本**: v1.0
**更新日期**: 2026-02-04
**目标**: H5 → APP (iOS/Android) → PC (Windows/macOS/Linux)

---

## 🎯 总体战略

### 核心原则

1. **代码复用最大化**: 游戏引擎和业务逻辑 100% 复用
2. **渐进式演进**: 不推倒重来，逐步迁移
3. **平台特性优化**: 每个平台发挥各自优势
4. **统一开发体验**: 一套工具链，多端交付

### 技术栈演进路径

```
当前 (H5)                    中期 (APP)                   长期 (全平台)
─────────────────────────────────────────────────────────────────────
React + Vite          →     React Native           →     统一架构
Web API               →     平台抽象层              →     跨平台 SDK
localStorage          →     AsyncStorage/SQLite    →     云同步
CSS                   →     StyleSheet             →     统一样式系统
```

---

## 📱 阶段 1: H5 平台优化 (当前 - 1个月)

### 目标

为跨平台做准备，重构关键架构。

### 1.1 平台抽象层

#### 创建目录结构

```
src/platform/
├── index.ts              # 平台入口，自动检测平台
├── types.ts              # 平台接口定义
├── web/                  # Web 平台实现
│   ├── storage.ts        # localStorage 封装
│   ├── network.ts        # fetch 封装
│   ├── ui.ts             # Web UI API
│   └── index.ts
├── mobile/               # 移动端实现 (未来)
│   ├── storage.ts        # AsyncStorage 封装
│   ├── network.ts        # 网络请求
│   ├── ui.ts             # 原生 UI API
│   └── index.ts
└── desktop/              # 桌面端实现 (未来)
    ├── storage.ts        # Tauri 存储
    ├── network.ts        # Tauri HTTP
    ├── ui.ts             # Tauri 对话框
    └── index.ts
```

#### 接口定义

```typescript
// platform/types.ts
export interface IPlatformStorage {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T): Promise<void>;
  remove(key: string): Promise<void>;
  clear(): Promise<void>;
  getAllKeys(): Promise<string[]>;
}

export interface IPlatformNetwork {
  fetch(url: string, options?: RequestInit): Promise<Response>;
  upload(file: Blob, url: string): Promise<string>;
  download(url: string): Promise<Blob>;
}

export interface IPlatformUI {
  showToast(message: string, duration?: number): void;
  showDialog(options: DialogOptions): Promise<boolean>;
  showLoading(message?: string): void;
  hideLoading(): void;
  vibrate(pattern: number | number[]): void;
  share(options: ShareOptions): Promise<void>;
}

export interface IPlatformDevice {
  getDeviceInfo(): DeviceInfo;
  getBatteryLevel(): Promise<number>;
  isNetworkAvailable(): Promise<boolean>;
  getNetworkType(): Promise<'wifi' | '4g' | '5g' | 'none'>;
}

export interface IPlatform {
  type: 'web' | 'mobile' | 'desktop';
  storage: IPlatformStorage;
  network: IPlatformNetwork;
  ui: IPlatformUI;
  device: IPlatformDevice;
}
```

#### Web 实现示例

```typescript
// platform/web/storage.ts
export class WebStorage implements IPlatformStorage {
  async get<T>(key: string): Promise<T | null> {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : null;
  }

  async set<T>(key: string, value: T): Promise<void> {
    localStorage.setItem(key, JSON.stringify(value));
  }

  async remove(key: string): Promise<void> {
    localStorage.removeItem(key);
  }

  async clear(): Promise<void> {
    localStorage.clear();
  }

  async getAllKeys(): Promise<string[]> {
    return Object.keys(localStorage);
  }
}
```

#### 使用方式

```typescript
// 旧代码
localStorage.setItem('user', JSON.stringify(user));

// 新代码
import { platform } from '@/platform';
await platform.storage.set('user', user);
```

### 1.2 统一状态管理

#### 引入 Zustand

```bash
npm install zustand
```

#### 创建 Store 结构

```
src/stores/
├── index.ts              # 导出所有 store
├── platformStore.ts      # 平台全局状态
├── userStore.ts          # 用户状态
├── gameStore.ts          # 游戏状态
└── middleware/
    ├── persist.ts        # 持久化中间件
    ├── logger.ts         # 日志中间件
    └── sync.ts           # 云同步中间件 (未来)
```

#### Store 示例

```typescript
// stores/platformStore.ts
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { platform } from '@/platform';

interface PlatformState {
  coins: number;
  sparks: number;
  unlockedGames: string[];

  addCoins: (amount: number) => void;
  addSparks: (amount: number) => void;
  unlockGame: (gameId: string) => void;
}

export const usePlatformStore = create<PlatformState>()(
  persist(
    (set) => ({
      coins: 0,
      sparks: 0,
      unlockedGames: [],

      addCoins: (amount) => set((state) => ({ coins: state.coins + amount })),

      addSparks: (amount) => set((state) => ({ sparks: state.sparks + amount })),

      unlockGame: (gameId) =>
        set((state) => ({
          unlockedGames: [...state.unlockedGames, gameId],
        })),
    }),
    {
      name: 'platform-storage',
      storage: createJSONStorage(() => ({
        getItem: (key) => platform.storage.get(key),
        setItem: (key, value) => platform.storage.set(key, value),
        removeItem: (key) => platform.storage.remove(key),
      })),
    },
  ),
);
```

### 1.3 组件库标准化

#### 创建跨平台组件

```
src/ui/
├── primitives/           # 基础组件
│   ├── Button/
│   │   ├── Button.tsx
│   │   ├── Button.web.tsx
│   │   ├── Button.native.tsx
│   │   └── index.ts
│   ├── Input/
│   ├── Card/
│   └── Modal/
├── game/                 # 游戏组件
│   ├── GameCard/
│   ├── StatBar/
│   └── ChoiceButton/
└── editor/               # 编辑器组件 (未来)
    ├── CardEditor/
    └── ConfigEditor/
```

#### 组件示例

```typescript
// ui/primitives/Button/Button.tsx
import React from 'react';
import { platform } from '@/platform';

export interface ButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
}

export const Button: React.FC<ButtonProps> = (props) => {
  // 根据平台加载不同实现
  if (platform.type === 'web') {
    const WebButton = require('./Button.web').WebButton;
    return <WebButton {...props} />;
  } else {
    const NativeButton = require('./Button.native').NativeButton;
    return <NativeButton {...props} />;
  }
};
```

### 1.4 PWA 支持

#### 添加 Service Worker

```typescript
// public/sw.js
const CACHE_NAME = 'sanctuary-v1';
const urlsToCache = ['/', '/index.html', '/assets/main.js', '/assets/main.css'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(urlsToCache)));
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((response) => response || fetch(event.request)),
  );
});
```

#### 添加 manifest.json

```json
{
  "name": "Project Sanctuary",
  "short_name": "Sanctuary",
  "description": "AI-powered narrative game platform",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#000000",
  "theme_color": "#6366f1",
  "icons": [
    {
      "src": "/icon-192.png",
      "sizes": "192x192",
      "type": "image/png"
    },
    {
      "src": "/icon-512.png",
      "sizes": "512x512",
      "type": "image/png"
    }
  ]
}
```

### 时间表

- Week 1: 平台抽象层
- Week 2: 统一状态管理
- Week 3: 组件库标准化
- Week 4: PWA 支持 + 测试

---

## 📱 阶段 2: 移动端 APP (2-4个月)

### 目标

发布 iOS 和 Android 原生应用。

### 2.1 技术选型: React Native

#### 为什么选择 React Native？

- ✅ 可复用 80% 的 React 代码
- ✅ 性能接近原生
- ✅ 生态成熟，第三方库丰富
- ✅ 热更新支持
- ✅ 团队已熟悉 React

#### 项目结构

```
project-sanctuary-mobile/
├── src/
│   ├── shared/           # 与 Web 共享代码
│   │   ├── domain/       # 游戏引擎 (100% 复用)
│   │   ├── stores/       # 状态管理 (100% 复用)
│   │   ├── services/     # 业务逻辑 (80% 复用)
│   │   └── utils/        # 工具函数 (100% 复用)
│   ├── mobile/           # 移动端特有代码
│   │   ├── screens/      # 页面
│   │   ├── components/   # 组件
│   │   ├── navigation/   # 导航
│   │   └── native/       # 原生模块桥接
│   └── platform/
│       └── mobile/       # 移动端平台实现
├── ios/                  # iOS 原生代码
├── android/              # Android 原生代码
├── package.json
└── metro.config.js
```

### 2.2 代码复用策略

#### 100% 复用

- `domain/engine/` - 游戏引擎
- `domain/creator/` - 创作者工具
- `domain/theme/` - 主题系统
- `stores/` - 状态管理
- `services/gameLogic.ts` - 游戏逻辑

#### 80% 复用

- `services/` - 业务服务 (需要适配网络层)
- `utils/` - 工具函数

#### 需要重写

- UI 组件 (使用 React Native 组件)
- 导航 (使用 React Navigation)
- 动画 (使用 React Native Reanimated)

### 2.3 关键技术点

#### 导航

```bash
npm install @react-navigation/native @react-navigation/stack
```

```typescript
// mobile/navigation/AppNavigator.tsx
import { createStackNavigator } from '@react-navigation/stack';

const Stack = createStackNavigator();

export const AppNavigator = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="Home" component={HomeScreen} />
    <Stack.Screen name="Game" component={GameScreen} />
    <Stack.Screen name="Editor" component={EditorScreen} />
  </Stack.Navigator>
);
```

#### 原生能力

**推送通知**:

```bash
npm install @react-native-firebase/messaging
```

**应用内购买**:

```bash
npm install react-native-iap
```

**分享**:

```bash
npm install react-native-share
```

**触觉反馈**:

```typescript
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';

// 使用
ReactNativeHapticFeedback.trigger('impactLight');
```

### 2.4 性能优化

#### 列表优化

```typescript
import { FlatList } from 'react-native';

<FlatList
  data={games}
  renderItem={({ item }) => <GameCard game={item} />}
  keyExtractor={(item) => item.id}
  removeClippedSubviews={true}
  maxToRenderPerBatch={10}
  windowSize={5}
/>
```

#### 图片优化

```bash
npm install react-native-fast-image
```

```typescript
import FastImage from 'react-native-fast-image';

<FastImage
  source={{ uri: imageUrl, priority: FastImage.priority.high }}
  resizeMode={FastImage.resizeMode.cover}
/>
```

### 2.5 发布流程

#### iOS

1. 配置 App Store Connect
2. 准备应用截图和描述
3. 提交审核 (通常 1-3 天)

#### Android

1. 配置 Google Play Console
2. 准备应用截图和描述
3. 提交审核 (通常几小时)

### 时间表

- Month 1: 项目搭建 + 核心功能迁移
- Month 2: UI 开发 + 原生能力集成
- Month 3: 测试 + 优化
- Month 4: 发布 + 运营

---

## 💻 阶段 3: 桌面端编辑器 (3-5个月)

### 目标

发布 Windows/macOS/Linux 桌面编辑器。

### 3.1 技术选型: Tauri + React

#### 为什么选择 Tauri？

- ✅ 体积小 (< 10MB vs Electron 100MB+)
- ✅ 性能好 (Rust 后端)
- ✅ 安全性高
- ✅ 可复用 Web 代码
- ✅ 跨平台支持好

#### 项目结构

```
project-sanctuary-desktop/
├── src-tauri/            # Rust 后端
│   ├── src/
│   │   ├── main.rs
│   │   ├── commands/     # 前端调用的命令
│   │   │   ├── ai.rs     # AI 生成
│   │   │   ├── fs.rs     # 文件系统
│   │   │   └── game.rs   # 游戏管理
│   │   └── lib.rs
│   ├── Cargo.toml
│   └── tauri.conf.json
├── src/                  # React 前端
│   ├── editor/           # 编辑器 UI
│   │   ├── GameEditor/
│   │   ├── CardEditor/
│   │   ├── AssetManager/
│   │   └── PreviewPanel/
│   ├── shared/           # 与 Web 共享代码
│   └── platform/
│       └── desktop/      # 桌面端平台实现
└── package.json
```

### 3.2 核心功能

#### 游戏配置编辑器

```typescript
// editor/GameEditor/GameEditor.tsx
export const GameEditor: React.FC = () => {
  const [config, setConfig] = useState<GameConfig>();

  const handleSave = async () => {
    await invoke('save_game_config', { config });
  };

  return (
    <div className="game-editor">
      <ConfigPanel config={config} onChange={setConfig} />
      <PreviewPanel config={config} />
      <ActionBar onSave={handleSave} />
    </div>
  );
};
```

#### 卡牌编辑器

```typescript
// editor/CardEditor/CardEditor.tsx
export const CardEditor: React.FC = () => {
  const [card, setCard] = useState<Card>();

  const handleGenerateWithAI = async () => {
    const generated = await invoke('generate_card', {
      theme: card.theme,
      context: card.context,
    });
    setCard(generated);
  };

  return (
    <div className="card-editor">
      <CardForm card={card} onChange={setCard} />
      <AIPanel onGenerate={handleGenerateWithAI} />
      <PreviewCard card={card} />
    </div>
  );
};
```

#### Rust 后端命令

```rust
// src-tauri/src/commands/ai.rs
#[tauri::command]
async fn generate_card(theme: String, context: String) -> Result<Card, String> {
    // 调用 Gemini API
    let client = GeminiClient::new();
    let card = client.generate_card(&theme, &context).await?;
    Ok(card)
}

#[tauri::command]
async fn generate_image(prompt: String) -> Result<String, String> {
    let client = GeminiClient::new();
    let image_url = client.generate_image(&prompt).await?;
    Ok(image_url)
}
```

```rust
// src-tauri/src/commands/fs.rs
#[tauri::command]
async fn save_game_config(config: GameConfig) -> Result<(), String> {
    let json = serde_json::to_string_pretty(&config)
        .map_err(|e| e.to_string())?;

    std::fs::write("game.config.json", json)
        .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
async fn load_game_config() -> Result<GameConfig, String> {
    let json = std::fs::read_to_string("game.config.json")
        .map_err(|e| e.to_string())?;

    let config: GameConfig = serde_json::from_str(&json)
        .map_err(|e| e.to_string())?;

    Ok(config)
}
```

### 3.3 编辑器功能清单

#### 基础功能

- ✅ 游戏配置编辑
- ✅ 卡牌编辑器
- ✅ 属性编辑器
- ✅ 结局编辑器
- ✅ 主题编辑器

#### AI 功能

- ✅ AI 生成卡牌
- ✅ AI 生成图片
- ✅ AI 生成故事线
- ✅ 批量生成

#### 资源管理

- ✅ 图片管理器
- ✅ 音频管理器
- ✅ 资源导入/导出

#### 预览和测试

- ✅ 实时预览
- ✅ 游戏测试模式
- ✅ 调试工具

#### 发布

- ✅ 导出游戏包
- ✅ 上传到平台
- ✅ 版本管理

### 3.4 打包和分发

#### 配置

```json
// src-tauri/tauri.conf.json
{
  "package": {
    "productName": "Sanctuary Editor",
    "version": "1.0.0"
  },
  "tauri": {
    "bundle": {
      "identifier": "com.sanctuary.editor",
      "targets": ["msi", "dmg", "deb", "appimage"],
      "icon": ["icons/32x32.png", "icons/128x128.png", "icons/icon.icns", "icons/icon.ico"]
    }
  }
}
```

#### 构建

```bash
# Windows
npm run tauri build -- --target x86_64-pc-windows-msvc

# macOS
npm run tauri build -- --target x86_64-apple-darwin

# Linux
npm run tauri build -- --target x86_64-unknown-linux-gnu
```

### 时间表

- Month 1: Tauri 项目搭建 + 基础编辑器
- Month 2: AI 功能集成
- Month 3: 资源管理 + 预览功能
- Month 4: 测试 + 优化
- Month 5: 打包 + 分发

---

## 🔄 代码共享策略

### 共享代码库结构

```
packages/
├── core/                 # 核心逻辑 (100% 共享)
│   ├── domain/
│   ├── stores/
│   └── utils/
├── ui-primitives/        # 基础 UI (平台适配)
│   ├── Button/
│   ├── Input/
│   └── Card/
└── platform/             # 平台抽象
    ├── types.ts
    ├── web/
    ├── mobile/
    └── desktop/
```

### Monorepo 管理

```bash
# 使用 pnpm workspace
pnpm-workspace.yaml:
packages:
  - 'packages/*'
  - 'apps/*'
```

### 依赖管理

```json
// packages/core/package.json
{
  "name": "@sanctuary/core",
  "version": "1.0.0",
  "main": "dist/index.js",
  "types": "dist/index.d.ts"
}

// apps/web/package.json
{
  "dependencies": {
    "@sanctuary/core": "workspace:*"
  }
}
```

---

## 📊 技术对比

| 特性     | Web (H5) | Mobile (RN) | Desktop (Tauri) |
| -------- | -------- | ----------- | --------------- |
| 开发语言 | TS/React | TS/React    | TS/React + Rust |
| 包体积   | ~2MB     | ~30MB       | ~10MB           |
| 启动速度 | 快       | 中          | 快              |
| 性能     | 中       | 高          | 高              |
| 原生能力 | 有限     | 完整        | 完整            |
| 分发方式 | URL      | App Store   | 下载安装        |
| 更新方式 | 即时     | 热更新      | 自动更新        |
| 开发成本 | 低       | 中          | 中              |

---

## 🎯 里程碑

### M1: H5 平台优化 (1个月)

- ✅ 平台抽象层
- ✅ 统一状态管理
- ✅ 组件库标准化
- ✅ PWA 支持

### M2: 移动端 Beta (4个月)

- ✅ React Native 项目搭建
- ✅ 核心功能迁移
- ✅ 原生能力集成
- ✅ Beta 测试

### M3: 移动端正式发布 (6个月)

- ✅ 性能优化
- ✅ App Store 上架
- ✅ Google Play 上架

### M4: 桌面编辑器 Beta (9个月)

- ✅ Tauri 项目搭建
- ✅ 编辑器核心功能
- ✅ AI 集成
- ✅ Beta 测试

### M5: 全平台上线 (12个月)

- ✅ 桌面编辑器正式发布
- ✅ 三端数据同步
- ✅ UGC 平台完善

---

## 💡 最佳实践

### 1. 代码组织

- 按功能模块组织，不按平台
- 共享代码放在 `packages/core`
- 平台特定代码放在各自 app 中

### 2. 样式管理

- 使用 CSS-in-JS (styled-components)
- 定义统一的设计 token
- 平台适配通过主题系统

### 3. 测试策略

- 单元测试: Jest
- 集成测试: React Testing Library
- E2E 测试: Playwright (Web), Detox (Mobile)

### 4. CI/CD

- GitHub Actions 自动构建
- 自动化测试
- 自动发布到各平台

---

## 📝 总结

### 关键决策

1. **移动端**: React Native (性能 + 代码复用)
2. **桌面端**: Tauri (轻量 + 安全)
3. **状态管理**: Zustand (简单 + 高效)
4. **代码共享**: Monorepo (统一管理)

### 下一步行动

1. **本周**: 创建平台抽象层
2. **本月**: 完成 H5 重构
3. **下季度**: 启动移动端开发
4. **明年**: 全平台上线

### 预期收益

- 📱 覆盖 iOS/Android 用户
- 💻 提供专业编辑器工具
- 🚀 降低 UGC 创作门槛
- 💰 多平台变现渠道
