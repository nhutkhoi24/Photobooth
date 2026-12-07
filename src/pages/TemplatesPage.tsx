import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Camera } from 'lucide-react';
import { PhotoStripCanvas } from '../components/PhotoStripCanvas';
import { usePhotobooth } from '../context/PhotoboothContext';
import { SAMPLE_FOUR_CUTS } from '../data/samplePhotos';
import { useIsMobile } from '../hooks/useIsMobile';
import { preloadTemplateAssets, type RakkaStripTemplate } from '../utils/rakkaTemplates';
import { renderTemplateCached } from '../utils/templateCache';

const TEMPLATE_CATEGORIES: Array<'All' | RakkaStripTemplate['category']> = [
  'All',
  'Noel',
  'Graduation',
  'Wedding',
  'Snoopy & Collage',
  'Booth Grid',
  'Photobooth',
];

const FRAME_SWATCHES = [
  { name: 'Cobalt Blue', color: '#1A3C8F' },
  { name: 'Baby Pink', color: '#FBC5EC' },
  { name: 'Sky Blue', color: '#C7DFFA' },
  { name: 'Lavender', color: '#B7A5F7' },
  { name: 'Cream', color: '#FFDCA8' },
  { name: 'White', color: '#FFFFFF' },
  { name: 'Black', color: '#181A1F' },
];

