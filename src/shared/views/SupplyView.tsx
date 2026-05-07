import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  Backpack,
  Check,
  X,
  Recycle,
  Plus,
  Star,
  Crown,
  BookOpen,
  Coffee,
  Zap,
  Package,
} from 'lucide-react';
import { Product, MembershipTier, MetaData, GachaPack, Sticker, Rarity } from '../types';
import { GACHA_PACKS, ALL_STICKERS } from '@shared/data/stickers';
import { playSfx } from '@shared/services/audioManager';
import { Sprite } from '@shared/components/Sprite';
import { ENERGY_BAR_DATA } from '@shared/data/energyBarData';
import {
  createWebPaymentOrder,
  drawGachaPack,
  notifyWebPayment,
  walletToMetaPatch,
} from '@shared/services/api/endpoints';
import { useI18n } from '@shared/i18n/useI18n';

// --- Assets Imports ---
// FIX: Use absolute path for assets in this environment as imports are not supported for non-JS files without a bundler.
const energySheetUrl = '/Assets/sprites/energy_bar_sheet.png';
const energySheetData = ENERGY_BAR_DATA;

// --- Configuration Data ---

const MEMBERSHIPS = [
  {
    id: 'wanderer',
    title: 'Wanderer',
    price: '$3.99',
    benefits: ['No Ads', 'Daily +30 ✨'],
    theme: {
      bg: 'bg-[#E6DCC3]', // Kraft
      border: 'border-[#A1887F]',
      text: 'text-[#5D4037]',
      accent: 'bg-[#8D6E63]',
      texture: 'opacity-20 bg-[url("https://www.transparenttextures.com/patterns/cardboard.png")]',
    },
    icon: <BookOpen size={24} />,
  },
  {
    id: 'resident',
    title: 'Resident',
    price: '$9.99',
    tag: 'BEST VALUE',
    benefits: ['HD Vision', 'Daily +100 ✨', '-10% Shop'],
    theme: {
      bg: 'bg-[#FDFCF8]', // Cream
      border: 'border-[#D4AF37]',
      text: 'text-[#4A453F]',
      accent: 'bg-[#D4AF37]',
      texture:
        'opacity-10 bg-[url("https://www.transparenttextures.com/patterns/cream-paper.png")]',
      shine: true,
    },
    icon: <Star size={24} fill="#D4AF37" className="text-[#D4AF37]" />,
  },
  {
    id: 'architect',
    title: 'Architect',
    price: '$19.99',
    tag: 'VIP',
    benefits: ['Legendary Aura', 'Daily +300 ✨', '-20% Shop'],
    theme: {
      bg: 'bg-[#1E293B]', // Dark
      border: 'border-[#6366F1]',
      text: 'text-white',
      accent: 'bg-[#6366F1]',
      texture: '',
      holo: true,
    },
    icon: <Crown size={24} fill="#818CF8" className="text-[#818CF8]" />,
  },
];

// Mapped to the specific filenames in the JSON
const ENERGY_PRODUCTS: Product[] = [
  {
    id: 'e1',
    name: 'Espresso',
    description: 'Small Boost',
    price: '$0.99',
    category: 'energy',
    sparkValue: 50,
    icon: '☕',
    spriteId: 'img_supply_energy_01_espresso.png',
  },
  {
    id: 'e2',
    name: 'Double Shot',
    description: 'Morning Fuel',
    price: '$1.99',
    category: 'energy',
    sparkValue: 120,
    icon: '🥤',
    spriteId: 'img_supply_energy_02_double.png',
  },
  {
    id: 'e3',
    name: 'Cold Brew',
    description: 'Chilled Energy',
    price: '$4.99',
    category: 'energy',
    sparkValue: 350,
    tag: '+10%',
    icon: '🫙',
    spriteId: 'img_supply_energy_03_coldbrew.png',
  },
  {
    id: 'e4',
    name: 'Pour Over',
    description: 'Artisan Brew',
    price: '$9.99',
    category: 'energy',
    sparkValue: 800,
    tag: '+15%',
    icon: '🫖',
    spriteId: 'img_supply_energy_04_pourover.png',
  },
  {
    id: 'e5',
    name: 'The Keg',
    description: 'Bulk Supply',
    price: '$19.99',
    category: 'energy',
    sparkValue: 1800,
    tag: '+25%',
    icon: '🛢️',
    spriteId: 'img_supply_energy_05_keg.png',
  },
  {
    id: 'e6',
    name: 'The Silo',
    description: 'Industrial',
    price: '$49.99',
    category: 'energy',
    sparkValue: 5000,
    tag: '💎 BEST',
    icon: '🏭',
    spriteId: 'img_supply_energy_06_silo.png',
  },
];

