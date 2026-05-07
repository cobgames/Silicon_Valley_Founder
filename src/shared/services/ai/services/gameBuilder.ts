/**
 * Game Builder Service
 * 整合所有生成服务，创建完整的游戏配置
 */

import type { CardGenerationRequest, CardGenerationResult } from './cardGenerator';
import type { StoryGenerationRequest, StoryGenerationResult } from './storyGenerator';
import { generateCardsBatch } from './cardGenerator';
import { generateCompleteStory } from './storyGenerator';

// ============================================================================
// Types
// ============================================================================

export interface GameConfig {
  id: string;
  name: string;
  version: string;

  // 游戏设定
  theme: string;
  genre: string;
  setting: string;
  artStyle: string;

  // 游戏机制
  attributes: {
    name: string;
    icon: string;
    color: string;
    initialValue: number;
  }[];

  maxTurns: number;
  startingResources?: Record<string, number>;

  // 叙事内容
  story: StoryGenerationResult;

  // 卡牌内容
  cards: CardGenerationResult[];

  // 元数据
  metadata: {
    createdAt: number;
    generatedBy: string;
    estimatedPlaytime: string;
    totalAssets: number;
  };
}

export interface GameBuildRequest {
  // 基础信息
  projectId: string;
  gameName: string;

  // 游戏设定
  theme: string;
  genre: string;
  setting: string;
  artStyle?: string;
  protagonist?: string;

  // 游戏机制
  attributes: {
    name: string;
    icon: string;
    color: string;
    initialValue?: number;
  }[];

  maxTurns?: number;

  // 内容生成参数
  numCards?: number;
  cardTypes?: string[];
  storyLength?: 'short' | 'medium' | 'long';
  tone?: 'serious' | 'humorous' | 'dark' | 'lighthearted';

  // 提供商配置
  textProvider?: string;
  imageProvider?: string;

  // 进度回调
  onProgress?: (stage: string, progress: number, total: number) => void;
}

export interface GameBuildResult {
  config: GameConfig;
  buildLog: {
    stage: string;
    status: 'success' | 'error';
    message: string;
    timestamp: number;
  }[];
  errors: string[];
}

// ============================================================================
// Game Building
// ============================================================================

/**
 * 构建完整的游戏
 */
