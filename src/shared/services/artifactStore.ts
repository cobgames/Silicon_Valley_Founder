import type {
  ArtifactDraft,
  ArtifactInteraction,
  ArtifactRelease,
  ArtifactSeries,
  VisibilityLevel,
} from '@domain/artifacts/artifactTypes';

const KEY = 'sanctuary_artifacts_v1';

interface ArtifactStoreState {
  series: Record<string, ArtifactSeries>;
  drafts: Record<string, ArtifactDraft>;
  releases: Record<string, ArtifactRelease>;
  interactions: Record<string, ArtifactInteraction>;
  latestReleaseByArtifact: Record<string, string>;
}

const defaultState = (): ArtifactStoreState => ({
  series: {},
  drafts: {},
  releases: {},
  interactions: {},
  latestReleaseByArtifact: {},
});

const loadState = (): ArtifactStoreState => {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw) as ArtifactStoreState;
    return { ...defaultState(), ...parsed };
  } catch {
    return defaultState();
  }
};

const saveState = (state: ArtifactStoreState) => {
  localStorage.setItem(KEY, JSON.stringify(state));
};

const newId = () => `id_${Math.random().toString(36).slice(2)}_${Date.now()}`;

export const createSeries = (
  ownerUserId: string,
  title: string,
  tags: string[] = [],
): ArtifactSeries => {
  const now = Date.now();
  const series: ArtifactSeries = {
    id: newId(),
    ownerUserId,
    title,
    tags,
    createdAt: now,
    updatedAt: now,
  };

  const state = loadState();
  state.series[series.id] = series;
  saveState(state);
  return series;
};

export const upsertDraft = (
  ownerUserId: string,
  seriesId: string,
  draft: Omit<ArtifactDraft, 'ownerUserId' | 'seriesId' | 'updatedAt'> & { id?: string },
): ArtifactDraft => {
  const now = Date.now();
  const id = draft.id ?? newId();
  const existing = loadState().drafts[id];
  const createdAt = existing?.createdAt ?? now;

  const next: ArtifactDraft = {
    id,
    seriesId,
    ownerUserId,
    title: draft.title,
    description: draft.description,
    bundle: draft.bundle,
    createdAt,
    updatedAt: now,
  };

  const state = loadState();
  state.drafts[id] = next;
  saveState(state);
  return next;
};

export const publishRelease = (
  ownerUserId: string,
  artifactId: string,
  visibility: VisibilityLevel,
  bundle: unknown,
): ArtifactRelease => {
  const state = loadState();
  const draft = state.drafts[artifactId];
  if (!draft || draft.ownerUserId !== ownerUserId) {
    throw new Error('Draft not found or permission denied');
  }

  const previousReleaseId = state.latestReleaseByArtifact[artifactId];
  const previousRelease = previousReleaseId ? state.releases[previousReleaseId] : undefined;
  const nextVersion = (previousRelease?.version ?? 0) + 1;

  const release: ArtifactRelease = {
    id: newId(),
    artifactId,
    version: nextVersion,
    visibility,
    bundle,
    createdAt: Date.now(),
  };

  state.releases[release.id] = release;
  state.latestReleaseByArtifact[artifactId] = release.id;
  saveState(state);
  return release;
};

export const recordInteraction = (
  actorUserId: string,
  artifactId: string,
  releaseId: string,
  type: ArtifactInteraction['type'],
  payload?: Record<string, unknown>,
): ArtifactInteraction => {
  const state = loadState();
  const release = state.releases[releaseId];
  if (!release || release.artifactId !== artifactId) {
    throw new Error('Release not found for artifact');
  }

  const interaction: ArtifactInteraction = {
    id: newId(),
    actorUserId,
    artifactId,
    releaseId,
    type,
    payload,
    createdAt: Date.now(),
  };

  state.interactions[interaction.id] = interaction;
  saveState(state);
  return interaction;
};

export const getLatestRelease = (artifactId: string): ArtifactRelease | null => {
  const state = loadState();
  const id = state.latestReleaseByArtifact[artifactId];
  if (!id) return null;
  return state.releases[id] ?? null;
};
