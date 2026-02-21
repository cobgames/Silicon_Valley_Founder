---
title: "AI 内容生成服务 - 系统架构文档"
status: active
owner: "ai-team"
last_updated: "2026-02-21"
source_of_truth: no
---

# AI 内容生成服务 - 系统架构文档

> 完整的系统架构设计和技术说明

---

## 📋 架构概览

### 系统定位

AI 内容生成服务是一个可扩展的 AI 服务层，为 Project Sanctuary 提供：
- 多种 AI 提供商支持
- 两阶段生成管道
- 完整的可追溯性
- 健壮的基础设施

---

## 🏗️ 整体架构

### 分层架构

```
┌─────────────────────────────────────────────────────────────┐
│                    应用层 (Application)                       │
│  components/AIContentStudio.tsx, CardGenerator.tsx, etc.    │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                  服务门面 (Service Facade)                    │
│  services/ai/index.ts - 统一入口                             │
│  - generateCardImage(prompt, options)                       │
│  - generateCardContent(theme, constraints)                  │
│  - generateStory(seed, style)                               │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                  业务服务层 (Business Services)               │
│  services/ai/services/                                      │
│  - ImageGenerator - 图片生成服务                             │
│  - CardGenerator - 卡牌生成服务                              │
│  - StoryGenerator - 故事生成服务                             │
│  - GameBuilder - 游戏构建服务                                │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                  生成管道层 (Pipeline Layer)                  │
│  services/ai/pipelines/                                     │
│  - PromptEnhancer - 提示词增强器                             │
│  - ImagePipeline - 图片生成管道                              │
│  - AssetProcessor - 资源处理器                               │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                  提供商抽象层 (Provider Layer)                 │
│  services/ai/providers/                                     │
│  - ITextProvider (文案生成接口)                              │
│  - IImageProvider (图片生成接口)                             │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                  具体实现 (Implementations)                   │
├─────────────────────────────────────────────────────────────┤
│  文案提供商:                    │  图片提供商:                │
│  - GeminiTextProvider          │  - GeminiImageProvider     │
│  - OpenAITextProvider          │  - StableDiffusionProvider │
│  - OllamaTextProvider          │  - BananaProvider          │
│  - ClaudeTextProvider          │  - DiceBearProvider        │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                  基础设施层 (Infrastructure)                  │
│  - Cache (缓存层)                                            │
│  - Retry (重试机制)                                          │
│  - RateLimit (速率限制)                                      │
│  - Queue (任务队列)                                          │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                  存储层 (Storage Layer)                       │
│  - AssetStore (资源存储)                                     │
│  - GenerationHistory (生成历史)                              │
│  - FileSystem / IndexedDB                                   │
└─────────────────────────────────────────────────────────────┘
```

---

## 🎨 核心设计

### 1. 两阶段生成管道

这是系统的核心创新，确保风格一致性和可追溯性：

```
用户输入
    ↓
【阶段 1: 提示词生成】
    ↓
大语言模型 (Gemini/GPT/Claude)
    ├─ 输入：游戏风格 + 卡牌语义
    └─ 输出：优化的图片提示词
    ↓
【阶段 2: 图片生成】
    ↓
图片生成模型 (Imagen/SD/DALL-E)
    ├─ 输入：增强的提示词
    └─ 输出：原始图片
    ↓
【阶段 3: 后处理】
    ↓
资源处理器
    ├─ 格式转换
    ├─ 尺寸调整
    └─ 压缩优化
    ↓
【阶段 4: 存储归档】
    ↓
资源存储系统
    ├─ 规范化命名
    ├─ 元数据记录
    └─ 版本管理
```

**优势**:
- ✅ 风格一致性保证
- ✅ 完整的可追溯性
- ✅ 灵活的模型组合
- ✅ 易于调试和优化

---

### 2. 提供商抽象

使用接口抽象不同的 AI 提供商：

```typescript
// 文案生成接口
interface ITextProvider {
  readonly name: string;
  readonly capabilities: Capabilities;
  generate(request: TextGenerationRequest): Promise<TextGenerationResponse>;
  generateStream?(request: TextGenerationRequest): AsyncGenerator<string>;
  validateConfig(): Promise<boolean>;
}

// 图片生成接口
interface IImageProvider {
  readonly name: string;
  readonly capabilities: Capabilities;
  generate(request: ImageGenerationRequest): Promise<ImageGenerationResponse>;
  getStatus?(taskId: string): Promise<Status>;
  validateConfig(): Promise<boolean>;
}
```

**设计原则**:
- ✅ 依赖倒置原则
- ✅ 接口隔离原则
- ✅ 开闭原则
- ✅ 里氏替换原则

---

### 3. 配置管理

多层配置系统，支持灵活切换：

```
环境变量 (.env.local)
    ↓
配置文件 (.ai-config.json)
    ↓
项目级配置 (setProjectConfig)
    ↓
运行时配置 (setTextProvider)
```

**配置优先级**: 运行时 > 项目级 > 配置文件 > 环境变量 > 默认值

---

### 4. 基础设施

提供健壮的基础设施支持：

#### 缓存层
```
内存缓存 (Map)
    ↓
持久化缓存 (IndexedDB/LocalStorage)
    ↓
LRU 淘汰策略
```

#### 重试机制
```
指数退避 + 随机抖动
    ↓
错误分类（可重试/不可重试）
    ↓
最大重试次数限制
```

