import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-[#E5E9F2] bg-white">
      <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-2 px-4 py-5 sm:px-6 lg:px-8 text-xs text-[#8C93A1]">
        <div className="flex items-center gap-2 font-medium text-[#181A1F]">
          <span>nhutkhoi24</span>
          <span className="text-[#D1D5DB]">•</span>
          <span className="font-normal text-[#646B78]">Four-Cut Photobooth Studio</span>
        </div>
        <div>Browser-Local Capture • Photo &amp; Video Export</div>
      </div>
    </footer>
  );
};
