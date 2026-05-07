#!/usr/bin/env node
/**
 * Restore the MinIO volume from a snapshot tarball under
 * `ops/backups/minio-volume-backups/`.
 *
 * Picks the lexicographically-latest `minio-volume-*.tgz` unless overridden
 * by `--file <path>` or `MINIO_BACKUP_FILE` env. Briefly stops the
 * `sanctuary_cn_minio` container, wipes the volume contents, untars the
 * snapshot, then restarts MinIO.
 *
 * Cross-platform: works in PowerShell, cmd, bash. Only requires Docker.
 */

import { existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { REPO_ROOT, capture, requireDockerRunning, run, sleep } from '../lib.mjs';

const BACKUP_DIR = path.join(REPO_ROOT, 'ops/backups/minio-volume-backups');
const VOLUME_NAME = 'sanctuary-cn-local_sanctuary_minio_data';
const CONTAINER_NAME = 'sanctuary_cn_minio';
const BUCKET_NAME = 'sanctuary-dev';

function pickBackupFile() {
  const cliArgIndex = process.argv.indexOf('--file');
  if (cliArgIndex >= 0 && process.argv[cliArgIndex + 1]) {
    return path.resolve(process.argv[cliArgIndex + 1]);
  }
  if (process.env.MINIO_BACKUP_FILE) {
    return path.resolve(process.env.MINIO_BACKUP_FILE);
  }
  if (!existsSync(BACKUP_DIR)) {
    throw new Error(`backup dir not found: ${BACKUP_DIR}`);
  }
  const candidates = readdirSync(BACKUP_DIR)
    .filter((name) => /^minio-volume-.*\.tgz$/.test(name))
    .sort()
    .reverse();
  if (candidates.length === 0) {
    throw new Error(`no minio-volume-*.tgz under ${BACKUP_DIR}`);
  }
  return path.join(BACKUP_DIR, candidates[0]);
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
  // `docker stop` is a no-op if the container isn't running, but emits
  // an error for unknown containers. Probe first.
  const probe = capture('docker', ['inspect', '-f', '{{.State.Status}}', CONTAINER_NAME]);
  if (probe.status !== 0) {
    console.log(`[restore] ${CONTAINER_NAME} doesn't exist yet, nothing to stop`);
    return false;
  }
  if (probe.stdout.trim() === 'running') {
    console.log(`[restore] stopping ${CONTAINER_NAME}…`);
    run('docker', ['stop', CONTAINER_NAME]);
    return true;
  }
  console.log(`[restore] ${CONTAINER_NAME} is ${probe.stdout.trim()}, skip stop`);
  return false;
}

function startContainer() {
  console.log(`[restore] starting ${CONTAINER_NAME}…`);
  run('docker', ['start', CONTAINER_NAME]);
}

/**
 * Run an alpine helper container that wipes the MinIO volume and untars the
 * backup into it. Mounts the volume at /data and the backup file at /backup.
 */
function extractIntoVolume(backupFile) {
  console.log(`[restore] wiping volume and extracting ${path.basename(backupFile)}…`);
  run('docker', [
    'run',
    '--rm',
    '-v',
    `${VOLUME_NAME}:/data`,
    '-v',
    `${backupFile}:/backup.tgz:ro`,
    'alpine:latest',
    'sh',
    '-c',
    // Remove dotfiles too (.minio.sys). The `find` form is portable across
    // alpine's busybox sh and avoids glob-expansion gotchas.
    'find /data -mindepth 1 -delete && tar -xzf /backup.tgz -C /data && echo "[restore] extract done"',
  ]);
}

function verifyBucket() {
  console.log(`[restore] verifying bucket "${BUCKET_NAME}"…`);
  // Wait briefly for MinIO to come back online.
  for (let i = 0; i < 15; i += 1) {
    const probe = capture('docker', [
      'inspect',
      '-f',
      '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}',
      CONTAINER_NAME,
    ]);
    const state = probe.stdout.trim();
    if (state === 'healthy' || state === 'running') break;
    if (i === 14) {
      throw new Error(`[restore] ${CONTAINER_NAME} did not return to healthy/running`);
    }
    return sleep(2000).then(verifyBucket);
  }

  // Use mc inside a one-shot container on the same network to count objects.
  const result = capture('docker', [
    'run',
    '--rm',
    '--network',
    'sanctuary-cn-local_default',
    '--entrypoint',
    'sh',
    'minio/mc:latest',
    '-c',
    `mc alias set local http://minio:9000 minioadmin minioadmin >/dev/null && mc find local/${BUCKET_NAME} 2>/dev/null | wc -l`,
  ]);
  const count = Number.parseInt(result.stdout.trim(), 10) || 0;
  console.log(`[restore] bucket "${BUCKET_NAME}" now has ${count} entries`);
  if (count === 0) {
    console.warn(
      `[restore] WARN: bucket appears empty. The snapshot may use a different bucket name; check tar -tzf <file> | head.`,
    );
  }
  return count;
}

// ---------------------------------------------------------------------------
// main
// ---------------------------------------------------------------------------

requireDockerRunning();

const backupFile = pickBackupFile();
if (!existsSync(backupFile)) {
  console.error(`[restore] backup file not found: ${backupFile}`);
  process.exit(1);
}
const sizeMB = (statSync(backupFile).size / (1024 * 1024)).toFixed(1);
console.log(`[restore] using snapshot: ${path.basename(backupFile)} (${sizeMB} MB)`);

ensureVolumeExists();

const wasRunning = stopContainer();
try {
  extractIntoVolume(backupFile);
} finally {
  if (wasRunning) startContainer();
}

await verifyBucket();

console.log(`[restore] done. Refresh your browser to see restored images.`);
