// admin-api/modules/repository/types.ts — depth: src/apps/admin-api/modules/repository
//
// Repository contract shared by Postgres / Supabase / future drivers. The DB
// payload is intentionally `any` for now — the runtime_state JSONB is a
// catch-all that future schema work will narrow into per-domain tables
// (ADR-0009 §3).

export type RepositoryBackend = 'postgres' | 'supabase';

export interface RepositoryHealth {
  ok: boolean;
  backend: RepositoryBackend;
  missing?: string[];
  detail?: string;
}

/**
 * The mutator runs inside a transaction. Mutate the `db` object in place;
 * the wrapper persists the resulting state on commit.
 */
export type RepositoryMutator<T> = (db: any) => T | Promise<T>;

export interface Repository {
  readonly backend: RepositoryBackend;
  readonly ready: boolean;
  readonly missing: string[];
  init(): Promise<void>;
  /**
   * Read a snapshot of the runtime state. If a mutator is passed, this is
   * effectively the same as `write` and exists for ergonomic call sites that
   * never write but want to start a transactional read.
   */
  read<T = unknown>(mutator?: RepositoryMutator<T>): Promise<T | any>;
  /** Run `mutator` inside a transaction; commits if no error is thrown. */
  write<T>(mutator: RepositoryMutator<T>): Promise<T>;
  health(): Promise<RepositoryHealth>;
  close(): Promise<void>;
}
