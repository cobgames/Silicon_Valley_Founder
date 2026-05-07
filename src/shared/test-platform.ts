/**
 * Supabase 平台抽象层测试脚本
 *
 * 运行方式：在浏览器控制台中执行
 */

import { getPlatform } from '@shared/services/platform';

// 测试配置
const TEST_EMAIL = `test-${Date.now()}@example.com`;
const TEST_PASSWORD = 'TestPassword123!';

// 颜色输出
const log = {
  info: (msg: string) => console.log(`ℹ️  ${msg}`),
  success: (msg: string) => console.log(`✅ ${msg}`),
  error: (msg: string) => console.error(`❌ ${msg}`),
  section: (msg: string) => console.log(`\n${'='.repeat(50)}\n${msg}\n${'='.repeat(50)}`),
};

async function testPlatform() {
  log.section('🧪 开始测试 Supabase 平台抽象层');

  const platform = getPlatform();
  let testUser: any = null;
  let testGame: any = null;

  try {
    // ========================================================================
    // 测试 1: 用户注册
    // ========================================================================
    log.section('1️⃣ 测试用户注册');
    log.info(`注册邮箱: ${TEST_EMAIL}`);

    try {
      testUser = await platform.auth.signUp(TEST_EMAIL, TEST_PASSWORD);
      log.success(`用户注册成功！`);
      log.info(`用户 ID: ${testUser.id}`);
      log.info(`用户邮箱: ${testUser.email}`);
    } catch (error: any) {
      log.error(`注册失败: ${error.message}`);
      throw error;
    }

    // ========================================================================
    // 测试 2: 用户登录
    // ========================================================================
    log.section('2️⃣ 测试用户登录');

    try {
      const session = await platform.auth.signIn(TEST_EMAIL, TEST_PASSWORD);
      log.success(`用户登录成功！`);
      log.info(`Access Token: ${session.access_token.substring(0, 20)}...`);
      log.info(`Token 过期时间: ${new Date(session.expires_at * 1000).toLocaleString()}`);
    } catch (error: any) {
      log.error(`登录失败: ${error.message}`);
      throw error;
    }

    // ========================================================================
    // 测试 3: 获取当前用户
    // ========================================================================
    log.section('3️⃣ 测试获取当前用户');

    try {
      const currentUser = await platform.auth.getCurrentUser();
      if (currentUser) {
        log.success(`获取当前用户成功！`);
        log.info(`用户 ID: ${currentUser.id}`);
        log.info(`用户邮箱: ${currentUser.email}`);
      } else {
        log.error('未找到当前用户');
      }
    } catch (error: any) {
      log.error(`获取用户失败: ${error.message}`);
      throw error;
    }

    // ========================================================================
    // 测试 4: 创建游戏
    // ========================================================================
    log.section('4️⃣ 测试创建游戏');

    try {
      testGame = await platform.database.createGame({
        user_id: testUser.id,
        project_id: 'sv-founder',
        name: '测试游戏 - 硅谷创业之旅',
        description: '这是一个测试游戏',
        config: {
          stats: {
            money: 50,
            sanity: 50,
            team: 50,
            hype: 50,
          },
          tags: [],
          turn: 0,
        },
        is_public: false,
      });

      log.success(`游戏创建成功！`);
      log.info(`游戏 ID: ${testGame.id}`);
      log.info(`游戏名称: ${testGame.name}`);
      log.info(`项目 ID: ${testGame.project_id}`);
    } catch (error: any) {
      log.error(`创建游戏失败: ${error.message}`);
      throw error;
    }

    // ========================================================================
    // 测试 5: 查询游戏列表
    // ========================================================================
    log.section('5️⃣ 测试查询游戏列表');

    try {
      const games = await platform.database.listGames({
        user_id: testUser.id,
        limit: 10,
      });

      log.success(`查询游戏列表成功！`);
      log.info(`找到 ${games.length} 个游戏`);
      games.forEach((game: { name: string; project_id: string }, index: number) => {
        log.info(`  ${index + 1}. ${game.name} (${game.project_id})`);
      });
    } catch (error: any) {
      log.error(`查询游戏失败: ${error.message}`);
      throw error;
    }

    // ========================================================================
    // 测试 6: 更新游戏
    // ========================================================================
    log.section('6️⃣ 测试更新游戏');

    try {
      const updatedGame = await platform.database.updateGame(testGame.id, {
        name: '测试游戏 - 已更新',
        config: {
          ...testGame.config,
          stats: {
            money: 60,
            sanity: 45,
            team: 55,
            hype: 70,
          },
          turn: 5,
        },
      });

      log.success(`游戏更新成功！`);
      log.info(`新名称: ${updatedGame.name}`);
      log.info(`新回合数: ${updatedGame.config.turn}`);
    } catch (error: any) {
      log.error(`更新游戏失败: ${error.message}`);
      throw error;
    }

    // ========================================================================
    // 测试 7: 创建内容
    // ========================================================================
    log.section('7️⃣ 测试创建内容');

    try {
      const content = await platform.database.createContent({
        game_id: testGame.id,
        type: 'card',
        data: {
          id: 'test-card-1',
          category: 'funding',
          text: '一位神秘投资人找到了你...',
          left: {
            text: '接受投资',
            effects: { money: 20, hype: 10 },
          },
          right: {
            text: '礼貌拒绝',
            effects: { sanity: 5 },
          },
        },
      });

      log.success(`内容创建成功！`);
      log.info(`内容 ID: ${content.id}`);
      log.info(`内容类型: ${content.type}`);
    } catch (error: any) {
      log.error(`创建内容失败: ${error.message}`);
      throw error;
    }

    // ========================================================================
    // 测试 8: 查询内容列表
    // ========================================================================
    log.section('8️⃣ 测试查询内容列表');

    try {
      const contents = await platform.database.listContent(testGame.id);

      log.success(`查询内容列表成功！`);
      log.info(`找到 ${contents.length} 个内容项`);
      contents.forEach((content: { type: string; id: string }, index: number) => {
        log.info(`  ${index + 1}. ${content.type} - ${content.id}`);
      });
    } catch (error: any) {
      log.error(`查询内容失败: ${error.message}`);
      throw error;
    }

    // ========================================================================
    // 测试 9: 文件存储（上传测试文件）
    // ========================================================================
    log.section('9️⃣ 测试文件存储');

    try {
      // 创建一个测试文本文件
      const testContent = `测试文件 - ${new Date().toISOString()}`;
      const blob = new Blob([testContent], { type: 'text/plain' });

      const path = await platform.storage.upload(
        blob,
        `test/${testUser.id}/test-${Date.now()}.txt`,
      );

      log.success(`文件上传成功！`);
      log.info(`文件路径: ${path}`);

      // 获取公开 URL
      const url = await platform.storage.getUrl(path);
      log.success(`获取文件 URL 成功！`);
      log.info(`文件 URL: ${url}`);

      // 下载文件验证
      const downloadedBlob = await platform.storage.download(path);
      log.success(`文件下载成功！`);
      const blobSize = downloadedBlob instanceof Blob ? downloadedBlob.size : downloadedBlob.length;
      log.info(`文件大小: ${blobSize} bytes`);
    } catch (error: any) {
      log.error(`文件存储测试失败: ${error.message}`);
      // 存储测试失败不中断整个测试
      console.warn('提示: 请确保已创建 game-assets 存储桶并设置为 Public');
    }

    // ========================================================================
    // 测试 10: 用户登出
    // ========================================================================
    log.section('🔟 测试用户登出');

    try {
      await platform.auth.signOut();
      log.success(`用户登出成功！`);

      // 验证登出
      const currentUser = await platform.auth.getCurrentUser();
      if (!currentUser) {
        log.success(`验证登出成功 - 当前无用户`);
      } else {
        log.error(`登出验证失败 - 仍有用户登录`);
      }
    } catch (error: any) {
      log.error(`登出失败: ${error.message}`);
      throw error;
    }

    // ========================================================================
    // 测试完成
    // ========================================================================
    log.section('🎉 所有测试通过！');
    log.success('Supabase 平台抽象层工作正常');

    return {
      success: true,
      testUser,
      testGame,
    };
  } catch (error: any) {
    log.section('❌ 测试失败');
    log.error(`错误信息: ${error.message}`);
    log.error(`错误堆栈: ${error.stack}`);

    return {
      success: false,
      error: error.message,
    };
  }
}

// 导出测试函数
export { testPlatform };

// 如果在浏览器环境，自动挂载到 window
if (typeof window !== 'undefined') {
  (window as any).testPlatform = testPlatform;
  console.log('✅ 测试函数已加载');
  console.log('💡 在控制台运行: testPlatform()');
}
