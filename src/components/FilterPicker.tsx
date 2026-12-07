import React, { useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import {
  RAKKA_FILTER_CATEGORIES,
  RAKKA_FILTERS,
  getRakkaFilter,
  type RakkaFilterCategory,
  type RakkaFilterId,
} from '../utils/rakkaFilters';

interface FilterPickerProps {
  selectedFilterId: RakkaFilterId;
  previewImageUrl: string;
  onSelectFilter: (id: RakkaFilterId) => void;
  maxHeightClass?: string;
}

/** Category-filtered visual thumbnail grid for picking photo filters. */
export const FilterPicker: React.FC<FilterPickerProps> = ({
  selectedFilterId,
  previewImageUrl,
  onSelectFilter,
  maxHeightClass = 'max-h-[172px]',
}) => {
  const [category, setCategory] = useState<RakkaFilterCategory>('All');
  const activeFilter = getRakkaFilter(selectedFilterId);

  const visibleFilters = useMemo(() => {
    if (category === 'All') return RAKKA_FILTERS;
    return RAKKA_FILTERS.filter((f) => f.id === 'none' || f.category === category);
  }, [category]);

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-[13px] font-medium text-[#181A1F]">Bộ lọc</span>
          <span className="rounded-full bg-[#F3F5FA] px-2.5 py-0.5 text-[11px] font-medium text-[#1A3C8F]">
            {activeFilter.label}
          </span>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {RAKKA_FILTER_CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  active
                    ? 'bg-[#181A1F] text-white'
                    : 'bg-[#F3F4F6] text-[#646B78] hover:text-[#181A1F]'
                }`}
              >
                {cat === 'All' ? 'Tất cả' : cat}
              </button>
            );
          })}
        </div>
      </div>

      <div className={`grid grid-cols-3 sm:grid-cols-5 gap-2 overflow-y-auto pr-1 ${maxHeightClass}`}>
        {visibleFilters.map((preset) => {
          const selected = selectedFilterId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectFilter(preset.id)}
              className={`group rounded-2xl p-1.5 text-left transition-all duration-150 border-2 active:scale-[0.97] ${
                selected
                  ? 'border-[#1D4ED8] bg-white shadow-xs'
                  : 'border-transparent bg-[#F3F4F6] hover:bg-[#EBEDF0]'
              }`}
            >
              <div className="relative aspect-[4/3] overflow-hidden rounded-xl mb-1 bg-white">
                <img
                  src={previewImageUrl}
                  alt={preset.label}
                  style={{ filter: preset.cssFilter || undefined }}
                  className="h-full w-full object-cover"
                />
                {selected && (
                  <div className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#1D4ED8] text-white">
                    <Check className="h-2.5 w-2.5" />
                  </div>
                )}
              </div>
              <div className="px-0.5 text-[11px] font-medium text-[#181A1F] truncate text-center">
                {preset.label}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
