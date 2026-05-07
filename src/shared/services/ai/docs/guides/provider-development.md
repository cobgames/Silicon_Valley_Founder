---
title: "提供商开发指南"
status: active
owner: "ai-team"
last_updated: "2026-02-21"
source_of_truth: no
---

# 提供商开发指南

> 如何添加新的 AI 提供商

---

## 📋 概述

本指南介绍如何为 AI 内容生成服务添加新的提供商。

---

## 🎯 开发步骤

### 1. 实现接口

根据提供商类型，实现对应的接口。

#### 文案提供商

```typescript
import { ITextProvider, TextGenerationRequest, TextGenerationResponse } from './ITextProvider';
import { BaseProvider } from '../base';

export class MyTextProvider extends BaseProvider implements ITextProvider {
  readonly name = 'my-provider';
  readonly capabilities = {
    supportsStreaming: true,
    supportsJsonMode: true,
    maxTokens: 4096,
  };

  async generate(request: TextGenerationRequest): Promise<TextGenerationResponse> {
    return this.withRetry(async () => {
      return this.withCache(
        this.getCacheKey(request),
        async () => {
          // 调用 API
          const response = await this.callAPI(request);
          return this.parseResponse(response);
        }
      );
    });
  }

  async validateConfig(): Promise<boolean> {
    // 验证配置
    if (!this.config.apiKey) {
      throw new ConfigurationError('API key is required');
    }
    return true;
  }

  private async callAPI(request: TextGenerationRequest): Promise<any> {
    // 实现 API 调用
  }

  private parseResponse(response: any): TextGenerationResponse {
    // 解析响应
    return {
      text: response.text,
      usage: {
        promptTokens: response.usage.prompt,
        completionTokens: response.usage.completion,
        totalTokens: response.usage.total,
      },
    };
  }
}
```

#### 图片提供商

```typescript
import { IImageProvider, ImageGenerationRequest, ImageGenerationResponse } from './IImageProvider';
import { BaseProvider } from '../base';

export class MyImageProvider extends BaseProvider implements IImageProvider {
  readonly name = 'my-image-provider';
  readonly capabilities = {
    supportsNegativePrompt: true,
    supportsAspectRatio: true,
    supportsBatch: true,
    maxBatchSize: 4,
  };

  async generate(request: ImageGenerationRequest): Promise<ImageGenerationResponse> {
    return this.withRetry(async () => {
      const response = await this.callAPI(request);
      return this.parseResponse(response);
    });
  }

  async validateConfig(): Promise<boolean> {
    // 验证配置
    return true;
  }

  private async callAPI(request: ImageGenerationRequest): Promise<any> {
    // 实现 API 调用
  }

  private parseResponse(response: any): ImageGenerationResponse {
    return {
      images: response.images.map(img => ({
        base64: img.data,
        width: img.width,
        height: img.height,
      })),
      metadata: {
        model: this.config.model,
      },
    };
  }
}
```

---

### 2. 注册提供商

在配置系统中注册新提供商：

```typescript
// config.ts
import { MyTextProvider } from './providers/text/MyTextProvider';
import { MyImageProvider } from './providers/image/MyImageProvider';

const TEXT_PROVIDERS = {
  'my-provider': MyTextProvider,
  // ... 其他提供商
};

const IMAGE_PROVIDERS = {
  'my-image-provider': MyImageProvider,
  // ... 其他提供商
};
```

---

### 3. 添加配置

更新配置类型定义：

```typescript
// types.ts
export interface AIConfig {
  text: {
    defaultProvider: 'gemini' | 'openai' | 'ollama' | 'claude' | 'my-provider';
    providers: {
      'my-provider'?: {
        apiKey: string;
        model: string;
        baseUrl?: string;
      };
      // ... 其他提供商
    };
  };
}
```

---

### 4. 添加测试

```typescript
// __tests__/MyTextProvider.test.ts
describe('MyTextProvider', () => {
  let provider: MyTextProvider;

  beforeEach(() => {
    provider = new MyTextProvider({
      name: 'my-provider',
      apiKey: process.env.MY_PROVIDER_API_KEY,
      model: 'my-model',
    });
  });

  it('should generate text successfully', async () => {
    const result = await provider.generate({
      prompt: 'Test prompt',
    });

    expect(result.text).toBeDefined();
    expect(result.usage).toBeDefined();
  });

  it('should handle errors gracefully', async () => {
    const invalidProvider = new MyTextProvider({
      name: 'my-provider',
      apiKey: 'invalid-key',
    });

    await expect(
      invalidProvider.generate({ prompt: 'test' })
    ).rejects.toThrow(ProviderError);
  });
});
```

---

## 💡 最佳实践

### 1. 使用 BaseProvider

继承 `BaseProvider` 可以获得：
- ✅ 自动重试
- ✅ 缓存支持
- ✅ 错误处理
- ✅ 配置管理

### 2. 实现能力声明

准确声明提供商的能力：

```typescript
readonly capabilities = {
  supportsStreaming: true,      // 是否支持流式输出
  supportsJsonMode: true,       // 是否支持 JSON 模式
  maxTokens: 4096,              // 最大 token 数
};
```

### 3. 错误处理

使用统一的错误类型：

```typescript
if (!response.ok) {
  throw new ProviderError(
    `API error: ${response.statusText}`,
    'my-provider',
    await response.text()
  );
}
```

### 4. 配置验证

在 `validateConfig` 中验证必需的配置：

```typescript
async validateConfig(): Promise<boolean> {
  if (!this.config.apiKey) {
    throw new ConfigurationError('API key is required');
  }

  // 测试 API 连接
  try {
    await this.callAPI({ prompt: 'test', maxTokens: 1 });
    return true;
  } catch (error) {
    return false;
  }
}
```

---

## 📚 示例：完整的提供商实现

查看现有提供商的实现作为参考：

- [GeminiTextProvider](../../providers/text/GeminiTextProvider.ts)
- [OpenAITextProvider](../../providers/text/OpenAITextProvider.ts)
- [StableDiffusionProvider](../../providers/image/StableDiffusionProvider.ts)

---

## 🔗 相关文档

- [API 参考](./api-reference.md)
- [配置指南](./configuration.md)
- [架构设计](../summary/architecture.md)

---

**最后更新**: 2025-02-05
