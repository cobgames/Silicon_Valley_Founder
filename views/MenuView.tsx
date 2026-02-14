import React, { useRef } from 'react';
import { MetaData, Role, GameMode } from '../types';
import { View } from '../hooks/useGameEngine';
import { playSfx } from '../services/audioManager';
import type { ResolvedStageTheme } from '../domain/theme';
import type { RulesetManifest } from '../domain/creator/packTypes';
import { getAssetMapImageSrc } from '../core/assetMap';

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

export const MenuView: React.FC<MenuViewProps> = ({ meta, role, roleIndex, onSelectRole, onPrepareGame, onChangeView, onExit, theme, ruleset, projectId }) => {
  const swipeStartXRef = useRef<number | null>(null);
  const swipeDeltaXRef = useRef(0);
  const isUnlocked = role.price === 0 || meta.unlockedRoles.includes(role.id);
  const roleSurfaceColor = ROLE_SURFACE_COLORS[role.id] || '#DAD7D2';
  const canStart = isUnlocked || meta.coins >= role.price;
  const mappedAvatar = projectId ? getAssetMapImageSrc(projectId, role.id, 'avatar') : null;
  const mappedBackground = projectId ? getAssetMapImageSrc(projectId, role.id, 'background') : null;
  const avatarSrc = mappedAvatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${role.avatar_prompt}&backgroundColor=transparent`;
  const t: ResolvedStageTheme = theme ?? {
    bg: '#C8B88A',
    text: '#2C241B',
    label: 'GARAGE',
    accent: '#2C241B',
    ui: '#F3EFE0'
  };
  const sd = ruleset?.stat_display;
  const statIcon = {
    money: sd?.money?.icon ?? '💰',
    sanity: sd?.sanity?.icon ?? '🧠',
    team: sd?.team?.icon ?? '👥',
    hype: sd?.hype?.icon ?? '🚀'
  };

  const handleSwipeStart = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    swipeStartXRef.current = event.clientX;
    swipeDeltaXRef.current = 0;
  };

  const handleSwipeMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (swipeStartXRef.current === null) return;
    swipeDeltaXRef.current = event.clientX - swipeStartXRef.current;
  };

  const handleSwipeEnd = (event?: React.PointerEvent<HTMLDivElement>) => {
    if (event) {
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch {
        // no-op
      }
    }
    if (swipeStartXRef.current === null) return;
    const threshold = 48;
    if (swipeDeltaXRef.current > threshold) {
      onSelectRole('prev');
    } else if (swipeDeltaXRef.current < -threshold) {
      onSelectRole('next');
    }
    swipeStartXRef.current = null;
    swipeDeltaXRef.current = 0;
  };

  return (
    <div
      className="relative flex h-full flex-col overflow-hidden transition-colors duration-500"
      style={{ backgroundColor: t.bg, color: t.text }}
    >
      {mappedBackground && (
        <div
          className="absolute inset-0 bg-cover bg-center pointer-events-none"
          style={{ backgroundImage: `url(${mappedBackground})` }}
        />
      )}
      <div className="absolute inset-x-0 bottom-0 h-[44%] bg-gradient-to-t from-[rgba(224,235,244,0.88)] via-[rgba(224,235,244,0.5)] to-transparent pointer-events-none" />
      <header className="relative z-30 px-4 pt-4">
        <div className="flex items-center justify-between">
          <button
            onClick={() => {
              playSfx('POP');
              if (onExit) onExit(); else window.location.reload();
            }}
            className="h-12 w-12 rounded-full border flex items-center justify-center text-3xl leading-none hover:brightness-105 active:scale-95 transition-all shadow-[0_8px_24px_rgba(15,23,42,0.16)]"
            style={{ borderColor: 'rgba(255,255,255,0.7)', backgroundColor: 'rgba(245,240,232,0.88)', color: '#4A433D' }}
            aria-label="Exit"
          >
            <span className="mb-1">×</span>
          </button>
          <div className="h-12 w-12" />
        </div>

        <div className="pt-2 text-center">
          <h1
            className="leading-none font-black uppercase tracking-[0.18em] text-[#403A35]"
            style={{ fontSize: 'clamp(2rem, 8.8vw, 2.75rem)' }}
          >
            Choose Founder
          </h1>
        </div>
      </header>

      <main className="relative z-20 flex flex-1 min-h-0 flex-col justify-start gap-3 overflow-y-auto px-4 pb-4 pt-4 no-scrollbar">
        <div className="mt-1 flex min-h-[252px] items-center justify-center">
          <div
            className="relative w-[74%] max-w-[310px] aspect-[3/4]"
            onPointerDown={handleSwipeStart}
            onPointerMove={handleSwipeMove}
            onPointerUp={handleSwipeEnd}
            onPointerCancel={handleSwipeEnd}
            onPointerLeave={handleSwipeEnd}
            style={{ touchAction: 'pan-y' }}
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
                  <img
                    src={avatarSrc}
                    alt={role.name}
                    className="h-full w-full object-cover"
                  />
                  <div
                    className="absolute inset-0 flex flex-col items-center justify-center text-white transition-opacity duration-200"
                    style={{
                      backgroundColor: 'rgba(15,23,42,0.56)',
                      opacity: isUnlocked ? 0 : 1,
                      pointerEvents: 'none',
                    }}
                  >
                    <span className="text-5xl mb-2">🔒</span>
                    <span className="font-black text-2xl">${role.price}</span>
                  </div>
                </div>
              </div>
              {/*
                Keep frame border deterministic (same color/thickness) across roles.
                Role differentiation should come from the portrait background, not the frame itself.
              */}
            </div>

          </div>
        </div>

        <section
          className="rounded-[30px] border px-4 pt-4 pb-3 shadow-[0_20px_48px_rgba(15,23,42,0.22)] backdrop-blur-md min-h-[340px]"
          style={{ borderColor: 'rgba(255,255,255,0.66)', backgroundColor: 'rgba(214,228,240,0.68)' }}
        >
          <div className="text-center">
            <div className="text-[12px] uppercase tracking-[0.3em] font-bold text-[#4F6178]">Life Theater</div>
            <h2
              className="mt-1 leading-none font-black text-[#1F2842] line-clamp-1 min-h-[3.25rem] flex items-center justify-center"
              style={{ fontSize: 'clamp(2rem, 9.5vw, 3.25rem)' }}
            >
              {role.name}
            </h2>
            <p className="mt-2 text-[17px] font-medium text-[#425166] line-clamp-2 min-h-[3.4rem]">
              {role.description}
            </p>
            <p className="mt-1 text-[12px] font-semibold text-[#657486] tracking-[0.12em] min-h-[1rem]">
              角色 {roleIndex + 1}
            </p>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 text-[12px] font-bold text-[#2F3545]">
            <div className="rounded-xl border px-2.5 py-1.5 flex items-center justify-between bg-white/60" style={{ borderColor: 'rgba(255,255,255,0.7)' }}>
              <span>{statIcon.money} 现金</span>
              <span>{role.start_stats.money}</span>
            </div>
            <div className="rounded-xl border px-2.5 py-1.5 flex items-center justify-between bg-white/60" style={{ borderColor: 'rgba(255,255,255,0.7)' }}>
              <span>{statIcon.sanity} 稳定</span>
              <span>{role.start_stats.sanity}</span>
            </div>
            <div className="rounded-xl border px-2.5 py-1.5 flex items-center justify-between bg-white/60" style={{ borderColor: 'rgba(255,255,255,0.7)' }}>
              <span>{statIcon.team} 支持</span>
              <span>{role.start_stats.team}</span>
            </div>
            <div className="rounded-xl border px-2.5 py-1.5 flex items-center justify-between bg-white/60" style={{ borderColor: 'rgba(255,255,255,0.7)' }}>
              <span>{statIcon.hype} 能见</span>
              <span>{role.start_stats.hype}</span>
            </div>
          </div>

          <div className="mt-3 space-y-2.5">
            <button
              onClick={() => onPrepareGame('NORMAL')}
              disabled={!canStart}
              className={`w-full h-[68px] rounded-full text-[22px] font-black tracking-[0.18em] transition-all active:scale-[0.985] ${canStart ? 'hover:brightness-105' : 'cursor-not-allowed opacity-60'}`}
              style={
                canStart
                  ? { backgroundColor: '#111E39', color: '#F3F7FF', boxShadow: '0 10px 24px rgba(17, 30, 57, 0.34)' }
                  : { backgroundColor: '#A0A7B4', color: '#E8EDF5' }
              }
            >
              {isUnlocked ? 'STARTUP' : `UNLOCK $${role.price}`}
            </button>
            <div className="flex gap-2">
              <button
                onClick={() => onPrepareGame('DAILY')}
                disabled={!isUnlocked}
                className={`flex-1 rounded-2xl py-3.5 text-[18px] font-extrabold tracking-[0.08em] border transition-all active:scale-95 ${isUnlocked ? 'hover:brightness-105' : 'cursor-not-allowed opacity-60'}`}
                style={{ borderColor: 'rgba(255,255,255,0.7)', backgroundColor: 'rgba(247,251,255,0.9)', color: '#2E3C53' }}
              >
                📅 DAILY
              </button>
              <button
                onClick={() => onChangeView(View.GRAVEYARD)}
                className="h-[56px] w-[56px] rounded-2xl border text-2xl leading-none flex items-center justify-center transition-all hover:brightness-105 active:scale-95"
                style={{ borderColor: 'rgba(255,255,255,0.7)', backgroundColor: 'rgba(247,251,255,0.9)', color: '#2E3C53' }}
                aria-label="Graveyard"
              >
                🏆
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};
