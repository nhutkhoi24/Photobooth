// Unified clean frame templates from Zyttal/Photobooth, robert-schmidt/open-photo-booth & PhotoboothProject

export interface RakkaPhotoInput {
  dataUrl: string;
  timestamp?: number;
  width?: number;
  height?: number;
}

export interface TemplateSlotRect {
  x: number;
  y: number;
  w: number;
  h: number;
  rotation?: number;
}

export interface RakkaStripTemplate {
  id: string;
  name: string;
  emoji: string;
  description: string;
  category: 'Snoopy & Collage' | 'Booth Grid' | 'Photobooth';
  aspectHint?: 'strip' | 'grid' | 'wide';
  slotsCount: number;
  supportsFrameColor?: boolean;
  defaultBgColor?: string;
  render: (photos: RakkaPhotoInput[], frameColorOverride?: string) => Promise<string>;
}

const IMAGE_PROMISE_CACHE = new Map<string, Promise<HTMLImageElement>>();

function loadImage(src: string): Promise<HTMLImageElement> {
  if (!src.startsWith('data:')) {
    const cached = IMAGE_PROMISE_CACHE.get(src);
    if (cached) return cached;
  }

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = async () => {
      try {
        if (typeof img.decode === 'function') {
          await img.decode();
        }
      } catch {
        // decode fallback ignored
      }
      resolve(img);
    };
    img.onerror = (err) => {
      IMAGE_PROMISE_CACHE.delete(src);
      reject(err);
    };
    img.src = src;
  });

  if (!src.startsWith('data:')) {
    IMAGE_PROMISE_CACHE.set(src, promise);
  }
  return promise;
}

let assetsPreloaded = false;
export function preloadTemplateAssets(): void {
  if (assetsPreloaded || typeof window === 'undefined') return;
  assetsPreloaded = true;
  Object.values(ZYTTAL_SPECS).forEach((spec) => {
    if (spec.bgImage) void loadImage(spec.bgImage).catch(() => {});
    if (spec.overlay) void loadImage(spec.overlay).catch(() => {});
  });
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return [canvas, canvas.getContext('2d')!];
}

function loadAllPhotos(photos: RakkaPhotoInput[]): Promise<HTMLImageElement[]> {
  return Promise.all(photos.map((p) => loadImage(p.dataUrl)));
}

function getTimestamp(photos: RakkaPhotoInput[]): number {
  return photos[0]?.timestamp ?? Date.now();
}

function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function drawImgCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const ir = (img.naturalWidth || img.width) / (img.naturalHeight || img.height) || 4 / 3;
  const sr = w / h;
  let dw = w;
  let dh = h;
  let ox = x;
  let oy = y;
  if (ir > sr) {
    dh = h;
    dw = h * ir;
    ox = x - (dw - w) / 2;
  } else {
    dw = w;
    dh = w / ir;
    oy = y - (dh - h) / 2;
  }
  ctx.drawImage(img, ox, oy, dw, dh);
}

function isDarkHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 < 140;
}

interface OverlayFrameSpec {
  width: number;
  height: number;
  bgImage?: string;
  bgColor?: string;
  overlay?: string;
  slots: TemplateSlotRect[];
}