export const TemplatesPage: React.FC = () => {
  const { templates, selectedTemplate, selectTemplate, config, updateConfig, navigate } =
    usePhotobooth();
  const isMobile = useIsMobile();
  const [category, setCategory] = useState<'All' | RakkaStripTemplate['category']>('All');

  useEffect(() => {
    preloadTemplateAssets();
    let cancelled = false;
    const warm = async () => {
      for (const tpl of templates) {
        if (cancelled) return;
        await new Promise((r) => window.setTimeout(r, 35));
        if (cancelled) return;
        const color = tpl.supportsFrameColor ? tpl.defaultBgColor : undefined;
        await renderTemplateCached(tpl.id, SAMPLE_FOUR_CUTS, color, config.filterId, false).catch(
          () => ''
        );
      }
    };
    void warm();
    return () => {
      cancelled = true;
    };
  }, [templates, config.filterId]);

  const filtered = useMemo(() => {
    if (category === 'All') return templates;
    return templates.filter((t) => t.category === category);
  }, [category, templates]);

  return (
    <div className="min-h-screen bg-[#D7E4F9] lg:flex lg:items-center lg:justify-center pb-20 lg:pb-0">
      <div className="mx-auto w-full max-w-6xl px-3 py-4 sm:px-6 lg:py-8 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 items-start lg:items-center">
            {/* Left: Sticky compact stage on mobile, full centered stage on desktop */}
            <div className="sticky top-2 z-20 rounded-[22px] bg-[#D7E4F9]/92 backdrop-blur-md py-2 lg:static lg:bg-transparent lg:backdrop-blur-none lg:py-0 lg:col-span-5 flex items-center justify-center min-h-[150px] lg:h-[600px]">
              <PhotoStripCanvas
                widthPx={isMobile ? 96 : 195}
                photos={SAMPLE_FOUR_CUTS}
                config={{ ...config, stickers: [], texts: [] }}
              />
            </div>

            {/* Right: Clean Pure-White Frame & Color Card */}
            <div className="lg:col-span-7 rounded-[24px] lg:rounded-[28px] bg-white p-4 sm:p-8 shadow-[0_18px_45px_-16px_rgba(24,42,88,0.16)] space-y-4 sm:space-y-6">
              <div>
                <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#181A1F]">
                  Chọn Khung Ảnh &amp; Style
                </h1>
                <p className="text-xs sm:text-sm text-[#646B78] mt-1">
                  Đang chọn: <span className="font-medium text-[#1A3C8F]">{selectedTemplate.name}</span> — {selectedTemplate.description}
                </p>
              </div>

              {/* Stable-height Frame Color Row (prevents grid below from jumping under cursor) */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-3.5 min-h-[42px]">
                <div className="w-24 shrink-0 text-[14px] font-medium text-[#181A1F]">
                  Frame Color
                </div>
                {selectedTemplate.supportsFrameColor ? (
                  <div className="flex flex-wrap items-center gap-3">
                    {FRAME_SWATCHES.map((sw) => {
                      const active =
                        (config.frameColor ?? '').toLowerCase() === sw.color.toLowerCase();
                      return (
                        <button
                          key={sw.name}
                          type="button"
                          title={sw.name}
                          aria-label={sw.name}
                          onMouseEnter={() => {
                            void renderTemplateCached(
                              selectedTemplate.id,
                              SAMPLE_FOUR_CUTS,
                              sw.color,
                              config.filterId,
                              false
                            );
                          }}
                          onClick={() => updateConfig({ frameColor: sw.color })}
                          style={{ backgroundColor: sw.color }}
                          className={`h-10 w-10 rounded-full transition-transform duration-150 hover:scale-105 ${
                            active
                              ? 'ring-2 ring-[#1D4ED8] ring-offset-2'
                              : 'border border-black/10'
                          }`}
                        />
                      );
                    })}
                    <label
                      title="Màu tùy chọn"
                      className="relative h-10 w-10 rounded-full border border-dashed border-[#B6C4DE] flex items-center justify-center cursor-pointer hover:border-[#1D4ED8] overflow-hidden"
                    >
                      <input
                        type="color"
                        value={config.frameColor ?? '#1A3C8F'}
                        onChange={(e) => updateConfig({ frameColor: e.target.value })}
                        className="absolute inset-0 h-full w-full opacity-0 cursor-pointer"
                      />
                      <span className="text-xs font-medium text-[#646B78]">+</span>
                    </label>
                  </div>
                ) : (
                  <div className="inline-flex items-center rounded-full bg-[#F3F4F6] px-3.5 py-2 text-xs text-[#646B78]">
                    Màu khung cố định theo thiết kế mẫu
                  </div>
                )}
              </div>

              {/* Category Filter Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                {TEMPLATE_CATEGORIES.map((cat) => {
                  const active = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? 'bg-[#181A1F] text-white'
                          : 'bg-[#F3F4F6] text-[#646B78] hover:text-[#181A1F]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>

              {/* Templates Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-h-[256px] overflow-y-auto pr-1">
                {filtered.map((tpl) => {
                  const active = selectedTemplate.id === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onMouseEnter={() => {
                        const color = tpl.supportsFrameColor ? tpl.defaultBgColor : undefined;
                        void renderTemplateCached(
                          tpl.id,
                          SAMPLE_FOUR_CUTS,
                          color,
                          config.filterId,
                          false
                        );
                      }}
                      onClick={() => selectTemplate(tpl.id)}
                      className={`rounded-2xl p-3 text-left transition-all duration-200 flex flex-col gap-1.5 active:scale-[0.98] ${
                        active
                          ? 'border-2 border-[#1D4ED8] bg-[#F3F5FA]'
                          : 'border-2 border-transparent bg-[#F3F4F6] hover:bg-[#EBEDF0]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-xs font-semibold text-[#181A1F] truncate">
                          {tpl.name}
                        </div>
                        <span className="shrink-0 text-[10px] font-medium text-[#646B78]">
                          {tpl.slotsCount === 1 ? '1 cut' : `${tpl.slotsCount} cuts`}
                        </span>
                      </div>
                      <div className="text-[10px] text-[#646B78] line-clamp-1">
                        {tpl.description}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Primary CTA (sticky thumb bar on mobile, inside card footer on desktop) */}
              <div className="fixed inset-x-0 bottom-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E5E9F2] px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] flex justify-end lg:static lg:bg-transparent lg:backdrop-blur-none lg:p-0 lg:pt-3">
                <button
                  type="button"
                  onClick={() => navigate('camera')}
                  className="w-full justify-center lg:w-auto inline-flex items-center gap-2 rounded-full bg-[#1A3C8F] px-7 py-3 text-sm font-semibold text-white hover:bg-[#142F73] transition-colors active:scale-[0.98]"
                >
                  <Camera className="h-4 w-4" />
                  Đi tới chụp ảnh
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
        </div>
      </div>
    </div>
  );
};
