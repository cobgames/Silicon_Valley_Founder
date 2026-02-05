/**
 * Story Generator Service
 * 生成游戏故事线、结局和叙事内容
 */

import type { TextGenerationRequest } from '../types';
import { getConfig, getEffectiveConfig } from '../config';
import { GeminiTextProvider } from '../providers/text/GeminiTextProvider';
import { OpenAITextProvider } from '../providers/text/OpenAITextProvider';
import { OllamaTextProvider } from '../providers/text/OllamaTextProvider';
import { ClaudeTextProvider } from '../providers/text/ClaudeTextProvider';

// ============================================================================
// Types
// ============================================================================

export interface StoryArc {
  title: string;
  description: string;
  acts: {
    actNumber: number;
    title: string;
    description: string;
    keyEvents: string[];
    turnRange: [number, number]; // [min, max] turn numbers
  }[];
  themes: string[];
  emotionalTone: string;
}

export interface Ending {
  id: string;
  type: 'success' | 'failure' | 'neutral' | 'special';
  title: string;
  description: string;
  condition: {
    attributes?: Record<string, { min?: number; max?: number }>;
    tags?: string[];
    minTurn?: number;
  };
  epilogue?: string;
}

export interface NarrativeEvent {
  id: string;
  title: string;
  description: string;
  trigger: {
    turn?: number;
    tags?: string[];
    attributes?: Record<string, { min?: number; max?: number }>;
  };
  consequences: string[];
}

export interface StoryGenerationRequest {
  projectId: string;

  // 游戏设定
  theme: string;
  genre: string;
  setting: string;
  protagonist?: string;

  // 故事参数
  storyLength?: 'short' | 'medium' | 'long'; // 影响回合数和事件数量
  tone?: 'serious' | 'humorous' | 'dark' | 'lighthearted';
  complexity?: 'simple' | 'moderate' | 'complex';

  // 游戏机制
  attributes?: string[];
  maxTurns?: number;

  // 可选配置
  textProvider?: string;
}

export interface StoryGenerationResult {
  storyArc: StoryArc;
  endings: Ending[];
  narrativeEvents: NarrativeEvent[];
  metadata: {
    model: string;
    generatedAt: number;
    estimatedPlaytime: string;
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
// Story Arc Generation
// ============================================================================

/**
 * 生成故事弧
 */
export async function generateStoryArc(
  request: StoryGenerationRequest
): Promise<StoryArc> {
  const config = getEffectiveConfig(request.projectId);
  const providerType = request.textProvider || config.text.defaultProvider;
  const provider = getTextProvider(providerType);

  const maxTurns = request.maxTurns || 30;
  const storyLength = request.storyLength || 'medium';
  const tone = request.tone || 'serious';

  const systemPrompt = `You are a narrative game designer. Create a compelling story arc for a card-based narrative game.

Game Theme: ${request.theme}
Genre: ${request.genre}
Setting: ${request.setting}
Protagonist: ${request.protagonist || 'The player'}
Story Length: ${storyLength}
Tone: ${tone}
Max Turns: ${maxTurns}

Create a story arc with:
1. A clear three-act structure
2. Key events for each act
3. Thematic consistency
4. Emotional progression
5. Turn ranges for each act

The story should be engaging and provide meaningful narrative progression.`;

  const prompt = `Generate a complete story arc for this game.`;

  const schema = {
    type: 'object',
    properties: {
      title: { type: 'string' },
      description: { type: 'string' },
      acts: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            actNumber: { type: 'number' },
            title: { type: 'string' },
            description: { type: 'string' },
            keyEvents: { type: 'array', items: { type: 'string' } },
            turnRange: { type: 'array', items: { type: 'number' } },
          },
          required: ['actNumber', 'title', 'description', 'keyEvents', 'turnRange'],
        },
      },
      themes: { type: 'array', items: { type: 'string' } },
      emotionalTone: { type: 'string' },
    },
    required: ['title', 'description', 'acts', 'themes', 'emotionalTone'],
  };

  const textRequest: TextGenerationRequest = {
    prompt,
    systemPrompt,
    format: 'json',
    schema,
    temperature: 0.9,
    maxTokens: 2000,
  };

  const response = await provider.generate(textRequest);

  let storyArc: StoryArc;
  try {
    storyArc = JSON.parse(response.text);
  } catch (error) {
    throw new Error(`Failed to parse story arc JSON: ${error}`);
  }

  return storyArc;
}