#### 速率限制
```
Token Bucket 算法
    ↓
按提供商限流
    ↓
自动等待队列
```

#### 任务队列
```
优先级队列
    ↓
并发控制
    ↓
超时处理
```

---

## 📦 模块设计

### 核心模块

#### 1. 类型系统 (types.ts)
- 定义所有核心类型
- 提供类型安全保证
- 支持泛型和联合类型

#### 2. 配置管理 (config.ts)
- 多层配置合并
- 环境变量支持
- 项目级配置
- 运行时切换

#### 3. 提供商层 (providers/)
- 抽象接口定义
- 具体提供商实现
- 基础抽象类
- 能力声明机制

#### 4. 管道层 (pipelines/)
- 提示词增强
- 图片生成管道
- 资源后处理
- 流程编排

#### 5. 业务服务 (services/)
- 图片生成服务
- 卡牌生成服务
- 故事生成服务
- 游戏构建服务

#### 6. 基础设施 (infrastructure/)
- 缓存管理
- 重试机制
- 速率限制
- 任务队列

#### 7. 存储层 (storage/)
- 资源存储
- 生成历史
- 元数据管理

---

## 🔄 数据流

### 完整的生成流程

```
1. 用户请求
   ↓
2. 业务服务层接收请求
   ↓
3. 管道层编排流程
   ↓
4. 提示词增强器生成优化提示词
   ↓
5. 图片提供商生成图片
   ↓
6. 资源处理器后处理
   ↓
7. 资源存储保存文件
   ↓
8. 生成历史记录元数据
   ↓
9. 返回结果给用户
```

### 错误处理流程

```
1. 捕获错误
   ↓
2. 错误分类
   ├─ 可重试 → 重试机制
   └─ 不可重试 → 直接抛出
   ↓
3. 清理临时资源
   ↓
4. 记录错误日志
   ↓
5. 返回错误信息
```

---

## 🎯 设计模式

### 使用的设计模式

1. **策略模式** (Strategy Pattern)
   - 可插拔的 AI 提供商
   - 运行时动态切换

2. **工厂模式** (Factory Pattern)
   - 提供商创建
   - 配置驱动实例化

3. **模板方法** (Template Method)
   - BaseProvider 基类
   - 通用逻辑复用

4. **观察者模式** (Observer Pattern)
   - 进度追踪
   - 事件通知

5. **责任链模式** (Chain of Responsibility)
   - 管道处理
   - 中间件机制

6. **单例模式** (Singleton Pattern)
   - 配置管理
   - 缓存管理

---

## 🔐 安全设计

### API Key 管理
- 环境变量存储
- 不提交到 Git
- 配置验证

### 错误处理
- 不暴露敏感信息
- 统一的错误类型
- 详细的错误日志

### 速率限制
- 防止 API 滥用
- 保护提供商配额
- 自动等待机制

---

## 📊 性能优化

### 缓存策略
- 多层缓存
- LRU 淘汰
- TTL 控制

### 并发控制
- 任务队列
- 并发限制
- 优先级调度

### 资源优化
- 图片压缩
- 格式转换
- 懒加载

---

## 🔧 可扩展性

### 添加新提供商

1. 实现接口
```typescript
class NewProvider extends BaseProvider implements ITextProvider {
  // 实现接口方法
}
```

2. 注册提供商
```typescript
registerProvider('new-provider', NewProvider);
```

3. 配置提供商
```typescript
setTextProvider('new-provider');
```

### 添加新功能

1. 定义接口
2. 实现功能
3. 集成到管道
4. 更新配置

---

## 📈 监控和调试

### 日志系统
- 分级日志
- 结构化输出
- 性能追踪

### 调试工具
- 生成历史查看
- 元数据检查
- 错误追踪

### 性能监控
- 响应时间
- 成功率
- 缓存命中率

---

## 🚀 部署架构

### 开发环境
```
本地开发
    ↓
Vite Dev Server
    ↓
本地 AI 提供商 (Ollama, SD)
```

### 生产环境
```
构建产物
    ↓
静态托管 (Vercel/Netlify)
    ↓
云端 AI 提供商 (Gemini, OpenAI)
```

---

## 📚 技术栈

### 核心技术
- **TypeScript 5.8** - 类型安全
- **React 19** - UI 框架
- **Vite 6** - 构建工具

### AI 服务
- **Gemini API** - Google AI
- **OpenAI API** - GPT 系列
- **Anthropic API** - Claude 系列
- **Ollama** - 本地模型

### 存储
- **IndexedDB** - 浏览器存储
- **LocalStorage** - 配置存储
- **FileSystem** - 资源存储

---

## 🎓 架构原则

### SOLID 原则
- ✅ 单一职责原则
- ✅ 开闭原则
- ✅ 里氏替换原则
- ✅ 接口隔离原则
- ✅ 依赖倒置原则

### 其他原则
- ✅ DRY (Don't Repeat Yourself)
- ✅ KISS (Keep It Simple, Stupid)
- ✅ YAGNI (You Aren't Gonna Need It)
- ✅ 关注点分离
- ✅ 高内聚低耦合

---

## 🔗 相关文档

- [技术决策记录](./technical-decisions.md)
- [项目完成报告](./final-report.md)
- [API 参考](../guides/api-reference.md)

---

**最后更新**: 2025-02-05
**版本**: 1.0.0
**维护者**: Project Sanctuary Team
