/**
 * 基础设施层使用示例
 */

import { getCache, getRateLimiter, getProviderRateLimiter, getTaskQueue, withRetry } from './';

// ============================================================================
// 示例 1: 使用缓存
// ============================================================================

async function example1_useCache() {
  console.log('示例 1: 使用缓存');

  const cache = getCache();

  // 设置缓存
  await cache.set('my-key', { data: 'some value' }, 3600);

  // 获取缓存
  const value = await cache.get('my-key');
  console.log('缓存值:', value);

  // 检查缓存统计
  const stats = await cache.getStats();
  console.log('缓存统计:', stats);
}

// ============================================================================
// 示例 2: 使用速率限制
// ============================================================================

async function example2_useRateLimit() {
  console.log('示例 2: 使用速率限制');

  const limiter = getRateLimiter({
    requestsPerMinute: 10,
  });

  // 执行带速率限制的操作
  for (let i = 0; i < 15; i++) {
    await limiter.execute('my-api', async () => {
      console.log(`请求 ${i + 1} 执行中...`);
      return `结果 ${i + 1}`;
    });
  }

  console.log('所有请求完成（自动限速）');
}

// ============================================================================
// 示例 3: 使用提供商速率限制
// ============================================================================

async function example3_useProviderRateLimit() {
  console.log('示例 3: 使用提供商速率限制');

  const limiter = getProviderRateLimiter();

  // 为不同提供商设置不同的限制
  limiter.setProviderLimit('gemini', { requestsPerMinute: 60 });
  limiter.setProviderLimit('openai', { requestsPerMinute: 50 });

  // 执行带提供商限制的操作
  await limiter.executeWithProviderLimit('gemini', async () => {
    console.log('调用 Gemini API...');
    return 'Gemini 结果';
  });

  await limiter.executeWithProviderLimit('openai', async () => {
    console.log('调用 OpenAI API...');
    return 'OpenAI 结果';
  });
}

// ============================================================================
// 示例 4: 使用任务队列
// ============================================================================

async function example4_useTaskQueue() {
  console.log('示例 4: 使用任务队列');

  const queue = getTaskQueue(2); // 最大并发数为 2

  // 注册执行器
  queue.registerExecutor('text', async (request: any) => {
    console.log('处理文本请求:', request);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return `文本结果: ${request.prompt}`;
  });

  queue.registerExecutor('image', async (request: any) => {
    console.log('处理图片请求:', request);
    await new Promise((resolve) => setTimeout(resolve, 2000));
    return `图片结果: ${request.prompt}`;
  });

  // 批量执行任务
  const requests = [{ prompt: '生成文本 1' }, { prompt: '生成文本 2' }, { prompt: '生成文本 3' }];

  const results = await queue.executeBatch('text', requests, 'normal');
  console.log('批量结果:', results);

  // 查看队列统计
  const stats = queue.getStats();
  console.log('队列统计:', stats);
}

// ============================================================================
// 示例 5: 使用重试机制
// ============================================================================

async function example5_useRetry() {
  console.log('示例 5: 使用重试机制');

  let attempts = 0;

  const result = await withRetry(
    async () => {
      attempts++;
      console.log(`尝试 ${attempts}...`);

      // 模拟前两次失败
      if (attempts < 3) {
        throw new Error('临时错误');
      }

      return '成功结果';
    },
    {
      maxAttempts: 5,
      backoffMs: 500,
      backoffMultiplier: 2,
    },
  );

  console.log('最终结果:', result);
  console.log(`总共尝试了 ${attempts} 次`);
}

// ============================================================================
// 示例 6: 组合使用（缓存 + 速率限制 + 重试）
// ============================================================================

async function example6_combined() {
  console.log('示例 6: 组合使用');

  const cache = getCache();
  const limiter = getProviderRateLimiter();

  async function fetchData(key: string): Promise<any> {
    // 1. 先检查缓存
    const cached = await cache.get(key);
    if (cached) {
      console.log('从缓存返回:', key);
      return cached;
    }

    // 2. 应用速率限制
    return limiter.executeWithProviderLimit('gemini', async () => {
      // 3. 带重试的 API 调用
      return withRetry(
        async () => {
          console.log('调用 API:', key);
          // 模拟 API 调用
          const result = { data: `结果 for ${key}` };

          // 4. 缓存结果
          await cache.set(key, result, 3600);

          return result;
        },
        {
          maxAttempts: 3,
          backoffMs: 1000,
        },
      );
    });
  }

  // 第一次调用（会调用 API）
  const result1 = await fetchData('test-key');
  console.log('结果 1:', result1);

  // 第二次调用（从缓存返回）
  const result2 = await fetchData('test-key');
  console.log('结果 2:', result2);
}

// ============================================================================
// 示例 7: 批量生成带进度追踪
// ============================================================================

async function example7_batchWithProgress() {
  console.log('示例 7: 批量生成带进度追踪');

  const queue = getTaskQueue(3);

  // 注册执行器
  queue.registerExecutor('image', async (request: any) => {
    console.log(`开始生成: ${request.id}`);
    await new Promise((resolve) => setTimeout(resolve, 2000));
    return { id: request.id, url: `image_${request.id}.png` };
  });

  // 创建 10 个任务
  const requests = Array.from({ length: 10 }, (_, i) => ({
    id: `card_${i + 1}`,
    prompt: `卡牌 ${i + 1}`,
  }));

  // 启动批量生成
  const resultsPromise = queue.executeBatch('image', requests);

  // 定期检查进度
  const progressInterval = setInterval(() => {
    const stats = queue.getStats();
    const progress = (
      (stats.completed / (stats.pending + stats.running + stats.completed)) *
      100
    ).toFixed(1);
    console.log(
      `进度: ${progress}% (待处理: ${stats.pending}, 进行中: ${stats.running}, 已完成: ${stats.completed})`,
    );
  }, 500);

  // 等待完成
  const results = await resultsPromise;
  clearInterval(progressInterval);

  console.log('所有任务完成:', results.length);
}

// ============================================================================
// 运行示例
// ============================================================================

async function runInfrastructureExamples() {
  try {
    // 取消注释以运行特定示例
    // await example1_useCache();
    // await example2_useRateLimit();
    // await example3_useProviderRateLimit();
    // await example4_useTaskQueue();
    // await example5_useRetry();
    // await example6_combined();
    // await example7_batchWithProgress();

    console.log('所有示例完成！');
  } catch (error) {
    console.error('示例失败:', error);
  }
}

// 导出供其他文件使用
export {
  example1_useCache,
  example2_useRateLimit,
  example3_useProviderRateLimit,
  example4_useTaskQueue,
  example5_useRetry,
  example6_combined,
  example7_batchWithProgress,
  runInfrastructureExamples,
};
