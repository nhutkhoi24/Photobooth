import React, { useEffect, useRef, useState } from 'react';
import { Copy, RotateCw, Trash2 } from 'lucide-react';
import type { PlacedSticker, PlacedText, StripConfig } from '../types/photobooth';
import { getRakkaStickerById } from '../utils/rakkaStickers';
import { RAKKA_STRIP_TEMPLATES } from '../utils/rakkaTemplates';
import {
  getCachedStripUrl,
  makeStripCacheKey,
  renderTemplateCached,
} from '../utils/templateCache';

interface PhotoStripCanvasProps {
  photos: string[];
  config: StripConfig;
  widthPx?: number;
  allowEmptySlots?: boolean;
  interactive?: boolean;
  selectedItemUid?: string | null;
  onSelectItem?: (uid: string | null, type?: 'sticker' | 'text') => void;
  onUpdateSticker?: (uid: string, patch: Partial<PlacedSticker>, recordHistory?: boolean) => void;
  onDuplicateSticker?: (uid: string) => void;
  onDeleteSticker?: (uid: string) => void;
  onUpdateText?: (uid: string, patch: Partial<PlacedText>, recordHistory?: boolean) => void;
  onDeleteText?: (uid: string) => void;
  compareOriginal?: boolean;
  className?: string;
}

function decodeDataUrl(url: string): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = async () => {
      try {
        if (typeof img.decode === 'function') {
          await img.decode();
        }
      } catch {
        // ignore decode error
      }
      resolve();
    };
    img.onerror = () => resolve();
    img.src = url;
  });
}

function computeDisplayWidth(aspectHint: string | undefined, widthPx: number): number {
  if (aspectHint === 'wide') return Math.round(widthPx * 1.85);
  if (aspectHint === 'grid') return Math.round(widthPx * 1.38);
  return widthPx;
}

interface RenderedState {
  url: string;
  displayWidth: number;
  templateId: string;
  cacheKey: string;
}

