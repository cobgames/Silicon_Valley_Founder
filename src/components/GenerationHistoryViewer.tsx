/**
 * 生成历史查看器组件
 * 用于查看和管理 AI 生成的历史记录
 */

import React, { useState, useEffect } from 'react';
import { History, Search, Filter, Eye, Download, Trash2, RefreshCw, ChevronDown, ChevronRight } from 'lucide-react';

interface GenerationHistoryViewerProps {
  projectId: string;
}

// 生成记录类型（简化版，实际应该从 services/ai/storage/types.ts 导入）
interface GenerationRecord {
  id: string;
  projectId: string;
  assetType: 'card' | 'role' | 'ending';
  assetId: string;

  stage1: {
    input: {
      gameStyle: string;
      cardContext: string;
      themeId: string;
    };
    output: {
      enhancedPrompt: string;
      negativePrompt?: string;
    };
    model: string;
    timestamp: number;
  };

  stage2: {
    input: {
      prompt: string;
      params: any;
    };
    output: {
      rawImagePath: string;
      seed?: number;
    };
    model: string;
    timestamp: number;
  };

  stage3: {
    operations: Array<{
      type: 'resize' | 'compress' | 'convert';
      params: any;
    }>;
    output: {
      processedImagePath: string;
    };
    timestamp: number;
  };

  finalAsset: {
    path: string;
    url?: string;
  };

  metadata: {
    createdAt: number;
    createdBy: string;
    tags: string[];
    version: number;
  };
}

type FilterType = 'all' | 'card' | 'role' | 'ending';
type SortType = 'newest' | 'oldest' | 'type';

