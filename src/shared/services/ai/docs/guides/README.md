---
title: "AI 内容生成服务 - 快速开始指南"
status: active
owner: "ai-team"
last_updated: "2026-02-21"
source_of_truth: no
---

# AI 内容生成服务 - 快速开始指南

> 5 分钟快速上手 AI 内容生成服务

---

## 📦 安装

项目已集成到 Silicon Valley Founder 中，无需额外安装。

---

## ⚙️ 配置

### 1. 环境变量配置

创建 `.env.local` 文件：

```bash
# Gemini API
GEMINI_API_KEY=your_gemini_api_key_here

# OpenAI API (可选)
OPENAI_API_KEY=your_openai_api_key_here

# Claude API (可选)
CLAUDE_API_KEY=your_claude_api_key_here

# Ollama (本地，可选)
OLLAMA_BASE_URL=http://localhost:11434

# Stable Diffusion (本地，可选)
SD_BASE_URL=http://localhost:7860
```

### 2. 配置文件 (可选)

创建 `.ai-config.json`：

```json
{
  "text": {
    "defaultProvider": "gemini",
    "providers": {
      "gemini": {
        "model": "gemini-1.5-flash"
      }
    }
  },
  "image": {
    "defaultProvider": "gemini",
    "providers": {
      "gemini": {
        "model": "imagen-4.0"
      }
    }
  },
  "cache": {
    "enabled": true,
    "ttl": 3600
  }
}
```

---

## 🚀 基础使用

### 1. 生成卡牌图片

```typescript
import { generateCardImage } from '@/services/ai';

// 简单使用
const result = await generateCardImage({
  prompt: '一个硅谷创业者在办公室工作',
  projectId: 'sv-founder',
});

console.log('图片路径:', result.imagePath);
```

### 2. 使用两阶段管道

```typescript
import { generateCardImageWithPipeline } from '@/services/ai';

// 完整的两阶段生成
const result = await generateCardImageWithPipeline({
  projectId: 'sv-founder',
  assetType: 'card',
  assetId: 'role_dev_001',

  // 阶段 1: 提示词生成
  promptGeneration: {
    gameStyle: '现代科技风格，写实主义',
    cardContext: '你雇佣了第一个工程师',
    themeId: 'tech-startup',
  },

  // 阶段 2: 图片生成
  imageGeneration: {
    aspectRatio: '9:16',
    numImages: 1,
  },

  // 阶段 3: 后处理
  postProcessing: {
    resize: { width: 512, height: 910 },
    format: 'webp',
    quality: 85,
  },
});

console.log('最终路径:', result.finalAsset.path);
console.log('生成 ID:', result.id);
```

### 3. 生成卡牌内容

```typescript
import { generateCard } from '@/services/ai';

// 生成完整卡牌（文案 + 图片）
const card = await generateCard({
  projectId: 'sv-founder',
  theme: '硅谷创业',
  category: 'role',
  context: {
    currentStats: { money: 50, sanity: 60, team: 30, hype: 40 },
    tags: ['has_cofounder'],
  },
});

console.log('卡牌文案:', card.text);
console.log('卡牌图片:', card.imagePath);
console.log('左选择:', card.left);
console.log('右选择:', card.right);
```

### 4. 批量生成

```typescript
import { generateGameAssets } from '@/services/ai';

// 批量生成游戏资源
const result = await generateGameAssets({
  projectId: 'sv-founder',

  cards: [
    { id: 'card_001', context: '雇佣工程师' },
    { id: 'card_002', context: '融资路演' },
  ],

  roles: [
    { id: 'role_001', description: '技术创始人' },
  ],

  style: {
    artStyle: '现代科技风格',
    tone: '讽刺幽默',
  },
});

// 监听进度
result.onProgress((progress) => {
  console.log(`进度: ${progress.completed}/${progress.total}`);
});

// 等待完成
await result.waitForCompletion();
```

---

## 🎨 使用 UI 组件

### 1. 集成 AIContentStudio

```typescript
import { AIContentStudio } from '@/components/AIContentStudio';

function MyComponent() {
  return (
    <AIContentStudio
      projectId="sv-founder"
      onClose={() => console.log('关闭')}
    />
  );
}
```

### 2. 单独使用组件

```typescript
import { CardGenerator } from '@/components/CardGenerator';
import { SettingsPanel } from '@/components/SettingsPanel';
import { GenerationHistoryViewer } from '@/components/GenerationHistoryViewer';

// 卡牌生成器
<CardGenerator projectId="sv-founder" />

// 配置面板
<SettingsPanel projectId="sv-founder" />

// 历史查看器
<GenerationHistoryViewer projectId="sv-founder" />
```

---

## 🔧 配置管理

### 切换提供商

