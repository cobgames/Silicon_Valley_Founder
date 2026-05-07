import React, { useState } from 'react';
import {
  Feather,
  Plus,
  History,
  Sparkles,
  ChevronRight,
  Save,
  Play,
  Rocket,
  RefreshCw,
  Send,
} from 'lucide-react';
import { playSfx } from '@shared/services/audioManager';
import type { MetaData } from '../types';
import {
  createStoryPack,
  publishArtifact,
  regenerateAsset,
  walletToMetaPatch,
} from '@shared/services/api/endpoints';
import { useI18n } from '@shared/i18n/useI18n';

type DreamViewMode = 'menu' | 'studio';

interface DreamViewProps {
  meta: MetaData;
  onUpdateMeta: (updates: Partial<MetaData>) => void;
}

export const DreamView: React.FC<DreamViewProps> = ({ meta, onUpdateMeta }) => {
  const { t, isZh } = useI18n();
  const [mode, setMode] = useState<DreamViewMode>('menu');
  const [draftTitle, setDraftTitle] = useState(() => (isZh ? '未命名故事' : 'Untitled Dream'));
  const [storyIntent, setStoryIntent] = useState(() =>
    isZh
      ? '两个人在时代洪流里相遇、失散、重逢'
      : 'Two people meet, drift apart, and reunite in changing times',
  );
  const [styleTone, setStyleTone] = useState(() => (isZh ? '唯美现实主义' : 'Poetic Realism'));
  const [cardText, setCardText] = useState('You wake up in a field of glass flowers...');
  const [artifactId, setArtifactId] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const freeStoryPackLeft = Number(meta.freeQuota?.storyPack || 0);
  const willConsume = freeStoryPackLeft > 0 ? 0 : 60;

  const showStatus = (text: string) => {
    setStatusMessage(text);
    window.setTimeout(() => {
      setStatusMessage((current) => (current === text ? null : current));
    }, 3000);
  };

  const handleGenerate = async () => {
    try {
      setIsGenerating(true);
      const response = await createStoryPack({
        title: draftTitle,
        intent: storyIntent,
        style: styleTone,
      });
      setArtifactId(response.artifactId);
      setCardText(
        isZh
          ? `《${response.draft.title}》已生成。\n主叙事：${response.draft.intent}\n风格：${response.draft.style}`
          : `"${response.draft.title}" generated.\nIntent: ${response.draft.intent}\nStyle: ${response.draft.style}`,
      );
      onUpdateMeta(walletToMetaPatch(response.wallet));
      playSfx('SUCCESS');
      showStatus(
        response.usedFreeQuota
          ? t('dream.status.usedFree')
          : t('dream.status.spent', { cost: response.cost }),
      );
    } catch (error) {
      showStatus(error instanceof Error ? error.message : t('dream.status.generateFailed'));
      playSfx('DAMAGE');
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePublish = async () => {
    if (!artifactId) {
      showStatus(t('dream.status.needGenerateFirst'));
      return;
    }
    try {
      setIsPublishing(true);
      const response = await publishArtifact({
        artifactId,
        title: draftTitle,
      });
      onUpdateMeta(walletToMetaPatch(response.wallet));
      playSfx('SUCCESS');
      showStatus(t('dream.status.published'));
    } catch (error) {
      showStatus(error instanceof Error ? error.message : t('dream.status.publishFailed'));
      playSfx('DAMAGE');
    } finally {
      setIsPublishing(false);
    }
  };

  const handleRegenerateSample = async () => {
    if (!artifactId) {
      showStatus(t('dream.status.needGenerateFirst'));
      return;
    }
    try {
      setIsRegenerating(true);
      const response = await regenerateAsset({
        artifactId,
        assetType: 'card_text',
        assetId: 'card_1',
      });
      setCardText(response.updatedAsset.content);
      onUpdateMeta(walletToMetaPatch(response.wallet));
      showStatus(t('dream.status.refineSpent', { cost: response.cost }));
      playSfx('POP');
    } catch (error) {
      showStatus(error instanceof Error ? error.message : t('dream.status.refineFailed'));
      playSfx('DAMAGE');
    } finally {
      setIsRegenerating(false);
    }
  };

  if (mode === 'menu') {
    return (
      <div className="h-full bg-[#FDFCF8] flex flex-col px-6 pt-12">
        <div className="mb-10">
          <span className="text-[10px] font-black uppercase tracking-[0.4em] text-[#4A453F]/30 block mb-2">
            {t('dream.tagline')}
          </span>
          <h2 className="text-4xl font-black text-[#4A453F]">{t('dream.title')}</h2>
        </div>

        <div className="mb-6 rounded-3xl border border-[#A8E6CF]/40 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <Sparkles size={18} className="text-[#A8E6CF]" />
            <div>
              <p className="text-xs font-black uppercase tracking-widest text-[#4A453F]/40">
                {t('dream.launchRuleTitle')}
              </p>
              <p className="text-sm font-semibold text-[#4A453F]">{t('dream.launchRuleDesc')}</p>
            </div>
          </div>
          <div className="mt-3 text-xs text-[#4A453F]/60">
            {t('dream.remainingFree')}: <span className="font-black">{freeStoryPackLeft}</span>
          </div>
        </div>

        <div className="mb-8">
          <h3 className="text-xs font-black uppercase tracking-widest text-[#4A453F]/40 mb-4">
            {t('dream.inspirationsTitle')}
          </h3>
          <div className="flex gap-4 overflow-x-auto no-scrollbar">
            {[
              t('dream.inspiration.eraLove'),
              t('dream.inspiration.career'),
              t('dream.inspiration.family'),
            ].map((p) => (
              <div
                key={p}
                className="flex-none w-40 aspect-[3/4] bg-[#A8E6CF]/20 rounded-3xl p-4 flex flex-col justify-between border border-[#A8E6CF]/30"
              >
                <Sparkles size={20} className="text-[#A8E6CF]" />
                <span className="font-black text-sm text-[#4A453F] leading-tight">{p}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <button
            onClick={() => {
              playSfx('START');
              setMode('studio');
            }}
            className="w-full py-6 bg-[#4A453F] text-white rounded-[2rem] flex items-center justify-between px-8 shadow-xl hover:scale-[1.02] transition-all"
          >
            <div className="flex items-center gap-4">
              <Plus size={24} />
              <span className="text-lg font-black tracking-tight">{t('dream.startNew')}</span>
            </div>
            <ChevronRight opacity={0.4} />
          </button>

          <div className="bg-white border border-black/5 p-6 rounded-[2rem] shadow-sm">
            <div className="flex items-center gap-3 mb-4 opacity-40">
              <History size={16} />
              <span className="text-[10px] font-black uppercase tracking-widest">
                {t('dream.recentDrafts')}
              </span>
            </div>
            <div className="space-y-4">
              {['Project Sanctuary v1', 'Cyber Noodle Shop'].map((d) => (
                <div
                  key={d}
                  className="flex items-center justify-between group cursor-pointer"
                  onClick={() => setMode('studio')}
                >
                  <span className="font-bold text-[#4A453F]">{d}</span>
                  <ChevronRight size={14} className="opacity-0 group-hover:opacity-40" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full bg-white flex flex-col overflow-hidden">
      <header className="px-6 h-20 flex items-center justify-between border-b border-black/5">
        <button onClick={() => setMode('menu')} className="text-xs font-black opacity-40">
          {t('dream.back')}
        </button>
        <div className="text-center">
          <input
            value={draftTitle}
            onChange={(e) => setDraftTitle(e.target.value)}
            className="text-sm font-black text-[#4A453F] text-center focus:outline-none bg-transparent"
          />
        </div>
        <div className="flex gap-2">
          <button className="p-2 bg-black/5 rounded-xl">
            <Save size={18} />
          </button>
          <button
            onClick={handlePublish}
            disabled={isPublishing}
            className="p-2 bg-[#A8E6CF] rounded-xl disabled:opacity-40"
          >
            <Play size={18} />
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto no-scrollbar p-6 flex flex-col items-center gap-6">
        <div className="w-full max-w-[560px] bg-[#FDFCF8] border border-black/5 rounded-3xl p-5 space-y-3">
          <div>
            <label className="text-[10px] font-black uppercase tracking-wider text-[#4A453F]/45">
              {t('dream.storyIntent')}
            </label>
            <textarea
              value={storyIntent}
              onChange={(e) => setStoryIntent(e.target.value)}
              rows={2}
              className="mt-1 w-full bg-white border border-black/10 rounded-xl p-3 text-sm focus:outline-none"
            />
          </div>
          <div>
            <label className="text-[10px] font-black uppercase tracking-wider text-[#4A453F]/45">
              {t('dream.style')}
            </label>
            <input
              value={styleTone}
              onChange={(e) => setStyleTone(e.target.value)}
              className="mt-1 w-full bg-white border border-black/10 rounded-xl p-3 text-sm focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={handleGenerate}
              disabled={isGenerating}
              className="px-4 py-2 rounded-xl bg-[#4A453F] text-white text-xs font-black uppercase tracking-wider disabled:opacity-40 inline-flex items-center gap-2"
            >
              <Rocket size={14} />
              {isGenerating
                ? t('dream.generating')
                : `${t('dream.generate')} (${willConsume} Sparks)`}
            </button>
            <button
              onClick={handleRegenerateSample}
              disabled={isRegenerating}
              className="px-4 py-2 rounded-xl bg-[#F1EDE4] text-[#4A453F] text-xs font-black uppercase tracking-wider disabled:opacity-40 inline-flex items-center gap-2"
            >
              <RefreshCw size={14} />
              {isRegenerating ? t('dream.refining') : t('dream.refine')}
            </button>
            <button
              onClick={handlePublish}
              disabled={isPublishing || !artifactId}
              className="px-4 py-2 rounded-xl bg-[#A8E6CF] text-[#1A4D2E] text-xs font-black uppercase tracking-wider disabled:opacity-40 inline-flex items-center gap-2"
            >
              <Send size={14} />
              {isPublishing ? t('dream.publishing') : t('dream.publish')}
            </button>
          </div>
          <div className="text-xs text-[#4A453F]/55">
            {t('dream.balanceSummary', { sparks: meta.sparks, free: freeStoryPackLeft })}
          </div>
          {statusMessage && (
            <div className="text-xs font-semibold text-[#4A453F] bg-[#A8E6CF]/25 rounded-xl p-2">
              {statusMessage}
            </div>
          )}
          {artifactId && (
            <div className="text-[10px] text-[#4A453F]/45">
              {t('dream.artifactId', { id: artifactId })}
            </div>
          )}
        </div>

        <div className="w-full max-w-[280px] aspect-[4/5] bg-[#F1EDE4] rounded-[2.5rem] shadow-2xl overflow-hidden relative border-8 border-white mb-2">
          <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-6">
            <textarea
              value={cardText}
              onChange={(e) => setCardText(e.target.value)}
              className="w-full bg-transparent text-white font-serif italic text-lg text-center focus:outline-none resize-none no-scrollbar"
              rows={5}
            />
          </div>
        </div>

        <div className="w-full max-w-[560px] space-y-3">
          <h3 className="text-[10px] font-black uppercase tracking-[0.3em] opacity-30 text-center mb-4">
            {t('dream.branching')}
          </h3>
          <div className="flex gap-3">
            <div className="flex-1 bg-rose-50 p-4 rounded-3xl border border-rose-100">
              <span className="text-[8px] font-black text-rose-300 block mb-1">
                {t('dream.leftSwipe')}
              </span>
              <input
                className="w-full bg-transparent text-xs font-bold focus:outline-none"
                placeholder={t('dream.targetPlaceholder')}
              />
            </div>
            <div className="flex-1 bg-emerald-50 p-4 rounded-3xl border border-emerald-100">
              <span className="text-[8px] font-black text-emerald-300 block mb-1">
                {t('dream.rightSwipe')}
              </span>
              <input
                className="w-full bg-transparent text-xs font-bold focus:outline-none"
                placeholder={t('dream.targetPlaceholder')}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
