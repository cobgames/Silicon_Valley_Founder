# 平台抽象层

## 概述

平台抽象层为 Project Sanctuary 提供统一的后端接口，支持从 Supabase 平滑迁移到自建服务器。

## 架构设计

```
应用层 (App)
    ↓
平台抽象层 (Platform Abstraction)
    ↓
具体实现 (Supabase / PostgreSQL / ...)
```

## 核心接口

### IDatabase - 数据库接口
- 用户管理：CRUD 操作
- 游戏管理：创建、查询、更新游戏
- 内容管理：卡牌、图片、故事内容

### IStorage - 存储接口
- 文件上传/下载
- 获取公开 URL
- 文件列表

### IAuth - 认证接口
- 用户注册/登录/登出
- Token 管理
- 密码重置

## 快速开始

### 1. 配置环境变量

创建 `.env.local` 文件：

```env
# 平台类型
VITE_PLATFORM_TYPE=web

# 后端类型
VITE_BACKEND_TYPE=supabase

# Supabase 配置
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

### 2. 使用平台实例

```typescript
import { getPlatform } from '@/platform';

// 获取平台实例
const platform = getPlatform();

// 使用数据库
const user = await platform.database.getUser('user-id');

// 使用存储
const url = await platform.storage.upload(file, 'images/card.png');

// 使用认证
const session = await platform.auth.signIn(email, password);
```

## 使用示例

### 用户管理

```typescript
import { getPlatform } from '@/platform';

const platform = getPlatform();

// 注册用户
const user = await platform.auth.signUp('user@example.com', 'password123');

// 登录
const session = await platform.auth.signIn('user@example.com', 'password123');

// 获取当前用户
const currentUser = await platform.auth.getCurrentUser();

// 更新用户信息
await platform.database.updateUser(user.id, {
  username: 'newname',
  avatar_url: 'https://...',
});
```

### 游戏管理

```typescript
import { getPlatform } from '@/platform';

const platform = getPlatform();

// 创建游戏
const game = await platform.database.createGame({
  user_id: 'user-id',
  project_id: 'sv-founder',
  name: 'My Silicon Valley Story',
  config: {
    // 游戏配置
  },
  is_public: true,
});

// 查询用户的游戏
const games = await platform.database.listGames({
  user_id: 'user-id',
  limit: 10,
});

// 更新游戏
await platform.database.updateGame(game.id, {
  name: 'Updated Name',
  config: { /* 新配置 */ },
});
```

### 文件存储

```typescript
import { getPlatform } from '@/platform';

const platform = getPlatform();

// 上传图片
const file = new Blob([imageData], { type: 'image/png' });
const path = await platform.storage.upload(file, 'images/card-123.png');

// 获取公开 URL
const url = await platform.storage.getUrl(path);

// 下载文件
const downloadedFile = await platform.storage.download(path);

// 列出文件
const files = await platform.storage.list('images/');
```

## 数据库 Schema

### users 表

```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT UNIQUE NOT NULL,
  username TEXT,
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### games 表

```sql
CREATE TABLE games (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  project_id TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  config JSONB NOT NULL,
  is_public BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_games_user_id ON games(user_id);
CREATE INDEX idx_games_project_id ON games(project_id);
CREATE INDEX idx_games_is_public ON games(is_public);
```

### content 表

```sql
CREATE TABLE content (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  game_id UUID REFERENCES games(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('card', 'image', 'story')),
  data JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_content_game_id ON content(game_id);
CREATE INDEX idx_content_type ON content(type);
```

## Supabase 设置

### 1. 创建 Supabase 项目

访问 [Supabase](https://supabase.com/) 创建新项目。

### 2. 执行 SQL

在 Supabase SQL Editor 中执行上述 Schema。

### 3. 配置存储桶

创建名为 `game-assets` 的存储桶，设置为公开访问。

### 4. 配置认证

在 Authentication 设置中：
- 启用 Email 认证
- 配置邮件模板（可选）

### 5. 获取 API 密钥

在 Settings > API 中获取：
- Project URL
- Anon/Public Key

## 迁移策略

### 阶段 1: 使用 Supabase（当前）

```typescript
// .env.local
VITE_BACKEND_TYPE=supabase
VITE_SUPABASE_URL=https://...
VITE_SUPABASE_ANON_KEY=...
```

### 阶段 2: 混合架构（未来）

```typescript
// 部分功能使用自建服务器
// 用户认证仍使用 Supabase
```

### 阶段 3: 完全自建（未来）

```typescript
// .env.local
VITE_BACKEND_TYPE=postgres
VITE_DB_HOST=localhost
VITE_DB_PORT=5432
```

## 测试

```typescript
import { PlatformFactory } from '@/platform';

// 创建测试平台实例
const testPlatform = PlatformFactory.create({
  type: 'web',
  backend: 'supabase',
  supabase: {
    url: 'test-url',
    anonKey: 'test-key',
  },
});

// 使用测试实例
const user = await testPlatform.database.getUser('test-id');
```

## 最佳实践

### 1. 始终使用抽象层

❌ 不要直接使用 Supabase：
```typescript
import { createClient } from '@supabase/supabase-js';
const supabase = createClient(url, key);
```

✅ 使用平台抽象层：
```typescript
import { getPlatform } from '@/platform';
const platform = getPlatform();
```

### 2. 错误处理

```typescript
try {
  const user = await platform.database.getUser(id);
} catch (error) {
  console.error('Failed to get user:', error);
  // 处理错误
}
```

### 3. 类型安全

```typescript
import type { User, Game } from '@/platform/types';

const user: User = await platform.database.getUser(id);
const games: Game[] = await platform.database.listGames({ user_id: id });
```

## 未来扩展

### 添加新的后端实现

1. 创建实现类：
```typescript
// src/platform/database/postgres.ts
export class PostgresDatabase implements IDatabase {
  // 实现接口方法
}
```

2. 在工厂中注册：
```typescript
// src/platform/index.ts
if (config.backend === 'postgres') {
  return this.createPostgresPlatform(config);
}
```

### 添加新的功能

1. 扩展接口：
```typescript
// src/platform/types/index.ts
export interface IDatabase {
  // 新方法
  searchGames(query: string): Promise<Game[]>;
}
```

2. 实现方法：
```typescript
// src/platform/database/supabase.ts
async searchGames(query: string): Promise<Game[]> {
  // 实现搜索逻辑
}
```

## 相关文档

- [后端架构演进策略](../../docs/BACKEND_EVOLUTION_STRATEGY.md)
- [技术架构评估](../../docs/TECH_ARCHITECTURE_REVIEW.md)
- [Supabase 文档](https://supabase.com/docs)