```typescript
import { setTextProvider, setImageProvider } from '@/services/ai/config';

// 全局切换
setTextProvider('ollama');              // 使用本地 Ollama
setImageProvider('stable-diffusion');   // 使用本地 SD

// 项目级配置
import { setProjectConfig } from '@/services/ai/config';

setProjectConfig('sv-founder', {
  promptModel: 'gemini-1.5-flash',
  imageModel: 'imagen-4.0',
});

setProjectConfig('warring-realms', {
  promptModel: 'gpt-4',
  imageModel: 'stable-diffusion-xl',
});
```

### 获取当前配置

```typescript
import { getConfig, getProjectConfig } from '@/services/ai/config';

// 全局配置
const config = getConfig();
console.log('默认文案提供商:', config.text.defaultProvider);

// 项目配置
const projectConfig = getProjectConfig('sv-founder');
console.log('项目使用的模型:', projectConfig.promptModel);
```

---

## 📊 查询生成历史

### 查询历史记录

```typescript
import { getGenerationHistory } from '@/services/ai';

// 查询某个资源的所有历史
const history = await getGenerationHistory({
  projectId: 'sv-founder',
  assetType: 'card',
  assetId: 'role_dev_001',
});

history.forEach(record => {
  console.log('生成时间:', new Date(record.metadata.createdAt));
  console.log('使用的提示词:', record.stage1.output.enhancedPrompt);
  console.log('使用的模型:', record.stage2.model);
});
```

### 根据 ID 查询

```typescript
import { getGenerationById } from '@/services/ai';

// 根据生成 ID 反查完整流程
const record = await getGenerationById('gen_1707123456789');

console.log('阶段 1 输入:', record.stage1.input);
console.log('阶段 1 输出:', record.stage1.output);
console.log('阶段 2 输入:', record.stage2.input);
console.log('阶段 2 输出:', record.stage2.output);
console.log('最终资源:', record.finalAsset);
```

---

## 🐛 错误处理

### 基础错误处理

```typescript
import { generateCardImage } from '@/services/ai';
import { AIServiceError } from '@/services/ai/infrastructure/errors';

try {
  const result = await generateCardImage({
    prompt: '测试提示词',
    projectId: 'sv-founder',
  });
} catch (error) {
  if (error instanceof AIServiceError) {
    console.error('AI 服务错误:', error.message);
    console.error('错误代码:', error.code);
    console.error('提供商:', error.provider);
  } else {
    console.error('未知错误:', error);
  }
}
```

### 重试配置

```typescript
import { generateCardImage } from '@/services/ai';

// 自定义重试配置
const result = await generateCardImage({
  prompt: '测试提示词',
  projectId: 'sv-founder',
  retry: {
    maxAttempts: 5,
    backoffMs: 2000,
    backoffMultiplier: 2,
  },
});
```

---

## 💡 最佳实践

### 1. 使用缓存

```typescript
// 相同的输入会自动使用缓存
const result1 = await generateCardImage({ prompt: 'test' });
const result2 = await generateCardImage({ prompt: 'test' }); // 从缓存读取
```

### 2. 批量生成

```typescript
// 使用批量 API 而不是循环调用
// ❌ 不推荐
for (const card of cards) {
  await generateCardImage({ prompt: card.text });
}

// ✅ 推荐
await generateGameAssets({
  cards: cards.map(c => ({ id: c.id, context: c.text })),
});
```

### 3. 错误恢复

```typescript
// 使用 fallback 提供商
import { generateCardImage } from '@/services/ai';

try {
  // 尝试使用主提供商
  return await generateCardImage({
    prompt: 'test',
    provider: 'gemini',
  });
} catch (error) {
  // 失败时使用 fallback
  return await generateCardImage({
    prompt: 'test',
    provider: 'dicebear', // fallback
  });
}
```

### 4. 监控进度

```typescript
// 使用进度回调
const result = await generateGameAssets({
  cards: [...],
  onProgress: (progress) => {
    console.log(`${progress.completed}/${progress.total}`);
    console.log(`当前任务: ${progress.currentTask}`);
  },
});
```

---

## 📚 下一步

- 📖 [API 参考文档](./api-reference.md) - 完整的 API 说明
- ⚙️ [配置指南](./configuration.md) - 详细的配置选项
- 🔧 [提供商开发](./provider-development.md) - 添加新的 AI 提供商
- 🐛 [故障排查](./troubleshooting.md) - 常见问题解决

---

## 🆘 获取帮助

- 查看 [故障排查文档](./troubleshooting.md)
- 查看 [API 参考](./api-reference.md)
- 查看 [项目完成报告](../summary/final-report.md)

---

**最后更新**: 2025-02-05
**版本**: 1.0.0
