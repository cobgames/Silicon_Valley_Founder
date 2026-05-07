import { z } from 'zod';
import type { RulesetBundle, RulesetManifest } from './packTypes';

// ADR-0009 §1: stat keys are now per-game strings declared via
// `RulesetManifest.stats`. The four original sv-founder names stay listed
// here only to read pre-migration bundles without warnings.
const StatKeySchema = z.string().min(1);

const StatDisplaySchema = z
  .object({
    icon: z.string().min(1),
    label: z.string().min(1),
  })
  .strict();

const ShareProfileSchema = z
  .object({
    poster_ratio: z.enum(['9:16', '4:5', '1:1']),
    branding_level: z.enum(['light', 'medium', 'strong']),
    style_variant: z.string().min(1).optional(),
  })
  .strict();

const StatBoundsSchema = z.record(z.string().min(1), z.number().int());

const ConditionSchema = z
  .object({
    minStats: StatBoundsSchema.optional(),
    maxStats: StatBoundsSchema.optional(),
    min_turn: z.number().int().optional(),
    has_tag: z.array(z.string().min(1)).optional(),
    stat: StatKeySchema.optional(),
    op: z.enum(['<', '<=', '>', '>=']).optional(),
    val: z.number().int().optional(),
    // Legacy fields — accepted but new bundles should use minStats/maxStats.
    min_money: z.number().int().optional(),
    min_sanity: z.number().int().optional(),
    min_team: z.number().int().optional(),
    min_hype: z.number().int().optional(),
    max_sanity: z.number().int().optional(),
  })
  .strict()
  .refine((c) => {
    const hasLegacy = c.stat !== undefined || c.op !== undefined || c.val !== undefined;
    if (!hasLegacy) return true;
    return c.stat !== undefined && c.op !== undefined && c.val !== undefined;
  }, 'If using stat/op/val, all three must be provided');

// Effects are now generic numeric maps; per-stat semantics belong to the
// game's `ruleset.stats` declaration.
const EffectSchema = z.record(z.string().min(1), z.number().int());

const ChoiceSchema = z
  .object({
    text: z.string().min(1),
    effects: EffectSchema,
    add_tag: z.array(z.string().min(1)).optional(),
    remove_tag: z.array(z.string().min(1)).optional(),
    trigger_ending: z.string().min(1).optional(),
  })
  .strict();

const PromptVersionMetaSchema = z
  .object({
    version: z.number().int().positive(),
    last_updated: z.string().min(1).optional(),
    hash: z.string().min(1).optional(),
  })
  .strict();

// ADR-0009 §4: self-describing image assets on bundle entries. Path must
// start with `/Assets/` and end with one of the supported image extensions.
const ASSET_PATH_RE = /^\/Assets\/[A-Za-z0-9/_.-]+\.(png|jpe?g|webp|svg)$/i;
const AssetPathRefSchema = z
  .object({
    path: z.string().min(1).regex(ASSET_PATH_RE, 'image.path must be /Assets/...'),
    mimeType: z.string().min(1).optional(),
    width: z.number().int().positive().optional(),
    height: z.number().int().positive().optional(),
    source: z.enum(['original', 'final']).optional(),
  })
  .strict();

const CardPromptVersionsSchema = z
  .object({
    image_prompt: PromptVersionMetaSchema.optional(),
  })
  .strict();

const RolePromptVersionsSchema = z
  .object({
    avatar_prompt: PromptVersionMetaSchema.optional(),
    portrait_prompt: PromptVersionMetaSchema.optional(),
    background_prompt: PromptVersionMetaSchema.optional(),
  })
  .strict();

const EndingPromptVersionsSchema = z
  .object({
    image_prompt: PromptVersionMetaSchema.optional(),
  })
  .strict();

const CardSchema = z
  .object({
    id: z.string().min(1),
    category: z.string().min(1),
    text: z.string().min(1),
    weight: z.number().int().positive(),
    image_prompt: z.string().min(1),
    prompt_versions: CardPromptVersionsSchema.optional(),
    left: ChoiceSchema,
    right: ChoiceSchema,
    conditions: ConditionSchema.optional(),
    is_urgent: z.boolean().optional(),
    config: z
      .object({
        unique: z.boolean().optional(),
      })
      .strict()
      .optional(),
    image: AssetPathRefSchema.optional(),
  })
  .strict();

const EndingSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    type: z.enum(['BAD_END', 'GOOD_END', 'LEGENDARY_END', 'NORMAL_END', 'WEIRD_END', 'SCIFI_END']),
    condition: ConditionSchema.optional(),
    text: z.string().min(1),
    image_prompt: z.string().min(1),
    prompt_versions: EndingPromptVersionsSchema.optional(),
    source_story: z.string().min(1).optional(),
    image: AssetPathRefSchema.optional(),
  })
  .strict();

const RoleSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    description: z.string().min(1),
    price: z.number().int().min(0),
    icon: z.string().min(1),
    start_stats: z.record(z.string().min(1), z.number().int()),
    start_tags: z.array(z.string().min(1)),
    avatar_prompt: z.string().min(1),
    portrait_prompt: z.string().min(1).optional(),
    background_prompt: z.string().min(1).optional(),
    prompt_versions: RolePromptVersionsSchema.optional(),
    images: z
      .object({
        avatar: AssetPathRefSchema.optional(),
        portrait: AssetPathRefSchema.optional(),
        background: AssetPathRefSchema.optional(),
      })
      .strict()
      .optional(),
  })
  .strict();

export const RulesetManifestSchema = z
  .object({
    pack_id: z.string().min(1),
    version: z.string().min(1),
    title: z.string().min(1),
    description: z.string().optional(),
    stats: z.array(StatKeySchema).min(1),
    stat_display: z.record(z.string().min(1), StatDisplaySchema).optional(),
    recommended_length: z.enum(['short', 'medium']).optional(),
    creator_tier_required: z.enum(['tier0', 'tier1', 'tier2']).optional(),
    default_theme_id: z.string().min(1).optional(),
    available_theme_ids: z.array(z.string().min(1)).optional(),
    share_profile: ShareProfileSchema.optional(),
  })
  .strict();

export const RulesetBundleSchema = z
  .object({
    ruleset: RulesetManifestSchema,
    roles: z.array(RoleSchema).optional(),
    cards: z.array(CardSchema).min(1),
    endings: z.array(EndingSchema).min(1),
  })
  .strict();

export const parseRulesetManifest = (data: unknown): RulesetManifest =>
  RulesetManifestSchema.parse(data) as RulesetManifest;

export const parseRulesetBundle = (data: unknown): RulesetBundle =>
  RulesetBundleSchema.parse(data) as RulesetBundle;
