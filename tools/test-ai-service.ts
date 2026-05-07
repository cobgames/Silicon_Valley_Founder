#!/usr/bin/env tsx
/**
 * AI 服务独立测试脚本
 *
 * 用途：测试完整的 AI 生成流程，验证服务是否可以投入生产
 *
 * 运行方式：
 *   npm run test:ai
 *
 * 测试内容：
 *   1. 配置验证
 *   2. 提示词生成（大语言模型）
 *   3. 图片生成（图片模型）
 *   4. 后处理和存储
 *   5. 生成记录查询
 */

import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// 设置工作目录
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = join(__dirname, '..');

console.log('🚀 AI 服务测试工具');
console.log('='.repeat(60));
console.log(`项目根目录: ${projectRoot}\n`);

// ============================================================================
// 测试配置
// ============================================================================

const TEST_CONFIG = {
  projectId: 'midlife-reboot',

  // 角色图片测试
  roleTest: {
    assetId: 'role_protagonist',
    gameStyle: '温暖现实主义风格的中年人生模拟器',
    cardContext: '一位40岁的中年人，站在人生的十字路口，眼神中既有疲惫也有希望',
    themeId: 'midlife-crisis',
    artStyle: '温暖的写实插画风格，柔和的光线，细腻的情感表达',
    aspectRatio: '3:4' as const,
  },

  // 背景图片测试
  backgroundTest: {
    assetId: 'bg_home',
    gameStyle: '温暖现实主义风格的中年人生模拟器',
    cardContext: '一个温馨但略显陈旧的家庭客厅，夕阳透过窗户洒进来',
    themeId: 'midlife-home',
    artStyle: '温暖的写实插画风格，柔和的光线，生活气息浓厚',
    aspectRatio: '16:9' as const,
  },
};

// ============================================================================
// 工具函数
// ============================================================================

const log = {
  section: (title: string) => {
    console.log('\n' + '='.repeat(60));
    console.log(`📋 ${title}`);
    console.log('='.repeat(60));
  },

  step: (step: string) => {
    console.log(`\n▶️  ${step}`);
  },

  info: (msg: string) => {
    console.log(`   ℹ️  ${msg}`);
  },

  success: (msg: string) => {
    console.log(`   ✅ ${msg}`);
  },

  error: (msg: string) => {
    console.error(`   ❌ ${msg}`);
  },

  data: (label: string, value: any) => {
    console.log(`   📊 ${label}:`, value);
  },
};

// ============================================================================
// 测试 1: 配置验证
// ============================================================================

async function testConfiguration() {
  log.section('测试 1: 配置验证');

  try {
    log.step('导入 AI 服务模块');
    const { initializeConfig, getConfig, validateConfig } =
      await import('@shared/services/ai/index.js');
    log.success('模块导入成功');

    log.step('初始化配置');
    await initializeConfig();
    log.success('配置初始化成功');

    log.step('获取当前配置');
    const config = getConfig();
    log.data('文案提供商', config.text.defaultProvider);
    log.data('图片提供商', config.image.defaultProvider);
    log.data('缓存状态', config.cache.enabled ? '启用' : '禁用');
    log.data('速率限制', config.rateLimit.enabled ? '启用' : '禁用');

    log.step('验证配置');
    const validation = validateConfig(config);
    if (validation.valid) {
      log.success('配置验证通过');
    } else {
      log.error('配置验证失败');
      validation.errors.forEach((err) => log.error(`  - ${err}`));
      return false;
    }

    return true;
  } catch (error) {
    log.error(`配置测试失败: ${error instanceof Error ? error.message : String(error)}`);
    console.error(error);
    return false;
  }
}

// ============================================================================
// 测试 2: 角色图片生成（完整两阶段流程）
// ============================================================================

