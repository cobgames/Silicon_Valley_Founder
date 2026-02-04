# Supabase 平台测试指南

## 🚀 快速开始

### 方法 1: 使用测试页面（推荐）

1. **启动开发服务器**
```bash
npm run dev
```

2. **打开测试页面**
```
http://localhost:3000/test-platform.html
```

3. **点击"开始测试"按钮**
   - 测试会自动运行
   - 实时显示测试进度
   - 显示详细的测试日志

### 方法 2: 使用浏览器控制台

1. **启动开发服务器**
```bash
npm run dev
```

2. **打开主页**
```
http://localhost:3000
```

3. **打开浏览器控制台**
   - Chrome/Edge: F12 或 Ctrl+Shift+I
   - Firefox: F12 或 Ctrl+Shift+K
   - Safari: Cmd+Option+I

4. **运行测试**
```javascript
// 导入测试函数
import { testPlatform } from './src/test-platform.ts';

// 运行测试
await testPlatform();
```

---

## 🧪 测试内容

测试脚本会依次测试以下功能：

### 1. 用户认证 ✅
- ✅ 用户注册（signUp）
- ✅ 用户登录（signIn）
- ✅ 获取当前用户（getCurrentUser）
- ✅ 用户登出（signOut）

### 2. 游戏管理 ✅
- ✅ 创建游戏（createGame）
- ✅ 查询游戏列表（listGames）
- ✅ 更新游戏（updateGame）
- ✅ 获取单个游戏（getGame）

### 3. 内容管理 ✅
- ✅ 创建内容（createContent）
- ✅ 查询内容列表（listContent）

### 4. 文件存储 ✅
- ✅ 上传文件（upload）
- ✅ 获取文件 URL（getUrl）
- ✅ 下载文件（download）

---

## 📊 预期结果

### 成功的测试输出

```
==================================================
🧪 开始测试 Supabase 平台抽象层
==================================================

==================================================
1️⃣ 测试用户注册
==================================================
ℹ️  注册邮箱: test-1738675200000@example.com
✅ 用户注册成功！
ℹ️  用户 ID: 12345678-1234-1234-1234-123456789abc
ℹ️  用户邮箱: test-1738675200000@example.com

==================================================
2️⃣ 测试用户登录
==================================================
✅ 用户登录成功！
ℹ️  Access Token: eyJhbGciOiJIUzI1NiI...
ℹ️  Token 过期时间: 2024-02-05 10:30:00

... (更多测试输出)

==================================================
🎉 所有测试通过！
==================================================
✅ Supabase 平台抽象层工作正常
```

---

## ❌ 常见问题

### 问题 1: 环境变量未加载

**错误信息**:
```
Missing Supabase configuration
```

**解决方案**:
1. 检查 `.env.local` 文件是否存在
2. 确认文件中有以下配置：
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key
```
3. 重启开发服务器

### 问题 2: 数据库表不存在

**错误信息**:
```
relation "users" does not exist
```

**解决方案**:
1. 登录 Supabase Dashboard
2. 进入 SQL Editor
3. 执行数据库 Schema（见实施指南）

### 问题 3: 存储桶不存在

**错误信息**:
```
Bucket not found
```

**解决方案**:
1. 登录 Supabase Dashboard
2. 进入 Storage
3. 创建名为 `game-assets` 的存储桶
4. 设置为 Public

### 问题 4: 认证失败

**错误信息**:
```
Invalid login credentials
```

**解决方案**:
1. 检查 Supabase Dashboard > Authentication
2. 确认 Email 认证已启用
3. 检查邮箱确认设置（测试时可以禁用邮箱确认）

### 问题 5: CORS 错误

**错误信息**:
```
CORS policy: No 'Access-Control-Allow-Origin' header
```

**解决方案**:
1. 检查 Supabase URL 是否正确
2. 确认使用的是 Anon Key 而不是 Service Key
3. 检查 Supabase 项目状态是否正常

---

## 🔧 调试技巧

### 1. 查看详细错误信息

在浏览器控制台中：
```javascript
import { getPlatform } from './src/platform';

const platform = getPlatform();

try {
  const user = await platform.auth.signUp('test@example.com', 'password');
  console.log('成功:', user);
} catch (error) {
  console.error('错误:', error);
  console.error('详细信息:', error.message);
  console.error('堆栈:', error.stack);
}
```

### 2. 检查 Supabase 连接

```javascript
import { getPlatform } from './src/platform';

const platform = getPlatform();
console.log('平台类型:', platform.type);
console.log('数据库:', platform.database);
console.log('存储:', platform.storage);
console.log('认证:', platform.auth);
```

### 3. 查看 Supabase Dashboard 日志

1. 登录 Supabase Dashboard
2. 进入 Logs
3. 查看 API 请求日志
4. 查看错误信息

---

## 📝 测试数据清理

测试会创建以下数据：

- **用户**: `test-{timestamp}@example.com`
- **游戏**: "测试游戏 - 硅谷创业之旅"
- **内容**: 测试卡牌数据
- **文件**: `test/{user_id}/test-{timestamp}.txt`

### 手动清理（可选）

1. **清理用户**
```sql
DELETE FROM auth.users WHERE email LIKE 'test-%@example.com';
```

2. **清理游戏**
```sql
DELETE FROM games WHERE name LIKE '测试游戏%';
```

3. **清理文件**
   - 进入 Supabase Storage
   - 删除 `test/` 目录

---

## ✅ 测试通过标准

测试通过需要满足：

1. ✅ 所有 10 个测试步骤都成功
2. ✅ 没有错误信息
3. ✅ 控制台显示 "🎉 所有测试通过！"
4. ✅ 返回的数据结构正确

---

## 🎯 下一步

测试通过后，你可以：

1. **集成到现有代码**
   - 在游戏组件中使用平台抽象层
   - 实现游戏保存/加载功能

2. **开发用户界面**
   - 创建登录/注册页面
   - 添加用户状态管理

3. **添加更多功能**
   - 游戏分享
   - 社区功能
   - 排行榜

---

## 📚 相关文档

- [平台快速参考](PLATFORM_QUICK_REFERENCE.md)
- [实施指南](PLATFORM_IMPLEMENTATION_GUIDE.md)
- [平台 README](../src/platform/README.md)

---

**准备好了吗？运行测试吧！** 🚀

```bash
npm run dev
# 然后访问 http://localhost:3000/test-platform.html
```
