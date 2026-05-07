---
title: '后端架构演进策略：Supabase → 自建服务器'
status: active
owner: 'docs-team'
last_updated: '2026-02-21'
source_of_truth: yes
---

# 后端架构演进策略：Supabase → 自建服务器

**分析日期**: 2026-02-04
**项目**: Project Sanctuary
**目标**: 从 Supabase 平滑过渡到自建后端

---

## 📊 执行摘要

### 当前状态

- ✅ 使用 Supabase（PostgreSQL + Auth + Storage + Realtime）
- ✅ 快速启动，无需运维
- ⚠️ 成本随用户增长快速上升
- ⚠️ 功能受限，无法完全定制

### 演进目标

- 🎯 保持 Supabase 的开发体验
- 🎯 降低长期成本
- 🎯 完全控制数据和功能
- 🎯 支持大规模 AI 生成和存储

---

## 🏗️ 架构演进路线

### 阶段 0: 当前架构（Supabase）

```
前端 (Web/Mobile)
        ↓
    Supabase
    ├── PostgreSQL (数据库)
    ├── Auth (认证)
    ├── Storage (文件存储)
    ├── Realtime (实时订阅)
    └── Edge Functions (Serverless)
```

**优势**:

- ✅ 快速启动（0 运维）
- ✅ 开发体验好
- ✅ 自动扩展
- ✅ 内置认证和存储

**劣势**:

- ❌ 成本高（$25/月起，随用户增长）
- ❌ 功能受限（无法深度定制）
- ❌ 数据不在自己手中
- ❌ AI 生成成本高（需要大量存储和计算）

---

### 阶段 1: 混合架构（Supabase + 自建 API）

**时间**: 3-6 个月后
**触发条件**: 用户 > 1000 或月成本 > $200

```
前端 (Web/Mobile)
        ↓
    API Gateway (自建)
    ├── Supabase (用户数据、认证)
    └── 自建后端
        ├── AI 生成服务
        ├── 内容审核服务
        └── 文件处理服务
```

**迁移策略**:

1. **保留 Supabase**: 用户认证、基础数据
2. **自建服务**: AI 生成、大文件存储、复杂业务逻辑

**优势**:

- ✅ 降低 AI 生成成本（自建服务器）
- ✅ 保持 Supabase 的认证和基础功能
- ✅ 逐步迁移，风险低

---

### 阶段 2: 完全自建（推荐最终架构）

**时间**: 6-12 个月后
**触发条件**: 用户 > 10,000 或月成本 > $1000

```
前端 (Web/Mobile)
        ↓
    Nginx (负载均衡)
        ↓
    后端服务集群
    ├── API 服务 (NestJS)
    │   ├── 用户服务
    │   ├── 游戏服务
    │   ├── 内容服务
    │   └── 支付服务
    ├── AI 服务 (Python/Node.js)
    │   ├── 卡牌生成
    │   ├── 图片生成
    │   └── 故事生成
    ├── 数据库
    │   ├── PostgreSQL (主数据库)
    │   ├── Redis (缓存)
    │   └── MongoDB (日志/分析)
    └── 对象存储
        ├── MinIO (自建 S3)
        └── CDN (图片分发)
```

---

## 💰 成本对比分析

### Supabase 成本预估

| 用户数  | 数据库 | 存储   | 带宽   | 月成本     | 年成本  |
| ------- | ------ | ------ | ------ | ---------- | ------- |
| 1,000   | $25    | $50    | $25    | **$100**   | $1,200  |
| 10,000  | $100   | $200   | $100   | **$400**   | $4,800  |
| 50,000  | $500   | $1,000 | $500   | **$2,000** | $24,000 |
| 100,000 | $1,000 | $2,000 | $1,000 | **$4,000** | $48,000 |

**关键问题**:

- 🔴 AI 生成的图片存储成本极高
- 🔴 用户上传的内容存储成本高
- 🔴 带宽成本随用户增长线性增长

---

### 自建服务器成本预估

#### 初期配置（支持 1-10K 用户）

**服务器**:

```
阿里云/AWS:
- 应用服务器: 4核8G × 2 = $100/月
- 数据库服务器: 8核16G × 1 = $150/月
- Redis 服务器: 2核4G × 1 = $30/月
- 对象存储: 1TB = $20/月
- CDN: 1TB 流量 = $50/月
- 总计: $350/月 = $4,200/年
```

**人力成本**:

```
- DevOps 工程师: $5,000/月 × 0.5 = $2,500/月
- 年成本: $30,000
```

**总成本**: $34,200/年

**对比 Supabase**:

