/**
 * Batch Generation Service
 * 批量生成和管理 AI 内容
 */

import type { CardGenerationRequest, CardGenerationResult } from './cardGenerator';
import type { ImageGenerationRequest, ImageGenerationResponse } from '../types';
import { generateCardsBatch } from './cardGenerator';
import { generateImage } from './imageGenerator';

// ============================================================================
// Types
// ============================================================================

export interface BatchJob<TRequest = any, TResult = any> {
  id: string;
  type: 'cards' | 'images' | 'text';
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';
  requests: TRequest[];
  results: TResult[];
  errors: Array<{ index: number; error: string }>;
  progress: {
    total: number;
    completed: number;
    failed: number;
  };
  metadata: {
    createdAt: number;
    startedAt?: number;
    completedAt?: number;
    estimatedTimeRemaining?: number;
  };
}

export interface BatchJobOptions {
  concurrency?: number;
  retryFailed?: boolean;
  maxRetries?: number;
  onProgress?: (job: BatchJob) => void;
  onComplete?: (job: BatchJob) => void;
  onError?: (job: BatchJob, error: Error) => void;
}

// ============================================================================
// Batch Job Management
// ============================================================================

const activeBatchJobs = new Map<string, BatchJob>();

/**
 * 创建批量任务
 */
export function createBatchJob<TRequest, TResult>(
  type: 'cards' | 'images' | 'text',
  requests: TRequest[],
): BatchJob<TRequest, TResult> {
  const jobId = `batch_${type}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  const job: BatchJob<TRequest, TResult> = {
    id: jobId,
    type,
    status: 'pending',
    requests,
    results: [],
    errors: [],
    progress: {
      total: requests.length,
      completed: 0,
      failed: 0,
    },
    metadata: {
      createdAt: Date.now(),
    },
  };

  activeBatchJobs.set(jobId, job);

  return job;
}

/**
 * 获取批量任务
 */
export function getBatchJob(jobId: string): BatchJob | undefined {
  return activeBatchJobs.get(jobId);
}

/**
 * 获取所有批量任务
 */
export function getAllBatchJobs(): BatchJob[] {
  return Array.from(activeBatchJobs.values());
}

/**
 * 取消批量任务
 */
export function cancelBatchJob(jobId: string): boolean {
  const job = activeBatchJobs.get(jobId);
  if (job && job.status === 'running') {
    job.status = 'cancelled';
    return true;
  }
  return false;
}

/**
 * 删除批量任务
 */
export function deleteBatchJob(jobId: string): boolean {
  return activeBatchJobs.delete(jobId);
}

// ============================================================================
// Batch Card Generation
// ============================================================================

/**
 * 批量生成卡牌
 */
export async function batchGenerateCards(
  requests: CardGenerationRequest[],
  options?: BatchJobOptions,
): Promise<BatchJob<CardGenerationRequest, CardGenerationResult>> {
  const job = createBatchJob<CardGenerationRequest, CardGenerationResult>('cards', requests);

  console.log(`[BatchService] Starting batch card generation: ${job.id}`);
  console.log(`[BatchService] Total cards: ${requests.length}`);

  job.status = 'running';
  job.metadata.startedAt = Date.now();

  try {
    const results = await generateCardsBatch(requests, {
      concurrency: options?.concurrency || 3,
      onProgress: (completed, total) => {
        job.progress.completed = completed;

        // 估算剩余时间
        if (job.metadata.startedAt) {
          const elapsed = Date.now() - job.metadata.startedAt;
          const avgTimePerCard = elapsed / completed;
          const remaining = total - completed;
          job.metadata.estimatedTimeRemaining = Math.round(avgTimePerCard * remaining);
        }

        if (options?.onProgress) {
          options.onProgress(job);
        }
      },
    });

    job.results = results;
    job.status = 'completed';
    job.metadata.completedAt = Date.now();

    console.log(`[BatchService] Batch card generation completed: ${job.id}`);
    console.log(`[BatchService] Success: ${results.length}/${requests.length}`);

    if (options?.onComplete) {
      options.onComplete(job);
    }
  } catch (error) {
    job.status = 'failed';
    job.metadata.completedAt = Date.now();

    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`[BatchService] Batch card generation failed: ${errorMessage}`);

    if (options?.onError) {
      options.onError(job, error as Error);
    }
  }

  return job;
}

// ============================================================================
// Batch Image Generation
// ============================================================================

/**
 * 批量生成图片
 */
export async function batchGenerateImages(
  requests: ImageGenerationRequest[],
  options?: BatchJobOptions,
): Promise<BatchJob<ImageGenerationRequest, ImageGenerationResponse>> {
  const job = createBatchJob<ImageGenerationRequest, ImageGenerationResponse>('images', requests);

  console.log(`[BatchService] Starting batch image generation: ${job.id}`);
  console.log(`[BatchService] Total images: ${requests.length}`);

  job.status = 'running';
  job.metadata.startedAt = Date.now();

  try {
    const concurrency = options?.concurrency || 3;
    const results: ImageGenerationResponse[] = [];
    const errors: Array<{ index: number; error: string }> = [];

    // 使用任务队列进行批量生成
    const { getTaskQueue } = await import('../infrastructure/queue');
    const queue = getTaskQueue(concurrency);

    // 注册图片生成执行器
    queue.registerExecutor('image', async (request: ImageGenerationRequest) => {
      const result = await generateImage(request.prompt, {
        negativePrompt: request.negativePrompt,
        width: request.width,
        height: request.height,
        aspectRatio: request.aspectRatio,
      });

      // Convert to ImageGenerationResponse format
      return {
        images: [
          {
            url: result.url,
            base64: result.base64,
            width: request.width || 1024,
            height: request.height || 1024,
            seed: request.seed,
          },
        ],
        metadata: {
          model: 'unknown',
        },
      } as ImageGenerationResponse;
    });

    // 提交所有任务
    const taskPromises = requests.map((request, index) =>
      queue
        .execute('image', request, 'normal')
        .then((result) => {
          results[index] = result;
          job.progress.completed++;

          // 估算剩余时间
          if (job.metadata.startedAt) {
            const elapsed = Date.now() - job.metadata.startedAt;
            const avgTimePerImage = elapsed / job.progress.completed;
            const remaining = job.progress.total - job.progress.completed;
            job.metadata.estimatedTimeRemaining = Math.round(avgTimePerImage * remaining);
          }

          if (options?.onProgress) {
            options.onProgress(job);
          }

          return result;
        })
        .catch((error) => {
          const errorMessage = error instanceof Error ? error.message : String(error);
          errors.push({ index, error: errorMessage });
          job.progress.failed++;

          if (options?.onProgress) {
            options.onProgress(job);
          }

          return null;
        }),
    );

    // 等待所有任务完成
    await Promise.all(taskPromises);

    job.results = results.filter((r) => r !== null) as ImageGenerationResponse[];
    job.errors = errors;
    job.status = errors.length === requests.length ? 'failed' : 'completed';
    job.metadata.completedAt = Date.now();

    console.log(`[BatchService] Batch image generation completed: ${job.id}`);
    console.log(`[BatchService] Success: ${job.results.length}/${requests.length}`);
    console.log(`[BatchService] Failed: ${errors.length}`);

    if (options?.onComplete) {
      options.onComplete(job);
    }
  } catch (error) {
    job.status = 'failed';
    job.metadata.completedAt = Date.now();

    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`[BatchService] Batch image generation failed: ${errorMessage}`);

    if (options?.onError) {
      options.onError(job, error as Error);
    }
  }

  return job;
}

// ============================================================================
// Batch Retry
// ============================================================================

/**
 * 重试失败的批量任务
 */
export async function retryFailedBatchJob(
  jobId: string,
  options?: BatchJobOptions,
): Promise<BatchJob | null> {
  const originalJob = activeBatchJobs.get(jobId);

  if (!originalJob) {
    console.error(`[BatchService] Job not found: ${jobId}`);
    return null;
  }

  if (originalJob.errors.length === 0) {
    console.log(`[BatchService] No failed items to retry in job: ${jobId}`);
    return originalJob;
  }

  console.log(
    `[BatchService] Retrying ${originalJob.errors.length} failed items from job: ${jobId}`,
  );

  // 提取失败的请求
  const failedRequests = originalJob.errors.map((e) => originalJob.requests[e.index]);

  // 根据任务类型重试
  let retryJob: BatchJob;

  switch (originalJob.type) {
    case 'cards':
      retryJob = await batchGenerateCards(failedRequests as CardGenerationRequest[], options);
      break;

    case 'images':
      retryJob = await batchGenerateImages(failedRequests as ImageGenerationRequest[], options);
      break;

    default:
      console.error(`[BatchService] Unsupported job type for retry: ${originalJob.type}`);
      return null;
  }

  console.log(`[BatchService] Retry completed: ${retryJob.id}`);

  return retryJob;
}

// ============================================================================
// Batch Statistics
// ============================================================================

/**
 * 获取批量任务统计
 */
export function getBatchStatistics(): {
  total: number;
  pending: number;
  running: number;
  completed: number;
  failed: number;
  cancelled: number;
} {
  const jobs = Array.from(activeBatchJobs.values());

  return {
    total: jobs.length,
    pending: jobs.filter((j) => j.status === 'pending').length,
    running: jobs.filter((j) => j.status === 'running').length,
    completed: jobs.filter((j) => j.status === 'completed').length,
    failed: jobs.filter((j) => j.status === 'failed').length,
    cancelled: jobs.filter((j) => j.status === 'cancelled').length,
  };
}

/**
 * 清理已完成的批量任务
 */
export function cleanupCompletedJobs(olderThanMs: number = 3600000): number {
  const now = Date.now();
  let cleaned = 0;

  for (const [jobId, job] of activeBatchJobs.entries()) {
    if (
      (job.status === 'completed' || job.status === 'failed' || job.status === 'cancelled') &&
      job.metadata.completedAt &&
      now - job.metadata.completedAt > olderThanMs
    ) {
      activeBatchJobs.delete(jobId);
      cleaned++;
    }
  }

  console.log(`[BatchService] Cleaned up ${cleaned} old batch jobs`);

  return cleaned;
}

// ============================================================================
// Batch Export
// ============================================================================

/**
 * 导出批量任务结果
 */
export function exportBatchJobResults(jobId: string): string | null {
  const job = activeBatchJobs.get(jobId);

  if (!job) {
    return null;
  }

  const exportData = {
    jobId: job.id,
    type: job.type,
    status: job.status,
    progress: job.progress,
    results: job.results,
    errors: job.errors,
    metadata: job.metadata,
  };

  return JSON.stringify(exportData, null, 2);
}

/**
 * 导出所有批量任务
 */
export function exportAllBatchJobs(): string {
  const jobs = Array.from(activeBatchJobs.values());

  const exportData = jobs.map((job) => ({
    jobId: job.id,
    type: job.type,
    status: job.status,
    progress: job.progress,
    metadata: job.metadata,
  }));

  return JSON.stringify(exportData, null, 2);
}
