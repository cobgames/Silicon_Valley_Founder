import { z } from 'zod';
import type { LocaleOverrideBundle } from './localeOverrideTypes';

const StatDisplaySchema = z
  .object({
    icon: z.string().min(1),
    label: z.string().min(1),
  })
  .strict();

const LocaleOverrideRulesetSchema = z
  .object({
    title: z.string().min(1).optional(),
    description: z.string().min(1).optional(),
    stat_display: z
      .object({
        money: StatDisplaySchema.optional(),
        sanity: StatDisplaySchema.optional(),
        team: StatDisplaySchema.optional(),
        hype: StatDisplaySchema.optional(),
      })
      .strict()
      .optional(),
  })
  .strict();

const LocaleOverrideRoleSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1).optional(),
    description: z.string().min(1).optional(),
    icon: z.string().min(1).optional(),
    avatar_prompt: z.string().min(1).optional(),
    portrait_prompt: z.string().min(1).optional(),
    background_prompt: z.string().min(1).optional(),
  })
  .strict();

const LocaleOverrideCardSchema = z
  .object({
    id: z.string().min(1),
    category: z.string().min(1).optional(),
    text: z.string().min(1).optional(),
    image_prompt: z.string().min(1).optional(),
    left: z
      .object({
        text: z.string().min(1).optional(),
      })
      .strict()
      .optional(),
    right: z
      .object({
        text: z.string().min(1).optional(),
      })
      .strict()
      .optional(),
  })
  .strict();

const LocaleOverrideEndingSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1).optional(),
    text: z.string().min(1).optional(),
    image_prompt: z.string().min(1).optional(),
    source_story: z.string().min(1).optional(),
  })
  .strict();

const LocaleOverrideShopItemSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1).optional(),
    description: z.string().min(1).optional(),
    icon: z.string().min(1).optional(),
  })
  .strict();

const LocaleOverrideRelicSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1).optional(),
    description: z.string().min(1).optional(),
    icon: z.string().min(1).optional(),
  })
  .strict();

export const LocaleOverrideBundleSchema = z
  .object({
    ruleset: LocaleOverrideRulesetSchema.optional(),
    roles: z.array(LocaleOverrideRoleSchema).optional(),
    cards: z.array(LocaleOverrideCardSchema).optional(),
    endings: z.array(LocaleOverrideEndingSchema).optional(),
    shopItems: z.array(LocaleOverrideShopItemSchema).optional(),
    relics: z.array(LocaleOverrideRelicSchema).optional(),
  })
  .strict();

export function parseLocaleOverrideBundle(input: unknown): LocaleOverrideBundle {
  return LocaleOverrideBundleSchema.parse(input) as LocaleOverrideBundle;
}
