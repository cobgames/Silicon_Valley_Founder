import type { Card, Condition, Ending, Role, StatKey } from '@/domain/engine/gameTypes';
import type { RulesetManifest } from '@/domain/creator/packTypes';

export type PromptStatLabels = Record<StatKey, string>;

const STAT_ORDER: StatKey[] = ['money', 'sanity', 'team', 'hype'];
const CJK = /[\u4e00-\u9fff]/;

function pickDisplayLabel(raw: string | undefined, fallback: string): string {
  const source = String(raw || '').trim();
  if (!source) return fallback;
  const parts = source.split('/').map((part) => part.trim()).filter(Boolean);
  if (parts.length === 0) return fallback;
  const zh = parts.find((part) => CJK.test(part));
  return zh || parts[0];
}

function formatSigned(value: number): string {
  if (value > 0) return `+${value}`;
  return `${value}`;
}

function formatCondition(condition: Condition | undefined, labels: PromptStatLabels): string {
  if (!condition) return '无额外触发门槛';
  const chunks: string[] = [];

  STAT_ORDER.forEach((key) => {
    const minKey = `min_${key}` as keyof Condition;
    const maxKey = `max_${key}` as keyof Condition;
    const minValue = condition[minKey];
    const maxValue = condition[maxKey];
    if (typeof minValue === 'number') chunks.push(`${labels[key]} >= ${minValue}`);
    if (typeof maxValue === 'number') chunks.push(`${labels[key]} <= ${maxValue}`);
  });

  if (condition.stat && condition.op && typeof condition.val === 'number') {
    chunks.push(`${labels[condition.stat]} ${condition.op} ${condition.val}`);
  }

  return chunks.length > 0 ? chunks.join('，') : '无额外触发门槛';
}

function formatChoiceEffects(
  effects: Partial<Record<StatKey, number>> | undefined,
  labels: PromptStatLabels
): string {
  if (!effects) return '无变化';
  const parts = STAT_ORDER
    .map((key) => {
      const value = effects[key];
      if (typeof value !== 'number' || value === 0) return '';
      return `${labels[key]} ${formatSigned(value)}`;
    })
    .filter(Boolean);

  return parts.length > 0 ? parts.join('，') : '无变化';
}

function clipSummary(text: string, maxLength = 320): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) return normalized;
  return `${normalized.slice(0, maxLength - 1).trim()}…`;
}

export function getPromptStatLabels(ruleset?: RulesetManifest): PromptStatLabels {
  return {
    money: pickDisplayLabel(ruleset?.stat_display?.money?.label, '现金流'),
    sanity: pickDisplayLabel(ruleset?.stat_display?.sanity?.label, '稳定性'),
    team: pickDisplayLabel(ruleset?.stat_display?.team?.label, '支持度'),
    hype: pickDisplayLabel(ruleset?.stat_display?.hype?.label, '能见度'),
  };
}

export function buildCardStatContextSummary(card: Card, labels: PromptStatLabels): string {
  const left = formatChoiceEffects(card.left?.effects, labels);
  const right = formatChoiceEffects(card.right?.effects, labels);
  const condition = formatCondition(card.conditions, labels);
  return clipSummary(`左选项四维变化：${left}。右选项四维变化：${right}。触发门槛：${condition}。`);
}

export function buildEndingStatContextSummary(ending: Ending, labels: PromptStatLabels): string {
  const condition = formatCondition(ending.condition, labels);
  return clipSummary(`结局触发四维门槛：${condition}。`);
}

export function buildRoleStatContextSummary(role: Role, labels: PromptStatLabels): string {
  const values = STAT_ORDER.map((key) => `${labels[key]} ${role.start_stats[key]}`).join('，');
  return clipSummary(`角色起始四维：${values}。`);
}