export const GenerationHistoryViewer: React.FC<GenerationHistoryViewerProps> = ({ projectId }) => {
  const [records, setRecords] = useState<GenerationRecord[]>([]);
  const [filteredRecords, setFilteredRecords] = useState<GenerationRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<FilterType>('all');
  const [sortType, setSortType] = useState<SortType>('newest');
  const [expandedRecords, setExpandedRecords] = useState<Set<string>>(new Set());

  // 加载生成历史
  useEffect(() => {
    loadHistory();
  }, [projectId]);

  // 应用筛选和排序
  useEffect(() => {
    let filtered = [...records];

    // 按类型筛选
    if (filterType !== 'all') {
      filtered = filtered.filter(r => r.assetType === filterType);
    }

    // 按搜索词筛选
    if (searchQuery) {
      filtered = filtered.filter(r =>
        r.assetId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.stage1.output.enhancedPrompt.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // 排序
    filtered.sort((a, b) => {
      switch (sortType) {
        case 'newest':
          return b.metadata.createdAt - a.metadata.createdAt;
        case 'oldest':
          return a.metadata.createdAt - b.metadata.createdAt;
        case 'type':
          return a.assetType.localeCompare(b.assetType);
        default:
          return 0;
      }
    });

    setFilteredRecords(filtered);
  }, [records, filterType, searchQuery, sortType]);

  const loadHistory = async () => {
    setIsLoading(true);
    setError(null);

    try {
      // 动态导入生成历史服务
      const { getGenerationHistory } = await import('../../services/ai/storage/GenerationHistory');

      const history = await getGenerationHistory({
        projectId,
      });

      setRecords(history);
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载历史失败');
      console.error('加载生成历史错误:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleExpand = (recordId: string) => {
    const newExpanded = new Set(expandedRecords);
    if (newExpanded.has(recordId)) {
      newExpanded.delete(recordId);
    } else {
      newExpanded.add(recordId);
    }
    setExpandedRecords(newExpanded);
  };

  const handleDelete = async (recordId: string) => {
    if (!confirm('确定要删除这条生成记录吗？')) return;

    try {
      const { deleteGenerationRecord } = await import('../../services/ai/storage/GenerationHistory');
      await deleteGenerationRecord(recordId);
      setRecords(records.filter(r => r.id !== recordId));
    } catch (err) {
      alert('删除失败: ' + (err instanceof Error ? err.message : '未知错误'));
    }
  };

  const handleRegenerate = async (record: GenerationRecord) => {
    if (!confirm('确定要使用相同参数重新生成吗？')) return;

    try {
      const { generateCardImageWithPipeline } = await import('../../services/ai');

      await generateCardImageWithPipeline({
        projectId: record.projectId,
        assetType: record.assetType,
        assetId: record.assetId,
        promptGeneration: record.stage1.input,
        imageGeneration: record.stage2.input.params,
        postProcessing: {
          resize: { width: 512, height: 910 },
          format: 'webp',
          quality: 85,
        },
      });

      alert('重新生成成功！');
      loadHistory(); // 刷新列表
    } catch (err) {
      alert('重新生成失败: ' + (err instanceof Error ? err.message : '未知错误'));
    }
  };

  const handleExport = (record: GenerationRecord) => {
    const dataStr = JSON.stringify(record, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `generation_${record.id}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const getAssetTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      card: '卡牌',
      role: '角色',
      ending: '结局',
    };
    return labels[type] || type;
  };

  const formatTimestamp = (timestamp: number) => {
    return new Date(timestamp).toLocaleString('zh-CN');
  };

  return (
    <div className="space-y-6">
      {/* 工具栏 */}
      <div className="bg-gray-800/50 rounded-xl p-4">
        <div className="flex items-center gap-4 mb-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索资源 ID 或提示词..."
              className="w-full pl-10 pr-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
            />
          </div>

          <button
            onClick={loadHistory}
            disabled={isLoading}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg flex items-center gap-2 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            刷新
          </button>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-gray-400" />
            <span className="text-sm text-gray-400">类型:</span>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as FilterType)}
              className="px-3 py-1 bg-gray-900 border border-gray-700 rounded text-white text-sm focus:outline-none focus:border-purple-500"
            >
              <option value="all">全部</option>
              <option value="card">卡牌</option>
              <option value="role">角色</option>
              <option value="ending">结局</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-400">排序:</span>
            <select
              value={sortType}
              onChange={(e) => setSortType(e.target.value as SortType)}
              className="px-3 py-1 bg-gray-900 border border-gray-700 rounded text-white text-sm focus:outline-none focus:border-purple-500"
            >
              <option value="newest">最新优先</option>
              <option value="oldest">最旧优先</option>
              <option value="type">按类型</option>
            </select>
          </div>

          <div className="ml-auto text-sm text-gray-400">
            共 {filteredRecords.length} 条记录
          </div>
        </div>
      </div>

      {/* 错误提示 */}
      {error && (
        <div className="bg-red-900/20 border border-red-500/50 rounded-lg p-4">
          <p className="text-red-400">{error}</p>
        </div>
      )}

      {/* 加载状态 */}
      {isLoading && (
        <div className="text-center py-12">
          <RefreshCw className="w-8 h-8 text-purple-400 animate-spin mx-auto mb-4" />
          <p className="text-gray-400">加载中...</p>
        </div>
      )}

      {/* 记录列表 */}
      {!isLoading && filteredRecords.length === 0 && (
        <div className="text-center py-12">
          <History className="w-12 h-12 text-gray-600 mx-auto mb-4" />
          <p className="text-gray-400">暂无生成记录</p>
        </div>
      )}

      {!isLoading && filteredRecords.length > 0 && (
        <div className="space-y-3">
          {filteredRecords.map((record) => {
            const isExpanded = expandedRecords.has(record.id);

            return (
              <div key={record.id} className="bg-gray-800/50 rounded-xl overflow-hidden">
                {/* 记录头部 */}
                <div className="p-4 flex items-center gap-4">
                  <button
                    onClick={() => toggleExpand(record.id)}
                    className="text-gray-400 hover:text-white transition-colors"
                  >
                    {isExpanded ? (
                      <ChevronDown className="w-5 h-5" />
                    ) : (
                      <ChevronRight className="w-5 h-5" />
                    )}
                  </button>

                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-1">
                      <span className="font-medium text-white">{record.assetId}</span>
                      <span className="text-xs px-2 py-1 bg-purple-900/30 text-purple-400 rounded">
                        {getAssetTypeLabel(record.assetType)}
                      </span>
                      <span className="text-xs text-gray-500">
                        v{record.metadata.version}
                      </span>
                    </div>
                    <div className="text-sm text-gray-400">
                      {formatTimestamp(record.metadata.createdAt)}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleRegenerate(record)}
                      className="p-2 bg-gray-700 hover:bg-gray-600 text-white rounded transition-colors"
                      title="重新生成"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleExport(record)}
                      className="p-2 bg-gray-700 hover:bg-gray-600 text-white rounded transition-colors"
                      title="导出"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(record.id)}
                      className="p-2 bg-red-600/20 hover:bg-red-600/30 text-red-400 rounded transition-colors"
                      title="删除"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* 展开的详细信息 */}
                {isExpanded && (
                  <div className="border-t border-gray-700 p-4 space-y-4">
                    {/* 阶段 1: 提示词生成 */}
                    <div className="bg-gray-900/50 rounded-lg p-4">
                      <h4 className="text-sm font-medium text-purple-400 mb-3">
                        阶段 1: 提示词生成
                      </h4>
                      <div className="space-y-2 text-sm">
                        <div>
                          <span className="text-gray-400">模型:</span>
                          <span className="text-white ml-2">{record.stage1.model}</span>
                        </div>
                        <div>
                          <span className="text-gray-400">游戏风格:</span>
                          <span className="text-white ml-2">{record.stage1.input.gameStyle}</span>
                        </div>
                        <div>
                          <span className="text-gray-400">卡牌语义:</span>
                          <span className="text-white ml-2">{record.stage1.input.cardContext}</span>
                        </div>
                        <div>
                          <span className="text-gray-400">增强提示词:</span>
                          <div className="mt-1 p-2 bg-gray-800 rounded text-gray-300 text-xs">
                            {record.stage1.output.enhancedPrompt}
                          </div>
                        </div>
                        {record.stage1.output.negativePrompt && (
                          <div>
                            <span className="text-gray-400">负面提示词:</span>
                            <div className="mt-1 p-2 bg-gray-800 rounded text-gray-300 text-xs">
                              {record.stage1.output.negativePrompt}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* 阶段 2: 图片生成 */}
                    <div className="bg-gray-900/50 rounded-lg p-4">
                      <h4 className="text-sm font-medium text-pink-400 mb-3">
                        阶段 2: 图片生成
                      </h4>
                      <div className="space-y-2 text-sm">
                        <div>
                          <span className="text-gray-400">模型:</span>
                          <span className="text-white ml-2">{record.stage2.model}</span>
                        </div>
                        {record.stage2.output.seed && (
                          <div>
                            <span className="text-gray-400">随机种子:</span>
                            <span className="text-white ml-2">{record.stage2.output.seed}</span>
                          </div>
                        )}
                        <div>
                          <span className="text-gray-400">原始图片:</span>
                          <span className="text-white ml-2 text-xs">{record.stage2.output.rawImagePath}</span>
                        </div>
                      </div>
                    </div>

                    {/* 阶段 3: 后处理 */}
                    <div className="bg-gray-900/50 rounded-lg p-4">
                      <h4 className="text-sm font-medium text-blue-400 mb-3">
                        阶段 3: 后处理
                      </h4>
                      <div className="space-y-2 text-sm">
                        <div>
                          <span className="text-gray-400">操作:</span>
                          <div className="mt-1 flex flex-wrap gap-2">
                            {record.stage3.operations.map((op, idx) => (
                              <span key={idx} className="px-2 py-1 bg-gray-800 rounded text-xs text-gray-300">
                                {op.type}
                              </span>
                            ))}
                          </div>
                        </div>
                        <div>
                          <span className="text-gray-400">处理后图片:</span>
                          <span className="text-white ml-2 text-xs">{record.stage3.output.processedImagePath}</span>
                        </div>
                      </div>
                    </div>

                    {/* 最终资源 */}
                    <div className="bg-gray-900/50 rounded-lg p-4">
                      <h4 className="text-sm font-medium text-green-400 mb-3">
                        最终资源
                      </h4>
                      <div className="space-y-2 text-sm">
                        <div>
                          <span className="text-gray-400">路径:</span>
                          <span className="text-white ml-2 text-xs">{record.finalAsset.path}</span>
                        </div>
                        {record.finalAsset.url && (
                          <div>
                            <span className="text-gray-400">URL:</span>
                            <a
                              href={record.finalAsset.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-purple-400 hover:text-purple-300 ml-2 text-xs underline"
                            >
                              查看图片
                            </a>
                          </div>
                        )}
                        {record.metadata.tags.length > 0 && (
                          <div>
                            <span className="text-gray-400">标签:</span>
                            <div className="mt-1 flex flex-wrap gap-2">
                              {record.metadata.tags.map((tag, idx) => (
                                <span key={idx} className="px-2 py-1 bg-gray-800 rounded text-xs text-gray-300">
                                  {tag}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
