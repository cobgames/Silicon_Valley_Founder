import React from 'react';
import type { ResolvedStageTheme } from '@domain/theme';
import { useViewportDensity } from './useViewportDensity';

interface TheaterScreenScaffoldProps {
  theme: ResolvedStageTheme;
  backgroundImage?: string | null;
  header?: React.ReactNode;
  toolbar?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  contentClassName?: string;
  manualTouchScroll?: boolean;
}

interface TheaterHeaderBarProps {
  title?: string;
  coins: number;
  onBack: () => void;
  backAriaLabel?: string;
  compact?: boolean;
}

interface TheaterSegmentOption<T extends string> {
  value: T;
  label: string;
}

interface TheaterSegmentTabsProps<T extends string> {
  value: T;
  options: Array<TheaterSegmentOption<T>>;
  onChange: (value: T) => void;
}

export const TheaterScreenScaffold: React.FC<TheaterScreenScaffoldProps> = ({
  theme,
  backgroundImage,
  header,
  toolbar,
  footer,
  children,
  contentClassName,
  manualTouchScroll = false,
}) => {
  const mainRef = React.useRef<HTMLElement | null>(null);
  const { viewportHeight, isCompact, isUltraCompact, isNarrow } = useViewportDensity();
  const horizontalInset = isNarrow ? 12 : 16;
  const headerTop = isUltraCompact ? 10 : 16;
  const blockTopGap = isCompact ? 8 : 12;
  const footerTopGap = isCompact ? 6 : 8;
  const footerBottomInset = isUltraCompact ? 10 : 16;

  React.useEffect(() => {
    if (!manualTouchScroll) return;
    const el = mainRef.current;
    if (!el) return;
    const drag = { active: false, startY: 0, startTop: 0 };

    const onTouchStart = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (!touch) return;
      drag.active = true;
      drag.startY = touch.clientY;
      drag.startTop = el.scrollTop;
    };

    const onTouchMove = (event: TouchEvent) => {
      if (!drag.active) return;
      const touch = event.touches[0];
      if (!touch) return;
      const deltaY = touch.clientY - drag.startY;
      el.scrollTop = drag.startTop - deltaY;
      if (Math.abs(deltaY) > 1) {
        event.preventDefault();
      }
    };

    const onTouchEnd = () => {
      drag.active = false;
    };

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    el.addEventListener('touchcancel', onTouchEnd, { passive: true });

    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [manualTouchScroll]);

  return (
    <section
      className="relative w-full overflow-hidden"
      style={{
        backgroundColor: theme.bg,
        color: theme.text,
        height: `${viewportHeight}px`,
        minHeight: `${viewportHeight}px`,
        maxHeight: `${viewportHeight}px`,
      }}
    >
      {backgroundImage ? (
        <div
          className="absolute inset-0 bg-cover bg-center pointer-events-none"
          style={{ backgroundImage: `url(${backgroundImage})` }}
        />
      ) : null}

      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundColor: 'rgba(244,248,252,0.12)',
          backdropFilter: 'blur(2px) saturate(0.92)',
          WebkitBackdropFilter: 'blur(2px) saturate(0.92)',
        }}
      />
      <div className="absolute inset-x-0 bottom-0 h-[40%] bg-gradient-to-t from-[rgba(14,24,40,0.18)] via-[rgba(14,24,40,0.04)] to-transparent pointer-events-none" />

      <div className="relative z-20 flex h-full min-h-0 flex-col">
        {header ? (
          <header
            className="shrink-0"
            style={{
              paddingLeft: horizontalInset,
              paddingRight: horizontalInset,
              paddingTop: headerTop,
            }}
          >
            {header}
          </header>
        ) : null}
        {toolbar ? (
          <div
            className="shrink-0"
            style={{
              paddingLeft: horizontalInset,
              paddingRight: horizontalInset,
              paddingTop: blockTopGap,
            }}
          >
            {toolbar}
          </div>
        ) : null}

        <main
          ref={mainRef}
          className={`relative z-30 flex-1 min-h-0 overflow-y-auto no-scrollbar ${contentClassName || ''}`}
          style={{
            paddingLeft: horizontalInset,
            paddingRight: horizontalInset,
            WebkitOverflowScrolling: 'touch',
            touchAction: 'pan-y',
            overscrollBehaviorY: 'contain',
          }}
        >
          {children}
        </main>

        {footer ? (
          <footer
            className="shrink-0"
            style={{
              paddingLeft: horizontalInset,
              paddingRight: horizontalInset,
              paddingTop: footerTopGap,
              paddingBottom: `max(${footerBottomInset}px, env(safe-area-inset-bottom))`,
            }}
          >
            {footer}
          </footer>
        ) : null}
      </div>
    </section>
  );
};

