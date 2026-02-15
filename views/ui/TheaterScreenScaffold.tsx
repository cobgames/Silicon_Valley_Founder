import React from 'react';
import type { ResolvedStageTheme } from '../../domain/theme';

interface TheaterScreenScaffoldProps {
  theme: ResolvedStageTheme;
  backgroundImage?: string | null;
  header?: React.ReactNode;
  toolbar?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  contentClassName?: string;
  debugScroll?: boolean;
  debugLabel?: string;
  manualTouchScroll?: boolean;
}

interface TheaterHeaderBarProps {
  title: string;
  coins: number;
  onBack: () => void;
  backAriaLabel?: string;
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
  debugScroll = false,
  debugLabel = 'SCROLL',
  manualTouchScroll = false,
}) => {
  const mainRef = React.useRef<HTMLElement | null>(null);
  const [debugState, setDebugState] = React.useState({
    scrollTop: 0,
    clientHeight: 0,
    scrollHeight: 0,
    wheelCount: 0,
    touchMoveCount: 0,
    pointerDownCount: 0,
  });

  const refreshDebugState = React.useCallback(() => {
    const el = mainRef.current;
    if (!el) return;
    setDebugState((prev) => ({
      ...prev,
      scrollTop: Math.round(el.scrollTop),
      clientHeight: el.clientHeight,
      scrollHeight: el.scrollHeight,
    }));
  }, []);

  React.useEffect(() => {
    if (!debugScroll) return;
    refreshDebugState();
    const timer = window.setTimeout(refreshDebugState, 0);
    window.addEventListener('resize', refreshDebugState);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', refreshDebugState);
    };
  }, [debugScroll, refreshDebugState, children, toolbar, header, footer]);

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
      if (debugScroll) {
        setDebugState((prev) => ({ ...prev, touchMoveCount: prev.touchMoveCount + 1 }));
      }
      if (!drag.active) return;
      const touch = event.touches[0];
      if (!touch) return;
      const deltaY = touch.clientY - drag.startY;
      el.scrollTop = drag.startTop - deltaY;
      if (Math.abs(deltaY) > 1) {
        event.preventDefault();
      }
      refreshDebugState();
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
  }, [manualTouchScroll, debugScroll, refreshDebugState]);

  return (
    <section
      className="relative w-full overflow-hidden"
      style={{
        backgroundColor: theme.bg,
        color: theme.text,
        height: '100dvh',
        minHeight: '100dvh',
        maxHeight: '100dvh',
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
        {header ? <header className="shrink-0 px-4 pt-4">{header}</header> : null}
        {toolbar ? <div className="shrink-0 px-4 pt-3">{toolbar}</div> : null}

        <main
          ref={mainRef}
          className={`relative z-30 flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 ${contentClassName || ''}`}
          style={{
            WebkitOverflowScrolling: 'touch',
            touchAction: 'pan-y',
            overscrollBehaviorY: 'contain',
          }}
          onScroll={debugScroll ? refreshDebugState : undefined}
          onWheel={debugScroll ? () => setDebugState((prev) => ({ ...prev, wheelCount: prev.wheelCount + 1 })) : undefined}
          onTouchMove={debugScroll && !manualTouchScroll ? () => setDebugState((prev) => ({ ...prev, touchMoveCount: prev.touchMoveCount + 1 })) : undefined}
          onPointerDown={debugScroll ? () => setDebugState((prev) => ({ ...prev, pointerDownCount: prev.pointerDownCount + 1 })) : undefined}
        >
          {children}
        </main>

        {footer ? (
          <footer
            className="shrink-0 px-4 pt-2"
            style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
          >
            {footer}
          </footer>
        ) : null}
      </div>

      {debugScroll ? (
        <div
          className="absolute left-2 right-2 bottom-2 z-[80] rounded-lg border px-2 py-1 text-[10px] font-black tracking-[0.08em] uppercase"
          style={{
            borderColor: 'rgba(255,255,255,0.78)',
            backgroundColor: 'rgba(17,30,57,0.82)',
            color: '#E8F0FF',
            pointerEvents: 'none',
          }}
        >
          {debugLabel} | top {debugState.scrollTop} | h {debugState.clientHeight} | sh {debugState.scrollHeight} | wheel {debugState.wheelCount} | touch {debugState.touchMoveCount} | down {debugState.pointerDownCount}
        </div>
      ) : null}
    </section>
  );
};

export const TheaterHeaderBar: React.FC<TheaterHeaderBarProps> = ({
  title,
  coins,
  onBack,
  backAriaLabel = 'Back',
}) => {
  return (
    <div className="flex items-center justify-between">
      <button
        onClick={onBack}
        className="h-12 w-12 rounded-full border flex items-center justify-center text-3xl leading-none hover:brightness-105 active:scale-95 transition-all shadow-[0_8px_24px_rgba(15,23,42,0.16)]"
        style={{ borderColor: 'rgba(255,255,255,0.7)', backgroundColor: 'rgba(245,240,232,0.88)', color: '#4A433D' }}
        aria-label={backAriaLabel}
      >
        <span className="mb-1">‹</span>
      </button>

      <div
        className="rounded-full border px-5 py-1.5 text-[11px] font-black tracking-[0.2em] uppercase shadow-[0_6px_18px_rgba(15,23,42,0.14)]"
        style={{ borderColor: 'rgba(255,255,255,0.65)', backgroundColor: 'rgba(117,101,89,0.9)', color: '#F6F1E8' }}
      >
        {title}
      </div>

      <div
        className="h-12 min-w-[108px] rounded-2xl border px-3 flex flex-col items-start justify-center shadow-[0_8px_24px_rgba(15,23,42,0.16)]"
        style={{ borderColor: 'rgba(255,255,255,0.72)', backgroundColor: 'rgba(246,250,255,0.88)', color: '#1E2A44' }}
      >
        <span className="text-[9px] font-black uppercase tracking-[0.16em] opacity-70">Token</span>
        <span className="text-[24px] leading-none font-black">${coins}</span>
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
              style={active
                ? { backgroundColor: '#111E39', color: '#F3F7FF' }
                : { backgroundColor: 'rgba(247,251,255,0.88)', color: '#2E3C53' }}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