export async function buildGame(request: GameBuildRequest): Promise<GameBuildResult> {
  console.log(`[GameBuilder] Starting game build: ${request.gameName}`);

  const buildLog: GameBuildResult['buildLog'] = [];
  const errors: string[] = [];

  const logStage = (stage: string, status: 'success' | 'error', message: string) => {
    buildLog.push({
      stage,
      status,
      message,
      timestamp: Date.now(),
    });
    console.log(`[GameBuilder] ${stage}: ${message}`);
  };

  try {
    // Stage 1: 生成故事
    logStage('story', 'success', 'Generating story arc, endings, and events...');
    if (request.onProgress) {
      request.onProgress('story', 0, 3);
    }

    const storyRequest: StoryGenerationRequest = {
      projectId: request.projectId,
      theme: request.theme,
      genre: request.genre,
      setting: request.setting,
      protagonist: request.protagonist,
      storyLength: request.storyLength || 'medium',
      tone: request.tone || 'serious',
      attributes: request.attributes.map((a) => a.name),
      maxTurns: request.maxTurns || 30,
      textProvider: request.textProvider,
    };

    const story = await generateCompleteStory(storyRequest);
    logStage('story', 'success', `Story generated: ${story.storyArc.title}`);

    if (request.onProgress) {
      request.onProgress('story', 1, 3);
    }

    // Stage 2: 生成卡牌
    logStage('cards', 'success', 'Generating cards...');
    if (request.onProgress) {
      request.onProgress('cards', 0, 3);
    }

    const numCards = request.numCards || 20;
    const cardTypes = request.cardTypes || ['event', 'choice', 'challenge'];

    // 为每个故事幕生成卡牌
    const cardsPerAct = Math.ceil(numCards / story.storyArc.acts.length);
    const cardRequests: CardGenerationRequest[] = [];

    story.storyArc.acts.forEach((act, actIndex) => {
      for (let i = 0; i < cardsPerAct; i++) {
        const cardType = cardTypes[i % cardTypes.length];
        cardRequests.push({
          projectId: request.projectId,
          cardId: `card_act${act.actNumber}_${i + 1}`,
          theme: request.theme,
          gameStyle: `${request.genre} - ${act.title}`,
          cardType,
          contentPrompt: `Create a ${cardType} card for Act ${act.actNumber}: ${act.description}`,
          attributes: request.attributes.map((a) => a.name),
          artStyle: request.artStyle,
          aspectRatio: '9:16',
          textProvider: request.textProvider,
          imageProvider: request.imageProvider,
        });
      }
    });

    // 限制到请求的卡牌数量
    const finalCardRequests = cardRequests.slice(0, numCards);

    const cards = await generateCardsBatch(finalCardRequests, {
      concurrency: 3,
      onProgress: (completed, total) => {
        if (request.onProgress) {
          request.onProgress('cards', completed, total);
        }
      },
    });

    logStage('cards', 'success', `Generated ${cards.length} cards`);

    if (request.onProgress) {
      request.onProgress('cards', cards.length, cards.length);
    }

    // Stage 3: 组装游戏配置
    logStage('assembly', 'success', 'Assembling game configuration...');
    if (request.onProgress) {
      request.onProgress('assembly', 0, 1);
    }

    const gameConfig: GameConfig = {
      id: request.projectId,
      name: request.gameName,
      version: '1.0.0',

      theme: request.theme,
      genre: request.genre,
      setting: request.setting,
      artStyle: request.artStyle || 'realistic',

      attributes: request.attributes.map((attr) => ({
        name: attr.name,
        icon: attr.icon,
        color: attr.color,
        initialValue: attr.initialValue || 50,
      })),

      maxTurns: request.maxTurns || 30,

      story,
      cards,

      metadata: {
        createdAt: Date.now(),
        generatedBy: 'AI Game Builder',
        estimatedPlaytime: story.metadata.estimatedPlaytime,
        totalAssets: cards.length + story.endings.length + story.narrativeEvents.length,
      },
    };

    logStage('assembly', 'success', 'Game configuration assembled');

    if (request.onProgress) {
      request.onProgress('assembly', 1, 1);
    }

    // Stage 4: 验证
    logStage('validation', 'success', 'Validating game configuration...');

    const validationErrors = validateGameConfig(gameConfig);
    if (validationErrors.length > 0) {
      errors.push(...validationErrors);
      logStage('validation', 'error', `Validation found ${validationErrors.length} issues`);
    } else {
      logStage('validation', 'success', 'Game configuration is valid');
    }

    console.log(`[GameBuilder] Game build complete: ${request.gameName}`);
    console.log(`[GameBuilder] - Story: ${story.storyArc.title}`);
    console.log(`[GameBuilder] - Cards: ${cards.length}`);
    console.log(`[GameBuilder] - Endings: ${story.endings.length}`);
    console.log(`[GameBuilder] - Events: ${story.narrativeEvents.length}`);

    return {
      config: gameConfig,
      buildLog,
      errors,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStage('error', 'error', `Build failed: ${errorMessage}`);
    errors.push(errorMessage);

    throw new Error(`Game build failed: ${errorMessage}`);
  }
}

// ============================================================================
// Validation
// ============================================================================

/**
 * 验证游戏配置
 */
function validateGameConfig(config: GameConfig): string[] {
  const errors: string[] = [];

  // 验证基础信息
  if (!config.id || config.id.trim() === '') {
    errors.push('Game ID is required');
  }

  if (!config.name || config.name.trim() === '') {
    errors.push('Game name is required');
  }

  // 验证属性
  if (!config.attributes || config.attributes.length === 0) {
    errors.push('At least one game attribute is required');
  }

  config.attributes.forEach((attr, index) => {
    if (!attr.name || attr.name.trim() === '') {
      errors.push(`Attribute ${index + 1} is missing a name`);
    }
    if (attr.initialValue < 0 || attr.initialValue > 100) {
      errors.push(`Attribute ${attr.name} initial value must be between 0 and 100`);
    }
  });

  // 验证故事
  if (!config.story || !config.story.storyArc) {
    errors.push('Story arc is required');
  }

  if (!config.story.endings || config.story.endings.length < 3) {
    errors.push('At least 3 endings are required');
  }

  // 验证卡牌
  if (!config.cards || config.cards.length === 0) {
    errors.push('At least one card is required');
  }

  if (config.cards.length < 10) {
    errors.push(`Only ${config.cards.length} cards generated, recommend at least 10`);
  }

  // 验证回合数
  if (config.maxTurns < 10) {
    errors.push('Max turns should be at least 10');
  }

  return errors;
}

// ============================================================================
// Game Export
// ============================================================================

/**
 * 导出游戏配置为 JSON
 */
export function exportGameConfig(config: GameConfig): string {
  return JSON.stringify(config, null, 2);
}

/**
 * 导出游戏配置为游戏引擎格式
 */
export function exportForGameEngine(config: GameConfig): {
  gameConfig: any;
  cardsData: any[];
  endingsData: any[];
} {
  // 转换为游戏引擎所需的格式
  const gameConfig = {
    id: config.id,
    name: config.name,
    version: config.version,
    theme: config.theme,
    attributes: config.attributes,
    maxTurns: config.maxTurns,
    storyArc: config.story.storyArc,
  };

  const cardsData = config.cards.map((card) => ({
    id: card.cardId,
    title: card.content.title,
    text: card.content.description,
    image: card.image.path,
    left: card.content.leftChoice,
    right: card.content.rightChoice,
    tags: card.content.tags || [],
    category: card.content.category || 'general',
  }));

  const endingsData = config.story.endings.map((ending) => ({
    id: ending.id,
    type: ending.type,
    title: ending.title,
    description: ending.description,
    condition: ending.condition,
    epilogue: ending.epilogue,
  }));

  return {
    gameConfig,
    cardsData,
    endingsData,
  };
}

// ============================================================================
// Incremental Building
// ============================================================================

/**
 * 增量添加卡牌到现有游戏
 */
export async function addCardsToGame(
  config: GameConfig,
  numCards: number,
  options?: {
    cardType?: string;
    actNumber?: number;
    textProvider?: string;
    imageProvider?: string;
  },
): Promise<CardGenerationResult[]> {
  console.log(`[GameBuilder] Adding ${numCards} cards to game: ${config.name}`);

  const act = options?.actNumber
    ? config.story.storyArc.acts.find((a) => a.actNumber === options.actNumber)
    : config.story.storyArc.acts[0];

  if (!act) {
    throw new Error(`Act ${options?.actNumber} not found`);
  }

  const cardRequests: CardGenerationRequest[] = [];

  for (let i = 0; i < numCards; i++) {
    cardRequests.push({
      projectId: config.id,
      cardId: `card_additional_${Date.now()}_${i}`,
      theme: config.theme,
      gameStyle: `${config.genre} - ${act.title}`,
      cardType: options?.cardType || 'event',
      contentPrompt: `Create a card for: ${act.description}`,
      attributes: config.attributes.map((a) => a.name),
      artStyle: config.artStyle,
      aspectRatio: '9:16',
      textProvider: options?.textProvider,
      imageProvider: options?.imageProvider,
    });
  }

  const newCards = await generateCardsBatch(cardRequests, {
    concurrency: 3,
  });

  console.log(`[GameBuilder] Added ${newCards.length} cards`);

  return newCards;
}
