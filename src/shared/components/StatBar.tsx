import React, { useEffect, useState } from 'react';
import { Stats, Effect } from '../types';
import type { RulesetManifest } from '@domain/creator/packTypes';
import { getAssetMapImageSrc } from '@core/assetMap';
import { getStatAssetId } from '@core/statAssets';
import { useI18n } from '@shared/i18n/useI18n';

interface StatBarProps {
  stats: Stats;
  projectedEffect?: Effect | null;
  ruleset?: RulesetManifest;
  projectId?: string;
  compact?: boolean;
  ultraCompact?: boolean;
}

const DEFAULT_STAT_CONFIG = {
  money: { icon: '💰', label: 'CASH' },
  sanity: { icon: '🧠', label: 'MIND' },
  team: { icon: '👥', label: 'TEAM' },
  hype: { icon: '🚀', label: 'HYPE' },
};

const STAT_ACCENTS: Record<keyof Stats, { bar: string; glow: string }> = {
  money: { bar: '#2f7a45', glow: 'rgba(47, 122, 69, 0.2)' },
  sanity: { bar: '#3b6d7e', glow: 'rgba(59, 109, 126, 0.2)' },
  team: { bar: '#4368b4', glow: 'rgba(67, 104, 180, 0.2)' },
  hype: { bar: '#c47b44', glow: 'rgba(196, 123, 68, 0.2)' },
};

const HAS_CJK = /[\u4e00-\u9fff]/;

const pickLocaleLabel = (rawLabel: string, preferChinese: boolean) => {
  if (!rawLabel) return rawLabel;
  const parts = rawLabel
    .split('/')
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length <= 1) return rawLabel;
  const chinese = parts.find((part) => HAS_CJK.test(part));
  const english = parts.find((part) => !HAS_CJK.test(part));
  if (preferChinese) return chinese ?? parts[0];
  return english ?? parts[0];
};

const StatItem: React.FC<{
  statKey: keyof Stats;
  icon: string;
  iconImageSrc?: string | null;
  label: string;
  value: number;
  effect?: number;
  compact?: boolean;
  ultraCompact?: boolean;
}> = ({ statKey, icon, iconImageSrc, label, value, effect, compact, ultraCompact }) => {
  const hasEffect = effect !== undefined && effect !== 0;
  const [bouncing, setBouncing] = useState(false);
  const accent = STAT_ACCENTS[statKey];

  // Trigger bounce animation when value changes significantly
  useEffect(() => {
    setBouncing(true);
    const timer = setTimeout(() => setBouncing(false), 300);
    return () => clearTimeout(timer);
  }, [value]);

  const isPositive = effect && effect > 0;
  const dotColor = isPositive ? 'bg-[#22c55e]' : 'bg-[#ef4444]';
  const dotStyle = hasEffect
    ? `scale-100 opacity-100 ${dotColor}`
    : 'scale-0 opacity-0 bg-transparent';

  // Critical low state styling
  const isCritical = value < 20;
  const barColor = isCritical ? '#ef4444' : accent.bar;
  const iconShake = isCritical ? 'animate-pulse' : '';

  const widthPct = Math.min(Math.max(value, 0), 100);

  const iconSize = ultraCompact ? 42 : compact ? 48 : 56;
  const iconFont = ultraCompact ? 24 : compact ? 26 : 30;
  const barWidth = ultraCompact ? 52 : compact ? 56 : 62;
  const barHeight = ultraCompact ? 5 : 6;
  const labelSize = ultraCompact ? 8 : 9;

  return (
    <div className="flex flex-col items-center justify-center flex-1 relative py-1 min-w-0">
      {/* Indicator Dot */}
      <div
        className={`absolute -top-1 transition-all duration-300 w-2.5 h-2.5 rounded-full shadow-sm z-10 border border-[#2C241B]/20 ${dotStyle}`}
      />

      {/* Icon */}
      <div
        className={`flex items-center justify-center rounded-full overflow-hidden drop-shadow-sm select-none z-0 mt-1 mb-1 transition-transform duration-200 ${iconShake}`}
        style={{
          backgroundColor: accent.glow,
          border: '1px solid rgba(255,255,255,0.82)',
          transform: bouncing ? 'scale(1.08)' : 'scale(1)',
          height: iconSize,
          width: iconSize,
          fontSize: iconFont,
        }}
      >
        {iconImageSrc ? (
          <img
            src={iconImageSrc}
            alt={label}
            className="w-full h-full object-cover"
            draggable={false}
          />
        ) : (
          icon
        )}
      </div>

      {/* Progress Bar - Fixed Width & Centered */}
      <div
        className={`bg-black/12 rounded-full overflow-hidden border border-white/70 ${isCritical ? 'border-red-500/50' : ''}`}
        style={{ width: barWidth, height: barHeight }}
      >
        <div
          className="h-full transition-all duration-500 ease-out"
          style={{ width: `${widthPct}%`, backgroundColor: barColor }}
        />
      </div>
      <div
        className="mt-1 min-h-[18px] text-center leading-tight font-black tracking-[0.09em] text-slate-700 px-1"
        style={{ fontSize: labelSize }}
      >
        {label}
      </div>
    </div>
  );
};

