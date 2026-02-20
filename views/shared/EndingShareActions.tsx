import React from 'react';
import type { Ending } from '../../domain/engine/gameTypes';
import type { ShareProfile } from '../../domain/creator/packTypes';
import {
  buildEndingSharePayload,
  copyEndingShareText,
  downloadBlob,
  renderEndingPoster,
  shareEnding,
} from '../../services/share/endingShareService';
import { useI18n } from '../../src/i18n/useI18n';

interface EndingShareActionsProps {
  ending: Ending;
  projectId?: string;
  seriesTitle: string;
  coverImageUrl: string;
  shareProfile?: ShareProfile;
  className?: string;
  compact?: boolean;
}

export const EndingShareActions: React.FC<EndingShareActionsProps> = ({
  ending,
  projectId,
  seriesTitle,
  coverImageUrl,
  shareProfile,
  className,
  compact,
}) => {
  const { t } = useI18n();
  const [status, setStatus] = React.useState<string>('');
  const [busyAction, setBusyAction] = React.useState<'share' | 'download' | 'copy' | null>(null);

  const payload = React.useMemo(() => {
    return buildEndingSharePayload({
      projectId,
      ending,
      seriesTitle,
    });
  }, [ending, projectId, seriesTitle]);

  const withBusy = async (action: 'share' | 'download' | 'copy', task: () => Promise<void>) => {
    setBusyAction(action);
    setStatus('');
    try {
      await task();
    } catch (error) {
      console.error('[EndingShareActions] action failed:', error);
      setStatus(t('share.actionFailed'));
    } finally {
      setBusyAction(null);
    }
  };

  const onShare = () => withBusy('share', async () => {
    const result = await shareEnding({
      projectId,
      ending,
      seriesTitle,
      coverImageUrl,
      shareProfile,
      payload,
    });
    if (result.mode === 'native') {
      setStatus(t('share.status.native'));
      return;
    }
    setStatus(result.copied ? t('share.status.downloadedCopied') : t('share.status.downloaded'));
  });

  const onDownload = () => withBusy('download', async () => {
    const blob = await renderEndingPoster({
      projectId,
      ending,
      seriesTitle,
      coverImageUrl,
      shareProfile,
    });
    downloadBlob(blob, `${payload.fileName}.png`);
    setStatus(t('share.status.downloaded'));
  });

  const onCopy = () => withBusy('copy', async () => {
    await copyEndingShareText(payload);
    setStatus(t('share.status.copied'));
  });

  return (
    <div className={className}>
      <div className={`grid grid-cols-3 ${compact ? 'gap-1.5' : 'gap-2'}`}>
        <button
          type="button"
          onClick={onShare}
          disabled={busyAction !== null}
          className="rounded-xl border font-black tracking-[0.08em] uppercase bg-[#111E39] text-[#F3F7FF] border-white/70 disabled:opacity-60"
          style={{ fontSize: compact ? 11 : 12, padding: compact ? '0.42rem 0.3rem' : '0.5rem' }}
        >
          {busyAction === 'share' ? t('share.working') : t('share.systemShare')}
        </button>
        <button
          type="button"
          onClick={onDownload}
          disabled={busyAction !== null}
          className="rounded-xl border font-black tracking-[0.08em] uppercase bg-white/82 text-[#2E3C53] border-white/70 disabled:opacity-60"
          style={{ fontSize: compact ? 11 : 12, padding: compact ? '0.42rem 0.3rem' : '0.5rem' }}
        >
          {busyAction === 'download' ? t('share.working') : t('share.downloadPoster')}
        </button>
        <button
          type="button"
          onClick={onCopy}
          disabled={busyAction !== null}
          className="rounded-xl border font-black tracking-[0.08em] uppercase bg-white/82 text-[#2E3C53] border-white/70 disabled:opacity-60"
          style={{ fontSize: compact ? 11 : 12, padding: compact ? '0.42rem 0.3rem' : '0.5rem' }}
        >
          {busyAction === 'copy' ? t('share.working') : t('share.copyText')}
        </button>
      </div>
      <div className="mt-2 min-h-[1.25rem] text-center font-semibold text-[#435673]" style={{ fontSize: compact ? 10 : 11 }}>
        {status}
      </div>
    </div>
  );
};
