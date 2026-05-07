import React from 'react';

type ViewportState = {
  width: number;
  height: number;
};

function readViewport(): ViewportState {
  if (typeof window === 'undefined') {
    return { width: 390, height: 844 };
  }
  const vv = window.visualViewport;
  const width = Math.max(320, Math.round(vv?.width ?? window.innerWidth ?? 390));
  const height = Math.max(520, Math.round(vv?.height ?? window.innerHeight ?? 844));
  return { width, height };
}

export function useViewportDensity() {
  const [viewport, setViewport] = React.useState<ViewportState>(() => readViewport());

  React.useEffect(() => {
    const handleResize = () => setViewport(readViewport());
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    window.visualViewport?.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      window.visualViewport?.removeEventListener('resize', handleResize);
    };
  }, []);

  const isUltraCompact = viewport.height <= 700;
  const isCompact = viewport.height <= 820;
  const isNarrow = viewport.width <= 360;
  const isWide = viewport.width >= 420;

  return {
    viewportWidth: viewport.width,
    viewportHeight: viewport.height,
    isUltraCompact,
    isCompact,
    isNarrow,
    isWide,
  };
}
