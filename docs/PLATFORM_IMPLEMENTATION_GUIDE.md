# 平台抽象层实施指南

## ✅ 已完成的工作

### 1. 目录结构创建
```
src/platform/
├── types/
│   └── index.ts           # 核心接口定义
├── database/
│   └── supabase.ts        # Supabase 数据库实现
├── storage/
│   └── supabase.ts        # Supabase 存储实现
├── auth/
│   └── supabase.ts        # Supabase 认证实现
├── index.ts               # 平台工厂和全局实例
├── examples.ts            # 使用示例
└── README.md              # 文档
```

### 2. 核心接口定义 ✅
- `IDatabase`: 数据库操作接口（用户、游戏、内容）
- `IStorage`: 文件存储接口（上传、下载、URL）
- `IAuth`: 认证接口（注册、登录、Token 管理）
- `IPlatform`: 统一平台接口

### 3. Supabase 实现 ✅
- `SupabaseDatabase`: 完整的数据库操作实现
- `SupabaseStorage`: 文件存储实现
- `SupabaseAuth`: 用户认证实现

### 4. 配置系统 ✅
- `PlatformFactory`: 根据配置创建平台实例
- `getPlatform()`: 全局单例访问
- 环境变量配置支持

### 5. 文档和示例 ✅
- 完整的 README 文档
- 6 个实用示例
- 数据库 Schema 定义
- 最佳实践指南

---

## 🚀 下一步：Supabase 项目设置

### 步骤 1: 创建 Supabase 项目

1. 访问 [Supabase](https://supabase.com/)
2. 点击 "New Project"
3. 填写项目信息：
   - Name: `project-sanctuary`
   - Database Password: 设置强密码
   - Region: 选择最近的区域

### 步骤 2: 创建数据库表

在 Supabase Dashboard > SQL Editor 中执行以下 SQL：

```sql
-- 启用 UUID 扩展
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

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

-- 创建索引
CREATE INDEX idx_games_user_id ON games(user_id);
CREATE INDEX idx_games_project_id ON games(project_id);
CREATE INDEX idx_games_is_public ON games(is_public);
CREATE INDEX idx_content_game_id ON content(game_id);
CREATE INDEX idx_content_type ON content(type);

-- 创建更新时间触发器
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_games_updated_at
  BEFORE UPDATE ON games
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
```

### 步骤 3: 配置存储桶

1. 进入 Storage > Create a new bucket
2. 名称: `game-assets`
3. 设置为 Public bucket
4. 点击 Create bucket

### 步骤 4: 配置认证

1. 进入 Authentication > Providers
2. 启用 Email provider
3. 配置邮件模板（可选）：
   - Confirm signup
   - Reset password
   - Magic link

### 步骤 5: 获取 API 密钥

1. 进入 Settings > API
2. 复制以下信息：
   - Project URL
   - anon/public key

### 步骤 6: 配置环境变量

创建 `.env.local` 文件：

```env
# Gemini API (已有)
VITE_GEMINI_API_KEY=your_existing_gemini_key

# 平台配置
VITE_PLATFORM_TYPE=web
VITE_BACKEND_TYPE=supabase

# Supabase 配置
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key_here
```

---

## 🧪 测试平台抽象层

### 1. 创建测试文件

创建 `src/test-platform.ts`：

```typescript
import { getPlatform } from './platform';

async function testPlatform() {
  console.log('🧪 测试平台抽象层...\n');

  const platform = getPlatform();

  try {
    // 测试认证
    console.log('1️⃣ 测试用户注册...');
    const user = await platform.auth.signUp(
      'test@example.com',
      'testPassword123'
    );
    console.log('✅ 注册成功:', user.email);

    // 测试登录
    console.log('\n2️⃣ 测试用户登录...');
    const session = await platform.auth.signIn(
      'test@example.com',
      'testPassword123'
    );
    console.log('✅ 登录成功');

    // 测试创建游戏
    console.log('\n3️⃣ 测试创建游戏...');
    const game = await platform.database.createGame({
      user_id: user.id,
      project_id: 'sv-founder',
      name: 'Test Game',
      config: { stats: { money: 50, sanity: 50, team: 50, hype: 50 } },
    });
    console.log('✅ 游戏创建成功:', game.name);

    // 测试查询游戏
    console.log('\n4️⃣ 测试查询游戏...');
    const games = await platform.database.listGames({ user_id: user.id });
    console.log('✅ 找到', games.length, '个游戏');

    console.log('\n🎉 所有测试通过！');
  } catch (error) {
    console.error('❌ 测试失败:', error);
  }
}

testPlatform();
```

### 2. 运行测试

```bash
npm run dev
# 在浏览器控制台中运行测试
```

---

## 📝 集成到现有代码

### 示例：在游戏中使用平台

```typescript
// 在游戏组件中
import { getPlatform } from '@/platform';

export function GameComponent() {
  const platform = getPlatform();

  const saveGame = async () => {
    const user = await platform.auth.getCurrentUser();
    if (!user) {
      console.log('请先登录');
      return;
    }

    await platform.database.createGame({
      user_id: user.id,
      project_id: 'sv-founder',
      name: 'My Game',
      config: gameState,
    });
  };

  return (
    <button onClick={saveGame}>
      保存游戏
    </button>
  );
}
```

---

## 🎯 后续任务

### 立即执行（本周）
- [ ] 创建 Supabase 项目
- [ ] 执行数据库 Schema
- [ ] 配置存储桶
- [ ] 设置环境变量
- [ ] 运行测试验证

### 短期任务（下周）
- [ ] 在现有游戏中集成平台抽象层
- [ ] 实现用户登录/注册 UI
- [ ] 实现游戏保存/加载功能
- [ ] 添加错误处理和用户反馈

### 中期任务（本月）
- [ ] 实现游戏分享功能
- [ ] 添加用户个人空间
- [ ] 实现游戏浏览和搜索
- [ ] 添加社区功能

---

## 🔧 故障排查

### 问题 1: 环境变量未加载

**症状**: `Missing Supabase configuration` 错误

**解决方案**:
1. 确认 `.env.local` 文件存在
2. 重启开发服务器
3. 检查变量名是否以 `VITE_` 开头

### 问题 2: Supabase 连接失败

**症状**: `Failed to connect to Supabase` 错误

**解决方案**:
1. 检查 URL 和 Key 是否正确
2. 确认 Supabase 项目状态正常
3. 检查网络连接

### 问题 3: 数据库操作失败

**症状**: `Failed to create/update/delete` 错误

**解决方案**:
1. 检查数据库表是否已创建
2. 确认 RLS (Row Level Security) 策略
3. 查看 Supabase Dashboard 的日志

---

## 📚 相关文档

- [平台抽象层 README](./src/platform/README.md)
- [后端架构演进策略](./docs/BACKEND_EVOLUTION_STRATEGY.md)
- [技术架构评估](./docs/TECH_ARCHITECTURE_REVIEW.md)
- [Supabase 文档](https://supabase.com/docs)

---

## 💡 最佳实践

1. **始终使用抽象层**: 不要直接使用 Supabase 客户端
2. **错误处理**: 所有数据库操作都要 try-catch
3. **类型安全**: 使用 TypeScript 类型定义
4. **环境变量**: 敏感信息不要提交到 Git
5. **测试优先**: 新功能先写测试

---

**准备好了吗？让我们开始设置 Supabase 项目！** 🚀