const ZYTTAL_SPECS: Record<string, OverlayFrameSpec> = {
  'snoopy-tiles': {
    width: 707,
    height: 2000,
    bgImage: '/frames/snoopy-tiles.png',
    slots: [
      { x: 33, y: 148, w: 641, h: 470 },
      { x: 33, y: 680, w: 641, h: 470 },
      { x: 33, y: 1212, w: 641, h: 470 },
    ],
  },
  'snoopy-stars': {
    width: 707,
    height: 2000,
    bgImage: '/frames/snoopy-stars.png',
    slots: [
      { x: 33, y: 145, w: 641, h: 472 },
      { x: 33, y: 686, w: 641, h: 472 },
      { x: 33, y: 1227, w: 641, h: 472 },
    ],
  },
  'snoopy-space': {
    width: 707,
    height: 2000,
    bgImage: '/frames/snoopy-space.png',
    slots: [
      { x: 35, y: 147, w: 637, h: 468 },
      { x: 35, y: 688, w: 637, h: 468 },
      { x: 35, y: 1229, w: 637, h: 468 },
    ],
  },
  'strip-classic': {
    width: 600,
    height: 1800,
    bgColor: '#1A3C8F',
    slots: [
      { x: 40, y: 44, w: 520, h: 386 },
      { x: 40, y: 460, w: 520, h: 386 },
      { x: 40, y: 876, w: 520, h: 386 },
      { x: 40, y: 1292, w: 520, h: 386 },
    ],
  },
  polaroid: {
    width: 800,
    height: 960,
    bgColor: '#f4f1ea',
    overlay: '/frames/polaroid.svg',
    slots: [{ x: 60, y: 60, w: 680, h: 680 }],
  },
  'collage-3': {
    width: 1200,
    height: 800,
    bgColor: '#1e1e26',
    overlay: '/frames/collage-3.svg',
    slots: [
      { x: 40, y: 100, w: 560, h: 660 },
      { x: 620, y: 100, w: 540, h: 310, rotation: -2 },
      { x: 620, y: 440, w: 540, h: 320, rotation: 1.5 },
    ],
  },
  'pb-wood': {
    width: 1280,
    height: 853,
    bgColor: '#FFFFFF',
    overlay: '/frames/pb-wood.png',
    slots: [{ x: 24, y: 24, w: 1232, h: 805 }],
  },
  'pb-danger': {
    width: 1280,
    height: 853,
    bgColor: '#FFFFFF',
    overlay: '/frames/pb-danger.png',
    slots: [{ x: 24, y: 24, w: 1232, h: 805 }],
  },
};

function makeZyttalRenderer(id: string) {
  return async (photos: RakkaPhotoInput[], frameColorOverride?: string): Promise<string> => {
    const spec = ZYTTAL_SPECS[id];
    const [canvas, ctx] = makeCanvas(spec.width, spec.height);
    const imgs = await loadAllPhotos(photos);

    const bgColor = frameColorOverride ?? spec.bgColor;
    if (bgColor) {
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, spec.width, spec.height);
    }
    if (spec.bgImage) {
      try {
        const bg = await loadImage(spec.bgImage);
        ctx.drawImage(bg, 0, 0, spec.width, spec.height);
      } catch {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, spec.width, spec.height);
      }
    }

    spec.slots.forEach((slot, i) => {
      const img = imgs[i] ?? imgs[0];
      if (!img) return;
      ctx.save();
      if (slot.rotation) {
        const cx = slot.x + slot.w / 2;
        const cy = slot.y + slot.h / 2;
        ctx.translate(cx, cy);
        ctx.rotate((slot.rotation * Math.PI) / 180);
        ctx.translate(-cx, -cy);
      }
      ctx.beginPath();
      ctx.rect(slot.x, slot.y, slot.w, slot.h);
      ctx.clip();
      drawImgCover(ctx, img, slot.x, slot.y, slot.w, slot.h);
      ctx.restore();
    });

    if (id === 'strip-classic') {
      const ink = bgColor && isDarkHex(bgColor) ? '#FFFFFF' : '#181A1F';
      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      ctx.font = '600 22px "Inter", sans-serif';
      ctx.fillText('★  MEMORIES  ★', spec.width / 2, 1732);
      ctx.globalAlpha = 0.72;
      ctx.font = '500 15px monospace';
      ctx.fillText(formatDate(getTimestamp(photos)), spec.width / 2, 1766);
      ctx.globalAlpha = 1;
    } else if (spec.overlay) {
      try {
        const ov = await loadImage(spec.overlay);
        ctx.drawImage(ov, 0, 0, spec.width, spec.height);
      } catch {
        // ignore missing overlay
      }
    }

    return canvas.toDataURL('image/png');
  };
}

