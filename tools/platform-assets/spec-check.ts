import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..', '..');
const CONTENT_ROOT = path.join(REPO_ROOT, 'content', 'platform-assets');

const CATEGORY_SET = new Set([
  'mood_icon',
  'mood_icon_active',
  'gift_sticker',
  'gift_fx',
  'lounge_state',
  'lounge_overlay',
  'official_cover',
  'brand_logo',
  'about_illustration',
  'empty_state',
  'fallback_cover',
]);

const ALPHA_MODE_SET = new Set(['required', 'forbidden', 'optional']);

async function existsPath(relativeWebPath: string): Promise<boolean> {
  if (!relativeWebPath || !relativeWebPath.startsWith('/')) return false;
  const absPath = path.join(REPO_ROOT, relativeWebPath.slice(1));
  try {
    await fs.access(absPath);
    return true;
  } catch {
    return false;
  }
}

function assert(condition: boolean, message: string, errors: string[]) {
  if (!condition) {
    errors.push(message);
  }
}

async function validateManifest(group: string, manifestPath: string) {
  const errors: string[] = [];
  const warnings: string[] = [];

  let parsed: any;
  try {
    const raw = await fs.readFile(manifestPath, 'utf8');
    parsed = JSON.parse(raw);
  } catch (error) {
    errors.push(
      `[${group}] invalid JSON: ${error instanceof Error ? error.message : String(error)}`,
    );
    return { errors, warnings };
  }

  const resources = Array.isArray(parsed?.resources) ? parsed.resources : [];
  const seen = new Set<string>();

  for (let i = 0; i < resources.length; i += 1) {
    const item = resources[i] || {};
    const loc = `[${group}] resources[${i}]`;
    const resourceId = String(item.resourceId || '').trim();

    assert(Boolean(resourceId), `${loc} missing resourceId`, errors);
    if (resourceId) {
      if (seen.has(resourceId)) {
        errors.push(`${loc} duplicate resourceId: ${resourceId}`);
      }
      seen.add(resourceId);
    }

    assert(String(item.group || '').trim() === group, `${loc} group mismatch`, errors);
    assert(
      CATEGORY_SET.has(String(item.categoryId || '')),
      `${loc} invalid categoryId: ${item.categoryId || '<empty>'}`,
      errors,
    );
    assert(Boolean(String(item.slot || '').trim()), `${loc} missing slot`, errors);

    assert(item.usage && typeof item.usage === 'object', `${loc} missing usage`, errors);
    assert(
      Boolean(String(item.usage?.surface || '').trim()),
      `${loc} missing usage.surface`,
      errors,
    );
    assert(
      Boolean(String(item.usage?.component || '').trim()),
      `${loc} missing usage.component`,
      errors,
    );
    assert(
      Boolean(String(item.usage?.description || '').trim()),
      `${loc} missing usage.description`,
      errors,
    );

    assert(item.spec && typeof item.spec === 'object', `${loc} missing spec`, errors);
    assert(Number(item.spec?.width) > 0, `${loc} invalid spec.width`, errors);
    assert(Number(item.spec?.height) > 0, `${loc} invalid spec.height`, errors);
    assert(
      ['png', 'jpg', 'webp', 'svg'].includes(String(item.spec?.format || '')),
      `${loc} invalid spec.format`,
      errors,
    );
    assert(
      ['contain', 'cover'].includes(String(item.spec?.fit || '')),
      `${loc} invalid spec.fit`,
      errors,
    );

    assert(item.alpha && typeof item.alpha === 'object', `${loc} missing alpha`, errors);
    assert(ALPHA_MODE_SET.has(String(item.alpha?.mode || '')), `${loc} invalid alpha.mode`, errors);

    if (String(item.alpha?.mode) === 'required' && String(item.spec?.format) === 'jpg') {
      errors.push(`${loc} alpha.required cannot use jpg`);
    }

    if (String(item.alpha?.mode) === 'forbidden' && Boolean(item.alpha?.removeBg)) {
      warnings.push(`${loc} alpha.forbidden should not enable removeBg`);
    }

    assert(item.qa && typeof item.qa === 'object', `${loc} missing qa`, errors);
    assert(Number(item.qa?.minContrastRatio) >= 1, `${loc} invalid qa.minContrastRatio`, errors);

    assert(
      item.generation && typeof item.generation === 'object',
      `${loc} missing generation`,
      errors,
    );
    assert(
      Boolean(String(item.generation?.promptTemplate || item.promptTemplate || '').trim()),
      `${loc} missing promptTemplate`,
      errors,
    );
    assert(
      Boolean(String(item.generation?.stylePreset || '').trim()),
      `${loc} missing generation.stylePreset`,
      errors,
    );

    assert(item.finalize && typeof item.finalize === 'object', `${loc} missing finalize`, errors);
    assert(
      Boolean(String(item.finalize?.presetId || '').trim()),
      `${loc} missing finalize.presetId`,
      errors,
    );

    const currentAssetPath = String(item.currentAssetPath || '').trim();
    const fallbackAssetPath = String(item.fallbackAssetPath || '').trim();
    if (!currentAssetPath && !fallbackAssetPath) {
      errors.push(`${loc} currentAssetPath/fallbackAssetPath cannot both be empty`);
    }

    if (currentAssetPath) {
      const exists = await existsPath(currentAssetPath);
      if (!exists) {
        warnings.push(`${loc} currentAssetPath missing on disk: ${currentAssetPath}`);
      }
    }

    if (fallbackAssetPath) {
      const exists = await existsPath(fallbackAssetPath);
      if (!exists) {
        warnings.push(`${loc} fallbackAssetPath missing on disk: ${fallbackAssetPath}`);
      }
    }

    assert(Boolean(String(item.owner || '').trim()), `${loc} missing owner`, errors);
    assert(Boolean(String(item.reviewer || '').trim()), `${loc} missing reviewer`, errors);
    assert(Number(item.lastReviewedAt) > 0, `${loc} invalid lastReviewedAt`, errors);
  }

  return { errors, warnings };
}

async function main() {
  const entries = await fs.readdir(CONTENT_ROOT, { withFileTypes: true });
  const groups = entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

  let totalErrors = 0;
  let totalWarnings = 0;

  for (const group of groups) {
    const manifestPath = path.join(CONTENT_ROOT, group, 'v1', 'manifest.json');
    try {
      await fs.access(manifestPath);
    } catch {
      continue;
    }

    const { errors, warnings } = await validateManifest(group, manifestPath);
    totalErrors += errors.length;
    totalWarnings += warnings.length;

    if (errors.length > 0 || warnings.length > 0) {
      console.log(`\n[assets:check] group=${group}`);
    }
    errors.forEach((item) => console.error(`  ERROR ${item}`));
    warnings.forEach((item) => console.warn(`  WARN  ${item}`));
  }

  console.log(`\n[assets:check] finished: errors=${totalErrors}, warnings=${totalWarnings}`);

  if (totalErrors > 0) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error('[assets:check] failed:', error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
