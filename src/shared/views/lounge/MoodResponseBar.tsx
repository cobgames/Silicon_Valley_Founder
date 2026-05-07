import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import type { EchoBreakdown, EchoType } from '@shared/services/api/types';
import { useI18n } from '@shared/i18n/useI18n';
import { resolveMoodIconPath } from '@core/platformAssets';

interface MoodResponseBarProps {
  breakdown: EchoBreakdown;
  total: number;
  activeType?: EchoType | null;
  onSend: (type: EchoType) => void;
  disabled?: boolean;
}

const MOOD_OPTIONS: Array<{
  type: EchoType;
  icon: string;
  labelKey: string;
  bg: string;
  active: string;
}> = [
  {
    type: 'peaceful',
    icon: '🕊️',
    labelKey: 'lounge.echo.peaceful',
    bg: '#edf7f2',
    active: '#c7efdc',
  },
  { type: 'dreamy', icon: '✨', labelKey: 'lounge.echo.dreamy', bg: '#fff6e8', active: '#ffe1b8' },
  { type: 'warm', icon: '☕', labelKey: 'lounge.echo.warm', bg: '#fff3ea', active: '#ffd4b8' },
  { type: 'blue', icon: '🌧️', labelKey: 'lounge.echo.blue', bg: '#eef4ff', active: '#cfe0ff' },
  {
    type: 'healing',
    icon: '🌿',
    labelKey: 'lounge.echo.healing',
    bg: '#ecf9ef',
    active: '#c8efcf',
  },
  { type: 'awe', icon: '🌌', labelKey: 'lounge.echo.awe', bg: '#f2f0ff', active: '#d9d3ff' },
];

const MoodIcon: React.FC<{
  type: EchoType;
  active: boolean;
  fallbackEmoji: string;
}> = ({ type, active, fallbackEmoji }) => {
  const path = resolveMoodIconPath(type, { active });
  const [errored, setErrored] = React.useState(false);
  if (!path || errored) {
    return <span className="text-sm">{fallbackEmoji}</span>;
  }
  return (
    <img
      src={path}
      alt={type}
      className="w-4 h-4 object-contain"
      onError={() => setErrored(true)}
    />
  );
};

export const MoodResponseBar: React.FC<MoodResponseBarProps> = ({
  breakdown,
  total,
  activeType,
  onSend,
  disabled = false,
}) => {
  const { t } = useI18n();
  const top3 = useMemo(() => {
    const rows = MOOD_OPTIONS.map((row) => ({
      ...row,
      count: Number(breakdown[row.type] || 0),
    }))
      .filter((row) => row.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);
    return rows;
  }, [breakdown]);

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between text-[11px] text-[#6f6860]">
        <span>{t('lounge.mood.label')}</span>
        <span>{total}</span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {MOOD_OPTIONS.map((mood) => {
          const count = Number(breakdown[mood.type] || 0);
          const isActive = activeType === mood.type;
          return (
            <motion.button
              key={mood.type}
              whileTap={{ scale: 0.96 }}
              onClick={() => onSend(mood.type)}
              disabled={disabled}
              className="h-10 rounded-xl px-2 text-left disabled:opacity-50"
              style={{ background: isActive ? mood.active : mood.bg }}
              title={t(mood.labelKey as any)}
            >
              <div className="flex items-center justify-between gap-1">
                <MoodIcon type={mood.type} active={isActive} fallbackEmoji={mood.icon} />
                <span className="text-[10px] text-[#524a43] truncate">
                  {t(mood.labelKey as any)}
                </span>
                <span className="text-[11px] font-bold text-[#3f3a34]">{count}</span>
              </div>
            </motion.button>
          );
        })}
      </div>
      <div className="space-y-1.5">
        <div className="text-[11px] text-[#847d75]">{t('lounge.mood.top')}</div>
        <div className="grid gap-1.5">
          {top3.length === 0 ? (
            <div className="h-2 rounded-full bg-[#f1eee8]" />
          ) : (
            top3.map((row) => (
              <div key={row.type} className="flex items-center gap-2">
                <span className="w-4 h-4 shrink-0 flex items-center justify-center">
                  <MoodIcon type={row.type} active={false} fallbackEmoji={row.icon} />
                </span>
                <div className="relative h-2 flex-1 rounded-full bg-[#f1eee8] overflow-hidden">
                  <div
                    className="absolute inset-y-0 left-0 rounded-full"
                    style={{
                      width: `${Math.max(4, Math.min(100, (row.count / Math.max(1, total || 1)) * 100))}%`,
                      background: row.active,
                    }}
                  />
                </div>
                <span className="text-[10px] text-[#6d655e] w-7 text-right">{row.count}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
