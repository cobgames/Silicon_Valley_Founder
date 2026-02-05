/**
 * 平台抽象层使用示例
 *
 * 本文件展示如何在应用中使用平台抽象层
 */

import { getPlatform } from './index';
import type { User, Game, Session } from './types';

// ============================================================================
// 示例 1: 用户认证流程
// ============================================================================

export async function exampleUserAuth() {
  const platform = getPlatform();

  try {
    // 1. 用户注册
    console.log('注册新用户...');
    const user = await platform.auth.signUp(
      'user@example.com',
      'securePassword123'
    );
    console.log('注册成功:', user);

    // 2. 用户登录
    console.log('用户登录...');
    const session = await platform.auth.signIn(
      'user@example.com',
      'securePassword123'
    );
    console.log('登录成功:', session);

    // 3. 获取当前用户
    const currentUser = await platform.auth.getCurrentUser();
    console.log('当前用户:', currentUser);

    // 4. 更新用户信息
    if (currentUser) {
      await platform.database.updateUser(currentUser.id, {
        username: 'awesome_player',
        avatar_url: 'https://example.com/avatar.png',
      });
      console.log('用户信息已更新');
    }

    // 5. 登出
    await platform.auth.signOut();
    console.log('已登出');
  } catch (error) {
    console.error('认证错误:', error);
  }
}

// ============================================================================
// 示例 2: 游戏管理
// ============================================================================

