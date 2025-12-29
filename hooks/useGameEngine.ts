
import { useState, useCallback } from 'react';
import { ROLES, ENDINGS } from '../constants';
import { GameState, MetaData, Role, Ending, Stats, ShopItem, GameMode } from '../types';
import { saveMeta, loadMeta } from '../services/storage';
import { pickNextCard } from '../services/gameLogic';
import { initAudio, playSfx } from '../services/audioManager';
import { rng } from '../services/random';
import { applyChoice, clamp } from '../domain/engine';
import { getPgcTheme, PGC_THEME_DEFAULT_ID, PGC_THEME_IDS } from '../constants';
import { resolveStageTheme } from '../domain/theme';

export enum View {
  MENU,
  SHOP,
  GAME,
  ENDING,
  GRAVEYARD
}

export const useGameEngine = () => {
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
      return localStorage.getItem('sv_founder_theme_debug') || PGC_THEME_DEFAULT_ID;
    } catch {
      return PGC_THEME_DEFAULT_ID;
    }
  });

  const selectedRole = ROLES[selectedRoleIndex];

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

    const firstCard = pickNextCard(state);
    setPrevStats(stats);
    setGameState({ ...state, currentCard: firstCard, history: firstCard ? [firstCard.id] : [] });
    setView(View.GAME);
  };

  const handleChoice = useCallback((direction: 'left' | 'right') => {
    if (!gameState || !gameState.currentCard) return;

    setPrevStats(gameState.stats);
    const card = gameState.currentCard;
    const choice = direction === 'left' ? card.left : card.right;

    const { nextState, ending } = applyChoice(gameState, choice, ENDINGS);

    if (ending) {
        playSfx(ending.type.includes('GOOD') ? 'SUCCESS' : 'GAME_OVER');
        const newMeta = {
            ...meta,
            coins: meta.coins + nextState.turnCount, // 每生存一天获得一金币
            unlockedEndings: Array.from(new Set([...meta.unlockedEndings, ending.id]))
        };
        setMeta(newMeta);
        saveMeta(newMeta);
        setGameState({ ...nextState, isGameOver: true, ending });
        setView(View.ENDING);
    } else {
        const nextCard = pickNextCard(nextState);
        setGameState({ ...nextState, currentCard: nextCard, history: [...nextState.history, nextCard?.id || ""] });
    }
    
    setProjectedEffect(null);
  }, [gameState, meta]);

  return {
    view, setView, meta, gameState, selectedRole, selectedRoleIndex, selectedPerks, activeSeed,
    prevStats, triggerShake, projectedEffect, setProjectedEffect,
    theme: (() => {
        const turns = gameState?.turnCount ?? 0;
        const stage = turns > 50 ? 'empire' : (turns > 20 ? 'hub' : 'garage');
        return resolveStageTheme(getPgcTheme(debugThemeId), stage);
    })(),
    debugTheme: {
      themeId: debugThemeId,
      themeIds: PGC_THEME_IDS,
      setThemeId: (id: string) => {
        setDebugThemeId(id);
        try {
          localStorage.setItem('sv_founder_theme_debug', id);
        } catch {
          // ignore
        }
      }
    },
    selectRole: (dir: 'next' | 'prev') => {
        playSfx('POP');
        setSelectedRoleIndex(p => dir === 'next' ? (p + 1) % ROLES.length : (p - 1 + ROLES.length) % ROLES.length);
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
    handleChoice
  };
};
