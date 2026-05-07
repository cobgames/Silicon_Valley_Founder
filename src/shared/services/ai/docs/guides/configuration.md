---
title: "配置指南"
status: active
owner: "ai-team"
last_updated: "2026-02-21"
source_of_truth: no
---

# 配置指南

> AI 内容生成服务的详细配置说明

---

## 📋 配置概览

AI 服务支持多层配置，优先级从高到低：

```
运行时配置 > 项目级配置 > 配置文件 > 环境变量 > 默认值
```

---

## 🔧 环境变量配置

### 创建 .env.local

在项目根目录创建 `.env.local` 文件：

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

# Banana (可选)
BANANA_API_KEY=your_banana_api_key_here
BANANA_MODEL_KEY=your_model_key_here
```

---

## 📄 配置文件

### 创建 .ai-config.json

在项目根目录创建 `.ai-config.json`：

```json
{
  "text": {
    "defaultProvider": "gemini",
    "providers": {
      "gemini": {
        "model": "gemini-1.5-flash"
      },
      "openai": {
        "model": "gpt-4-turbo-preview"
      },
      "ollama": {
        "model": "llama2"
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
    "ttl": 3600,
    "storage": "indexedDB"
  },
  "retry": {
    "maxAttempts": 3,
    "backoffMs": 1000,
    "backoffMultiplier": 2
  },
  "rateLimit": {
    "enabled": true,
    "requestsPerMinute": 60
  }
}
```

---

## 🎯 项目级配置

为不同项目设置不同的模型：

```typescript
import { setProjectConfig } from '@/services/ai/config';

// 硅谷创业者项目
setProjectConfig('sv-founder', {
  promptModel: 'gemini-1.5-flash',
  imageModel: 'imagen-4.0',
});

// 战国时代项目
setProjectConfig('warring-realms', {
  promptModel: 'gpt-4',
  imageModel: 'stable-diffusion-xl',
});
```

---

## 🔄 运行时配置

### 切换提供商

```typescript
import { setTextProvider, setImageProvider } from '@/services/ai/config';

// 切换到本地模型
setTextProvider('ollama');
setImageProvider('stable-diffusion');

// 切换回云端模型
setTextProvider('gemini');
setImageProvider('gemini');
```

---

## 📊 配置选项详解

### 文案提供商配置

#### Gemini
```json
{
  "gemini": {
    "apiKey": "your_key",
    "model": "gemini-1.5-flash",
    "baseUrl": "https://generativelanguage.googleapis.com"
  }
}
```

#### OpenAI
```json
{
  "openai": {
    "apiKey": "your_key",
    "model": "gpt-4-turbo-preview",
    "baseUrl": "https://api.openai.com"
  }
}
```

#### Ollama (本地)
```json
{
  "ollama": {
    "baseUrl": "http://localhost:11434",
    "model": "llama2"
  }
}
```

### 图片提供商配置

#### Gemini Imagen
```json
{
  "gemini": {
    "apiKey": "your_key",
    "model": "imagen-4.0"
  }
}
```

#### Stable Diffusion (本地)
```json
{
  "stable-diffusion": {
    "baseUrl": "http://localhost:7860"
  }
}
```

### 缓存配置

```json
{
  "cache": {
    "enabled": true,
    "ttl": 3600,
    "storage": "indexedDB",
    "maxSize": 100
  }
}
```

**选项说明**:
- `enabled`: 是否启用缓存
- `ttl`: 缓存过期时间（秒）
- `storage`: 存储后端（memory/localStorage/indexedDB）
- `maxSize`: 最大缓存大小（MB）

### 重试配置

```json
{
  "retry": {
    "maxAttempts": 3,
    "backoffMs": 1000,
    "backoffMultiplier": 2,
    "maxBackoffMs": 30000
  }
}
```

### 速率限制配置

```json
{
  "rateLimit": {
    "enabled": true,
    "requestsPerMinute": 60,
    "burstSize": 120
  }
}
```

---

## 🎨 最佳实践

### 开发环境

```json
{
  "text": {
    "defaultProvider": "ollama"
  },
  "image": {
    "defaultProvider": "dicebear"
  },
  "cache": {
    "enabled": true,
    "ttl": 86400
  }
}
```

### 生产环境

```json
{
  "text": {
    "defaultProvider": "gemini"
  },
  "image": {
    "defaultProvider": "gemini"
  },
  "cache": {
    "enabled": true,
    "ttl": 3600
  },
  "rateLimit": {
    "enabled": true,
    "requestsPerMinute": 60
  }
}
```

---

## 🔗 相关文档

- [快速开始](./README.md)
- [API 参考](./api-reference.md)
- [故障排查](./troubleshooting.md)

---

**最后更新**: 2025-02-05
