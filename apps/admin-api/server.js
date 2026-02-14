import cors from 'cors';
import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..', '..');
const ASSET_ROOT = path.join(REPO_ROOT, 'Assets', 'projects');
const SNAPSHOT_ROOT = path.join(REPO_ROOT, 'content', 'projects');
const PGC_ROOT = path.join(REPO_ROOT, 'content', 'pgc');

const PORT = Number(process.env.ADMIN_API_PORT || 8787);
const HOST = process.env.ADMIN_API_HOST || '127.0.0.1';
const MAX_BODY = process.env.ADMIN_API_MAX_BODY || '25mb';

const app = express();
app.use(cors());
app.use(express.json({ limit: MAX_BODY }));

function sanitizeSegment(value) {
  return String(value || '')
    .trim()
    .replace(/[^a-zA-Z0-9._-]/g, '_');
}

function ensurePathInsideRoot(rootDir, targetPath) {
  const resolvedRoot = path.resolve(rootDir);
  const resolvedTarget = path.resolve(targetPath);
  if (resolvedTarget === resolvedRoot) return resolvedTarget;
  if (!resolvedTarget.startsWith(`${resolvedRoot}${path.sep}`)) {
    throw new Error(`Path escapes allowed root: ${resolvedTarget}`);
  }
  return resolvedTarget;
}

function toRepoRelativeWebPath(absPath) {
  const relative = path.relative(REPO_ROOT, absPath).split(path.sep).join('/');
  return `/${relative}`;
}

function parseBase64Input(base64OrDataUri) {
  const input = String(base64OrDataUri || '').trim();
  if (!input) {
    throw new Error('base64 is required');
  }
  if (input.startsWith('data:')) {
    const commaIndex = input.indexOf(',');
    if (commaIndex < 0) throw new Error('invalid data URI');
    const header = input.slice(5, commaIndex);
    const payload = input.slice(commaIndex + 1);
    const mimeType = header.split(';')[0] || 'image/png';
    return { base64: payload, mimeType };
  }
  return { base64: input, mimeType: null };
}

function mimeToExt(mimeType) {
  const mime = String(mimeType || '').toLowerCase();
  if (mime === 'image/jpeg' || mime === 'image/jpg') return 'jpg';
  if (mime === 'image/webp') return 'webp';
  return 'png';
}

async function writeBase64Image({ absPath, base64 }) {
  const data = Buffer.from(base64, 'base64');
  await fs.mkdir(path.dirname(absPath), { recursive: true });
  await fs.writeFile(absPath, data);
  return data.length;
}

function normalizeAssetPayload(body) {
  const projectId = sanitizeSegment(body.projectId);
  const assetId = sanitizeSegment(body.assetId);
  const slot = sanitizeSegment(body.slot);
  const promptVersion = Number(body.promptVersion || 0);
  const imageIndex = Number(body.imageIndex || 0);
  if (!projectId || !assetId || !slot) {
    throw new Error('projectId/assetId/slot are required');
  }
  if (Number.isNaN(promptVersion) || Number.isNaN(imageIndex)) {
    throw new Error('promptVersion and imageIndex must be numbers');
  }
  const parsed = parseBase64Input(body.base64);
  const mimeType = body.mimeType || parsed.mimeType || 'image/png';
  return {
    projectId,
    assetId,
    slot,
    promptVersion,
    imageIndex,
    base64: parsed.base64,
    mimeType,
  };
}

function normalizePathToAbsolute(inputPath) {
  const input = String(inputPath || '').trim();
  if (!input) throw new Error('path is required');
  if (path.isAbsolute(input) && input.startsWith(REPO_ROOT)) {
    return ensurePathInsideRoot(REPO_ROOT, input);
  }
  if (input.startsWith('/')) {
    return ensurePathInsideRoot(REPO_ROOT, path.join(REPO_ROOT, input.replace(/^\/+/, '')));
  }
  return ensurePathInsideRoot(REPO_ROOT, path.join(REPO_ROOT, input));
}

