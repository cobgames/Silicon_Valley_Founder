import type { PgcSeriesContent } from '@core/pgcContent';
import type { PromptSlot } from '../types';
import { getImageVersions, getPromptVersions } from './adminStorage';
import { getStudioWorkflowGateIssues, getStudioWorkflowState } from './studioWorkflow';
import { getProjectModelSettings } from './modelSettings';
import { getAssetMap } from '@core/assetMap';
import { LOCAL_PROMPT_COMPOSER_MODEL } from './localPromptComposer';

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
  expectedTextModel?: string;
  expectedImageModel?: string;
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
  if (input.expectedTextModel && latest.model && latest.model !== input.expectedTextModel) {
    issues.push({
      severity: 'blocker',
      assetType: input.assetType,
      assetId: input.assetId,
      slot: input.slot,
      message: `提示词模型不一致：当前配置 ${input.expectedTextModel}，最新版本使用 ${latest.model}。请重新生成后再发布。`,
    });
  }

  const images = await getImageVersions(input.projectId, input.assetId, input.slot, latest.version);
  if (images.length === 0) {
    issues.push({
      severity: 'blocker',
      assetType: input.assetType,
      assetId: input.assetId,
      slot: input.slot,
      message: `提示词版本 v${latest.version} 尚未生成图片。`,
    });
  } else {
    const latestImage = images[images.length - 1];
    if (
      input.expectedImageModel &&
      latestImage.model &&
      latestImage.model !== input.expectedImageModel
    ) {
      issues.push({
        severity: 'blocker',
        assetType: input.assetType,
        assetId: input.assetId,
        slot: input.slot,
        message: `图片模型不一致：当前配置 ${input.expectedImageModel}，最新图片使用 ${latestImage.model}。请重新生成后再发布。`,
      });
    }
  }

  return issues;
}

async function checkGeneratedAssetBinding(input: SlotCheckInput): Promise<PublishGateIssue[]> {
  const issues: PublishGateIssue[] = [];
  const prompt = String(input.prompt || '').trim();
  if (!prompt) return issues;

  const mapped = getAssetMap(input.projectId, input.assetId, input.slot);
  if (!mapped) {
    issues.push({
      severity: 'blocker',
      assetType: input.assetType,
      assetId: input.assetId,
      slot: input.slot,
      message: '未绑定生效素材图。请在 Assets 中使用 AI 生成图并点击 Use。',
    });
    return issues;
  }

  if (mapped.source === 'local') {
    issues.push({
      severity: 'blocker',
      assetType: input.assetType,
      assetId: input.assetId,
      slot: input.slot,
      message: '当前生效素材不是 AI 生成图。请切换为 generated 素材后再发布。',
    });
    return issues;
  }

  if (mapped.source === 'generated') {
    issues.push({
      severity: 'warning',
      assetType: input.assetType,
      assetId: input.assetId,
      slot: input.slot,
      message: '当前素材仍为原始生成图，建议执行 Finalize 后再发布。',
    });
  }

  if (mapped.source === 'final' && !mapped.finalPath) {
    issues.push({
      severity: 'blocker',
      assetType: input.assetType,
      assetId: input.assetId,
      slot: input.slot,
      message: 'Final 素材缺少输出路径，请重新 Finalize。',
    });
    return issues;
  }

  if (mapped.promptVersion == null || mapped.imageIndex == null) {
    issues.push({
      severity: 'blocker',
      assetType: input.assetType,
      assetId: input.assetId,
      slot: input.slot,
      message: '生成素材映射缺少版本信息，请重新绑定生成图片。',
    });
    return issues;
  }

  const promptVersions = await getPromptVersions(input.projectId, input.assetId, input.slot);
  if (promptVersions.length > 0) {
    const latestPromptVersion = promptVersions[promptVersions.length - 1].version;
    if (mapped.promptVersion !== latestPromptVersion) {
      issues.push({
        severity: 'warning',
        assetType: input.assetType,
        assetId: input.assetId,
        slot: input.slot,
        message: `当前生效图来自提示词 v${mapped.promptVersion}，最新提示词为 v${latestPromptVersion}。建议切换到最新版本。`,
      });
    }
  }

  const mappedImages = await getImageVersions(
    input.projectId,
    input.assetId,
    input.slot,
    mapped.promptVersion,
  );
  const mappedImage = mappedImages.find((image) => image.imageIndex === mapped.imageIndex);
  if (!mappedImage) {
    issues.push({
      severity: 'blocker',
      assetType: input.assetType,
      assetId: input.assetId,
      slot: input.slot,
      message: `映射的图片 v${mapped.promptVersion}.${mapped.imageIndex} 不存在，请重新绑定。`,
    });
    return issues;
  }

  if (
    input.expectedImageModel &&
    mappedImage.model &&
    mappedImage.model !== input.expectedImageModel
  ) {
    issues.push({
      severity: 'blocker',
      assetType: input.assetType,
      assetId: input.assetId,
      slot: input.slot,
      message: `当前生效图模型不一致：配置为 ${input.expectedImageModel}，生效图使用 ${mappedImage.model}。`,
    });
  }

  return issues;
}

