import React from 'react';
import type { MetaData, ShopItem, Role, StatKey } from '../types';
import { View } from '@shared/hooks/useGameEngine';
import { playSfx } from '@shared/services/audioManager';
import type { ResolvedStageTheme } from '@domain/theme';
import type { RulesetManifest } from '@domain/creator/packTypes';
import { getAssetMapImageSrc } from '@core/assetMap';
import { getStatAssetId } from '@core/statAssets';
import { TheaterHeaderBar, TheaterScreenScaffold } from './ui/TheaterScreenScaffold';
import { useViewportDensity } from './ui/useViewportDensity';
import { useI18n } from '@shared/i18n/useI18n';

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
  projectId?: string;
}

const SHOP_STAT_ORDER: StatKey[] = ['money', 'sanity', 'team', 'hype'];

export const ShopView: React.FC<ShopViewProps> = ({
  meta,
  role,
  items,
  selectedPerks,
  activeSeed,
  onTogglePerk,
  onLaunch,
  onChangeView,
  theme,
  ruleset,
  projectId,
}) => {
  const { t: i18nT } = useI18n();
  const { isCompact, isUltraCompact } = useViewportDensity();
  const totalCost = selectedPerks.reduce((sum, p) => sum + p.price, 0);
  const roleCost = role.price > 0 && !meta.unlockedRoles.includes(role.id) ? role.price : 0;
  const remainingCoins = meta.coins - totalCost - roleCost;
  const t: ResolvedStageTheme = theme ?? {
    bg: '#C8B88A',
    text: '#2C241B',
    label: 'GARAGE',
    accent: '#2C241B',
    ui: '#F3EFE0',
  };
  const moneyLabel = ruleset?.stat_display?.money?.label ?? 'CAPITAL';
  const mappedBackground = projectId ? getAssetMapImageSrc(projectId, role.id, 'background') : null;
  const mappedAvatar = projectId ? getAssetMapImageSrc(projectId, role.id, 'avatar') : null;
  const avatarSrc =
    mappedAvatar ||
    `https://api.dicebear.com/7.x/avataaars/svg?seed=${role.avatar_prompt}&backgroundColor=transparent`;

  return (
    <TheaterScreenScaffold
      theme={t}
      backgroundImage={mappedBackground}
      header={
        <TheaterHeaderBar
          title={i18nT('menu.supplyDesk', undefined, 'Supply Desk')}
          coins={meta.coins}
          onBack={() => {
            playSfx('POP');
            onChangeView(View.MENU);
          }}
          backAriaLabel={i18nT('common.back')}
          compact={isCompact}
        />
      }
      contentClassName={isUltraCompact ? 'pt-1 pb-1' : 'pt-2 pb-2'}
    >
      <section
        className="h-full min-h-0 rounded-[24px] border backdrop-blur-md shadow-[0_16px_36px_rgba(15,23,42,0.2)] flex flex-col"
        style={{
          borderColor: 'rgba(255,255,255,0.65)',
          backgroundColor: 'rgba(217,229,241,0.74)',
          padding: isUltraCompact ? '0.62rem' : '0.78rem',
        }}
      >
        <div className={isUltraCompact ? 'space-y-2' : 'space-y-2.5'}>
          <div className="flex items-center gap-3">
            <div
              className="rounded-full border overflow-hidden shadow-[0_6px_12px_rgba(15,23,42,0.15)]"
              style={{
                borderColor: 'rgba(255,255,255,0.76)',
                backgroundColor: 'rgba(255,255,255,0.84)',
                width: isUltraCompact ? 38 : 44,
                height: isUltraCompact ? 38 : 44,
              }}
            >
              <img src={avatarSrc} className="w-full h-full object-cover" alt={role.name} />
            </div>
            <div className="min-w-0">
              <div
                className="uppercase tracking-[0.18em] font-bold text-[#4F6178]"
                style={{ fontSize: isUltraCompact ? 10 : 11 }}
              >
                {i18nT('shop.role', undefined, 'Role')} · {role.name}
              </div>
              <div
                className="font-semibold text-[#6D7E92] leading-snug"
                style={{ fontSize: isUltraCompact ? 10 : 11 }}
              >
                {i18nT('shop.tokenHint', undefined, 'Token is used for perks and unlocks.')}
              </div>
            </div>
          </div>

          <div
            className="mt-2 flex items-center justify-between rounded-xl border bg-white/55"
            style={{
              borderColor: 'rgba(255,255,255,0.7)',
              padding: isUltraCompact ? '0.5rem 0.65rem' : '0.56rem 0.75rem',
            }}
          >
            <span
              className="font-semibold text-[#4A5670]"
              style={{ fontSize: isUltraCompact ? 13 : 15 }}
            >
              {i18nT('shop.availableToken', undefined, 'AVAILABLE TOKEN')} / {moneyLabel}
            </span>
            <span
              className="font-black text-[#1E2A44]"
              style={{ fontSize: isUltraCompact ? 28 : 32 }}
            >
              ${remainingCoins}
            </span>
          </div>
          <div
            className="mt-2 text-center font-semibold text-[#63758C]"
            style={{ fontSize: isUltraCompact ? 10 : 11 }}
          >
            {i18nT('shop.seed', undefined, 'SEED')}: {activeSeed}
          </div>
        </div>

        <div className="mt-2 flex-1 min-h-0">
          <section
            className={`h-full overflow-y-auto no-scrollbar ${isUltraCompact ? 'space-y-2' : 'space-y-2.5'} pr-0.5 pb-2`}
            style={{ WebkitOverflowScrolling: 'touch', touchAction: 'pan-y' }}
          >
            {items.map((item) => {
              const isSelected = !!selectedPerks.find((p) => p.id === item.id);
              const canAfford = remainingCoins >= item.price;
              const isDisabled = !isSelected && !canAfford;
              const statKey = SHOP_STAT_ORDER.find(
                (key) => typeof item.effect?.[key] === 'number' && item.effect[key] !== 0,
              );
              const statDisplay = statKey ? ruleset?.stat_display?.[statKey] : undefined;
              const mappedStatIcon =
                statKey && projectId
                  ? getAssetMapImageSrc(projectId, getStatAssetId(statKey), 'image')
                  : null;
              const perkIcon = statDisplay?.icon ?? item.icon;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => !isDisabled && onTogglePerk(item)}
                  className={`w-full rounded-2xl border text-left transition-all ${
                    isDisabled
                      ? 'opacity-55 grayscale cursor-not-allowed'
                      : 'hover:brightness-105 active:scale-[0.99]'
                  }`}
                  style={
                    isSelected
                      ? {
                          backgroundColor: '#111E39',
                          color: '#F3F7FF',
                          borderColor: 'rgba(255,255,255,0.72)',
                          boxShadow: '0 10px 24px rgba(17, 30, 57, 0.32)',
                          padding: isUltraCompact ? '0.58rem' : '0.72rem',
                        }
                      : {
                          backgroundColor: 'rgba(247,251,255,0.84)',
                          color: '#2E3C53',
                          borderColor: 'rgba(255,255,255,0.7)',
                          padding: isUltraCompact ? '0.58rem' : '0.72rem',
                        }
                  }
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="rounded-full overflow-hidden flex items-center justify-center border border-white/70 bg-white/85 shadow-[0_6px_14px_rgba(15,23,42,0.14)] leading-none"
                      style={{
                        width: isUltraCompact ? 40 : 46,
                        height: isUltraCompact ? 40 : 46,
                        fontSize: isUltraCompact ? 20 : 24,
                      }}
                    >
                      {mappedStatIcon ? (
                        <img
                          src={mappedStatIcon}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        perkIcon
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div
                        className="font-black uppercase tracking-[0.1em]"
                        style={{ fontSize: isUltraCompact ? 13 : 14 }}
                      >
                        {item.name}
                      </div>
                      <div
                        className={`mt-1 leading-tight ${isSelected ? 'text-blue-100/90' : 'text-[#6B7890]'}`}
                        style={{ fontSize: isUltraCompact ? 11 : 12 }}
                      >
                        {item.description}
                      </div>
                    </div>
                    <div
                      className={`font-black ${isSelected ? 'text-[#E0ECFF]' : 'text-[#1F2B46]'}`}
                      style={{ fontSize: isUltraCompact ? 28 : 34 }}
                    >
                      ${item.price}
                    </div>
                  </div>
                </button>
              );
            })}
          </section>
        </div>

        <div
          className="mt-2 rounded-[20px] border backdrop-blur-md shadow-[0_14px_28px_rgba(15,23,42,0.18)]"
          style={{
            borderColor: 'rgba(255,255,255,0.65)',
            backgroundColor: 'rgba(214,228,240,0.72)',
            padding: isUltraCompact ? '0.46rem' : '0.6rem',
          }}
        >
          <button
            onClick={onLaunch}
            className="w-full rounded-full font-black tracking-[0.14em] transition-all hover:brightness-105 active:scale-[0.985]"
            style={{
              backgroundColor: '#111E39',
              color: '#F3F7FF',
              boxShadow: '0 10px 24px rgba(17, 30, 57, 0.32)',
              height: isUltraCompact ? 50 : 58,
              fontSize: isUltraCompact ? 17 : 20,
            }}
          >
            {selectedPerks.length > 0
              ? i18nT('shop.payLaunch', undefined, 'PAY & LAUNCH')
              : i18nT('shop.skipLaunch', undefined, 'SKIP & LAUNCH')}
          </button>
        </div>
      </section>
    </TheaterScreenScaffold>
  );
};
