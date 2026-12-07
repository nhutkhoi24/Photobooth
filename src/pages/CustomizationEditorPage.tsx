import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Copy,
  ImagePlus,
  Loader2,
  Plus,
  RotateCcw,
  Trash2,
  Undo2,
} from 'lucide-react';
import { FilterPicker } from '../components/FilterPicker';
import { PhotoStripCanvas } from '../components/PhotoStripCanvas';
import { usePhotobooth } from '../context/PhotoboothContext';
import { useIsMobile } from '../hooks/useIsMobile';
import type { TextFontStyle } from '../types/photobooth';
import {
  getRakkaStickerById,
  RAKKA_STICKER_CATEGORIES,
  RAKKA_STICKERS,
  type RakkaStickerCategory,
} from '../utils/rakkaStickers';
import { createDieCutStickerFromDataUrl } from '../utils/stickerCraft';

const FRAME_SWATCHES = [
  { name: 'Cobalt Blue', color: '#1A3C8F' },
  { name: 'Baby Pink', color: '#FBC5EC' },
  { name: 'Sky Blue', color: '#C7DFFA' },
  { name: 'Lavender', color: '#B7A5F7' },
  { name: 'Cream', color: '#FFDCA8' },
  { name: 'White', color: '#FFFFFF' },
  { name: 'Black', color: '#181A1F' },
];

type EditorTab = 'stickers' | 'filter' | 'text';

