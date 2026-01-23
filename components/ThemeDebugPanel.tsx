import React, { useState } from 'react';
import { Palette, X as XIcon } from 'lucide-react';
import { playSfx } from '../services/audioManager';
import type { ResolvedStageTheme } from '../domain/theme';

export interface ThemeDebugState {
  themeId: string;
  themeIds: string[];
  setThemeId: (id: string) => void;
  storageKeyLabel?: string;
}

interface ThemeDebugPanelProps {
  theme: ResolvedStageTheme;
  debugTheme?: ThemeDebugState;
  position?: 'top-left' | 'top-right';
  storageKeyLabel?: string;
}

export const ThemeDebugPanel: React.FC<ThemeDebugPanelProps> = ({
  theme,
  debugTheme,
  position = 'top-left',
  storageKeyLabel
}) => {
  const [open, setOpen] = useState(false);

  if (!debugTheme) return null;

  return (
    <>
      <button
        onClick={() => {
          playSfx('POP');
          setOpen(true);
        }}
        className={`absolute top-4 ${position === 'top-right' ? 'right-4' : 'left-4'} z-50 w-10 h-10 rounded-full border-2 shadow-lg flex items-center justify-center hover:scale-110 active:scale-90 transition-transform`}
        style={{ backgroundColor: theme.ui, borderColor: theme.accent, color: theme.text }}
        aria-label="Theme"
        title="Theme"
      >
        <Palette size={18} strokeWidth={2.5} />
      </button>

      {open && (
        <div className="absolute inset-0 z-[65] bg-black/60 backdrop-blur-sm flex items-center justify-center p-6">
          <div
            className="w-full max-w-sm rounded-2xl border-4 shadow-2xl p-5"
            style={{ backgroundColor: theme.ui, borderColor: theme.accent, color: theme.text }}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="font-black uppercase tracking-widest text-xs opacity-70">Theme</div>
              <button
                onClick={() => setOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center border"
                style={{ borderColor: theme.accent }}
                aria-label="Close"
              >
                <XIcon size={16} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {debugTheme.themeIds.map((id) => (
                <button
                  key={id}
                  onClick={() => {
                    playSfx('SUCCESS');
                    debugTheme.setThemeId(id);
                  }}
                  className="px-3 py-2 rounded-xl border text-xs font-black uppercase tracking-wide transition-all hover:scale-[1.02] active:scale-[0.98]"
                  style={{
                    borderColor: id === debugTheme.themeId ? theme.accent : 'rgba(0,0,0,0.15)',
                    backgroundColor: id === debugTheme.themeId ? theme.accent : 'rgba(255,255,255,0.6)',
                    color: id === debugTheme.themeId ? theme.bg : theme.text
                  }}
                >
                  {id}
                </button>
              ))}
            </div>
            <div className="mt-4 text-[11px] opacity-70 leading-snug">
              This is a testing panel. Selected theme is saved locally as{' '}
              <code>{storageKeyLabel ?? debugTheme.storageKeyLabel ?? 'theme_debug'}</code>.
            </div>
          </div>
        </div>
      )}
    </>
  );
};
