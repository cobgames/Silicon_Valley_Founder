import type { PgcSeriesContent } from '@/core/pgcContent';
import type { PromptSlot } from '../types';
import { getImageVersions, getPromptVersions } from './adminStorage';

export type PublishGateSeverity = 'blocker' | 'warning';

export interface PublishGateIssue {
  severity: PublishGateSeverity;
  assetType: 'role' | 'card' | 'ending';
  assetId: string;
  slot: PromptSlot;
  message: string;
}

export interface PublishGateSummary {
  totalChecks: number;
  passedChecks: number;
  blockers: number;
  warnings: number;
}

export interface PublishGateReport {
  projectId: string;
  generatedAt: number;
  pass: boolean;
  summary: PublishGateSummary;
  issues: PublishGateIssue[];
}

interface SlotCheckInput {
  projectId: string;
  assetType: 'role' | 'card' | 'ending';
  assetId: string;
  slot: PromptSlot;
  prompt?: string;
  required: boolean;
}

async function checkSlot(input: SlotCheckInput): Promise<PublishGateIssue[]> {
  const issues: PublishGateIssue[] = [];
  const prompt = String(input.prompt || '').trim();

  if (!prompt) {
    if (input.required) {
      issues.push({
        severity: 'blocker',
        assetType: input.assetType,
        assetId: input.assetId,
        slot: input.slot,
        message: '缺少原始提示词，无法发布。',
      });
    } else {
      issues.push({
        severity: 'warning',
        assetType: input.assetType,
        assetId: input.assetId,
        slot: input.slot,
        message: '提示词为空，建议补齐。',
      });
    }
    return issues;
  }

  const versions = await getPromptVersions(input.projectId, input.assetId, input.slot);
  if (versions.length === 0) {
    issues.push({
      severity: 'blocker',
      assetType: input.assetType,
      assetId: input.assetId,
      slot: input.slot,
      message: '尚未生成任何提示词版本。',
    });
    return issues;
  }

  const latest = versions[versions.length - 1];
  const images = await getImageVersions(input.projectId, input.assetId, input.slot, latest.version);
  if (images.length === 0) {
    issues.push({
      severity: 'blocker',
      assetType: input.assetType,
      assetId: input.assetId,
      slot: input.slot,
      message: `提示词版本 v${latest.version} 尚未生成图片。`,
    });
  }

  return issues;
}

export async function runPublishGate(projectId: string, content: PgcSeriesContent): Promise<PublishGateReport> {
  const checks: SlotCheckInput[] = [];
  const bundle = content.bundle;

  (bundle.roles || []).forEach((role) => {
    checks.push({
      projectId,
      assetType: 'role',
      assetId: role.id,
      slot: 'avatar',
      prompt: role.avatar_prompt,
      required: true,
    });
    checks.push({
      projectId,
      assetType: 'role',
      assetId: role.id,
      slot: 'portrait',
      prompt: role.portrait_prompt,
      required: Boolean(role.portrait_prompt),
    });
    checks.push({
      projectId,
      assetType: 'role',
      assetId: role.id,
      slot: 'background',
      prompt: role.background_prompt,
      required: Boolean(role.background_prompt),
    });
  });

  bundle.cards.forEach((card) => {
    checks.push({
      projectId,
      assetType: 'card',
      assetId: card.id,
      slot: 'image',
      prompt: card.image_prompt,
      required: true,
    });
  });

  bundle.endings.forEach((ending) => {
    checks.push({
      projectId,
      assetType: 'ending',
      assetId: ending.id,
      slot: 'image',
      prompt: ending.image_prompt,
      required: true,
    });
  });

  const allIssues = (
    await Promise.all(checks.map(async (check) => checkSlot(check)))
  ).flat();

  const blockers = allIssues.filter((i) => i.severity === 'blocker').length;
  const warnings = allIssues.filter((i) => i.severity === 'warning').length;
  const totalChecks = checks.length;
  const passedChecks = totalChecks - blockers;

  return {
    projectId,
    generatedAt: Date.now(),
    pass: blockers === 0,
    summary: {
      totalChecks,
      passedChecks,
      blockers,
      warnings,
    },
    issues: allIssues,
  };
}
