import { generationHistory } from '@shared/services/ai/storage/GenerationHistory';
import { fetchProjectBillingSummary, type BillingStatus } from './billingService';

type GenerationStage = 'prompt' | 'image';
type GenerationStatus = 'success' | 'error';

interface GenerationMetricEvent {
  id: string;
  projectId: string;
  stage: GenerationStage;
  status: GenerationStatus;
  model: string;
  startedAt: number;
  endedAt: number;
  latencyMs: number;
}

export interface ProjectMetricsSummary {
  totalRuns: number;
  successRate: number;
  failureRate: number;
  averageLatencyMs: number;
  p95LatencyMs: number;
  totalCost: number | null;
  currency: string;
  billingSource: string;
  billingStatus: BillingStatus;
  billingErrorMessage?: string;
  totalGenerations: number;
}

const METRICS_STORAGE_KEY = 'admin_generation_metrics_v1';
const MAX_EVENTS = 1000;

function canUseLocalStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function loadEvents(): GenerationMetricEvent[] {
  if (!canUseLocalStorage()) return [];
  try {
    const raw = window.localStorage.getItem(METRICS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as GenerationMetricEvent[];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.warn('[AdminMetrics] Failed to load metrics:', error);
    return [];
  }
}

function saveEvents(events: GenerationMetricEvent[]): void {
  if (!canUseLocalStorage()) return;
  try {
    window.localStorage.setItem(METRICS_STORAGE_KEY, JSON.stringify(events));
  } catch (error) {
    console.warn('[AdminMetrics] Failed to save metrics:', error);
  }
}

export function recordGenerationMetric(event: Omit<GenerationMetricEvent, 'id'>): void {
  const entry: GenerationMetricEvent = {
    ...event,
    id: `metric_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
  };
  const events = loadEvents();
  const next = [entry, ...events].slice(0, MAX_EVENTS);
  saveEvents(next);
}

function computePercentile(values: number[], percentile: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(
    sorted.length - 1,
    Math.max(0, Math.ceil((percentile / 100) * sorted.length) - 1),
  );
  return sorted[idx];
}

export async function getProjectMetricsSummary(projectId: string): Promise<ProjectMetricsSummary> {
  const events = loadEvents().filter((item) => item.projectId === projectId);
  const totalRuns = events.length;
  const successCount = events.filter((item) => item.status === 'success').length;
  const failureCount = totalRuns - successCount;
  const latencies = events.map((item) => item.latencyMs).filter((num) => Number.isFinite(num));
  const averageLatencyMs =
    latencies.length > 0
      ? Math.round(latencies.reduce((sum, n) => sum + n, 0) / latencies.length)
      : 0;
  const p95LatencyMs = Math.round(computePercentile(latencies, 95));

  const [projectStats, billing] = await Promise.all([
    generationHistory.getProjectStats(projectId),
    fetchProjectBillingSummary(projectId),
  ]);

  return {
    totalRuns,
    successRate: totalRuns > 0 ? successCount / totalRuns : 0,
    failureRate: totalRuns > 0 ? failureCount / totalRuns : 0,
    averageLatencyMs,
    p95LatencyMs,
    totalCost: billing.totalCost,
    currency: billing.currency,
    billingSource: billing.source,
    billingStatus: billing.status,
    billingErrorMessage: billing.errorMessage,
    totalGenerations: Number(projectStats.totalGenerations || 0),
  };
}
