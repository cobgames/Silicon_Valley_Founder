import { z } from 'zod';
import type { ThemePack, ThemeTokenKey } from './themeTypes';

const ThemeTokenKeySchema = z.enum([
  'stage_garage_bg',
  'stage_garage_text',
  'stage_garage_label',
  'stage_garage_accent',
  'stage_garage_ui',
  'stage_hub_bg',
  'stage_hub_text',
  'stage_hub_label',
  'stage_hub_accent',
  'stage_hub_ui',
  'stage_empire_bg',
  'stage_empire_text',
  'stage_empire_label',
  'stage_empire_accent',
  'stage_empire_ui',
]);

const TokensSchema = z.record(ThemeTokenKeySchema, z.string().min(1));

export const ThemePackSchema = z
  .object({
    theme_id: z.string().min(1),
    title: z.string().min(1),
    description: z.string().optional(),
    tokens: TokensSchema,
  })
  .strict();

export const parseThemePack = (data: unknown): ThemePack =>
  ThemePackSchema.parse(data) as ThemePack;

export const assertThemeTokens = (tokens: Partial<Record<ThemeTokenKey, string>>) => tokens;
