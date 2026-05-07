import React, { useEffect, useState } from 'react';
import type { ImageProviderType, TextProviderType } from '@shared/services/ai/types';
import {
  getProjectModelSettings,
  saveProjectModelSettings,
  type ProjectModelSettings,
  type SafetyFilterLevel,
  type PersonGeneration,
  type ThinkingLevel,
  type MediaResolution,
  type ImageSize,
} from '../../services/modelSettings';
import { LOCAL_PROMPT_COMPOSER_MODEL } from '../../services/localPromptComposer';

interface Props {
  open: boolean;
  projectId: string | null;
  onClose: () => void;
  onSaved: (settings: ProjectModelSettings) => void;
}

const TEXT_PROVIDERS: TextProviderType[] = ['gemini', 'openai', 'ollama', 'claude'];
const IMAGE_PROVIDERS: ImageProviderType[] = ['gemini', 'stable-diffusion', 'banana', 'dicebear'];
const SAFETY_LEVELS: SafetyFilterLevel[] = [
  'BLOCK_LOW_AND_ABOVE',
  'BLOCK_MEDIUM_AND_ABOVE',
  'BLOCK_ONLY_HIGH',
  'BLOCK_NONE',
];
const PERSON_OPTIONS: PersonGeneration[] = ['ALLOW_ALL', 'ALLOW_ADULT', 'DONT_ALLOW'];
const THINKING_LEVELS: ThinkingLevel[] = ['low', 'medium', 'high'];
const MEDIA_RESOLUTIONS: MediaResolution[] = [
  'media_resolution_low',
  'media_resolution_medium',
  'media_resolution_high',
];
const IMAGE_SIZES: ImageSize[] = ['1K', '2K'];
const TEXT_MODEL_PRESETS = [
  { value: LOCAL_PROMPT_COMPOSER_MODEL, label: 'local-prompt-composer-v1（本地规则）' },
  { value: 'gemini-2.5-flash', label: 'gemini-2.5-flash' },
  { value: 'gemini-3-flash', label: 'gemini-3-flash' },
  { value: 'gemini-2.5-flash-lite', label: 'gemini-2.5-flash-lite' },
] as const;
const IMAGE_MODEL_PRESETS = [
  { value: 'gemini-3-pro-image-preview', label: 'gemini-3-pro-image-preview（高质量）' },
  { value: 'gemini-2.5-flash-image', label: 'gemini-2.5-flash-image（更快/更省）' },
  { value: 'imagen-4.0-generate-001', label: 'imagen-4.0-generate-001（Imagen 4）' },
] as const;

