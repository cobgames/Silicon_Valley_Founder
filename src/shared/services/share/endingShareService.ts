import type { Ending } from '@domain/engine/gameTypes';
import type { ShareProfile } from '@domain/creator/packTypes';
import { resolveEndingBadgeLabel, resolveProjectShareProfile } from '@core/projectShareProfiles';
import { getRuntimeLocale } from '@shared/i18n/runtime';

type PosterRatio = ShareProfile['poster_ratio'];

interface EndingSharePayloadInput {
  projectId?: string;
  ending: Ending;
  seriesTitle: string;
}

interface RenderEndingPosterInput {
  projectId?: string;
  ending: Ending;
  seriesTitle: string;
  coverImageUrl: string;
  shareProfile?: ShareProfile;
}

interface ShareEndingInput extends RenderEndingPosterInput {
  payload: EndingSharePayload;
}

export interface EndingSharePayload {
  title: string;
  text: string;
  hashtags: string[];
  landingUrl: string;
  fileName: string;
}

export interface ShareEndingResult {
  mode: 'native' | 'fallback';
  copied: boolean;
  downloaded: boolean;
}

const posterCache = new Map<string, Blob>();

const POSTER_SIZE_BY_RATIO: Record<PosterRatio, { width: number; height: number }> = {
  '9:16': { width: 1080, height: 1920 },
  '4:5': { width: 1080, height: 1350 },
  '1:1': { width: 1080, height: 1080 },
};

function sanitizeFileName(input: string): string {
  return (
    input
      .trim()
      .replace(/[^\w\-\u4e00-\u9fa5]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 64) || 'ending-share'
  );
}

function buildLandingUrl(projectId: string | undefined, endingId: string): string {
  const current = new URL(window.location.href);
  current.searchParams.delete('app');
  if (projectId) current.searchParams.set('project', projectId);
  current.searchParams.set('source', 'share');
  current.searchParams.set('entry', 'ending-share');
  current.searchParams.set('ending', endingId);
  current.hash = '';
  return current.toString();
}

function emitShareMetric(eventName: string, payload: Record<string, unknown>) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent('ending-share-metric', {
      detail: {
        event: eventName,
        timestamp: Date.now(),
        ...payload,
      },
    }),
  );
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const chars = text.split('');
  const lines: string[] = [];
  let current = '';

  for (const ch of chars) {
    const next = current + ch;
    const width = ctx.measureText(next).width;
    if (width > maxWidth && current) {
      lines.push(current);
      current = ch;
      if (lines.length >= maxLines) break;
    } else {
      current = next;
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines.slice(0, maxLines);
}

async function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Failed to load image: ${url}`));
    image.src = url;
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  width: number,
  height: number,
) {
  const imageRatio = image.width / image.height;
  const canvasRatio = width / height;

  let drawWidth = width;
  let drawHeight = height;
  let dx = 0;
  let dy = 0;

  if (imageRatio > canvasRatio) {
    drawHeight = height;
    drawWidth = drawHeight * imageRatio;
    dx = (width - drawWidth) / 2;
  } else {
    drawWidth = width;
    drawHeight = drawWidth / imageRatio;
    dy = (height - drawHeight) / 2;
  }

  ctx.drawImage(image, dx, dy, drawWidth, drawHeight);
}

function buildPosterCacheKey(input: RenderEndingPosterInput): string {
  const ratio = input.shareProfile?.poster_ratio ?? '9:16';
  const branding = input.shareProfile?.branding_level ?? 'light';
  return [
    input.projectId ?? 'default',
    input.ending.id,
    input.coverImageUrl,
    input.seriesTitle,
    ratio,
    branding,
  ].join('|');
}

export function buildEndingSharePayload(input: EndingSharePayloadInput): EndingSharePayload {
  const profile = resolveProjectShareProfile(input.projectId);
  const landingUrl = buildLandingUrl(input.projectId, input.ending.id);
  const locale = getRuntimeLocale();
  const title = `${input.seriesTitle} · ${input.ending.title}`;
  const text =
    locale === 'en-US'
      ? `I unlocked \"${input.ending.title}\" in \"${input.seriesTitle}\". ${input.ending.text} ${landingUrl}`
      : `我在「${input.seriesTitle}」解锁了结局「${input.ending.title}」。${input.ending.text} ${landingUrl}`;
  return {
    title,
    text,
    hashtags: profile.hashtags,
    landingUrl,
    fileName: sanitizeFileName(`${input.seriesTitle}_${input.ending.title}`),
  };
}

export async function copyEndingShareText(payload: EndingSharePayload): Promise<void> {
  const text = `${payload.text} ${payload.hashtags.join(' ')}`.trim();
  await navigator.clipboard.writeText(text);
}