- 10K 用户: $4,800/年 (Supabase) vs $34,200/年 (自建)
- **Supabase 更便宜！**

---

#### 中期配置（支持 10-50K 用户）

**服务器**:

```
- 应用服务器: 8核16G × 3 = $450/月
- 数据库服务器: 16核32G × 1 = $300/月
- Redis 集群: 4核8G × 2 = $120/月
- 对象存储: 10TB = $150/月
- CDN: 10TB 流量 = $300/月
- 总计: $1,320/月 = $15,840/年
```

**人力成本**: $30,000/年

**总成本**: $45,840/年

**对比 Supabase**:

- 50K 用户: $24,000/年 (Supabase) vs $45,840/年 (自建)
- **Supabase 仍然更便宜！**

---

#### 大规模配置（支持 50-100K 用户）

**服务器**:

```
- 应用服务器: 16核32G × 5 = $1,500/月
- 数据库服务器: 32核64G × 2 = $1,200/月
- Redis 集群: 8核16G × 3 = $360/月
- 对象存储: 50TB = $600/月
- CDN: 50TB 流量 = $1,000/月
- 总计: $4,660/月 = $55,920/年
```

**人力成本**: $50,000/年（需要专职 DevOps）

**总成本**: $105,920/年

**对比 Supabase**:

- 100K 用户: $48,000/年 (Supabase) vs $105,920/年 (自建)
- **Supabase 仍然更便宜！**

---

### 🤔 等等，为什么自建更贵？

**关键因素**:

1. **人力成本**: DevOps 工程师 $30K-50K/年
2. **运维复杂度**: 监控、备份、安全、扩展
3. **学习成本**: 需要时间掌握运维技能

**但是...**

---

## 🎯 为什么还要自建？

### 关键原因

#### 1. **AI 生成成本控制** 🤖

**Supabase 存储成本**:

```
AI 生成 1 张图片 = 2MB
1000 张图片 = 2GB = $0.50/月
10,000 张图片 = 20GB = $5/月
100,000 张图片 = 200GB = $50/月
1,000,000 张图片 = 2TB = $500/月

用户生成内容 (UGC):
- 每个用户平均生成 10 个游戏
- 每个游戏 50 张图片
- 10,000 用户 = 500,000 游戏 = 25,000,000 张图片
- 存储成本: 50TB = $12,500/月 = $150,000/年
```

**自建存储成本**:

```
MinIO (自建 S3):
- 50TB 硬盘: $5,000 一次性
- 服务器: $200/月 = $2,400/年
- 总成本: $7,400/年

节省: $150,000 - $7,400 = $142,600/年！
```

#### 2. **数据完全控制** 🔒

**Supabase**:

- ❌ 数据在第三方
- ❌ 无法深度优化
- ❌ 受限于 Supabase 的功能

**自建**:

- ✅ 数据完全掌控
- ✅ 可以深度优化
- ✅ 可以定制任何功能

#### 3. **AI 服务集成** 🧠

**Supabase Edge Functions**:

- ❌ 冷启动慢（1-3 秒）
- ❌ 执行时间限制（10 秒）
- ❌ 内存限制（512MB）
- ❌ 无法运行大型 AI 模型

**自建 AI 服务**:

- ✅ 无冷启动
- ✅ 无时间限制
- ✅ 可以运行大型模型
- ✅ 可以使用 GPU 加速

#### 4. **功能定制** 🛠️

**需要自建的功能**:

```
✅ 复杂的内容审核（AI 模型）
✅ 实时协作编辑（WebSocket）
✅ 大规模批量生成（队列系统）
✅ 高级分析和推荐（机器学习）
✅ 自定义支付流程
```

---

## 🏗️ 推荐架构：混合方案

### 最佳实践：分阶段迁移

#### 阶段 1: MVP（当前）- 100% Supabase

**时间**: 0-6 个月
**用户**: 0-1,000

```
前端 → Supabase (全部功能)
```

**优势**:

- ✅ 快速启动
- ✅ 0 运维
- ✅ 专注产品

**成本**: $100-200/月

---

#### 阶段 2: 混合架构 - Supabase + 自建 AI

**时间**: 6-12 个月
**用户**: 1,000-10,000

```
前端
  ↓
API Gateway (自建)
  ├── Supabase (用户、基础数据)
  └── 自建服务
      ├── AI 生成服务 (Python + GPU)
      ├── 对象存储 (MinIO)
      └── CDN (自建)
```

**迁移内容**:

1. ✅ AI 图片生成 → 自建服务器
2. ✅ 大文件存储 → MinIO
3. ✅ 图片分发 → 自建 CDN
4. ⏸️ 用户认证 → 保留 Supabase
5. ⏸️ 基础数据 → 保留 Supabase