const renderGridFour = async (
  photos: RakkaPhotoInput[],
  frameColorOverride?: string
): Promise<string> => {
  const W = 600;
  const H = 900;
  const [canvas, ctx] = makeCanvas(W, H);
  const imgs = await loadAllPhotos(photos);

  const bg = frameColorOverride ?? '#FFFFFF';
  const dark = isDarkHex(bg);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const slots: TemplateSlotRect[] = [
    { x: 20, y: 20, w: 275, h: 350 },
    { x: 305, y: 20, w: 275, h: 350 },
    { x: 20, y: 380, w: 275, h: 350 },
    { x: 305, y: 380, w: 275, h: 350 },
  ];

  slots.forEach((slot, i) => {
    const img = imgs[i] ?? imgs[0];
    if (!img) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(slot.x, slot.y, slot.w, slot.h);
    ctx.clip();
    drawImgCover(ctx, img, slot.x, slot.y, slot.w, slot.h);
    ctx.restore();
  });

  ctx.fillStyle = dark ? '#FFFFFF' : '#181A1F';
  ctx.font = '600 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('MEMORIES', W / 2, 795);

  ctx.fillStyle = dark ? 'rgba(255,255,255,0.72)' : '#646B78';
  ctx.font = '15px monospace';
  ctx.fillText(formatDate(getTimestamp(photos)), W / 2, 835);

  return canvas.toDataURL('image/png');
};

const renderPostcard13 = async (
  photos: RakkaPhotoInput[],
  frameColorOverride?: string
): Promise<string> => {
  const W = 900;
  const H = 600;
  const [canvas, ctx] = makeCanvas(W, H);
  const imgs = await loadAllPhotos(photos);

  const bg = frameColorOverride ?? '#181A1F';
  const dark = isDarkHex(bg);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const slots: TemplateSlotRect[] = [
    { x: 20, y: 20, w: 570, h: 380 },
    { x: 610, y: 20, w: 270, h: 180 },
    { x: 610, y: 210, w: 270, h: 180 },
    { x: 610, y: 400, w: 270, h: 180 },
  ];

  slots.forEach((slot, i) => {
    const img = imgs[i] ?? imgs[0];
    if (!img) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(slot.x, slot.y, slot.w, slot.h);
    ctx.clip();
    drawImgCover(ctx, img, slot.x, slot.y, slot.w, slot.h);
    ctx.restore();
  });

  ctx.fillStyle = dark ? '#FFFFFF' : '#181A1F';
  ctx.font = '600 32px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('FOUR CUT STUDIO', 305, 475);

  ctx.fillStyle = dark ? 'rgba(255,255,255,0.72)' : '#646B78';
  ctx.font = '17px monospace';
  ctx.fillText(formatDate(getTimestamp(photos)), 305, 520);

  return canvas.toDataURL('image/png');
};

const renderEditorial13 = async (
  photos: RakkaPhotoInput[],
  frameColorOverride?: string
): Promise<string> => {
  const W = 800;
  const H = 1200;
  const [canvas, ctx] = makeCanvas(W, H);
  const imgs = await loadAllPhotos(photos);

  const bg = frameColorOverride ?? '#FFFFFF';
  const dark = isDarkHex(bg);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const slots: TemplateSlotRect[] = [
    { x: 64, y: 34, w: 398, h: 597 },
    { x: 494, y: 34, w: 244, h: 366 },
    { x: 494, y: 417, w: 244, h: 366 },
    { x: 494, y: 800, w: 244, h: 366 },
  ];

  slots.forEach((slot, i) => {
    const img = imgs[i] ?? imgs[0];
    if (!img) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(slot.x, slot.y, slot.w, slot.h);
    ctx.clip();
    drawImgCover(ctx, img, slot.x, slot.y, slot.w, slot.h);
    ctx.restore();
  });

  ctx.fillStyle = dark ? '#FFFFFF' : '#181A1F';
  ctx.font = '600 32px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('MEMORIES', 263, 895);

  ctx.fillStyle = dark ? 'rgba(255,255,255,0.72)' : '#646B78';
  ctx.font = '18px monospace';
  ctx.fillText(formatDate(getTimestamp(photos)), 263, 940);

  return canvas.toDataURL('image/png');
};

