---
title: "故障排查指南"
status: active
owner: "ai-team"
last_updated: "2026-02-21"
source_of_truth: no
---

# 故障排查指南

> 常见问题和解决方案

---

## 🔍 常见问题

### 1. API Key 错误

**问题**: `ConfigurationError: API key is required`

**原因**: 未配置 API Key

**解决方案**:
```bash
# 1. 创建 .env.local 文件
echo "GEMINI_API_KEY=your_key_here" > .env.local

# 2. 重启开发服务器
npm run dev
```

---

### 2. 提供商连接失败

**问题**: `ProviderError: Failed to connect to provider`

**原因**:
- API Key 无效
- 网络连接问题
- 提供商服务不可用

**解决方案**:
```typescript
// 1. 验证配置
import { validateConfig } from '@/services/ai/config';

const isValid = await validateConfig();
console.log('配置有效:', isValid);

// 2. 测试连接
import { testConnection } from '@/services/ai';

try {
  await testConnection('gemini');
  console.log('连接成功');
} catch (error) {
  console.error('连接失败:', error.message);
}
```

---

### 3. 生成超时

**问题**: `Error: Task timeout`

**原因**: 生成时间过长

**解决方案**:
```typescript
// 增加超时时间
const result = await generateCardImage({
  prompt: 'test',
  timeout: 60000, // 60 秒
});
```

---

### 4. 速率限制

**问题**: `RateLimitError: Rate limit exceeded`

**原因**: 请求过于频繁

**解决方案**:
```json
// 调整速率限制配置
{
  "rateLimit": {
    "enabled": true,
    "requestsPerMinute": 30,
    "burstSize": 60
  }
}
```

---

### 5. 缓存问题

**问题**: 返回旧的生成结果

**原因**: 缓存未过期

**解决方案**:
```typescript
// 清除缓存
import { clearCache } from '@/services/ai/infrastructure/cache';

await clearCache();

// 或禁用缓存
const result = await generateCardImage({
  prompt: 'test',
  cache: false,
});
```

---

### 6. 本地模型连接失败

**问题**: 无法连接到 Ollama 或 Stable Diffusion

**原因**: 本地服务未启动

**解决方案**:
```bash
# Ollama
ollama serve

# Stable Diffusion WebUI
cd stable-diffusion-webui
./webui.sh --api
```

---

### 7. 图片生成质量差

**问题**: 生成的图片不符合预期

**解决方案**:
```typescript
// 1. 使用两阶段管道
const result = await generateCardImageWithPipeline({
  promptGeneration: {
    gameStyle: '详细的风格描述',
    cardContext: '详细的卡牌内容',
  },
  // ...
});

// 2. 调整提示词
// 3. 尝试不同的提供商
setImageProvider('stable-diffusion');
```

---

### 8. TypeScript 错误

**问题**: 类型错误

**解决方案**:
```bash
# 运行类型检查
npm run typecheck

# 查看详细错误
npx tsc --noEmit
```

---

## 🐛 调试技巧

### 启用详细日志

```typescript
// 设置日志级别
import { setLogLevel } from '@/services/ai/config';

setLogLevel('debug');
```

### 查看生成历史

```typescript
import { getGenerationHistory } from '@/services/ai';

const history = await getGenerationHistory({
  projectId: 'sv-founder',
});

console.log('生成历史:', history);
```

### 检查提供商状态

```typescript
import { getProviderStatus } from '@/services/ai/config';

const status = getProviderStatus('gemini');
console.log('提供商状态:', status);
```

---

## 📊 性能问题

### 生成速度慢

**原因**:
- 网络延迟
- 提供商响应慢
- 未启用缓存

**解决方案**:
```typescript
// 1. 启用缓存
// 2. 使用本地模型
setTextProvider('ollama');
setImageProvider('stable-diffusion');

// 3. 批量生成
const results = await generateGameAssets({
  cards: [...],
  // 并发生成
});
```

---

## 🔗 获取帮助

### 查看文档
- [快速开始](./README.md)
- [API 参考](./api-reference.md)
- [配置指南](./configuration.md)

### 检查日志
```bash
# 查看浏览器控制台
# 查看网络请求
# 查看错误堆栈
```

### 报告问题
如果问题仍未解决，请提供：
- 错误信息
- 配置文件
- 复现步骤
- 环境信息

---

**最后更新**: 2025-02-05
