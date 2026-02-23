import { create } from 'zustand';
import type { PromptVersion, ImageVersion, GenerationStatus, PromptSlot } from '../types';
import type { StatKey } from '@/domain/engine/gameTypes';
import * as storage from '../services/adminStorage';
import * as aiService from '../services/adminAIService';
import { getProjectModelSettings } from '../services/modelSettings';
import { recordGenerationMetric } from '../services/adminMetrics';
import { setGeneratedAssetMap } from '@/core/assetMap';
import { composePromptLocally, LOCAL_PROMPT_COMPOSER_MODEL } from '../services/localPromptComposer';
import { saveGeneratedOriginalToDisk } from '../services/adminPublishApi';

// ============================================================================
// Per-slot state
// ============================================================================

interface SlotState {
  promptVersions: PromptVersion[];
  activePromptVersion: number; // 0 = none
  imageVersions: ImageVersion[]; // images for activePromptVersion
  promptStatus: GenerationStatus;
  imageStatus: GenerationStatus;
  error: string | null;
}

const emptySlot: SlotState = {
  promptVersions: [],
  activePromptVersion: 0,
  imageVersions: [],
  promptStatus: 'idle',
  imageStatus: 'idle',
  error: null,
};

function getSlotDefaultAspectRatio(slot: PromptSlot): string {
  if (slot === 'avatar' || slot === 'portrait') return '3:4';
  if (slot === 'background') return '9:16';
  return '1:1';
}

function inferImageMimeFromBase64(base64: string): string {
  const head = String(base64 || '').slice(0, 24);
  if (head.startsWith('iVBOR')) return 'image/png';
  if (head.startsWith('/9j/')) return 'image/jpeg';
  if (head.startsWith('UklGR')) return 'image/webp';
  return 'image/png';
}

// ============================================================================
// Store
// ============================================================================

type SlotKey = string; // "projectId:assetId:slot"

function makeKey(projectId: string, assetId: string, slot: PromptSlot): SlotKey {
  return `${projectId}:${assetId}:${slot}`;
}

export interface PromptGenerationContext {
  assetType?: 'role' | 'card' | 'ending' | 'stat';
  assetCategory?: string;
  endingType?: string;
  statKey?: StatKey;
  assetTitle?: string;
  assetNarrative?: string;
  leftChoiceText?: string;
  rightChoiceText?: string;
  statLabels?: Partial<Record<StatKey, string>>;
  statContextSummary?: string;
}

interface GenerationState {
  slots: Record<SlotKey, SlotState>;

  // Load persisted versions for a slot
  loadSlot: (projectId: string, assetId: string, slot: PromptSlot) => Promise<void>;

  // Generate enhanced prompt
  generatePrompt: (
    projectId: string,
    assetId: string,
    slot: PromptSlot,
    originalPrompt: string,
    gameStyle: string,
    themeId: string,
    context?: PromptGenerationContext
  ) => Promise<void>;

  // Update enhanced prompt text (manual edit)
  updateEnhancedPrompt: (
    projectId: string,
    assetId: string,
    slot: PromptSlot,
    version: number,
    text: string
  ) => Promise<void>;

  // Generate image from current prompt version
  generateImage: (
    projectId: string,
    assetId: string,
    slot: PromptSlot,
    persistOptions?: {
      scope?: 'project' | 'platform';
      resourceGroup?: string;
      resourceId?: string;
    }
  ) => Promise<void>;

  // Select a prompt version to view its images
  setActivePromptVersion: (
    projectId: string,
    assetId: string,
    slot: PromptSlot,
    version: number
  ) => Promise<void>;

  getSlot: (projectId: string, assetId: string, slot: PromptSlot) => SlotState;
}