export const TheaterHeaderBar: React.FC<TheaterHeaderBarProps> = ({
  title,
  coins,
  onBack,
  backAriaLabel = 'Back',
  compact,
}) => {
  const { isCompact, isUltraCompact } = useViewportDensity();
  const compactMode = compact ?? isCompact;
  const backSize = isUltraCompact ? 42 : compactMode ? 44 : 48;
  const tokenHeight = isUltraCompact ? 42 : compactMode ? 44 : 48;
  const tokenMinWidth = isUltraCompact ? 96 : compactMode ? 102 : 108;
  const tokenValueSize = isUltraCompact ? 20 : compactMode ? 22 : 24;
  const badgePaddingX = isUltraCompact ? 14 : compactMode ? 16 : 20;
  const badgePaddingY = isUltraCompact ? 5 : compactMode ? 5.5 : 6;

  return (
    <div className="flex items-center justify-between gap-2">
      <button
        onClick={onBack}
        className="rounded-full border flex items-center justify-center leading-none hover:brightness-105 active:scale-95 transition-all shadow-[0_8px_24px_rgba(15,23,42,0.16)]"
        style={{
          borderColor: 'rgba(255,255,255,0.7)',
          backgroundColor: 'rgba(245,240,232,0.88)',
          color: '#4A433D',
          height: backSize,
          width: backSize,
        }}
        aria-label={backAriaLabel}
      >
        <span className="mb-1" style={{ fontSize: compactMode ? 30 : 34, lineHeight: 1 }}>
          ‹
        </span>
      </button>

      {title ? (
        <div
          className="rounded-full border text-[11px] font-black tracking-[0.2em] uppercase shadow-[0_6px_18px_rgba(15,23,42,0.14)]"
          style={{
            borderColor: 'rgba(255,255,255,0.65)',
            backgroundColor: 'rgba(117,101,89,0.9)',
            color: '#F6F1E8',
            paddingLeft: badgePaddingX,
            paddingRight: badgePaddingX,
            paddingTop: badgePaddingY,
            paddingBottom: badgePaddingY,
          }}
        >
          {title}
        </div>
      ) : (
        <div className="flex-1" />
      )}

      <div
        className="rounded-2xl border px-3 flex flex-col items-start justify-center shadow-[0_8px_24px_rgba(15,23,42,0.16)]"
        style={{
          borderColor: 'rgba(255,255,255,0.72)',
          backgroundColor: 'rgba(246,250,255,0.88)',
          color: '#1E2A44',
          height: tokenHeight,
          minWidth: tokenMinWidth,
        }}
      >
        <span className="text-[9px] font-black uppercase tracking-[0.16em] opacity-70">Token</span>
        <span className="leading-none font-black" style={{ fontSize: tokenValueSize }}>
          ${coins}
        </span>
      </div>
    </div>
  );
};

export function TheaterSegmentTabs<T extends string>({
  value,
  options,
  onChange,
}: TheaterSegmentTabsProps<T>) {
  return (
    <div
      className="rounded-[20px] border p-2.5 backdrop-blur-md shadow-[0_12px_28px_rgba(15,23,42,0.18)]"
      style={{ borderColor: 'rgba(255,255,255,0.72)', backgroundColor: 'rgba(218,229,241,0.7)' }}
    >
      <div className="flex space-x-2.5 font-black uppercase tracking-[0.12em] text-[12px]">
        {options.map((option) => {
          const active = option.value === value;
          return (
            <button
              key={option.value}
              onClick={() => onChange(option.value)}
              className={`flex-1 rounded-xl py-2 transition-all ${active ? '' : 'opacity-72'}`}
              style={
                active
                  ? { backgroundColor: '#111E39', color: '#F3F7FF' }
                  : { backgroundColor: 'rgba(247,251,255,0.88)', color: '#2E3C53' }
              }
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
