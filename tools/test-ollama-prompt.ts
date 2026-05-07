#!/usr/bin/env tsx
/**
 * Ollama + PromptEnhancer 验证脚本
 *
 * 验证内容：
 *   1. Ollama 连通性
 *   2. OllamaTextProvider 基础文本生成
 *   3. PromptEnhancer 图片提示词优化
 *
 * 运行方式：
 *   npm run test:ollama
 */

// ============================================================================
// 配置
// ============================================================================

const OLLAMA_BASE_URL = 'http://localhost:11434';
const OLLAMA_MODEL = 'qwen3:30b';

// ============================================================================
// 工具函数
// ============================================================================

const log = {
  section: (title: string) => {
    console.log('\n' + '='.repeat(60));
    console.log(`📋 ${title}`);
    console.log('='.repeat(60));
  },
  step: (step: string) => console.log(`\n▶️  ${step}`),
  info: (msg: string) => console.log(`   ℹ️  ${msg}`),
  success: (msg: string) => console.log(`   ✅ ${msg}`),
  error: (msg: string) => console.error(`   ❌ ${msg}`),
  data: (label: string, value: any) => console.log(`   📊 ${label}: ${value}`),
};

// ============================================================================
// 测试 1: Ollama 连通性
// ============================================================================

async function testOllamaConnection(): Promise<boolean> {
  log.section('测试 1: Ollama 连通性');

  try {
    log.step('检查 Ollama 服务');
    const resp = await fetch(`${OLLAMA_BASE_URL}/api/tags`);
    if (!resp.ok) {
      log.error(`Ollama 服务返回 ${resp.status}`);
      return false;
    }

    const data = await resp.json();
    const models = data.models?.map((m: any) => m.name) ?? [];
    log.success(`Ollama 运行中，共 ${models.length} 个模型`);
    models.forEach((m: string) => log.info(`模型: ${m}`));

    const hasModel = models.includes(OLLAMA_MODEL);
    if (hasModel) {
      log.success(`目标模型 ${OLLAMA_MODEL} 已就绪`);
    } else {
      log.error(`未找到目标模型 ${OLLAMA_MODEL}`);
      log.info(`可用模型: ${models.join(', ')}`);
    }
    return hasModel;
  } catch (error) {
    log.error(`无法连接 Ollama: ${error instanceof Error ? error.message : String(error)}`);
    log.info('请确认 Ollama 正在运行: ollama serve');
    return false;
  }
}

// ============================================================================
// 测试 2: OllamaTextProvider 基础文本生成
// ============================================================================

async function testBasicTextGeneration(): Promise<boolean> {
  log.section('测试 2: OllamaTextProvider 基础文本生成');

  try {
    log.step('实例化 OllamaTextProvider');
    const { OllamaTextProvider } =
      await import('@shared/services/ai/providers/text/OllamaTextProvider.js');

    const provider = new OllamaTextProvider({
      baseUrl: OLLAMA_BASE_URL,
      model: OLLAMA_MODEL,
      timeout: 120000,
    });
    log.success(`Provider 创建成功: ${provider.name}`);

    log.step('验证配置');
    await provider.validateConfig();
    log.success('配置验证通过');

    log.step('发送简单文本生成请求（可能需要 10-60 秒）');
    const startTime = Date.now();

    const response = await provider.generate({
      prompt: '用一句话介绍"硅谷创业者"这个游戏主题',
      temperature: 0.7,
      maxTokens: 1024,
    });

    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    log.success(`生成完成，耗时 ${duration} 秒`);
    log.data('回复内容', response.text.substring(0, 300));
    if (response.metadata?.thinking) {
      log.data('思考过程', response.metadata.thinking.substring(0, 150) + '...');
    }
    log.data('Prompt Tokens', response.usage?.promptTokens ?? 'N/A');
    log.data('Completion Tokens', response.usage?.completionTokens ?? 'N/A');

    return true;
  } catch (error) {
    log.error(`基础文本生成失败: ${error instanceof Error ? error.message : String(error)}`);
    if (error instanceof Error && error.stack) {
      console.error(error.stack);
    }
    return false;
  }
}

// ============================================================================
// 测试 3: JSON 格式输出
// ============================================================================

async function testJsonOutput(): Promise<boolean> {
  log.section('测试 3: JSON 格式输出');

  try {
    log.step('实例化 OllamaTextProvider');
    const { OllamaTextProvider } =
      await import('@shared/services/ai/providers/text/OllamaTextProvider.js');

    const provider = new OllamaTextProvider({
      baseUrl: OLLAMA_BASE_URL,
      model: OLLAMA_MODEL,
      timeout: 120000,
    });

    log.step('请求 JSON 格式输出（这是 PromptEnhancer 所依赖的能力）');
    const startTime = Date.now();

    const response = await provider.generate({
      prompt: `Generate a JSON object with two fields:
- "enhancedPrompt": a detailed image generation prompt for "a Silicon Valley startup founder working late at night in a small office"
- "negativePrompt": elements to avoid in the image

Output ONLY valid JSON, no other text.`,
      systemPrompt: 'You are a prompt engineer. Always respond with valid JSON only.',
      temperature: 0.7,
      maxTokens: 2048,
      format: 'json',
    });

    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    log.success(`生成完成，耗时 ${duration} 秒`);
    log.data('原始回复', response.text.substring(0, 300));

    log.step('解析 JSON');
    const parsed = JSON.parse(response.text);
    if (parsed.enhancedPrompt) {
      log.success('JSON 解析成功');
      log.data('enhancedPrompt', parsed.enhancedPrompt.substring(0, 150) + '...');
      log.data('negativePrompt', parsed.negativePrompt ?? '(无)');
      return true;
    } else {
      log.error('JSON 中缺少 enhancedPrompt 字段');
      return false;
    }
  } catch (error) {
    log.error(`JSON 输出测试失败: ${error instanceof Error ? error.message : String(error)}`);
    if (error instanceof Error && error.stack) {
      console.error(error.stack);
    }
    return false;
  }
}

