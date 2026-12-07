import { applyFilterToDataUrl, type RakkaFilterId } from './rakkaFilters';
import { RAKKA_STRIP_TEMPLATES, type RakkaPhotoInput } from './rakkaTemplates';

const MAX_PHOTO_CACHE = 16;
const MAX_STRIP_CACHE = 48;
const PROCESSED_PHOTOS_CACHE = new Map<string, Promise<RakkaPhotoInput[]>>();
const STRIP_URL_CACHE = new Map<string, string>();

function setBounded<K, V>(map: Map<K, V>, key: K, val: V, limit: number) {
  if (map.has(key)) map.delete(key);
  map.set(key, val);
  while (map.size > limit) {
    const oldest = map.keys().next().value;
    if (oldest !== undefined) map.delete(oldest);
    else break;
  }
}

function normalizeTo43(src: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const targetW = 720;
      const targetH = 540;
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
      resolve(canvas.toDataURL('image/jpeg', 0.92));
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });
}

function makeSlotPlaceholder(index: number): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360" viewBox="0 0 480 360">
    <rect width="480" height="360" fill="#F3F4F6"/>
    <text x="240" y="190" text-anchor="middle" font-family="Inter, sans-serif" font-weight="600" font-size="36" fill="#9CA3AF">#${index + 1}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function makePhotosKey(
  photos: string[],
  filterId: RakkaFilterId,
  allowEmptySlots: boolean
): string {
  const slots = Array.from({ length: 4 }, (_, i) => {
    const p = photos[i];
    if (!p) {
      return allowEmptySlots
        ? `empty-${i}`
        : photos[0]
          ? `dup-${photos[0].length}-${photos[0].slice(0, 28)}-${photos[0].slice(-20)}`
          : `empty-${i}`;
    }
    return `${p.length}-${p.slice(0, 28)}-${p.slice(-20)}`;
  }).join('|');
  return `${filterId}|${allowEmptySlots ? '1' : '0'}|${slots}`;
}

export function makeStripCacheKey(
  templateId: string,
  photos: string[],
  frameColor: string | undefined,
  filterId: RakkaFilterId,
  allowEmptySlots: boolean
): string {
  const tpl =
    RAKKA_STRIP_TEMPLATES.find((t) => t.id === templateId) ?? RAKKA_STRIP_TEMPLATES[0];
  const colorKey = tpl.supportsFrameColor ? (frameColor ?? '') : '';
  return `${tpl.id}|${colorKey}|${makePhotosKey(photos, filterId, allowEmptySlots)}`;
}

export function getCachedStripUrl(cacheKey: string): string | undefined {
  return STRIP_URL_CACHE.get(cacheKey);
}

function getProcessedPhotosCached(
  photos: string[],
  activeFilter: RakkaFilterId,
  allowEmptySlots: boolean
): Promise<RakkaPhotoInput[]> {
  const key = makePhotosKey(photos, activeFilter, allowEmptySlots);
  const existing = PROCESSED_PHOTOS_CACHE.get(key);
  if (existing) return existing;

  const promise = (async () => {
    const fourPhotos = Array.from({ length: 4 }, (_, i) => {
      if (photos[i]) return photos[i];
      if (allowEmptySlots) return makeSlotPlaceholder(i);
      return photos[0] ?? makeSlotPlaceholder(i);
    });

    return Promise.all(
      fourPhotos.map(async (src, idx) => {
        const isPlaceholder = allowEmptySlots && !photos[idx];
        const norm = await normalizeTo43(src);
        const filtered = isPlaceholder
          ? norm
          : await applyFilterToDataUrl(norm, activeFilter);
        return { dataUrl: filtered, width: 720, height: 540, timestamp: Date.now() };
      })
    );
  })();

  setBounded(PROCESSED_PHOTOS_CACHE, key, promise, MAX_PHOTO_CACHE);
  return promise;
}

export async function renderTemplateCached(
  templateId: string,
  photos: string[],
  frameColor: string | undefined,
  filterId: RakkaFilterId = 'none',
  allowEmptySlots = false
): Promise<string> {
  const tpl =
    RAKKA_STRIP_TEMPLATES.find((t) => t.id === templateId) ?? RAKKA_STRIP_TEMPLATES[0];
  const cacheKey = makeStripCacheKey(
    tpl.id,
    photos,
    frameColor,
    filterId,
    allowEmptySlots
  );

  const cached = STRIP_URL_CACHE.get(cacheKey);
  if (cached) return cached;

  const processed = await getProcessedPhotosCached(photos, filterId, allowEmptySlots);
  const validPhotos = processed.filter((p) => Boolean(p.dataUrl));
  if (validPhotos.length !== 4) return '';

  const url = await tpl.render(validPhotos, frameColor);
  setBounded(STRIP_URL_CACHE, cacheKey, url, MAX_STRIP_CACHE);
  return url;
}
