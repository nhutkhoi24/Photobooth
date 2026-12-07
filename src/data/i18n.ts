import type { LanguageCode } from '../types/photobooth';

export const TRANSLATIONS: Record<
  LanguageCode,
  {
    nav: {
      newSession: string;
    };
    steps: {
      templates: string;
      camera: string;
      editor: string;
      export: string;
    };
  }
> = {
  en: {
    nav: {
      newSession: 'New Session',
    },
    steps: {
      templates: '1. Frame & Style',
      camera: '2. Capture',
      editor: '3. Stickers',
      export: '4. Review & Download',
    },
  },
  ko: {
    nav: {
      newSession: '새로 찍기',
    },
    steps: {
      templates: '1. 프레임 선택',
      camera: '2. 사진 촬영',
      editor: '3. 스티커 꾸미기',
      export: '4. 확인 & 다운로드',
    },
  },
  vi: {
    nav: {
      newSession: 'Chụp phiên mới',
    },
    steps: {
      templates: '1. Chọn khung & style',
      camera: '2. Chụp ảnh',
      editor: '3. Chọn sticker',
      export: '4. Xem lại & Tải xuống',
    },
  },
};
