import React from 'react';
import { Globe, RotateCcw } from 'lucide-react';
import { usePhotobooth } from '../context/PhotoboothContext';
import { TRANSLATIONS } from '../data/i18n';
import type { LanguageCode } from '../types/photobooth';

export const Navbar: React.FC = () => {
  const { language, setLanguage, startNewPhotoboothSession } = usePhotobooth();
  const t = TRANSLATIONS[language];

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5E9F2] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => startNewPhotoboothSession()}
          className="flex items-center gap-2.5 group"
        >
          <span className="flex h-6 w-6 items-center justify-center bg-[#1A3C8F]">
            <span className="grid grid-cols-1 gap-0.5">
              <span className="h-0.5 w-2.5 bg-white" />
              <span className="h-0.5 w-2.5 bg-[#FBC5EC]" />
              <span className="h-0.5 w-2.5 bg-[#C7DFFA]" />
            </span>
          </span>
          <span className="text-base font-semibold tracking-[-0.02em] text-[#181A1F]">
            nhutkhoi24
          </span>
        </button>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center rounded-full border border-[#E5E9F2] bg-white px-2.5 py-1">
            <Globe className="h-3.5 w-3.5 text-[#646B78] mr-1.5" />
            <select
              aria-label="Language selector"
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageCode)}
              className="bg-transparent text-xs font-medium text-[#181A1F] focus:outline-none cursor-pointer"
            >
              <option value="vi">VI</option>
              <option value="en">EN</option>
              <option value="ko">한국어</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => startNewPhotoboothSession()}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#F3F4F6] px-3.5 py-1.5 text-xs font-medium text-[#181A1F] hover:bg-[#E5E7EB] transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{t.nav.newSession}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