const RECYCLE_VALUES: Record<Rarity, number> = {
  N: 10,
  R: 30,
  SR: 80,
  SSR: 200,
  SP: 500,
};

const RARITY_ORDER: Rarity[] = ['N', 'R', 'SR', 'SSR', 'SP'];

const RARITY_STYLES: Record<Rarity, { border: string; badge: string; badgeClass: string }> = {
  N: { border: 'border-white', badge: '', badgeClass: '' },
  R: { border: 'border-[#A8E6CF]', badge: 'R', badgeClass: 'bg-[#A8E6CF] text-[#1A4D2E]' },
  SR: { border: 'border-[#60A5FA]', badge: 'SR', badgeClass: 'bg-[#60A5FA] text-white' },
  SSR: { border: 'border-[#FBBF24]', badge: 'SSR', badgeClass: 'bg-[#FBBF24] text-black' },
  SP: { border: 'border-[#E879F9]', badge: 'SP', badgeClass: 'bg-[#E879F9] text-white' },
};

const pickRarity = (rates: Record<Rarity, number>): Rarity => {
  const roll = Math.random();
  let acc = 0;
  for (const rarity of RARITY_ORDER) {
    acc += rates[rarity] ?? 0;
    if (roll <= acc) return rarity;
  }
  return 'N';
};

const DEFAULT_WEB_CHANNEL: 'wechat' | 'alipay' = 'alipay';

function parseUsdToRmb(price: string): number {
  const numeric = Number(String(price || '').replace(/[^0-9.]/g, ''));
  if (!Number.isFinite(numeric) || numeric <= 0) return 1;
  return Math.max(1, Math.round(numeric * 7.2));
}

function toServerMembershipTier(id: MembershipTier): 'wanderer' | 'resident' | 'architect' {
  if (id === 'architect') return 'architect';
  if (id === 'resident') return 'resident';
  return 'wanderer';
}

function mapStickerResult(input: {
  id: string;
  name: string;
  emoji: string;
  rarity: string;
}): Sticker {
  const known = ALL_STICKERS.find((item) => item.id === input.id);
  if (known) return known;
  const normalizedRarity = RARITY_ORDER.includes(input.rarity as Rarity)
    ? (input.rarity as Rarity)
    : 'N';
  return {
    id: input.id,
    packId: 'p-misc',
    name: input.name || input.id,
    emoji: input.emoji || '✨',
    rarity: normalizedRarity,
  };
}

// --- Components ---

