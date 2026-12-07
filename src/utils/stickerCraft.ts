// Ported & adapted from Leochens/StickerCraft (packages/core/src/imageProcessing.ts)
// Edge flood-fill background cleanup + automatic white die-cut sticker outline.

type RGB = { r: number; g: number; b: number };

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function getEdgePositions(width: number, height: number): number[] {
  const pos: number[] = [];
  for (let x = 0; x < width; x++) {
    pos.push(x);
    pos.push((height - 1) * width + x);
  }
  for (let y = 1; y < height - 1; y++) {
    pos.push(y * width);
    pos.push(y * width + width - 1);
  }
  return pos;
}

function getDominantEdgeColors(data: Uint8ClampedArray, w: number, h: number): RGB[] {
  const buckets = new Map<string, { count: number; r: number; g: number; b: number }>();
  const edges = getEdgePositions(w, h);
  for (const pos of edges) {
    const idx = pos * 4;
    if (data[idx + 3] <= 20) continue;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const key = `${r >> 4},${g >> 4},${b >> 4}`;
    const bkt = buckets.get(key) ?? { count: 0, r: 0, g: 0, b: 0 };
    bkt.count += 1;
    bkt.r += r;
    bkt.g += g;
    bkt.b += b;
    buckets.set(key, bkt);
  }
  const minCount = Math.max(2, Math.floor(edges.length * 0.03));
  return [...buckets.values()]
    .filter((b) => b.count >= minCount)
    .sort((a, b) => b.count - a.count)
    .slice(0, 3)
    .map((b) => ({
      r: Math.round(b.r / b.count),
      g: Math.round(b.g / b.count),
      b: Math.round(b.b / b.count),
    }));
}

function hasAlphaBackground(data: Uint8ClampedArray, w: number, h: number): boolean {
  const edges = getEdgePositions(w, h);
  let transparentEdges = 0;
  for (const pos of edges) {
    if (data[pos * 4 + 3] <= 12) transparentEdges += 1;
  }
  return transparentEdges / edges.length >= 0.15;
}

/**
 * Converts an uploaded image/PNG into a crisp die-cut sticker with transparent background
 * and a clean white vinyl sticker border.
 */
export async function createDieCutStickerFromDataUrl(src: string): Promise<string> {
  const img = await loadImage(src);
  const maxDim = 280;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const w = Math.max(32, Math.round((img.naturalWidth || 200) * scale));
  const h = Math.max(32, Math.round((img.naturalHeight || 200) * scale));

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const wCtx = work.getContext('2d');
  if (!wCtx) return src;
  wCtx.drawImage(img, 0, 0, w, h);

  const imageData = wCtx.getImageData(0, 0, w, h);
  const { data } = imageData;

  if (!hasAlphaBackground(data, w, h)) {
    const candidates = getDominantEdgeColors(data, w, h);
    const tol = 46;
    const visited = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let head = 0;
    let tail = 0;

    const matches = (pos: number) => {
      const idx = pos * 4;
      if (data[idx + 3] <= 10) return true;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      return candidates.some(
        (c) => Math.abs(r - c.r) <= tol && Math.abs(g - c.g) <= tol && Math.abs(b - c.b) <= tol
      );
    };

    const enqueue = (pos: number) => {
      if (visited[pos] || !matches(pos)) return;
      visited[pos] = 1;
      queue[tail++] = pos;
    };

    getEdgePositions(w, h).forEach(enqueue);

    while (head < tail) {
      const pos = queue[head++];
      data[pos * 4 + 3] = 0;
      const x = pos % w;
      const y = Math.floor(pos / w);
      if (x > 0) enqueue(pos - 1);
      if (x < w - 1) enqueue(pos + 1);
      if (y > 0) enqueue(pos - w);
      if (y < h - 1) enqueue(pos + w);
    }
    wCtx.putImageData(imageData, 0, 0);
  }

  // Add crisp white die-cut vinyl border around the subject
  const pad = 16;
  const out = document.createElement('canvas');
  out.width = w + pad * 2;
  out.height = h + pad * 2;
  const oCtx = out.getContext('2d');
  if (!oCtx) return work.toDataURL('image/png');

  // Create solid white silhouette stamp for clean outline
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = w;
  maskCanvas.height = h;
  const mCtx = maskCanvas.getContext('2d');
  if (mCtx) {
    mCtx.drawImage(work, 0, 0);
    mCtx.globalCompositeOperation = 'source-in';
    mCtx.fillStyle = '#FFFFFF';
    mCtx.fillRect(0, 0, w, h);

    const outlineRadius = 8;
    const steps = 16;
    for (let i = 0; i < steps; i++) {
      const angle = (i / steps) * Math.PI * 2;
      oCtx.drawImage(
        maskCanvas,
        pad + Math.cos(angle) * outlineRadius,
        pad + Math.sin(angle) * outlineRadius
      );
    }
    oCtx.drawImage(maskCanvas, pad, pad);
  }

  oCtx.drawImage(work, pad, pad);
  return out.toDataURL('image/png');
}
