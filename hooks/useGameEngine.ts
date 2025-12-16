
import { useState, useMemo, useCallback } from 'react';
import { ROLES, ENDINGS, CARDS, RELICS } from '../constants';
import { GameState, MetaData, Role, Ending, Stats, ShopItem, GameMode, Card } from '../types';
import { saveMeta, loadMeta } from '../services/storage';
import { pickNextCard, checkEnding, clamp } from '../services/gameLogic';
import { initAudio, playSfx } from '../services/audioManager';
import { rng } from '../services/random';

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
  
  // Selection State (Transient)
  const [selectedRoleIndex, setSelectedRoleIndex] = useState(0);
  const [selectedPerks, setSelectedPerks] = useState<ShopItem[]>([]);
  const [activeSeed, setActiveSeed] = useState<string>("");
  const [activeGameMode, setActiveGameMode] = useState<GameMode>('NORMAL');

  // Visual/VFX State
  const [prevStats, setPrevStats] = useState<Stats | null>(null);
  const [triggerShake, setTriggerShake] = useState(false);
  const [projectedEffect, setProjectedEffect] = useState<any>(null);

  const selectedRole = ROLES[selectedRoleIndex];

  // --- ACTIONS ---

  const selectRole = (direction: 'next' | 'prev') => {
    playSfx('POP');
    if (direction === 'next') {
        setSelectedRoleIndex((prev) => (prev + 1) % ROLES.length);
    } else {
        setSelectedRoleIndex((prev) => (prev - 1 + ROLES.length) % ROLES.length);
    }
  };

  const prepareGame = (mode: GameMode, seed?: string) => {
    // Check lock
    if (meta.coins < selectedRole.price && !meta.unlockedRoles.includes(selectedRole.id)) {
      playSfx('DAMAGE');
      alert("Insufficient Capital!");
      return;
    }

    // Seed Logic
    let finalSeed = "";
    if (mode === 'DAILY') {
        const date = new Date();
        finalSeed = `DAILY-${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
    } else if (mode === 'CUSTOM') {
        finalSeed = seed || "RANDOM";
    } else {
        finalSeed = Math.random().toString(36).substring(7);
    }

    setActiveSeed(finalSeed);
    setActiveGameMode(mode);
    setSelectedPerks([]);
    setView(View.SHOP);
    playSfx('POP');
  };

  const togglePerk = (perk: ShopItem) => {
      const isSelected = !!selectedPerks.find(p => p.id === perk.id);
      if (isSelected) {
          setSelectedPerks(prev => prev.filter(p => p.id !== perk.id));
          playSfx('POP');
      } else {
          const currentCost = selectedPerks.reduce((sum, p) => sum + p.price, 0);
          const roleCost = (selectedRole.price > 0 && !meta.unlockedRoles.includes(selectedRole.id)) ? selectedRole.price : 0;
          if (meta.coins >= currentCost + perk.price + roleCost) {
               setSelectedPerks(prev => [...prev, perk]);
               playSfx('COIN');
          } else {
               playSfx('DAMAGE');
          }
      }
  };

  const createInitialState = (role: Role, perks: ShopItem[], seed: string, gameMode: GameMode): GameState => {
    const stats = { ...role.start_stats };
    perks.forEach(perk => {
        if (perk.effect.money) stats.money = clamp(stats.money + perk.effect.money, 0, 100);
        if (perk.effect.sanity) stats.sanity = clamp(stats.sanity + perk.effect.sanity, 0, 100);
        if (perk.effect.team) stats.team = clamp(stats.team + perk.effect.team, 0, 100);
        if (perk.effect.hype) stats.hype = clamp(stats.hype + perk.effect.hype, 0, 100);
    });

    return {
        stats: stats,
        tags: [...role.start_tags],
        turnCount: 0,
        currentCard: null, 
        history: [],
        isGameOver: false,
        ending: null,
        seed: seed,
        gameMode: gameMode
    };
  };

  const launchGame = () => {
    initAudio();
    playSfx('START');
    rng.seed(activeSeed);

    let newMeta = { ...meta };
    let cost = 0;

    if (selectedRole.price > 0 && !meta.unlockedRoles.includes(selectedRole.id)) {
        cost += selectedRole.price;
        newMeta.unlockedRoles.push(selectedRole.id);
    }
    selectedPerks.forEach(p => cost += p.price);

    if (meta.coins < cost) {
        playSfx('DAMAGE');
        return;
    }

    if (cost > 0) {
        newMeta.coins -= cost;
        saveMeta(newMeta);
        setMeta(newMeta);
        playSfx('COIN');
    }

    const state = createInitialState(selectedRole, selectedPerks, activeSeed, activeGameMode);
    const firstCard = pickNextCard(state);
    
    setPrevStats(state.stats); 
    setGameState({ ...state, currentCard: firstCard, history: firstCard ? [firstCard.id] : [] });
    setView(View.GAME);
  };

  const handleChoice = useCallback((direction: 'left' | 'right') => {
    if (!gameState || !gameState.currentCard) return;

    setPrevStats(gameState.stats);

    const card = gameState.currentCard;
    const choice = direction === 'left' ? card.left : card.right;

    // VFX Logic
    const hasBigDamage = Object.values(choice.effects).some(val => (val || 0) <= -15);
    if (hasBigDamage) {
        setTriggerShake(true);
        setTimeout(() => setTriggerShake(false), 400); 
        playSfx('DAMAGE');
    } else if ((choice.effects.money || 0) > 0) {
        playSfx('COIN');
    }

    const newStats: Stats = {
      money: clamp(gameState.stats.money + (choice.effects.money || 0), 0, 100),
      sanity: clamp(gameState.stats.sanity + (choice.effects.sanity || 0), 0, 100),
      team: clamp(gameState.stats.team + (choice.effects.team || 0), 0, 100),
      hype: clamp(gameState.stats.hype + (choice.effects.hype || 0), 0, 100),
    };

    let newTags = [...gameState.tags];
    if (choice.add_tag) newTags = [...newTags, ...choice.add_tag];
    if (choice.remove_tag) newTags = newTags.filter(t => !choice.remove_tag?.includes(t));

    const turn = gameState.turnCount + 1;

    // Relic Checking
    const currentUnlockedRelics = new Set(meta.unlockedRelics);
    let relicFound = false;
    if (newStats.money >= 100 && !currentUnlockedRelics.has("relic_gold_pot")) {
        currentUnlockedRelics.add("relic_gold_pot");
        relicFound = true;
    }
    if (relicFound) {
        const updatedMeta = { ...meta, unlockedRelics: Array.from(currentUnlockedRelics) };
        setMeta(updatedMeta);
        saveMeta(updatedMeta);
        playSfx('SUCCESS');
    }

    let nextState: GameState = {
      ...gameState,
      stats: newStats,
      tags: newTags,
      turnCount: turn,
    };

    let ending: Ending | null = null;
    if (choice.trigger_ending) {
      ending = ENDINGS.find(e => e.id === choice.trigger_ending) || null;
    }
    if (!ending) {
      ending = checkEnding(newStats, newTags, turn);
    }

    if (ending) {
        finishGame(nextState, ending);
    } else {
        const nextCard = pickNextCard(nextState);
        nextState.currentCard = nextCard;
        if (nextCard) nextState.history.push(nextCard.id);
        setGameState(nextState);
    }
    
    setProjectedEffect(null);
  }, [gameState, meta]);

  const finishGame = (finalState: GameState, ending: Ending) => {
    const isGood = ending.type === 'GOOD_END' || ending.type === 'LEGENDARY_END' || ending.type === 'SCIFI_END';
    playSfx(isGood ? 'SUCCESS' : 'GAME_OVER');

    const coinsEarned = finalState.turnCount;
    const newUnlockedRelics = new Set(meta.unlockedRelics);
    const relic = RELICS.find(r => r.condition.ending_id === ending.id);
    if (relic && !newUnlockedRelics.has(relic.id)) {
        newUnlockedRelics.add(relic.id);
    }

    const newMeta = {
      ...meta,
      coins: meta.coins + coinsEarned,
      unlockedEndings: Array.from(new Set([...meta.unlockedEndings, ending.id])),
      unlockedRelics: Array.from(newUnlockedRelics)
    };

    saveMeta(newMeta);
    setMeta(newMeta);
    setGameState({ ...finalState, isGameOver: true, ending: ending });
    setView(View.ENDING);
  };

  const getThemeStyles = () => {
    if (view !== View.GAME || !gameState) return { 
        bg: '#C8B88A', 
        text: '#2C241B',
        label: '',
        style: {}
    };

    const turns = gameState.turnCount;
    if (turns < 20) {
        return { 
            bg: '#C8B88A', 
            text: '#2C241B', 
            accent: '#2C241B', 
            ui: '#F3EFE0',
            label: 'LV.1 GARAGE',
            style: { backgroundImage: 'radial-gradient(#b0a076 1px, transparent 1px)', backgroundSize: '20px 20px' }
        }; 
    } else if (turns < 50) {
        return { 
            bg: '#e2e8f0', 
            text: '#0f172a', 
            accent: '#334155', 
            ui: '#ffffff',
            label: 'LV.2 OFFICE A',
            style: { backgroundImage: 'linear-gradient(to right, #cbd5e1 1px, transparent 1px), linear-gradient(to bottom, #cbd5e1 1px, transparent 1px)', backgroundSize: '40px 40px' }
        };
    } else {
        return { 
            bg: '#111827', 
            text: '#F3F4F6', 
            accent: '#818CF8', 
            ui: '#1F2937',
            label: 'LV.3 SKYSCRAPER',
            style: { backgroundImage: 'radial-gradient(circle at 50% 100%, #3730a3 0%, #111827 50%)', backgroundSize: '100% 100%' }
        };
    }
  };

  return {
    view,
    setView,
    meta,
    gameState,
    selectedRole,
    selectedRoleIndex,
    selectedPerks,
    activeSeed,
    // Visuals
    prevStats,
    triggerShake,
    projectedEffect,
    setProjectedEffect,
    theme: getThemeStyles(),
    // Actions
    selectRole,
    prepareGame,
    togglePerk,
    launchGame,
    handleChoice,
  };
};