function buildPromptContextForTextModel(
  originalPrompt: string,
  context?: PromptGenerationContext
): string {
  const lines: string[] = [];
  const prompt = String(originalPrompt || '').trim();
  if (prompt) lines.push(`Original Prompt: ${prompt}`);
  if (context?.assetType) lines.push(`Asset Type: ${context.assetType}`);
  if (context?.assetCategory) lines.push(`Asset Category: ${context.assetCategory}`);
  if (context?.endingType) lines.push(`Ending Type: ${context.endingType}`);
  if (context?.statKey) lines.push(`Stat Key: ${context.statKey}`);
  if (context?.assetTitle) lines.push(`Asset Title: ${context.assetTitle}`);
  if (context?.assetNarrative) lines.push(`Asset Narrative: ${context.assetNarrative}`);
  if (context?.leftChoiceText) lines.push(`Left Choice: ${context.leftChoiceText}`);
  if (context?.rightChoiceText) lines.push(`Right Choice: ${context.rightChoiceText}`);
  if (context?.statContextSummary) lines.push(`Stat Context: ${context.statContextSummary}`);
  const statLabels = context?.statLabels ? Object.entries(context.statLabels) : [];
  if (statLabels.length > 0) {
    lines.push(`Stat Labels: ${statLabels.map(([k, v]) => `${k}=${v}`).join(', ')}`);
  }
  return lines.join('\n');
}

