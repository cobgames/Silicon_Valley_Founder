/**
 * 任务队列实现
 * 用于批量处理和并发控制
 */

import type { Task, TaskStatus, TaskPriority } from '../types';

// ============================================================================
// 任务队列
// ============================================================================

export class TaskQueue<T = any> {
  private queue: Task<T>[] = [];
  private running = new Map<string, Task<T>>();
  private completed = new Map<string, Task<T>>();
  private maxConcurrency: number;
  private processing = false;

  constructor(maxConcurrency: number = 3) {
    this.maxConcurrency = maxConcurrency;
  }

  /**
   * 添加任务到队列
   */
  async enqueue(
    type: string,
    request: T,
    priority: TaskPriority = 'normal'
  ): Promise<string> {
    const task: Task<T> = {
      id: this.generateTaskId(),
      type,
      status: 'pending',
      priority,
      request,
      createdAt: Date.now(),
      retries: 0,
    };

    this.queue.push(task);
    this.sortQueue();

    // 自动开始处理
    if (!this.processing) {
      this.process();
    }

    return task.id;
  }

  /**
   * 获取任务状态
   */
  getTask(taskId: string): Task<T> | undefined {
    // 检查运行中的任务
    if (this.running.has(taskId)) {
      return this.running.get(taskId);
    }

    // 检查已完成的任务
    if (this.completed.has(taskId)) {
      return this.completed.get(taskId);
    }

    // 检查队列中的任务
    return this.queue.find(t => t.id === taskId);
  }

  /**
   * 等待任务完成
   */
  async waitForTask(taskId: string, timeout: number = 300000): Promise<Task<T>> {
    const startTime = Date.now();

    while (true) {
      const task = this.getTask(taskId);

      if (!task) {
        throw new Error(`Task not found: ${taskId}`);
      }

      if (task.status === 'completed' || task.status === 'failed') {
        return task;
      }

      if (Date.now() - startTime > timeout) {
        throw new Error(`Task timeout: ${taskId}`);
      }

      await this.sleep(100);
    }
  }

  /**
   * 取消任务
   */
  cancel(taskId: string): boolean {
    // 从队列中移除
    const queueIndex = this.queue.findIndex(t => t.id === taskId);
    if (queueIndex !== -1) {
      const task = this.queue[queueIndex];
      task.status = 'cancelled';
      this.queue.splice(queueIndex, 1);
      this.completed.set(taskId, task);
      return true;
    }

    // 标记运行中的任务为取消（实际取消需要任务支持）
    const runningTask = this.running.get(taskId);
    if (runningTask) {
      runningTask.status = 'cancelled';
      return true;
    }

    return false;
  }

  /**
   * 获取队列统计
   */
  getStats() {
    return {
      pending: this.queue.length,
      running: this.running.size,
      completed: this.completed.size,
      total: this.queue.length + this.running.size + this.completed.size,
    };
  }

  /**
   * 清空队列
   */
  clear(): void {
    this.queue = [];
    this.running.clear();
    this.completed.clear();
  }

  /**
   * 处理队列
   */
  private async process(): Promise<void> {
    this.processing = true;

    while (this.queue.length > 0 || this.running.size > 0) {
      // 如果达到最大并发数，等待
      if (this.running.size >= this.maxConcurrency) {
        await this.sleep(100);
        continue;
      }

      // 获取下一个任务
      const task = this.queue.shift();
      if (!task) {
        await this.sleep(100);
        continue;
      }

      // 开始执行任务
      this.executeTask(task);
    }

    this.processing = false;
  }

  /**
   * 执行单个任务
   */
  private async executeTask(task: Task<T>): Promise<void> {
    task.status = 'running';
    task.startedAt = Date.now();
    this.running.set(task.id, task);

    try {
      // 这里需要实际的任务执行逻辑
      // 由于我们不知道具体的执行函数，这里只是模拟
      console.log(`[TaskQueue] Executing task: ${task.id}`);

      // 任务完成
      task.status = 'completed';
      task.completedAt = Date.now();
    } catch (error) {
      console.error(`[TaskQueue] Task failed: ${task.id}`, error);
      task.status = 'failed';
      task.error = error as Error;
      task.completedAt = Date.now();
    } finally {
      this.running.delete(task.id);
      this.completed.set(task.id, task);
    }
  }

  /**
   * 按优先级排序队列
   */
  private sortQueue(): void {
    const priorityOrder = { high: 0, normal: 1, low: 2 };

    this.queue.sort((a, b) => {
      // 先按优先级
      const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
      if (priorityDiff !== 0) return priorityDiff;

      // 再按创建时间
      return a.createdAt - b.createdAt;
    });
  }

