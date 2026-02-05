/**
 * 游戏构建器组件
 * 用于构建完整的游戏配置（故事 + 卡牌）
 */

import React, { useState } from 'react';
import { Gamepad2, Loader2, Download, CheckCircle, AlertCircle } from 'lucide-react';
import type { GameBuildRequest, GameBuildResult } from '../../services/ai';

interface GameBuilderProps {
  projectId: string;
}

type BuildStage = 'story' | 'cards' | 'assembly' | 'validation' | 'complete';

export const GameBuilder: React.FC<GameBuilderProps> = ({ projectId }) => {
  const [isBuilding, setIsBuilding] = useState(false);
  const [currentStage, setCurrentStage] = useState<BuildStage | null>(null);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [result, setResult] = useState<GameBuildResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [buildLog, setBuildLog] = useState<string[]>([]);

  const [form, setForm] = useState({
    gameName: 'Silicon Valley 创业记',
    theme: 'Silicon Valley 创业',
    genre: '模拟经营',
    setting: '现代科技行业，充满机遇与挑战',
    numCards: 20,
    maxTurns: 30,
    attributes: [
      { name: 'Money', icon: '💰', color: '#10b981', initialValue: 50 },
      { name: 'Sanity', icon: '🧠', color: '#8b5cf6', initialValue: 50 },
      { name: 'Team', icon: '👥', color: '#3b82f6', initialValue: 50 },
      { name: 'Hype', icon: '🚀', color: '#f59e0b', initialValue: 50 },
    ],
  });

  const addAttribute = () => {
    setForm({
      ...form,
      attributes: [
        ...form.attributes,
        { name: '', icon: '❓', color: '#6b7280', initialValue: 50 },
      ],
    });
  };

  const removeAttribute = (index: number) => {
    setForm({
      ...form,
      attributes: form.attributes.filter((_, i) => i !== index),
    });
  };

  const updateAttribute = (index: number, field: keyof typeof form.attributes[0], value: any) => {
    const updated = [...form.attributes];
    updated[index] = { ...updated[index], [field]: value };
    setForm({ ...form, attributes: updated });
  };

  const addLog = (message: string) => {
    setBuildLog((prev) => [...prev, `[${new Date().toLocaleTimeString()}] ${message}`]);
  };

  const handleBuild = async () => {
    setIsBuilding(true);
    setError(null);
    setResult(null);
    setBuildLog([]);
    setCurrentStage('story');

    try {
      const { buildGame } = await import('../../services/ai');

      const request: GameBuildRequest = {
        projectId,
        gameName: form.gameName,
        theme: form.theme,
        genre: form.genre,
        setting: form.setting,
        attributes: form.attributes,
        numCards: form.numCards,
        maxTurns: form.maxTurns,
        onProgress: (stage, current, total) => {
          setCurrentStage(stage as BuildStage);
          setProgress({ current, total });
          addLog(`${stage}: ${current}/${total}`);
        },
      };

      addLog('开始构建游戏...');
      const gameResult = await buildGame(request);
      setResult(gameResult);
      setCurrentStage('complete');
      addLog('游戏构建完成！');
    } catch (err) {
      setError(err instanceof Error ? err.message : '构建失败');
      addLog(`错误: ${err instanceof Error ? err.message : '构建失败'}`);
      console.error('游戏构建错误:', err);
    } finally {
      setIsBuilding(false);
    }
  };

  const getStageLabel = (stage: BuildStage) => {
    const labels: Record<BuildStage, string> = {
      story: '生成故事',
      cards: '生成卡牌',
      assembly: '组装配置',
      validation: '验证配置',
      complete: '完成',
    };
    return labels[stage];
  };

  const stages: BuildStage[] = ['story', 'cards', 'assembly', 'validation', 'complete'];

  return (
    <div className="space-y-6">
      {/* 配置表单 */}
      <div className="bg-gray-800/50 rounded-xl p-6 space-y-4">
        <h3 className="text-lg font-semibold text-white mb-4">游戏配置</h3>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              游戏名称
            </label>
            <input
              type="text"
              value={form.gameName}
              onChange={(e) => setForm({ ...form, gameName: e.target.value })}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-purple-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              主题
            </label>
            <input
              type="text"
              value={form.theme}
              onChange={(e) => setForm({ ...form, theme: e.target.value })}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-purple-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              类型
            </label>
            <input
              type="text"
              value={form.genre}
              onChange={(e) => setForm({ ...form, genre: e.target.value })}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-purple-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              卡牌数量
            </label>
            <input
              type="number"
              value={form.numCards}
              onChange={(e) => setForm({ ...form, numCards: parseInt(e.target.value) })}
              min={5}
              max={100}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-purple-500"
            />
          </div>

          <div className="col-span-2">
            <label className="block text-sm font-medium text-gray-300 mb-2">
              背景设定
            </label>
            <textarea
              value={form.setting}
              onChange={(e) => setForm({ ...form, setting: e.target.value })}
              rows={3}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-purple-500"
            />
          </div>
        </div>

        {/* 属性配置 */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <label className="text-sm font-medium text-gray-300">
              游戏属性
            </label>
            <button
              onClick={addAttribute}
              className="px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white text-sm rounded transition-colors"
            >
              添加属性
            </button>
          </div>

          <div className="space-y-2">
            {form.attributes.map((attr, index) => (
              <div key={index} className="flex gap-2 items-center bg-gray-900/50 p-3 rounded-lg">
                <input
                  type="text"
                  value={attr.name}
                  onChange={(e) => updateAttribute(index, 'name', e.target.value)}
                  placeholder="属性名"
                  className="flex-1 px-3 py-2 bg-gray-800 border border-gray-700 rounded text-white text-sm focus:outline-none focus:border-purple-500"
                />
                <input
                  type="text"
                  value={attr.icon}
                  onChange={(e) => updateAttribute(index, 'icon', e.target.value)}
                  placeholder="图标"
                  className="w-16 px-3 py-2 bg-gray-800 border border-gray-700 rounded text-white text-sm text-center focus:outline-none focus:border-purple-500"
                />
                <input
                  type="color"
                  value={attr.color}
                  onChange={(e) => updateAttribute(index, 'color', e.target.value)}
                  className="w-12 h-10 bg-gray-800 border border-gray-700 rounded cursor-pointer"
                />
                <input
                  type="number"
                  value={attr.initialValue}
                  onChange={(e) => updateAttribute(index, 'initialValue', parseInt(e.target.value))}
                  min={0}
                  max={100}
                  className="w-20 px-3 py-2 bg-gray-800 border border-gray-700 rounded text-white text-sm focus:outline-none focus:border-purple-500"
                />
                <button
                  onClick={() => removeAttribute(index)}
                  className="p-2 bg-red-600/20 hover:bg-red-600/30 text-red-400 rounded transition-colors"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>

        <button
          onClick={handleBuild}
          disabled={isBuilding}
          className="w-full px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 disabled:from-gray-600 disabled:to-gray-600 text-white font-medium rounded-lg transition-all flex items-center justify-center gap-2"
        >
          {isBuilding ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              构建中...
            </>
          ) : (
            <>
              <Gamepad2 className="w-5 h-5" />
              开始构建游戏
            </>
          )}
        </button>
      </div>

      {/* 构建进度 */}
      {isBuilding && currentStage && (
        <div className="bg-gray-800/50 rounded-xl p-6 space-y-4">
          <h3 className="text-lg font-semibold text-white mb-4">构建进度</h3>

          {/* 阶段指示器 */}
          <div className="flex items-center justify-between">
            {stages.map((stage, index) => {
              const isCurrent = stage === currentStage;
              const isComplete = stages.indexOf(currentStage) > index;

              return (
                <React.Fragment key={stage}>
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                        isComplete
                          ? 'bg-green-600'
                          : isCurrent
                          ? 'bg-purple-600 animate-pulse'
                          : 'bg-gray-700'
                      }`}
                    >
                      {isComplete ? (
                        <CheckCircle className="w-5 h-5 text-white" />
                      ) : (
                        <span className="text-white text-sm">{index + 1}</span>
                      )}
                    </div>
                    <span className="text-xs text-gray-400 mt-2">{getStageLabel(stage)}</span>
                  </div>
                  {index < stages.length - 1 && (
                    <div
                      className={`flex-1 h-1 mx-2 transition-all ${
                        isComplete ? 'bg-green-600' : 'bg-gray-700'
                      }`}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>

          {/* 进度条 */}
          {progress.total > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-300">{getStageLabel(currentStage)}</span>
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

          {/* 构建日志 */}
          <div className="bg-gray-900/50 rounded-lg p-4 max-h-48 overflow-y-auto">
            <div className="space-y-1 font-mono text-xs">
              {buildLog.map((log, index) => (
                <div key={index} className="text-gray-400">
                  {log}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 错误提示 */}
      {error && (
        <div className="bg-red-900/20 border border-red-500/50 rounded-lg p-4 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-red-400 font-medium">构建失败</p>
            <p className="text-red-300 text-sm mt-1">{error}</p>
          </div>
        </div>
      )}

      {/* 构建结果 */}
      {result && (
        <div className="bg-gray-800/50 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-3 mb-4">
            <CheckCircle className="w-6 h-6 text-green-400" />
            <h3 className="text-lg font-semibold text-white">构建完成！</h3>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gray-900/50 rounded-lg p-4">
              <h4 className="text-sm font-medium text-gray-400 mb-2">游戏信息</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-400">名称:</span>
                  <span className="text-white">{result.config.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">卡牌数:</span>
                  <span className="text-white">{result.config.cards.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">结局数:</span>
                  <span className="text-white">{result.config.story.endings.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">事件数:</span>
                  <span className="text-white">{result.config.story.narrativeEvents.length}</span>
                </div>
              </div>
            </div>

            <div className="bg-gray-900/50 rounded-lg p-4">
              <h4 className="text-sm font-medium text-gray-400 mb-2">构建统计</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-400">耗时:</span>
                  <span className="text-white">{result.buildTime}ms</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">错误:</span>
                  <span className={result.errors.length > 0 ? 'text-red-400' : 'text-green-400'}>
                    {result.errors.length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">警告:</span>
                  <span className={result.warnings.length > 0 ? 'text-yellow-400' : 'text-green-400'}>
                    {result.warnings.length}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 错误和警告 */}
          {(result.errors.length > 0 || result.warnings.length > 0) && (
            <div className="space-y-2">
              {result.errors.map((err, index) => (
                <div key={index} className="bg-red-900/20 border border-red-500/50 rounded p-3 text-sm text-red-400">
                  {err}
                </div>
              ))}
              {result.warnings.map((warn, index) => (
                <div key={index} className="bg-yellow-900/20 border border-yellow-500/50 rounded p-3 text-sm text-yellow-400">
                  {warn}
                </div>
              ))}
            </div>
          )}

          {/* 操作按钮 */}
          <div className="flex gap-3">
            <button className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg flex items-center gap-2 transition-colors">
              <Download className="w-4 h-4" />
              导出 JSON
            </button>
            <button className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg flex items-center gap-2 transition-colors">
              <Download className="w-4 h-4" />
              导出游戏引擎格式
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
