/**
 * Generation history management
 * Tracks and queries generation records
 */

import type {
  GenerationRecord,
  GenerationQuery,
  GenerationHistoryResult,
} from './types';
import { StorageError } from '../infrastructure/errors';

// ============================================================================
// In-Memory Storage (TODO: Replace with IndexedDB)
// ============================================================================

const generationRecords = new Map<string, GenerationRecord>();
const projectIndex = new Map<string, Set<string>>();
const assetIndex = new Map<string, Set<string>>();
const HISTORY_STORAGE_KEY = 'ai_generation_history_v1';
let storageInitialized = false;

function canUseLocalStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function rebuildIndexes(): void {
  projectIndex.clear();
  assetIndex.clear();
  for (const record of generationRecords.values()) {
    if (!projectIndex.has(record.projectId)) {
      projectIndex.set(record.projectId, new Set());
    }
    projectIndex.get(record.projectId)!.add(record.id);

    const assetKey = `${record.projectId}:${record.assetType}:${record.assetId}`;
    if (!assetIndex.has(assetKey)) {
      assetIndex.set(assetKey, new Set());
    }
    assetIndex.get(assetKey)!.add(record.id);
  }
}

function persistHistoryToLocalStorage(): void {
  if (!canUseLocalStorage()) return;
  try {
    const records = Array.from(generationRecords.values());
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(records));
  } catch (error) {
    console.warn('[GenerationHistory] Failed to persist history:', error);
  }
}

function loadHistoryFromLocalStorage(): void {
  if (storageInitialized || !canUseLocalStorage()) return;
  storageInitialized = true;
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return;
    const records = JSON.parse(raw) as GenerationRecord[];
    generationRecords.clear();
    for (const record of records) {
      if (!record?.id) continue;
      generationRecords.set(record.id, record);
    }
    rebuildIndexes();
  } catch (error) {
    console.warn('[GenerationHistory] Failed to load persisted history:', error);
  }
}

// ============================================================================
// Generation History Operations
// ============================================================================

export class GenerationHistory {
  /**
   * Save a generation record
   */
  async save(record: GenerationRecord): Promise<void> {
    loadHistoryFromLocalStorage();
    try {
      generationRecords.set(record.id, record);
      rebuildIndexes();
      persistHistoryToLocalStorage();

      console.log(`[GenerationHistory] Saved record: ${record.id}`);
    } catch (error) {
      throw new StorageError(
        `Failed to save generation record: ${record.id}`,
        error as Error
      );
    }
  }

  /**
   * Get a generation record by ID
   */
  async getById(id: string): Promise<GenerationRecord | null> {
    loadHistoryFromLocalStorage();
    return generationRecords.get(id) || null;
  }

  /**
   * Query generation records
   */
  async query(query: GenerationQuery): Promise<GenerationHistoryResult> {
    loadHistoryFromLocalStorage();
    try {
      let records = Array.from(generationRecords.values());

      // Filter by project
      if (query.projectId) {
        const projectRecordIds = projectIndex.get(query.projectId);
        if (projectRecordIds) {
          records = records.filter(r => projectRecordIds.has(r.id));
        } else {
          records = [];
        }
      }

      // Filter by asset type
      if (query.assetType) {
        records = records.filter(r => r.assetType === query.assetType);
      }

      // Filter by asset ID
      if (query.assetId) {
        records = records.filter(r => r.assetId === query.assetId);
      }

      // Filter by date range
      if (query.startDate) {
        records = records.filter(
          r => r.metadata.createdAt >= query.startDate!
        );
      }
      if (query.endDate) {
        records = records.filter(
          r => r.metadata.createdAt <= query.endDate!
        );
      }

      // Filter by tags
      if (query.tags && query.tags.length > 0) {
        records = records.filter(r =>
          query.tags!.some(tag => r.metadata.tags.includes(tag))
        );
      }

      // Sort by creation date (newest first)
      records.sort((a, b) => b.metadata.createdAt - a.metadata.createdAt);

      // Apply pagination
      const total = records.length;
      const offset = query.offset || 0;
      const limit = query.limit || 50;
      const paginatedRecords = records.slice(offset, offset + limit);

      return {
        records: paginatedRecords,
        total,
        hasMore: offset + limit < total,
      };
    } catch (error) {
      throw new StorageError('Failed to query generation records', error as Error);
    }
  }

  /**
   * Get all generations for a specific asset
   */
  async getAssetHistory(
    projectId: string,
    assetType: string,
    assetId: string
  ): Promise<GenerationRecord[]> {
    const result = await this.query({
      projectId,
      assetType: assetType as any,
      assetId,
    });
    return result.records;
  }

  /**
   * Get the latest generation for an asset
   */
  async getLatestGeneration(
    projectId: string,
    assetType: string,
    assetId: string
  ): Promise<GenerationRecord | null> {
    const history = await this.getAssetHistory(projectId, assetType, assetId);
    return history[0] || null;
  }

  /**
   * Delete a generation record
   */
  async delete(id: string): Promise<boolean> {
    loadHistoryFromLocalStorage();
    const record = generationRecords.get(id);
    if (!record) return false;

    try {
      // Remove from main storage
      generationRecords.delete(id);
      rebuildIndexes();
      persistHistoryToLocalStorage();

      console.log(`[GenerationHistory] Deleted record: ${id}`);
      return true;
    } catch (error) {
      throw new StorageError(
        `Failed to delete generation record: ${id}`,
        error as Error
      );
    }
  }

  /**
   * Get statistics for a project
   */
  async getProjectStats(projectId: string): Promise<{
    totalGenerations: number;
    byAssetType: Record<string, number>;
    totalCost: number;
  }> {
    const result = await this.query({ projectId });

    const byAssetType: Record<string, number> = {};
    let totalCost = 0;

    for (const record of result.records) {
      byAssetType[record.assetType] = (byAssetType[record.assetType] || 0) + 1;
      totalCost += record.metadata.cost || 0;
    }

    return {
      totalGenerations: result.total,
      byAssetType,
      totalCost,
    };
  }

  /**
   * Clear all records (for testing)
   */
  async clear(): Promise<void> {
    loadHistoryFromLocalStorage();
    generationRecords.clear();
    projectIndex.clear();
    assetIndex.clear();
    if (canUseLocalStorage()) {
      window.localStorage.removeItem(HISTORY_STORAGE_KEY);
    }
  }
}

// ============================================================================
// Singleton Instance
// ============================================================================

export const generationHistory = new GenerationHistory();

// ============================================================================
// Convenience Functions
// ============================================================================

/**
 * Get generation history for an asset
 */
export async function getGenerationHistory(query: GenerationQuery): Promise<GenerationHistoryResult> {
  return generationHistory.query(query);
}

/**
 * Get a generation record by ID
 */
export async function getGenerationById(id: string): Promise<GenerationRecord | null> {
  return generationHistory.getById(id);
}

/**
 * Save a generation record
 */
export async function saveGenerationRecord(record: GenerationRecord): Promise<void> {
  return generationHistory.save(record);
}

/**
 * Delete a generation record
 */
export async function deleteGenerationRecord(id: string): Promise<boolean> {
  return generationHistory.delete(id);
}