export const CustomizationEditorPage: React.FC = () => {
  const {
    selectedTemplate,
    photos,
    customStickers,
    addCustomDieCutSticker,
    config,
    updateConfig,
    addSticker,
    updateSticker,
    duplicateSticker,
    deleteSticker,
    addText,
    updateText,
    deleteText,
    setFilter,
    undo,
    canUndo,
    resetEditor,
    navigate,
  } = usePhotobooth();

  const isMobile = useIsMobile();
  const [activeTab, setActiveTab] = useState<EditorTab>('stickers');
  const [stickerCat, setStickerCat] = useState<RakkaStickerCategory>('All');
  const [selectedItem, setSelectedItem] = useState<{
    uid: string;
    type: 'sticker' | 'text';
  } | null>(null);
  const [lastPlacedStickerId, setLastPlacedStickerId] = useState<string>('rk-sparkle');
  const [newTextInput, setNewTextInput] = useState('');
  const [isCraftingSticker, setIsCraftingSticker] = useState(false);
  const stickerUploadRef = useRef<HTMLInputElement | null>(null);

  const filteredStickers = useMemo(() => {
    const base =
      stickerCat === 'All'
        ? RAKKA_STICKERS
        : RAKKA_STICKERS.filter((s) => s.category === stickerCat);
    return stickerCat === 'All' ? [...customStickers, ...base] : base;
  }, [customStickers, stickerCat]);

  const selectedSticker =
    selectedItem?.type === 'sticker'
      ? config.stickers.find((s) => s.uid === selectedItem.uid)
      : undefined;

  const selectedText =
    selectedItem?.type === 'text'
      ? config.texts.find((t) => t.uid === selectedItem.uid)
      : undefined;

  const handleAddText = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTextInput.trim()) return;
    addText(newTextInput);
    setNewTextInput('');
  };

  const handleUploadCustomSticker = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsCraftingSticker(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        if (typeof reader.result === 'string') {
          const dieCutUrl = await createDieCutStickerFromDataUrl(reader.result);
          addCustomDieCutSticker(file.name.replace(/\.[^.]+$/, ''), dieCutUrl);
        }
      } finally {
        setIsCraftingSticker(false);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="min-h-screen bg-[#D7E4F9] lg:flex lg:items-center lg:justify-center pb-20 lg:pb-0">
      <input
        ref={stickerUploadRef}
        type="file"
        accept="image/*"
        onChange={handleUploadCustomSticker}
        className="hidden"
      />

      <div className="mx-auto w-full max-w-6xl px-3 py-4 sm:px-6 lg:py-8 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 items-start lg:items-center">
          {/* LEFT: Sticky compact live preview on mobile, full stage on desktop */}
          <div className="sticky top-2 z-20 rounded-[22px] bg-[#D7E4F9]/92 backdrop-blur-md py-2 lg:static lg:bg-transparent lg:backdrop-blur-none lg:py-0 lg:col-span-5 flex flex-col items-center justify-center">
            <PhotoStripCanvas
              widthPx={isMobile ? 102 : 205}
              photos={photos}
              config={config}
              interactive
              selectedItemUid={selectedItem?.uid ?? null}
              onSelectItem={(uid, type) =>
                setSelectedItem(uid && type ? { uid, type } : null)
              }
              onUpdateSticker={updateSticker}
              onDuplicateSticker={duplicateSticker}
              onDeleteSticker={(uid) => {
                deleteSticker(uid);
                setSelectedItem(null);
              }}
              onUpdateText={updateText}
              onDeleteText={(uid) => {
                deleteText(uid);
                setSelectedItem(null);
              }}
            />
          </div>

          {/* RIGHT: Single Clean Pure-White Card matching Page 1 */}
          <div className="lg:col-span-7 rounded-[24px] lg:rounded-[28px] bg-white p-4 sm:p-8 shadow-[0_18px_45px_-16px_rgba(24,42,88,0.16)] space-y-4 sm:space-y-5">
            {/* Header inside card */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate('camera')}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F3F4F6] text-[#181A1F] hover:bg-[#E5E7EB]"
                  title="Quay lại chụp ảnh"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <div>
                  <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#181A1F]">
                    Chọn Sticker &amp; Bộ Lọc
                  </h1>
                  <p className="text-xs sm:text-sm text-[#646B78]">
                    Bấm sticker để dán, kéo trực tiếp trên ảnh để điều chỉnh.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={!canUndo}
                  onClick={undo}
                  title="Hoàn tác"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F4F6] text-[#181A1F] hover:bg-[#E5E7EB] disabled:opacity-30"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={resetEditor}
                  title="Đặt lại"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F4F6] text-[#181A1F] hover:bg-[#E5E7EB]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Minimal Tabs */}
            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: 'stickers', label: 'Stickers' },
                  { id: 'filter', label: 'Filters' },
                  { id: 'text', label: 'Thêm Chữ' },
                ] as const
              ).map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#181A1F] text-white'
                        : 'bg-[#F3F4F6] text-[#646B78] hover:text-[#181A1F]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Selected Sticker / Text Inspector */}
            {selectedSticker && (
              <div className="rounded-2xl bg-[#F6F8FC] p-3 flex flex-wrap items-center justify-between gap-2.5 animate-pop-in">
                <span className="text-xs font-semibold text-[#181A1F]">
                  {getRakkaStickerById(selectedSticker.stickerId)?.label ?? 'Custom Sticker'}
                </span>
                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="flex items-center gap-1.5 text-xs text-[#646B78]">
                    Cỡ
                    <input
                      type="range"
                      min={0.6}
                      max={2.8}
                      step={0.05}
                      value={selectedSticker.scale}
                      onChange={(e) =>
                        updateSticker(selectedSticker.uid, {
                          scale: parseFloat(e.target.value),
                        })
                      }
                      className="w-16 accent-[#1A3C8F]"
                    />
                  </label>
                  <label className="flex items-center gap-1.5 text-xs text-[#646B78]">
                    Xoay
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      step={5}
                      value={selectedSticker.rotation}
                      onChange={(e) =>
                        updateSticker(selectedSticker.uid, {
                          rotation: parseInt(e.target.value, 10),
                        })
                      }
                      className="w-16 accent-[#1A3C8F]"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => duplicateSticker(selectedSticker.uid)}
                    className="p-1.5 rounded-lg bg-white border border-[#E5E9F2] text-[#181A1F]"
                    title="Nhân đôi"
                  >
                    <Copy className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      deleteSticker(selectedSticker.uid);
                      setSelectedItem(null);
                    }}
                    className="p-1.5 rounded-lg bg-rose-50 text-rose-600"
                    title="Xóa"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            )}

            {selectedText && (
              <div className="rounded-2xl bg-[#F6F8FC] p-3.5 space-y-2.5 animate-pop-in">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#181A1F]">
                    &ldquo;{selectedText.text}&rdquo;
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      deleteText(selectedText.uid);
                      setSelectedItem(null);
                    }}
                    className="p-1 rounded-lg bg-rose-50 text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  <label className="text-[11px] text-[#646B78] flex flex-col gap-1">
                    Cỡ ({selectedText.fontSize}px)
                    <input
                      type="range"
                      min={10}
                      max={34}
                      value={selectedText.fontSize}
                      onChange={(e) =>
                        updateText(selectedText.uid, {
                          fontSize: parseInt(e.target.value, 10),
                        })
                      }
                      className="accent-[#1A3C8F]"
                    />
                  </label>
                  <label className="text-[11px] text-[#646B78] flex flex-col gap-1">
                    Xoay ({selectedText.rotation}°)
                    <input
                      type="range"
                      min={-45}
                      max={45}
                      value={selectedText.rotation}
                      onChange={(e) =>
                        updateText(selectedText.uid, {
                          rotation: parseInt(e.target.value, 10),
                        })
                      }
                      className="accent-[#1A3C8F]"
                    />
                  </label>
                  <label className="text-[11px] text-[#646B78] flex flex-col gap-1">
                    Font
                    <select
                      value={selectedText.fontFamily}
                      onChange={(e) =>
                        updateText(selectedText.uid, {
                          fontFamily: e.target.value as TextFontStyle,
                        })
                      }
                      className="rounded-lg border border-[#E5E9F2] bg-white px-2 py-1 text-xs text-[#181A1F]"
                    >
                      <option value="Pretendard">Pretendard</option>
                      <option value="Inter">Inter</option>
                      <option value="Georgia">Classic Serif</option>
                      <option value="monospace">Retro Mono</option>
                    </select>
                  </label>
                </div>
              </div>
            )}

            {/* TAB 1: STICKERS */}
            {activeTab === 'stickers' && (
              <div className="space-y-3.5">
                {selectedTemplate.supportsFrameColor && (
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-xs font-medium text-[#646B78] mr-1">
                      Frame Color
                    </span>
                    {FRAME_SWATCHES.map((sw) => {
                      const active =
                        (config.frameColor ?? '').toLowerCase() === sw.color.toLowerCase();
                      return (
                        <button
                          key={sw.name}
                          type="button"
                          title={sw.name}
                          onClick={() => updateConfig({ frameColor: sw.color })}
                          style={{ backgroundColor: sw.color }}
                          className={`h-7 w-7 rounded-full transition-transform hover:scale-105 ${
                            active
                              ? 'ring-2 ring-[#1D4ED8] ring-offset-2'
                              : 'border border-black/10'
                          }`}
                        />
                      );
                    })}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                    {RAKKA_STICKER_CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setStickerCat(cat)}
                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                          stickerCat === cat
                            ? 'bg-[#1A3C8F] text-white'
                            : 'bg-[#F3F4F6] text-[#646B78] hover:text-[#181A1F]'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={isCraftingSticker}
                    onClick={() => stickerUploadRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#F3F5FA] border border-[#D6E0F5] px-3 py-1 text-xs font-medium text-[#1A3C8F] hover:bg-[#E7EEFC] disabled:opacity-50"
                  >
                    {isCraftingSticker ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <ImagePlus className="h-3 w-3" />
                    )}
                    Tạo Sticker
                  </button>
                </div>

                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5 max-h-[260px] overflow-y-auto pr-1">
                  {filteredStickers.map((stk) => {
                    const active = lastPlacedStickerId === stk.id;
                    const isCustom = stk.id.startsWith('custom-');
                    return (
                      <button
                        key={stk.id}
                        type="button"
                        title={stk.label}
                        onClick={() => {
                          setLastPlacedStickerId(stk.id);
                          addSticker(stk.id, isCustom ? stk.imageUrl : undefined);
                        }}
                        className={`aspect-square rounded-2xl bg-[#F3F4F6] p-1.5 flex items-center justify-center transition-all hover:bg-[#EBEDF0] ${
                          active
                            ? 'border-2 border-[#1D4ED8] bg-white'
                            : 'border-2 border-transparent'
                        }`}
                      >
                        <img
                          src={stk.imageUrl}
                          alt={stk.label}
                          className="h-12 w-12 object-contain"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB 2: FILTERS */}
            {activeTab === 'filter' && (
              <FilterPicker
                selectedFilterId={config.filterId}
                previewImageUrl={photos[0]}
                onSelectFilter={setFilter}
                maxHeightClass="max-h-[272px]"
              />
            )}

            {/* TAB 3: TEXT */}
            {activeTab === 'text' && (
              <div className="space-y-4">
                <form onSubmit={handleAddText} className="flex gap-2">
                  <input
                    type="text"
                    value={newTextInput}
                    onChange={(e) => setNewTextInput(e.target.value)}
                    placeholder="Thêm chữ lên khung..."
                    className="flex-1 rounded-full border border-[#E5E9F2] bg-[#F6F8FC] px-4 py-2 text-sm text-[#181A1F] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-full bg-[#1A3C8F] px-5 py-2 text-xs font-semibold text-white hover:bg-[#142F73]"
                  >
                    <Plus className="h-4 w-4" />
                    Thêm
                  </button>
                </form>

                {config.texts.length > 0 && (
                  <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                    {config.texts.map((txt) => (
                      <div
                        key={txt.uid}
                        onClick={() => setSelectedItem({ uid: txt.uid, type: 'text' })}
                        className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-3 cursor-pointer ${
                          selectedItem?.uid === txt.uid
                            ? 'border-[#1D4ED8] bg-[#F3F5FA]'
                            : 'border-[#E5E9F2] bg-white'
                        }`}
                      >
                        <input
                          type="text"
                          value={txt.text}
                          onChange={(e) => updateText(txt.uid, { text: e.target.value })}
                          className="bg-transparent text-sm font-medium text-[#181A1F] focus:outline-none"
                        />
                        <div className="flex items-center gap-2">
                          {['#1A3C8F', '#FFFFFF', '#FF73B9', '#181A1F', '#FFD447'].map((c) => (
                            <button
                              key={c}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                updateText(txt.uid, { color: c });
                              }}
                              style={{ backgroundColor: c }}
                              className="h-5 w-5 rounded-full border border-black/15"
                            />
                          ))}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteText(txt.uid);
                            }}
                            className="p-1 text-rose-600 hover:bg-rose-50 rounded"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Card Footer (sticky thumb bar on mobile) */}
            <div className="fixed inset-x-0 bottom-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E5E9F2] px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] flex justify-end lg:static lg:bg-transparent lg:backdrop-blur-none lg:p-0 lg:pt-3">
              <button
                type="button"
                onClick={() => navigate('export')}
                className="w-full justify-center lg:w-auto inline-flex items-center gap-2 rounded-full bg-[#1A3C8F] px-7 py-3 text-sm font-semibold text-white hover:bg-[#142F73] transition-colors active:scale-[0.98]"
              >
                Xem lại &amp; Tải xuống
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
