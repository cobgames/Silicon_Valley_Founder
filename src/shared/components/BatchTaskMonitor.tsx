/**
 * 批量任务监控组件
 * 用于监控和管理批量 AI 生成任务
 */

import React, { useState, useEffect } from 'react';
import {
  List,
  Play,
  Pause,
  Square,
  Trash2,
  AlertCircle,
  CheckCircle,
  Clock,
  Loader2,
  BarChart3,
} from 'lucide-react';

interface BatchTaskMonitorProps {
  projectId: string;
}

// 任务状态类型
type TaskStatus = 'pending' | 'running' | 'completed' | 'failed' | 'paused' | 'cancelled';

// 批量任务类型
interface BatchTask {
  id: string;
  name: string;
  type: 'cards' | 'images' | 'stories' | 'game';
  status: TaskStatus;
  progress: {
    current: number;
    total: number;
    percentage: number;
  };
  stats: {
    succeeded: number;
    failed: number;
    pending: number;
  };
  startTime?: number;
  endTime?: number;
  errors: Array<{
    itemId: string;
    message: string;
    timestamp: number;
  }>;
  config: {
    concurrency: number;
    retryAttempts: number;
  };
}

export const BatchTaskMonitor: React.FC<BatchTaskMonitorProps> = ({ projectId }) => {
  const [tasks, setTasks] = useState<BatchTask[]>([]);
  const [selectedTask, setSelectedTask] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // 加载任务列表
  useEffect(() => {
    loadTasks();

    // 每 2 秒刷新一次正在运行的任务
    const interval = setInterval(() => {
      const hasRunningTasks = tasks.some((t) => t.status === 'running');
      if (hasRunningTasks) {
        loadTasks();
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [projectId]);

  const loadTasks = async () => {
    setIsLoading(true);
    try {
      // 动态导入任务队列服务
      const { getActiveTasks } = await import('@shared/services/ai/infrastructure/queue');
      const activeTasks = getActiveTasks();
      setTasks(activeTasks as any);
    } catch (err) {
      console.error('加载任务失败:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePause = async (taskId: string) => {
    try {
      const { pauseTask } = await import('@shared/services/ai/infrastructure/queue');
      await pauseTask(taskId);
      loadTasks();
    } catch (err) {
      alert('暂停任务失败: ' + (err instanceof Error ? err.message : '未知错误'));
    }
  };

  const handleResume = async (taskId: string) => {
    try {
      const { resumeTask } = await import('@shared/services/ai/infrastructure/queue');
      await resumeTask(taskId);
      loadTasks();
    } catch (err) {
      alert('恢复任务失败: ' + (err instanceof Error ? err.message : '未知错误'));
    }
  };

  const handleCancel = async (taskId: string) => {
    if (!confirm('确定要取消这个任务吗？已完成的部分将保留。')) return;

    try {
      const { cancelTask } = await import('@shared/services/ai/infrastructure/queue');
      await cancelTask(taskId);
      loadTasks();
    } catch (err) {
      alert('取消任务失败: ' + (err instanceof Error ? err.message : '未知错误'));
    }
  };

  const handleDelete = async (taskId: string) => {
    if (!confirm('确定要删除这个任务记录吗？')) return;

    try {
      const { deleteTask } = await import('@shared/services/ai/infrastructure/queue');
      await deleteTask(taskId);
      setTasks(tasks.filter((t) => t.id !== taskId));
      if (selectedTask === taskId) {
        setSelectedTask(null);
      }
    } catch (err) {
      alert('删除任务失败: ' + (err instanceof Error ? err.message : '未知错误'));
    }
  };

  const getStatusIcon = (status: TaskStatus) => {
    switch (status) {
      case 'running':
        return <Loader2 className="w-5 h-5 text-blue-400 animate-spin" />;
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-400" />;
      case 'failed':
        return <AlertCircle className="w-5 h-5 text-red-400" />;
      case 'paused':
        return <Pause className="w-5 h-5 text-yellow-400" />;
      case 'cancelled':
        return <Square className="w-5 h-5 text-gray-400" />;
      default:
        return <Clock className="w-5 h-5 text-gray-400" />;
    }
  };

  const getStatusLabel = (status: TaskStatus) => {
    const labels: Record<TaskStatus, string> = {
      pending: '等待中',
      running: '运行中',
      completed: '已完成',
      failed: '失败',
      paused: '已暂停',
      cancelled: '已取消',
    };
    return labels[status];
  };

  const getStatusColor = (status: TaskStatus) => {
    const colors: Record<TaskStatus, string> = {
      pending: 'bg-gray-700 text-gray-300',
      running: 'bg-blue-900/30 text-blue-400',
      completed: 'bg-green-900/30 text-green-400',
      failed: 'bg-red-900/30 text-red-400',
      paused: 'bg-yellow-900/30 text-yellow-400',
      cancelled: 'bg-gray-700 text-gray-400',
    };
    return colors[status];
  };

  const getTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      cards: '卡牌生成',
      images: '图片生成',
      stories: '故事生成',
      game: '游戏构建',
    };
    return labels[type] || type;
  };

  const formatDuration = (startTime?: number, endTime?: number) => {
    if (!startTime) return '-';
    const end = endTime || Date.now();
    const duration = Math.floor((end - startTime) / 1000);
    const minutes = Math.floor(duration / 60);
    const seconds = duration % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const selectedTaskData = tasks.find((t) => t.id === selectedTask);

  return (
    <div className="space-y-6">
      {/* 统计概览 */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-gray-800/50 rounded-xl p-4">
          <div className="flex items-center gap-3 mb-2">
            <List className="w-5 h-5 text-gray-400" />
            <span className="text-sm text-gray-400">总任务数</span>
          </div>
          <div className="text-2xl font-bold text-white">{tasks.length}</div>
        </div>

        <div className="bg-gray-800/50 rounded-xl p-4">
          <div className="flex items-center gap-3 mb-2">
            <Loader2 className="w-5 h-5 text-blue-400" />
            <span className="text-sm text-gray-400">运行中</span>
          </div>
          <div className="text-2xl font-bold text-blue-400">
            {tasks.filter((t) => t.status === 'running').length}
          </div>
        </div>

        <div className="bg-gray-800/50 rounded-xl p-4">
          <div className="flex items-center gap-3 mb-2">
            <CheckCircle className="w-5 h-5 text-green-400" />
            <span className="text-sm text-gray-400">已完成</span>
          </div>
          <div className="text-2xl font-bold text-green-400">
            {tasks.filter((t) => t.status === 'completed').length}
          </div>
        </div>

        <div className="bg-gray-800/50 rounded-xl p-4">
          <div className="flex items-center gap-3 mb-2">
            <AlertCircle className="w-5 h-5 text-red-400" />
            <span className="text-sm text-gray-400">失败</span>
          </div>
          <div className="text-2xl font-bold text-red-400">
            {tasks.filter((t) => t.status === 'failed').length}
          </div>
        </div>
      </div>

      {/* 任务列表 */}
      <div className="bg-gray-800/50 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white">任务列表</h3>
          <button
            onClick={loadTasks}
            disabled={isLoading}
            className="px-3 py-1 bg-gray-700 hover:bg-gray-600 text-white text-sm rounded transition-colors disabled:opacity-50"
          >
            刷新
          </button>
        </div>

        {tasks.length === 0 ? (
          <div className="text-center py-12">
            <List className="w-12 h-12 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400">暂无批量任务</p>
          </div>
        ) : (
          <div className="space-y-3">
            {tasks.map((task) => (
              <div
                key={task.id}
                className={`bg-gray-900/50 rounded-lg p-4 cursor-pointer transition-all ${
                  selectedTask === task.id ? 'ring-2 ring-purple-500' : 'hover:bg-gray-900/70'
                }`}
                onClick={() => setSelectedTask(task.id)}
              >
                <div className="flex items-center gap-4">
                  {getStatusIcon(task.status)}

                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-1">
                      <span className="font-medium text-white">{task.name}</span>
                      <span className={`text-xs px-2 py-1 rounded ${getStatusColor(task.status)}`}>
                        {getStatusLabel(task.status)}
                      </span>
                      <span className="text-xs text-gray-500">{getTypeLabel(task.type)}</span>
                    </div>

                    {/* 进度条 */}
                    <div className="mb-2">
                      <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
                        <span>
                          {task.progress.current} / {task.progress.total}
                        </span>
                        <span>{task.progress.percentage}%</span>
                      </div>
                      <div className="w-full bg-gray-700 rounded-full h-2">
                        <div
                          className="bg-gradient-to-r from-purple-600 to-pink-600 h-2 rounded-full transition-all"
                          style={{ width: `${task.progress.percentage}%` }}
                        />
                      </div>
                    </div>

                    {/* 统计信息 */}
                    <div className="flex items-center gap-4 text-xs">
                      <span className="text-green-400">✓ {task.stats.succeeded}</span>
                      <span className="text-red-400">✗ {task.stats.failed}</span>
                      <span className="text-gray-400">⏳ {task.stats.pending}</span>
                      <span className="text-gray-500 ml-auto">
                        {formatDuration(task.startTime, task.endTime)}
                      </span>
                    </div>
                  </div>

                  {/* 操作按钮 */}
                  <div className="flex items-center gap-2">
                    {task.status === 'running' && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handlePause(task.id);
                        }}
                        className="p-2 bg-yellow-600/20 hover:bg-yellow-600/30 text-yellow-400 rounded transition-colors"
                        title="暂停"
                      >
                        <Pause className="w-4 h-4" />
                      </button>
                    )}

                    {task.status === 'paused' && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleResume(task.id);
                        }}
                        className="p-2 bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 rounded transition-colors"
                        title="恢复"
                      >
                        <Play className="w-4 h-4" />
                      </button>
                    )}

                    {(task.status === 'running' || task.status === 'paused') && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCancel(task.id);
                        }}
                        className="p-2 bg-gray-700 hover:bg-gray-600 text-white rounded transition-colors"
                        title="取消"
                      >
                        <Square className="w-4 h-4" />
                      </button>
                    )}

                    {(task.status === 'completed' ||
                      task.status === 'failed' ||
                      task.status === 'cancelled') && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(task.id);
                        }}
                        className="p-2 bg-red-600/20 hover:bg-red-600/30 text-red-400 rounded transition-colors"
                        title="删除"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 任务详情 */}
      {selectedTaskData && (
        <div className="bg-gray-800/50 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-white mb-4">任务详情</h3>

          <div className="space-y-4">
            {/* 基本信息 */}
            <div className="bg-gray-900/50 rounded-lg p-4">
              <h4 className="text-sm font-medium text-gray-400 mb-3">基本信息</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-400">任务 ID:</span>
                  <span className="text-white ml-2">{selectedTaskData.id}</span>
                </div>
                <div>
                  <span className="text-gray-400">任务类型:</span>
                  <span className="text-white ml-2">{getTypeLabel(selectedTaskData.type)}</span>
                </div>
                <div>
                  <span className="text-gray-400">并发数:</span>
                  <span className="text-white ml-2">{selectedTaskData.config.concurrency}</span>
                </div>
                <div>
                  <span className="text-gray-400">重试次数:</span>
                  <span className="text-white ml-2">{selectedTaskData.config.retryAttempts}</span>
                </div>
                <div>
                  <span className="text-gray-400">开始时间:</span>
                  <span className="text-white ml-2">
                    {selectedTaskData.startTime
                      ? new Date(selectedTaskData.startTime).toLocaleString('zh-CN')
                      : '-'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400">结束时间:</span>
                  <span className="text-white ml-2">
                    {selectedTaskData.endTime
                      ? new Date(selectedTaskData.endTime).toLocaleString('zh-CN')
                      : '-'}
                  </span>
                </div>
              </div>
            </div>

            {/* 错误日志 */}
            {selectedTaskData.errors.length > 0 && (
              <div className="bg-gray-900/50 rounded-lg p-4">
                <h4 className="text-sm font-medium text-red-400 mb-3">
                  错误日志 ({selectedTaskData.errors.length})
                </h4>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {selectedTaskData.errors.map((error, index) => (
                    <div
                      key={index}
                      className="bg-red-900/20 border border-red-500/50 rounded p-3 text-sm"
                    >
                      <div className="flex items-start justify-between mb-1">
                        <span className="text-red-400 font-medium">{error.itemId}</span>
                        <span className="text-xs text-gray-500">
                          {new Date(error.timestamp).toLocaleTimeString('zh-CN')}
                        </span>
                      </div>
                      <p className="text-red-300 text-xs">{error.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 统计图表 */}
            <div className="bg-gray-900/50 rounded-lg p-4">
              <h4 className="text-sm font-medium text-gray-400 mb-3 flex items-center gap-2">
                <BarChart3 className="w-4 h-4" />
                统计信息
              </h4>
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-400 mb-1">
                    {selectedTaskData.stats.succeeded}
                  </div>
                  <div className="text-xs text-gray-400">成功</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-red-400 mb-1">
                    {selectedTaskData.stats.failed}
                  </div>
                  <div className="text-xs text-gray-400">失败</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-gray-400 mb-1">
                    {selectedTaskData.stats.pending}
                  </div>
                  <div className="text-xs text-gray-400">待处理</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
