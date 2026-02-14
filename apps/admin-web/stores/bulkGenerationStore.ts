import { create } from 'zustand';
import type { Card, Ending } from '@/domain/engine/gameTypes';
import type { PgcSeriesContent } from '@/core/pgcContent';
import { getAssetMap, setGeneratedAssetMap } from '@/core/assetMap';
import { useGenerationStore } from './generationStore';
import {
  getNextImageIndex,
  saveImageVersion,
} from '../services/adminStorage';
import {
  cancelBatchImageJob,
  createBatchImageJob,
  getBatchImageJobStatus,
  saveGeneratedOriginalToDisk,
} from '../services/adminPublishApi';
import { getProjectModelSettings } from '../services/modelSettings';
import type { ImageVersion } from '../types';
import {
  buildCardStatContextSummary,
  buildEndingStatContextSummary,
  getPromptStatLabels,
} from '../services/statPromptContext';

type StoryAssetType = 'card' | 'ending';
export type BulkTarget = 'cards' | 'endings';
export type BulkSelectionMode = 'all' | 'inactive';
export type BulkRunMode = 'online' | 'batch';

type BulkPhase = 'idle' | 'planning' | 'running' | 'completed' | 'cancelled' | 'error';
type BulkItemPhase = 'prompt' | 'image';

interface BulkStartOptions {
  target: BulkTarget;
  selection: BulkSelectionMode;
  mode: BulkRunMode;
}

type BulkTask = {
  assetType: StoryAssetType;
  assetId: string;
  label: string;
  originalPrompt: string;
  context: {
    assetType: 'card' | 'ending';
    assetCategory?: string;
    endingType?: string;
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
  assetType: StoryAssetType;
  assetId: string;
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
  start: (projectId: string, content: PgcSeriesContent, options: BulkStartOptions) => Promise<void>;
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

function appendLog(logs: BulkGenerationLog[], next: BulkGenerationLog): BulkGenerationLog[] {
  const merged = [next, ...logs];
  return merged.slice(0, MAX_LOGS);
}

function hasActiveMappedImage(projectId: string, assetId: string): boolean {
  const mapped = getAssetMap(projectId, assetId, 'image');
  if (!mapped) return false;
  return mapped.source === 'generated' || mapped.source === 'final' || mapped.source === 'local';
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
  promptVersion: number;
  images: Array<{ base64: string; mimeType?: string }>;
}): Promise<{ savedCount: number }> {
  const { projectId, assetId, promptVersion, images } = input;
  if (!images.length) return { savedCount: 0 };

  const nextIdx = await getNextImageIndex(projectId, assetId, 'image', promptVersion);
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
        slot: 'image',
        promptVersion,
        imageIndex,
        base64: imageBase64,
        mimeType,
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
      model: 'gemini-batch',
      timestamp: Date.now(),
      mimeType,
      originalPath,
      originalAbsolutePath,
    };

    await saveImageVersion(projectId, assetId, 'image', record);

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
      slot: 'image',
      promptVersion,
      imageIndex: firstMapped.imageIndex,
      imageBase64: firstMapped.imageBase64,
      mimeType: firstMapped.mimeType,
      generatedPath: firstMapped.generatedPath,
      generatedAbsolutePath: firstMapped.generatedAbsolutePath,
    });
  }

  return { savedCount: images.length };
}

async function buildStoryTasks(
  projectId: string,
  content: PgcSeriesContent,
  options: BulkStartOptions
): Promise<{ tasks: BulkTask[]; skipped: number }> {
  const tasks: BulkTask[] = [];
  let skipped = 0;
  const statLabels = getPromptStatLabels(content.bundle.ruleset);

  const shouldSkipBySelection = (assetId: string): boolean => {
    if (options.selection === 'all') return false;
    return hasActiveMappedImage(projectId, assetId);
  };

  if (options.target === 'cards') {
    const cards = content.bundle.cards ?? [];
    for (const card of cards) {
      if (shouldSkipBySelection(card.id)) {
        skipped += 1;
        continue;
      }
      tasks.push({
        assetType: 'card',
        assetId: card.id,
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
      if (shouldSkipBySelection(ending.id)) {
        skipped += 1;
        continue;
      }
      tasks.push({
        assetType: 'ending',
        assetId: ending.id,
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

  return { tasks, skipped };
}

function formatOptionsLabel(options: BulkStartOptions): string {
  const target = options.target === 'cards' ? '卡牌' : '结局';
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

  start: async (projectId, content, options) => {
    if (get().running) return;

    const gameStyle = content.bundle.ruleset?.title || projectId;
    const themeId = content.defaultThemeId || content.bundle.ruleset?.default_theme_id || 'default';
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
      const { tasks, skipped } = await buildStoryTasks(projectId, content, options);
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
            assetType: options.target === 'cards' ? 'card' : 'ending',
            assetId: '-',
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
          assetType: options.target === 'cards' ? 'card' : 'ending',
          assetId: '-',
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
          'image',
          task.originalPrompt,
          gameStyle,
          themeId,
          task.context
        );

        const afterPrompt = useGenerationStore.getState().getSlot(projectId, task.assetId, 'image');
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
          message: options.mode === 'online'
            ? `(${i + 1}/${tasks.length}) 生成图片：${task.assetId}`
            : `(${i + 1}/${tasks.length}) 已准备 Batch 请求：${task.assetId}`,
        }));

        if (options.mode === 'online') {
          await generationState.generateImage(projectId, task.assetId, 'image');
          const afterImage = useGenerationStore.getState().getSlot(projectId, task.assetId, 'image');
          if (afterImage.imageStatus === 'error' || afterImage.imageVersions.length === 0) {
            set((state) => ({
              ...state,
              failed: state.failed + 1,
              logs: appendLog(state.logs, {
                ts: Date.now(),
                assetType: task.assetType,
                assetId: task.assetId,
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
              phase: 'image',
              status: 'success',
              message: `在线完成 v${afterImage.activePromptVersion}（${afterImage.imageVersions.length} 张）`,
            }),
          }));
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
              slot: 'image',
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

            const takeResultFor = (assetId: string, promptVersion: number) => {
              const idx = resultsQueue.findIndex((item) => (
                item.assetId === assetId && Number(item.promptVersion) === Number(promptVersion)
              ));
              if (idx < 0) return null;
              const [found] = resultsQueue.splice(idx, 1);
              return found;
            };

            for (let i = 0; i < preparedBatchItems.length; i += 1) {
              const prepared = preparedBatchItems[i];
              const result = takeResultFor(prepared.task.assetId, prepared.promptVersion);
              if (!result || result.status !== 'success' || !Array.isArray(result.images) || result.images.length === 0) {
                set((state) => ({
                  ...state,
                  failed: state.failed + 1,
                  logs: appendLog(state.logs, {
                    ts: Date.now(),
                    assetType: prepared.task.assetType,
                    assetId: prepared.task.assetId,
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
                promptVersion: prepared.promptVersion,
                images: result.images,
              });

              await generationState.loadSlot(projectId, prepared.task.assetId, 'image');
              set((state) => ({
                ...state,
                completed: state.completed + 1,
                logs: appendLog(state.logs, {
                  ts: Date.now(),
                  assetType: prepared.task.assetType,
                  assetId: prepared.task.assetId,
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
          assetType: options.target === 'cards' ? 'card' : 'ending',
          assetId: '-',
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