// ============================================================================
// Endings Generation
// ============================================================================

/**
 * 生成游戏结局
 */
export async function generateEndings(
  request: StoryGenerationRequest,
  storyArc: StoryArc
): Promise<Ending[]> {
  const config = getEffectiveConfig(request.projectId);
  const providerType = request.textProvider || config.text.defaultProvider;
  const provider = getTextProvider(providerType);

  const attributes = request.attributes || ['Money', 'Sanity', 'Team', 'Hype'];
  const attributeList = attributes.join(', ');

  const systemPrompt = `You are a narrative game designer. Create diverse endings for a card-based narrative game.

Game Theme: ${request.theme}
Story Arc: ${storyArc.title}
Game Attributes: ${attributeList}

Create 5-8 different endings:
1. At least 2 success endings (different paths to victory)
2. At least 2 failure endings (different ways to lose)
3. At least 1 neutral ending (bittersweet or ambiguous)
4. Optional special endings (hidden or rare)

Each ending should have:
- A unique ID
- A type (success/failure/neutral/special)
- A compelling title and description
- Clear trigger conditions based on attributes and/or tags
- An optional epilogue

Endings should reflect the story arc and provide satisfying conclusions.`;

  const prompt = `Generate diverse endings for this game story.`;

  const schema = {
    type: 'object',
    properties: {
      endings: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            type: { type: 'string', enum: ['success', 'failure', 'neutral', 'special'] },
            title: { type: 'string' },
            description: { type: 'string' },
            condition: {
              type: 'object',
              properties: {
                attributes: { type: 'object' },
                tags: { type: 'array', items: { type: 'string' } },
                minTurn: { type: 'number' },
              },
            },
            epilogue: { type: 'string' },
          },
          required: ['id', 'type', 'title', 'description', 'condition'],
        },
      },
    },
    required: ['endings'],
  };

  const textRequest: TextGenerationRequest = {
    prompt,
    systemPrompt,
    format: 'json',
    schema,
    temperature: 0.9,
    maxTokens: 2500,
  };

  const response = await provider.generate(textRequest);

  let result: { endings: Ending[] };
  try {
    result = JSON.parse(response.text);
  } catch (error) {
    throw new Error(`Failed to parse endings JSON: ${error}`);
  }

  return result.endings;
}

// ============================================================================
// Narrative Events Generation
// ============================================================================

/**
 * 生成叙事事件
 */
export async function generateNarrativeEvents(
  request: StoryGenerationRequest,
  storyArc: StoryArc
): Promise<NarrativeEvent[]> {
  const config = getEffectiveConfig(request.projectId);
  const providerType = request.textProvider || config.text.defaultProvider;
  const provider = getTextProvider(providerType);

  const systemPrompt = `You are a narrative game designer. Create key narrative events for a card-based narrative game.

Game Theme: ${request.theme}
Story Arc: ${storyArc.title}

Create 8-12 narrative events that:
1. Align with the story arc's acts
2. Provide plot progression
3. Have clear trigger conditions
4. Lead to meaningful consequences
5. Enhance player engagement

Each event should have:
- A unique ID
- A title and description
- Trigger conditions (turn number, tags, or attributes)
- Consequences that affect the story

Events should be distributed across the story arc.`;

  const prompt = `Generate narrative events for this game story.`;

  const schema = {
    type: 'object',
    properties: {
      events: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            title: { type: 'string' },
            description: { type: 'string' },
            trigger: {
              type: 'object',
              properties: {
                turn: { type: 'number' },
                tags: { type: 'array', items: { type: 'string' } },
                attributes: { type: 'object' },
              },
            },
            consequences: { type: 'array', items: { type: 'string' } },
          },
          required: ['id', 'title', 'description', 'trigger', 'consequences'],
        },
      },
    },
    required: ['events'],
  };

  const textRequest: TextGenerationRequest = {
    prompt,
    systemPrompt,
    format: 'json',
    schema,
    temperature: 0.85,
    maxTokens: 2000,
  };

  const response = await provider.generate(textRequest);

  let result: { events: NarrativeEvent[] };
  try {
    result = JSON.parse(response.text);
  } catch (error) {
    throw new Error(`Failed to parse narrative events JSON: ${error}`);
  }

  return result.events;
}

