/**
 * AI 内容生成工作室
 * 用于管理和生成游戏内容（卡牌、故事、完整游戏）
 */

import React, { useState } from 'react';
import { Wand2, FileText, Gamepad2, Settings, History, List } from 'lucide-react';
import { CardGenerator } from './CardGenerator';
import { StoryGenerator } from './StoryGenerator';
import { GameBuilder } from './GameBuilder';
import { SettingsPanel } from './SettingsPanel';
import { GenerationHistoryViewer } from './GenerationHistoryViewer';
import { BatchTaskMonitor } from './BatchTaskMonitor';

type StudioTab = 'cards' | 'story' | 'game' | 'batch' | 'history' | 'settings';

interface AIContentStudioProps {
  projectId?: string;
  onClose?: () => void;
  embedded?: boolean;
  showHeader?: boolean;
  onProjectRegistered?: (projectId: string) => void;
}

export const AIContentStudio: React.FC<AIContentStudioProps> = ({
  projectId = 'sv-founder',
  onClose,
  embedded = false,
  showHeader = true,
  onProjectRegistered,
}) => {
  const [activeTab, setActiveTab] = useState<StudioTab>('cards');

  const tabs = [
    { id: 'cards' as StudioTab, label: '卡牌生成', icon: Wand2 },
    { id: 'story' as StudioTab, label: '故事生成', icon: FileText },
    { id: 'game' as StudioTab, label: '游戏构建', icon: Gamepad2 },
    { id: 'batch' as StudioTab, label: '批量任务', icon: List },
    { id: 'history' as StudioTab, label: '生成历史', icon: History },
    { id: 'settings' as StudioTab, label: '配置', icon: Settings },
  ];

  const rootClass = embedded
    ? 'w-full h-full'
    : 'fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4';
  const shellClass = embedded
    ? 'bg-gradient-to-br from-gray-900 to-gray-800 w-full h-full flex flex-col overflow-hidden border border-gray-700'
    : 'bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl shadow-2xl w-full max-w-7xl h-[90vh] flex flex-col overflow-hidden border border-gray-700';

  return (
    <div className={rootClass}>
      <div className={shellClass}>
        {/* 头部 */}
        {showHeader && (
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-700 bg-gray-900/50">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                <Wand2 className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">AI 内容生成工作室</h1>
                <p className="text-sm text-gray-400">项目: {projectId}</p>
              </div>
            </div>

            {onClose && (
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-white transition-colors"
              >
                关闭
              </button>
            )}
          </div>
        )}

        {/* 主体内容 */}
        <div className="flex flex-1 overflow-hidden">
          {/* 侧边栏导航 */}
          <div className="w-64 bg-gray-900/30 border-r border-gray-700 p-4 space-y-2">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;

              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`
                    w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all
                    ${
                      isActive
                        ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg'
                        : 'bg-gray-800/50 text-gray-300 hover:bg-gray-800 hover:text-white'
                    }
                  `}
                >
                  <Icon className="w-5 h-5" />
                  <span className="font-medium">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* 内容区域 */}
          <div className="flex-1 overflow-auto p-6">
            {activeTab === 'cards' && (
              <div>
                <h2 className="text-2xl font-bold mb-6 text-white">卡牌生成</h2>
                <CardGenerator projectId={projectId} />
              </div>
            )}

            {activeTab === 'story' && (
              <div>
                <h2 className="text-2xl font-bold mb-6 text-white">故事生成</h2>
                <StoryGenerator projectId={projectId} />
              </div>
            )}

            {activeTab === 'game' && (
              <div>
                <h2 className="text-2xl font-bold mb-6 text-white">游戏构建</h2>
                <GameBuilder projectId={projectId} onProjectRegistered={onProjectRegistered} />
              </div>
            )}

            {activeTab === 'batch' && (
              <div>
                <h2 className="text-2xl font-bold mb-6 text-white">批量任务</h2>
                <BatchTaskMonitor projectId={projectId} />
              </div>
            )}

            {activeTab === 'history' && (
              <div>
                <h2 className="text-2xl font-bold mb-6 text-white">生成历史</h2>
                <GenerationHistoryViewer projectId={projectId} />
              </div>
            )}

            {activeTab === 'settings' && (
              <div>
                <h2 className="text-2xl font-bold mb-6 text-white">配置</h2>
                <SettingsPanel projectId={projectId} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