**优势**:

- ✅ 降低 AI 成本 80%
- ✅ 降低存储成本 90%
- ✅ 保持 Supabase 的认证和基础功能
- ✅ 风险低，逐步迁移

**成本**: $500-800/月

---

#### 阶段 3: 完全自建 - 自建所有服务

**时间**: 12-24 个月
**用户**: 10,000+

```
前端
  ↓
Nginx (负载均衡)
  ↓
后端服务集群
  ├── API 服务 (NestJS)
  ├── AI 服务 (Python)
  ├── PostgreSQL
  ├── Redis
  └── MinIO + CDN
```

**迁移内容**:

1. ✅ 用户认证 → 自建 (JWT)
2. ✅ 所有数据 → 自建 PostgreSQL
3. ✅ 实时功能 → WebSocket
4. ✅ 完全控制

**优势**:

- ✅ 成本最优（大规模）
- ✅ 完全控制
- ✅ 无限定制

**成本**: $1,000-2,000/月（但支持 10 万+ 用户）

---

## 🔧 技术实现方案

### 1. 抽象层设计（关键！）

#### 数据库抽象层

```typescript
// services/database/interface.ts
export interface IDatabase {
  // 用户
  getUser(id: string): Promise<User>;
  createUser(data: CreateUserDto): Promise<User>;
  updateUser(id: string, data: UpdateUserDto): Promise<User>;

  // 游戏
  getGame(id: string): Promise<Game>;
  createGame(data: CreateGameDto): Promise<Game>;
  listGames(filters: GameFilters): Promise<Game[]>;

  // 内容
  getContent(id: string): Promise<Content>;
  createContent(data: CreateContentDto): Promise<Content>;
}
```

#### Supabase 实现

```typescript
// services/database/supabase.ts
export class SupabaseDatabase implements IDatabase {
  private client: SupabaseClient;

  constructor() {
    this.client = createClient(SUPABASE_URL, SUPABASE_KEY);
  }

  async getUser(id: string): Promise<User> {
    const { data, error } = await this.client.from('users').select('*').eq('id', id).single();

    if (error) throw error;
    return data;
  }

  // ... 其他方法
}
```

#### 自建实现

```typescript
// services/database/postgres.ts
export class PostgresDatabase implements IDatabase {
  private pool: Pool;

  constructor() {
    this.pool = new Pool({
      host: process.env.DB_HOST,
      database: process.env.DB_NAME,
      // ...
    });
  }

  async getUser(id: string): Promise<User> {
    const result = await this.pool.query('SELECT * FROM users WHERE id = $1', [id]);
    return result.rows[0];
  }

  // ... 其他方法
}
```

#### 使用方式

```typescript
// 根据配置自动选择
const db: IDatabase =
  process.env.DB_TYPE === 'supabase' ? new SupabaseDatabase() : new PostgresDatabase();

// 业务代码不需要改变
const user = await db.getUser(userId);
```

---

### 2. 存储抽象层

```typescript
// services/storage/interface.ts
export interface IStorage {
  upload(file: Buffer, path: string): Promise<string>;
  download(path: string): Promise<Buffer>;
  delete(path: string): Promise<void>;
  getUrl(path: string): Promise<string>;
}

// Supabase 实现
export class SupabaseStorage implements IStorage {
  async upload(file: Buffer, path: string): Promise<string> {
    const { data, error } = await supabase.storage.from('images').upload(path, file);

    if (error) throw error;
    return data.path;
  }
}

// MinIO 实现
export class MinIOStorage implements IStorage {
  private client: Minio.Client;

  async upload(file: Buffer, path: string): Promise<string> {
    await this.client.putObject('images', path, file);
    return path;
  }
}

// 使用
const storage: IStorage =
  process.env.STORAGE_TYPE === 'supabase' ? new SupabaseStorage() : new MinIOStorage();
```

---

### 3. 认证抽象层

```typescript
// services/auth/interface.ts
export interface IAuth {
  signUp(email: string, password: string): Promise<User>;
  signIn(email: string, password: string): Promise<Session>;
  signOut(): Promise<void>;
  getUser(token: string): Promise<User>;
}

// Supabase 实现
export class SupabaseAuth implements IAuth {
  async signUp(email: string, password: string): Promise<User> {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });
    if (error) throw error;
    return data.user;
  }
}

// 自建实现
export class JWTAuth implements IAuth {
  async signUp(email: string, password: string): Promise<User> {
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await db.createUser({ email, password: hashedPassword });
    return user;
  }

  async signIn(email: string, password: string): Promise<Session> {
    const user = await db.getUserByEmail(email);
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) throw new Error('Invalid credentials');

    const token = jwt.sign({ userId: user.id }, JWT_SECRET);
    return { token, user };
  }
}
```

