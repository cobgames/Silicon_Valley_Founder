import { create } from 'zustand';
import type { Card, Ending, Role, StatKey } from '@domain/engine/gameTypes';
import type { PgcSeriesContent } from '@core/pgcContent';
import { getAssetMap, setGeneratedAssetMap } from '@core/assetMap';
import { useGenerationStore } from './generationStore';
import { getNextImageIndex, saveImageVersion } from '../services/adminStorage';
import {
  cancelBatchImageJob,
  createBatchImageJob,
  getBatchImageJobStatus,
  saveGeneratedOriginalToDisk,
} from '../services/adminPublishApi';
import { patchPlatformResource } from '../services/platformResourceService';
import { getProjectModelSettings } from '../services/modelSettings';
import type { ImageVersion, PromptSlot, PlatformResourceAsset } from '../types';
import {
  buildCardStatContextSummary,
  buildEndingStatContextSummary,
  buildRoleStatContextSummary,
  getPromptStatLabels,
} from '../services/statPromptContext';
import { resolveProjectGameStyle } from '../services/projectStyleProfile';
import { buildStatAssets } from '../services/statAssetCatalog';

type BulkAssetType = 'role' | 'card' | 'ending' | 'stat' | 'platform_resource';
export type BulkTarget = 'roles' | 'cards' | 'endings' | 'stats' | 'platform_resources';
export type BulkSelectionMode = 'all' | 'inactive';
export type BulkRunMode = 'online' | 'batch';

type BulkPhase = 'idle' | 'planning' | 'running' | 'completed' | 'cancelled' | 'error';
type BulkItemPhase = 'prompt' | 'image';

interface BulkStartOptions {
  target: BulkTarget;
  selection: BulkSelectionMode;
  mode: BulkRunMode;
}

interface BulkStartContext {
  platformResources?: PlatformResourceAsset[];
}

type BulkTask = {
  assetType: BulkAssetType;
  assetId: string;
  resourceGroup?: string;
  slot: PromptSlot;
  label: string;
  originalPrompt: string;
  context: {
    assetType: 'role' | 'card' | 'ending' | 'stat';
    assetCategory?: string;
    endingType?: string;
    statKey?: StatKey;
    assetTitle?: string;
    assetNarrative?: string;
    leftChoiceText?: string;
    rightChoiceText?: string;
    statLabels?: Record<'money' | 'sanity' | 'team' | 'hype', string>;
    statContextSummary?: string;
  };
};

export interface BulkGenerationLog {
  ts: number;
  assetType: BulkAssetType;
  assetId: string;
  slot: PromptSlot;
  phase: BulkItemPhase | 'plan';
  status: 'skipped' | 'success' | 'error';
  message: string;
}

interface BulkGenerationState {
  projectId: string | null;
  phase: BulkPhase;
  running: boolean;
  cancelRequested: boolean;
  total: number;
  queued: number;
  skipped: number;
  completed: number;
  failed: number;
  currentIndex: number;
  currentAssetId: string | null;
  currentAssetLabel: string | null;
  currentItemPhase: BulkItemPhase | null;
  startedAt: number | null;
  finishedAt: number | null;
  message: string;
  logs: BulkGenerationLog[];
  lastOptions: BulkStartOptions | null;
  start: (
    projectId: string,
    content: PgcSeriesContent,
    options: BulkStartOptions,
    context?: BulkStartContext,
  ) => Promise<void>;
  cancel: () => void;
  reset: () => void;
}

const MAX_LOGS = 120;
const POLL_INTERVAL_MS = 2500;

function trimPrompt(prompt: string | undefined): string {
  return typeof prompt === 'string' ? prompt.trim() : '';
}

function makeCardFallbackPrompt(card: Card): string {
  return `Narrative event illustration for "${card.text}". Focus on one decisive moment, grounded social reality, expressive character acting, clean readable composition, no UI text.`;
}

function makeEndingFallbackPrompt(ending: Ending): string {
  return `Ending illustration for "${ending.title}" (${ending.type}). Convey final emotional aftermath of the story with strong narrative clarity, no UI text.`;
}

function makeRoleAvatarFallbackPrompt(role: Role): string {
  return `Character avatar portrait for "${role.name}". Keep strong identity, clean silhouette, no scene background, no UI text.`;
}

