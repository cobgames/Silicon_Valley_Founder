# 平台抽象层 - 快速参考

## 🚀 快速开始

### 1. 环境变量配置
```env
# .env.local
VITE_GEMINI_API_KEY=your_gemini_key
VITE_PLATFORM_TYPE=web
VITE_BACKEND_TYPE=supabase
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key
```

### 2. 基本使用
```typescript
import { getPlatform } from '@/platform';

const platform = getPlatform();

// 认证
await platform.auth.signUp(email, password);
await platform.auth.signIn(email, password);

// 数据库
await platform.database.createGame(data);
await platform.database.listGames(filters);

// 存储
await platform.storage.upload(file, path);
await platform.storage.getUrl(path);
```

## 📋 Supabase 设置清单

- [ ] 创建 Supabase 项目
- [ ] 执行数据库 Schema（见实施指南）
- [ ] 创建 `game-assets` 存储桶
- [ ] 启用 Email 认证
- [ ] 复制 URL 和 Anon Key
- [ ] 配置 `.env.local`
- [ ] 运行测试验证

## 🗄️ 数据库 Schema (SQL)

```sql
-- 用户表
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT UNIQUE NOT NULL,
  username TEXT,
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 游戏表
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

-- 内容表
CREATE TABLE content (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  game_id UUID REFERENCES games(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('card', 'image', 'story')),
  data JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 索引
CREATE INDEX idx_games_user_id ON games(user_id);
CREATE INDEX idx_games_project_id ON games(project_id);
CREATE INDEX idx_games_is_public ON games(is_public);
CREATE INDEX idx_content_game_id ON content(game_id);
```

## 📚 常用 API

### 认证
```typescript
// 注册
const user = await platform.auth.signUp(email, password);

// 登录
const session = await platform.auth.signIn(email, password);

// 获取当前用户
const user = await platform.auth.getCurrentUser();

// 登出
await platform.auth.signOut();
```

### 用户管理
```typescript
// 获取用户
const user = await platform.database.getUser(id);

// 更新用户
await platform.database.updateUser(id, { username: 'new' });
```

### 游戏管理
```typescript
// 创建游戏
const game = await platform.database.createGame({
  user_id: userId,
  project_id: 'sv-founder',
  name: 'My Game',
  config: { /* ... */ },
});

// 查询游戏
const games = await platform.database.listGames({
  user_id: userId,
  limit: 10,
});

// 更新游戏
await platform.database.updateGame(gameId, {
  name: 'New Name',
  config: { /* ... */ },
});
```

### 文件存储
```typescript
// 上传
const path = await platform.storage.upload(blob, 'images/card.png');

// 获取 URL
const url = await platform.storage.getUrl(path);

// 下载
const blob = await platform.storage.download(path);

// 列出文件
const files = await platform.storage.list('images/');
```

## 🔧 故障排查

### 环境变量未加载
```bash
# 1. 检查文件名
ls -la .env.local

# 2. 重启开发服务器
npm run dev
```

### Supabase 连接失败
```typescript
// 检查配置
console.log(import.meta.env.VITE_SUPABASE_URL);
console.log(import.meta.env.VITE_SUPABASE_ANON_KEY);
```

### 数据库操作失败
- 检查表是否已创建
- 查看 Supabase Dashboard 日志
- 确认 RLS 策略配置

## 📖 文档链接

- [平台 README](../src/platform/README.md)
- [实施指南](./PLATFORM_IMPLEMENTATION_GUIDE.md)
- [完成报告](./PLATFORM_COMPLETION_REPORT.md)
- [后端演进策略](./BACKEND_EVOLUTION_STRATEGY.md)

## 💡 最佳实践

1. ✅ 始终使用 `getPlatform()` 而不是直接使用 Supabase
2. ✅ 所有数据库操作都要 try-catch
3. ✅ 使用 TypeScript 类型定义
4. ✅ 敏感信息放在 `.env.local`
5. ✅ 定期备份数据库

## 🎯 下一步

1. 创建 Supabase 项目
2. 执行数据库 Schema
3. 配置环境变量
4. 运行测试验证
5. 集成到现有代码

---

**需要帮助？** 查看 [实施指南](./PLATFORM_IMPLEMENTATION_GUIDE.md)