  /**
   * 生成任务 ID
   */
  private generateTaskId(): string {
    return `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * 睡眠工具
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// ============================================================================
// 带执行器的任务队列
// ============================================================================

export type TaskExecutor<TRequest, TResult> = (
  request: TRequest
) => Promise<TResult>;

export class ExecutableTaskQueue<TRequest = any, TResult = any> {
  private queue: Task<TRequest>[] = [];
  private running = new Map<string, Task<TRequest>>();
  private completed = new Map<string, Task<TRequest>>();
  private maxConcurrency: number;
  private processing = false;
  private executors = new Map<string, TaskExecutor<TRequest, TResult>>();

  constructor(maxConcurrency: number = 3) {
    this.maxConcurrency = maxConcurrency;
  }

  /**
   * 注册任务执行器
   */
  registerExecutor(
    type: string,
    executor: TaskExecutor<TRequest, TResult>
  ): void {
    this.executors.set(type, executor);
  }

  /**
   * 添加并执行任务
   */
  async execute(
    type: string,
    request: TRequest,
    priority: TaskPriority = 'normal'
  ): Promise<TResult> {
    const executor = this.executors.get(type);
    if (!executor) {
      throw new Error(`No executor registered for type: ${type}`);
    }

    const task: Task<TRequest> = {
      id: this.generateTaskId(),
      type,
      status: 'pending',
      priority,
      request,
      createdAt: Date.now(),
      retries: 0,
    };

    this.queue.push(task);
    this.sortQueue();

    // 自动开始处理
    if (!this.processing) {
      this.process();
    }

    // 等待任务完成
    return this.waitForTask(task.id);
  }

  /**
   * 批量执行任务
   */
  async executeBatch(
    type: string,
    requests: TRequest[],
    priority: TaskPriority = 'normal'
  ): Promise<TResult[]> {
    const executor = this.executors.get(type);
    if (!executor) {
      throw new Error(`No executor registered for type: ${type}`);
    }

    const tasks: Task<TRequest>[] = requests.map(request => ({
      id: this.generateTaskId(),
      type,
      status: 'pending',
      priority,
      request,
      createdAt: Date.now(),
      retries: 0,
    }));

    this.queue.push(...tasks);
    this.sortQueue();

    // 自动开始处理
    if (!this.processing) {
      this.process();
    }

    // 等待所有任务完成
    return Promise.all(tasks.map(task => this.waitForTask(task.id)));
  }

  /**
   * 获取队列统计
   */
  getStats() {
    return {
      pending: this.queue.length,
      running: this.running.size,
      completed: this.completed.size,
      total: this.queue.length + this.running.size + this.completed.size,
    };
  }

  /**
   * 取消任务
   */
  cancel(taskId: string): boolean {
    // 从队列中移除
    const queueIndex = this.queue.findIndex(t => t.id === taskId);
    if (queueIndex !== -1) {
      const task = this.queue[queueIndex];
      task.status = 'cancelled';
      this.queue.splice(queueIndex, 1);
      this.completed.set(taskId, task);
      return true;
    }

    // 标记运行中的任务为取消
    const runningTask = this.running.get(taskId);
    if (runningTask) {
      runningTask.status = 'cancelled';
      return true;
    }

    return false;
  }

  /**
   * 清空队列
   */
  clear(): void {
    this.queue = [];
    this.running.clear();
    this.completed.clear();
  }

  /**
   * 获取所有活跃任务（队列中 + 运行中）
   */
  getActiveTasks(): Task<TRequest>[] {
    return [
      ...this.queue,
      ...Array.from(this.running.values()),
    ];
  }

  /**
   * 暂停任务（标记为暂停状态）
   */
  pauseTask(taskId: string): boolean {
    const task = this.getTask(taskId);
    if (!task || task.status !== 'pending') {
      return false;
    }
    task.status = 'paused' as TaskStatus;
    return true;
  }

  /**
   * 恢复任务（从暂停状态恢复）
   */
  resumeTask(taskId: string): boolean {
    const task = this.getTask(taskId);
    if (!task || task.status !== ('paused' as TaskStatus)) {
      return false;
    }
    task.status = 'pending';
    return true;
  }

  /**
   * 取消任务（别名方法，与 cancel 一致）
   */
  cancelTask(taskId: string): boolean {
    return this.cancel(taskId);
  }

  /**
   * 删除已完成的任务
   */
  deleteTask(taskId: string): boolean {
    if (this.completed.has(taskId)) {
      this.completed.delete(taskId);
      return true;
    }
    return false;
  }

  /**
   * 等待任务完成
   */
  private async waitForTask(taskId: string, timeout: number = 300000): Promise<TResult> {
    const startTime = Date.now();

    while (true) {
      const task = this.getTask(taskId);

      if (!task) {
        throw new Error(`Task not found: ${taskId}`);
      }

      if (task.status === 'completed') {
        return task.result as TResult;
      }

      if (task.status === 'failed') {
        throw task.error || new Error('Task failed');
      }

      if (task.status === 'cancelled') {
        throw new Error('Task was cancelled');
      }

      if (Date.now() - startTime > timeout) {
        throw new Error(`Task timeout: ${taskId}`);
      }

      await this.sleep(100);
    }
  }

  /**
   * 获取任务状态
   */
  private getTask(taskId: string): Task<TRequest> | undefined {
    // 检查运行中的任务
    if (this.running.has(taskId)) {
      return this.running.get(taskId);
    }

    // 检查已完成的任务
    if (this.completed.has(taskId)) {
      return this.completed.get(taskId);
    }

    // 检查队列中的任务
    return this.queue.find(t => t.id === taskId);
  }

  /**
   * 处理队列
   */
  private async process(): Promise<void> {
    this.processing = true;

    while (this.queue.length > 0 || this.running.size > 0) {
      // 如果达到最大并发数，等待
      if (this.running.size >= this.maxConcurrency) {
        await this.sleep(100);
        continue;
      }

      // 获取下一个任务
      const task = this.queue.shift();
      if (!task) {
        await this.sleep(100);
        continue;
      }

      // 开始执行任务
      this.executeTask(task);
    }

    this.processing = false;
  }

  /**
   * 执行单个任务
   */
  private async executeTask(task: Task<TRequest>): Promise<void> {
    task.status = 'running';
    task.startedAt = Date.now();
    this.running.set(task.id, task);

    try {
      const executor = this.executors.get(task.type);
      if (!executor) {
        throw new Error(`No executor registered for type: ${task.type}`);
      }

      // 执行任务
      const result = await executor(task.request);
      task.result = result;
      task.status = 'completed';
      task.completedAt = Date.now();
    } catch (error) {
      console.error(`[TaskQueue] Task failed: ${task.id}`, error);
      task.status = 'failed';
      task.error = error as Error;
      task.completedAt = Date.now();
    } finally {
      this.running.delete(task.id);
      this.completed.set(task.id, task);
    }
  }

  /**
   * 按优先级排序队列
   */
  private sortQueue(): void {
    const priorityOrder = { high: 0, normal: 1, low: 2 };

    this.queue.sort((a, b) => {
      // 先按优先级
      const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
      if (priorityDiff !== 0) return priorityDiff;

      // 再按创建时间
      return a.createdAt - b.createdAt;
    });
  }

  /**
   * 生成任务 ID
   */
  private generateTaskId(): string {
    return `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * 睡眠工具
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// ============================================================================
// 全局任务队列实例
// ============================================================================

let globalTaskQueue: ExecutableTaskQueue | null = null;

export function getTaskQueue(maxConcurrency?: number): ExecutableTaskQueue {
  if (!globalTaskQueue) {
    globalTaskQueue = new ExecutableTaskQueue(maxConcurrency || 3);
  }
  return globalTaskQueue;
}

export function setTaskQueue(queue: ExecutableTaskQueue): void {
  globalTaskQueue = queue;
}

// ============================================================================
// 便捷函数
// ============================================================================

/**
 * 获取所有活跃任务
 */
export function getActiveTasks(): any[] {
  const queue = getTaskQueue();
  return queue.getActiveTasks();
}

/**
 * 暂停任务
 */
export function pauseTask(taskId: string): boolean {
  const queue = getTaskQueue();
  return queue.pauseTask(taskId);
}

/**
 * 恢复任务
 */
export function resumeTask(taskId: string): boolean {
  const queue = getTaskQueue();
  return queue.resumeTask(taskId);
}

/**
 * 取消任务
 */
export function cancelTask(taskId: string): boolean {
  const queue = getTaskQueue();
  return queue.cancelTask(taskId);
}

/**
 * 删除任务
 */
export function deleteTask(taskId: string): boolean {
  const queue = getTaskQueue();
  return queue.deleteTask(taskId);
}
