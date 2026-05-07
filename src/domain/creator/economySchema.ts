import { z } from 'zod';
import type { Relic, ShopItem } from '@shared/types';

const EffectSchema = z.object({
  money: z.number().optional(),
  sanity: z.number().optional(),
  team: z.number().optional(),
  hype: z.number().optional(),
});

const ShopItemSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().min(1),
  price: z.number().int().nonnegative(),
  icon: z.string().min(1),
  effect: EffectSchema,
});

const RelicSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().min(1),
  icon: z.string().min(1),
  condition: z.object({
    stat_max_reached: z.string().optional(),
    ending_id: z.string().optional(),
  }),
});

export const parseShopItems = (value: unknown): ShopItem[] => {
  return z.array(ShopItemSchema).parse(value) as ShopItem[];
};

export const parseRelics = (value: unknown): Relic[] => {
  return z.array(RelicSchema).parse(value) as Relic[];
};