export const StatBar: React.FC<StatBarProps> = ({
  stats,
  projectedEffect,
  ruleset,
  projectId,
  compact,
  ultraCompact,
}) => {
  const { locale } = useI18n();
  const preferChinese = locale === 'zh-CN';
  const display = ruleset?.stat_display;
  const config = {
    money: display?.money ?? DEFAULT_STAT_CONFIG.money,
    sanity: display?.sanity ?? DEFAULT_STAT_CONFIG.sanity,
    team: display?.team ?? DEFAULT_STAT_CONFIG.team,
    hype: display?.hype ?? DEFAULT_STAT_CONFIG.hype,
  };
  const labels = {
    money: pickLocaleLabel(config.money.label, preferChinese),
    sanity: pickLocaleLabel(config.sanity.label, preferChinese),
    team: pickLocaleLabel(config.team.label, preferChinese),
    hype: pickLocaleLabel(config.hype.label, preferChinese),
  };
  const mappedIcons = {
    money: projectId ? getAssetMapImageSrc(projectId, getStatAssetId('money'), 'image') : null,
    sanity: projectId ? getAssetMapImageSrc(projectId, getStatAssetId('sanity'), 'image') : null,
    team: projectId ? getAssetMapImageSrc(projectId, getStatAssetId('team'), 'image') : null,
    hype: projectId ? getAssetMapImageSrc(projectId, getStatAssetId('hype'), 'image') : null,
  };

  return (
    <div
      className="w-full z-20"
      style={{
        paddingTop: ultraCompact ? 10 : compact ? 12 : 20,
        paddingLeft: ultraCompact ? 12 : 16,
        paddingRight: ultraCompact ? 12 : 16,
        paddingBottom: ultraCompact ? 6 : 8,
      }}
    >
      <div
        className="flex justify-between items-start mx-auto bg-[rgba(246,249,253,0.8)] border border-white/75 rounded-[26px] shadow-[0_14px_30px_rgba(15,23,42,0.2)] backdrop-blur-sm transition-all duration-300"
        style={{
          maxWidth: ultraCompact ? 340 : 360,
          paddingLeft: ultraCompact ? 8 : 12,
          paddingRight: ultraCompact ? 8 : 12,
          paddingTop: ultraCompact ? 8 : 12,
          paddingBottom: ultraCompact ? 8 : 12,
        }}
      >
        <StatItem
          statKey="money"
          icon={config.money.icon}
          iconImageSrc={mappedIcons.money}
          label={labels.money}
          value={stats.money}
          effect={projectedEffect?.money}
          compact={compact}
          ultraCompact={ultraCompact}
        />
        <StatItem
          statKey="sanity"
          icon={config.sanity.icon}
          iconImageSrc={mappedIcons.sanity}
          label={labels.sanity}
          value={stats.sanity}
          effect={projectedEffect?.sanity}
          compact={compact}
          ultraCompact={ultraCompact}
        />
        <StatItem
          statKey="team"
          icon={config.team.icon}
          iconImageSrc={mappedIcons.team}
          label={labels.team}
          value={stats.team}
          effect={projectedEffect?.team}
          compact={compact}
          ultraCompact={ultraCompact}
        />
        <StatItem
          statKey="hype"
          icon={config.hype.icon}
          iconImageSrc={mappedIcons.hype}
          label={labels.hype}
          value={stats.hype}
          effect={projectedEffect?.hype}
          compact={compact}
          ultraCompact={ultraCompact}
        />
      </div>
    </div>
  );
};
