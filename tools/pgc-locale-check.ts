import fs from 'node:fs';
import path from 'node:path';

interface BundleLike {
  ruleset?: Record<string, unknown>;
  roles?: Array<{ id: string }>;
  cards?: Array<{ id: string }>;
  endings?: Array<{ id: string }>;
}

interface LocaleOverrideLike {
  ruleset?: Record<string, unknown>;
  roles?: Array<{ id: string }>;
  cards?: Array<{ id: string }>;
  endings?: Array<{ id: string }>;
  shopItems?: Array<{ id: string }>;
  relics?: Array<{ id: string }>;
}

const REPO_ROOT = path.resolve(path.join(path.dirname(new URL(import.meta.url).pathname), '..'));

const OFFICIAL_SERIES = [
  'renjian-shuangcheng',
  'midlife-reboot',
  'sv-founder',
  'warring-realms',
] as const;

function readJson<T>(filePath: string): T {
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
}

function getIds(items: Array<{ id: string }> | undefined): Set<string> {
  return new Set((items || []).map((item) => item.id));
}

let hasError = false;

for (const seriesId of OFFICIAL_SERIES) {
  const baseBundlePath = path.join(
    REPO_ROOT,
    'content',
    'pgc',
    seriesId,
    'bundles',
    'v1',
    'bundle.json',
  );
  const baseShopPath = path.join(REPO_ROOT, 'content', 'pgc', seriesId, 'economy', 'shop.json');
  const baseRelicsPath = path.join(REPO_ROOT, 'content', 'pgc', seriesId, 'economy', 'relics.json');
  const localePath = path.join(
    REPO_ROOT,
    'content',
    'pgc',
    seriesId,
    'bundles',
    'v1',
    'locales',
    'en-US.json',
  );

  if (!fs.existsSync(localePath)) {
    hasError = true;
    console.error(`[pgc-locale-check] missing locale override: ${localePath}`);
    continue;
  }

  const bundle = readJson<BundleLike>(baseBundlePath);
  const shop = readJson<Array<{ id: string }>>(baseShopPath);
  const relics = readJson<Array<{ id: string }>>(baseRelicsPath);
  const locale = readJson<LocaleOverrideLike>(localePath);

  const baseRoleIds = getIds(bundle.roles);
  const baseCardIds = getIds(bundle.cards);
  const baseEndingIds = getIds(bundle.endings);
  const baseShopIds = getIds(shop);
  const baseRelicIds = getIds(relics);

  const checkOrphans = (
    label: string,
    entries: Array<{ id: string }> | undefined,
    allowed: Set<string>,
  ) => {
    (entries || []).forEach((entry) => {
      if (!allowed.has(entry.id)) {
        hasError = true;
        console.error(`[pgc-locale-check] ${seriesId} ${label} orphan id: ${entry.id}`);
      }
    });
  };

  checkOrphans('roles', locale.roles, baseRoleIds);
  checkOrphans('cards', locale.cards, baseCardIds);
  checkOrphans('endings', locale.endings, baseEndingIds);
  checkOrphans('shopItems', locale.shopItems, baseShopIds);
  checkOrphans('relics', locale.relics, baseRelicIds);

  const coverageErrors: string[] = [];
  if (!locale.ruleset?.title) coverageErrors.push('ruleset.title');
  if ((locale.roles || []).length < 1) coverageErrors.push('roles >= 1');
  if ((locale.cards || []).length < 3) coverageErrors.push('cards >= 3');
  if ((locale.endings || []).length < 2) coverageErrors.push('endings >= 2');
  if ((locale.shopItems || []).length < 1) coverageErrors.push('shopItems >= 1');
  if ((locale.relics || []).length < 1) coverageErrors.push('relics >= 1');

  if (coverageErrors.length > 0) {
    hasError = true;
    console.error(
      `[pgc-locale-check] ${seriesId} insufficient coverage: ${coverageErrors.join(', ')}`,
    );
  }

  if (coverageErrors.length === 0) {
    console.log(`[pgc-locale-check] ${seriesId} ok`);
  }
}

if (hasError) {
  process.exit(1);
}

console.log('[pgc-locale-check] all official series locale overrides passed.');