export const PhotoStripCanvas: React.FC<PhotoStripCanvasProps> = ({
  photos,
  config,
  widthPx = 210,
  allowEmptySlots = false,
  interactive = false,
  selectedItemUid = null,
  onSelectItem,
  onUpdateSticker,
  onDuplicateSticker,
  onDeleteSticker,
  onUpdateText,
  onDeleteText,
  compareOriginal = false,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const tpl =
    RAKKA_STRIP_TEMPLATES.find((t) => t.id === config.templateId) ??
    RAKKA_STRIP_TEMPLATES[0];

  const targetWidth = computeDisplayWidth(tpl.aspectHint, widthPx);
  const activeFilter = compareOriginal ? 'none' : config.filterId;
  const cacheKey = makeStripCacheKey(
    tpl.id,
    photos,
    config.frameColor,
    activeFilter,
    allowEmptySlots
  );
  const cachedHit = getCachedStripUrl(cacheKey);

  const [asyncRendered, setAsyncRendered] = useState<RenderedState | null>(null);
  const [renderingKey, setRenderingKey] = useState<string | null>(null);
  const [dragging, setDragging] = useState<{
    uid: string;
    type: 'sticker' | 'text';
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  useEffect(() => {
    if (cachedHit) return;
    let cancelled = false;

    const render = async () => {
      setRenderingKey(cacheKey);
      try {
        const url = await renderTemplateCached(
          tpl.id,
          photos,
          config.frameColor,
          activeFilter,
          allowEmptySlots
        );
        if (!url || cancelled) return;
        await decodeDataUrl(url);
        if (!cancelled) {
          setAsyncRendered({ url, displayWidth: targetWidth, templateId: tpl.id, cacheKey });
        }
      } finally {
        if (!cancelled) {
          setRenderingKey((curr) => (curr === cacheKey ? null : curr));
        }
      }
    };

    void render();
    return () => {
      cancelled = true;
    };
  }, [cachedHit, cacheKey, tpl.id, photos, config.frameColor, activeFilter, allowEmptySlots, targetWidth]);

  const rendered: RenderedState | null = cachedHit
    ? { url: cachedHit, displayWidth: targetWidth, templateId: tpl.id, cacheKey }
    : asyncRendered;
  const isSwapping = !cachedHit && renderingKey === cacheKey;

  const activeDisplayWidth = rendered?.displayWidth ?? targetWidth;
  const scale = activeDisplayWidth / 420;

  const handlePointerDownItem = (
    e: React.PointerEvent,
    uid: string,
    type: 'sticker' | 'text',
    origX: number,
    origY: number
  ) => {
    if (!interactive) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    onSelectItem?.(uid, type);
    setDragging({
      uid,
      type,
      startX: e.clientX,
      startY: e.clientY,
      origX,
      origY,
    });
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const dxPct = ((e.clientX - dragging.startX) / rect.width) * 100;
    const dyPct = ((e.clientY - dragging.startY) / rect.height) * 100;
    const nextX = Math.max(-4, Math.min(104, dragging.origX + dxPct));
    const nextY = Math.max(-2, Math.min(102, dragging.origY + dyPct));

    if (dragging.type === 'sticker') {
      onUpdateSticker?.(dragging.uid, { x: nextX, y: nextY }, false);
    } else {
      onUpdateText?.(dragging.uid, { x: nextX, y: nextY }, false);
    }
  };

  const handlePointerUp = () => {
    if (dragging) setDragging(null);
  };

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onClick={() => interactive && onSelectItem?.(null)}
      style={{ width: `${activeDisplayWidth}px` }}
      className={`relative select-none overflow-visible shadow-[0_14px_34px_-12px_rgba(20,38,85,0.22)] bg-white transition-[width,transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isSwapping ? 'opacity-90 scale-[0.985]' : 'opacity-100 scale-100'
      } ${className}`}
    >
      {rendered ? (
        <img
          key={rendered.templateId}
          src={rendered.url}
          alt={tpl.name}
          draggable={false}
          decoding="sync"
          className="block w-full h-auto animate-frame-swap"
        />
      ) : (
        <div
          style={{ width: `${targetWidth}px`, height: `${Math.round(targetWidth * 2.4)}px` }}
          className="flex items-center justify-center bg-white text-xs text-[#646B78]"
        >
          ...
        </div>
      )}

      {/* Placed Stickers Overlay (OpenMoji SVG & Custom Die-Cut PNGs) */}
      {config.stickers.map((stk) => {
        const def = getRakkaStickerById(stk.stickerId);
        const imgSrc = stk.customImageUrl ?? def?.imageUrl;
        if (!imgSrc) return null;
        const isSelected = interactive && selectedItemUid === stk.uid;
        const boxSize = Math.max(22, Math.round(stk.scale * 42 * scale));

        return (
          <div
            key={stk.uid}
            onPointerDown={(e) =>
              handlePointerDownItem(e, stk.uid, 'sticker', stk.x, stk.y)
            }
            onClick={(e) => e.stopPropagation()}
            style={{
              left: `${stk.x}%`,
              top: `${stk.y}%`,
              width: `${boxSize}px`,
              height: `${boxSize}px`,
              transform: `translate(-50%, -50%) rotate(${stk.rotation}deg)`,
            }}
            className={`absolute z-20 ${
              interactive ? 'touch-none cursor-grab active:cursor-grabbing' : 'pointer-events-none'
            }`}
          >
            <img
              src={imgSrc}
              alt={def?.label ?? 'sticker'}
              draggable={false}
              className="w-full h-full object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.18)]"
            />

            {isSelected && (
              <>
                <div className="pointer-events-none absolute -inset-1.5 border-[1.5px] border-white shadow-[0_0_0_1px_rgba(24,26,31,0.22)]">
                  <span className="absolute -top-1 -left-1 h-2 w-2 bg-white border border-[#181A1F]/30" />
                  <span className="absolute -top-1 -right-1 h-2 w-2 bg-white border border-[#181A1F]/30" />
                  <span className="absolute -bottom-1 -left-1 h-2 w-2 bg-white border border-[#181A1F]/30" />
                  <span className="absolute -bottom-1 -right-1 h-2 w-2 bg-white border border-[#181A1F]/30" />
                </div>
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className="absolute -top-8 left-1/2 -translate-x-1/2 flex items-center gap-0.5 rounded-lg bg-white px-1 py-0.5 shadow-md border border-[#E5E9F2]"
                >
                  <button
                    type="button"
                    title="Rotate +15°"
                    onClick={() =>
                      onUpdateSticker?.(stk.uid, { rotation: (stk.rotation + 15) % 360 })
                    }
                    className="p-1 rounded hover:bg-[#F3F4F6] text-[#181A1F]"
                  >
                    <RotateCw className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    title="Duplicate"
                    onClick={() => onDuplicateSticker?.(stk.uid)}
                    className="p-1 rounded hover:bg-[#F3F4F6] text-[#181A1F]"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    title="Delete"
                    onClick={() => onDeleteSticker?.(stk.uid)}
                    className="p-1 rounded hover:bg-rose-50 text-rose-600"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </>
            )}
          </div>
        );
      })}

      {/* Placed Custom Texts Overlay */}
      {config.texts.map((txt) => {
        const isSelected = interactive && selectedItemUid === txt.uid;
        return (
          <div
            key={txt.uid}
            onPointerDown={(e) =>
              handlePointerDownItem(e, txt.uid, 'text', txt.x, txt.y)
            }
            onClick={(e) => e.stopPropagation()}
            style={{
              left: `${txt.x}%`,
              top: `${txt.y}%`,
              color: txt.color,
              fontFamily: txt.fontFamily,
              fontSize: `${Math.max(10, txt.fontSize * (activeDisplayWidth / 220))}px`,
              transform: `translate(-50%, -50%) rotate(${txt.rotation}deg)`,
            }}
            className={`absolute z-20 whitespace-nowrap font-bold drop-shadow-[0_1px_2px_rgba(255,255,255,0.85)] ${
              interactive ? 'touch-none cursor-grab active:cursor-grabbing' : 'pointer-events-none'
            }`}
          >
            {txt.text}
            {isSelected && (
              <>
                <span className="pointer-events-none absolute -inset-1 border-[1.5px] border-white shadow-[0_0_0_1px_rgba(24,26,31,0.22)]" />
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => onDeleteText?.(txt.uid)}
                  className="ml-1.5 inline-flex items-center justify-center rounded bg-white p-0.5 text-rose-600 shadow border border-[#E5E9F2]"
                  title="Delete text"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
};
