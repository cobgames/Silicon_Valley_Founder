/**
 * Asset storage management
 * Handles file system operations for generated assets
 */

import type {
  AssetType,
  AssetPath,
  AssetMetadata,
  GenerationStage,
  ImageFormat,
} from './types';
import { StorageError, FileWriteError } from '../infrastructure/errors';

// ============================================================================
// Path Generation
// ============================================================================

/**
 * Generate asset path following naming convention:
 * {projectId}_{assetType}_{assetId}_{stage}_{timestamp}.{ext}
 */
export function generateAssetPath(
  projectId: string,
  assetType: AssetType,
  assetId: string,
  stage: GenerationStage,
  timestamp: number,
  format: ImageFormat
): string {
  const filename = `${projectId}_${assetType}_${assetId}_${stage}_${timestamp}.${format}`;
  return `Assets/generated/${projectId}/${assetType}s/${assetId}/${stage}/${filename}`;
}

/**
 * Generate metadata path for a generation
 */
export function generateMetadataPath(
  projectId: string,
  assetType: AssetType,
  assetId: string,
  timestamp: number
): string {
  const filename = `${projectId}_${assetType}_${assetId}_${timestamp}.json`;
  return `Assets/generated/${projectId}/${assetType}s/${assetId}/metadata/${filename}`;
}

/**
 * Parse asset path to extract components
 */
export function parseAssetPath(path: string): AssetPath | null {
  const filename = path.split('/').pop();
  if (!filename) return null;

  const match = filename.match(
    /^([^_]+)_([^_]+)_([^_]+)_([^_]+)_(\d+)\.(png|webp|jpg)$/
  );

  if (!match) return null;

  const [, projectId, assetType, assetId, stage, timestamp, format] = match;

  return {
    projectId,
    assetType: assetType as AssetType,
    assetId,
    stage: stage as GenerationStage,
    timestamp: parseInt(timestamp),
    format: format as ImageFormat,
  };
}

// ============================================================================
// Storage Operations
// ============================================================================

export class AssetStore {
  private basePath: string;

  constructor(basePath: string = 'Assets/generated') {
    this.basePath = basePath;
  }

  /**
   * Save asset to storage
   */
  async saveAsset(
    projectId: string,
    assetType: AssetType,
    assetId: string,
    stage: GenerationStage,
    format: ImageFormat,
    data: Blob | string
  ): Promise<string> {
    const timestamp = Date.now();
    const path = generateAssetPath(
      projectId,
      assetType,
      assetId,
      stage,
      timestamp,
      format
    );

    try {
      // In browser environment, we'll use IndexedDB or similar
      // For now, return the path that would be used
      // TODO: Implement actual file storage (IndexedDB for browser, fs for Node)

      console.log(`[AssetStore] Would save asset to: ${path}`);
      return path;
    } catch (error) {
      throw new FileWriteError(path, error as Error);
    }
  }

  /**
   * Save metadata for a generation
   */
  async saveMetadata(
    projectId: string,
    assetType: AssetType,
    assetId: string,
    metadata: any
  ): Promise<string> {
    const timestamp = Date.now();
    const path = generateMetadataPath(projectId, assetType, assetId, timestamp);

    try {
      // TODO: Implement actual metadata storage
      console.log(`[AssetStore] Would save metadata to: ${path}`);
      return path;
    } catch (error) {
      throw new FileWriteError(path, error as Error);
    }
  }

  /**
   * Load asset from storage
   */
  async loadAsset(path: string): Promise<Blob> {
    try {
      // TODO: Implement actual file loading
      throw new Error('Not implemented');
    } catch (error) {
      throw new StorageError(`Failed to load asset: ${path}`, error as Error);
    }
  }

  /**
   * Load metadata from storage
   */
  async loadMetadata(path: string): Promise<any> {
    try {
      // TODO: Implement actual metadata loading
      throw new Error('Not implemented');
    } catch (error) {
      throw new StorageError(`Failed to load metadata: ${path}`, error as Error);
    }
  }

  /**
   * List all assets for a given asset ID
   */
  async listAssets(
    projectId: string,
    assetType: AssetType,
    assetId: string
  ): Promise<AssetMetadata[]> {
    try {
      // TODO: Implement asset listing
      return [];
    } catch (error) {
      throw new StorageError(
        `Failed to list assets for ${projectId}/${assetType}/${assetId}`,
        error as Error
      );
    }
  }

  /**
   * Delete old assets based on retention policy
   */
  async cleanup(retentionDays: number): Promise<number> {
    const cutoffTime = Date.now() - retentionDays * 24 * 60 * 60 * 1000;
    let deletedCount = 0;

    try {
      // TODO: Implement cleanup logic
      console.log(`[AssetStore] Would cleanup assets older than ${retentionDays} days`);
      return deletedCount;
    } catch (error) {
      throw new StorageError('Failed to cleanup old assets', error as Error);
    }
  }
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Convert base64 to Blob
 */
export function base64ToBlob(base64: string, mimeType: string = 'image/png'): Blob {
  const byteString = atob(base64);
  const ab = new ArrayBuffer(byteString.length);
  const ia = new Uint8Array(ab);

  for (let i = 0; i < byteString.length; i++) {
    ia[i] = byteString.charCodeAt(i);
  }

  return new Blob([ab], { type: mimeType });
}

/**
 * Download image from URL to Blob
 */
export async function downloadImage(url: string): Promise<Blob> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new StorageError(`Failed to download image from ${url}`);
  }
  return response.blob();
}

/**
 * Get MIME type from format
 */
export function getMimeType(format: ImageFormat): string {
  const mimeTypes: Record<ImageFormat, string> = {
    png: 'image/png',
    webp: 'image/webp',
    jpg: 'image/jpeg',
  };
  return mimeTypes[format];
}
