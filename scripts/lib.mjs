/**
 * Shared helpers for the cross-platform scripts under `scripts/`.
 *
 * Replaces the old POSIX-shell idioms (`set -a; source ...`, mirror fallback
 * loops, `wait_healthy`) with portable Node 20+ APIs so PowerShell, cmd.exe,
 * Git Bash and macOS/Linux shells can all invoke the scripts uniformly.
 *
 * No third-party dependencies — `child_process` + `fs` + `node:url` only.
 */

import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Absolute path to the repository root (the directory that holds `package.json`). */
export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const IS_WINDOWS = process.platform === 'win32';

/**
 * Pick the executable name for the current platform.
 * On Windows, `npm`/`npx`/`pnpm`/`yarn` are shipped as `.cmd` shims; passing
 * the bare name to `spawn` without `shell: true` fails. `docker` ships as
 * `docker.exe` on PATH and works as-is.
 */
const CMD_SHIM_NAMES = new Set(['npm', 'npx', 'pnpm', 'yarn']);

function resolveExecutable(name) {
  if (!IS_WINDOWS) return name;
  return CMD_SHIM_NAMES.has(name) ? `${name}.cmd` : name;
}

/**
 * Whether to enable `shell: true` for this command on Windows.
 *
 * `.cmd`/`.bat` shims (npm.cmd) cannot be invoked by Node's `spawn` directly
 * without `shell: true`. But complex args containing `{}` `<` `>` etc. (e.g.
 * Docker's `--format '{{.State.Status}}'`) get mangled by cmd.exe under
 * `shell: true`. So we narrowly enable it ONLY for `.cmd` shims, leaving
 * native `.exe` binaries (docker, curl) on the safer raw-spawn path.
 */
function needsShellOnWindows(command) {
  return IS_WINDOWS && CMD_SHIM_NAMES.has(command);
}

/**
 * Run a command synchronously, inheriting stdio so output streams to the
 * caller's terminal in real time. Throws on non-zero exit unless
 * `allowFail` is true (in which case the exit code is returned).
 */
export function run(command, args = [], options = {}) {
  const { cwd = REPO_ROOT, env = process.env, allowFail = false, label } = options;
  if (label) console.log(`[${label}] ${command} ${args.join(' ')}`);

  const result = spawnSync(resolveExecutable(command), args, {
    cwd,
    env,
    stdio: 'inherit',
    shell: needsShellOnWindows(command),
  });

  if (result.error) {
    throw result.error;
  }
  const status = result.status ?? 0;
  if (status !== 0 && !allowFail) {
    throw new Error(`${command} ${args.join(' ')} exited with status ${status}`);
  }
  return status;
}

/**
 * Run a command capturing stdout/stderr; returns `{ status, stdout, stderr }`.
 * Used for probe-style checks (e.g. `docker info`, `docker inspect`).
 */
export function capture(command, args = [], options = {}) {
  const { cwd = REPO_ROOT, env = process.env } = options;
  const result = spawnSync(resolveExecutable(command), args, {
    cwd,
    env,
    encoding: 'utf8',
    shell: needsShellOnWindows(command),
  });
  return {
    status: result.status ?? -1,
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? '',
    error: result.error,
  };
}

/**
 * Parse a KEY=VALUE env file (the same format `set -a; source file` accepts
 * for our env templates — no shell expansion, no multi-line values).
 *
 * Returns a plain object; never mutates `process.env`. Pass it to
 * `applyEnv()` if you want it merged in.
 */
export function loadEnvFile(filePath, { allowMissing = false } = {}) {
  if (!existsSync(filePath)) {
    if (allowMissing) return {};
    throw new Error(`env file not found: ${filePath}`);
  }
  const content = readFileSync(filePath, 'utf8');
  /** @type {Record<string, string>} */
  const env = {};
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq < 0) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    env[key] = value;
  }
  return env;
}

/** Merge an env map into `process.env` (existing values are overwritten). */
export function applyEnv(env) {
  for (const [k, v] of Object.entries(env)) {
    process.env[k] = String(v);
  }
}

