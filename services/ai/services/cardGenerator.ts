/**
 * Card Generator Service
 * 整合文本和图片生成，创建完整的游戏卡牌
 */

import type {
  TextGenerationRequest,
  ImageGenerationRequest,
} from '../types';
import type { ImagePipelineResult } from '../pipelines/ImagePipeline';
import { generateCardImageWithPipeline } from './imageGenerator';
import { getConfig, getEffectiveConfig } from '../config';
import { GeminiTextProvider } from '../providers/text/GeminiTextProvider';
import { OpenAITextProvider } from '../providers/text/OpenAITextProvider';
import { OllamaTextProvider } from '../providers/text/OllamaTextProvider';
import { ClaudeTextProvider } from '../providers/text/ClaudeTextProvider';

// ============================================================================
// Types
// ============================================================================

export interface CardContent {
  title: string;
  description: string;
  leftChoice: {
    text: string;
    effects: Record<string, number>;
  };
  rightChoice: {
    text: string;
    effects: Record<string, number>;
  };
  tags?: string[];
  category?: string;
}

export interface CardGenerationRequest {
  projectId: string;
  cardId: string;

  // 卡牌上下文
  theme: string;
  gameStyle: string;
  cardType?: string;

  // 内容生成参数
  contentPrompt?: string;
  attributes?: string[]; // 游戏属性名称（如 Money, Sanity, Team, Hype）

  // 图片生成参数
  imagePrompt?: string;
  artStyle?: string;
  aspectRatio?: string;

  // 可选配置
  textProvider?: string;
  imageProvider?: string;
}

export interface CardGenerationResult {
  cardId: string;
  content: CardContent;
  image: {
    path: string;
    url?: string;
  };
  generationRecord: ImagePipelineResult;
  metadata: {
    textModel: string;
    imageModel: string;
    generatedAt: number;
  };
}

// ============================================================================
// Text Provider Factory
// ============================================================================

function getTextProvider(providerType: string) {
  const config = getConfig();
  const providerConfig = config.text.providers[providerType as keyof typeof config.text.providers];

  if (!providerConfig) {
    throw new Error(`Text provider not configured: ${providerType}`);
  }

  switch (providerType) {
    case 'gemini':
      return new GeminiTextProvider(providerConfig);
    case 'openai':
      return new OpenAITextProvider(providerConfig);
    case 'ollama':
      return new OllamaTextProvider(providerConfig);
    case 'claude':
      return new ClaudeTextProvider(providerConfig);
    default:
      throw new Error(`Unknown text provider: ${providerType}`);
  }
}

// ============================================================================
// Card Content Generation
// ============================================================================

/**
 * 生成卡牌内容（文本）
 */
export async function generateCardContent(
  request: CardGenerationRequest
): Promise<CardContent> {
  const config = getEffectiveConfig(request.projectId);
  const providerType = request.textProvider || config.text.defaultProvider;
  const provider = getTextProvider(providerType);

  // 构建提示词
  const attributes = request.attributes || ['Money', 'Sanity', 'Team', 'Hype'];
  const attributeList = attributes.join(', ');

  const systemPrompt = `You are a game card content generator. Generate engaging card content for a narrative card game.

Game Style: ${request.gameStyle}
Theme: ${request.theme}
Card Type: ${request.cardType || 'event'}
Game Attributes: ${attributeList}

Generate a card with:
1. A compelling title (max 50 characters)
2. A descriptive text that presents a situation or event (max 200 characters)
3. Two choices (left and right), each with:
   - Choice text (max 80 characters)
   - Effects on game attributes (values between -20 and +20)
4. Optional tags for categorization
5. Optional category

The card should be thematically consistent and present meaningful choices.`;

  const prompt = request.contentPrompt || `Generate a card about: ${request.theme}`;

  const schema = {
    type: 'object',
    properties: {
      title: { type: 'string' },
      description: { type: 'string' },
      leftChoice: {
        type: 'object',
        properties: {
          text: { type: 'string' },
          effects: { type: 'object' },
        },
        required: ['text', 'effects'],
      },
      rightChoice: {
        type: 'object',
        properties: {
          text: { type: 'string' },
          effects: { type: 'object' },
        },
        required: ['text', 'effects'],
      },
      tags: { type: 'array', items: { type: 'string' } },
      category: { type: 'string' },
    },
    required: ['title', 'description', 'leftChoice', 'rightChoice'],
  };

  const textRequest: TextGenerationRequest = {
    prompt,
    systemPrompt,
    format: 'json',
    schema,
    temperature: 0.8,
    maxTokens: 1000,
  };

  const response = await provider.generate(textRequest);

  // 解析 JSON 响应
  let content: CardContent;
  try {
    content = JSON.parse(response.text);
  } catch (error) {
    throw new Error(`Failed to parse card content JSON: ${error}`);
  }

  return content;
}

