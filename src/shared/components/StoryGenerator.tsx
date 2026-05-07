/**
 * 故事生成器组件
 * 用于生成游戏故事（故事弧、结局、事件）
 */

import React, { useState } from 'react';
import { BookOpen, Loader2, Download, Sparkles } from 'lucide-react';
import type { StoryGenerationRequest, StoryGenerationResult } from '@shared/services/ai';

type EndingCondition = StoryGenerationResult['endings'][number]['condition'];
type EventTrigger = StoryGenerationResult['narrativeEvents'][number]['trigger'];

function summarizeEndingCondition(condition: EndingCondition): string {
  const parts: string[] = [];
  if (condition.minTurn !== undefined) parts.push(`回合 ≥ ${condition.minTurn}`);
  if (condition.tags?.length) parts.push(`标签: ${condition.tags.join(', ')}`);
  if (condition.attributes) {
    for (const [key, range] of Object.entries(condition.attributes)) {
      if (range.min !== undefined) parts.push(`${key} ≥ ${range.min}`);
      if (range.max !== undefined) parts.push(`${key} ≤ ${range.max}`);
    }
  }
  return parts.length > 0 ? parts.join(' · ') : '无';
}

function summarizeTrigger(trigger: EventTrigger): string {
  const parts: string[] = [];
  if (trigger.turn !== undefined) parts.push(`回合 ${trigger.turn}`);
  if (trigger.tags?.length) parts.push(`标签: ${trigger.tags.join(', ')}`);
  if (trigger.attributes) {
    for (const [key, range] of Object.entries(trigger.attributes)) {
      if (range.min !== undefined) parts.push(`${key} ≥ ${range.min}`);
      if (range.max !== undefined) parts.push(`${key} ≤ ${range.max}`);
    }
  }
  return parts.length > 0 ? parts.join(' · ') : '无';
}

interface StoryGeneratorProps {
  projectId: string;
}

