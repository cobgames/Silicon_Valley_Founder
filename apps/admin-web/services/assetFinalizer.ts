import type { AssetMapSlot } from '@/core/assetMap';
import { buildFinalAssetPath } from '@/core/assetMap';

export type FinalAssetFormat = 'png' | 'webp' | 'jpg';
export type FinalizeFitMode = 'cover' | 'contain';

export interface FinalizeSpec {
  width: number;
  height: number;
  format: FinalAssetFormat;
  quality: number;
  fit: FinalizeFitMode;
}

export interface FinalizeRequest {
  projectId: string;
  assetId: string;
  slot: AssetMapSlot;
  promptVersion: number;
  imageIndex: number;
  imageBase64: string;
  sourceMimeType?: string;
  spec?: Partial<FinalizeSpec>;
}

export interface FinalizeResult {
  promptVersion: number;
  imageIndex: number;
  outputBase64: string;
  outputMimeType: string;
  outputPath: string;
  width: number;
  height: number;
  format: FinalAssetFormat;
}

const SLOT_SPECS: Record<AssetMapSlot, FinalizeSpec> = {
  avatar: { width: 768, height: 1024, format: 'png', quality: 0.95, fit: 'cover' },
  portrait: { width: 1080, height: 1440, format: 'png', quality: 0.95, fit: 'cover' },
  background: { width: 1080, height: 1920, format: 'webp', quality: 0.9, fit: 'cover' },
  image: { width: 1024, height: 1024, format: 'webp', quality: 0.9, fit: 'cover' },
};

function toMimeType(format: FinalAssetFormat): string {
  if (format === 'png') return 'image/png';
  if (format === 'jpg') return 'image/jpeg';
  return 'image/webp';
}

function clamp(num: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, num));
}

function resolveSpec(slot: AssetMapSlot, override?: Partial<FinalizeSpec>): FinalizeSpec {
  const base = SLOT_SPECS[slot];
  return {
    width: clamp(Math.floor(override?.width || base.width), 128, 4096),
    height: clamp(Math.floor(override?.height || base.height), 128, 4096),
    format: (override?.format || base.format),
    quality: clamp(Number(override?.quality ?? base.quality), 0.1, 1),
    fit: override?.fit || base.fit,
  };
}

function buildDataUri(base64: string, mimeType?: string): string {
  return `data:${mimeType || 'image/png'};base64,${base64}`;
}

function loadImage(dataUri: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('加载待处理图片失败。'));
    img.src = dataUri;
  });
}

function drawImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  targetWidth: number,
  targetHeight: number,
  fit: FinalizeFitMode
): void {
  const srcW = img.width;
  const srcH = img.height;
  const srcRatio = srcW / srcH;
  const targetRatio = targetWidth / targetHeight;

  if (fit === 'contain') {
    const scale = srcRatio > targetRatio ? targetWidth / srcW : targetHeight / srcH;
    const drawW = srcW * scale;
    const drawH = srcH * scale;
    const dx = (targetWidth - drawW) / 2;
    const dy = (targetHeight - drawH) / 2;
    ctx.clearRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(img, dx, dy, drawW, drawH);
    return;
  }

  let sx = 0;
  let sy = 0;
  let sw = srcW;
  let sh = srcH;

  if (srcRatio > targetRatio) {
    sw = srcH * targetRatio;
    sx = (srcW - sw) / 2;
  } else {
    sh = srcW / targetRatio;
    sy = (srcH - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetWidth, targetHeight);
}

function ensureDomContext(): void {
  if (typeof document === 'undefined') {
    throw new Error('当前环境不支持图片后处理（缺少 DOM）。');
  }
}

export function getSlotFinalizeSpec(slot: AssetMapSlot): FinalizeSpec {
  return SLOT_SPECS[slot];
}

export async function finalizeGeneratedImage(request: FinalizeRequest): Promise<FinalizeResult> {
  ensureDomContext();
  const spec = resolveSpec(request.slot, request.spec);
  const mimeType = toMimeType(spec.format);
  const image = await loadImage(buildDataUri(request.imageBase64, request.sourceMimeType));

  const canvas = document.createElement('canvas');
  canvas.width = spec.width;
  canvas.height = spec.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('创建画布上下文失败。');

  drawImage(ctx, image, spec.width, spec.height, spec.fit);
  const dataUrl = canvas.toDataURL(mimeType, spec.quality);
  const commaIndex = dataUrl.indexOf(',');
  if (commaIndex < 0) {
    throw new Error('后处理结果编码失败。');
  }
  const outputBase64 = dataUrl.slice(commaIndex + 1);
  const outputPath = buildFinalAssetPath(
    request.projectId,
    request.assetId,
    request.slot,
    spec.format
  );

  return {
    promptVersion: request.promptVersion,
    imageIndex: request.imageIndex,
    outputBase64,
    outputMimeType: mimeType,
    outputPath,
    width: spec.width,
    height: spec.height,
    format: spec.format,
  };
}