function makeRoleBackgroundFallbackPrompt(role: Role): string {
  return `Character-free narrative background for "${role.name}". Keep world tone, readable depth, no people, no UI text.`;
}

function appendLog(logs: BulkGenerationLog[], next: BulkGenerationLog): BulkGenerationLog[] {
  const merged = [next, ...logs];
  return merged.slice(0, MAX_LOGS);
}

function hasActiveMappedSlot(projectId: string, assetId: string, slot: PromptSlot): boolean {
  const mapped = getAssetMap(projectId, assetId, slot);
  if (!mapped) return false;
  return mapped.source === 'generated' || mapped.source === 'final' || mapped.source === 'local';
}

function targetLabel(target: BulkTarget): string {
  switch (target) {
    case 'roles':
      return '角色(Avatar/Background)';
    case 'cards':
      return '卡牌';
    case 'endings':
      return '结局';
    case 'stats':
      return '四维图标';
    case 'platform_resources':
      return '平台资源';
  }
}

function targetPseudoAssetType(target: BulkTarget): BulkAssetType {
  switch (target) {
    case 'roles':
      return 'role';
    case 'cards':
      return 'card';
    case 'endings':
      return 'ending';
    case 'stats':
      return 'stat';
    case 'platform_resources':
      return 'platform_resource';
  }
}

function targetPlanSlot(target: BulkTarget): PromptSlot {
  return target === 'roles' ? 'avatar' : 'image';
}

