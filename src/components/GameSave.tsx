/**
 * 游戏保存/加载组件
 * 提供游戏进度的云端保存和加载功能
 */

import { useState } from 'react';
import { useUserStore } from '@/src/stores/userStore';
import { useGameStore } from '@/src/stores/gameStore';

interface GameSaveProps {
  projectId: string;
  gameState: any; // 当前游戏状态
  onLoad?: (gameState: any) => void; // 加载游戏回调
}

export function GameSave({ projectId, gameState, onLoad }: GameSaveProps) {
  const { user } = useUserStore();
  const { games, loadGames, createGame, updateGame, currentGame, setCurrentGame } = useGameStore();
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [showLoadModal, setShowLoadModal] = useState(false);
  const [saveName, setSaveName] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // 保存游戏
  const handleSave = async () => {
    if (!user) {
      alert('请先登录');
      return;
    }

    if (!saveName.trim()) {
      alert('请输入存档名称');
      return;
    }

    setIsSaving(true);
    try {
      if (currentGame) {
        // 更新现有游戏
        await updateGame(currentGame.id, {
          name: saveName,
          config: gameState,
        });
        alert('游戏保存成功！');
      } else {
        // 创建新游戏
        const game = await createGame({
          user_id: user.id,
          project_id: projectId,
          name: saveName,
          description: `保存于 ${new Date().toLocaleString()}`,
          config: gameState,
          is_public: false,
        });
        setCurrentGame(game);
        alert('游戏保存成功！');
      }
      setShowSaveModal(false);
      setSaveName('');
    } catch (error: any) {
      alert(`保存失败: ${error.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  // 加载游戏列表
  const handleShowLoad = async () => {
    if (!user) {
      alert('请先登录');
      return;
    }

    try {
      await loadGames(user.id);
      setShowLoadModal(true);
    } catch (error: any) {
      alert(`加载失败: ${error.message}`);
    }
  };

  // 加载游戏
  const handleLoad = (game: any) => {
    setCurrentGame(game);
    if (onLoad) {
      onLoad(game.config);
    }
    setShowLoadModal(false);
    alert('游戏加载成功！');
  };

  // 过滤当前项目的游戏
  const projectGames = games.filter((g) => g.project_id === projectId);

  return (
    <>
      <div className="flex gap-2">
        <button
          onClick={() => setShowSaveModal(true)}
          disabled={!user}
          className="px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          💾 保存游戏
        </button>
        <button
          onClick={handleShowLoad}
          disabled={!user}
          className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          📂 加载游戏
        </button>
      </div>

      {/* 保存弹窗 */}
      {showSaveModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full mx-4">
            <h3 className="text-xl font-bold mb-4">保存游戏</h3>
            <input
              type="text"
              value={saveName}
              onChange={(e) => setSaveName(e.target.value)}
              placeholder="输入存档名称"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg mb-4"
              disabled={isSaving}
            />
            <div className="flex gap-2">
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="flex-1 bg-green-500 hover:bg-green-600 text-white py-2 rounded-lg font-medium disabled:opacity-50"
              >
                {isSaving ? '保存中...' : '保存'}
              </button>
              <button
                onClick={() => setShowSaveModal(false)}
                disabled={isSaving}
                className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-800 py-2 rounded-lg font-medium"
              >
                取消
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 加载弹窗 */}
      {showLoadModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 max-w-2xl w-full mx-4 max-h-[80vh] overflow-y-auto">
            <h3 className="text-xl font-bold mb-4">加载游戏</h3>
            {projectGames.length === 0 ? (
              <p className="text-gray-500 text-center py-8">暂无存档</p>
            ) : (
              <div className="space-y-2">
                {projectGames.map((game) => (
                  <div
                    key={game.id}
                    className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer"
                    onClick={() => handleLoad(game)}
                  >
                    <div>
                      <div className="font-medium">{game.name}</div>
                      <div className="text-sm text-gray-500">
                        {new Date(game.updated_at).toLocaleString()}
                      </div>
                      {game.description && (
                        <div className="text-xs text-gray-400 mt-1">
                          {game.description}
                        </div>
                      )}
                    </div>
                    <button className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm">
                      加载
                    </button>
                  </div>
                ))}
              </div>
            )}
            <button
              onClick={() => setShowLoadModal(false)}
              className="w-full mt-4 bg-gray-300 hover:bg-gray-400 text-gray-800 py-2 rounded-lg font-medium"
            >
              关闭
            </button>
          </div>
        </div>
      )}
    </>
  );
}