export const ModelSettingsPanel: React.FC<Props> = ({ open, projectId, onClose, onSaved }) => {
  const [settings, setSettings] = useState<ProjectModelSettings | null>(null);

  useEffect(() => {
    if (!open || !projectId) return;
    setSettings(getProjectModelSettings(projectId));
  }, [open, projectId]);

  if (!open) return null;

  const disabled = !projectId || !settings;
  const currentImageModel = settings?.image.model?.trim().toLowerCase() ?? '';
  const isGeminiNativeImageModel =
    currentImageModel === 'gemini-2.5-flash-image' ||
    currentImageModel === 'gemini-3-pro-image-preview';
  const isPresetTextModel = TEXT_MODEL_PRESETS.some((item) => item.value === settings?.text.model);
  const isPresetImageModel = IMAGE_MODEL_PRESETS.some(
    (item) => item.value === settings?.image.model,
  );

  const handleSave = () => {
    if (!projectId || !settings) return;
    const saved = saveProjectModelSettings(projectId, settings);
    onSaved(saved);
    onClose();
  };

  return (
    <div className="admin-modal-overlay">
      <div className="admin-modal">
        <div className="admin-modal-header">
          <div>
            <h3>模型关键设置</h3>
            <p>{projectId || '未选择项目'}</p>
          </div>
          <div className="admin-modal-actions">
            <button className="admin-btn" onClick={onClose}>
              关闭
            </button>
            <button className="admin-btn primary" onClick={handleSave} disabled={disabled}>
              保存设置
            </button>
          </div>
        </div>

        {!settings ? (
          <div className="admin-empty">
            <span>无可用配置</span>
          </div>
        ) : (
          <div className="admin-gate-content">
            <div className="admin-model-grid">
              <div className="admin-model-section">
                <div className="admin-section-title">文本模型</div>
                <label className="admin-model-field">
                  <span>Provider</span>
                  <select
                    value={settings.text.provider}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        text: { ...settings.text, provider: e.target.value as TextProviderType },
                      })
                    }
                  >
                    {TEXT_PROVIDERS.map((provider) => (
                      <option value={provider} key={provider}>
                        {provider}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="admin-model-field">
                  <span>Model Preset</span>
                  <select
                    value={isPresetTextModel ? settings.text.model : '__custom__'}
                    onChange={(e) => {
                      const next = e.target.value;
                      if (next === '__custom__') return;
                      setSettings({
                        ...settings,
                        text: {
                          ...settings.text,
                          provider:
                            next === LOCAL_PROMPT_COMPOSER_MODEL
                              ? settings.text.provider
                              : 'gemini',
                          model: next,
                        },
                      });
                    }}
                  >
                    {TEXT_MODEL_PRESETS.map((item) => (
                      <option value={item.value} key={item.value}>
                        {item.label}
                      </option>
                    ))}
                    <option value="__custom__">自定义模型 ID</option>
                  </select>
                </label>
                <label className="admin-model-field">
                  <span>Model ID</span>
                  <input
                    value={settings.text.model}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        text: { ...settings.text, model: e.target.value },
                      })
                    }
                  />
                </label>
                <label className="admin-model-field">
                  <span>Temperature</span>
                  <input
                    type="number"
                    min={0}
                    max={2}
                    step={0.1}
                    value={settings.text.temperature}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        text: { ...settings.text, temperature: Number(e.target.value) },
                      })
                    }
                  />
                </label>
                <label className="admin-model-field">
                  <span>Max Tokens</span>
                  <input
                    type="number"
                    min={64}
                    max={4096}
                    step={1}
                    value={settings.text.maxTokens}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        text: { ...settings.text, maxTokens: Number(e.target.value) },
                      })
                    }
                  />
                </label>
              </div>

              <div className="admin-model-section">
                <div className="admin-section-title">图像模型</div>
                <label className="admin-model-field">
                  <span>Provider</span>
                  <select
                    value={settings.image.provider}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        image: { ...settings.image, provider: e.target.value as ImageProviderType },
                      })
                    }
                  >
                    {IMAGE_PROVIDERS.map((provider) => (
                      <option value={provider} key={provider}>
                        {provider}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="admin-model-field">
                  <span>Model Preset</span>
                  <select
                    value={isPresetImageModel ? settings.image.model : '__custom__'}
                    onChange={(e) => {
                      const next = e.target.value;
                      if (next === '__custom__') return;
                      setSettings({
                        ...settings,
                        image: { ...settings.image, model: next },
                      });
                    }}
                  >
                    {IMAGE_MODEL_PRESETS.map((item) => (
                      <option value={item.value} key={item.value}>
                        {item.label}
                      </option>
                    ))}
                    <option value="__custom__">自定义模型 ID</option>
                  </select>
                </label>
                <label className="admin-model-field">
                  <span>Model ID</span>
                  <input
                    value={settings.image.model}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        image: { ...settings.image, model: e.target.value },
                      })
                    }
                  />
                </label>
                <label className="admin-model-field">
                  <span>Aspect Ratio</span>
                  <input
                    value={settings.image.aspectRatio}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        image: { ...settings.image, aspectRatio: e.target.value },
                      })
                    }
                  />
                </label>
                <label className="admin-model-field">
                  <span>Number Of Images</span>
                  <input
                    type="number"
                    min={1}
                    max={4}
                    step={1}
                    value={settings.image.numberOfImages}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        image: { ...settings.image, numberOfImages: Number(e.target.value) },
                      })
                    }
                  />
                </label>
                <label className="admin-model-field">
                  <span>Safety Filter</span>
                  <select
                    value={settings.image.safetyFilterLevel}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        image: {
                          ...settings.image,
                          safetyFilterLevel: e.target.value as SafetyFilterLevel,
                        },
                      })
                    }
                  >
                    {SAFETY_LEVELS.map((item) => (
                      <option value={item} key={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="admin-model-field">
                  <span>Person Generation</span>
                  <select
                    value={settings.image.personGeneration}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        image: {
                          ...settings.image,
                          personGeneration: e.target.value as PersonGeneration,
                        },
                      })
                    }
                  >
                    {PERSON_OPTIONS.map((item) => (
                      <option value={item} key={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="admin-model-field">
                  <span>Thinking Level</span>
                  <select
                    value={settings.image.thinkingLevel}
                    disabled={isGeminiNativeImageModel}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        image: {
                          ...settings.image,
                          thinkingLevel: e.target.value as ThinkingLevel,
                        },
                      })
                    }
                  >
                    {THINKING_LEVELS.map((item) => (
                      <option value={item} key={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </label>
                {isGeminiNativeImageModel && (
                  <div className="admin-model-note">
                    当前 Gemini 原生生图模型不支持 Thinking Level，生成时会自动忽略该参数。
                  </div>
                )}
                <label className="admin-model-field">
                  <span>Media Resolution</span>
                  <select
                    value={settings.image.mediaResolution}
                    disabled={isGeminiNativeImageModel}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        image: {
                          ...settings.image,
                          mediaResolution: e.target.value as MediaResolution,
                        },
                      })
                    }
                  >
                    {MEDIA_RESOLUTIONS.map((item) => (
                      <option value={item} key={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </label>
                {isGeminiNativeImageModel && (
                  <div className="admin-model-note">
                    当前 Gemini 原生生图模型不支持 Media Resolution，生成时会自动忽略该参数。
                  </div>
                )}
                <label className="admin-model-field">
                  <span>Image Size</span>
                  <select
                    value={settings.image.imageSize}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        image: { ...settings.image, imageSize: e.target.value as ImageSize },
                      })
                    }
                  >
                    {IMAGE_SIZES.map((item) => (
                      <option value={item} key={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