---

## 📊 迁移决策矩阵

### 何时迁移到混合架构？

| 指标      | 阈值           | 当前 | 建议 |
| --------- | -------------- | ---- | ---- |
| 月活用户  | > 1,000        | ?    | 评估 |
| 月成本    | > $200         | ?    | 评估 |
| AI 生成量 | > 10,000 张/月 | ?    | 评估 |
| 存储量    | > 100GB        | ?    | 评估 |

**满足任意 2 个条件 → 开始迁移到混合架构**

---

### 何时迁移到完全自建？

| 指标         | 阈值            | 建议 |
| ------------ | --------------- | ---- |
| 月活用户     | > 10,000        | 迁移 |
| 月成本       | > $1,000        | 迁移 |
| AI 生成量    | > 100,000 张/月 | 迁移 |
| 存储量       | > 1TB           | 迁移 |
| 需要深度定制 | 是              | 迁移 |

**满足任意 2 个条件 → 开始迁移到完全自建**

---

## 🎯 推荐方案

### 立即执行（当前）

1. **使用 Supabase**
   - ✅ 快速启动
   - ✅ 专注产品
   - ✅ 0 运维

2. **设计抽象层**
   - ✅ 数据库抽象层
   - ✅ 存储抽象层
   - ✅ 认证抽象层

3. **预留接口**
   ```typescript
   // 配置文件
   export const config = {
     database: {
       type: process.env.DB_TYPE || 'supabase',
       // Supabase 配置
       supabase: {
         url: process.env.SUPABASE_URL,
         key: process.env.SUPABASE_KEY,
       },
       // 自建配置（预留）
       postgres: {
         host: process.env.DB_HOST,
         port: process.env.DB_PORT,
         database: process.env.DB_NAME,
       },
     },
   };
   ```

---

### 6 个月后（混合架构）

**触发条件**: 用户 > 1,000 或成本 > $200/月

**迁移步骤**:

1. ✅ 搭建自建服务器（AI + 存储）
2. ✅ 迁移 AI 生成服务
3. ✅ 迁移大文件存储
4. ⏸️ 保留 Supabase（用户、基础数据）

**预期收益**:

- 降低 AI 成本 80%
- 降低存储成本 90%
- 保持开发体验

---

### 12 个月后（完全自建）

**触发条件**: 用户 > 10,000 或成本 > $1,000/月

**迁移步骤**:

1. ✅ 迁移用户认证
2. ✅ 迁移所有数据
3. ✅ 关闭 Supabase

**预期收益**:

- 完全控制
- 成本最优
- 无限定制

---

## 💡 关键建议

### 给决策者

1. **现在用 Supabase 是正确的**
   - 快速启动
   - 专注产品
   - 验证市场

2. **但必须设计抽象层**
   - 为未来迁移做准备
   - 降低迁移成本
   - 保持灵活性

3. **分阶段迁移**
   - 不要一次性迁移
   - 先迁移成本高的部分（AI、存储）
   - 最后迁移核心数据

4. **关注成本拐点**
   - 用户 < 1,000: Supabase
   - 用户 1,000-10,000: 混合架构
   - 用户 > 10,000: 完全自建

---

## 📝 总结

### 最佳策略

```
阶段 0 (0-6 月):    100% Supabase
                   ↓
阶段 1 (6-12 月):   Supabase + 自建 AI/存储
                   ↓
阶段 2 (12-24 月):  完全自建
```

### 关键要点

1. ✅ **现在用 Supabase** - 快速启动，专注产品
2. ✅ **设计抽象层** - 为未来迁移做准备
3. ✅ **分阶段迁移** - 降低风险，平滑过渡
4. ✅ **关注成本** - 在合适的时机迁移

### 成本对比（10 万用户）

| 方案          | 年成本  | 控制度 | 定制性 |
| ------------- | ------- | ------ | ------ |
| 100% Supabase | $48,000 | 低     | 低     |
| 混合架构      | $30,000 | 中     | 中     |
| 完全自建      | $60,000 | 高     | 高     |

**但考虑 AI 生成和存储**:

- Supabase: $150,000+/年
- 混合架构: $50,000/年
- 完全自建: $60,000/年

**结论**: 混合架构是最佳平衡点！

---

**你的策略是正确的！现在用 Supabase，预留接口，未来逐步迁移。** 🚀
