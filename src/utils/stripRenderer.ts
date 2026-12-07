import { GIFEncoder, applyPalette, quantize } from 'gifenc';
import type { StripConfig } from '../types/photobooth';
import { applyFilterToDataUrl, getRakkaFilter } from './rakkaFilters';
import { getRakkaStickerById } from './rakkaStickers';
import {
  getTemplateSlotsForVideo,
  RAKKA_STRIP_TEMPLATES,
  type RakkaPhotoInput,
} from './rakkaTemplates';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function loadVideo(src: string): Promise<HTMLVideoElement> {
  return new Promise((resolve, reject) => {
    const vid = document.createElement('video');
    vid.src = src;
    vid.muted = true;
    vid.loop = true;
    vid.playsInline = true;
    vid.crossOrigin = 'anonymous';
    vid.onloadeddata = () => resolve(vid);
    vid.onerror = reject;
  });
}

function normalizeTo43(src: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const targetW = 960;
      const targetH = 720;
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(src);
        return;
      }
      const imgRatio = img.width / img.height || 4 / 3;
      const slotRatio = targetW / targetH;
      let drawW = targetW;
      let drawH = targetH;
      let ox = 0;
      let oy = 0;
      if (imgRatio > slotRatio) {
        drawH = targetH;
        drawW = targetH * imgRatio;
        ox = -(drawW - targetW) / 2;
      } else {
        drawW = targetW;
        drawH = targetW / imgRatio;
        oy = -(drawH - targetH) / 2;
      }
      ctx.drawImage(img, ox, oy, drawW, drawH);
      resolve(canvas.toDataURL('image/jpeg', 0.94));
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });
}

function drawCoverSource(
  ctx: CanvasRenderingContext2D,
  source: HTMLImageElement | HTMLVideoElement,
  srcW: number,
  srcH: number,
  slot: { x: number; y: number; w: number; h: number },
  zoom = 1
) {
  const imgRatio = srcW / srcH || 4 / 3;
  const slotRatio = slot.w / slot.h;
  let drawW = slot.w * zoom;
  let drawH = slot.h * zoom;
  if (imgRatio > slotRatio) {
    drawH = slot.h * zoom;
    drawW = drawH * imgRatio;
  } else {
    drawW = slot.w * zoom;
    drawH = drawW / imgRatio;
  }
  const offsetX = slot.x + (slot.w - drawW) / 2;
  const offsetY = slot.y + (slot.h - drawH) / 2;
  ctx.drawImage(source, offsetX, offsetY, drawW, drawH);
}

async function preloadPlacedStickers(
  config: StripConfig
): Promise<Map<string, HTMLImageElement>> {
  const map = new Map<string, HTMLImageElement>();
  await Promise.all(
    config.stickers.map(async (stk) => {
      const def = getRakkaStickerById(stk.stickerId);
      const url = stk.customImageUrl ?? def?.imageUrl;
      if (!url || map.has(url)) return;
      try {
        const img = await loadImage(url);
        map.set(url, img);
      } catch {
        // skip unloaded sticker
      }
    })
  );
  return map;
}

function drawStickersAndTexts(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: StripConfig,
  stickerImages: Map<string, HTMLImageElement>,
  tplAspectHint?: 'strip' | 'grid' | 'wide'
) {
  const baseDivisor = tplAspectHint === 'wide' ? 780 : tplAspectHint === 'grid' ? 580 : 420;
  const scale = width / baseDivisor;

  for (const placed of config.stickers) {
    const def = getRakkaStickerById(placed.stickerId);
    const url = placed.customImageUrl ?? def?.imageUrl;
    const img = url ? stickerImages.get(url) : undefined;
    if (!img) continue;

    const cx = (placed.x / 100) * width;
    const cy = (placed.y / 100) * height;
    const boxSize = Math.round(placed.scale * 42 * scale);
    const natW = img.naturalWidth || img.width || boxSize;
    const natH = img.naturalHeight || img.height || boxSize;
    const aspect = natW / natH || 1;
    const drawW = aspect >= 1 ? boxSize : Math.round(boxSize * aspect);
    const drawH = aspect >= 1 ? Math.round(boxSize / aspect) : boxSize;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((placed.rotation * Math.PI) / 180);
    ctx.shadowColor = 'rgba(0,0,0,0.18)';
    ctx.shadowBlur = 4 * scale;
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  }

  for (const txt of config.texts) {
    const cx = (txt.x / 100) * width;
    const cy = (txt.y / 100) * height;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((txt.rotation * Math.PI) / 180);
    ctx.fillStyle = txt.color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const px = Math.round(txt.fontSize * (width / 220));
    ctx.font = `700 ${px}px "${txt.fontFamily}", Pretendard, sans-serif`;
    ctx.fillText(txt.text, 0, 0);
    ctx.restore();
  }
}

export interface RenderStripOptions {
  highRes?: boolean;
  format?: 'image/png' | 'image/jpeg';
  quality?: number;
}

