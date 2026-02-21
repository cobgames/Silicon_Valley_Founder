---
title: "API 参考文档"
status: active
owner: "ai-team"
last_updated: "2026-02-21"
source_of_truth: no
---

# API 参考文档

> AI 内容生成服务的完整 API 说明

---

## 📚 核心 API

### 图片生成

#### generateCardImage

生成单个卡牌图片（简化版）。

```typescript
function generateCardImage(request: ImageRequest): Promise<ImageResult>
```

**参数**:
```typescript
interface ImageRequest {
  prompt: string;              // 图片描述
  projectId: string;           // 项目 ID
  aspectRatio?: '1:1' | '3:4' | '9:16' | '16:9';
  provider?: string;           // 指定提供商
}
```

**返回**:
```typescript
interface ImageResult {
  imagePath: string;           // 图片路径
  generationId: string;        // 生成 ID
}
```

**示例**:
```typescript
const result = await generateCardImage({
  prompt: '一个硅谷创业者在办公室',
  projectId: 'sv-founder',
  aspectRatio: '9:16',
});
```

---

#### generateCardImageWithPipeline

使用完整的两阶段管道生成图片。

```typescript
function generateCardImageWithPipeline(
  request: PipelineRequest
): Promise<GenerationRecord>
```

**参数**:
```typescript
interface PipelineRequest {
  projectId: string;
  assetType: 'card' | 'role' | 'ending';
  assetId: string;

  promptGeneration: {
    gameStyle: string;
    cardContext: string;
    themeId: string;
  };

  imageGeneration: {
    aspectRatio?: string;
    numImages?: number;
  };

  postProcessing?: {
    resize?: { width: number; height: number };
    format?: 'png' | 'webp' | 'jpg';
    quality?: number;
  };

  onProgress?: (progress: Progress) => void;
}
```

**示例**:
```typescript
const record = await generateCardImageWithPipeline({
  projectId: 'sv-founder',
  assetType: 'card',
  assetId: 'card_001',

  promptGeneration: {
    gameStyle: '现代科技风格',
    cardContext: '雇佣工程师',
    themeId: 'tech-startup',
  },

  imageGeneration: {
    aspectRatio: '9:16',
  },

  postProcessing: {
    format: 'webp',
    quality: 85,
  },

  onProgress: (p) => console.log(`${p.stage}: ${p.message}`),
});
```

---

### 卡牌生成

#### generateCard

生成完整卡牌（文案 + 图片）。

```typescript
function generateCard(request: CardRequest): Promise<Card>
```

**参数**:
```typescript
interface CardRequest {
  projectId: string;
  theme: string;
  category: string;
  context?: {
    currentStats?: Record<string, number>;
    tags?: string[];
  };
}
```

**返回**:
```typescript
interface Card {
  id: string;
  category: string;
  text: string;
  imagePath: string;
  left: Choice;
  right: Choice;
}
```

---

### 批量生成

#### generateGameAssets

批量生成游戏资源。

```typescript
function generateGameAssets(request: GameAssetsRequest): Promise<BatchResult>
```

**参数**:
```typescript
interface GameAssetsRequest {
  projectId: string;
  cards: Array<{ id: string; context: string }>;
  roles?: Array<{ id: string; description: string }>;
  endings?: Array<{ id: string; description: string }>;
  style: GameStyle;
  onProgress?: (progress: BatchProgress) => void;
}
```

---

## ⚙️ 配置 API

### setTextProvider

切换文案生成提供商。

```typescript
function setTextProvider(provider: 'gemini' | 'openai' | 'ollama' | 'claude'): void
```

### setImageProvider

切换图片生成提供商。

```typescript
function setImageProvider(
  provider: 'gemini' | 'stable-diffusion' | 'banana' | 'dicebear'
): void
```

### setProjectConfig

设置项目级配置。

```typescript
function setProjectConfig(projectId: string, config: ProjectConfig): void

interface ProjectConfig {
  promptModel?: string;
  imageModel?: string;
}
```

---

## 📊 历史查询 API

### getGenerationHistory

查询生成历史。

```typescript
function getGenerationHistory(filter: HistoryFilter): Promise<GenerationRecord[]>

interface HistoryFilter {
  projectId?: string;
  assetType?: string;
  assetId?: string;
  dateFrom?: number;
  dateTo?: number;
}
```

### getGenerationById

根据 ID 查询生成记录。

```typescript
function getGenerationById(id: string): Promise<GenerationRecord | null>
```

---

## 🔗 相关文档

- [快速开始](./README.md)
- [配置指南](./configuration.md)
- [故障排查](./troubleshooting.md)

---

**最后更新**: 2025-02-05
