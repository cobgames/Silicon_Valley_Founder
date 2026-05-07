import { getConfig, setProjectConfig } from '@shared/services/ai/config';
import type { TextProviderType, ImageProviderType } from '@shared/services/ai/types';
import { LOCAL_PROMPT_COMPOSER_MODEL } from './localPromptComposer';

export type SafetyFilterLevel =
  | 'BLOCK_LOW_AND_ABOVE'
  | 'BLOCK_MEDIUM_AND_ABOVE'
  | 'BLOCK_ONLY_HIGH'
  | 'BLOCK_NONE';

export type PersonGeneration = 'ALLOW_ALL' | 'ALLOW_ADULT' | 'DONT_ALLOW';
export type ThinkingLevel = 'low' | 'medium' | 'high';
export type MediaResolution =
  | 'media_resolution_low'
  | 'media_resolution_medium'
  | 'media_resolution_high';
export type ImageSize = '1K' | '2K';

export interface TextModelSettings {
  provider: TextProviderType;
  model: string;
  temperature: number;
  maxTokens: number;
}

export interface ImageModelSettings {
  provider: ImageProviderType;
  model: string;
  aspectRatio: string;
  numberOfImages: number;
  safetyFilterLevel: SafetyFilterLevel;
  personGeneration: PersonGeneration;
  thinkingLevel: ThinkingLevel;
  mediaResolution: MediaResolution;
  imageSize: ImageSize;
}

export interface ProjectModelSettings {
  text: TextModelSettings;
  image: ImageModelSettings;
}

type SettingsMap = Record<string, ProjectModelSettings>;

const MODEL_SETTINGS_KEY = 'admin_model_settings_v1';

function canUseLocalStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function clamp(num: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, num));
}

function defaultSettings(): ProjectModelSettings {
  const cfg = getConfig();
  const textProvider = cfg.text.defaultProvider;
  const imageProvider = cfg.image.defaultProvider;
  return {
    text: {
      provider: textProvider,
      model: LOCAL_PROMPT_COMPOSER_MODEL,
      temperature: 0.7,
      maxTokens: 500,
    },
    image: {
      provider: imageProvider,
      model: cfg.image.providers[imageProvider]?.model || 'gemini-3-pro-image-preview',
      aspectRatio: '1:1',
      numberOfImages: 1,
      safetyFilterLevel: 'BLOCK_LOW_AND_ABOVE',
      personGeneration: 'ALLOW_ALL',
      thinkingLevel: 'high',
      mediaResolution: 'media_resolution_high',
      imageSize: '1K',
    },
  };
}

function normalize(settings: ProjectModelSettings): ProjectModelSettings {
  return {
    text: {
      provider: settings.text.provider,
      model: settings.text.model || LOCAL_PROMPT_COMPOSER_MODEL,
      temperature: clamp(Number(settings.text.temperature || 0.7), 0, 2),
      maxTokens: clamp(Number(settings.text.maxTokens || 500), 64, 4096),
    },
    image: {
      provider: settings.image.provider,
      model: settings.image.model || 'gemini-3-pro-image-preview',
      aspectRatio: settings.image.aspectRatio || '1:1',
      numberOfImages: clamp(Number(settings.image.numberOfImages || 1), 1, 4),
      safetyFilterLevel: settings.image.safetyFilterLevel || 'BLOCK_LOW_AND_ABOVE',
      personGeneration: settings.image.personGeneration || 'ALLOW_ALL',
      thinkingLevel: settings.image.thinkingLevel || 'high',
      mediaResolution: settings.image.mediaResolution || 'media_resolution_high',
      imageSize: settings.image.imageSize || '1K',
    },
  };
}

function loadAllSettings(): SettingsMap {
  if (!canUseLocalStorage()) return {};
  try {
    const raw = window.localStorage.getItem(MODEL_SETTINGS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as SettingsMap;
    return typeof parsed === 'object' && parsed ? parsed : {};
  } catch (error) {
    console.warn('[ModelSettings] Failed to load settings:', error);
    return {};
  }
}

function saveAllSettings(settings: SettingsMap): void {
  if (!canUseLocalStorage()) return;
  try {
    window.localStorage.setItem(MODEL_SETTINGS_KEY, JSON.stringify(settings));
  } catch (error) {
    console.warn('[ModelSettings] Failed to save settings:', error);
  }
}

function syncProjectConfig(projectId: string, settings: ProjectModelSettings): void {
  setProjectConfig(projectId, {
    textProvider: settings.text.provider,
    imageProvider: settings.image.provider,
    promptModel: settings.text.model,
    imageModel: settings.image.model,
  });
}

export function getProjectModelSettings(projectId: string): ProjectModelSettings {
  const settingsMap = loadAllSettings();
  const settings = settingsMap[projectId] ?? defaultSettings();
  const normalized = normalize(settings);
  syncProjectConfig(projectId, normalized);
  return normalized;
}

export function saveProjectModelSettings(
  projectId: string,
  settings: ProjectModelSettings,
): ProjectModelSettings {
  const normalized = normalize(settings);
  const settingsMap = loadAllSettings();
  settingsMap[projectId] = normalized;
  saveAllSettings(settingsMap);
  syncProjectConfig(projectId, normalized);
  return normalized;
}