// ============================================================================
// Complete Card Generation
// ============================================================================

/**
 * 生成完整的卡牌（内容 + 图片）
 */
export async function generateCompleteCard(
  request: CardGenerationRequest
): Promise<CardGenerationResult> {
  console.log(`[CardGenerator] Generating complete card: ${request.cardId}`);

  // Step 1: 生成卡牌内容
  console.log(`[CardGenerator] Step 1: Generating card content...`);
  const content = await generateCardContent(request);

  // Step 2: 生成图片（使用两阶段管道）
  console.log(`[CardGenerator] Step 2: Generating card image...`);
  const imagePrompt = request.imagePrompt || content.description;

  const imageResult = await generateCardImageWithPipeline({
    projectId: request.projectId,
    assetType: 'card',
    assetId: request.cardId,

    promptGeneration: {
      gameStyle: request.gameStyle,
      cardContext: imagePrompt,
      themeId: request.theme,
      styleGuide: request.artStyle,
    },

    imageGeneration: {
      aspectRatio: request.aspectRatio || '9:16',
      numImages: 1,
    },

    postProcessing: {
      resize: { width: 512, height: 910 },
      format: 'webp',
      quality: 85,
    },
  });

  // Step 3: 组装结果
  const config = getEffectiveConfig(request.projectId);
  const textProvider = request.textProvider || config.text.defaultProvider;
  const imageProvider = request.imageProvider || config.image.defaultProvider;

  const result: CardGenerationResult = {
    cardId: request.cardId,
    content,
    image: {
      path: imageResult.finalAsset.path,
      url: imageResult.finalAsset.url,
    },
    generationRecord: imageResult,
    metadata: {
      textModel: textProvider,
      imageModel: imageProvider,
      generatedAt: Date.now(),
    },
  };

  console.log(`[CardGenerator] Card generation complete: ${request.cardId}`);

  return result;
}

// ============================================================================
// Batch Card Generation
// ============================================================================

/**
 * 批量生成卡牌
 */
export async function generateCardsBatch(
  requests: CardGenerationRequest[],
  options?: {
    concurrency?: number;
    onProgress?: (completed: number, total: number) => void;
  }
): Promise<CardGenerationResult[]> {
  const concurrency = options?.concurrency || 3;
  const results: CardGenerationResult[] = [];
  const total = requests.length;
  let completed = 0;

  console.log(`[CardGenerator] Starting batch generation: ${total} cards`);

  // 使用任务队列进行批量生成
  const { getTaskQueue } = await import('../infrastructure/queue');
  const queue = getTaskQueue(concurrency);

  // 注册卡牌生成执行器
  queue.registerExecutor('card', async (request: CardGenerationRequest) => {
    return generateCompleteCard(request);
  });

  // 提交所有任务
  const taskPromises = requests.map((request, index) =>
    queue.execute('card', request, 'normal').then(result => {
      completed++;
      if (options?.onProgress) {
        options.onProgress(completed, total);
      }
      console.log(`[CardGenerator] Progress: ${completed}/${total}`);
      return result;
    })
  );

  // 等待所有任务完成
  const batchResults = await Promise.all(taskPromises);

  console.log(`[CardGenerator] Batch generation complete: ${total} cards`);

  return batchResults;
}

// ============================================================================
// Card Regeneration
// ============================================================================

/**
 * 重新生成卡牌内容（保留图片）
 */
export async function regenerateCardContent(
  request: CardGenerationRequest
): Promise<CardContent> {
  console.log(`[CardGenerator] Regenerating content for card: ${request.cardId}`);
  return generateCardContent(request);
}

/**
 * 重新生成卡牌图片（保留内容）
 */
export async function regenerateCardImage(
  request: CardGenerationRequest,
  content: CardContent
): Promise<ImagePipelineResult> {
  console.log(`[CardGenerator] Regenerating image for card: ${request.cardId}`);

  const imagePrompt = request.imagePrompt || content.description;

  return generateCardImageWithPipeline({
    projectId: request.projectId,
    assetType: 'card',
    assetId: request.cardId,

    promptGeneration: {
      gameStyle: request.gameStyle,
      cardContext: imagePrompt,
      themeId: request.theme,
      styleGuide: request.artStyle,
    },

    imageGeneration: {
      aspectRatio: request.aspectRatio || '9:16',
      numImages: 1,
    },

    postProcessing: {
      resize: { width: 512, height: 910 },
      format: 'webp',
      quality: 85,
    },
  });
}