export async function renderStripToDataUrl(
  photos: string[],
  config: StripConfig,
  options: RenderStripOptions = {}
): Promise<string> {
  const tpl =
    RAKKA_STRIP_TEMPLATES.find((t) => t.id === config.templateId) ??
    RAKKA_STRIP_TEMPLATES[0];

  const fourPhotos = Array.from({ length: 4 }, (_, i) => photos[i] ?? photos[0] ?? '');
  const processed: RakkaPhotoInput[] = await Promise.all(
    fourPhotos.map(async (src) => {
      const norm = await normalizeTo43(src);
      const filtered = await applyFilterToDataUrl(norm, config.filterId);
      return { dataUrl: filtered, width: 960, height: 720, timestamp: Date.now() };
    })
  );

  const baseDataUrl = await tpl.render(processed, config.frameColor);
  const baseImg = await loadImage(baseDataUrl);

  const scaleUp = options.highRes && baseImg.naturalWidth < 1000 ? 2 : 1.25;
  const width = Math.round(baseImg.naturalWidth * scaleUp);
  const height = Math.round(baseImg.naturalHeight * scaleUp);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D rendering context');
  }

  ctx.drawImage(baseImg, 0, 0, width, height);
  const stickerImages = await preloadPlacedStickers(config);
  drawStickersAndTexts(ctx, width, height, config, stickerImages, tpl.aspectHint);

  const format = options.format ?? 'image/png';
  return canvas.toDataURL(format, options.quality ?? 0.96);
}

export interface RenderedVideoResult {
  blob: Blob;
  url: string;
  extension: 'mp4' | 'webm' | 'gif';
}

export interface VideoFlipOptions {
  flipHorizontal?: boolean;
  flipVertical?: boolean;
  matchPhotoMirror?: boolean;
}

interface MotionRenderAssets {
  tpl: (typeof RAKKA_STRIP_TEMPLATES)[number];
  width: number;
  height: number;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  baseStripImg: HTMLImageElement;
  filterPreset: ReturnType<typeof getRakkaFilter>;
  stickerImages: Map<string, HTMLImageElement>;
  slots: ReturnType<typeof getTemplateSlotsForVideo>;
  loadedPhotos: (HTMLImageElement | null)[];
  loadedVideos: (HTMLVideoElement | null)[];
  hasVideoClips: boolean;
  cleanup: () => void;
}

async function prepareMotionRender(
  photos: string[],
  config: StripConfig,
  videoClips: (string | null)[],
  maxW: number,
  willReadFrequently = false
): Promise<MotionRenderAssets> {
  const tpl =
    RAKKA_STRIP_TEMPLATES.find((t) => t.id === config.templateId) ??
    RAKKA_STRIP_TEMPLATES[0];

  const fourPhotos = Array.from({ length: 4 }, (_, i) => photos[i] ?? photos[0] ?? '');
  const processed: RakkaPhotoInput[] = await Promise.all(
    fourPhotos.map(async (src) => {
      const norm = await normalizeTo43(src);
      const filtered = await applyFilterToDataUrl(norm, config.filterId);
      return { dataUrl: filtered, width: 720, height: 540, timestamp: Date.now() };
    })
  );

  const baseStripUrl = await tpl.render(processed, config.frameColor);
  const baseStripImg = await loadImage(baseStripUrl);

  const scaleFactor = baseStripImg.naturalWidth > maxW ? maxW / baseStripImg.naturalWidth : 1;
  const width = Math.round(baseStripImg.naturalWidth * scaleFactor);
  const height = Math.round(baseStripImg.naturalHeight * scaleFactor);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently });
  if (!ctx) throw new Error('Could not acquire 2D rendering context');

  const filterPreset = getRakkaFilter(config.filterId);
  const stickerImages = await preloadPlacedStickers(config);
  const slots = getTemplateSlotsForVideo(tpl.id, width, height);

  const loadedPhotos = await Promise.all(
    processed.map((p) => loadImage(p.dataUrl).catch(() => null))
  );
  const loadedVideos = await Promise.all(
    fourPhotos.map(async (_, idx) => {
      const clipUrl = videoClips[idx];
      if (!clipUrl) return null;
      try {
        const vid = await loadVideo(clipUrl);
        await vid.play().catch(() => {});
        return vid;
      } catch {
        return null;
      }
    })
  );

  const cleanup = () => {
    loadedVideos.forEach((v) => {
      if (v) {
        v.pause();
        v.src = '';
      }
    });
  };

  return {
    tpl,
    width,
    height,
    canvas,
    ctx,
    baseStripImg,
    filterPreset,
    stickerImages,
    slots,
    loadedPhotos,
    loadedVideos,
    hasVideoClips: loadedVideos.some(Boolean),
    cleanup,
  };
}