function checkQuality(
  projectId: string,
  content: PgcSeriesContent,
): { issues: PublishGateIssue[]; checkCount: number } {
  const issues: PublishGateIssue[] = [];
  const roles = content.bundle.roles ?? [];
  const cards = content.bundle.cards;
  const endings = content.bundle.endings;
  const recommendedLength = content.bundle.ruleset.recommended_length || 'medium';
  const minCardThreshold = recommendedLength === 'short' ? 12 : 20;
  let checkCount = 0;

  checkCount += 1;
  if (roles.length < 1) {
    issues.push({
      severity: 'blocker',
      assetType: 'role',
      assetId: 'project_quality',
      slot: 'avatar',
      message: '质量门禁：至少需要 1 个角色。',
    });
  }

  checkCount += 1;
  if (cards.length < minCardThreshold) {
    issues.push({
      severity: 'blocker',
      assetType: 'card',
      assetId: 'project_quality',
      slot: 'image',
      message: `质量门禁：卡牌数量不足（当前 ${cards.length}，要求 >= ${minCardThreshold}）。`,
    });
  }

  checkCount += 1;
  if (endings.length < 3) {
    issues.push({
      severity: 'blocker',
      assetType: 'ending',
      assetId: 'project_quality',
      slot: 'image',
      message: `质量门禁：结局数量不足（当前 ${endings.length}，要求 >= 3）。`,
    });
  }

  checkCount += 1;
  const categoryCount = new Set(cards.map((card) => card.category)).size;
  if (categoryCount < 3) {
    issues.push({
      severity: 'warning',
      assetType: 'card',
      assetId: 'project_quality',
      slot: 'image',
      message: `质量建议：卡牌分类较少（当前 ${categoryCount} 类，建议 >= 3 类）。`,
    });
  }

  checkCount += 1;
  const duplicateCardIds = cards
    .map((card) => card.id)
    .filter((id, index, arr) => arr.indexOf(id) !== index);
  if (duplicateCardIds.length > 0) {
    issues.push({
      severity: 'blocker',
      assetType: 'card',
      assetId: 'project_quality',
      slot: 'image',
      message: `质量门禁：存在重复卡牌 ID（${Array.from(new Set(duplicateCardIds)).join(', ')}）。`,
    });
  }

  checkCount += cards.length;
  cards.forEach((card) => {
    const hasLeftText = Boolean(card.left?.text?.trim());
    const hasRightText = Boolean(card.right?.text?.trim());
    const hasLeftEffects = Boolean(card.left?.effects && Object.keys(card.left.effects).length > 0);
    const hasRightEffects = Boolean(
      card.right?.effects && Object.keys(card.right.effects).length > 0,
    );
    if (!hasLeftText || !hasRightText || !hasLeftEffects || !hasRightEffects) {
      issues.push({
        severity: 'blocker',
        assetType: 'card',
        assetId: card.id,
        slot: 'image',
        message: '质量门禁：左右选项文本与效果必须完整。',
      });
    }
  });

  return { issues, checkCount };
}

export async function runPublishGate(
  projectId: string,
  content: PgcSeriesContent,
): Promise<PublishGateReport> {
  const checks: SlotCheckInput[] = [];
  const bundle = content.bundle;
  const modelSettings = getProjectModelSettings(projectId);
  const expectedTextModel =
    String(modelSettings.text.model || '').trim() || LOCAL_PROMPT_COMPOSER_MODEL;
  const expectedImageModel = modelSettings.image.model;

  (bundle.roles || []).forEach((role) => {
    checks.push({
      projectId,
      assetType: 'role',
      assetId: role.id,
      slot: 'avatar',
      prompt: role.avatar_prompt,
      required: true,
      expectedTextModel,
      expectedImageModel,
    });
    checks.push({
      projectId,
      assetType: 'role',
      assetId: role.id,
      slot: 'portrait',
      prompt: role.portrait_prompt,
      required: Boolean(role.portrait_prompt),
      expectedTextModel,
      expectedImageModel,
    });
    checks.push({
      projectId,
      assetType: 'role',
      assetId: role.id,
      slot: 'background',
      prompt: role.background_prompt,
      required: Boolean(role.background_prompt),
      expectedTextModel,
      expectedImageModel,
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
      expectedTextModel,
      expectedImageModel,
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
      expectedTextModel,
      expectedImageModel,
    });
  });

  const slotIssues = (await Promise.all(checks.map(async (check) => checkSlot(check)))).flat();
  const studioState = getStudioWorkflowState(projectId);
  const managedByStudio = Boolean(studioState?.managedByStudio);
  const assetBindingIssues = managedByStudio
    ? (await Promise.all(checks.map(async (check) => checkGeneratedAssetBinding(check)))).flat()
    : [];

  const quality = checkQuality(projectId, content);

  const workflowChecks = getStudioWorkflowGateIssues(projectId);
  const workflowIssues = workflowChecks.map((issue) => ({
    severity: issue.severity,
    assetType: 'card' as const,
    assetId: 'studio_workflow',
    slot: 'image' as const,
    message: issue.message,
  }));

  const allIssues = [...slotIssues, ...assetBindingIssues, ...quality.issues, ...workflowIssues];

  const blockers = allIssues.filter((i) => i.severity === 'blocker').length;
  const warnings = allIssues.filter((i) => i.severity === 'warning').length;
  const totalChecks =
    checks.length +
    quality.checkCount +
    workflowChecks.length +
    (managedByStudio ? checks.length : 0);
  const passedChecks = Math.max(0, totalChecks - blockers);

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
