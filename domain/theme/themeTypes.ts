export type ThemeTokenKey =
  | 'stage_garage_bg'
  | 'stage_garage_text'
  | 'stage_garage_label'
  | 'stage_garage_accent'
  | 'stage_garage_ui'
  | 'stage_hub_bg'
  | 'stage_hub_text'
  | 'stage_hub_label'
  | 'stage_hub_accent'
  | 'stage_hub_ui'
  | 'stage_empire_bg'
  | 'stage_empire_text'
  | 'stage_empire_label'
  | 'stage_empire_accent'
  | 'stage_empire_ui';

export interface ThemePack {
  theme_id: string;
  title: string;
  description?: string;
  tokens: Partial<Record<ThemeTokenKey, string>>;
}

export interface ResolvedStageTheme {
  bg: string;
  text: string;
  label: string;
  accent: string;
  ui: string;
}

