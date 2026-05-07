import React, { useEffect, useMemo, useState } from 'react';
import { Stats, StatKey } from '../types';
import type { RulesetManifest } from '@domain/creator/packTypes';

interface Particle {
  id: number;
  x: string; // Percentage for left position
  y: number;
  icon: string;
  color: string;
  value: number;
  scale: number;
  duration: number;
  direction: 'up' | 'down';
}

interface VFXLayerProps {
  stats: Stats;
  prevStats: Stats | null;
  triggerShake: boolean;
  ruleset?: RulesetManifest;
}

// Map stat keys to horizontal position percentages on the StatBar
const STAT_POSITIONS: Record<StatKey, string> = {
  money: '15%',
  sanity: '38%',
  team: '62%',
  hype: '85%',
};

const STAT_ICONS: Record<StatKey, string> = {
  money: '💰',
  sanity: '🧠',
  team: '👥',
  hype: '🚀',
};

export const VFXLayer: React.FC<VFXLayerProps> = ({ stats, prevStats, triggerShake, ruleset }) => {
  const [particles, setParticles] = useState<Particle[]>([]);
  const [isCritical, setIsCritical] = useState(false);
  const display = ruleset?.stat_display;

  const statIcons = useMemo(
    () => ({
      money: display?.money?.icon || STAT_ICONS.money,
      sanity: display?.sanity?.icon || STAT_ICONS.sanity,
      team: display?.team?.icon || STAT_ICONS.team,
      hype: display?.hype?.icon || STAT_ICONS.hype,
    }),
    [display],
  );

  // 1. Handle Critical State (Red Vignette)
  useEffect(() => {
    // Cast to number[] to fix unknown comparison error
    const statValues = Object.values(stats) as number[];
    const critical = statValues.some((val) => val < 20 && val > 0);
    setIsCritical(critical);
  }, [stats]);

  // 2. Handle Particles generation on stat change
  useEffect(() => {
    if (!prevStats) return;

    const newParticles: Particle[] = [];
    let particleIdCounter = Date.now();

    (Object.keys(stats) as StatKey[]).forEach((key) => {
      const diff = stats[key] - prevStats[key];
      if (diff === 0) return;
      const magnitude = Math.min(Math.abs(diff), 30);
      const scale = 0.9 + (magnitude / 30) * 0.3;
      const duration = 900 + magnitude * 15;
      const isPositive = diff > 0;

      newParticles.push({
        id: particleIdCounter++,
        x: STAT_POSITIONS[key as keyof typeof STAT_POSITIONS],
        y: 80,
        icon: statIcons[key as keyof typeof statIcons],
        color: isPositive ? '#22c55e' : '#ef4444',
        value: diff,
        scale,
        duration,
        direction: isPositive ? 'up' : 'down',
      });
    });

    if (newParticles.length > 0) {
      setParticles((prev) => [...prev, ...newParticles]);
      const ids = newParticles.map((p) => p.id);
      const maxDuration = Math.max(...newParticles.map((p) => p.duration));
      setTimeout(() => {
        setParticles((prev) => prev.filter((p) => !ids.includes(p.id)));
      }, maxDuration);
    }
  }, [stats, prevStats, statIcons]);

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-50 overflow-hidden ${triggerShake ? 'vfx-shake-hard' : ''}`}
    >
      {/* Critical State Vignette */}
      {isCritical && (
        <div className="absolute inset-0 vfx-pulse-red pointer-events-none mix-blend-multiply" />
      )}

      {/* Floating Particles */}
      {particles.map((p) => (
        <div
          key={p.id}
          className={`absolute text-sm font-black drop-shadow-md select-none ${p.direction === 'up' ? 'vfx-float-up' : 'vfx-float-down'}`}
          style={{
            left: p.x,
            top: `${p.y}px`,
            color: p.color,
            animationDuration: `${p.duration}ms`,
            transform: `translateX(-50%) scale(${p.scale})`,
          }}
        >
          <span className="mr-1">{p.icon}</span>
          <span>{p.value > 0 ? `+${p.value}` : p.value}</span>
        </div>
      ))}
    </div>
  );
};
