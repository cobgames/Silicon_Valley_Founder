import React from 'react';
import type { Card, StatKey } from '@domain/engine/gameTypes';
import type { RulesetManifest } from '@domain/creator/packTypes';
import { PromptWorkstation } from '../shared/PromptWorkstation';
import { buildCardStatContextSummary, getPromptStatLabels } from '../../services/statPromptContext';

interface Props {
  card: Card;
  ruleset?: RulesetManifest;
  projectId: string;
  gameStyle: string;
  themeId: string;
}

function EffectChips({
  effects,
  ruleset,
}: {
  effects: Record<string, number | undefined>;
  ruleset?: RulesetManifest;
}) {
  const entries = Object.entries(effects).filter(([, v]) => v !== undefined && v !== 0) as [
    string,
    number,
  ][];
  if (entries.length === 0)
    return <span style={{ color: '#475569', fontSize: 11 }}>No effects</span>;

  const statDisplay = ruleset?.stat_display ?? {};

  return (
    <div className="admin-effects">
      {entries.map(([key, val]) => {
        const display = statDisplay[key as StatKey];
        const icon = display?.icon ?? '';
        return (
          <span key={key} className={`admin-effect-chip ${val > 0 ? 'positive' : 'negative'}`}>
            {icon} {key} {val > 0 ? '+' : ''}
            {val}
          </span>
        );
      })}
    </div>
  );
}

function ConditionDisplay({ condition }: { condition: Record<string, any> }) {
  const entries = Object.entries(condition).filter(([, v]) => v !== undefined);
  if (entries.length === 0) return null;

  return (
    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
      {entries.map(([key, val]) => (
        <span key={key} className="admin-badge yellow">
          {key}: {Array.isArray(val) ? val.join(', ') : String(val)}
        </span>
      ))}
    </div>
  );
}

export const CardDetailView: React.FC<Props> = ({
  card,
  ruleset,
  projectId,
  gameStyle,
  themeId,
}) => {
  const statLabels = getPromptStatLabels(ruleset);
  const statContextSummary = buildCardStatContextSummary(card, statLabels);

  return (
    <div className="admin-detail-panel">
      <div className="admin-detail-header">
        <h2>{card.text}</h2>
        <p>
          <span className="admin-badge">{card.category}</span>
          {card.is_urgent && (
            <span className="admin-badge red" style={{ marginLeft: 6 }}>
              URGENT
            </span>
          )}
          {card.config?.unique && (
            <span className="admin-badge purple" style={{ marginLeft: 6 }}>
              UNIQUE
            </span>
          )}
        </p>
      </div>

      {/* Basic info */}
      <div className="admin-section">
        <div className="admin-section-title">Basic Info</div>
        <div className="admin-kv-grid">
          <span className="admin-kv-key">ID</span>
          <span className="admin-kv-val" style={{ fontFamily: 'monospace' }}>
            {card.id}
          </span>
          <span className="admin-kv-key">Category</span>
          <span className="admin-kv-val">{card.category}</span>
          <span className="admin-kv-key">Weight</span>
          <span className="admin-kv-val">{card.weight}</span>
        </div>
      </div>

      {/* Conditions */}
      {card.conditions && Object.keys(card.conditions).length > 0 && (
        <div className="admin-section">
          <div className="admin-section-title">Conditions</div>
          <ConditionDisplay condition={card.conditions} />
        </div>
      )}

      {/* Left choice */}
      <div className="admin-section">
        <div className="admin-section-title">Left Choice (Swipe Left)</div>
        <div className="admin-kv-grid">
          <span className="admin-kv-key">Text</span>
          <span className="admin-kv-val">{card.left.text}</span>
          <span className="admin-kv-key">Effects</span>
          <span className="admin-kv-val">
            <EffectChips
              effects={card.left.effects as Record<string, number | undefined>}
              ruleset={ruleset}
            />
          </span>
          {card.left.add_tag && card.left.add_tag.length > 0 && (
            <>
              <span className="admin-kv-key">Add Tags</span>
              <span className="admin-kv-val">
                {card.left.add_tag.map((t) => (
                  <span key={t} className="admin-badge green" style={{ marginRight: 4 }}>
                    +{t}
                  </span>
                ))}
              </span>
            </>
          )}
          {card.left.remove_tag && card.left.remove_tag.length > 0 && (
            <>
              <span className="admin-kv-key">Remove Tags</span>
              <span className="admin-kv-val">
                {card.left.remove_tag.map((t) => (
                  <span key={t} className="admin-badge red" style={{ marginRight: 4 }}>
                    -{t}
                  </span>
                ))}
              </span>
            </>
          )}
          {card.left.trigger_ending && (
            <>
              <span className="admin-kv-key">Trigger Ending</span>
              <span className="admin-kv-val">
                <span className="admin-badge purple">{card.left.trigger_ending}</span>
              </span>
            </>
          )}
        </div>
      </div>

      {/* Right choice */}
      <div className="admin-section">
        <div className="admin-section-title">Right Choice (Swipe Right)</div>
        <div className="admin-kv-grid">
          <span className="admin-kv-key">Text</span>
          <span className="admin-kv-val">{card.right.text}</span>
          <span className="admin-kv-key">Effects</span>
          <span className="admin-kv-val">
            <EffectChips
              effects={card.right.effects as Record<string, number | undefined>}
              ruleset={ruleset}
            />
          </span>
          {card.right.add_tag && card.right.add_tag.length > 0 && (
            <>
              <span className="admin-kv-key">Add Tags</span>
              <span className="admin-kv-val">
                {card.right.add_tag.map((t) => (
                  <span key={t} className="admin-badge green" style={{ marginRight: 4 }}>
                    +{t}
                  </span>
                ))}
              </span>
            </>
          )}
          {card.right.remove_tag && card.right.remove_tag.length > 0 && (
            <>
              <span className="admin-kv-key">Remove Tags</span>
              <span className="admin-kv-val">
                {card.right.remove_tag.map((t) => (
                  <span key={t} className="admin-badge red" style={{ marginRight: 4 }}>
                    -{t}
                  </span>
                ))}
              </span>
            </>
          )}
          {card.right.trigger_ending && (
            <>
              <span className="admin-kv-key">Trigger Ending</span>
              <span className="admin-kv-val">
                <span className="admin-badge purple">{card.right.trigger_ending}</span>
              </span>
            </>
          )}
        </div>
      </div>

      {/* Image Prompt Workstation */}
      <PromptWorkstation
        projectId={projectId}
        assetId={card.id}
        promptSlot="image"
        originalPrompt={card.image_prompt}
        gameStyle={gameStyle}
        themeId={themeId}
        assetType="card"
        assetCategory={card.category}
        assetTitle={card.id}
        assetNarrative={card.text}
        leftChoiceText={card.left.text}
        rightChoiceText={card.right.text}
        statLabels={statLabels}
        statContextSummary={statContextSummary}
        label="Image"
      />
    </div>
  );
};
