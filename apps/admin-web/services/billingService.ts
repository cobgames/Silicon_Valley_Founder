export type BillingStatus = 'live' | 'unconfigured' | 'error';

export interface BillingSummary {
  projectId: string;
  totalCost: number | null;
  currency: string;
  source: string;
  status: BillingStatus;
  lastSyncedAt?: number;
  errorMessage?: string;
}

interface BillingApiResponse {
  projectId?: string;
  totalCost?: number;
  total_cost?: number;
  currency?: string;
  source?: string;
  lastSyncedAt?: number;
  last_synced_at?: number;
}

function envValue(key: string): string | undefined {
  if (typeof import.meta !== 'undefined' && import.meta.env) {
    return import.meta.env[key] as string | undefined;
  }
  return undefined;
}

function normalizeBaseUrl(url: string): string {
  return url.endsWith('/') ? url.slice(0, -1) : url;
}

function parseNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim()) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export async function fetchProjectBillingSummary(projectId: string): Promise<BillingSummary> {
  const baseUrl = envValue('VITE_BILLING_API_BASE_URL');
  const apiKey = envValue('VITE_BILLING_API_KEY');

  if (!baseUrl) {
    return {
      projectId,
      totalCost: null,
      currency: 'USD',
      source: 'not-configured',
      status: 'unconfigured',
      errorMessage: '未配置 VITE_BILLING_API_BASE_URL',
    };
  }

  const url = `${normalizeBaseUrl(baseUrl)}/projects/${encodeURIComponent(projectId)}/summary`;

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
      },
    });

    if (!response.ok) {
      return {
        projectId,
        totalCost: null,
        currency: 'USD',
        source: 'billing-api',
        status: 'error',
        errorMessage: `账单 API 返回 ${response.status}`,
      };
    }

    const payload = (await response.json()) as BillingApiResponse;
    const totalCost = parseNumber(payload.totalCost ?? payload.total_cost);

    return {
      projectId: payload.projectId || projectId,
      totalCost,
      currency: payload.currency || 'USD',
      source: payload.source || 'billing-api',
      status: 'live',
      lastSyncedAt: payload.lastSyncedAt ?? payload.last_synced_at,
    };
  } catch (error) {
    return {
      projectId,
      totalCost: null,
      currency: 'USD',
      source: 'billing-api',
      status: 'error',
      errorMessage: error instanceof Error ? error.message : String(error),
    };
  }
}