function inferImageMimeFromBase64(base64: string): string {
  const head = String(base64 || '').slice(0, 24);
  if (head.startsWith('iVBOR')) return 'image/png';
  if (head.startsWith('/9j/')) return 'image/jpeg';
  if (head.startsWith('UklGR')) return 'image/webp';
  return 'image/png';
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

async function persistGeneratedImages(input: {
  projectId: string;
  assetId: string;
  slot: PromptSlot;
  promptVersion: number;
  imageModel: string;
  images: Array<{ base64: string; mimeType?: string }>;
  scope?: 'project' | 'platform';
  resourceGroup?: string;
  resourceId?: string;
}): Promise<{ savedCount: number; firstRelativePath?: string }> {
  const {
    projectId,
    assetId,
    slot,
    promptVersion,
    imageModel,
    images,
    scope,
    resourceGroup,
    resourceId,
  } = input;
  if (!images.length) return { savedCount: 0 };

  const nextIdx = await getNextImageIndex(projectId, assetId, slot, promptVersion);
  let firstMapped: {
    imageBase64: string;
    mimeType: string;
    generatedPath?: string;
    generatedAbsolutePath?: string;
    imageIndex: number;
  } | null = null;

  for (let i = 0; i < images.length; i += 1) {
    const image = images[i];
    const imageBase64 = image.base64;
    const mimeType = image.mimeType || inferImageMimeFromBase64(imageBase64);
    const imageIndex = nextIdx + i;

    let originalPath: string | undefined;
    let originalAbsolutePath: string | undefined;
    try {
      const saved = await saveGeneratedOriginalToDisk({
        projectId,
        assetId,
        slot,
        promptVersion,
        imageIndex,
        base64: imageBase64,
        mimeType,
        scope,
        resourceGroup,
        resourceId,
      });
      originalPath = saved.relativePath;
      originalAbsolutePath = saved.absolutePath;
    } catch (error) {
      // Keep image history even if write-to-disk failed.
      originalPath = undefined;
      originalAbsolutePath = undefined;
    }

    const record: ImageVersion = {
      promptVersion,
      imageIndex,
      imageBase64,
      thumbnailBase64: imageBase64,
      model: imageModel || 'gemini-batch',
      timestamp: Date.now(),
      mimeType,
      originalPath,
      originalAbsolutePath,
    };

    await saveImageVersion(projectId, assetId, slot, record);

    if (i === 0) {
      firstMapped = {
        imageBase64,
        mimeType,
        generatedPath: originalPath,
        generatedAbsolutePath: originalAbsolutePath,
        imageIndex,
      };
    }
  }

  if (firstMapped) {
    setGeneratedAssetMap({
      projectId,
      assetId,
      slot,
      promptVersion,
      imageIndex: firstMapped.imageIndex,
      imageBase64: firstMapped.imageBase64,
      mimeType: firstMapped.mimeType,
      generatedPath: firstMapped.generatedPath,
      generatedAbsolutePath: firstMapped.generatedAbsolutePath,
    });
  }

  return {
    savedCount: images.length,
    firstRelativePath: firstMapped?.generatedPath,
  };
}

async function syncPlatformManifestResourcePath(
  resourceId: string,
  relativePath?: string,
  group = 'lounge',
): Promise<void> {
  const safeResourceId = String(resourceId || '').trim();
  const safePath = String(relativePath || '').trim();
  const safeGroup = String(group || 'lounge').trim() || 'lounge';
  if (!safeResourceId || !safePath) return;
  if (!safePath.startsWith('/Assets/')) return;
  await patchPlatformResource({
    group: safeGroup,
    resourceId: safeResourceId,
    patch: {
      currentAssetPath: safePath,
      status: 'active',
    },
  });
}

async function buildBulkTasks(
  projectId: string,
  content: PgcSeriesContent,
  options: BulkStartOptions,
  context?: BulkStartContext,
): Promise<{ tasks: BulkTask[]; skipped: number }> {
  const tasks: BulkTask[] = [];
  let skipped = 0;
  const statLabels = getPromptStatLabels(content.bundle.ruleset);

  const shouldSkipBySelection = (assetId: string, slot: PromptSlot): boolean => {
    if (options.selection === 'all') return false;
    return hasActiveMappedSlot(projectId, assetId, slot);
  };

  if (options.target === 'roles') {
    const roles = content.bundle.roles ?? [];
    for (const role of roles) {
      const roleSummary = buildRoleStatContextSummary(role, statLabels);
      const roleTasks: Array<BulkTask> = [
        {
          assetType: 'role',
          assetId: role.id,
          slot: 'avatar',
          label: `${role.name} · avatar`,
          originalPrompt: trimPrompt(role.avatar_prompt) || makeRoleAvatarFallbackPrompt(role),
          context: {
            assetType: 'role',
            assetTitle: role.name,
            assetNarrative: role.description,
            statLabels,
            statContextSummary: roleSummary,
          },
        },
        {
          assetType: 'role',
          assetId: role.id,
          slot: 'background',
          label: `${role.name} · background`,
          originalPrompt:
            trimPrompt(role.background_prompt) || makeRoleBackgroundFallbackPrompt(role),
          context: {
            assetType: 'role',
            assetTitle: role.name,
            assetNarrative: role.description,
            statLabels,
            statContextSummary: roleSummary,
          },
        },
      ];

      roleTasks.forEach((task) => {
        if (shouldSkipBySelection(task.assetId, task.slot)) {
          skipped += 1;
          return;
        }
        tasks.push(task);
      });
    }
  }

  if (options.target === 'cards') {
    const cards = content.bundle.cards ?? [];
    for (const card of cards) {
      if (shouldSkipBySelection(card.id, 'image')) {
        skipped += 1;
        continue;
      }
      tasks.push({
        assetType: 'card',
        assetId: card.id,
        slot: 'image',
        label: card.text,
        originalPrompt: trimPrompt(card.image_prompt) || makeCardFallbackPrompt(card),
        context: {
          assetType: 'card',
          assetCategory: card.category,
          assetTitle: card.id,
          assetNarrative: card.text,
          leftChoiceText: card.left?.text,
          rightChoiceText: card.right?.text,
          statLabels,
          statContextSummary: buildCardStatContextSummary(card, statLabels),
        },
      });
    }
  }

  if (options.target === 'endings') {
    const endings = content.bundle.endings ?? [];
    for (const ending of endings) {
      if (shouldSkipBySelection(ending.id, 'image')) {
        skipped += 1;
        continue;
      }
      tasks.push({
        assetType: 'ending',
        assetId: ending.id,
        slot: 'image',
        label: ending.title,
        originalPrompt: trimPrompt(ending.image_prompt) || makeEndingFallbackPrompt(ending),
        context: {
          assetType: 'ending',
          endingType: ending.type,
          assetTitle: ending.title,
          assetNarrative: ending.text,
          statLabels,
          statContextSummary: buildEndingStatContextSummary(ending, statLabels),
        },
      });
    }
  }

  if (options.target === 'stats') {
    const stats = buildStatAssets(content.bundle.ruleset);
    for (const stat of stats) {
      if (shouldSkipBySelection(stat.id, 'image')) {
        skipped += 1;
        continue;
      }
      tasks.push({
        assetType: 'stat',
        assetId: stat.id,
        slot: 'image',
        label: `${stat.label} (${stat.key})`,
        originalPrompt: trimPrompt(stat.originalPrompt),
        context: {
          assetType: 'stat',
          statKey: stat.key,
          assetCategory: stat.key,
          assetTitle: stat.label,
          assetNarrative: stat.description,
          statLabels,
          statContextSummary: `${stat.label} 图标语义：${stat.description}`,
        },
      });
    }
  }

  if (options.target === 'platform_resources') {
    const resources = Array.isArray(context?.platformResources) ? context?.platformResources : [];
    for (const resource of resources) {
      const resourceId = String(resource.resourceId || resource.id || '').trim();
      if (!resourceId) continue;
      if (shouldSkipBySelection(resourceId, 'image')) {
        skipped += 1;
        continue;
      }
      const title =
        resource.displayName?.['zh-CN'] ||
        resource.displayName?.['en-US'] ||
        resource.localeText?.['zh-CN'] ||
        resource.localeText?.['en-US'] ||
        resourceId;
      const narrativeParts = [
        resource.displayName?.['en-US'] || resource.localeText?.['en-US'] || '',
        resource.displayName?.['zh-CN'] || resource.localeText?.['zh-CN'] || '',
        resource.slot || '',
        resource.status || '',
      ].filter(Boolean);
      tasks.push({
        assetType: 'platform_resource',
        assetId: resourceId,
        resourceGroup: String(resource.group || 'lounge').trim() || 'lounge',
        slot: 'image',
        label: title,
        originalPrompt:
          trimPrompt(resource.generation?.promptTemplate || resource.promptTemplate) ||
          `Platform UI asset for lounge module: ${title}. Clear silhouette, high readability, production-ready.`,
        context: {
          assetType: 'card',
          assetCategory: `platform_resource_${resource.slot || 'generic'}`,
          assetTitle: title,
          assetNarrative: narrativeParts.join(' | '),
          statLabels,
          statContextSummary: `Platform resource ${resourceId} (${resource.slot || 'generic'})`,
        },
      });
    }
  }

  return { tasks, skipped };
}

function formatOptionsLabel(options: BulkStartOptions): string {
  const target = targetLabel(options.target);
  const selection = options.selection === 'all' ? '全部重生成' : '仅未激活';
  const mode = options.mode === 'batch' ? 'Batch模式' : '在线模式';
  return `${target} / ${selection} / ${mode}`;
}

export const useBulkGenerationStore = create<BulkGenerationState>((set, get) => ({
  projectId: null,
  phase: 'idle',
  running: false,
  cancelRequested: false,
  total: 0,
  queued: 0,
  skipped: 0,
  completed: 0,
  failed: 0,
  currentIndex: 0,
  currentAssetId: null,
  currentAssetLabel: null,
  currentItemPhase: null,
  startedAt: null,
  finishedAt: null,
  message: '',
  logs: [],
  lastOptions: null,

  start: async (projectId, content, options, context) => {
    if (get().running) return;

    const isPlatformTarget = options.target === 'platform_resources';
    const gameStyle = isPlatformTarget
      ? 'platform_resource'
      : resolveProjectGameStyle(projectId, content.bundle.ruleset);
    const themeId = isPlatformTarget
      ? 'lounge'
      : content.defaultThemeId || content.bundle.ruleset?.default_theme_id || 'default';
    const optionsLabel = formatOptionsLabel(options);

    set({
      projectId,
      phase: 'planning',
      running: true,
      cancelRequested: false,
      total: 0,
      queued: 0,
      skipped: 0,
      completed: 0,
      failed: 0,
      currentIndex: 0,
      currentAssetId: null,
      currentAssetLabel: null,
      currentItemPhase: null,
      startedAt: Date.now(),
      finishedAt: null,
      message: `正在扫描 ${optionsLabel}...`,
      logs: [],
      lastOptions: options,
    });

    try {
      const { tasks, skipped } = await buildBulkTasks(projectId, content, options, context);
      if (tasks.length === 0) {
        set((state) => ({
          ...state,
          phase: 'completed',
          running: false,
          queued: 0,
          total: skipped,
          skipped,
          message: `无需生成：已跳过 ${skipped} 项。`,
          finishedAt: Date.now(),
          logs: appendLog(state.logs, {
            ts: Date.now(),
            assetType: targetPseudoAssetType(options.target),
            assetId: '-',
            slot: targetPlanSlot(options.target),
            phase: 'plan',
            status: 'skipped',
            message: `[${optionsLabel}] 扫描完成，0 项待生成，${skipped} 项被跳过。`,
          }),
        }));
        return;
      }

      set((state) => ({
        ...state,
        phase: 'running',
        total: tasks.length + skipped,
        queued: tasks.length,
        skipped,
        message: `待生成 ${tasks.length} 项，已跳过 ${skipped} 项。`,
        logs: appendLog(state.logs, {
          ts: Date.now(),
          assetType: targetPseudoAssetType(options.target),
          assetId: '-',
          slot: targetPlanSlot(options.target),
          phase: 'plan',
          status: 'success',
          message: `[${optionsLabel}] 扫描完成：待生成 ${tasks.length} 项，跳过 ${skipped} 项。`,
        }),
      }));

      const generationState = useGenerationStore.getState();
      const preparedBatchItems: Array<{
        task: BulkTask;
        promptVersion: number;
        enhancedPrompt: string;
        negativePrompt?: string;
      }> = [];

      for (let i = 0; i < tasks.length; i += 1) {
        if (get().cancelRequested) {
          set((state) => ({
            ...state,
            phase: 'cancelled',
            running: false,
            message: '批量任务已取消。',
            currentAssetId: null,
            currentAssetLabel: null,
            currentItemPhase: null,
            finishedAt: Date.now(),
          }));
          return;
        }

        const task = tasks[i];
        set((state) => ({
          ...state,
          currentIndex: i + 1,
          currentAssetId: task.assetId,
          currentAssetLabel: task.label,
          currentItemPhase: 'prompt',
          message: `(${i + 1}/${tasks.length}) 生成提示词：${task.assetId}`,
        }));

        await generationState.generatePrompt(
          projectId,
          task.assetId,
          task.slot,
          task.originalPrompt,
          gameStyle,
          themeId,
          task.context,
        );

        const afterPrompt = useGenerationStore
          .getState()
          .getSlot(projectId, task.assetId, task.slot);
        const promptVersion = afterPrompt.activePromptVersion;
        const activePrompt = afterPrompt.promptVersions.find((pv) => pv.version === promptVersion);

        if (afterPrompt.promptStatus === 'error' || promptVersion <= 0 || !activePrompt) {
          set((state) => ({
            ...state,
            failed: state.failed + 1,
            logs: appendLog(state.logs, {
              ts: Date.now(),
              assetType: task.assetType,
              assetId: task.assetId,
              slot: task.slot,
              phase: 'prompt',
              status: 'error',
              message: afterPrompt.error || '提示词生成失败',
            }),
          }));
          continue;
        }

        if (get().cancelRequested) {
          set((state) => ({
            ...state,
            phase: 'cancelled',
            running: false,
            message: '批量任务已取消。',
            currentAssetId: null,
            currentAssetLabel: null,
            currentItemPhase: null,
            finishedAt: Date.now(),
          }));
          return;
        }

        set((state) => ({
          ...state,
          currentItemPhase: options.mode === 'online' ? 'image' : 'prompt',
          message:
            options.mode === 'online'
              ? `(${i + 1}/${tasks.length}) 生成图片：${task.assetId}`
              : `(${i + 1}/${tasks.length}) 已准备 Batch 请求：${task.assetId}`,
        }));

        if (options.mode === 'online') {
          const persistOptions =
            task.assetType === 'platform_resource'
              ? {
                  scope: 'platform' as const,
                  resourceGroup: task.resourceGroup || 'lounge',
                  resourceId: task.assetId,
                }
              : undefined;
          await generationState.generateImage(projectId, task.assetId, task.slot, persistOptions);
          const afterImage = useGenerationStore
            .getState()
            .getSlot(projectId, task.assetId, task.slot);
          if (afterImage.imageStatus === 'error' || afterImage.imageVersions.length === 0) {
            set((state) => ({
              ...state,
              failed: state.failed + 1,
              logs: appendLog(state.logs, {
                ts: Date.now(),
                assetType: task.assetType,
                assetId: task.assetId,
                slot: task.slot,
                phase: 'image',
                status: 'error',
                message: afterImage.error || '图片生成失败',
              }),
            }));
            continue;
          }

          set((state) => ({
            ...state,
            completed: state.completed + 1,
            logs: appendLog(state.logs, {
              ts: Date.now(),
              assetType: task.assetType,
              assetId: task.assetId,
              slot: task.slot,
              phase: 'image',
              status: 'success',
              message: `在线完成 v${afterImage.activePromptVersion}（${afterImage.imageVersions.length} 张）`,
            }),
          }));
          if (task.assetType === 'platform_resource') {
            try {
              const mapped = getAssetMap(projectId, task.assetId, task.slot);
              const pathToSync = mapped?.finalPath || mapped?.generatedPath;
              await syncPlatformManifestResourcePath(
                task.assetId,
                pathToSync,
                task.resourceGroup || 'lounge',
              );
            } catch (error) {
              console.warn('[bulkGeneration] failed to sync platform resource path:', error);
            }
          }
          continue;
        }

        preparedBatchItems.push({
          task,
          promptVersion,
          enhancedPrompt: activePrompt.enhancedPrompt,
          negativePrompt: activePrompt.negativePrompt,
        });
      }

      if (options.mode === 'batch' && preparedBatchItems.length > 0) {
        try {
          const modelSettings = getProjectModelSettings(projectId);
          const batchModel = String(modelSettings.image.model || '')
            .trim()
            .toLowerCase();
          if (
            !(
              batchModel === 'gemini-2.5-flash-image' || batchModel === 'gemini-3-pro-image-preview'
            )
          ) {
            throw new Error(
              'Batch 模式当前仅支持 Gemini 原生生图模型（gemini-2.5-flash-image / gemini-3-pro-image-preview）。请切换在线模式，或改用 Gemini 原生模型。',
            );
          }
          set((state) => ({
            ...state,
            currentItemPhase: 'image',
            currentAssetId: null,
            currentAssetLabel: null,
            message: `正在提交 Batch 作业（${preparedBatchItems.length} requests）...`,
          }));

          const created = await createBatchImageJob({
            projectId,
            model: modelSettings.image.model,
            requests: preparedBatchItems.map((item) => ({
              assetId: item.task.assetId,
              slot: item.task.slot,
              promptVersion: item.promptVersion,
              imageIndex: 1,
              prompt: item.enhancedPrompt,
              negativePrompt: item.negativePrompt,
              aspectRatio: modelSettings.image.aspectRatio,
              imageSize: modelSettings.image.imageSize,
              personGeneration: modelSettings.image.personGeneration,
            })),
          });

          let latest = created;
          while (true) {
            if (get().cancelRequested) {
              await cancelBatchImageJob(projectId, created.jobId).catch(() => undefined);
              set((state) => ({
                ...state,
                phase: 'cancelled',
                running: false,
                message: `已取消 Batch 作业 ${created.jobId}`,
                currentAssetId: null,
                currentAssetLabel: null,
                currentItemPhase: null,
                finishedAt: Date.now(),
              }));
              return;
            }

            latest = await getBatchImageJobStatus(projectId, created.jobId);
            const remoteState = latest.remote?.state || latest.status;
            set((state) => ({
              ...state,
              message: `Batch 状态：${remoteState}（job: ${created.jobId}）`,
            }));

            if (latest.status !== 'running') break;
            await sleep(POLL_INTERVAL_MS);
          }

          if (latest.status !== 'succeeded') {
            set((state) => {
              let nextLogs = state.logs;
              preparedBatchItems.forEach((item) => {
                nextLogs = appendLog(nextLogs, {
                  ts: Date.now(),
                  assetType: item.task.assetType,
                  assetId: item.task.assetId,
                  slot: item.task.slot,
                  phase: 'image',
                  status: 'error',
                  message: latest.error || `Batch ${latest.status}`,
                });
              });
              return {
                ...state,
                failed: state.failed + preparedBatchItems.length,
                logs: nextLogs,
              };
            });
          } else {
            const resultsQueue = Array.isArray(latest.output?.requestResults)
              ? [...latest.output.requestResults]
              : [];

            const takeResultFor = (assetId: string, slot: PromptSlot, promptVersion: number) => {
              const idx = resultsQueue.findIndex(
                (item) =>
                  item.assetId === assetId &&
                  item.slot === slot &&
                  Number(item.promptVersion) === Number(promptVersion),
              );
              if (idx < 0) return null;
              const [found] = resultsQueue.splice(idx, 1);
              return found;
            };

            for (let i = 0; i < preparedBatchItems.length; i += 1) {
              const prepared = preparedBatchItems[i];
              const result = takeResultFor(
                prepared.task.assetId,
                prepared.task.slot,
                prepared.promptVersion,
              );
              if (
                !result ||
                result.status !== 'success' ||
                !Array.isArray(result.images) ||
                result.images.length === 0
              ) {
                set((state) => ({
                  ...state,
                  failed: state.failed + 1,
                  logs: appendLog(state.logs, {
                    ts: Date.now(),
                    assetType: prepared.task.assetType,
                    assetId: prepared.task.assetId,
                    slot: prepared.task.slot,
                    phase: 'image',
                    status: 'error',
                    message: result?.errors?.[0] || 'Batch 返回为空或失败',
                  }),
                }));
                continue;
              }

              const persisted = await persistGeneratedImages({
                projectId,
                assetId: prepared.task.assetId,
                slot: prepared.task.slot,
                promptVersion: prepared.promptVersion,
                imageModel: modelSettings.image.model,
                images: result.images,
                scope: prepared.task.assetType === 'platform_resource' ? 'platform' : undefined,
                resourceGroup:
                  prepared.task.assetType === 'platform_resource'
                    ? prepared.task.resourceGroup || 'lounge'
                    : undefined,
                resourceId:
                  prepared.task.assetType === 'platform_resource'
                    ? prepared.task.assetId
                    : undefined,
              });
              if (prepared.task.assetType === 'platform_resource') {
                try {
                  await syncPlatformManifestResourcePath(
                    prepared.task.assetId,
                    persisted.firstRelativePath,
                    prepared.task.resourceGroup || 'lounge',
                  );
                } catch (error) {
                  console.warn('[bulkGeneration] failed to sync platform resource path:', error);
                }
              }

              await generationState.loadSlot(projectId, prepared.task.assetId, prepared.task.slot);
              set((state) => ({
                ...state,
                completed: state.completed + 1,
                logs: appendLog(state.logs, {
                  ts: Date.now(),
                  assetType: prepared.task.assetType,
                  assetId: prepared.task.assetId,
                  slot: prepared.task.slot,
                  phase: 'image',
                  status: 'success',
                  message: `Batch 完成 v${prepared.promptVersion}（保存 ${persisted.savedCount} 张）`,
                }),
              }));
            }
          }
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          set((state) => {
            let nextLogs = state.logs;
            preparedBatchItems.forEach((item) => {
              nextLogs = appendLog(nextLogs, {
                ts: Date.now(),
                assetType: item.task.assetType,
                assetId: item.task.assetId,
                slot: item.task.slot,
                phase: 'image',
                status: 'error',
                message,
              });
            });
            return {
              ...state,
              failed: state.failed + preparedBatchItems.length,
              logs: nextLogs,
            };
          });
        }
      }

      set((state) => ({
        ...state,
        running: false,
        phase: 'completed',
        currentAssetId: null,
        currentAssetLabel: null,
        currentItemPhase: null,
        finishedAt: Date.now(),
        message: `批量完成：成功 ${state.completed}，失败 ${state.failed}，跳过 ${state.skipped}。`,
      }));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      set((state) => ({
        ...state,
        running: false,
        phase: 'error',
        finishedAt: Date.now(),
        currentAssetId: null,
        currentAssetLabel: null,
        currentItemPhase: null,
        message: `批量任务异常：${message}`,
        logs: appendLog(state.logs, {
          ts: Date.now(),
          assetType: targetPseudoAssetType(options.target),
          assetId: '-',
          slot: targetPlanSlot(options.target),
          phase: 'plan',
          status: 'error',
          message,
        }),
      }));
    }
  },

  cancel: () => {
    if (!get().running) return;
    set({ cancelRequested: true, message: '正在请求取消，等待当前任务完成...' });
  },

  reset: () => {
    if (get().running) return;
    set({
      projectId: null,
      phase: 'idle',
      cancelRequested: false,
      total: 0,
      queued: 0,
      skipped: 0,
      completed: 0,
      failed: 0,
      currentIndex: 0,
      currentAssetId: null,
      currentAssetLabel: null,
      currentItemPhase: null,
      startedAt: null,
      finishedAt: null,
      message: '',
      logs: [],
      lastOptions: null,
    });
  },
}));
