
import React, { useEffect, useState } from 'react';
import { Stats, StatKey } from '../types';

interface Particle {
  id: number;
  x: string; // Percentage for left position
  y: number;
  icon: string;
  color: string;
}

interface VFXLayerProps {
  stats: Stats;
  prevStats: Stats | null;
  triggerShake: boolean;
}

// Map stat keys to horizontal position percentages on the StatBar
const STAT_POSITIONS: Record<StatKey, string> = {
  money: '15%',
  sanity: '38%',
  team: '62%',
  hype: '85%'
};

const STAT_ICONS: Record<StatKey, string> = {
  money: '💰',
  sanity: '🧠',
  team: '👥',
  hype: '🚀'
};

export const VFXLayer: React.FC<VFXLayerProps> = ({ stats, prevStats, triggerShake }) => {
  const [particles, setParticles] = useState<Particle[]>([]);
  const [isCritical, setIsCritical] = useState(false);

  // 1. Handle Critical State (Red Vignette)
  useEffect(() => {
    // Cast to number[] to fix unknown comparison error
    const statValues = Object.values(stats) as number[];
    const critical = statValues.some(val => val < 20 && val > 0);
    setIsCritical(critical);
  }, [stats]);

  // 2. Handle Particles generation on stat change
  useEffect(() => {
    if (!prevStats) return;

    const newParticles: Particle[] = [];
    let particleIdCounter = Date.now();

    (Object.keys(stats) as StatKey[]).forEach(key => {
      const diff = stats[key] - prevStats[key];
      // Only show particles for significant gains (> 0) to avoid clutter, 
      // or maybe very small particles for losses? Let's stick to gains for "Reward" feel.
      if (diff > 0) {
        // Spawn 1-3 particles depending on magnitude
        const count = Math.min(Math.ceil(diff / 5), 3);
        
        for (let i = 0; i < count; i++) {
          newParticles.push({
            id: particleIdCounter + i,
            x: STAT_POSITIONS[key],
            y: 80, // Start near the top area
            icon: STAT_ICONS[key],
            color: '#22c55e' // Green for gain
          });
        }
      }
    });

    if (newParticles.length > 0) {
      setParticles(prev => [...prev, ...newParticles]);
      // Cleanup particles after animation
      setTimeout(() => {
        setParticles(prev => prev.slice(newParticles.length));
      }, 1000);
    }

  }, [stats, prevStats]);

  return (
    <div className={`pointer-events-none fixed inset-0 z-50 overflow-hidden ${triggerShake ? 'animate-shake-hard' : ''}`}>
      
      {/* Critical State Vignette */}
      {isCritical && (
        <div className="absolute inset-0 animate-pulse-red pointer-events-none mix-blend-multiply" />
      )}

      {/* Floating Particles */}
      {particles.map(p => (
        <div
          key={p.id}
          className="absolute animate-float-up text-xl font-bold drop-shadow-md"
          style={{
            left: p.x,
            top: '80px', // Below the stat bar
          }}
        >
          {p.icon}
        </div>
      ))}
    </div>
  );
};
