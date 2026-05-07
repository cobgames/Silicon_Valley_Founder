#!/usr/bin/env node
/**
 * Snapshot the live MinIO volume into a `.tgz` under
 * `ops/backups/minio-volume-backups/`.
 *
 * Briefly stops the `sanctuary_cn_minio` container so the resulting tar is
 * consistent (no half-written `xl.meta` / `part.N` files), runs an alpine
 * helper to write the archive, then restarts MinIO.
 *
 * Defaults match the existing snapshot file convention:
 *   minio-volume-YYYY-MM-DD-HHMMSS.tgz   (UTC)
 *
 * Flags / env:
 *   --file <path>            override output path
 *   --keep <N>               after success, prune older snapshots leaving only
 *                            the most recent N (sorted lexicographically; the
 *                            timestamp suffix sorts the same as time)
 *   MINIO_BACKUP_FILE=...    same as --file
 *   MINIO_BACKUP_KEEP=N      same as --keep
 */

import { existsSync, mkdirSync, readdirSync, statSync, unlinkSync } from 'node:fs';
import path from 'node:path';
import { REPO_ROOT, capture, requireDockerRunning, run } from '../lib.mjs';

const BACKUP_DIR = path.join(REPO_ROOT, 'ops/backups/minio-volume-backups');
const VOLUME_NAME = 'sanctuary-cn-local_sanctuary_minio_data';
const CONTAINER_NAME = 'sanctuary_cn_minio';

function pad2(n) {
  return n.toString().padStart(2, '0');
}

/** UTC `YYYY-MM-DD-HHMMSS` — same pattern the existing snapshot uses. */
function timestampSuffix(now = new Date()) {
  return [
    now.getUTCFullYear(),
    pad2(now.getUTCMonth() + 1),
    pad2(now.getUTCDate()),
    `${pad2(now.getUTCHours())}${pad2(now.getUTCMinutes())}${pad2(now.getUTCSeconds())}`,
  ].join('-');
}

function readArg(name) {
  const idx = process.argv.indexOf(name);
  if (idx >= 0 && process.argv[idx + 1]) return process.argv[idx + 1];
  return undefined;
}

function pickOutputPath() {
  const cli = readArg('--file') ?? process.env.MINIO_BACKUP_FILE;
  if (cli) return path.resolve(cli);
  mkdirSync(BACKUP_DIR, { recursive: true });
  return path.join(BACKUP_DIR, `minio-volume-${timestampSuffix()}.tgz`);
}

function ensureVolumeExists() {
  const probe = capture('docker', ['volume', 'inspect', VOLUME_NAME]);
  if (probe.status !== 0) {
    throw new Error(
      `Docker volume "${VOLUME_NAME}" not found. ` +
        `Run \`npm run infra:cn:up\` first so compose creates the volume.`,
    );
  }
}

function stopContainer() {
  const probe = capture('docker', ['inspect', '-f', '{{.State.Status}}', CONTAINER_NAME]);
  if (probe.status !== 0) {
    console.log(`[backup] ${CONTAINER_NAME} doesn't exist yet, nothing to stop`);
    return false;
  }
  if (probe.stdout.trim() === 'running') {
    console.log(`[backup] stopping ${CONTAINER_NAME} for a consistent snapshot…`);
    run('docker', ['stop', CONTAINER_NAME]);
    return true;
  }
  return false;
}

function startContainer() {
  console.log(`[backup] starting ${CONTAINER_NAME}…`);
  run('docker', ['start', CONTAINER_NAME]);
}

function tarVolumeToHost(outputPath) {
  // Mount the MinIO volume read-only at /data, mount the *parent* of the
  // target path RW at /out, then tar /data into /out/<basename>. We mount
  // the parent (not the file itself) because the file does not exist yet.
  const outDir = path.dirname(outputPath);
  const outBasename = path.basename(outputPath);
  mkdirSync(outDir, { recursive: true });

  console.log(`[backup] writing ${outBasename}…`);
  run('docker', [
    'run',
    '--rm',
    '-v',
    `${VOLUME_NAME}:/data:ro`,
    '-v',
    `${outDir}:/out`,
    'alpine:latest',
    'sh',
    '-c',
    // tar over a directory; the resulting archive root mirrors the existing
    // backup convention (entries start with `./` then `./.minio.sys`,
    // `./<bucket>/...`).
    `cd /data && tar -czf /out/${outBasename} . && ls -la /out/${outBasename}`,
  ]);
}

function pruneOldBackups(keepCount) {
  const all = readdirSync(BACKUP_DIR)
    .filter((name) => /^minio-volume-.*\.tgz$/.test(name))
    .sort()
    .reverse(); // newest first
  if (all.length <= keepCount) return;
  const toDelete = all.slice(keepCount);
  for (const name of toDelete) {
    const p = path.join(BACKUP_DIR, name);
    unlinkSync(p);
    console.log(`[backup] pruned old snapshot: ${name}`);
  }
}

// ---------------------------------------------------------------------------
// main
// ---------------------------------------------------------------------------

requireDockerRunning();
ensureVolumeExists();

const outputPath = pickOutputPath();
if (existsSync(outputPath)) {
  console.error(`[backup] refuse to overwrite existing file: ${outputPath}`);
  process.exit(1);
}

const wasRunning = stopContainer();
try {
  tarVolumeToHost(outputPath);
} finally {
  if (wasRunning) startContainer();
}

const sizeMB = (statSync(outputPath).size / (1024 * 1024)).toFixed(1);
console.log(`[backup] wrote ${path.relative(REPO_ROOT, outputPath)} (${sizeMB} MB)`);

const keepArg = readArg('--keep') ?? process.env.MINIO_BACKUP_KEEP;
const keepCount = keepArg ? Number.parseInt(keepArg, 10) : NaN;
if (Number.isFinite(keepCount) && keepCount > 0) {
  pruneOldBackups(keepCount);
}

console.log(`[backup] done.`);
