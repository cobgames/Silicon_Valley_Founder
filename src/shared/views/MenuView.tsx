import React, { useRef } from 'react';
import { MetaData, Role, GameMode } from '../types';
import { View } from '@shared/hooks/useGameEngine';
import { playSfx } from '@shared/services/audioManager';
import type { ResolvedStageTheme } from '@domain/theme';
import type { RulesetManifest } from '@domain/creator/packTypes';
import { getAssetMapImageSrc } from '@core/assetMap';
import { getStatAssetId } from '@core/statAssets';
import { TheaterHeaderBar, TheaterScreenScaffold } from './ui/TheaterScreenScaffold';
import { useViewportDensity } from './ui/useViewportDensity';
import { useI18n } from '@shared/i18n/useI18n';

const ROLE_SURFACE_COLORS: Record<string, string> = {
  role_default: '#D9D6D0',
  role_rich_kid: '#EED6A2',
  role_influencer: '#E4BED0',
  role_programmer: '#BFCFE1',
  role_scammer: '#CFC2E8',
  role_musk_fan: '#C0D7C9',
  role_boomer: '#C8A98D',
  role_lizard: '#C8D3A6',
  role_time_traveler: '#C2D9DD',
  role_cat: '#E6C1A6',
  role_mid_manager: '#D8B08A',
  role_returning_home: '#E9D9A8',
  role_caregiver: '#DDB8AF',
  role_legacy_engineer: '#AEBCC9',
  role_freelancer: '#B8C2A0',
  role_system_transfer: '#C8C4B8',
  role_former_founder: '#C79B7A',
};

interface MenuViewProps {
  meta: MetaData;
  role: Role;
  roleIndex: number;
  onSelectRole: (dir: 'next' | 'prev') => void;
  onPrepareGame: (mode: GameMode, seed?: string) => void;
  onChangeView: (view: View) => void;
  onExit?: () => void;
  theme?: ResolvedStageTheme;
  ruleset?: RulesetManifest;
  projectId?: string;
}