function paintMotionFrame(
  assets: MotionRenderAssets,
  config: StripConfig,
  progress: number,
  flipOptions: VideoFlipOptions
) {
  const {
    ctx,
    baseStripImg,
    width,
    height,
    slots,
    loadedVideos,
    loadedPhotos,
    filterPreset,
    stickerImages,
    tpl,
  } = assets;

  ctx.drawImage(baseStripImg, 0, 0, width, height);

  slots.forEach((slot, i) => {
    const vid = loadedVideos[i];
    const img = loadedPhotos[i] ?? loadedPhotos[0];

    ctx.save();
    if (slot.rotation) {
      const cx = slot.x + slot.w / 2;
      const cy = slot.y + slot.h / 2;
      ctx.translate(cx, cy);
      ctx.rotate((slot.rotation * Math.PI) / 180);
      ctx.translate(-cx, -cy);
    }
    ctx.beginPath();
    ctx.rect(slot.x + 2, slot.y + 2, slot.w - 4, slot.h - 4);
    ctx.clip();

    const isLiveVideo = Boolean(vid && vid.readyState >= 2 && vid.videoWidth > 0);
    const mirrorBaseH = isLiveVideo && Boolean(flipOptions.matchPhotoMirror);
    const effectiveFlipH = mirrorBaseH !== Boolean(flipOptions.flipHorizontal);
    const effectiveFlipV = Boolean(flipOptions.flipVertical);

    if (effectiveFlipH || effectiveFlipV) {
      const slotCx = slot.x + slot.w / 2;
      const slotCy = slot.y + slot.h / 2;
      ctx.translate(slotCx, slotCy);
      ctx.scale(effectiveFlipH ? -1 : 1, effectiveFlipV ? -1 : 1);
      ctx.translate(-slotCx, -slotCy);
    }

    if (isLiveVideo && vid) {
      ctx.filter = filterPreset.cssFilter || 'none';
      drawCoverSource(ctx, vid, vid.videoWidth, vid.videoHeight, slot, 1);
      ctx.filter = 'none';
    } else if (img) {
      const wave = Math.sin(progress * Math.PI * 2 + i * 1.1);
      const zoom = 1.03 + wave * 0.025;
      drawCoverSource(ctx, img, img.width, img.height, slot, zoom);
    }

    ctx.restore();
  });

  drawStickersAndTexts(ctx, width, height, config, stickerImages, tpl.aspectHint);
}

export async function renderStripVideoBlob(
  photos: string[],
  config: StripConfig,
  videoClips: (string | null)[] = [],
  onProgress?: (pct: number) => void,
  flipOptions: VideoFlipOptions = {}
): Promise<RenderedVideoResult> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Video recording is not supported in this browser.');
  }

  const assets = await prepareMotionRender(photos, config, videoClips, 900, false);

  try {
    const mimeCandidates = [
      'video/mp4;codecs=avc1',
      'video/mp4',
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
    ];
    const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? '';

    const stream = assets.canvas.captureStream(30);
    const recorder = mimeType
      ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 3_000_000 })
      : new MediaRecorder(stream);

    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    const durationMs = 4200;
    const startTime = performance.now();

    const stopPromise = new Promise<Blob>((resolve) => {
      recorder.onstop = () => {
        const type = mimeType || 'video/webm';
        resolve(new Blob(chunks, { type }));
      };
    });

    recorder.start(100);

    await new Promise<void>((resolve) => {
      const drawFrame = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / durationMs);
        onProgress?.(Math.round(progress * 100));

        paintMotionFrame(assets, config, progress, flipOptions);

        if (elapsed < durationMs) {
          requestAnimationFrame(drawFrame);
        } else {
          resolve();
        }
      };

      requestAnimationFrame(drawFrame);
    });

    recorder.stop();
    const blob = await stopPromise;
    const extension: 'mp4' | 'webm' = mimeType.includes('mp4') ? 'mp4' : 'webm';
    const url = URL.createObjectURL(blob);
    return { blob, url, extension };
  } finally {
    assets.cleanup();
  }
}

export async function renderStripGifBlob(
  photos: string[],
  config: StripConfig,
  videoClips: (string | null)[] = [],
  onProgress?: (pct: number) => void,
  flipOptions: VideoFlipOptions = {}
): Promise<RenderedVideoResult> {
  const assets = await prepareMotionRender(photos, config, videoClips, 460, true);

  try {
    const gif = GIFEncoder();
    const totalFrames = 20;
    const frameDelayMs = 100;

    for (let f = 0; f < totalFrames; f++) {
      const progress = f / totalFrames;
      paintMotionFrame(assets, config, progress, flipOptions);

      const { data } = assets.ctx.getImageData(0, 0, assets.width, assets.height);
      const palette = quantize(data, 256);
      const index = applyPalette(data, palette);
      gif.writeFrame(index, assets.width, assets.height, {
        palette,
        delay: frameDelayMs,
      });

      onProgress?.(Math.round(((f + 1) / totalFrames) * 100));
      await new Promise((r) =>
        window.setTimeout(r, assets.hasVideoClips ? frameDelayMs : 0)
      );
    }

    gif.finish();
    const bytes = gif.bytesView();
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const blob = new Blob([copy.buffer], { type: 'image/gif' });
    const url = URL.createObjectURL(blob);
    return { blob, url, extension: 'gif' };
  } finally {
    assets.cleanup();
  }
}