async function testRoleImageGeneration() {
  log.section('测试 2: 角色图片生成（两阶段流程）');

  try {
    log.step('导入图片生成服务');
    const { generateCardImageWithPipeline } = await import('@shared/services/ai/index.js');
    log.success('服务导入成功');

    log.step('准备生成请求');
    const request = {
      projectId: TEST_CONFIG.projectId,
      assetType: 'role' as const,
      assetId: TEST_CONFIG.roleTest.assetId,

      promptGeneration: {
        gameStyle: TEST_CONFIG.roleTest.gameStyle,
        cardContext: TEST_CONFIG.roleTest.cardContext,
        themeId: TEST_CONFIG.roleTest.themeId,
      },

      imageGeneration: {
        aspectRatio: TEST_CONFIG.roleTest.aspectRatio,
        numImages: 1,
      },

      postProcessing: {
        format: 'webp' as const,
        quality: 85,
      },

      onProgress: (progress: any) => {
        log.info(`进度: ${progress.stage} - ${progress.message}`);
      },
    };

    log.data('项目 ID', request.projectId);
    log.data('资源类型', request.assetType);
    log.data('资源 ID', request.assetId);

    log.step('开始生成（这可能需要 10-30 秒）');
    const startTime = Date.now();

    const result = await generateCardImageWithPipeline(request);

    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    log.success(`生成完成！耗时: ${duration} 秒`);

    log.step('生成结果');
    log.data('生成 ID', result.id);
    log.data('最终图片路径', result.finalAsset.path);

    if (result.stage1) {
      log.data('阶段 1 - 提示词', result.stage1.enhancedPrompt.substring(0, 100) + '...');
    }

    if (result.stage2) {
      log.data('阶段 2 - 原始图片', result.stage2.rawImagePath);
    }

    if (result.stage3) {
      log.data('阶段 3 - 处理后图片', result.stage3.processedImagePath);
    }

    log.success('✅ 角色图片生成测试通过');
    return result;
  } catch (error) {
    log.error(`角色图片生成失败: ${error instanceof Error ? error.message : String(error)}`);
    console.error(error);
    return null;
  }
}

// ============================================================================
// 测试 3: 背景图片生成
// ============================================================================

async function testBackgroundImageGeneration() {
  log.section('测试 3: 背景图片生成（两阶段流程）');

  try {
    log.step('导入图片生成服务');
    const { generateCardImageWithPipeline } = await import('@shared/services/ai/index.js');

    log.step('准备生成请求');
    const request = {
      projectId: TEST_CONFIG.projectId,
      assetType: 'card' as const,
      assetId: TEST_CONFIG.backgroundTest.assetId,

      promptGeneration: {
        gameStyle: TEST_CONFIG.backgroundTest.gameStyle,
        cardContext: TEST_CONFIG.backgroundTest.cardContext,
        themeId: TEST_CONFIG.backgroundTest.themeId,
      },

      imageGeneration: {
        aspectRatio: TEST_CONFIG.backgroundTest.aspectRatio,
        numImages: 1,
      },

      postProcessing: {
        format: 'webp' as const,
        quality: 85,
      },

      onProgress: (progress: any) => {
        log.info(`进度: ${progress.stage} - ${progress.message}`);
      },
    };

    log.data('资源 ID', request.assetId);
    log.data('宽高比', request.imageGeneration.aspectRatio);

    log.step('开始生成');
    const startTime = Date.now();

    const result = await generateCardImageWithPipeline(request);

    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    log.success(`生成完成！耗时: ${duration} 秒`);

    log.step('生成结果');
    log.data('生成 ID', result.id);
    log.data('最终图片路径', result.finalAsset.path);

    log.success('✅ 背景图片生成测试通过');
    return result;
  } catch (error) {
    log.error(`背景图片生成失败: ${error instanceof Error ? error.message : String(error)}`);
    console.error(error);
    return null;
  }
}

// ============================================================================
// 测试 4: 生成历史查询
// ============================================================================

