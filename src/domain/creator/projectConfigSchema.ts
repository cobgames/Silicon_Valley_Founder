/**
 * Schema for `src/projects/<id>/game.config.json`.
 *
 * See ADR-0004: 游戏注册表改为动态加载 + 配置驱动.
 *
 * The config is the single source of truth for a project's static metadata.
 * Runtime content (cards / endings / themes / ruleset) is loaded from
 * `src/content/pgc/<id>/` via `core/pgcContent.ts` — this config only
 * declares identity, version, and pointers.
 */

import { z } from 'zod';

const idPattern = /^[a-z0-9][a-z0-9-]*$/;
const semverPattern = /^\d+\.\d+\.\d+(?:[-+][\w.-]+)?$/;

export const ProjectConfigSchema = z.object({
  /** Unique kebab-case identifier. Must match the project directory name. */
  id: z.string().regex(idPattern, 'must be lowercase kebab-case'),

  /**
   * Default human-readable display name. Used as fallback when no locale
   * matches in `displayName`.
   */
  name: z.string().min(1),

  /** Optional per-locale display names. Keys are BCP-47 codes. */
  displayName: z.record(z.string(), z.string()).optional(),

  /** Semantic version. */
  version: z.string().regex(semverPattern, 'must be semver-ish'),

  /** Optional summary. */
  description: z.string().optional(),

  /**
   * Path (relative to repo root) to the runtime content ruleset JSON.
   * Optional because some early-stage projects have not been formalized yet.
   */
  rulesetPath: z.string().optional(),

  /** Tags for categorization, e.g. ['simulation', 'satire']. */
  tags: z.array(z.string()).default([]),

  /** Status hint for UIs. */
  status: z.enum(['draft', 'beta', 'released', 'deprecated']).default('beta'),
});

export type ProjectConfig = z.infer<typeof ProjectConfigSchema>;

/**
 * Parse + validate. Throws on schema mismatch.
 */
export function parseProjectConfig(input: unknown): ProjectConfig {
  return ProjectConfigSchema.parse(input);
}

/**
 * Loose validation that returns issues without throwing — useful for
 * `validate:projects` CI step.
 */
export function safeParseProjectConfig(input: unknown) {
  return ProjectConfigSchema.safeParse(input);
}