/**
 * Resolve a primary env file path, falling back to `<file>.example` if the
 * primary doesn't exist. Mirrors the old shell behavior:
 *   if [[ ! -f "$INFRA_ENV_FILE" ]]; then INFRA_ENV_FILE="...example"; fi
 */
export function resolveEnvFileWithFallback(primaryPath, fallbackPath) {
  if (existsSync(primaryPath)) return primaryPath;
  if (existsSync(fallbackPath)) return fallbackPath;
  throw new Error(`neither env file exists: ${primaryPath} nor ${fallbackPath}`);
}

/** Sleep for `ms` milliseconds. */
export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Poll a Docker container until its healthcheck returns `healthy`, or its
 * state is `running` (for containers without a healthcheck). Throws if it
 * never reaches a good state within `retries * 2s`.
 */
export async function waitHealthy(containerName, { retries = 40, intervalMs = 2000 } = {}) {
  for (let i = 0; i < retries; i += 1) {
    const probe = capture('docker', [
      'inspect',
      '--format',
      '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}',
      containerName,
    ]);
    const status = probe.stdout.trim();
    if (status === 'healthy' || status === 'running') {
      console.log(`[infra] ${containerName} is ${status}`);
      return;
    }
    await sleep(intervalMs);
  }
  throw new Error(`[infra] ${containerName} did not become healthy in time`);
}

/**
 * Pull a Docker image, falling back to a list of mirror registries on failure.
 * Mirrors `pull_image_with_fallback` from the legacy `cn-up.sh`.
 *
 * If `INFRA_SKIP_PULL_IF_EXISTS` is true and the image already exists locally
 * (`docker image inspect`), pulling is skipped entirely.
 */
export async function pullImageWithFallback(image, mirrors, { skipIfExists = true } = {}) {
  if (skipIfExists) {
    const existing = capture('docker', ['image', 'inspect', image]);
    if (existing.status === 0) {
      console.log(`[infra] image already exists: ${image}`);
      return;
    }
  }

  console.log(`[infra] pulling image: ${image}`);
  const direct = run('docker', ['pull', image], { allowFail: true });
  if (direct === 0) return;

  const normalized = image.includes('/') ? image : `library/${image}`;
  for (const rawMirror of mirrors) {
    const mirror = rawMirror.trim();
    if (!mirror) continue;
    const mirrorImage = `${mirror}/${normalized}`;
    console.log(`[infra] fallback pull: ${mirrorImage}`);
    const status = run('docker', ['pull', mirrorImage], { allowFail: true });
    if (status === 0) {
      run('docker', ['tag', mirrorImage, image]);
      console.log(`[infra] fallback success: ${mirrorImage} -> ${image}`);
      return;
    }
  }

  throw new Error(`[infra] failed to pull image from primary and all mirrors: ${image}`);
}

/** Throw with a friendly message if the Docker daemon isn't running. */
export function requireDockerRunning() {
  const probe = capture('docker', ['info']);
  if (probe.status !== 0) {
    throw new Error('[infra] Docker daemon is not running. Please start Docker Desktop first.');
  }
}

/**
 * Build the standard `docker compose -f <file> --env-file <env> ...` arg
 * prefix used by the infra scripts. Centralized so all scripts agree.
 */
export function composeArgs({ composeFile, envFile }) {
  return ['compose', '-f', composeFile, '--env-file', envFile];
}

/** Default infra paths (compose file + dev / fallback env). */
export const INFRA_PATHS = {
  composeLocal: path.join(REPO_ROOT, 'ops/docker/compose.cn.local.yml'),
  composeSinglehost: path.join(REPO_ROOT, 'ops/docker/compose.cn.singlehost.yml'),
  infraEnv: path.join(REPO_ROOT, 'ops/env/cn.local.infra.env'),
  infraEnvExample: path.join(REPO_ROOT, 'ops/env/cn.local.infra.env.example'),
  appEnv: path.join(REPO_ROOT, 'ops/env/cn.local.app.env'),
  appEnvExample: path.join(REPO_ROOT, 'ops/env/cn.local.app.env.example'),
};