export async function exampleGameManagement(userId: string) {
  const platform = getPlatform();

  try {
    // 1. 创建新游戏
    console.log('创建新游戏...');
    const game = await platform.database.createGame({
      user_id: userId,
      project_id: 'sv-founder',
      name: 'My Silicon Valley Journey',
      description: 'A story of startup dreams and reality',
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
    console.log('游戏创建成功:', game);

    // 2. 查询用户的所有游戏
    const games = await platform.database.listGames({
      user_id: userId,
      limit: 10,
    });
    console.log(`找到 ${games.length} 个游戏`);

    // 3. 查询公开游戏
    const publicGames = await platform.database.listGames({
      is_public: true,
      limit: 20,
    });
    console.log(`找到 ${publicGames.length} 个公开游戏`);

    // 4. 更新游戏
    await platform.database.updateGame(game.id, {
      name: 'My Updated Journey',
      config: {
        ...game.config,
        stats: {
          money: 60,
          sanity: 45,
          team: 55,
          hype: 70,
        },
      },
    });
    console.log('游戏已更新');

    // 5. 获取单个游戏
    const updatedGame = await platform.database.getGame(game.id);
    console.log('更新后的游戏:', updatedGame);

    // 6. 删除游戏
    // await platform.database.deleteGame(game.id);
    // console.log('游戏已删除');
  } catch (error) {
    console.error('游戏管理错误:', error);
  }
}

// ============================================================================
// 示例 3: 文件存储
// ============================================================================

export async function exampleFileStorage() {
  const platform = getPlatform();

  try {
    // 1. 上传图片
    console.log('上传图片...');
    const imageData = new Uint8Array([/* 图片数据 */]);
    const blob = new Blob([imageData], { type: 'image/png' });

    const path = await platform.storage.upload(
      blob,
      `images/cards/card-${Date.now()}.png`
    );
    console.log('图片上传成功:', path);

    // 2. 获取公开 URL
    const url = await platform.storage.getUrl(path);
    console.log('图片 URL:', url);

    // 3. 列出所有卡牌图片
    const cardImages = await platform.storage.list('images/cards/');
    console.log(`找到 ${cardImages.length} 张卡牌图片`);

    // 4. 下载图片
    const downloadedBlob = await platform.storage.download(path);
    const blobSize = downloadedBlob instanceof Blob ? downloadedBlob.size : downloadedBlob.length;
    console.log('图片下载成功，大小:', blobSize);

    // 5. 删除图片
    // await platform.storage.delete(path);
    // console.log('图片已删除');
  } catch (error) {
    console.error('文件存储错误:', error);
  }
}

// ============================================================================
// 示例 4: 内容管理
// ============================================================================

export async function exampleContentManagement(gameId: string) {
  const platform = getPlatform();

  try {
    // 1. 创建卡牌内容
    console.log('创建卡牌内容...');
    const cardContent = await platform.database.createContent({
      game_id: gameId,
      type: 'card',
      data: {
        id: 'custom-card-1',
        category: 'funding',
        text: 'A mysterious investor approaches you...',
        left: {
          text: 'Accept the offer',
          effects: { money: 20, hype: 10 },
        },
        right: {
          text: 'Decline politely',
          effects: { sanity: 5 },
        },
      },
    });
    console.log('卡牌内容创建成功:', cardContent);

    // 2. 创建图片内容
    const imageContent = await platform.database.createContent({
      game_id: gameId,
      type: 'image',
      data: {
        card_id: 'custom-card-1',
        url: 'https://example.com/card-image.png',
        prompt: 'A mysterious investor in a dark suit',
      },
    });
    console.log('图片内容创建成功:', imageContent);

    // 3. 查询游戏的所有内容
    const allContent = await platform.database.listContent(gameId);
    console.log(`游戏有 ${allContent.length} 个内容项`);

    // 4. 删除内容
    // await platform.database.deleteContent(cardContent.id);
    // console.log('内容已删除');
  } catch (error) {
    console.error('内容管理错误:', error);
  }
}

// ============================================================================
// 示例 5: 完整用户流程
// ============================================================================

export async function exampleCompleteUserFlow() {
  const platform = getPlatform();

  try {
    // 1. 用户注册
    const user = await platform.auth.signUp(
      'newplayer@example.com',
      'password123'
    );
    console.log('✅ 用户注册成功');

    // 2. 创建第一个游戏
    const game = await platform.database.createGame({
      user_id: user.id,
      project_id: 'sv-founder',
      name: 'My First Game',
      config: {
        stats: { money: 50, sanity: 50, team: 50, hype: 50 },
        tags: [],
        turn: 0,
      },
      is_public: false,
    });
    console.log('✅ 游戏创建成功');

    // 3. 生成并上传卡牌图片
    const imageBlob = new Blob([/* AI 生成的图片 */], { type: 'image/png' });
    const imagePath = await platform.storage.upload(
      imageBlob,
      `games/${game.id}/cards/card-1.png`
    );
    console.log('✅ 图片上传成功');

    // 4. 保存卡牌内容
    await platform.database.createContent({
      game_id: game.id,
      type: 'card',
      data: {
        id: 'card-1',
        text: 'Your startup journey begins...',
        image_url: await platform.storage.getUrl(imagePath),
      },
    });
    console.log('✅ 内容保存成功');

    // 5. 发布游戏
    await platform.database.updateGame(game.id, {
      is_public: true,
    });
    console.log('✅ 游戏已发布');

    console.log('\n🎉 完整流程执行成功！');
  } catch (error) {
    console.error('❌ 流程执行失败:', error);
  }
}

// ============================================================================
// 示例 6: 错误处理最佳实践
// ============================================================================

export async function exampleErrorHandling(userId: string) {
  const platform = getPlatform();

  try {
    // 尝试获取用户
    const user = await platform.database.getUser(userId);
    console.log('用户:', user);
  } catch (error) {
    if (error instanceof Error) {
      if (error.message.includes('not found')) {
        console.log('用户不存在，创建新用户...');
        // 处理用户不存在的情况
      } else if (error.message.includes('permission')) {
        console.error('权限不足');
        // 处理权限错误
      } else {
        console.error('未知错误:', error.message);
        // 处理其他错误
      }
    }
  }
}

// ============================================================================
// 导出所有示例
// ============================================================================

export const examples = {
  userAuth: exampleUserAuth,
  gameManagement: exampleGameManagement,
  fileStorage: exampleFileStorage,
  contentManagement: exampleContentManagement,
  completeFlow: exampleCompleteUserFlow,
  errorHandling: exampleErrorHandling,
};

// 在开发环境中可以直接运行示例
if (import.meta.env.DEV) {
  console.log('平台抽象层示例已加载');
  console.log('可用示例:', Object.keys(examples));
  console.log('运行示例: examples.userAuth()');
}
