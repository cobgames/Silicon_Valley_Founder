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
      setStatus('操作失败，请重试');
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
      setStatus('已调用系统分享');
      return;
    }
    setStatus(result.copied ? '已下载海报并复制文案' : '已下载海报');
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
    setStatus('已下载海报');
  });

  const onCopy = () => withBusy('copy', async () => {
    await copyEndingShareText(payload);
    setStatus('文案已复制');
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
          {busyAction === 'share' ? '处理中' : '系统分享'}
        </button>
        <button
          type="button"
          onClick={onDownload}
          disabled={busyAction !== null}
          className="rounded-xl border font-black tracking-[0.08em] uppercase bg-white/82 text-[#2E3C53] border-white/70 disabled:opacity-60"
          style={{ fontSize: compact ? 11 : 12, padding: compact ? '0.42rem 0.3rem' : '0.5rem' }}
        >
          {busyAction === 'download' ? '处理中' : '下载海报'}
        </button>
        <button
          type="button"
          onClick={onCopy}
          disabled={busyAction !== null}
          className="rounded-xl border font-black tracking-[0.08em] uppercase bg-white/82 text-[#2E3C53] border-white/70 disabled:opacity-60"
          style={{ fontSize: compact ? 11 : 12, padding: compact ? '0.42rem 0.3rem' : '0.5rem' }}
        >
          {busyAction === 'copy' ? '处理中' : '复制文案'}
        </button>
      </div>
      <div className="mt-2 min-h-[1.25rem] text-center font-semibold text-[#435673]" style={{ fontSize: compact ? 10 : 11 }}>
        {status}
      </div>
    </div>
  );
};
