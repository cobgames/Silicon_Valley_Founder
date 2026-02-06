import { create } from 'zustand';
import type { PromptVersion, ImageVersion, GenerationStatus, PromptSlot } from '../types';
import * as storage from '../services/adminStorage';
import * as aiService from '../services/adminAIService';
import { getProjectModelSettings } from '../services/modelSettings';
import { recordGenerationMetric } from '../services/adminMetrics';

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

// ============================================================================
// Store
// ============================================================================

type SlotKey = string; // "projectId:assetId:slot"

function makeKey(projectId: string, assetId: string, slot: PromptSlot): SlotKey {
  return `${projectId}:${assetId}:${slot}`;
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
    themeId: string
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
    slot: PromptSlot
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

  generatePrompt: async (projectId, assetId, slot, originalPrompt, gameStyle, themeId) => {
    const key = makeKey(projectId, assetId, slot);
    const startedAt = Date.now();
    const modelSettings = getProjectModelSettings(projectId);

    set((s) => ({
      slots: {
        ...s.slots,
        [key]: { ...(s.slots[key] ?? emptySlot), promptStatus: 'generating', error: null },
      },
    }));

    try {
      const result = await aiService.enhancePrompt({
        gameStyle,
        cardContext: originalPrompt,
        themeId,
      }, {
        projectId,
        provider: modelSettings.text.provider,
        model: modelSettings.text.model,
        temperature: modelSettings.text.temperature,
        maxTokens: modelSettings.text.maxTokens,
      });

      const nextVersion = (await storage.getLatestPromptVersion(projectId, assetId, slot)) + 1;
      const pv: PromptVersion = {
        version: nextVersion,
        originalPrompt,
        enhancedPrompt: result.enhancedPrompt,
        negativePrompt: result.negativePrompt,
        model: aiService.getTextModelName(),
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
        model: modelSettings.text.model,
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
        model: modelSettings.text.model,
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

  generateImage: async (projectId, assetId, slot) => {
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

      for (let i = 0; i < response.images.length; i++) {
        const img = response.images[i];
        const iv: ImageVersion = {
          promptVersion: pv.version,
          imageIndex: nextIdx + i,
          imageBase64: img.base64 ?? '',
          thumbnailBase64: img.base64 ?? '', // TODO: generate proper thumbnail
          model: aiService.getImageModelName(),
          seed: img.seed,
          timestamp: Date.now(),
        };
        await storage.saveImageVersion(projectId, assetId, slot, iv);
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
      set((s) => ({
        slots: {
          ...s.slots,
          [key]: {
            ...(s.slots[key] ?? emptySlot),
            imageStatus: 'error',
            error: err?.message ?? String(err),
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
