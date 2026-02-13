/**
 * 游戏构建器组件
 * 用于构建完整游戏配置，并可一键注册为可运行项目。
 */

import React, { useMemo, useState } from 'react';
import { Gamepad2, Loader2, Download, CheckCircle, AlertCircle, Play } from 'lucide-react';
import type { GameBuildRequest, GameBuildResult } from '../../services/ai';
import { ProjectContainer } from '../../views/ProjectContainer';
import { markStudioBuildGenerated } from '../../apps/admin-web/services/studioWorkflow';
import { registerBuiltGameAsRuntimeProject } from '../../apps/admin-web/services/studioProject';

interface GameBuilderProps {
  projectId: string;
  onProjectRegistered?: (projectId: string) => void;
}

type BuildStage = 'story' | 'cards' | 'assembly' | 'validation' | 'complete';

function downloadFile(filename: string, payload: string, mimeType = 'application/json') {
  const blob = new Blob([payload], { type: mimeType });
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(href);
}

export const GameBuilder: React.FC<GameBuilderProps> = ({ projectId, onProjectRegistered }) => {
  const [isBuilding, setIsBuilding] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [currentStage, setCurrentStage] = useState<BuildStage | null>(null);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [result, setResult] = useState<GameBuildResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [buildLog, setBuildLog] = useState<string[]>([]);
  const [buildDurationMs, setBuildDurationMs] = useState<number | null>(null);
  const [runtimeProjectId, setRuntimeProjectId] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);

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

  const warnings = useMemo(() => {
    if (!result) return [];
    const maybeWarnings = (result as any).warnings;
    return Array.isArray(maybeWarnings) ? maybeWarnings : [];
  }, [result]);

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

  const registerRuntimeProject = async (buildResult: GameBuildResult) => {
    setIsRegistering(true);
    try {
      const registration = registerBuiltGameAsRuntimeProject(projectId, buildResult);
      setRuntimeProjectId(registration.projectId);
      addLog(`已注册运行时项目: ${registration.projectId}`);
      onProjectRegistered?.(registration.projectId);
      return registration.projectId;
    } finally {
      setIsRegistering(false);
    }
  };

  const handleBuild = async (autoRegister = false) => {
    const startedAt = Date.now();
    setIsBuilding(true);
    setError(null);
    setResult(null);
    setBuildLog([]);
    setBuildDurationMs(null);
    setRuntimeProjectId(null);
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
      const duration = Date.now() - startedAt;
      setBuildDurationMs(duration);
      setResult(gameResult);
      setCurrentStage('complete');
      addLog('游戏构建完成。');

      // 记录构建阶段完成，用于发布门禁中的流程检查（仅记录，不强制标记为 studio 管理项目）。
      markStudioBuildGenerated(projectId, {
        projectTitle: gameResult.config.name,
        sourceProjectId: projectId,
        managedByStudio: false,
        cardCount: gameResult.config.cards.length,
        includeStory: true,
        includeCards: true,
      });

      if (autoRegister) {
        const newProjectId = await registerRuntimeProject(gameResult);
        if (newProjectId) setShowPreview(true);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : '构建失败';
      setError(message);
      addLog(`错误: ${message}`);
      console.error('游戏构建错误:', err);
    } finally {
      setIsBuilding(false);
    }
  };

  const handleRegisterCurrentResult = async () => {
    if (!result) return;
    try {
      await registerRuntimeProject(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : '注册失败';
      setError(message);
      addLog(`错误: ${message}`);
    }
  };

  const handleExportConfig = () => {
    if (!result) return;
    downloadFile(
      `${result.config.id || 'studio_project'}_config.json`,
      JSON.stringify(result.config, null, 2)
    );
  };

  const handleExportEnginePayload = async () => {
    if (!result) return;
    const { exportForGameEngine } = await import('../../services/ai');
    const payload = exportForGameEngine(result.config);
    downloadFile(
      `${result.config.id || 'studio_project'}_engine_payload.json`,
      JSON.stringify(payload, null, 2)
    );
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
              onChange={(e) => setForm({ ...form, numCards: parseInt(e.target.value, 10) || 0 })}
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
                  onChange={(e) => updateAttribute(index, 'initialValue', parseInt(e.target.value, 10) || 50)}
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <button
            onClick={() => handleBuild(false)}
            disabled={isBuilding || isRegistering}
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
                开始构建
              </>
            )}
          </button>
          <button
            onClick={() => handleBuild(true)}
            disabled={isBuilding || isRegistering}
            className="w-full px-6 py-3 bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-700 hover:to-cyan-700 disabled:from-gray-600 disabled:to-gray-600 text-white font-medium rounded-lg transition-all flex items-center justify-center gap-2"
          >
            {(isBuilding || isRegistering) ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                处理中...
              </>
            ) : (
              <>
                <Play className="w-5 h-5" />
                构建并注册可运行项目
              </>
            )}
          </button>
        </div>
      </div>

      {/* 构建进度 */}
      {isBuilding && currentStage && (
        <div className="bg-gray-800/50 rounded-xl p-6 space-y-4">
          <h3 className="text-lg font-semibold text-white mb-4">构建进度</h3>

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
                  style={{ width: `${Math.min(100, (progress.current / progress.total) * 100)}%` }}
                />
              </div>
            </div>
          )}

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
            <h3 className="text-lg font-semibold text-white">构建完成</h3>
            {runtimeProjectId && (
              <span className="text-xs px-2 py-1 rounded bg-emerald-900/40 text-emerald-300 border border-emerald-700/40">
                已注册: {runtimeProjectId}
              </span>
            )}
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
                  <span className="text-white">{buildDurationMs ?? '--'}ms</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">错误:</span>
                  <span className={result.errors.length > 0 ? 'text-red-400' : 'text-green-400'}>
                    {result.errors.length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">警告:</span>
                  <span className={warnings.length > 0 ? 'text-yellow-400' : 'text-green-400'}>
                    {warnings.length}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {(result.errors.length > 0 || warnings.length > 0) && (
            <div className="space-y-2">
              {result.errors.map((err, index) => (
                <div key={index} className="bg-red-900/20 border border-red-500/50 rounded p-3 text-sm text-red-400">
                  {err}
                </div>
              ))}
              {warnings.map((warn: string, index: number) => (
                <div key={index} className="bg-yellow-900/20 border border-yellow-500/50 rounded p-3 text-sm text-yellow-400">
                  {warn}
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg flex items-center gap-2 transition-colors"
              onClick={handleExportConfig}
            >
              <Download className="w-4 h-4" />
              导出 JSON
            </button>
            <button
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg flex items-center gap-2 transition-colors"
              onClick={handleExportEnginePayload}
            >
              <Download className="w-4 h-4" />
              导出游戏引擎格式
            </button>
            <button
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center gap-2 transition-colors disabled:opacity-60"
              onClick={handleRegisterCurrentResult}
              disabled={isRegistering}
            >
              {isRegistering ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              注册为可运行项目
            </button>
            {runtimeProjectId && (
              <button
                className="px-4 py-2 bg-cyan-600 hover:bg-cyan-700 text-white rounded-lg flex items-center gap-2 transition-colors"
                onClick={() => setShowPreview(true)}
              >
                <Play className="w-4 h-4" />
                立即试玩
              </button>
            )}
          </div>
        </div>
      )}

      {showPreview && runtimeProjectId && (
        <div className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full h-full bg-black rounded-xl border border-gray-700 overflow-hidden flex flex-col">
            <div className="px-4 py-3 bg-gray-900 border-b border-gray-800 flex items-center justify-between">
              <div className="text-sm text-gray-200 font-semibold">
                试玩项目: {runtimeProjectId}
              </div>
              <button
                className="px-3 py-1.5 rounded bg-gray-700 text-white text-sm hover:bg-gray-600"
                onClick={() => setShowPreview(false)}
              >
                关闭试玩
              </button>
            </div>
            <div className="flex-1 min-h-0">
              <ProjectContainer
                projectId={runtimeProjectId}
                onExit={() => setShowPreview(false)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
