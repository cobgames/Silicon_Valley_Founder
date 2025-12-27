export type VisibilityLevel = 'L0' | 'L1' | 'L2';

export interface ArtifactSeries {
  id: string;
  ownerUserId: string;
  title: string;
  tags: string[];
  createdAt: number;
  updatedAt: number;
}

export interface ArtifactDraft {
  id: string;
  seriesId: string;
  ownerUserId: string;
  title: string;
  description?: string;
  bundle: unknown;
  createdAt: number;
  updatedAt: number;
}

export interface ArtifactRelease {
  id: string;
  artifactId: string;
  version: number;
  visibility: VisibilityLevel;
  bundle: unknown;
  createdAt: number;
}

export type InteractionType = 'sticker_gift' | 'like' | 'save';

export interface ArtifactInteraction {
  id: string;
  actorUserId: string;
  artifactId: string;
  releaseId: string;
  type: InteractionType;
  payload?: Record<string, unknown>;
  createdAt: number;
}