function openInFileManager(absPath) {
  return new Promise((resolve, reject) => {
    const platform = process.platform;
    const target = absPath;
    let command = '';
    let args = [];
    if (platform === 'darwin') {
      command = 'open';
      args = ['-R', target];
    } else if (platform === 'win32') {
      command = 'explorer';
      args = ['/select,', target];
    } else {
      command = 'xdg-open';
      args = [path.dirname(target)];
    }
    const child = spawn(command, args, { stdio: 'ignore' });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) {
        resolve(true);
      } else {
        reject(new Error(`open command exited with code ${code}`));
      }
    });
  });
}

function deepClone(value) {
  return JSON.parse(JSON.stringify(value));
}

async function writeJson(absPath, value) {
  await fs.mkdir(path.dirname(absPath), { recursive: true });
  await fs.writeFile(absPath, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

async function syncContentToCanonicalPaths(projectId, content) {
  const targetRoot = ensurePathInsideRoot(PGC_ROOT, path.join(PGC_ROOT, projectId));
  const bundlePath = path.join(targetRoot, 'bundles', 'v1', 'bundle.json');
  await writeJson(bundlePath, content.bundle || {});

  const themesDir = path.join(targetRoot, 'themes');
  await fs.mkdir(themesDir, { recursive: true });
  const themes = content.themes && typeof content.themes === 'object' ? content.themes : {};
  await Promise.all(
    Object.entries(themes).map(([themeId, themePack]) => {
      const fileName = `${sanitizeSegment(themeId)}.json`;
      return writeJson(path.join(themesDir, fileName), themePack);
    })
  );

  const economyDir = path.join(targetRoot, 'economy');
  await writeJson(path.join(economyDir, 'shop.json'), Array.isArray(content.shopItems) ? content.shopItems : []);
  await writeJson(path.join(economyDir, 'relics.json'), Array.isArray(content.relics) ? content.relics : []);
}

function sanitizeAssetMapsForManifest(assetMaps) {
  if (!Array.isArray(assetMaps)) return [];
  return assetMaps.map((entry) => {
    if (!entry || typeof entry !== 'object') return null;
    const safe = { ...entry };
    const originalGeneratedBase64 = safe.imageBase64;
    const originalFinalBase64 = safe.finalBase64;
    const originalLocalBase64 = safe.localBase64;
    delete safe.imageBase64;
    delete safe.finalBase64;
    delete safe.localBase64;

    if (typeof safe.finalAbsolutePath === 'string' && safe.finalAbsolutePath.startsWith(REPO_ROOT)) {
      safe.finalPath = toRepoRelativeWebPath(safe.finalAbsolutePath);
    }
    if (typeof safe.generatedAbsolutePath === 'string' && safe.generatedAbsolutePath.startsWith(REPO_ROOT)) {
      safe.generatedPath = toRepoRelativeWebPath(safe.generatedAbsolutePath);
    }
    if (safe.source === 'generated' && !safe.generatedPath && typeof originalGeneratedBase64 === 'string') {
      safe.imageBase64 = originalGeneratedBase64;
    }
    if (safe.source === 'final' && !safe.finalPath && typeof originalFinalBase64 === 'string') {
      safe.finalBase64 = originalFinalBase64;
    }
    if (safe.source === 'local' && !safe.localPath && typeof originalLocalBase64 === 'string') {
      safe.localBase64 = originalLocalBase64;
    }
    return safe;
  }).filter(Boolean);
}

app.get('/healthz', (_req, res) => {
  res.json({
    ok: true,
    service: 'admin-api',
    repoRoot: REPO_ROOT,
    assetRoot: ASSET_ROOT,
    snapshotRoot: SNAPSHOT_ROOT,
    now: Date.now(),
  });
});

app.post('/api/assets/save-original', async (req, res) => {
  try {
    const payload = normalizeAssetPayload(req.body || {});
    const ext = mimeToExt(payload.mimeType);
    const fileName = `v${payload.promptVersion}.${payload.imageIndex}.${ext}`;
    const absPath = ensurePathInsideRoot(
      ASSET_ROOT,
      path.join(ASSET_ROOT, payload.projectId, 'originals', payload.assetId, payload.slot, fileName)
    );
    const bytes = await writeBase64Image({ absPath, base64: payload.base64 });
    res.json({
      ok: true,
      bytes,
      mimeType: payload.mimeType,
      absolutePath: absPath,
      relativePath: toRepoRelativeWebPath(absPath),
    });
  } catch (error) {
    res.status(400).json({ ok: false, error: error instanceof Error ? error.message : String(error) });
  }
});

app.post('/api/assets/save-final', async (req, res) => {
  try {
    const payload = normalizeAssetPayload(req.body || {});
    const ext = mimeToExt(payload.mimeType);
    const fileName = `${payload.slot}_final_v${payload.promptVersion}.${payload.imageIndex}.${ext}`;
    const absPath = ensurePathInsideRoot(
      ASSET_ROOT,
      path.join(ASSET_ROOT, payload.projectId, 'final', payload.assetId, fileName)
    );
    const bytes = await writeBase64Image({ absPath, base64: payload.base64 });
    res.json({
      ok: true,
      bytes,
      mimeType: payload.mimeType,
      absolutePath: absPath,
      relativePath: toRepoRelativeWebPath(absPath),
      width: Number(req.body.width) || null,
      height: Number(req.body.height) || null,
    });
  } catch (error) {
    res.status(400).json({ ok: false, error: error instanceof Error ? error.message : String(error) });
  }
});

app.post('/api/fs/reveal', async (req, res) => {
  try {
    const absPath = normalizePathToAbsolute(req.body?.path);
    await openInFileManager(absPath);
    res.json({ ok: true, absolutePath: absPath });
  } catch (error) {
    res.status(400).json({ ok: false, error: error instanceof Error ? error.message : String(error) });
  }
});

app.post('/api/snapshots/publish', async (req, res) => {
  try {
    const projectId = sanitizeSegment(req.body?.projectId);
    const projectTitle = String(req.body?.projectTitle || projectId).trim();
    const content = req.body?.content;
    const gateReport = req.body?.gateReport;
    const modelSettings = req.body?.modelSettings;
    const assetMaps = Array.isArray(req.body?.assetMaps) ? req.body.assetMaps : [];
    const syncCanonicalSources = req.body?.syncCanonicalSources !== false;
    const requestedSnapshotId = sanitizeSegment(req.body?.snapshotId);

    if (!projectId) throw new Error('projectId is required');
    if (!content || typeof content !== 'object') throw new Error('content is required');
    if (!gateReport || typeof gateReport !== 'object') throw new Error('gateReport is required');

    const snapshotId = requestedSnapshotId || `pub_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const snapshotDir = ensurePathInsideRoot(
      SNAPSHOT_ROOT,
      path.join(SNAPSHOT_ROOT, projectId, 'snapshots', snapshotId)
    );

    const manifest = {
      schemaVersion: '1.0',
      snapshotId,
      projectId,
      projectTitle,
      createdAt: Date.now(),
      gateReport: deepClone(gateReport),
      modelSettings: modelSettings ? deepClone(modelSettings) : null,
      content: deepClone(content),
      assetMaps: sanitizeAssetMapsForManifest(assetMaps),
      source: {
        canonical: `/content/pgc/${projectId}`,
      },
    };

    await writeJson(path.join(snapshotDir, 'manifest.json'), manifest);

    const currentPointer = {
      schemaVersion: '1.0',
      projectId,
      snapshotId,
      updatedAt: Date.now(),
      manifestPath: `/content/projects/${projectId}/snapshots/${snapshotId}/manifest.json`,
    };
    const pointerPath = ensurePathInsideRoot(
      SNAPSHOT_ROOT,
      path.join(SNAPSHOT_ROOT, projectId, 'snapshot.current.json')
    );
    await writeJson(pointerPath, currentPointer);

    if (syncCanonicalSources) {
      await syncContentToCanonicalPaths(projectId, content);
    }

    res.json({
      ok: true,
      snapshotId,
      snapshotDir,
      manifestPath: toRepoRelativeWebPath(path.join(snapshotDir, 'manifest.json')),
      pointerPath: toRepoRelativeWebPath(pointerPath),
      canonicalSynced: syncCanonicalSources,
      canonicalRoot: `/content/pgc/${projectId}`,
    });
  } catch (error) {
    res.status(400).json({ ok: false, error: error instanceof Error ? error.message : String(error) });
  }
});

app.get('/api/snapshots/list', async (req, res) => {
  try {
    const projectId = sanitizeSegment(req.query?.projectId);
    if (!projectId) throw new Error('projectId is required');
    const projectRoot = ensurePathInsideRoot(SNAPSHOT_ROOT, path.join(SNAPSHOT_ROOT, projectId));
    const snapshotsRoot = path.join(projectRoot, 'snapshots');
    const pointerPath = path.join(projectRoot, 'snapshot.current.json');

    let currentSnapshotId = null;
    try {
      const pointerRaw = await fs.readFile(pointerPath, 'utf8');
      const pointer = JSON.parse(pointerRaw);
      currentSnapshotId = typeof pointer?.snapshotId === 'string' ? pointer.snapshotId : null;
    } catch {
      currentSnapshotId = null;
    }

    let snapshotDirs = [];
    try {
      const entries = await fs.readdir(snapshotsRoot, { withFileTypes: true });
      snapshotDirs = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
    } catch {
      snapshotDirs = [];
    }

    const snapshots = [];
    for (const snapshotId of snapshotDirs) {
      const manifestPath = path.join(snapshotsRoot, snapshotId, 'manifest.json');
      try {
        const raw = await fs.readFile(manifestPath, 'utf8');
        const manifest = JSON.parse(raw);
        snapshots.push({
          snapshotId,
          createdAt: Number(manifest?.createdAt) || 0,
          manifestPath: toRepoRelativeWebPath(manifestPath),
        });
      } catch {
        snapshots.push({
          snapshotId,
          createdAt: 0,
          manifestPath: toRepoRelativeWebPath(manifestPath),
        });
      }
    }

    snapshots.sort((a, b) => b.createdAt - a.createdAt);
    res.json({
      ok: true,
      projectId,
      currentSnapshotId,
      pointerPath: toRepoRelativeWebPath(pointerPath),
      snapshots,
    });
  } catch (error) {
    res.status(400).json({ ok: false, error: error instanceof Error ? error.message : String(error) });
  }
});

app.post('/api/snapshots/set-current', async (req, res) => {
  try {
    const projectId = sanitizeSegment(req.body?.projectId);
    const snapshotId = sanitizeSegment(req.body?.snapshotId);
    if (!projectId || !snapshotId) throw new Error('projectId and snapshotId are required');

    const manifestPath = ensurePathInsideRoot(
      SNAPSHOT_ROOT,
      path.join(SNAPSHOT_ROOT, projectId, 'snapshots', snapshotId, 'manifest.json')
    );
    await fs.access(manifestPath);

    const pointerPath = ensurePathInsideRoot(
      SNAPSHOT_ROOT,
      path.join(SNAPSHOT_ROOT, projectId, 'snapshot.current.json')
    );
    const pointer = {
      schemaVersion: '1.0',
      projectId,
      snapshotId,
      updatedAt: Date.now(),
      manifestPath: `/content/projects/${projectId}/snapshots/${snapshotId}/manifest.json`,
    };
    await writeJson(pointerPath, pointer);

    res.json({
      ok: true,
      projectId,
      snapshotId,
      pointerPath: toRepoRelativeWebPath(pointerPath),
    });
  } catch (error) {
    res.status(400).json({ ok: false, error: error instanceof Error ? error.message : String(error) });
  }
});

app.post('/api/snapshots/rollback-canonical', async (req, res) => {
  try {
    const projectId = sanitizeSegment(req.body?.projectId);
    if (!projectId) throw new Error('projectId is required');
    const pointerPath = ensurePathInsideRoot(
      SNAPSHOT_ROOT,
      path.join(SNAPSHOT_ROOT, projectId, 'snapshot.current.json')
    );
    await fs.rm(pointerPath, { force: true });
    res.json({
      ok: true,
      projectId,
      canonicalActive: true,
      pointerPath: toRepoRelativeWebPath(pointerPath),
    });
  } catch (error) {
    res.status(400).json({ ok: false, error: error instanceof Error ? error.message : String(error) });
  }
});

app.listen(PORT, HOST, () => {
  console.log(`[admin-api] listening on http://${HOST}:${PORT}`);
  console.log(`[admin-api] repo root: ${REPO_ROOT}`);
});
