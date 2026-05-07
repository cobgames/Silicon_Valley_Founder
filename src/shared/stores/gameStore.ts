/**
 * 游戏状态管理 Store
 * 管理用户的游戏列表和当前游戏
 */

import { create } from 'zustand';
import { getPlatform } from '@shared/services/platform';
import type { Game, CreateGameDto, UpdateGameDto } from '@shared/services/platform/types';

interface GameState {
  // 状态
  games: Game[];
  currentGame: Game | null;
  isLoading: boolean;
  error: string | null;

  // 操作
  loadGames: (userId: string) => Promise<void>;
  createGame: (data: CreateGameDto) => Promise<Game>;
  updateGame: (gameId: string, data: UpdateGameDto) => Promise<void>;
  deleteGame: (gameId: string) => Promise<void>;
  setCurrentGame: (game: Game | null) => void;
  clearError: () => void;
}

export const useGameStore = create<GameState>((set, get) => ({
  // 初始状态
  games: [],
  currentGame: null,
  isLoading: false,
  error: null,

  // 加载用户的游戏列表
  loadGames: async (userId: string) => {
    set({ isLoading: true, error: null });
    try {
      const platform = getPlatform();
      const games = await platform.database.listGames({
        user_id: userId,
        limit: 100,
      });

      set({ games, isLoading: false });
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  // 创建新游戏
  createGame: async (data: CreateGameDto) => {
    set({ isLoading: true, error: null });
    try {
      const platform = getPlatform();
      const game = await platform.database.createGame(data);

      // 添加到游戏列表
      set((state) => ({
        games: [game, ...state.games],
        currentGame: game,
        isLoading: false,
      }));

      return game;
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  // 更新游戏
  updateGame: async (gameId: string, data: UpdateGameDto) => {
    set({ isLoading: true, error: null });
    try {
      const platform = getPlatform();
      const updatedGame = await platform.database.updateGame(gameId, data);

      // 更新游戏列表
      set((state) => ({
        games: state.games.map((g) => (g.id === gameId ? updatedGame : g)),
        currentGame: state.currentGame?.id === gameId ? updatedGame : state.currentGame,
        isLoading: false,
      }));
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  // 删除游戏
  deleteGame: async (gameId: string) => {
    set({ isLoading: true, error: null });
    try {
      const platform = getPlatform();
      await platform.database.deleteGame(gameId);

      // 从列表中移除
      set((state) => ({
        games: state.games.filter((g) => g.id !== gameId),
        currentGame: state.currentGame?.id === gameId ? null : state.currentGame,
        isLoading: false,
      }));
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  // 设置当前游戏
  setCurrentGame: (game: Game | null) => {
    set({ currentGame: game });
  },

  // 清除错误
  clearError: () => {
    set({ error: null });
  },
}));
