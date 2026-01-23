
import React from 'react';
import { MetaData, ShopItem, Role } from '../types';
import { View } from '../hooks/useGameEngine';
import { playSfx } from '../services/audioManager';
import type { ResolvedStageTheme } from '../domain/theme';
import { ThemeDebugPanel, type ThemeDebugState } from '../components/ThemeDebugPanel';
import type { RulesetManifest } from '../domain/creator/packTypes';

interface ShopViewProps {
  meta: MetaData;
  role: Role;
  items: ShopItem[];
  selectedPerks: ShopItem[];
  activeSeed: string;
  onTogglePerk: (perk: ShopItem) => void;
  onLaunch: () => void;
  onChangeView: (view: View) => void;
  theme?: ResolvedStageTheme;
  debugTheme?: ThemeDebugState;
  ruleset?: RulesetManifest;
}

export const ShopView: React.FC<ShopViewProps> = ({ meta, role, items, selectedPerks, activeSeed, onTogglePerk, onLaunch, onChangeView, theme, debugTheme, ruleset }) => {
    const totalCost = selectedPerks.reduce((sum, p) => sum + p.price, 0);
    const roleCost = (role.price > 0 && !meta.unlockedRoles.includes(role.id)) ? role.price : 0;
    const remainingCoins = meta.coins - totalCost - roleCost;
    const t: ResolvedStageTheme = theme ?? {
      bg: '#C8B88A',
      text: '#2C241B',
      label: 'GARAGE',
      accent: '#2C241B',
      ui: '#F3EFE0'
    };
    const moneyLabel = ruleset?.stat_display?.money?.label ?? 'CAPITAL';

    return (
      <div className="flex flex-col h-full relative transition-colors duration-500" style={{ backgroundColor: t.bg, color: t.text }}>
          <ThemeDebugPanel theme={t} debugTheme={debugTheme} position="top-right" />
          <div className="p-6 shadow-xl z-20" style={{ backgroundColor: t.ui, color: t.text }}>
              <h2 className="font-black text-3xl uppercase tracking-widest text-center">Black Market</h2>
              <div className="flex justify-between items-center mt-4 p-2 rounded-lg" style={{ backgroundColor: 'rgba(0,0,0,0.12)' }}>
                  <span className="text-sm font-mono opacity-70">AVAILABLE {moneyLabel}:</span>
                  <span className="text-xl font-bold font-mono" style={{ color: t.accent }}>{remainingCoins}</span>
              </div>
              <div className="mt-2 text-center">
                  <span className="text-[10px] font-mono opacity-50 uppercase border px-2 rounded" style={{ borderColor: 'rgba(0,0,0,0.15)' }}>
                      SEED: {activeSeed}
                  </span>
              </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {items.map(item => {
                  const isSelected = !!selectedPerks.find(p => p.id === item.id);
                  const canAfford = remainingCoins >= item.price;
                  const isDisabled = !isSelected && !canAfford;

                  return (
                      <div 
                        key={item.id} 
                        onClick={() => !isDisabled && onTogglePerk(item)}
                        className={`p-4 rounded-xl border-2 transition-all flex items-center gap-4 relative overflow-hidden ${
                          isDisabled ? 'opacity-50 grayscale cursor-not-allowed' : 'cursor-pointer hover:brightness-110'
                        }`}
                        style={
                          isSelected
                            ? { backgroundColor: t.accent, color: t.bg, borderColor: t.accent }
                            : { backgroundColor: t.ui, color: t.text, borderColor: 'rgba(0,0,0,0.25)' }
                        }
                      >
                          <div className="text-4xl">{item.icon}</div>
                          <div className="flex-1">
                              <div className="font-bold uppercase tracking-wider text-sm">{item.name}</div>
                              <div className="text-xs opacity-70 italic leading-tight mt-1">{item.description}</div>
                          </div>
                          <div className="font-mono font-bold text-lg" style={{ color: isDisabled ? '#ef4444' : t.accent }}>
                              ${item.price}
                          </div>
                      </div>
                  )
              })}
          </div>

          <div className="p-6 z-20 border-t" style={{ backgroundColor: t.ui, borderColor: 'rgba(0,0,0,0.12)' }}>
              <button 
                  onClick={onLaunch}
                  className="w-full py-4 font-black text-xl uppercase tracking-widest rounded-xl shadow-xl hover:scale-105 transition-transform"
                  style={{ backgroundColor: t.accent, color: t.bg }}
              >
                  {selectedPerks.length > 0 ? "PAY & LAUNCH" : "SKIP & LAUNCH"}
              </button>
               <button onClick={() => { playSfx('POP'); onChangeView(View.MENU); }} className="w-full mt-3 text-xs font-bold underline opacity-50 hover:opacity-100 uppercase tracking-widest text-center">
                    BACK TO MENU
                </button>
          </div>
      </div>
    );
};
