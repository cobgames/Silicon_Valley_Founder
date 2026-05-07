import React from 'react';
import { useI18n } from '@shared/i18n/useI18n';
import type { LocaleCode } from '@shared/i18n/types';

interface LanguageSwitcherProps {
  className?: string;
  compact?: boolean;
  showLabel?: boolean;
}

const OPTIONS: Array<{ locale: LocaleCode; labelKey: 'language.zh' | 'language.en' }> = [
  { locale: 'zh-CN', labelKey: 'language.zh' },
  { locale: 'en-US', labelKey: 'language.en' },
];

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({
  className,
  compact = false,
  showLabel = true,
}) => {
  const { locale, setLocale, t } = useI18n();

  return (
    <div className={`inline-flex items-center gap-2 flex-shrink-0 ${className || ''}`}>
      {showLabel && (
        <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-[0.12em] whitespace-nowrap">
          {t('language.switch')}
        </span>
      )}
      <div className="inline-flex rounded-full border border-slate-300/80 bg-white/90 backdrop-blur px-1 py-1 shadow-sm">
        {OPTIONS.map((option) => {
          const active = locale === option.locale;
          return (
            <button
              key={option.locale}
              type="button"
              onClick={() => setLocale(option.locale)}
              className={`rounded-full font-semibold whitespace-nowrap transition-colors ${compact ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1 text-xs'} ${
                active
                  ? 'bg-slate-900 text-white shadow-[0_6px_14px_rgba(15,23,42,0.22)]'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
              aria-pressed={active}
            >
              {t(option.labelKey)}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default LanguageSwitcher;