async function testGenerationHistory(generationId: string) {
  log.section('测试 4: 生成历史查询');

  try {
    log.step('导入历史查询服务');
    const { getGenerationById, getGenerationHistory } =
      await import('@shared/services/ai/index.js');

    log.step('根据 ID 查询生成记录');
    const record = await getGenerationById(generationId);

    if (record) {
      log.success('记录查询成功');
      log.data('项目 ID', record.projectId);
      log.data('资源类型', record.assetType);
      log.data('资源 ID', record.assetId);
      log.data('创建时间', new Date(record.metadata.createdAt).toLocaleString());
      log.data('版本号', record.metadata.version);
    } else {
      log.error('未找到生成记录');
      return false;
    }

    log.step('查询项目的所有生成记录');
    const history = await getGenerationHistory({
      projectId: TEST_CONFIG.projectId,
    });

    log.data('总记录数', history.total);
    log.data('本次返回', history.records.length);

    log.success('✅ 历史查询测试通过');
    return true;
  } catch (error) {
    log.error(`历史查询失败: ${error instanceof Error ? error.message : String(error)}`);
    console.error(error);
    return false;
  }
}

// ============================================================================
// 测试 5: 简单图片生成（不使用管道）
// ============================================================================

async function testSimpleImageGeneration() {
  log.section('测试 5: 简单图片生成（单阶段）');

  try {
    log.step('导入简单图片生成服务');
    const { generateImage } = await import('@shared/services/ai/index.js');

    log.step('准备生成请求');
    const request = {
      prompt: '一个温暖的中年人肖像，40岁左右，眼神坚定而温柔，写实风格',
      projectId: TEST_CONFIG.projectId,
      aspectRatio: '1:1' as const,
    };

    log.data('提示词', request.prompt);

    log.step('开始生成');
    const startTime = Date.now();

    const result = await generateImage(request.prompt, {
      projectId: request.projectId,
      aspectRatio: request.aspectRatio,
    });

    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    log.success(`生成完成！耗时: ${duration} 秒`);

    log.data('图片 URL', result.url ?? '(none)');
    log.data('图片 Base64', result.base64 ? `length=${result.base64.length}` : '(none)');

    log.success('✅ 简单图片生成测试通过');
    return result;
  } catch (error) {
    log.error(`简单图片生成失败: ${error instanceof Error ? error.message : String(error)}`);
    console.error(error);
    return null;
  }
}

// ============================================================================
// 主测试流程
// ============================================================================

async function runAllTests() {
  console.log('\n🧪 开始 AI 服务完整测试\n');

  const results = {
    config: false,
    roleImage: null as any,
    backgroundImage: null as any,
    history: false,
    simpleImage: null as any,
  };

  // 测试 1: 配置验证
  results.config = await testConfiguration();
  if (!results.config) {
    log.error('配置测试失败，终止后续测试');
    return results;
  }

  // 测试 2: 角色图片生成
  results.roleImage = await testRoleImageGeneration();

  // 测试 3: 背景图片生成
  results.backgroundImage = await testBackgroundImageGeneration();

  // 测试 4: 历史查询（如果有生成记录）
  if (results.roleImage) {
    results.history = await testGenerationHistory(results.roleImage.id);
  }

  // 测试 5: 简单图片生成
  results.simpleImage = await testSimpleImageGeneration();

  // 测试总结
  log.section('测试总结');

  const summary = [
    { name: '配置验证', status: results.config },
    { name: '角色图片生成', status: !!results.roleImage },
    { name: '背景图片生成', status: !!results.backgroundImage },
    { name: '历史查询', status: results.history },
    { name: '简单图片生成', status: !!results.simpleImage },
  ];

  summary.forEach((test) => {
    const icon = test.status ? '✅' : '❌';
    console.log(`${icon} ${test.name}: ${test.status ? '通过' : '失败'}`);
  });

  const passedCount = summary.filter((t) => t.status).length;
  const totalCount = summary.length;

  console.log('\n' + '='.repeat(60));
  console.log(`📊 测试结果: ${passedCount}/${totalCount} 通过`);
  console.log('='.repeat(60));

  if (passedCount === totalCount) {
    console.log('\n🎉 所有测试通过！AI 服务可以投入生产使用。\n');
  } else {
    console.log('\n⚠️  部分测试失败，请检查错误信息并修复。\n');
  }

  return results;
}

// ============================================================================
// 执行测试
// ============================================================================

runAllTests()
  .then(() => {
    console.log('测试完成');
    process.exit(0);
  })
  .catch((error) => {
    console.error('测试执行出错:', error);
    process.exit(1);
  });