export const useGenerationStore = create<GenerationState>((set, get) => ({
  slots: {},

  getSlot: (projectId, assetId, slot) => {
    const key = makeKey(projectId, assetId, slot);
    return get().slots[key] ?? emptySlot;
  },

  loadSlot: async (projectId, assetId, slot) => {
    const key = makeKey(projectId, assetId, slot);
    const promptVersions = await storage.getPromptVersions(projectId, assetId, slot);
    const latest = promptVersions.length > 0 ? promptVersions[promptVersions.length - 1].version : 0;
    const imageVersions = latest > 0
      ? await storage.getImageVersions(projectId, assetId, slot, latest)
      : [];

    set((s) => ({
      slots: {
        ...s.slots,
        [key]: {
          ...emptySlot,
          promptVersions,
          activePromptVersion: latest,
          imageVersions,
        },
      },
    }));
  },

  generatePrompt: async (projectId, assetId, slot, originalPrompt, gameStyle, themeId, context) => {
    const key = makeKey(projectId, assetId, slot);
    const startedAt = Date.now();
    const modelSettings = getProjectModelSettings(projectId);
    const promptModel = String(modelSettings.text.model || '').trim();
    const useLocalComposer = !promptModel || promptModel === LOCAL_PROMPT_COMPOSER_MODEL;

    set((s) => ({
      slots: {
        ...s.slots,
        [key]: { ...(s.slots[key] ?? emptySlot), promptStatus: 'generating', error: null },
      },
    }));

    try {
      const result = useLocalComposer
        ? composePromptLocally({
            projectId,
            assetId,
            slot,
            originalPrompt,
            gameStyle,
            themeId,
            assetType: context?.assetType,
            assetCategory: context?.assetCategory,
            endingType: context?.endingType,
            statKey: context?.statKey,
            assetTitle: context?.assetTitle,
            assetNarrative: context?.assetNarrative,
            leftChoiceText: context?.leftChoiceText,
            rightChoiceText: context?.rightChoiceText,
            statLabels: context?.statLabels,
            statContextSummary: context?.statContextSummary,
          })
        : await aiService.enhancePrompt(
            {
              gameStyle,
              cardContext: buildPromptContextForTextModel(originalPrompt, context),
              themeId,
              styleGuide: context?.statContextSummary,
            },
            {
              projectId,
              provider: modelSettings.text.provider,
              model: modelSettings.text.model,
              temperature: modelSettings.text.temperature,
              maxTokens: modelSettings.text.maxTokens,
            }
          );

      const nextVersion = (await storage.getLatestPromptVersion(projectId, assetId, slot)) + 1;
      const pv: PromptVersion = {
        version: nextVersion,
        originalPrompt,
        enhancedPrompt: result.enhancedPrompt,
        negativePrompt: result.negativePrompt,
        model: useLocalComposer ? LOCAL_PROMPT_COMPOSER_MODEL : modelSettings.text.model,
        timestamp: Date.now(),
        isEdited: false,
      };

      await storage.savePromptVersion(projectId, assetId, slot, pv);

      const promptVersions = await storage.getPromptVersions(projectId, assetId, slot);

      set((s) => ({
        slots: {
          ...s.slots,
          [key]: {
            ...(s.slots[key] ?? emptySlot),
            promptVersions,
            activePromptVersion: nextVersion,
            imageVersions: [],
            promptStatus: 'done',
          },
        },
      }));

      recordGenerationMetric({
        projectId,
        stage: 'prompt',
        status: 'success',
        model: useLocalComposer ? LOCAL_PROMPT_COMPOSER_MODEL : modelSettings.text.model,
        startedAt,
        endedAt: Date.now(),
        latencyMs: Date.now() - startedAt,
      });
    } catch (err: any) {
      set((s) => ({
        slots: {
          ...s.slots,
          [key]: {
            ...(s.slots[key] ?? emptySlot),
            promptStatus: 'error',
            error: err?.message ?? String(err),
          },
        },
      }));

      recordGenerationMetric({
        projectId,
        stage: 'prompt',
        status: 'error',
        model: useLocalComposer ? LOCAL_PROMPT_COMPOSER_MODEL : modelSettings.text.model,
        startedAt,
        endedAt: Date.now(),
        latencyMs: Date.now() - startedAt,
      });
    }
  },

  updateEnhancedPrompt: async (projectId, assetId, slot, version, text) => {
    const key = makeKey(projectId, assetId, slot);
    const existing = get().slots[key];
    if (!existing) return;

    const pv = existing.promptVersions.find((p) => p.version === version);
    if (!pv) return;

    const updated: PromptVersion = { ...pv, enhancedPrompt: text, isEdited: true };
    await storage.savePromptVersion(projectId, assetId, slot, updated);

    set((s) => ({
      slots: {
        ...s.slots,
        [key]: {
          ...existing,
          promptVersions: existing.promptVersions.map((p) =>
            p.version === version ? updated : p
          ),
        },
      },
    }));
  },

  generateImage: async (projectId, assetId, slot, persistOptions) => {
    const key = makeKey(projectId, assetId, slot);
    const slotState = get().slots[key];
    if (!slotState || slotState.activePromptVersion === 0) return;
    const startedAt = Date.now();
    const modelSettings = getProjectModelSettings(projectId);

    const pv = slotState.promptVersions.find(
      (p) => p.version === slotState.activePromptVersion
    );
    if (!pv) return;

    set((s) => ({
      slots: {
        ...s.slots,
        [key]: { ...slotState, imageStatus: 'generating', error: null },
      },
    }));

    try {
      const response = await aiService.generateImage(
        pv.enhancedPrompt,
        {
          projectId,
          provider: modelSettings.image.provider,
          model: modelSettings.image.model,
          negativePrompt: pv.negativePrompt,
          aspectRatio: modelSettings.image.aspectRatio || getSlotDefaultAspectRatio(slot),
          numberOfImages: modelSettings.image.numberOfImages,
          safetyFilterLevel: modelSettings.image.safetyFilterLevel,
          personGeneration: modelSettings.image.personGeneration,
          thinkingLevel: modelSettings.image.thinkingLevel,
          mediaResolution: modelSettings.image.mediaResolution,
          imageSize: modelSettings.image.imageSize,
        }
      );

      const nextIdx = await storage.getNextImageIndex(projectId, assetId, slot, pv.version);
      let firstGeneratedMeta: {
        imageBase64: string;
        mimeType: string;
        generatedPath?: string;
        generatedAbsolutePath?: string;
      } | null = null;
      const persistErrors: string[] = [];

      for (let i = 0; i < response.images.length; i++) {
        const img = response.images[i];
        const imageBase64 = img.base64 ?? '';
        const mimeType = inferImageMimeFromBase64(imageBase64);
        let originalPath: string | undefined;
        let originalAbsolutePath: string | undefined;
        try {
          if (imageBase64) {
            const saved = await saveGeneratedOriginalToDisk({
              projectId,
              assetId,
              slot,
              promptVersion: pv.version,
              imageIndex: nextIdx + i,
              base64: imageBase64,
              mimeType,
              scope: persistOptions?.scope,
              resourceGroup: persistOptions?.resourceGroup,
              resourceId: persistOptions?.resourceId,
            });
            originalPath = saved.relativePath;
            originalAbsolutePath = saved.absolutePath;
          }
        } catch (saveError) {
          const message = saveError instanceof Error ? saveError.message : String(saveError);
          persistErrors.push(`v${pv.version}.${nextIdx + i}: ${message}`);
          console.warn('[generationStore] save original failed:', saveError);
        }

        const iv: ImageVersion = {
          promptVersion: pv.version,
          imageIndex: nextIdx + i,
          imageBase64,
          thumbnailBase64: imageBase64, // TODO: generate proper thumbnail
          model: aiService.getImageModelName(),
          seed: img.seed,
          timestamp: Date.now(),
          mimeType,
          originalPath,
          originalAbsolutePath,
        };
        await storage.saveImageVersion(projectId, assetId, slot, iv);
        if (i === 0) {
          firstGeneratedMeta = {
            imageBase64,
            mimeType,
            generatedPath: originalPath,
            generatedAbsolutePath: originalAbsolutePath,
          };
        }
      }

      // 默认将本次生成的第一张图绑定为当前生效素材，确保项目可直接使用 AI 产物。
      if (firstGeneratedMeta?.imageBase64) {
        setGeneratedAssetMap({
          projectId,
          assetId,
          slot,
          promptVersion: pv.version,
          imageIndex: nextIdx,
          imageBase64: firstGeneratedMeta.imageBase64,
          generatedPath: firstGeneratedMeta.generatedPath,
          generatedAbsolutePath: firstGeneratedMeta.generatedAbsolutePath,
          mimeType: firstGeneratedMeta.mimeType,
        });
      }

      const imageVersions = await storage.getImageVersions(
        projectId, assetId, slot, pv.version
      );

      set((s) => ({
        slots: {
          ...s.slots,
          [key]: {
            ...(s.slots[key] ?? emptySlot),
            imageVersions,
            imageStatus: 'done',
            error: persistErrors.length > 0
              ? `图片生成成功，但原图写盘失败 ${persistErrors.length} 张：${persistErrors[0]}`
              : null,
          },
        },
      }));

      recordGenerationMetric({
        projectId,
        stage: 'image',
        status: 'success',
        model: modelSettings.image.model,
        startedAt,
        endedAt: Date.now(),
        latencyMs: Date.now() - startedAt,
      });
    } catch (err: any) {
      const rawMessage = err?.message ?? String(err);
      const normalizedMessage = /timed out|timeout|aborted|abort/i.test(String(rawMessage))
        ? `图片生成超时，请重试或简化提示词（详情：${rawMessage}）`
        : String(rawMessage);
      console.error('[generationStore] image generation failed', {
        projectId,
        assetId,
        slot,
        promptVersion: pv.version,
        provider: modelSettings.image.provider,
        model: modelSettings.image.model,
        error: err,
      });
      set((s) => ({
        slots: {
          ...s.slots,
          [key]: {
            ...(s.slots[key] ?? emptySlot),
            imageStatus: 'error',
            error: normalizedMessage,
          },
        },
      }));

      recordGenerationMetric({
        projectId,
        stage: 'image',
        status: 'error',
        model: modelSettings.image.model,
        startedAt,
        endedAt: Date.now(),
        latencyMs: Date.now() - startedAt,
      });
    }
  },

  setActivePromptVersion: async (projectId, assetId, slot, version) => {
    const key = makeKey(projectId, assetId, slot);
    const imageVersions = await storage.getImageVersions(projectId, assetId, slot, version);

    set((s) => ({
      slots: {
        ...s.slots,
        [key]: {
          ...(s.slots[key] ?? emptySlot),
          activePromptVersion: version,
          imageVersions,
        },
      },
    }));
  },
}));
