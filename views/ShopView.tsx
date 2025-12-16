
import React from 'react';
import { SHOP_ITEMS } from '../constants';
import { MetaData, ShopItem, Role } from '../types';
import { View } from '../hooks/useGameEngine';
import { playSfx } from '../services/audioManager';

interface ShopViewProps {
  meta: MetaData;
  role: Role;
  selectedPerks: ShopItem[];
  activeSeed: string;
  onTogglePerk: (perk: ShopItem) => void;
  onLaunch: () => void;
  onChangeView: (view: View) => void;
}

export const ShopView: React.FC<ShopViewProps> = ({ meta, role, selectedPerks, activeSeed, onTogglePerk, onLaunch, onChangeView }) => {
    const totalCost = selectedPerks.reduce((sum, p) => sum + p.price, 0);
    const roleCost = (role.price > 0 && !meta.unlockedRoles.includes(role.id)) ? role.price : 0;
    const remainingCoins = meta.coins - totalCost - roleCost;

    return (
      <div className="flex flex-col h-full bg-[#1a1a1a] text-[#C8B88A] relative">
          <div className="bg-[#2C241B] p-6 shadow-xl z-20">
              <h2 className="font-black text-3xl uppercase tracking-widest text-center">Black Market</h2>
              <div className="flex justify-between items-center mt-4 bg-black/30 p-2 rounded-lg">
                  <span className="text-sm font-mono opacity-70">AVAILABLE CAPITAL:</span>
                  <span className="text-xl font-bold font-mono text-[#FBBF24]">{remainingCoins}</span>
              </div>
              <div className="mt-2 text-center">
                  <span className="text-[10px] font-mono opacity-50 uppercase border border-white/20 px-2 rounded">
                      SEED: {activeSeed}
                  </span>
              </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {SHOP_ITEMS.map(item => {
                  const isSelected = !!selectedPerks.find(p => p.id === item.id);
                  const canAfford = remainingCoins >= item.price;
                  const isDisabled = !isSelected && !canAfford;

                  return (
                      <div 
                        key={item.id} 
                        onClick={() => !isDisabled && onTogglePerk(item)}
                        className={`p-4 rounded-xl border-2 transition-all flex items-center gap-4 relative overflow-hidden
                            ${isSelected 
                                ? 'bg-[#C8B88A] text-[#2C241B] border-[#FBBF24] shadow-[0_0_15px_rgba(251,191,36,0.5)] cursor-pointer' 
                                : isDisabled 
                                    ? 'bg-[#2C241B] border-gray-700 opacity-50 grayscale cursor-not-allowed'
                                    : 'bg-[#2C241B] border-gray-600 opacity-90 cursor-pointer hover:border-gray-400'
                            }
                        `}
                      >
                          <div className="text-4xl">{item.icon}</div>
                          <div className="flex-1">
                              <div className="font-bold uppercase tracking-wider text-sm">{item.name}</div>
                              <div className="text-xs opacity-70 italic leading-tight mt-1">{item.description}</div>
                          </div>
                          <div className={`font-mono font-bold text-lg ${isDisabled ? 'text-red-500' : 'text-[#FBBF24]'}`}>
                              ${item.price}
                          </div>
                      </div>
                  )
              })}
          </div>

          <div className="p-6 bg-[#2C241B] z-20 border-t border-white/10">
              <button 
                  onClick={onLaunch}
                  className="w-full py-4 bg-[#FBBF24] text-[#2C241B] font-black text-xl uppercase tracking-widest rounded-xl shadow-xl hover:scale-105 transition-transform"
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