export const MenuView: React.FC<MenuViewProps> = ({
  meta,
  role,
  roleIndex,
  onSelectRole,
  onPrepareGame,
  onChangeView,
  onExit,
  theme,
  ruleset,
  projectId,
}) => {
  const { t: i18nT } = useI18n();
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const swipeDeltaXRef = useRef(0);
  const swipeLockRef = useRef<'x' | 'y' | null>(null);

  const { isCompact, isUltraCompact } = useViewportDensity();
  const isUnlocked = role.price === 0 || meta.unlockedRoles.includes(role.id);
  const roleSurfaceColor = ROLE_SURFACE_COLORS[role.id] || '#DAD7D2';
  const canStart = isUnlocked || meta.coins >= role.price;
  const mappedAvatar = projectId ? getAssetMapImageSrc(projectId, role.id, 'avatar') : null;
  const mappedBackground = projectId ? getAssetMapImageSrc(projectId, role.id, 'background') : null;
  const avatarSrc =
    mappedAvatar ||
    `https://api.dicebear.com/7.x/avataaars/svg?seed=${role.avatar_prompt}&backgroundColor=transparent`;

  const t: ResolvedStageTheme = theme ?? {
    bg: '#C8B88A',
    text: '#2C241B',
    label: 'GARAGE',
    accent: '#2C241B',
    ui: '#F3EFE0',
  };

  const sd = ruleset?.stat_display;
  const statIcon = {
    money: sd?.money?.icon ?? '💰',
    sanity: sd?.sanity?.icon ?? '🧠',
    team: sd?.team?.icon ?? '👥',
    hype: sd?.hype?.icon ?? '🚀',
  };
  const statImage = {
    money: projectId ? getAssetMapImageSrc(projectId, getStatAssetId('money'), 'image') : null,
    sanity: projectId ? getAssetMapImageSrc(projectId, getStatAssetId('sanity'), 'image') : null,
    team: projectId ? getAssetMapImageSrc(projectId, getStatAssetId('team'), 'image') : null,
    hype: projectId ? getAssetMapImageSrc(projectId, getStatAssetId('hype'), 'image') : null,
  };

  const handleSwipeStart = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    swipeStartRef.current = { x: event.clientX, y: event.clientY };
    swipeDeltaXRef.current = 0;
    swipeLockRef.current = null;
  };

  const handleSwipeMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!swipeStartRef.current) return;
    const dx = event.clientX - swipeStartRef.current.x;
    const dy = event.clientY - swipeStartRef.current.y;

    if (!swipeLockRef.current && (Math.abs(dx) > 10 || Math.abs(dy) > 10)) {
      swipeLockRef.current = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
    }

    if (swipeLockRef.current === 'x') {
      swipeDeltaXRef.current = dx;
    }
  };

  const handleSwipeEnd = () => {
    if (!swipeStartRef.current) return;
    const threshold = 56;
    if (swipeLockRef.current === 'x' && swipeDeltaXRef.current > threshold) {
      onSelectRole('prev');
    } else if (swipeLockRef.current === 'x' && swipeDeltaXRef.current < -threshold) {
      onSelectRole('next');
    }
    swipeStartRef.current = null;
    swipeDeltaXRef.current = 0;
    swipeLockRef.current = null;
  };

  return (
    <TheaterScreenScaffold
      theme={t}
      backgroundImage={mappedBackground}
      header={
        <TheaterHeaderBar
          title={i18nT('menu.title.reboot', undefined, 'Reboot')}
          coins={meta.coins}
          onBack={() => {
            playSfx('POP');
            if (onExit) onExit();
            else window.location.reload();
          }}
          backAriaLabel={i18nT('common.exit')}
          compact={isCompact}
        />
      }
      contentClassName={isUltraCompact ? 'pt-1 pb-2' : 'pt-2 pb-2'}
    >
      <div
        className="flex h-full min-h-0 flex-col"
        style={{ gap: isUltraCompact ? '0.45rem' : '0.7rem' }}
      >
        <section className="pt-0.5 text-center">
          <h1
            className="leading-none font-black uppercase tracking-[0.18em] text-[#403A35]"
            style={{
              fontSize: isUltraCompact
                ? 'clamp(1.42rem, 6.6vw, 1.92rem)'
                : 'clamp(1.68rem, 8vw, 2.38rem)',
            }}
          >
            {i18nT('menu.chooseFounder', undefined, 'Choose Founder')}
          </h1>
        </section>

        <div className="flex-1 min-h-0 flex items-center justify-center px-1">
          <div
            className="relative aspect-[3/4] w-full"
            onPointerDown={handleSwipeStart}
            onPointerMove={handleSwipeMove}
            onPointerUp={handleSwipeEnd}
            onPointerCancel={handleSwipeEnd}
            onPointerLeave={handleSwipeEnd}
            style={{
              touchAction: 'pan-y',
              maxWidth: isUltraCompact
                ? 'min(54vw, 252px)'
                : isCompact
                  ? 'min(58vw, 286px)'
                  : 'min(62vw, 332px)',
              maxHeight: isUltraCompact ? '32svh' : isCompact ? '36svh' : '42svh',
            }}
          >
            <div
              className="h-full w-full rounded-[38px] border p-[8px] backdrop-blur-[2px]"
              style={{
                borderColor: '#A7988A',
                backgroundColor: 'rgba(239, 234, 226, 0.94)',
                boxShadow: '0 20px 48px rgba(15,23,42,0.28)',
              }}
            >
              <div
                className="h-full w-full rounded-[30px] p-[3px]"
                style={{ backgroundColor: 'rgba(255,255,255,0.74)' }}
              >
                <div
                  className="relative h-full w-full overflow-hidden rounded-[27px] border-[2px]"
                  style={{ borderColor: '#9F9182', backgroundColor: roleSurfaceColor }}
                >
                  <img src={avatarSrc} alt={role.name} className="h-full w-full object-cover" />
                  <div
                    className="absolute inset-0 flex flex-col items-center justify-center text-white transition-opacity duration-200"
                    style={{
                      backgroundColor: 'rgba(15,23,42,0.56)',
                      opacity: isUnlocked ? 0 : 1,
                      pointerEvents: 'none',
                    }}
                  >
                    <span className={isUltraCompact ? 'text-4xl mb-1.5' : 'text-5xl mb-2'}>🔒</span>
                    <span className={`font-black ${isUltraCompact ? 'text-xl' : 'text-2xl'}`}>
                      ${role.price}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <section
          className="rounded-[30px] border shadow-[0_20px_48px_rgba(15,23,42,0.22)] backdrop-blur-md"
          style={{
            borderColor: 'rgba(255,255,255,0.66)',
            backgroundColor: 'rgba(214,228,240,0.68)',
            padding: isUltraCompact ? '0.72rem' : isCompact ? '0.88rem' : '1rem',
          }}
        >
          <div className="text-center">
            <div
              className="uppercase tracking-[0.3em] font-bold text-[#4F6178]"
              style={{ fontSize: isUltraCompact ? 10 : 12 }}
            >
              Life Theater
            </div>
            <h2
              className="mt-1 leading-tight font-black text-[#1F2842] flex items-center justify-center"
              style={{
                fontSize: isUltraCompact
                  ? 'clamp(1.46rem, 6.6vw, 1.9rem)'
                  : 'clamp(1.7rem, 8.1vw, 2.38rem)',
              }}
            >
              {role.name}
            </h2>
            <p
              className="mt-1.5 font-medium text-[#425166] leading-snug"
              style={{ fontSize: isUltraCompact ? 13 : isCompact ? 14 : 16 }}
            >
              {role.description}
            </p>
            <p className="mt-1 text-[12px] font-semibold text-[#657486] tracking-[0.12em]">
              {i18nT('menu.roleIndex', { index: roleIndex + 1 }, `Role ${roleIndex + 1}`)}
            </p>
          </div>

          <div
            className={`mt-2.5 grid grid-cols-2 gap-2 font-bold text-[#2F3545] ${isUltraCompact ? 'text-[11px]' : 'text-[12px]'}`}
          >
            <div
              className={`rounded-xl border flex items-center justify-between bg-white/60 ${isUltraCompact ? 'px-2 py-1.5' : 'px-2.5 py-1.5'}`}
              style={{ borderColor: 'rgba(255,255,255,0.7)' }}
            >
              <span className="flex items-center gap-1.5">
                {statImage.money ? (
                  <img
                    src={statImage.money}
                    alt="money"
                    className={`${isUltraCompact ? 'h-3.5 w-3.5' : 'h-4 w-4'} rounded-full object-cover`}
                  />
                ) : (
                  statIcon.money
                )}
                {i18nT('menu.stat.money', undefined, 'Cash')}
              </span>
              <span>{role.start_stats.money}</span>
            </div>
            <div
              className={`rounded-xl border flex items-center justify-between bg-white/60 ${isUltraCompact ? 'px-2 py-1.5' : 'px-2.5 py-1.5'}`}
              style={{ borderColor: 'rgba(255,255,255,0.7)' }}
            >
              <span className="flex items-center gap-1.5">
                {statImage.sanity ? (
                  <img
                    src={statImage.sanity}
                    alt="sanity"
                    className={`${isUltraCompact ? 'h-3.5 w-3.5' : 'h-4 w-4'} rounded-full object-cover`}
                  />
                ) : (
                  statIcon.sanity
                )}
                {i18nT('menu.stat.sanity', undefined, 'Stability')}
              </span>
              <span>{role.start_stats.sanity}</span>
            </div>
            <div
              className={`rounded-xl border flex items-center justify-between bg-white/60 ${isUltraCompact ? 'px-2 py-1.5' : 'px-2.5 py-1.5'}`}
              style={{ borderColor: 'rgba(255,255,255,0.7)' }}
            >
              <span className="flex items-center gap-1.5">
                {statImage.team ? (
                  <img
                    src={statImage.team}
                    alt="team"
                    className={`${isUltraCompact ? 'h-3.5 w-3.5' : 'h-4 w-4'} rounded-full object-cover`}
                  />
                ) : (
                  statIcon.team
                )}
                {i18nT('menu.stat.team', undefined, 'Support')}
              </span>
              <span>{role.start_stats.team}</span>
            </div>
            <div
              className={`rounded-xl border flex items-center justify-between bg-white/60 ${isUltraCompact ? 'px-2 py-1.5' : 'px-2.5 py-1.5'}`}
              style={{ borderColor: 'rgba(255,255,255,0.7)' }}
            >
              <span className="flex items-center gap-1.5">
                {statImage.hype ? (
                  <img
                    src={statImage.hype}
                    alt="hype"
                    className={`${isUltraCompact ? 'h-3.5 w-3.5' : 'h-4 w-4'} rounded-full object-cover`}
                  />
                ) : (
                  statIcon.hype
                )}
                {i18nT('menu.stat.hype', undefined, 'Visibility')}
              </span>
              <span>{role.start_stats.hype}</span>
            </div>
          </div>

          <div
            className="mt-3 rounded-[24px] border backdrop-blur-md shadow-[0_16px_36px_rgba(15,23,42,0.22)]"
            style={{
              borderColor: 'rgba(255,255,255,0.66)',
              backgroundColor: 'rgba(214,228,240,0.72)',
              padding: isUltraCompact ? '0.5rem' : '0.65rem',
            }}
          >
            <div className={isUltraCompact ? 'space-y-2' : 'space-y-2.5'}>
              <button
                onClick={() => onPrepareGame('NORMAL')}
                disabled={!canStart}
                className={`w-full rounded-full font-black tracking-[0.14em] transition-all active:scale-[0.985] ${canStart ? 'hover:brightness-105' : 'cursor-not-allowed opacity-60'}`}
                style={
                  canStart
                    ? {
                        backgroundColor: '#111E39',
                        color: '#F3F7FF',
                        boxShadow: '0 10px 24px rgba(17, 30, 57, 0.34)',
                        height: isUltraCompact ? 52 : 60,
                        fontSize: isUltraCompact ? 17 : 19,
                      }
                    : {
                        backgroundColor: '#A0A7B4',
                        color: '#E8EDF5',
                        height: isUltraCompact ? 52 : 60,
                        fontSize: isUltraCompact ? 17 : 19,
                      }
                }
              >
                {isUnlocked
                  ? i18nT('menu.supplyDesk', undefined, 'SUPPLY DESK')
                  : i18nT('menu.unlock', { price: role.price }, `UNLOCK $${role.price}`)}
              </button>
              <div className="flex gap-2">
                <button
                  onClick={() => onPrepareGame('DAILY')}
                  disabled={!isUnlocked}
                  className={`flex-1 rounded-2xl font-extrabold tracking-[0.08em] border transition-all active:scale-95 ${isUnlocked ? 'hover:brightness-105' : 'cursor-not-allowed opacity-60'}`}
                  style={{
                    borderColor: 'rgba(255,255,255,0.7)',
                    backgroundColor: 'rgba(247,251,255,0.9)',
                    color: '#2E3C53',
                    fontSize: isUltraCompact ? 15 : 17,
                    paddingTop: isUltraCompact ? '0.58rem' : '0.72rem',
                    paddingBottom: isUltraCompact ? '0.58rem' : '0.72rem',
                  }}
                >
                  📅 {i18nT('menu.daily', undefined, 'DAILY')}
                </button>
                <button
                  onClick={() => onChangeView(View.GRAVEYARD)}
                  className="rounded-2xl border text-2xl leading-none flex items-center justify-center transition-all hover:brightness-105 active:scale-95"
                  style={{
                    borderColor: 'rgba(255,255,255,0.7)',
                    backgroundColor: 'rgba(247,251,255,0.9)',
                    color: '#2E3C53',
                    height: isUltraCompact ? 46 : 52,
                    width: isUltraCompact ? 46 : 52,
                  }}
                  aria-label="Graveyard"
                >
                  🏆
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </TheaterScreenScaffold>
  );
};
