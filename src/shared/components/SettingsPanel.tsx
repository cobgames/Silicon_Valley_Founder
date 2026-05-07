/**
 * AI 配置面板组件
 * 用于配置 AI 提供商、API 密钥和模型参数
 */

import React, { useState } from 'react';
import { Settings, Save, Eye, EyeOff, CheckCircle, AlertCircle } from 'lucide-react';

interface SettingsPanelProps {
  projectId: string;
}

type ProviderType =
  | 'gemini'
  | 'openai'
  | 'ollama'
  | 'claude'
  | 'stable-diffusion'
  | 'banana'
  | 'dicebear';

interface ProviderConfig {
  enabled: boolean;
  apiKey?: string;
  baseUrl?: string;
  model?: string;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({ projectId }) => {
  const [showApiKeys, setShowApiKeys] = useState<Record<string, boolean>>({});
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'success' | 'error'>('idle');

  const [textProvider, setTextProvider] = useState<ProviderType>('gemini');
  const [imageProvider, setImageProvider] = useState<ProviderType>('gemini');

  const [providers, setProviders] = useState<Record<ProviderType, ProviderConfig>>({
    gemini: {
      enabled: true,
      apiKey: '',
      model: 'gemini-1.5-flash',
    },
    openai: {
      enabled: false,
      apiKey: '',
      model: 'gpt-4',
    },
    ollama: {
      enabled: false,
      baseUrl: 'http://localhost:11434',
      model: 'llama2',
    },
    claude: {
      enabled: false,
      apiKey: '',
      model: 'claude-3-5-sonnet-20241022',
    },
    'stable-diffusion': {
      enabled: false,
      baseUrl: 'http://localhost:7860',
    },
    banana: {
      enabled: false,
      apiKey: '',
      model: '',
    },
    dicebear: {
      enabled: false,
    },
  });

  const toggleApiKeyVisibility = (provider: string) => {
    setShowApiKeys((prev) => ({ ...prev, [provider]: !prev[provider] }));
  };

  const updateProvider = (provider: ProviderType, field: keyof ProviderConfig, value: any) => {
    setProviders((prev) => ({
      ...prev,
      [provider]: { ...prev[provider], [field]: value },
    }));
  };

  const handleSave = async () => {
    setSaveStatus('saving');

    try {
      // 这里应该保存到本地存储或后端
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // 更新配置
      const { setConfig } = await import('@shared/services/ai');

      // 构建配置对象
      const config: any = {
        text: {
          defaultProvider: textProvider,
          providers: {},
        },
        image: {
          defaultProvider: imageProvider,
          providers: {},
        },
      };

      // 添加启用的提供商配置
      Object.entries(providers).forEach(([name, cfg]) => {
        const providerCfg = cfg as ProviderConfig;
        if (providerCfg.enabled) {
          const providerConfig: any = {};
          if (providerCfg.apiKey) providerConfig.apiKey = providerCfg.apiKey;
          if (providerCfg.baseUrl) providerConfig.baseUrl = providerCfg.baseUrl;
          if (providerCfg.model) providerConfig.model = providerCfg.model;

          // 判断是文本还是图片提供商
          if (['gemini', 'openai', 'ollama', 'claude'].includes(name)) {
            config.text.providers[name] = providerConfig;
          }
          if (['gemini', 'stable-diffusion', 'banana', 'dicebear'].includes(name)) {
            config.image.providers[name] = providerConfig;
          }
        }
      });

      setConfig(config);

      setSaveStatus('success');
      setTimeout(() => setSaveStatus('idle'), 2000);
    } catch (error) {
      console.error('保存配置失败:', error);
      setSaveStatus('error');
      setTimeout(() => setSaveStatus('idle'), 2000);
    }
  };

  const textProviders: { value: ProviderType; label: string }[] = [
    { value: 'gemini', label: 'Google Gemini' },
    { value: 'openai', label: 'OpenAI GPT' },
    { value: 'ollama', label: 'Ollama (本地)' },
    { value: 'claude', label: 'Anthropic Claude' },
  ];

  const imageProviders: { value: ProviderType; label: string }[] = [
    { value: 'gemini', label: 'Google Gemini' },
    { value: 'stable-diffusion', label: 'Stable Diffusion (本地)' },
    { value: 'banana', label: 'Banana (云端)' },
    { value: 'dicebear', label: 'DiceBear (头像)' },
  ];

  return (
    <div className="space-y-6">
      {/* 默认提供商选择 */}
      <div className="bg-gray-800/50 rounded-xl p-6 space-y-4">
        <h3 className="text-lg font-semibold text-white mb-4">默认提供商</h3>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">文本生成提供商</label>
            <select
              value={textProvider}
              onChange={(e) => setTextProvider(e.target.value as ProviderType)}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-purple-500"
            >
              {textProviders.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">图片生成提供商</label>
            <select
              value={imageProvider}
              onChange={(e) => setImageProvider(e.target.value as ProviderType)}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-purple-500"
            >
              {imageProviders.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 文本提供商配置 */}
      <div className="bg-gray-800/50 rounded-xl p-6 space-y-4">
        <h3 className="text-lg font-semibold text-white mb-4">文本提供商配置</h3>

        {/* Gemini */}
        <div className="bg-gray-900/50 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-medium text-white">Google Gemini</h4>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={providers.gemini.enabled}
                onChange={(e) => updateProvider('gemini', 'enabled', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-purple-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
            </label>
          </div>

          {providers.gemini.enabled && (
            <>
              <div>
                <label className="block text-sm text-gray-400 mb-1">API Key</label>
                <div className="relative">
                  <input
                    type={showApiKeys.gemini ? 'text' : 'password'}
                    value={providers.gemini.apiKey}
                    onChange={(e) => updateProvider('gemini', 'apiKey', e.target.value)}
                    placeholder="输入 Gemini API Key"
                    className="w-full px-4 py-2 pr-10 bg-gray-800 border border-gray-700 rounded text-white text-sm focus:outline-none focus:border-purple-500"
                  />
                  <button
                    onClick={() => toggleApiKeyVisibility('gemini')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                  >
                    {showApiKeys.gemini ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-1">模型</label>
                <select
                  value={providers.gemini.model}
                  onChange={(e) => updateProvider('gemini', 'model', e.target.value)}
                  className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded text-white text-sm focus:outline-none focus:border-purple-500"
                >
                  <option value="gemini-1.5-flash">Gemini 1.5 Flash</option>
                  <option value="gemini-1.5-pro">Gemini 1.5 Pro</option>
                  <option value="gemini-2.0-flash-exp">Gemini 2.0 Flash (实验)</option>
                </select>
              </div>
            </>
          )}
        </div>

        {/* OpenAI */}
        <div className="bg-gray-900/50 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-medium text-white">OpenAI GPT</h4>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={providers.openai.enabled}
                onChange={(e) => updateProvider('openai', 'enabled', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-purple-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
            </label>
          </div>

          {providers.openai.enabled && (
            <>
              <div>
                <label className="block text-sm text-gray-400 mb-1">API Key</label>
                <div className="relative">
                  <input
                    type={showApiKeys.openai ? 'text' : 'password'}
                    value={providers.openai.apiKey}
                    onChange={(e) => updateProvider('openai', 'apiKey', e.target.value)}
                    placeholder="输入 OpenAI API Key"
                    className="w-full px-4 py-2 pr-10 bg-gray-800 border border-gray-700 rounded text-white text-sm focus:outline-none focus:border-purple-500"
                  />
                  <button
                    onClick={() => toggleApiKeyVisibility('openai')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                  >
                    {showApiKeys.openai ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-1">模型</label>
                <select
                  value={providers.openai.model}
                  onChange={(e) => updateProvider('openai', 'model', e.target.value)}
                  className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded text-white text-sm focus:outline-none focus:border-purple-500"
                >
                  <option value="gpt-4">GPT-4</option>
                  <option value="gpt-4-turbo">GPT-4 Turbo</option>
                  <option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
                </select>
              </div>
            </>
          )}
        </div>

        {/* Ollama */}
        <div className="bg-gray-900/50 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-medium text-white">Ollama (本地)</h4>
              <p className="text-xs text-gray-500">需要本地运行 Ollama 服务</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={providers.ollama.enabled}
                onChange={(e) => updateProvider('ollama', 'enabled', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-purple-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
            </label>
          </div>

          {providers.ollama.enabled && (
            <>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Base URL</label>
                <input
                  type="text"
                  value={providers.ollama.baseUrl}
                  onChange={(e) => updateProvider('ollama', 'baseUrl', e.target.value)}
                  placeholder="http://localhost:11434"
                  className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded text-white text-sm focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-1">模型</label>
                <input
                  type="text"
                  value={providers.ollama.model}
                  onChange={(e) => updateProvider('ollama', 'model', e.target.value)}
                  placeholder="llama2, mistral, codellama..."
                  className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded text-white text-sm focus:outline-none focus:border-purple-500"
                />
              </div>
            </>
          )}
        </div>

        {/* Claude */}
        <div className="bg-gray-900/50 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-medium text-white">Anthropic Claude</h4>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={providers.claude.enabled}
                onChange={(e) => updateProvider('claude', 'enabled', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-purple-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
            </label>
          </div>

          {providers.claude.enabled && (
            <>
              <div>
                <label className="block text-sm text-gray-400 mb-1">API Key</label>
                <div className="relative">
                  <input
                    type={showApiKeys.claude ? 'text' : 'password'}
                    value={providers.claude.apiKey}
                    onChange={(e) => updateProvider('claude', 'apiKey', e.target.value)}
                    placeholder="输入 Claude API Key"
                    className="w-full px-4 py-2 pr-10 bg-gray-800 border border-gray-700 rounded text-white text-sm focus:outline-none focus:border-purple-500"
                  />
                  <button
                    onClick={() => toggleApiKeyVisibility('claude')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                  >
                    {showApiKeys.claude ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-1">模型</label>
                <select
                  value={providers.claude.model}
                  onChange={(e) => updateProvider('claude', 'model', e.target.value)}
                  className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded text-white text-sm focus:outline-none focus:border-purple-500"
                >
                  <option value="claude-3-5-sonnet-20241022">Claude 3.5 Sonnet</option>
                  <option value="claude-3-opus-20240229">Claude 3 Opus</option>
                  <option value="claude-3-haiku-20240307">Claude 3 Haiku</option>
                </select>
              </div>
            </>
          )}
        </div>
      </div>

      {/* 图片提供商配置 */}
      <div className="bg-gray-800/50 rounded-xl p-6 space-y-4">
        <h3 className="text-lg font-semibold text-white mb-4">图片提供商配置</h3>

        {/* Stable Diffusion */}
        <div className="bg-gray-900/50 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-medium text-white">Stable Diffusion (本地)</h4>
              <p className="text-xs text-gray-500">需要本地运行 SD WebUI</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={providers['stable-diffusion'].enabled}
                onChange={(e) => updateProvider('stable-diffusion', 'enabled', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-purple-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
            </label>
          </div>

          {providers['stable-diffusion'].enabled && (
            <div>
              <label className="block text-sm text-gray-400 mb-1">Base URL</label>
              <input
                type="text"
                value={providers['stable-diffusion'].baseUrl}
                onChange={(e) => updateProvider('stable-diffusion', 'baseUrl', e.target.value)}
                placeholder="http://localhost:7860"
                className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded text-white text-sm focus:outline-none focus:border-purple-500"
              />
            </div>
          )}
        </div>
      </div>

      {/* 保存按钮 */}
      <div className="flex items-center gap-3">
        <button
          onClick={handleSave}
          disabled={saveStatus === 'saving'}
          className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 disabled:from-gray-600 disabled:to-gray-600 text-white font-medium rounded-lg transition-all flex items-center gap-2"
        >
          {saveStatus === 'saving' ? (
            <>
              <Settings className="w-5 h-5 animate-spin" />
              保存中...
            </>
          ) : (
            <>
              <Save className="w-5 h-5" />
              保存配置
            </>
          )}
        </button>

        {saveStatus === 'success' && (
          <div className="flex items-center gap-2 text-green-400">
            <CheckCircle className="w-5 h-5" />
            <span>保存成功</span>
          </div>
        )}

        {saveStatus === 'error' && (
          <div className="flex items-center gap-2 text-red-400">
            <AlertCircle className="w-5 h-5" />
            <span>保存失败</span>
          </div>
        )}
      </div>
    </div>
  );
};