const renderWide13 = async (
  photos: RakkaPhotoInput[],
  frameColorOverride?: string
): Promise<string> => {
  const W = 900;
  const H = 600;
  const [canvas, ctx] = makeCanvas(W, H);
  const imgs = await loadAllPhotos(photos);

  const bg = frameColorOverride ?? '#F6F8FC';
  const dark = isDarkHex(bg);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const slots: TemplateSlotRect[] = [
    { x: 427, y: 48, w: 448, h: 299 },
    { x: 25, y: 371, w: 275, h: 183 },
    { x: 313, y: 371, w: 275, h: 183 },
    { x: 600, y: 371, w: 275, h: 183 },
  ];

  slots.forEach((slot, i) => {
    const img = imgs[i] ?? imgs[0];
    if (!img) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(slot.x, slot.y, slot.w, slot.h);
    ctx.clip();
    drawImgCover(ctx, img, slot.x, slot.y, slot.w, slot.h);
    ctx.restore();
  });

  ctx.fillStyle = dark ? '#FFFFFF' : '#181A1F';
  ctx.font = '600 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('FOUR CUT', 226, 185);

  ctx.fillStyle = dark ? 'rgba(255,255,255,0.72)' : '#646B78';
  ctx.font = '17px monospace';
  ctx.fillText(formatDate(getTimestamp(photos)), 226, 230);

  return canvas.toDataURL('image/png');
};

export function getTemplateSlotsForVideo(
  templateId: string,
  width: number,
  height: number
): TemplateSlotRect[] {
  if (templateId in ZYTTAL_SPECS) {
    const spec = ZYTTAL_SPECS[templateId];
    const sx = width / spec.width;
    const sy = height / spec.height;
    return spec.slots.map((s) => ({
      x: s.x * sx,
      y: s.y * sy,
      w: s.w * sx,
      h: s.h * sy,
      rotation: s.rotation,
    }));
  }
  if (templateId === 'grid-4') {
    const sx = width / 600;
    const sy = height / 900;
    return [
      { x: 20 * sx, y: 20 * sy, w: 275 * sx, h: 350 * sy },
      { x: 305 * sx, y: 20 * sy, w: 275 * sx, h: 350 * sy },
      { x: 20 * sx, y: 380 * sy, w: 275 * sx, h: 350 * sy },
      { x: 305 * sx, y: 380 * sy, w: 275 * sx, h: 350 * sy },
    ];
  }
  if (templateId === 'postcard-13') {
    const sx = width / 900;
    const sy = height / 600;
    return [
      { x: 20 * sx, y: 20 * sy, w: 570 * sx, h: 380 * sy },
      { x: 610 * sx, y: 20 * sy, w: 270 * sx, h: 180 * sy },
      { x: 610 * sx, y: 210 * sy, w: 270 * sx, h: 180 * sy },
      { x: 610 * sx, y: 400 * sy, w: 270 * sx, h: 180 * sy },
    ];
  }
  if (templateId === 'pb-editorial-13') {
    const sx = width / 800;
    const sy = height / 1200;
    return [
      { x: 64 * sx, y: 34 * sy, w: 398 * sx, h: 597 * sy },
      { x: 494 * sx, y: 34 * sy, w: 244 * sx, h: 366 * sy },
      { x: 494 * sx, y: 417 * sy, w: 244 * sx, h: 366 * sy },
      { x: 494 * sx, y: 800 * sy, w: 244 * sx, h: 366 * sy },
    ];
  }
  if (templateId === 'pb-wide-13') {
    const sx = width / 900;
    const sy = height / 600;
    return [
      { x: 427 * sx, y: 48 * sy, w: 448 * sx, h: 299 * sy },
      { x: 25 * sx, y: 371 * sy, w: 275 * sx, h: 183 * sy },
      { x: 313 * sx, y: 371 * sy, w: 275 * sx, h: 183 * sy },
      { x: 600 * sx, y: 371 * sy, w: 275 * sx, h: 183 * sy },
    ];
  }
  return [];
}

