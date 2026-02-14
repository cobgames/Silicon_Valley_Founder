
import React from 'react';
import { MetaData, ShopItem, Role } from '../types';
import { View } from '../hooks/useGameEngine';
import { playSfx } from '../services/audioManager';
import type { ResolvedStageTheme } from '../domain/theme';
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
  ruleset?: RulesetManifest;
}

export const ShopView: React.FC<ShopViewProps> = ({ meta, role, items, selectedPerks, activeSeed, onTogglePerk, onLaunch, onChangeView, theme, ruleset }) => {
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
      <div className="relative flex h-full flex-col overflow-hidden transition-colors duration-500" style={{ backgroundColor: t.bg, color: t.text }}>
          <div className="absolute inset-0 bg-gradient-to-b from-[rgba(255,255,255,0.24)] via-transparent to-[rgba(228,236,245,0.65)] pointer-events-none" />

          <header className="relative z-20 px-4 pt-4">
            <div className="flex items-center justify-between">
              <button
                onClick={() => { playSfx('POP'); onChangeView(View.MENU); }}
                className="h-12 w-12 rounded-full border flex items-center justify-center text-3xl leading-none hover:brightness-105 active:scale-95 transition-all shadow-[0_8px_24px_rgba(15,23,42,0.16)]"
                style={{ borderColor: 'rgba(255,255,255,0.7)', backgroundColor: 'rgba(245,240,232,0.88)', color: '#4A433D' }}
                aria-label="Back"
              >
                <span className="mb-1">‹</span>
              </button>
              <div className="rounded-full border px-4 py-1.5 text-[11px] font-black tracking-[0.2em] uppercase shadow-[0_6px_18px_rgba(15,23,42,0.14)]" style={{ borderColor: 'rgba(255,255,255,0.65)', backgroundColor: 'rgba(117,101,89,0.9)', color: '#F6F1E8' }}>
                Supply Desk
              </div>
              <div className="h-12 w-12" />
            </div>
          </header>

          <div className="relative z-20 mt-2 px-4">
            <div className="rounded-[24px] border px-4 py-3 backdrop-blur-md shadow-[0_16px_36px_rgba(15,23,42,0.2)]" style={{ borderColor: 'rgba(255,255,255,0.65)', backgroundColor: 'rgba(217,229,241,0.74)' }}>
              <div className="text-center text-[11px] uppercase tracking-[0.22em] font-bold text-[#4F6178]">Role · {role.name}</div>
              <div className="mt-2 flex items-center justify-between rounded-xl border px-3 py-2 bg-white/55" style={{ borderColor: 'rgba(255,255,255,0.7)' }}>
                <span className="text-sm font-semibold text-[#4A5670]">AVAILABLE {moneyLabel}</span>
                <span className="text-2xl font-black text-[#1E2A44]">${remainingCoins}</span>
              </div>
              <div className="mt-2 text-center text-[11px] font-semibold text-[#63758C]">SEED: {activeSeed}</div>
            </div>
          </div>

          <div className="relative z-20 flex-1 overflow-y-auto px-4 pt-3 pb-2 no-scrollbar">
            <div className="space-y-2.5">
              {items.map((item) => {
                const isSelected = !!selectedPerks.find((p) => p.id === item.id);
                const canAfford = remainingCoins >= item.price;
                const isDisabled = !isSelected && !canAfford;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => !isDisabled && onTogglePerk(item)}
                    className={`w-full rounded-2xl border px-3 py-3 text-left transition-all ${
                      isDisabled ? 'opacity-55 grayscale cursor-not-allowed' : 'hover:brightness-105 active:scale-[0.99]'
                    }`}
                    style={
                      isSelected
                        ? { backgroundColor: '#111E39', color: '#F3F7FF', borderColor: 'rgba(255,255,255,0.72)', boxShadow: '0 10px 24px rgba(17, 30, 57, 0.32)' }
                        : { backgroundColor: 'rgba(247,251,255,0.84)', color: '#2E3C53', borderColor: 'rgba(255,255,255,0.7)' }
                    }
                  >
                    <div className="flex items-center gap-3">
                      <div className="text-3xl leading-none">{item.icon}</div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-black uppercase tracking-[0.1em]">{item.name}</div>
                        <div className={`mt-1 text-xs leading-tight ${isSelected ? 'text-blue-100/90' : 'text-[#6B7890]'}`}>{item.description}</div>
                      </div>
                      <div className={`text-xl font-black ${isSelected ? 'text-[#E0ECFF]' : 'text-[#1F2B46]'}`}>
                        ${item.price}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <footer className="relative z-20 px-4 pb-4 pt-2">
            <div className="rounded-[26px] border p-3 backdrop-blur-md shadow-[0_16px_36px_rgba(15,23,42,0.2)]" style={{ borderColor: 'rgba(255,255,255,0.65)', backgroundColor: 'rgba(214,228,240,0.72)' }}>
              <button
                onClick={onLaunch}
                className="w-full rounded-full py-4 text-[21px] font-black tracking-[0.14em] transition-all hover:brightness-105 active:scale-[0.985]"
                style={{ backgroundColor: '#111E39', color: '#F3F7FF', boxShadow: '0 10px 24px rgba(17, 30, 57, 0.32)' }}
              >
                {selectedPerks.length > 0 ? 'PAY & LAUNCH' : 'SKIP & LAUNCH'}
              </button>
            </div>
          </footer>
      </div>
    );
};