// ============================================================================
// Complete Story Generation
// ============================================================================

/**
 * 生成完整的游戏故事（故事弧 + 结局 + 事件）
 */
export async function generateCompleteStory(
  request: StoryGenerationRequest
): Promise<StoryGenerationResult> {
  console.log(`[StoryGenerator] Generating complete story for: ${request.projectId}`);

  // Step 1: 生成故事弧
  console.log(`[StoryGenerator] Step 1: Generating story arc...`);
  const storyArc = await generateStoryArc(request);

  // Step 2: 生成结局
  console.log(`[StoryGenerator] Step 2: Generating endings...`);
  const endings = await generateEndings(request, storyArc);

  // Step 3: 生成叙事事件
  console.log(`[StoryGenerator] Step 3: Generating narrative events...`);
  const narrativeEvents = await generateNarrativeEvents(request, storyArc);

  // 计算预估游戏时长
  const maxTurns = request.maxTurns || 30;
  const avgTimePerTurn = 30; // seconds
  const estimatedSeconds = maxTurns * avgTimePerTurn;
  const estimatedMinutes = Math.round(estimatedSeconds / 60);
  const estimatedPlaytime = `${estimatedMinutes} minutes`;

  const config = getEffectiveConfig(request.projectId);
  const textProvider = request.textProvider || config.text.defaultProvider;

  const result: StoryGenerationResult = {
    storyArc,
    endings,
    narrativeEvents,
    metadata: {
      model: textProvider,
      generatedAt: Date.now(),
      estimatedPlaytime,
    },
  };

  console.log(`[StoryGenerator] Story generation complete`);
  console.log(`[StoryGenerator] - Story Arc: ${storyArc.title}`);
  console.log(`[StoryGenerator] - Endings: ${endings.length}`);
  console.log(`[StoryGenerator] - Events: ${narrativeEvents.length}`);

  return result;
}

// ============================================================================
// Story Refinement
// ============================================================================

/**
 * 优化故事内容
 */
export async function refineStory(
  request: StoryGenerationRequest,
  story: StoryGenerationResult,
  feedback: string
): Promise<StoryGenerationResult> {
  console.log(`[StoryGenerator] Refining story based on feedback...`);

  const config = getEffectiveConfig(request.projectId);
  const providerType = request.textProvider || config.text.defaultProvider;
  const provider = getTextProvider(providerType);

  const systemPrompt = `You are a narrative game designer. Refine the existing story based on user feedback.

Current Story: ${story.storyArc.title}
User Feedback: ${feedback}

Improve the story while maintaining:
1. Narrative coherence
2. Thematic consistency
3. Engaging gameplay
4. Balanced endings

Provide the refined story arc.`;

  const prompt = `Refine the story based on the feedback.`;

  const textRequest: TextGenerationRequest = {
    prompt,
    systemPrompt,
    format: 'json',
    temperature: 0.8,
    maxTokens: 2000,
  };

  const response = await provider.generate(textRequest);

  let refinedArc: StoryArc;
  try {
    refinedArc = JSON.parse(response.text);
  } catch (error) {
    throw new Error(`Failed to parse refined story arc JSON: ${error}`);
  }

  // 重新生成结局和事件
  const endings = await generateEndings(request, refinedArc);
  const narrativeEvents = await generateNarrativeEvents(request, refinedArc);

  return {
    storyArc: refinedArc,
    endings,
    narrativeEvents,
    metadata: {
      ...story.metadata,
      generatedAt: Date.now(),
    },
  };
}
