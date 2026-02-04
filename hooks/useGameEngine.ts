
import { useState, useCallback } from 'react';
import { GameState, MetaData, Role, Ending, Stats, ShopItem, GameMode, Card, Relic, StatKey } from '../types';
import { saveMeta, loadMeta } from '../services/storage';
import { initAudio, playSfx } from '../services/audioManager';
import { rng } from '../services/random';
import { applyChoice, clamp, pickNextCard } from '../domain/engine';
import { resolveStageTheme } from '../domain/theme';
import type { ThemePack } from '../domain/theme';
import type { RulesetManifest } from '../domain/creator/packTypes';

export enum View {
  MENU,
  SHOP,
  GAME,
  ENDING,
  GRAVEYARD
}

export interface GameEngineContent {
  roles: Role[];
  cards: Card[];
  endings: Ending[];
  relics: Relic[];
  ruleset: RulesetManifest;
  themes: Record<string, ThemePack>;
  themeIds: string[];
  defaultThemeId: string;
  storageKey: string;
}

export const useGameEngine = (content: GameEngineContent) => {
  const [view, setView] = useState<View>(View.MENU);
  const [meta, setMeta] = useState<MetaData>(loadMeta());
  const [gameState, setGameState] = useState<GameState | null>(null);
  
  const [selectedRoleIndex, setSelectedRoleIndex] = useState(0);
  const [selectedPerks, setSelectedPerks] = useState<ShopItem[]>([]);
  const [activeSeed, setActiveSeed] = useState<string>("");
  const [activeGameMode, setActiveGameMode] = useState<GameMode>('NORMAL');

  const [prevStats, setPrevStats] = useState<Stats | null>(null);
  const [triggerShake, setTriggerShake] = useState(false);
  const [projectedEffect, setProjectedEffect] = useState<any>(null);

  const [debugThemeId, setDebugThemeId] = useState<string>(() => {
    try {
      return localStorage.getItem(content.storageKey) || content.defaultThemeId;
    } catch {
      return content.defaultThemeId;
    }
  });

  const selectedRole = content.roles[selectedRoleIndex] ?? content.roles[0];

  const launchGame = () => {
    initAudio();
    playSfx('START');
    
    // 注入 Seeded RNG
    rng.seed(activeSeed || Math.random().toString());

    // 计算总开支
    let newMeta = { ...meta };
    let cost = 0;
    if (selectedRole.price > 0 && !meta.unlockedRoles.includes(selectedRole.id)) {
        cost += selectedRole.price;
        newMeta.unlockedRoles = [...newMeta.unlockedRoles, selectedRole.id];
    }
    selectedPerks.forEach(p => cost += p.price);

    if (newMeta.coins < cost) {
        playSfx('DAMAGE');
        return;
      }

    newMeta.coins -= cost;
    setMeta(newMeta);
    saveMeta(newMeta);

    // 初始状态
    const stats = { ...selectedRole.start_stats };
    selectedPerks.forEach(p => {
        Object.entries(p.effect).forEach(([k, v]) => {
            const key = k as keyof Stats;
            // Fix: Explicitly cast 'v' to any/number because Object.entries values are often typed as 'unknown'
            stats[key] = clamp(stats[key] + ((v as any) || 0), 0, 100);
        });
    });

    const state: GameState = {
        stats,
        tags: [...selectedRole.start_tags],
        turnCount: 0,
        currentCard: null,
        history: [],
        isGameOver: false,
        ending: null,
        seed: activeSeed,
        gameMode: activeGameMode
    };

    const firstCard = pickNextCard(content.cards, state, rng);
    setPrevStats(stats);
    setGameState({ ...state, currentCard: firstCard, history: firstCard ? [firstCard.id] : [] });
    setView(View.GAME);
  };

  const handleChoice = useCallback((direction: 'left' | 'right') => {
    if (!gameState || !gameState.currentCard) return;

    setPrevStats(gameState.stats);
    const card = gameState.currentCard;
    const choice = direction === 'left' ? card.left : card.right;

    const { nextState, ending } = applyChoice(gameState, choice, content.endings);

      if (ending) {
          playSfx(ending.type.includes('GOOD') ? 'SUCCESS' : 'GAME_OVER');
          const unlockedRelics = new Set(meta.unlockedRelics);
          for (const relic of content.relics) {
            const c = relic.condition;
            if (c?.ending_id && c.ending_id === ending.id) unlockedRelics.add(relic.id);
            const statKey = c?.stat_max_reached as StatKey | undefined;
            if (statKey && (nextState.stats as any)?.[statKey] >= 100) unlockedRelics.add(relic.id);
          }
          const newMeta = {
              ...meta,
              coins: meta.coins + nextState.turnCount, // 每生存一天获得一金币
              unlockedEndings: Array.from(new Set([...meta.unlockedEndings, ending.id])),
              unlockedRelics: Array.from(unlockedRelics)
          };
          setMeta(newMeta);
          saveMeta(newMeta);
          setGameState({ ...nextState, isGameOver: true, ending });
          setView(View.ENDING);
    } else {
        const nextCard = pickNextCard(content.cards, nextState, rng);
        setGameState({ ...nextState, currentCard: nextCard, history: [...nextState.history, nextCard?.id || ""] });
    }

    setProjectedEffect(null);
  }, [gameState, meta]);

  // 导出完整游戏状态（用于云端保存）
  const exportGameState = useCallback(() => {
    return {
      // 游戏核心状态
      gameState,
      view,

      // 角色和配置
      selectedRoleIndex,
      selectedPerks,
      activeSeed,
      activeGameMode,

      // 元数据
      meta,

      // 时间戳
      savedAt: new Date().toISOString(),
    };
  }, [gameState, view, selectedRoleIndex, selectedPerks, activeSeed, activeGameMode, meta]);

  // 导入游戏状态（从云端加载）
  const importGameState = useCallback((savedState: any) => {
    try {
      // 恢复游戏状态
      if (savedState.gameState) {
        setGameState(savedState.gameState);
      }

      // 恢复视图状态
      if (savedState.view !== undefined) {
        setView(savedState.view);
      }

      // 恢复角色和配置
      if (savedState.selectedRoleIndex !== undefined) {
        setSelectedRoleIndex(savedState.selectedRoleIndex);
      }
      if (savedState.selectedPerks) {
        setSelectedPerks(savedState.selectedPerks);
      }
      if (savedState.activeSeed !== undefined) {
        setActiveSeed(savedState.activeSeed);
      }
      if (savedState.activeGameMode) {
        setActiveGameMode(savedState.activeGameMode);
      }

      // 恢复元数据
      if (savedState.meta) {
        setMeta(savedState.meta);
        saveMeta(savedState.meta);
      }

      // 如果有游戏状态且在游戏中，重新初始化 RNG
      if (savedState.gameState && savedState.activeSeed) {
        rng.seed(savedState.activeSeed);
      }

      // 恢复之前的统计数据（用于动画）
      if (savedState.gameState?.stats) {
        setPrevStats(savedState.gameState.stats);
      }

      return true;
    } catch (error) {
      console.error('Failed to import game state:', error);
      return false;
    }
  }, []);

  return {
    view, setView, meta, gameState, selectedRole, selectedRoleIndex, selectedPerks, activeSeed,
    prevStats, triggerShake, projectedEffect, setProjectedEffect,
    theme: (() => {
        const turns = gameState?.turnCount ?? 0;
        const stage = turns > 50 ? 'empire' : (turns > 20 ? 'hub' : 'garage');
        return resolveStageTheme(content.themes[debugThemeId] ?? null, stage);
    })(),
    debugTheme: {
      themeId: debugThemeId,
      themeIds: content.themeIds,
      storageKeyLabel: content.storageKey,
      setThemeId: (id: string) => {
        setDebugThemeId(id);
        try {
          localStorage.setItem(content.storageKey, id);
        } catch {
          // ignore
        }
      }
    },
    selectRole: (dir: 'next' | 'prev') => {
        playSfx('POP');
        setSelectedRoleIndex(p =>
          dir === 'next'
            ? (p + 1) % content.roles.length
            : (p - 1 + content.roles.length) % content.roles.length
        );
    },
    prepareGame: (mode: GameMode) => {
        let seed = mode === 'DAILY' ? `DAILY-${new Date().toDateString()}` : Math.random().toString(36).substring(7);
        setActiveSeed(seed);
        setActiveGameMode(mode);
        setView(View.SHOP);
    },
    togglePerk: (perk: ShopItem) => {
        setSelectedPerks(p => p.find(x => x.id === perk.id) ? p.filter(x => x.id !== perk.id) : [...p, perk]);
    },
    launchGame,
    handleChoice,
    exportGameState,
    importGameState
  };
};