export const RAKKA_STRIP_TEMPLATES: RakkaStripTemplate[] = [
  {
    id: 'strip-classic',
    category: 'Snoopy & Collage',
    name: 'Classic Strip',
    emoji: '🎞️',
    description: '4-cut studio strip (đổi màu khung)',
    slotsCount: 4,
    supportsFrameColor: true,
    defaultBgColor: '#1A3C8F',
    render: makeZyttalRenderer('strip-classic'),
  },
  {
    id: 'snoopy-tiles',
    category: 'Snoopy & Collage',
    name: 'Snoopy Diner',
    emoji: '🐶',
    description: 'Snoopy retro diner 3-cut',
    slotsCount: 3,
    render: makeZyttalRenderer('snoopy-tiles'),
  },
  {
    id: 'snoopy-stars',
    category: 'Snoopy & Collage',
    name: 'Snoopy Stars',
    emoji: '⭐',
    description: 'Snoopy night stars 3-cut',
    slotsCount: 3,
    render: makeZyttalRenderer('snoopy-stars'),
  },
  {
    id: 'snoopy-space',
    category: 'Snoopy & Collage',
    name: 'Snoopy Space',
    emoji: '🚀',
    description: 'Snoopy space adventure 3-cut',
    slotsCount: 3,
    render: makeZyttalRenderer('snoopy-space'),
  },
  {
    id: 'polaroid',
    category: 'Snoopy & Collage',
    name: 'Polaroid',
    emoji: '📷',
    description: 'Single instant polaroid',
    aspectHint: 'grid',
    slotsCount: 1,
    supportsFrameColor: true,
    defaultBgColor: '#f4f1ea',
    render: makeZyttalRenderer('polaroid'),
  },
  {
    id: 'collage-3',
    category: 'Snoopy & Collage',
    name: 'Trio Collage',
    emoji: '🖼️',
    description: '3-photo landscape collage',
    aspectHint: 'wide',
    slotsCount: 3,
    supportsFrameColor: true,
    defaultBgColor: '#1e1e26',
    render: makeZyttalRenderer('collage-3'),
  },
  {
    id: 'grid-4',
    category: 'Booth Grid',
    name: 'Grid 2×2',
    emoji: '⊞',
    description: '2×2 studio grid (đổi màu khung)',
    aspectHint: 'grid',
    slotsCount: 4,
    supportsFrameColor: true,
    defaultBgColor: '#FFFFFF',
    render: renderGridFour,
  },
  {
    id: 'postcard-13',
    category: 'Booth Grid',
    name: 'Postcard 1+3',
    emoji: '✉️',
    description: '1 large + 3 mini cuts',
    aspectHint: 'wide',
    slotsCount: 4,
    supportsFrameColor: true,
    defaultBgColor: '#181A1F',
    render: renderPostcard13,
  },
  {
    id: 'pb-editorial-13',
    category: 'Photobooth',
    name: 'Editorial 1+3',
    emoji: '📰',
    description: '1+3 portrait collage (đổi màu khung)',
    aspectHint: 'grid',
    slotsCount: 4,
    supportsFrameColor: true,
    defaultBgColor: '#FFFFFF',
    render: renderEditorial13,
  },
  {
    id: 'pb-wide-13',
    category: 'Photobooth',
    name: 'Magazine 1+3',
    emoji: '📸',
    description: '1+3 wide collage (đổi màu khung)',
    aspectHint: 'wide',
    slotsCount: 4,
    supportsFrameColor: true,
    defaultBgColor: '#F6F8FC',
    render: renderWide13,
  },
  {
    id: 'pb-wood',
    category: 'Photobooth',
    name: 'Wood Frame',
    emoji: '🪵',
    description: 'Khung viền gỗ cổ điển 1 cut',
    aspectHint: 'wide',
    slotsCount: 1,
    render: makeZyttalRenderer('pb-wood'),
  },
  {
    id: 'pb-danger',
    category: 'Photobooth',
    name: 'Danger Frame',
    emoji: '🚧',
    description: 'Khung viền sọc vàng đen 1 cut',
    aspectHint: 'wide',
    slotsCount: 1,
    render: makeZyttalRenderer('pb-danger'),
  },
];