export const StoryGenerator: React.FC<StoryGeneratorProps> = ({ projectId }) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<StoryGenerationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    theme: 'Silicon Valley 创业',
    genre: '模拟经营',
    setting: '现代科技行业',
    protagonist: '有抱负的创业者',
    storyLength: 'medium' as 'short' | 'medium' | 'long',
    tone: 'satirical' as 'serious' | 'humorous' | 'satirical' | 'dramatic',
    maxTurns: 30,
  });

  const handleGenerate = async () => {
    setIsGenerating(true);
    setError(null);
    setResult(null);

    try {
      const { generateCompleteStory } = await import('@shared/services/ai');

      const request: StoryGenerationRequest = {
        projectId,
        theme: form.theme,
        genre: form.genre,
        setting: form.setting,
        protagonist: form.protagonist,
        storyLength: form.storyLength,
        tone: form.tone as StoryGenerationRequest['tone'],
        attributes: ['Money', 'Sanity', 'Team', 'Hype'],
        maxTurns: form.maxTurns,
      };

      const storyResult = await generateCompleteStory(request);
      setResult(storyResult);

      const { markStudioStoryGenerated } = await import('@app/admin-web/services/studioWorkflow');
      markStudioStoryGenerated(projectId, {
        sourceProjectId: projectId,
        projectTitle: storyResult.storyArc.title,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : '生成失败');
      console.error('故事生成错误:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 配置表单 */}
      <div className="bg-gray-800/50 rounded-xl p-6 space-y-4">
        <h3 className="text-lg font-semibold text-white mb-4">故事配置</h3>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">主题</label>
            <input
              type="text"
              value={form.theme}
              onChange={(e) => setForm({ ...form, theme: e.target.value })}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-purple-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">类型</label>
            <input
              type="text"
              value={form.genre}
              onChange={(e) => setForm({ ...form, genre: e.target.value })}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-purple-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">背景设定</label>
            <input
              type="text"
              value={form.setting}
              onChange={(e) => setForm({ ...form, setting: e.target.value })}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-purple-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">主角</label>
            <input
              type="text"
              value={form.protagonist}
              onChange={(e) => setForm({ ...form, protagonist: e.target.value })}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-purple-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">故事长度</label>
            <select
              value={form.storyLength}
              onChange={(e) => setForm({ ...form, storyLength: e.target.value as any })}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-purple-500"
            >
              <option value="short">短篇 (10-15 回合)</option>
              <option value="medium">中篇 (20-30 回合)</option>
              <option value="long">长篇 (40-50 回合)</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">情感基调</label>
            <select
              value={form.tone}
              onChange={(e) => setForm({ ...form, tone: e.target.value as any })}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-purple-500"
            >
              <option value="serious">严肃</option>
              <option value="humorous">幽默</option>
              <option value="satirical">讽刺</option>
              <option value="dramatic">戏剧化</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">最大回合数</label>
            <input
              type="number"
              value={form.maxTurns}
              onChange={(e) => setForm({ ...form, maxTurns: parseInt(e.target.value) })}
              min={10}
              max={100}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-purple-500"
            />
          </div>
        </div>

        <button
          onClick={handleGenerate}
          disabled={isGenerating}
          className="w-full px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 disabled:from-gray-600 disabled:to-gray-600 text-white font-medium rounded-lg transition-all flex items-center justify-center gap-2"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              生成中...
            </>
          ) : (
            <>
              <BookOpen className="w-5 h-5" />
              生成完整故事
            </>
          )}
        </button>
      </div>

      {/* 错误提示 */}
      {error && (
        <div className="bg-red-900/20 border border-red-500/50 rounded-lg p-4">
          <p className="text-red-400">{error}</p>
        </div>
      )}

      {/* 生成结果 */}
      {result && (
        <div className="space-y-6">
          {/* 故事弧 */}
          <div className="bg-gray-800/50 rounded-xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="w-5 h-5 text-purple-400" />
              <h3 className="text-lg font-semibold text-white">故事弧</h3>
            </div>

            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-medium text-gray-400 mb-1">标题</h4>
                <p className="text-white text-lg">{result.storyArc.title}</p>
              </div>

              <div>
                <h4 className="text-sm font-medium text-gray-400 mb-1">概述</h4>
                <p className="text-gray-300">{result.storyArc.description}</p>
              </div>

              <div className="grid grid-cols-3 gap-4">
                {result.storyArc.acts.map((act) => {
                  const colorByIndex = ['text-purple-400', 'text-pink-400', 'text-blue-400'];
                  const labelByIndex = ['开端', '发展', '高潮'];
                  const idx = act.actNumber - 1;
                  return (
                    <div key={act.actNumber} className="bg-gray-900/50 rounded-lg p-4">
                      <h5
                        className={`text-sm font-medium ${colorByIndex[idx] ?? 'text-gray-400'} mb-2`}
                      >
                        第{act.actNumber}幕：{labelByIndex[idx] ?? act.title}
                      </h5>
                      <p className="text-gray-300 text-sm">{act.description}</p>
                      <div className="mt-2 text-xs text-gray-500">
                        回合 {act.turnRange[0]} - {act.turnRange[1]}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 结局 */}
          <div className="bg-gray-800/50 rounded-xl p-6">
            <h3 className="text-lg font-semibold text-white mb-4">
              结局 ({result.endings.length})
            </h3>

            <div className="grid grid-cols-2 gap-4">
              {result.endings.map((ending, index) => (
                <div key={index} className="bg-gray-900/50 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium text-white">{ending.title}</h4>
                    <span
                      className={`text-xs px-2 py-1 rounded ${
                        ending.type === 'success'
                          ? 'bg-green-900/30 text-green-400'
                          : ending.type === 'failure'
                            ? 'bg-red-900/30 text-red-400'
                            : ending.type === 'neutral'
                              ? 'bg-gray-700 text-gray-300'
                              : 'bg-purple-900/30 text-purple-400'
                      }`}
                    >
                      {ending.type === 'success'
                        ? '成功'
                        : ending.type === 'failure'
                          ? '失败'
                          : ending.type === 'neutral'
                            ? '中立'
                            : '特殊'}
                    </span>
                  </div>
                  <p className="text-gray-300 text-sm mb-3">{ending.description}</p>
                  <div className="text-xs text-gray-500">
                    触发条件: {summarizeEndingCondition(ending.condition)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 叙事事件 */}
          <div className="bg-gray-800/50 rounded-xl p-6">
            <h3 className="text-lg font-semibold text-white mb-4">
              关键事件 ({result.narrativeEvents.length})
            </h3>

            <div className="space-y-3">
              {result.narrativeEvents.map((event, index) => (
                <div key={index} className="bg-gray-900/50 rounded-lg p-4">
                  <div className="flex items-start justify-between mb-2">
                    <h4 className="font-medium text-white">{event.title}</h4>
                    {event.trigger.turn !== undefined && (
                      <span className="text-xs text-gray-500">回合 {event.trigger.turn}</span>
                    )}
                  </div>
                  <p className="text-gray-300 text-sm mb-2">{event.description}</p>
                  <div className="text-xs text-gray-500">
                    触发: {summarizeTrigger(event.trigger)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 操作按钮 */}
          <div className="flex gap-3">
            <button className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg flex items-center gap-2 transition-colors">
              <Download className="w-4 h-4" />
              导出故事
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