export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export async function renderEndingPoster(input: RenderEndingPosterInput): Promise<Blob> {
  const key = buildPosterCacheKey(input);
  const cached = posterCache.get(key);
  if (cached) return cached;

  const ratio = input.shareProfile?.poster_ratio ?? '9:16';
  const size = POSTER_SIZE_BY_RATIO[ratio];
  const profile = resolveProjectShareProfile(input.projectId, input.shareProfile?.style_variant);
  const badge = resolveEndingBadgeLabel(input.ending.type);

  const canvas = document.createElement('canvas');
  canvas.width = size.width;
  canvas.height = size.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const gradient = ctx.createLinearGradient(0, 0, 0, size.height);
  gradient.addColorStop(0, profile.palette.bgTop);
  gradient.addColorStop(1, profile.palette.bgBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size.width, size.height);

  try {
    const image = await loadImage(input.coverImageUrl);
    drawCoverImage(ctx, image, size.width, size.height);
  } catch {
    // Keep gradient fallback.
  }

  const topOverlay = ctx.createLinearGradient(0, 0, 0, size.height * 0.22);
  topOverlay.addColorStop(0, 'rgba(10,16,26,0.56)');
  topOverlay.addColorStop(1, 'rgba(10,16,26,0)');
  ctx.fillStyle = topOverlay;
  ctx.fillRect(0, 0, size.width, size.height * 0.24);

  const bottomOverlay = ctx.createLinearGradient(0, size.height * 0.5, 0, size.height);
  bottomOverlay.addColorStop(0, 'rgba(10,16,26,0)');
  bottomOverlay.addColorStop(1, 'rgba(10,16,26,0.72)');
  ctx.fillStyle = bottomOverlay;
  ctx.fillRect(0, size.height * 0.45, size.width, size.height * 0.55);

  const contentX = Math.round(size.width * 0.07);
  const contentWidth = Math.round(size.width * 0.86);
  const surfaceY = Math.round(size.height * 0.58);
  const surfaceH = Math.round(size.height * 0.32);
  const radius = Math.round(size.width * 0.04);

  ctx.fillStyle = profile.palette.cardSurface;
  ctx.strokeStyle = profile.palette.cardBorder;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(contentX, surfaceY, contentWidth, surfaceH, radius);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = profile.palette.badgeBg;
  ctx.beginPath();
  ctx.roundRect(contentX + 24, surfaceY + 20, 220, 56, 28);
  ctx.fill();
  ctx.fillStyle = profile.palette.badgeText;
  ctx.font = '700 28px "Nunito", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(badge, contentX + 50, surfaceY + 48);

  ctx.fillStyle = profile.palette.title;
  ctx.font = '900 72px "Nunito", sans-serif';
  const titleLines = wrapText(ctx, input.ending.title, contentWidth - 72, 2);
  let cursorY = surfaceY + 122;
  for (const line of titleLines) {
    ctx.fillText(line, contentX + 36, cursorY);
    cursorY += 80;
  }

  ctx.fillStyle = profile.palette.body;
  ctx.font = '600 40px "Quicksand", sans-serif';
  const textLines = wrapText(ctx, input.ending.text, contentWidth - 72, 3);
  cursorY += 10;
  for (const line of textLines) {
    ctx.fillText(line, contentX + 36, cursorY);
    cursorY += 54;
  }

  ctx.fillStyle = profile.palette.brandBg;
  ctx.beginPath();
  ctx.roundRect(contentX + 24, surfaceY + surfaceH - 120, contentWidth - 48, 84, 42);
  ctx.fill();

  ctx.fillStyle = profile.palette.brandText;
  ctx.font = '800 34px "Nunito", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    `${profile.brandName} · ${profile.ctaText}`,
    contentX + 48,
    surfaceY + surfaceH - 78,
  );

  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.font = '700 24px "Quicksand", sans-serif';
  ctx.fillText(input.seriesTitle, contentX + 10, size.height - 30);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) resolve(result);
      else reject(new Error('Failed to export poster blob'));
    }, 'image/png');
  });

  posterCache.set(key, blob);
  return blob;
}

export async function shareEnding(input: ShareEndingInput): Promise<ShareEndingResult> {
  const blob = await renderEndingPoster(input);
  const file = new File([blob], `${input.payload.fileName}.png`, { type: 'image/png' });

  const baseText = `${input.payload.text} ${input.payload.hashtags.join(' ')}`.trim();
  const shareData: ShareData = {
    title: input.payload.title,
    text: baseText,
    url: input.payload.landingUrl,
    files: [file],
  };

  if (navigator.share) {
    let canShareFiles = true;
    if (typeof navigator.canShare === 'function') {
      try {
        canShareFiles = navigator.canShare({ files: [file] });
      } catch {
        canShareFiles = false;
      }
    }
    if (canShareFiles) {
      try {
        await navigator.share(shareData);
        emitShareMetric('ending_share_native_success', {
          projectId: input.projectId,
          endingId: input.ending.id,
        });
        return { mode: 'native', copied: false, downloaded: false };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (message.toLowerCase().includes('abort')) {
          emitShareMetric('ending_share_native_cancel', {
            projectId: input.projectId,
            endingId: input.ending.id,
          });
          return { mode: 'native', copied: false, downloaded: false };
        }
      }
    }
  }

  downloadBlob(blob, `${input.payload.fileName}.png`);
  let copied = false;
  try {
    await copyEndingShareText(input.payload);
    copied = true;
  } catch {
    copied = false;
  }
  emitShareMetric('ending_share_fallback', {
    projectId: input.projectId,
    endingId: input.ending.id,
  });
  return { mode: 'fallback', copied, downloaded: true };
}
