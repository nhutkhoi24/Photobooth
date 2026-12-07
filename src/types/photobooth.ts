import type { RakkaFilterId } from '../utils/rakkaFilters';

export type PageRoute = 'templates' | 'camera' | 'editor' | 'export';

export type LanguageCode = 'en' | 'ko' | 'vi';

export type FilterId = RakkaFilterId;

export interface PlacedSticker {
  uid: string;
  stickerId: string;
  customImageUrl?: string;
  /** Percentage 0..100 relative to strip width */
  x: number;
  /** Percentage 0..100 relative to strip height */
  y: number;
  scale: number;
  rotation: number;
}

export type TextFontStyle = 'Pretendard' | 'Inter' | 'Georgia' | 'monospace';

export interface PlacedText {
  uid: string;
  text: string;
  /** Percentage 0..100 */
  x: number;
  /** Percentage 0..100 */
  y: number;
  fontSize: number;
  color: string;
  fontFamily: TextFontStyle;
  rotation: number;
}

export interface StripConfig {
  templateId: string;
  frameColor?: string;
  filterId: FilterId;
  stickers: PlacedSticker[];
  texts: PlacedText[];
}
