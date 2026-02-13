/**
 * 卡牌生成器组件
 * 用于生成单个或批量卡牌
 */

import React, { useState } from 'react';
import { Wand2, Loader2, Download, RefreshCw, Plus, Trash2 } from 'lucide-react';
import type { CardGenerationRequest, CardGenerationResult } from '../../services/ai';

interface CardGeneratorProps {
  projectId: string;
}

export const CardGenerator: React.FC<CardGeneratorProps> = ({ projectId }) => {
  const [mode, setMode] = useState<'single' | 'batch'>('single');
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [result, setResult] = useState<CardGenerationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // 单卡生成表单
  const [singleForm, setSingleForm] = useState({
    cardId: '',
    theme: 'Silicon Valley Startup',
    gameStyle: '讽刺科技创业模拟器',
    cardType: 'event',
    contentPrompt: '',
    imagePrompt: '',
    artStyle: '现代科技插画风格',
    aspectRatio: '9:16',
  });

  // 批量生成表单
  const [batchCards, setBatchCards] = useState<Array<{ id: string; theme: string }>>([
    { id: 'card_001', theme: '融资会议' },
  ]);

  const handleSingleGenerate = async () => {
    setIsGenerating(true);
    setError(null);
    setResult(null);

    try {
      // 动态导入 AI 服务
      const { generateCompleteCard } = await import('../../services/ai');

      const request: CardGenerationRequest = {
        projectId,
        cardId: singleForm.cardId || `card_${Date.now()}`,
        theme: singleForm.theme,
        gameStyle: singleForm.gameStyle,
        cardType: singleForm.cardType,
        contentPrompt: singleForm.contentPrompt || undefined,
        imagePrompt: singleForm.imagePrompt || undefined,
        artStyle: singleForm.artStyle,
        aspectRatio: singleForm.aspectRatio,
        attributes: ['Money', 'Sanity', 'Team', 'Hype'],
      };

      const cardResult = await generateCompleteCard(request);
      setResult(cardResult);

      const { markStudioCardsGenerated } = await import('../../apps/admin-web/services/studioWorkflow');
      markStudioCardsGenerated(projectId, {
        sourceProjectId: projectId,
        cardCount: 1,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : '生成失败');
      console.error('卡牌生成错误:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleBatchGenerate = async () => {
    setIsGenerating(true);
    setError(null);
    setProgress({ current: 0, total: batchCards.length });

    try {
      const { generateCardsBatch } = await import('../../services/ai');

      const requests: CardGenerationRequest[] = batchCards.map((card) => ({
        projectId,
        cardId: card.id,
        theme: card.theme,
        gameStyle: singleForm.gameStyle,
        cardType: 'event',
        artStyle: singleForm.artStyle,
        aspectRatio: singleForm.aspectRatio,
        attributes: ['Money', 'Sanity', 'Team', 'Hype'],
      }));

      await generateCardsBatch(requests, {
        concurrency: 3,
        onProgress: (completed, total) => {
          setProgress({ current: completed, total });
        },
      });

      const { markStudioCardsGenerated } = await import('../../apps/admin-web/services/studioWorkflow');
      markStudioCardsGenerated(projectId, {
        sourceProjectId: projectId,
        cardCount: batchCards.length,
      });

      alert(`成功生成 ${batchCards.length} 张卡牌！`);
    } catch (err) {
      setError(err instanceof Error ? err.message : '批量生成失败');
      console.error('批量生成错误:', err);
    } finally {
      setIsGenerating(false);
      setProgress({ current: 0, total: 0 });
    }
  };

  const addBatchCard = () => {
    setBatchCards([...batchCards, { id: `card_${Date.now()}`, theme: '' }]);
  };

  const removeBatchCard = (index: number) => {
    setBatchCards(batchCards.filter((_, i) => i !== index));
  };

  const updateBatchCard = (index: number, field: 'id' | 'theme', value: string) => {
    const updated = [...batchCards];
    updated[index][field] = value;
    setBatchCards(updated);
  };

  return (
    <div className="space-y-6">
      {/* 模式切换 */}
      <div className="flex gap-2">
        <button
          onClick={() => setMode('single')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            mode === 'single'
              ? 'bg-purple-600 text-white'
              : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
          }`}
        >
          单卡生成
        </button>
        <button
          onClick={() => setMode('batch')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            mode === 'batch'
              ? 'bg-purple-600 text-white'
              : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
          }`}
        >
          批量生成
        </button>
      </div>

      {/* 单卡生成表单 */}
      {mode === 'single' && (
        <div className="bg-gray-800/50 rounded-xl p-6 space-y-4">
          <h3 className="text-lg font-semibold text-white mb-4">卡牌配置</h3>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                卡牌 ID
              </label>
              <input
                type="text"
                value={singleForm.cardId}
                onChange={(e) => setSingleForm({ ...singleForm, cardId: e.target.value })}
                placeholder="留空自动生成"
                className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                卡牌类型
              </label>
              <select
                value={singleForm.cardType}
                onChange={(e) => setSingleForm({ ...singleForm, cardType: e.target.value })}
                className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-purple-500"
              >
                <option value="event">事件</option>
                <option value="character">角色</option>
                <option value="decision">决策</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                主题
              </label>
              <input
                type="text"
                value={singleForm.theme}
                onChange={(e) => setSingleForm({ ...singleForm, theme: e.target.value })}
                className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                游戏风格
              </label>
              <input
                type="text"
                value={singleForm.gameStyle}
                onChange={(e) => setSingleForm({ ...singleForm, gameStyle: e.target.value })}
                className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                艺术风格
              </label>
              <input
                type="text"
                value={singleForm.artStyle}
                onChange={(e) => setSingleForm({ ...singleForm, artStyle: e.target.value })}
                className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                宽高比
              </label>
              <select
                value={singleForm.aspectRatio}
                onChange={(e) => setSingleForm({ ...singleForm, aspectRatio: e.target.value })}
                className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-purple-500"
              >
                <option value="9:16">9:16 (竖屏)</option>
                <option value="16:9">16:9 (横屏)</option>
                <option value="1:1">1:1 (方形)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              内容提示词（可选）
            </label>
            <textarea
              value={singleForm.contentPrompt}
              onChange={(e) => setSingleForm({ ...singleForm, contentPrompt: e.target.value })}
              placeholder="描述卡牌的具体内容..."
              rows={3}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              图片提示词（可选）
            </label>
            <textarea
              value={singleForm.imagePrompt}
              onChange={(e) => setSingleForm({ ...singleForm, imagePrompt: e.target.value })}
              placeholder="描述图片的具体内容..."
              rows={3}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
            />
          </div>

          <button
            onClick={handleSingleGenerate}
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
                <Wand2 className="w-5 h-5" />
                生成卡牌
              </>
            )}
          </button>
        </div>
      )}

      {/* 批量生成表单 */}
      {mode === 'batch' && (
        <div className="bg-gray-800/50 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white">批量卡牌列表</h3>
            <button
              onClick={addBatchCard}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg flex items-center gap-2 transition-colors"
            >
              <Plus className="w-4 h-4" />
              添加卡牌
            </button>
          </div>

          <div className="space-y-3 max-h-96 overflow-y-auto">
            {batchCards.map((card, index) => (
              <div key={index} className="flex gap-3 items-center bg-gray-900/50 p-3 rounded-lg">
                <input
                  type="text"
                  value={card.id}
                  onChange={(e) => updateBatchCard(index, 'id', e.target.value)}
                  placeholder="卡牌 ID"
                  className="flex-1 px-3 py-2 bg-gray-800 border border-gray-700 rounded text-white text-sm focus:outline-none focus:border-purple-500"
                />
                <input
                  type="text"
                  value={card.theme}
                  onChange={(e) => updateBatchCard(index, 'theme', e.target.value)}
                  placeholder="主题"
                  className="flex-1 px-3 py-2 bg-gray-800 border border-gray-700 rounded text-white text-sm focus:outline-none focus:border-purple-500"
                />
                <button
                  onClick={() => removeBatchCard(index)}
                  className="p-2 bg-red-600/20 hover:bg-red-600/30 text-red-400 rounded transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          {isGenerating && (
            <div className="bg-gray-900/50 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-300">生成进度</span>
                <span className="text-sm text-purple-400">
                  {progress.current} / {progress.total}
                </span>
              </div>
              <div className="w-full bg-gray-700 rounded-full h-2">
                <div
                  className="bg-gradient-to-r from-purple-600 to-pink-600 h-2 rounded-full transition-all"
                  style={{ width: `${(progress.current / progress.total) * 100}%` }}
                />
              </div>
            </div>
          )}

          <button
            onClick={handleBatchGenerate}
            disabled={isGenerating || batchCards.length === 0}
            className="w-full px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 disabled:from-gray-600 disabled:to-gray-600 text-white font-medium rounded-lg transition-all flex items-center justify-center gap-2"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                批量生成中...
              </>
            ) : (
              <>
                <Wand2 className="w-5 h-5" />
                批量生成 ({batchCards.length} 张)
              </>
            )}
          </button>
        </div>
      )}

      {/* 错误提示 */}
      {error && (
        <div className="bg-red-900/20 border border-red-500/50 rounded-lg p-4">
          <p className="text-red-400">{error}</p>
        </div>
      )}

      {/* 生成结果预览 */}
      {result && (
        <div className="bg-gray-800/50 rounded-xl p-6 space-y-4">
          <h3 className="text-lg font-semibold text-white">生成结果</h3>

          <div className="grid grid-cols-2 gap-6">
            {/* 卡牌内容 */}
            <div className="space-y-3">
              <div>
                <h4 className="text-sm font-medium text-gray-400 mb-1">标题</h4>
                <p className="text-white">{result.content.title}</p>
              </div>

              <div>
                <h4 className="text-sm font-medium text-gray-400 mb-1">描述</h4>
                <p className="text-gray-300 text-sm">{result.content.description}</p>
              </div>

              <div>
                <h4 className="text-sm font-medium text-gray-400 mb-1">左选项</h4>
                <p className="text-gray-300 text-sm">{result.content.leftChoice.text}</p>
                <div className="flex gap-2 mt-1">
                  {Object.entries(result.content.leftChoice.effects).map(([key, value]) => {
                    const numValue = typeof value === 'number' ? value : 0;
                    return (
                      <span
                        key={key}
                        className={`text-xs px-2 py-1 rounded ${
                          numValue > 0 ? 'bg-green-900/30 text-green-400' : 'bg-red-900/30 text-red-400'
                        }`}
                      >
                        {key}: {numValue > 0 ? '+' : ''}{numValue}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div>
                <h4 className="text-sm font-medium text-gray-400 mb-1">右选项</h4>
                <p className="text-gray-300 text-sm">{result.content.rightChoice.text}</p>
                <div className="flex gap-2 mt-1">
                  {Object.entries(result.content.rightChoice.effects).map(([key, value]) => {
                    const numValue = typeof value === 'number' ? value : 0;
                    return (
                      <span
                        key={key}
                        className={`text-xs px-2 py-1 rounded ${
                          numValue > 0 ? 'bg-green-900/30 text-green-400' : 'bg-red-900/30 text-red-400'
                        }`}
                      >
                        {key}: {numValue > 0 ? '+' : ''}{numValue}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 图片预览 */}
            <div>
              <h4 className="text-sm font-medium text-gray-400 mb-2">图片</h4>
              {result.image.url ? (
                <img
                  src={result.image.url}
                  alt={result.content.title}
                  className="w-full rounded-lg border border-gray-700"
                />
              ) : (
                <div className="w-full aspect-[9/16] bg-gray-900 rounded-lg border border-gray-700 flex items-center justify-center">
                  <p className="text-gray-500">图片路径: {result.image.path}</p>
                </div>
              )}
            </div>
          </div>

          <div className="flex gap-3">
            <button className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg flex items-center gap-2 transition-colors">
              <Download className="w-4 h-4" />
              导出 JSON
            </button>
            <button className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg flex items-center gap-2 transition-colors">
              <RefreshCw className="w-4 h-4" />
              重新生成
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
