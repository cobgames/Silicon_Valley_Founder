import type { ResolvedStageTheme, ThemePack, ThemeTokenKey } from './themeTypes';

const token = (pack: ThemePack | null, key: ThemeTokenKey, fallback: string) => {
  const v = pack?.tokens?.[key];
  return v && v.trim().length > 0 ? v : fallback;
};

export const resolveStageTheme = (
  pack: ThemePack | null,
  stage: 'garage' | 'hub' | 'empire',
): ResolvedStageTheme => {
  if (stage === 'garage') {
    return {
      bg: token(pack, 'stage_garage_bg', '#C8B88A'),
      text: token(pack, 'stage_garage_text', '#2C241B'),
      label: token(pack, 'stage_garage_label', 'GARAGE'),
      accent: token(pack, 'stage_garage_accent', '#2C241B'),
      ui: token(pack, 'stage_garage_ui', '#F3EFE0'),
    };
  }

  if (stage === 'hub') {
    return {
      bg: token(pack, 'stage_hub_bg', '#e2e8f0'),
      text: token(pack, 'stage_hub_text', '#2C241B'),
      label: token(pack, 'stage_hub_label', 'TECH HUB'),
      accent: token(pack, 'stage_hub_accent', '#2C241B'),
      ui: token(pack, 'stage_hub_ui', '#F3EFE0'),
    };
  }

  return {
    bg: token(pack, 'stage_empire_bg', '#111827'),
    text: token(pack, 'stage_empire_text', '#F3F4F6'),
    label: token(pack, 'stage_empire_label', 'UNIX EMPIRE'),
    accent: token(pack, 'stage_empire_accent', '#818CF8'),
    ui: token(pack, 'stage_empire_ui', '#1F2937'),
  };
};
