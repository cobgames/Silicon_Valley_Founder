import React from 'react';
import type { GameBuildResult, GameConfig } from '@shared/services/ai';
import type {
  StatKey,
  Role,
  Card,
  Ending,
  Effect,
  Condition,
  EndingType,
} from '@domain/engine/gameTypes';
import type { RulesetBundle } from '@domain/creator/packTypes';
import type { PgcSeriesContent } from '@core/pgcContent';
import {
  getAvailableSeriesIds,
  getPgcSeriesContent,
  registerRuntimeSeriesContent,
} from '@core/pgcContent';
import { getProjectIds, registerRuntimeProject } from '@core/registry';
import { PgcSeriesEngine } from '@projects/pgc-series/PgcSeriesEngine';
import {
  markStudioBuildGenerated,
  markStudioCardsGenerated,
  markStudioStoryGenerated,
} from './studioWorkflow';
import { listRuntimeProjectContents, upsertRuntimeProjectContent } from './runtimeProjectVault';

const CORE_STATS: StatKey[] = ['money', 'sanity', 'team', 'hype'];

type StatBindingMap = {
  byNormalizedName: Record<string, StatKey>;
  byStatKey: Record<StatKey, { name: string; icon: string }>;
};

function clampInt(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function normalizeKey(input: string): string {
  return String(input || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
}

function inferStatKey(input: string): StatKey {
  const key = normalizeKey(input);
  if (/(money|cash|income|fund|coin|capital)/.test(key)) return 'money';
  if (/(sanity|mind|mental|stability|stress|health)/.test(key)) return 'sanity';
  if (/(team|support|people|crew|ally|network)/.test(key)) return 'team';
  if (/(hype|heat|fame|buzz|visibility|influence)/.test(key)) return 'hype';
  return 'money';
}

function slugify(input: string): string {
  const slug = String(input || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'studio-project';
}

function safeId(input: string, fallback: string): string {
  const cleaned = String(input || '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned || fallback;
}

function toDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

function buildStatBindings(config: GameConfig): StatBindingMap {
  const byNormalizedName: Record<string, StatKey> = {};
  const byStatKey: Record<StatKey, { name: string; icon: string }> = {
    money: { name: 'Cashflow', icon: '💰' },
    sanity: { name: 'Stability', icon: '🧠' },
    team: { name: 'Support', icon: '👥' },
    hype: { name: 'Visibility', icon: '🚀' },
  };

  config.attributes.forEach((attr, index) => {
    const inferred = inferStatKey(attr.name);
    const fallback = CORE_STATS[index] ?? inferred;
    const stat = byNormalizedName[normalizeKey(attr.name)] ?? inferred ?? fallback;
    byNormalizedName[normalizeKey(attr.name)] = stat;
    byStatKey[stat] = {
      name: attr.name || byStatKey[stat].name,
      icon: attr.icon || byStatKey[stat].icon,
    };
  });

  return { byNormalizedName, byStatKey };
}

function mapEffects(input: Record<string, number> | undefined, bindings: StatBindingMap): Effect {
  const result: Effect = {};
  if (!input) return result;
  for (const [name, value] of Object.entries(input)) {
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || parsed === 0) continue;
    const key = normalizeKey(name);
    const stat = bindings.byNormalizedName[key] ?? inferStatKey(name);
    const current = (result[stat] as number | undefined) ?? 0;
    result[stat] = clampInt(current + parsed, -30, 30);
  }
  return result;
}

function mapEndingCondition(input: any, bindings: StatBindingMap): Condition | undefined {
  if (!input || typeof input !== 'object') return undefined;
  const output: Condition = {};

  if (input.minTurn != null) {
    const turn = Number(input.minTurn);
    if (Number.isFinite(turn)) output.min_turn = Math.max(1, Math.floor(turn));
  }

  if (Array.isArray(input.tags) && input.tags.length > 0) {
    output.has_tag = input.tags.map((tag: unknown) => String(tag));
  }

  if (input.attributes && typeof input.attributes === 'object') {
    const minStats: Record<string, number> = {};
    const maxStats: Record<string, number> = {};
    for (const [name, range] of Object.entries(input.attributes as Record<string, any>)) {
      const stat = bindings.byNormalizedName[normalizeKey(name)] ?? inferStatKey(name);
      const minValue = Number(range?.min);
      if (Number.isFinite(minValue)) {
        minStats[stat] = Math.floor(minValue);
      }
      const maxValue = Number(range?.max);
      if (Number.isFinite(maxValue)) {
        maxStats[stat] = Math.floor(maxValue);
      }
    }
    if (Object.keys(minStats).length > 0) output.minStats = minStats;
    if (Object.keys(maxStats).length > 0) output.maxStats = maxStats;
  }

  return Object.keys(output).length > 0 ? output : undefined;
}

function mapEndingType(type: string): EndingType {
  if (type === 'success') return 'GOOD_END';
  if (type === 'failure') return 'BAD_END';
  if (type === 'special') return 'LEGENDARY_END';
  return 'NORMAL_END';
}

function makeUniqueProjectId(baseName: string): string {
  const staticIds = getProjectIds();
  const seriesIds = getAvailableSeriesIds();
  const occupied = new Set([...staticIds, ...seriesIds]);
  const candidate = safeId(`studio-${slugify(baseName)}`, 'studio-project');
  if (!occupied.has(candidate)) return candidate;

  let index = 2;
  while (occupied.has(`${candidate}-${index}`)) {
    index += 1;
  }
  return `${candidate}-${index}`;
}

function buildRole(config: GameConfig, bindings: StatBindingMap): Role {
  const baseStats: Record<string, number> = {
    money: 50,
    sanity: 50,
    team: 50,
    hype: 50,
  };

  config.attributes.forEach((attr, index) => {
    const key = bindings.byNormalizedName[normalizeKey(attr.name)] ?? CORE_STATS[index] ?? 'money';
    baseStats[key] = clampInt(attr.initialValue ?? 50, 0, 100);
  });

  const protagonistHint = config.story?.storyArc?.description || config.setting || config.theme;
  return {
    id: 'role_studio_protagonist',
    name: 'Studio Protagonist',
    description: protagonistHint || 'Studio generated protagonist',
    price: 0,
    icon: '🎭',
    start_stats: baseStats,
    start_tags: ['studio_generated'],
    avatar_prompt: `same character identity, protagonist of ${config.name}, ${config.genre}, chest-up portrait, expressive face, cinematic soft light, clean linework`,
    portrait_prompt: `same character identity, full body hero shot, costume reflects ${config.theme}, grounded posture, cinematic composition, high detail`,
    background_prompt: `${config.setting}, no people, atmospheric background plate, cinematic depth, production-ready lighting`,
    prompt_versions: {
      avatar_prompt: {
        version: 1,
        last_updated: toDateString(),
        hash: `studio:${config.id}:role:avatar`,
      },
      portrait_prompt: {
        version: 1,
        last_updated: toDateString(),
        hash: `studio:${config.id}:role:portrait`,
      },
      background_prompt: {
        version: 1,
        last_updated: toDateString(),
        hash: `studio:${config.id}:role:background`,
      },
    },
  };
}

function buildCards(config: GameConfig, bindings: StatBindingMap): Card[] {
  const date = toDateString();
  return config.cards.map((item, index) => {
    const id = safeId(item.cardId, `card_${index + 1}`);
    const prompt =
      item.generationRecord?.stage1?.enhancedPrompt ||
      item.content.description ||
      item.content.title;
    return {
      id,
      category: item.content.category || 'STUDIO',
      text: item.content.description || item.content.title || `Story card ${index + 1}`,
      weight: 100,
      image_prompt: prompt,
      prompt_versions: {
        image_prompt: {
          version: 1,
          last_updated: date,
          hash: item.generationRecord?.id || `studio:${config.id}:${id}:image`,
        },
      },
      left: {
        text: item.content.leftChoice.text || 'Take the cautious route',
        effects: mapEffects(item.content.leftChoice.effects, bindings),
      },
      right: {
        text: item.content.rightChoice.text || 'Take the bold route',
        effects: mapEffects(item.content.rightChoice.effects, bindings),
      },
    };
  });
}

function buildEndings(config: GameConfig, bindings: StatBindingMap): Ending[] {
  const date = toDateString();
  return config.story.endings.map((ending, index) => {
    const id = safeId(ending.id || `ending_${index + 1}`, `ending_${index + 1}`);
    return {
      id,
      title: ending.title || `Ending ${index + 1}`,
      type: mapEndingType(ending.type),
      condition: mapEndingCondition(ending.condition, bindings),
      text: [ending.description, ending.epilogue].filter(Boolean).join('\n\n'),
      image_prompt:
        ending.description || ending.title || `Narrative ending illustration ${index + 1}`,
      source_story: config.story.storyArc.title,
      prompt_versions: {
        image_prompt: {
          version: 1,
          last_updated: date,
          hash: `studio:${config.id}:${id}:ending`,
        },
      },
    };
  });
}

function resolveBaseSeriesContent(sourceProjectId: string): PgcSeriesContent {
  try {
    return getPgcSeriesContent(sourceProjectId);
  } catch {
    const fallback = getAvailableSeriesIds()[0];
    if (!fallback) {
      throw new Error('No base PGC project available for runtime registration.');
    }
    return getPgcSeriesContent(fallback);
  }
}

function convertGameConfigToPgcSeriesContent(
  projectId: string,
  config: GameConfig,
  sourceProjectId: string,
): PgcSeriesContent {
  const base = resolveBaseSeriesContent(sourceProjectId);
  const bindings = buildStatBindings(config);
  const role = buildRole(config, bindings);
  const cards = buildCards(config, bindings);
  const endings = buildEndings(config, bindings);

  const bundle: RulesetBundle = {
    ruleset: {
      pack_id: projectId,
      version: '0.1.0-studio',
      title: config.name,
      description: `${config.theme} | ${config.setting}`,
      stats: CORE_STATS,
      recommended_length: config.maxTurns > 20 ? 'medium' : 'short',
      creator_tier_required: 'tier0',
      default_theme_id: base.defaultThemeId,
      available_theme_ids: base.themeIds,
      stat_display: {
        money: { icon: bindings.byStatKey.money.icon, label: bindings.byStatKey.money.name },
        sanity: { icon: bindings.byStatKey.sanity.icon, label: bindings.byStatKey.sanity.name },
        team: { icon: bindings.byStatKey.team.icon, label: bindings.byStatKey.team.name },
        hype: { icon: bindings.byStatKey.hype.icon, label: bindings.byStatKey.hype.name },
      },
    },
    roles: [role],
    cards,
    endings,
  };

  return {
    seriesId: projectId,
    bundle,
    themes: base.themes,
    themeIds: base.themeIds,
    defaultThemeId: base.defaultThemeId,
    shopItems: [],
    relics: [],
  };
}

export interface StudioProjectRegistrationResult {
  projectId: string;
  content: PgcSeriesContent;
}

function registerRuntimeDescriptor(projectId: string, title: string, version: string): void {
  registerRuntimeProject({
    id: projectId,
    name: title,
    version,
    config: {
      id: projectId,
      name: title,
      version,
      tags: [],
      status: 'draft',
    },
    entryComponent: ({ onExit }: { onExit: (data: unknown) => void }) =>
      React.createElement(PgcSeriesEngine, { seriesId: projectId, onExit }),
    onProjectExit: (data: unknown) => {
      console.log(`[StudioRuntimeProject] ${projectId} exited:`, data);
    },
  });
}

export function registerRuntimeSeriesProject(
  projectId: string,
  content: PgcSeriesContent,
  options?: {
    sourceProjectId?: string;
    managedByStudio?: boolean;
    markWorkflowComplete?: boolean;
    persistToVault?: boolean;
  },
): StudioProjectRegistrationResult {
  const normalizedContent: PgcSeriesContent = {
    ...content,
    seriesId: projectId,
    bundle: {
      ...content.bundle,
      ruleset: {
        ...content.bundle.ruleset,
        pack_id: projectId,
      },
    },
  };

  registerRuntimeSeriesContent(projectId, normalizedContent);
  registerRuntimeDescriptor(
    projectId,
    normalizedContent.bundle.ruleset.title,
    normalizedContent.bundle.ruleset.version,
  );

  if (options?.persistToVault !== false) {
    upsertRuntimeProjectContent(projectId, normalizedContent);
  }

  if (options?.markWorkflowComplete) {
    const sourceProjectId = options.sourceProjectId || projectId;
    markStudioStoryGenerated(projectId, {
      projectTitle: normalizedContent.bundle.ruleset.title,
      sourceProjectId,
      managedByStudio: options.managedByStudio ?? true,
    });
    markStudioCardsGenerated(projectId, {
      projectTitle: normalizedContent.bundle.ruleset.title,
      sourceProjectId,
      managedByStudio: options.managedByStudio ?? true,
      cardCount: normalizedContent.bundle.cards.length,
    });
    markStudioBuildGenerated(projectId, {
      projectTitle: normalizedContent.bundle.ruleset.title,
      sourceProjectId,
      managedByStudio: options.managedByStudio ?? true,
      cardCount: normalizedContent.bundle.cards.length,
      includeStory: true,
      includeCards: true,
    });
  }

  return {
    projectId,
    content: normalizedContent,
  };
}

export function hydrateRuntimeStudioProjects(): number {
  const records = listRuntimeProjectContents();
  records.forEach((record) => {
    registerRuntimeSeriesProject(record.projectId, record.content, {
      persistToVault: false,
    });
  });
  return records.length;
}

export function registerBuiltGameAsRuntimeProject(
  sourceProjectId: string,
  buildResult: GameBuildResult,
): StudioProjectRegistrationResult {
  const projectId = makeUniqueProjectId(buildResult.config.name);
  const content = convertGameConfigToPgcSeriesContent(
    projectId,
    buildResult.config,
    sourceProjectId,
  );
  return registerRuntimeSeriesProject(projectId, content, {
    sourceProjectId,
    managedByStudio: true,
    markWorkflowComplete: true,
  });
}