const InventoryModal: React.FC<{
  meta: MetaData;
  onClose: () => void;
  onRecycle: (amount: number, ids: string[]) => void;
}> = ({ meta, onClose, onRecycle }) => {
  const { t } = useI18n();
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const inventoryItems = Object.entries(meta.inventory)
    .map(([id, count]) => {
      const sticker = ALL_STICKERS.find((s) => s.id === id);
      return { ...sticker, count: count as number, id };
    })
    .filter((s): s is Sticker & { count: number; id: string } => !!s.emoji);

  const selectDuplicates = () => {
    const newSelected = new Set<string>();
    inventoryItems.forEach((item) => {
      if (item.count > 1) newSelected.add(item.id);
    });
    setSelected(newSelected);
    playSfx('POP');
  };

  const toggleSelect = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  };

  const recycleValue = Array.from(selected).reduce((acc: number, id) => {
    const item = inventoryItems.find((i) => i.id === id);
    if (!item) return acc;
    const val = RECYCLE_VALUES[item.rarity] ?? 0;
    return acc + val;
  }, 0);

  const handleExecute = () => {
    onRecycle(recycleValue, Array.from(selected));
    setSelected(new Set());
  };

  return (
    <div className="fixed inset-0 z-[200] bg-[#FDFCF8] flex flex-col">
      <div className="px-6 py-4 border-b border-black/5 flex items-center justify-between bg-white">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-[#A8E6CF] rounded-xl">
            <Backpack size={20} className="text-[#1A4D2E]" />
          </div>
          <h2 className="text-xl font-black text-[#4A453F]">
            {t('supply.inventory', undefined, 'Inventory')}
          </h2>
        </div>
        <button onClick={onClose} className="p-2 bg-black/5 rounded-full">
          <X size={20} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 grid grid-cols-4 gap-3 content-start">
        {inventoryItems.map((item) => (
          <div
            key={item.id}
            onClick={() => toggleSelect(item.id)}
            className={`aspect-square rounded-2xl border-2 flex flex-col items-center justify-center relative cursor-pointer transition-all ${selected.has(item.id) ? 'border-[#FFB7B2] bg-[#FFB7B2]/10 scale-95' : 'border-[#F1EDE4] bg-white'}`}
          >
            <div className="text-3xl mb-1">{item.emoji}</div>
            <div className="absolute top-1 right-1 bg-black/10 text-[9px] font-black px-1.5 rounded-full text-[#4A453F]">
              x{item.count}
            </div>
            {selected.has(item.id) && (
              <div className="absolute inset-0 flex items-center justify-center bg-[#FFB7B2]/20 rounded-xl">
                <Check className="text-[#FFB7B2]" strokeWidth={4} />
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="p-4 border-t border-black/5 bg-white safe-bottom">
        <div className="flex gap-3">
          <button
            onClick={selectDuplicates}
            className="flex-1 py-3 bg-[#F1EDE4] text-[#4A453F] font-black text-xs rounded-xl uppercase tracking-wider"
          >
            {t('supply.selectDuplicates', undefined, 'Select Duplicates')}
          </button>
          <button
            onClick={handleExecute}
            disabled={recycleValue === 0}
            className="flex-[2] py-3 bg-[#4A453F] disabled:bg-gray-300 text-white font-black text-xs rounded-xl uppercase tracking-wider flex items-center justify-center gap-2"
          >
            <Recycle size={16} /> {t('supply.recycle', undefined, 'Recycle')} (+{recycleValue} ✨)
          </button>
        </div>
      </div>
    </div>
  );
};

const GachaReveal: React.FC<{
  pack: GachaPack;
  sparks: number;
  onClose: () => void;
  onComplete: (stickers: Sticker[], cost: number) => void;
  onDraw: (packId: string, count: 1 | 10) => Promise<{ stickers: Sticker[]; cost: number }>;
}> = ({ pack, sparks, onClose, onComplete, onDraw }) => {
  const { t } = useI18n();
  const [stage, setStage] = useState<'pack' | 'open' | 'show'>('pack');
  const [revealed, setRevealed] = useState<Sticker[]>([]);
  const [drawCount, setDrawCount] = useState<1 | 10>(1);
  const [isOpening, setIsOpening] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  const handleOpen = async () => {
    if (isOpening) return;
    setErrorText(null);
    setIsOpening(true);
    playSfx('SWIPE_START');
    setStage('open');

    try {
      const result = await onDraw(pack.id, drawCount);
      setRevealed(result.stickers);
      setStage('show');
      playSfx('SUCCESS');
      onComplete(result.stickers, result.cost);
    } catch (error) {
      setStage('pack');
      setErrorText(
        error instanceof Error ? error.message : t('supply.drawFailed', undefined, 'Draw failed'),
      );
      playSfx('DAMAGE');
    } finally {
      setIsOpening(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-sm flex items-center justify-center p-6">
      <AnimatePresence mode="wait">
        {stage === 'pack' && (
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 1.5, opacity: 0 }}
            className="w-full max-w-xs aspect-[3/4] rounded-xl relative shadow-2xl cursor-pointer overflow-hidden"
            style={{ background: pack.style.bg }}
            onClick={handleOpen}
          >
            <div className="absolute inset-0 bg-gradient-to-br from-white/40 via-transparent to-black/10 pointer-events-none mix-blend-overlay" />
            {pack.style.foil && (
              <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/30 to-transparent animate-pulse pointer-events-none" />
            )}
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
              <div className="text-6xl mb-4 drop-shadow-md">{pack.icon}</div>
              <h2 className="text-3xl font-black text-[#4A453F] uppercase tracking-tighter leading-none mb-2">
                {pack.name}
              </h2>
              <div className="px-4 py-1 bg-black/10 rounded-full text-xs font-bold text-[#4A453F]">
                {isOpening
                  ? `${t('common.processing')}...`
                  : t('supply.tapOpen', undefined, 'TAP TO RIP OPEN')}
              </div>
            </div>
            <div className="absolute inset-x-0 bottom-6 flex items-center justify-center gap-2">
              {[1, 10].map((count) => (
                <button
                  key={count}
                  onClick={(e) => {
                    e.stopPropagation();
                    setDrawCount(count as 1 | 10);
                  }}
                  disabled={isOpening}
                  className={`px-3 py-1 text-[10px] font-black rounded-full border ${
                    drawCount === count
                      ? 'bg-[#4A453F] text-white border-[#4A453F]'
                      : 'bg-white/80 text-[#4A453F] border-white/60'
                  }`}
                >
                  {count}x
                </button>
              ))}
            </div>
            <div className="absolute inset-x-0 bottom-1 text-center text-[10px] font-bold text-[#4A453F]/70">
              {t('supply.balance', undefined, 'Balance')}: {sparks} ✨
            </div>
            {errorText && (
              <div className="absolute inset-x-4 top-3 rounded-md bg-rose-100/90 px-2 py-1 text-[10px] font-bold text-rose-700">
                {errorText}
              </div>
            )}
            <div className="absolute top-0 inset-x-0 h-4 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMCAxMCIgcHJlc2VydmVBc3BlY3RSYXRpbz0ibm9uZSI+PHBhdGggZD0iTTAgMCBMNSAxMCAxMCAwIFoiIGZpbGw9InJnYmEoMCwwLDAsMC4xKSIvPjwvc3ZnPg==')] opacity-50" />
            <div className="absolute bottom-0 inset-x-0 h-4 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMCAxMCIgcHJlc2VydmVBc3BlY3RSYXRpbz0ibm9uZSI+PHBhdGggZD0iTTAgMTAgTDUgMCAxMCAxMCBaIiBmaWxsPSJyZ2JhKDAsMCwwLDAuMSkiLz48L3N2Zz4=')] opacity-50" />
          </motion.div>
        )}

        {stage === 'show' && (
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="flex flex-col items-center gap-6"
          >
            <div className="text-white text-2xl font-black uppercase tracking-widest animate-bounce">
              {t('supply.gotIt', undefined, 'Got It!')}
            </div>
            <div className={`grid ${revealed.length > 1 ? 'grid-cols-2' : 'grid-cols-1'} gap-4`}>
              {revealed.map((s, i) =>
                (() => {
                  const style = RARITY_STYLES[s.rarity];
                  const multi = revealed.length > 1;
                  return (
                    <motion.div
                      key={i}
                      initial={{ y: 50, opacity: 0, rotateY: 90 }}
                      animate={{ y: 0, opacity: 1, rotateY: 0 }}
                      transition={{ delay: i * 0.2 }}
                      className={`${multi ? 'w-28 h-28' : 'w-40 h-40'} bg-white rounded-2xl flex flex-col items-center justify-center shadow-[0_0_50px_rgba(255,255,255,0.5)] border-4 ${style.border}`}
                    >
                      <div className={`${multi ? 'text-4xl' : 'text-6xl'} mb-2`}>{s.emoji}</div>
                      <div
                        className={`${multi ? 'text-[10px]' : 'text-sm'} font-black text-[#4A453F]`}
                      >
                        {s.name}
                      </div>
                      {s.rarity !== 'N' && (
                        <div
                          className={`${style.badgeClass} text-[8px] font-black px-2 py-0.5 rounded mt-1`}
                        >
                          {style.badge}
                        </div>
                      )}
                    </motion.div>
                  );
                })(),
              )}
            </div>
            <button
              onClick={onClose}
              className="bg-white text-black px-8 py-3 rounded-full font-black uppercase tracking-widest hover:scale-105 transition-transform"
            >
              {t('supply.collectAll', undefined, 'Collect All')}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export const SupplyView: React.FC<{
  sparks: number;
  meta: MetaData;
  onUpdateMeta: (u: Partial<MetaData>) => void;
}> = ({ sparks, meta, onUpdateMeta }) => {
  const { t } = useI18n();
  const [activeCardIndex, setActiveCardIndex] = useState(1);
  const [showInventory, setShowInventory] = useState(false);
  const [openingPack, setOpeningPack] = useState<GachaPack | null>(null);
  const [pendingMembership, setPendingMembership] = useState<MembershipTier | null>(null);
  const [pendingProductId, setPendingProductId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const activeMembership = meta.activeMembership || 'none';

  const setNoticeBriefly = (text: string) => {
    setNotice(text);
    window.setTimeout(() => {
      setNotice((current) => (current === text ? null : current));
    }, 2600);
  };

  // Scroll Snap Detection
  const handleScroll = () => {
    if (!scrollRef.current) return;
    const scrollLeft = scrollRef.current.scrollLeft;
    const cardWidth = scrollRef.current.clientWidth * 0.75;
    const index = Math.round(scrollLeft / cardWidth);
    if (index >= 0 && index < MEMBERSHIPS.length && index !== activeCardIndex) {
      setActiveCardIndex(index);
      playSfx('SWIPE_START');
    }
  };

  const handleSubscribe = async (id: MembershipTier, price: string) => {
    if (pendingMembership) return;
    if (id === activeMembership) {
      setNoticeBriefly(t('supply.membership.active', undefined, 'Membership already active'));
      return;
    }
    try {
      setPendingMembership(id);
      const amountRmb = parseUsdToRmb(price);
      const createResp = await createWebPaymentOrder({
        productType: 'membership',
        tier: toServerMembershipTier(id),
        amountRmb,
        channel: DEFAULT_WEB_CHANNEL,
      });
      const paidResp = await notifyWebPayment({ orderId: createResp.order.id, status: 'paid' });
      onUpdateMeta(walletToMetaPatch(paidResp.wallet));
      setNoticeBriefly(
        t(
          'supply.membership.activated',
          { tier: id.toUpperCase() },
          `${id.toUpperCase()} activated`,
        ),
      );
      playSfx('SUCCESS');
    } catch (error) {
      setNoticeBriefly(
        error instanceof Error
          ? error.message
          : t('supply.membership.failed', undefined, 'Subscription failed'),
      );
      playSfx('DAMAGE');
    } finally {
      setPendingMembership(null);
    }
  };

  const handleRefill = async (p: Product) => {
    if (!p.sparkValue || pendingProductId) return;
    try {
      setPendingProductId(p.id);
      const createResp = await createWebPaymentOrder({
        productType: 'sparks',
        productId: `sparks_${p.id}`,
        amountRmb: parseUsdToRmb(p.price),
        sparks: p.sparkValue,
        channel: DEFAULT_WEB_CHANNEL,
      });
      const paidResp = await notifyWebPayment({ orderId: createResp.order.id, status: 'paid' });
      onUpdateMeta(walletToMetaPatch(paidResp.wallet));
      playSfx('COIN');
      setNoticeBriefly(`到账 +${p.sparkValue} ✨`);
    } catch (error) {
      setNoticeBriefly(error instanceof Error ? error.message : '支付失败');
      playSfx('DAMAGE');
    } finally {
      setPendingProductId(null);
    }
  };

  const handleGachaComplete = (stickers: Sticker[], cost: number) => {
    setNoticeBriefly(`已抽取 ${stickers.length} 张，消耗 ${cost} ✨`);
  };

  const handleServerDraw = async (packId: string, count: 1 | 10) => {
    const response = await drawGachaPack({ packId, count });
    const mapped = response.results.map(mapStickerResult);
    onUpdateMeta(walletToMetaPatch(response.wallet));
    return {
      stickers: mapped,
      cost: response.cost,
    };
  };

  const handleRecycle = (amount: number, ids: string[]) => {
    const newInv = { ...meta.inventory };
    ids.forEach((id) => {
      if (newInv[id] > 0) newInv[id]--;
      if (newInv[id] === 0) delete newInv[id];
    });
    onUpdateMeta({ sparks: sparks + amount, inventory: newInv });
    setShowInventory(false);
    playSfx('COIN');
  };

  return (
    <div className="h-full bg-[#FDFCF8] flex flex-col relative font-sans overflow-hidden">
      {/* --- Sticky Header --- */}
      <header className="px-6 pt-10 pb-4 flex items-center justify-between sticky top-0 bg-[#FDFCF8]/90 backdrop-blur-md z-30 border-b border-black/5">
        <h2 className="text-2xl font-black text-[#4A453F] tracking-tight">{t('nav.supply')}</h2>
        <div className="flex gap-3">
          <button
            onClick={() => {}}
            className="bg-white pl-3 pr-1 py-1 rounded-full border border-black/5 shadow-sm flex items-center gap-2 active:scale-95 transition-transform"
          >
            <Zap size={14} className="text-[#FBBF24] fill-[#FBBF24]" />
            <span className="text-sm font-black text-[#4A453F]">{sparks}</span>
            <div className="w-6 h-6 bg-[#A8E6CF] rounded-full flex items-center justify-center text-[#1A4D2E]">
              <Plus size={14} strokeWidth={3} />
            </div>
          </button>
          <button
            onClick={() => setShowInventory(true)}
            className="w-9 h-9 bg-white rounded-full border border-black/5 flex items-center justify-center shadow-sm relative active:scale-95 transition-transform"
          >
            <Backpack size={18} className="text-[#4A453F]" />
            {meta && Object.keys(meta.inventory).length > 0 && (
              <div className="absolute top-0 right-0 w-2.5 h-2.5 bg-[#FFB7B2] rounded-full border-2 border-white" />
            )}
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto no-scrollbar pb-24 relative z-10">
        {/* --- 1. Membership Carousel --- */}
        <section className="py-8 bg-[#F9F7F2]">
          <div
            ref={scrollRef}
            onScroll={handleScroll}
            className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar px-[12.5%] gap-4"
          >
            {MEMBERSHIPS.map((m, i) => {
              const isActive = activeCardIndex === i;
              const isOwned = activeMembership === m.id;

              return (
                <motion.div
                  key={m.id}
                  animate={{ scale: isActive ? 1.05 : 0.95, opacity: isActive ? 1 : 0.6 }}
                  className="flex-none w-[75%] aspect-[1.6/1] snap-center relative"
                >
                  <div
                    className={`w-full h-full rounded-2xl shadow-xl border overflow-hidden relative flex flex-col p-5 ${m.theme.bg} ${m.theme.border} ${m.theme.text}`}
                  >
                    <div className={`absolute inset-0 ${m.theme.texture} bg-repeat opacity-30`} />
                    {m.theme.shine && (
                      <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/20 to-white/0 opacity-50" />
                    )}
                    {m.theme.holo && (
                      <div className="absolute inset-0 animate-holographic opacity-40 mix-blend-overlay" />
                    )}

                    <div className="relative z-10 flex justify-between items-start">
                      <div>
                        <h3 className="text-2xl font-black tracking-tight">{m.title}</h3>
                        <div className="text-xs font-bold opacity-60 uppercase tracking-widest mt-1">
                          {isOwned ? 'ACTIVE' : m.price}
                        </div>
                      </div>
                      <div
                        className={`p-2 rounded-full bg-white/10 backdrop-blur-sm border border-white/20`}
                      >
                        {m.icon}
                      </div>
                    </div>

                    {m.tag && (
                      <div className="absolute top-4 right-[-30px] rotate-45 bg-[#FFB7B2] text-white text-[9px] font-black px-8 py-0.5 shadow-sm z-20">
                        {m.tag}
                      </div>
                    )}

                    <div className="mt-auto relative z-10 space-y-1">
                      {m.benefits.map((b, idx) => (
                        <div
                          key={idx}
                          className="flex items-center gap-1.5 text-[10px] font-bold opacity-80"
                        >
                          <Check size={10} strokeWidth={4} /> {b}
                        </div>
                      ))}
                    </div>

                    {isActive && !isOwned && (
                      <motion.button
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        onClick={() => handleSubscribe(m.id as MembershipTier, m.price)}
                        disabled={Boolean(pendingMembership)}
                        className={`absolute bottom-4 right-4 px-4 py-2 rounded-xl text-xs font-black shadow-lg active:scale-95 transition-transform ${m.theme.accent} text-white`}
                      >
                        {pendingMembership === m.id ? 'PROCESSING...' : 'SUBSCRIBE'}
                      </motion.button>
                    )}

                    {isOwned && (
                      <div className="absolute bottom-[-10px] right-[-10px] rotate-[-15deg] border-4 border-[#A8E6CF] text-[#A8E6CF] font-black text-xl px-2 rounded opacity-80">
                        PAID
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* --- 2. Energy Bar (Sprite Grid) --- */}
        <section className="px-6 py-6">
          <div className="flex items-center gap-2 mb-4 opacity-50">
            <Coffee size={16} />
            <h3 className="text-xs font-black uppercase tracking-widest">Energy Bar</h3>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {ENERGY_PRODUCTS.map((p) => (
              <button
                key={p.id}
                onClick={() => handleRefill(p)}
                disabled={pendingProductId === p.id}
                className="bg-white rounded-2xl border border-[#F1EDE4] shadow-sm p-3 flex flex-col items-center justify-end gap-2 relative overflow-hidden group active:scale-95 transition-transform h-36"
              >
                {p.tag && (
                  <div className="absolute top-0 inset-x-0 bg-[#A8E6CF] text-[#1A4D2E] text-[8px] font-black text-center py-0.5">
                    {p.tag}
                  </div>
                )}

                {/* Render Sprite if spriteId exists, else fallback icon */}
                {p.spriteId ? (
                  <div className="flex-1 flex items-center justify-center transform group-hover:scale-105 transition-transform">
                    <Sprite
                      sheetSrc={energySheetUrl}
                      sheetData={energySheetData}
                      spriteId={p.spriteId}
                      size={72} // Fixed display size, or remove to use JSON size
                    />
                  </div>
                ) : (
                  <div className="text-4xl">{p.icon}</div>
                )}

                <div className="text-center w-full">
                  <div className="text-[10px] font-black text-[#4A453F] leading-none mb-0.5">
                    {pendingProductId === p.id ? 'Paying...' : `${p.sparkValue} ✨`}
                  </div>
                  <div className="text-[9px] font-bold text-[#4A453F]/40">{p.price}</div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* --- 3. Gacha Shop --- */}
        <section className="px-6 pb-12">
          <div className="flex items-center gap-2 mb-4 opacity-50">
            <Package size={16} />
            <h3 className="text-xs font-black uppercase tracking-widest">Blind Boxes</h3>
          </div>

          <div className="relative pt-4 px-2">
            <div className="grid grid-cols-3 gap-4 relative z-10 items-end pb-2">
              {GACHA_PACKS.map((pack) => (
                <div
                  key={pack.id}
                  className="flex flex-col items-center group cursor-pointer"
                  onClick={() => {
                    setOpeningPack(pack);
                  }}
                >
                  <div
                    className="w-full aspect-[3/4] rounded-lg shadow-md relative overflow-hidden transition-transform group-hover:-translate-y-2 duration-300"
                    style={{ background: pack.style.bg }}
                  >
                    <div className="absolute inset-0 bg-gradient-to-br from-white/40 via-transparent to-black/10 mix-blend-overlay pointer-events-none" />
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-2">
                      <span className="text-2xl mb-1 filter drop-shadow-sm">{pack.icon}</span>
                      <span className="text-[8px] font-black text-[#4A453F] leading-tight uppercase">
                        {pack.name}
                      </span>
                    </div>
                    <div className="absolute top-1 right-1 bg-white px-1.5 py-0.5 rounded-sm shadow-sm text-[8px] font-black text-[#4A453F] border border-black/5">
                      {pack.price === 0 ? 'FREE' : pack.price}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="h-4 bg-[#8D6E63] rounded-sm shadow-lg border-t border-[#A1887F] relative mt-[-4px]">
              <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/wood-pattern.png')] opacity-20" />
            </div>
          </div>
        </section>
      </div>

      <AnimatePresence>
        {showInventory && (
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            className="fixed inset-0 z-[150]"
          >
            <InventoryModal
              meta={meta}
              onClose={() => setShowInventory(false)}
              onRecycle={handleRecycle}
            />
          </motion.div>
        )}
        {openingPack && (
          <GachaReveal
            pack={openingPack}
            sparks={sparks}
            onClose={() => setOpeningPack(null)}
            onComplete={handleGachaComplete}
            onDraw={handleServerDraw}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {notice && (
          <motion.div
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            className="fixed bottom-24 left-1/2 z-[260] -translate-x-1/2 rounded-2xl bg-[#4A453F] px-5 py-2 text-[11px] font-black uppercase tracking-wider text-white shadow-lg"
          >
            {notice}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