// ============================================================================
// 测试 4: PromptEnhancer 完整流程
// ============================================================================

async function testPromptEnhancer(): Promise<boolean> {
  log.section('测试 4: PromptEnhancer 图片提示词生成（核心功能）');

  try {
    log.step('实例化 OllamaTextProvider + PromptEnhancer');
    const { OllamaTextProvider } =
      await import('@shared/services/ai/providers/text/OllamaTextProvider.js');
    const { PromptEnhancer } = await import('@shared/services/ai/pipelines/PromptEnhancer.js');

    const textProvider = new OllamaTextProvider({
      baseUrl: OLLAMA_BASE_URL,
      model: OLLAMA_MODEL,
      timeout: 120000,
    });

    const enhancer = new PromptEnhancer(textProvider);
    log.success('PromptEnhancer 创建成功');

    // --- 场景 A: 硅谷创业者卡牌 ---
    log.step('场景 A: 硅谷创业者 - 深夜加班（可能需要 15-60 秒）');
    const startA = Date.now();

    const resultA = await enhancer.enhance({
      gameStyle: '科技感的硅谷创业模拟器，写实与漫画结合的风格',
      cardContext:
        '创始人凌晨三点还在办公室写代码，桌上堆满了外卖盒和能量饮料，电脑屏幕的蓝光映照着疲惫的面孔',
      themeId: 'modern-tech',
    });

    const durationA = ((Date.now() - startA) / 1000).toFixed(2);
    log.success(`场景 A 完成，耗时 ${durationA} 秒`);
    log.data('enhancedPrompt', resultA.enhancedPrompt);
    log.data('negativePrompt', resultA.negativePrompt ?? '(无)');

    // --- 场景 B: 中年重启卡牌 ---
    log.step('场景 B: 中年重启 - 家庭客厅（可能需要 15-60 秒）');
    const startB = Date.now();

    const resultB = await enhancer.enhance({
      gameStyle: '温暖现实主义风格的中年人生模拟器',
      cardContext: '一个温馨但略显陈旧的家庭客厅，夕阳透过窗户洒进来，沙发上放着一本翻到一半的书',
      themeId: 'realistic',
    });

    const durationB = ((Date.now() - startB) / 1000).toFixed(2);
    log.success(`场景 B 完成，耗时 ${durationB} 秒`);
    log.data('enhancedPrompt', resultB.enhancedPrompt);
    log.data('negativePrompt', resultB.negativePrompt ?? '(无)');

    return true;
  } catch (error) {
    log.error(`PromptEnhancer 测试失败: ${error instanceof Error ? error.message : String(error)}`);
    if (error instanceof Error && error.stack) {
      console.error(error.stack);
    }
    return false;
  }
}

// ============================================================================
// 主流程
// ============================================================================

async function main() {
  console.log('🚀 Ollama + PromptEnhancer 验证工具');
  console.log(`   模型: ${OLLAMA_MODEL}`);
  console.log(`   地址: ${OLLAMA_BASE_URL}`);
  console.log('='.repeat(60));

  const results: { name: string; passed: boolean }[] = [];

  // 测试 1
  const t1 = await testOllamaConnection();
  results.push({ name: 'Ollama 连通性', passed: t1 });
  if (!t1) {
    log.error('Ollama 连接失败，终止后续测试');
    printSummary(results);
    process.exit(1);
  }

  // 测试 2
  const t2 = await testBasicTextGeneration();
  results.push({ name: '基础文本生成', passed: t2 });
  if (!t2) {
    log.error('基础文本生成失败，终止后续测试');
    printSummary(results);
    process.exit(1);
  }

  // 测试 3
  const t3 = await testJsonOutput();
  results.push({ name: 'JSON 格式输出', passed: t3 });

  // 测试 4（即使 JSON 测试失败也尝试）
  const t4 = await testPromptEnhancer();
  results.push({ name: 'PromptEnhancer 提示词生成', passed: t4 });

  printSummary(results);
  process.exit(results.every((r) => r.passed) ? 0 : 1);
}

function printSummary(results: { name: string; passed: boolean }[]) {
  log.section('测试总结');

  results.forEach((r) => {
    console.log(`${r.passed ? '✅' : '❌'} ${r.name}: ${r.passed ? '通过' : '失败'}`);
  });

  const passed = results.filter((r) => r.passed).length;
  console.log('\n' + '='.repeat(60));
  console.log(`📊 测试结果: ${passed}/${results.length} 通过`);
  console.log('='.repeat(60));

  if (passed === results.length) {
    console.log('\n🎉 全部通过！Ollama 文本提示词生成功能验证成功。');
    console.log('   下一步可以将 Ollama 接入完整的图片生成流水线。\n');
  } else {
    console.log('\n⚠️  部分测试失败，请检查上方错误信息。\n');
  }
}

main().catch((error) => {
  console.error('脚本执行出错:', error);
  process.exit(1);
});
