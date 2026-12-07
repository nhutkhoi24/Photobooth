// OpenMoji vector stickers (https://github.com/hfg-gmuend/openmoji)
// + Mega Doodles Pack (https://github.com/MariaLetta/mega-doodles-pack, CC BY-SA 4.0)
// + Open Source Stickers (https://github.com/SaraVieira/open-source-stickers)
// + sticker presets from RakkaEvandra06/PhotoBooth

export type RakkaStickerCategory =
  | 'All'
  | 'Doodles'
  | 'Dev'
  | 'Fun'
  | 'Faces'
  | 'Props'
  | 'Love'
  | 'Cute';

export interface RakkaStickerDef {
  id: string;
  label: string;
  category: Exclude<RakkaStickerCategory, 'All'>;
  /** Local SVG/PNG path or custom uploaded die-cut dataUrl */
  imageUrl: string;
  defaultScale: number;
  defaultRotation: number;
}

export const RAKKA_STICKER_CATEGORIES: readonly RakkaStickerCategory[] = [
  'All',
  'Doodles',
  'Dev',
  'Fun',
  'Faces',
  'Props',
  'Love',
  'Cute',
] as const;

export const RAKKA_STICKERS: RakkaStickerDef[] = [
  // Fun (OpenMoji)
  { id: 'rk-party', label: 'Party', category: 'Fun', imageUrl: '/stickers/openmoji/1F389.svg', defaultScale: 1.4, defaultRotation: -10 },
  { id: 'rk-celebrate', label: 'Celebrate', category: 'Fun', imageUrl: '/stickers/openmoji/1F973.svg', defaultScale: 1.4, defaultRotation: 5 },
  { id: 'rk-confetti', label: 'Confetti', category: 'Fun', imageUrl: '/stickers/openmoji/1F38A.svg', defaultScale: 1.4, defaultRotation: 15 },
  { id: 'rk-sparkle', label: 'Sparkle', category: 'Fun', imageUrl: '/stickers/openmoji/2728.svg', defaultScale: 1.2, defaultRotation: 0 },
  { id: 'rk-star', label: 'Star', category: 'Fun', imageUrl: '/stickers/openmoji/1F31F.svg', defaultScale: 1.2, defaultRotation: 15 },
  { id: 'rk-boom', label: 'Boom', category: 'Fun', imageUrl: '/stickers/openmoji/1F4A5.svg', defaultScale: 1.4, defaultRotation: -5 },
  { id: 'rk-fire', label: 'Fire', category: 'Fun', imageUrl: '/stickers/openmoji/1F525.svg', defaultScale: 1.3, defaultRotation: 0 },
  { id: 'rk-dizzy', label: 'Dizzy', category: 'Fun', imageUrl: '/stickers/openmoji/1F4AB.svg', defaultScale: 1.2, defaultRotation: 10 },

  // Faces (OpenMoji)
  { id: 'rk-cool', label: 'Cool', category: 'Faces', imageUrl: '/stickers/openmoji/1F60E.svg', defaultScale: 1.5, defaultRotation: 0 },
  { id: 'rk-starstruck', label: 'Starstruck', category: 'Faces', imageUrl: '/stickers/openmoji/1F929.svg', defaultScale: 1.5, defaultRotation: -3 },
  { id: 'rk-lol', label: 'LOL', category: 'Faces', imageUrl: '/stickers/openmoji/1F602.svg', defaultScale: 1.4, defaultRotation: 5 },
  { id: 'rk-zany', label: 'Zany', category: 'Faces', imageUrl: '/stickers/openmoji/1F92A.svg', defaultScale: 1.4, defaultRotation: -8 },
  { id: 'rk-love', label: 'Love', category: 'Faces', imageUrl: '/stickers/openmoji/1F60D.svg', defaultScale: 1.4, defaultRotation: 3 },
  { id: 'rk-disguise', label: 'Disguise', category: 'Faces', imageUrl: '/stickers/openmoji/1F978.svg', defaultScale: 1.5, defaultRotation: 0 },
  { id: 'rk-nerd', label: 'Nerd', category: 'Faces', imageUrl: '/stickers/openmoji/1F913.svg', defaultScale: 1.5, defaultRotation: 2 },
  { id: 'rk-crown', label: 'Crown', category: 'Faces', imageUrl: '/stickers/openmoji/1F451.svg', defaultScale: 1.3, defaultRotation: 0 },

  // Props (OpenMoji)
  { id: 'rk-shades', label: 'Shades', category: 'Props', imageUrl: '/stickers/openmoji/1F576.svg', defaultScale: 1.6, defaultRotation: 0 },
  { id: 'rk-tophat', label: 'Top hat', category: 'Props', imageUrl: '/stickers/openmoji/1F3A9.svg', defaultScale: 1.4, defaultRotation: -5 },
  { id: 'rk-magic', label: 'Magic', category: 'Props', imageUrl: '/stickers/openmoji/1FA84.svg', defaultScale: 1.4, defaultRotation: 20 },
  { id: 'rk-guitar', label: 'Guitar', category: 'Props', imageUrl: '/stickers/openmoji/1F3B8.svg', defaultScale: 1.5, defaultRotation: -15 },
  { id: 'rk-rainbow', label: 'Rainbow', category: 'Props', imageUrl: '/stickers/openmoji/1F308.svg', defaultScale: 1.5, defaultRotation: 0 },
  { id: 'rk-diamond', label: 'Diamond', category: 'Props', imageUrl: '/stickers/openmoji/1F48E.svg', defaultScale: 1.3, defaultRotation: 5 },
  { id: 'rk-drama', label: 'Drama', category: 'Props', imageUrl: '/stickers/openmoji/1F3AD.svg', defaultScale: 1.4, defaultRotation: -5 },
  { id: 'rk-camera', label: 'Camera', category: 'Props', imageUrl: '/stickers/openmoji/1F4F8.svg', defaultScale: 1.3, defaultRotation: 0 },

  // Love (OpenMoji)
  { id: 'rk-heart', label: 'Heart', category: 'Love', imageUrl: '/stickers/openmoji/2764.svg', defaultScale: 1.3, defaultRotation: 0 },
  { id: 'rk-hearts', label: 'Hearts', category: 'Love', imageUrl: '/stickers/openmoji/1F495.svg', defaultScale: 1.3, defaultRotation: 5 },
  { id: 'rk-sparkleheart', label: 'Sparkle Heart', category: 'Love', imageUrl: '/stickers/openmoji/1F496.svg', defaultScale: 1.3, defaultRotation: -3 },
  { id: 'rk-handheart', label: 'Hand Heart', category: 'Love', imageUrl: '/stickers/openmoji/1FAF6.svg', defaultScale: 1.4, defaultRotation: 0 },
  { id: 'rk-letter', label: 'Letter', category: 'Love', imageUrl: '/stickers/openmoji/1F48C.svg', defaultScale: 1.3, defaultRotation: 10 },
  { id: 'rk-rose', label: 'Rose', category: 'Love', imageUrl: '/stickers/openmoji/1F339.svg', defaultScale: 1.3, defaultRotation: -10 },
  { id: 'rk-butterfly', label: 'Butterfly', category: 'Love', imageUrl: '/stickers/openmoji/1F98B.svg', defaultScale: 1.4, defaultRotation: 5 },
  { id: 'rk-blossom', label: 'Blossom', category: 'Love', imageUrl: '/stickers/openmoji/1F338.svg', defaultScale: 1.3, defaultRotation: 0 },

  // Cute (OpenMoji)
  { id: 'om-ribbon', label: 'Ribbon', category: 'Cute', imageUrl: '/stickers/openmoji/1F380.svg', defaultScale: 1.4, defaultRotation: -8 },
  { id: 'om-bunny', label: 'Bunny', category: 'Cute', imageUrl: '/stickers/openmoji/1F430.svg', defaultScale: 1.4, defaultRotation: 0 },
  { id: 'om-bear', label: 'Bear', category: 'Cute', imageUrl: '/stickers/openmoji/1F43B.svg', defaultScale: 1.4, defaultRotation: 0 },
  { id: 'om-cherry', label: 'Cherry', category: 'Cute', imageUrl: '/stickers/openmoji/1F352.svg', defaultScale: 1.3, defaultRotation: -5 },

  // Doodles (MariaLetta / mega-doodles-pack)
  { id: 'md-01', label: 'Nerd Cat', category: 'Doodles', imageUrl: '/stickers/mega-doodles/doodle-01.svg', defaultScale: 1.5, defaultRotation: -4 },
  { id: 'md-02', label: 'Gray Kitty', category: 'Doodles', imageUrl: '/stickers/mega-doodles/doodle-02.svg', defaultScale: 1.4, defaultRotation: 4 },
  { id: 'md-03', label: 'Bunny Suit', category: 'Doodles', imageUrl: '/stickers/mega-doodles/doodle-03.svg', defaultScale: 1.5, defaultRotation: 0 },
  { id: 'md-12', label: 'Chick', category: 'Doodles', imageUrl: '/stickers/mega-doodles/doodle-12.svg', defaultScale: 1.4, defaultRotation: 5 },
  { id: 'md-13', label: 'Red Flower', category: 'Doodles', imageUrl: '/stickers/mega-doodles/doodle-13.svg', defaultScale: 1.4, defaultRotation: -6 },
  { id: 'md-14', label: 'Doodle Bow', category: 'Doodles', imageUrl: '/stickers/mega-doodles/doodle-14.svg', defaultScale: 1.4, defaultRotation: -8 },
  { id: 'md-18', label: 'Mushroom', category: 'Doodles', imageUrl: '/stickers/mega-doodles/doodle-18.svg', defaultScale: 1.4, defaultRotation: 5 },
  { id: 'md-21', label: 'Happy Sun', category: 'Doodles', imageUrl: '/stickers/mega-doodles/doodle-21.svg', defaultScale: 1.4, defaultRotation: 0 },
  { id: 'md-22', label: 'Puppy', category: 'Doodles', imageUrl: '/stickers/mega-doodles/doodle-22.svg', defaultScale: 1.5, defaultRotation: -3 },
  { id: 'md-24', label: 'Cupcake', category: 'Doodles', imageUrl: '/stickers/mega-doodles/doodle-24.svg', defaultScale: 1.4, defaultRotation: 6 },
  { id: 'md-25', label: 'Fox', category: 'Doodles', imageUrl: '/stickers/mega-doodles/doodle-25.svg', defaultScale: 1.4, defaultRotation: -4 },
  { id: 'md-34', label: 'Rocket', category: 'Doodles', imageUrl: '/stickers/mega-doodles/doodle-34.svg', defaultScale: 1.5, defaultRotation: 8 },
  { id: 'md-36', label: 'Narwhal', category: 'Doodles', imageUrl: '/stickers/mega-doodles/doodle-36.svg', defaultScale: 1.5, defaultRotation: -5 },
  { id: 'md-46', label: 'Coffee', category: 'Doodles', imageUrl: '/stickers/mega-doodles/doodle-46.svg', defaultScale: 1.4, defaultRotation: 5 },
  { id: 'md-50', label: 'Cute Milk', category: 'Doodles', imageUrl: '/stickers/mega-doodles/doodle-50.svg', defaultScale: 1.4, defaultRotation: -6 },
  { id: 'md-58', label: 'Shooting Star', category: 'Doodles', imageUrl: '/stickers/mega-doodles/doodle-58.svg', defaultScale: 1.4, defaultRotation: 10 },
  { id: 'md-61', label: 'Polaroid', category: 'Doodles', imageUrl: '/stickers/mega-doodles/doodle-61.svg', defaultScale: 1.5, defaultRotation: -8 },
  { id: 'md-72', label: 'Float Cat', category: 'Doodles', imageUrl: '/stickers/mega-doodles/doodle-72.svg', defaultScale: 1.5, defaultRotation: 4 },
  { id: 'md-85', label: 'Pink Donut', category: 'Doodles', imageUrl: '/stickers/mega-doodles/doodle-85.svg', defaultScale: 1.4, defaultRotation: -6 },
  { id: 'md-87', label: 'Bear Pop', category: 'Doodles', imageUrl: '/stickers/mega-doodles/doodle-87.svg', defaultScale: 1.4, defaultRotation: 8 },
  { id: 'md-89', label: 'Kiss Lips', category: 'Doodles', imageUrl: '/stickers/mega-doodles/doodle-89.svg', defaultScale: 1.4, defaultRotation: -5 },
  { id: 'md-94', label: 'WTF Bubble', category: 'Doodles', imageUrl: '/stickers/mega-doodles/doodle-94.svg', defaultScale: 1.5, defaultRotation: -4 },
  { id: 'md-95', label: 'Cool Banana', category: 'Doodles', imageUrl: '/stickers/mega-doodles/doodle-95.svg', defaultScale: 1.5, defaultRotation: 8 },
  { id: 'md-97', label: 'Blue Bear', category: 'Doodles', imageUrl: '/stickers/mega-doodles/doodle-97.svg', defaultScale: 1.5, defaultRotation: -3 },
  { id: 'md-107', label: 'Rock On', category: 'Doodles', imageUrl: '/stickers/mega-doodles/doodle-107.svg', defaultScale: 1.4, defaultRotation: 6 },
  { id: 'md-117', label: 'Heart Pop', category: 'Doodles', imageUrl: '/stickers/mega-doodles/doodle-117.svg', defaultScale: 1.4, defaultRotation: -8 },
  { id: 'md-119', label: 'Star Bubble', category: 'Doodles', imageUrl: '/stickers/mega-doodles/doodle-119.svg', defaultScale: 1.4, defaultRotation: 5 },
  { id: 'md-120', label: 'Pizza', category: 'Doodles', imageUrl: '/stickers/mega-doodles/doodle-120.svg', defaultScale: 1.5, defaultRotation: -10 },
  { id: 'md-122', label: 'Happy Cloud', category: 'Doodles', imageUrl: '/stickers/mega-doodles/doodle-122.svg', defaultScale: 1.5, defaultRotation: 0 },
  { id: 'md-124', label: 'Doodle Rainbow', category: 'Doodles', imageUrl: '/stickers/mega-doodles/doodle-124.svg', defaultScale: 1.6, defaultRotation: 0 },
  { id: 'md-125', label: 'Diamond Gem', category: 'Doodles', imageUrl: '/stickers/mega-doodles/doodle-125.svg', defaultScale: 1.4, defaultRotation: 6 },
  { id: 'md-130', label: 'Doodle Cherry', category: 'Doodles', imageUrl: '/stickers/mega-doodles/doodle-130.svg', defaultScale: 1.4, defaultRotation: -6 },
  { id: 'md-131', label: 'Love Mail', category: 'Doodles', imageUrl: '/stickers/mega-doodles/doodle-131.svg', defaultScale: 1.4, defaultRotation: 8 },
  { id: 'md-134', label: 'Popcorn', category: 'Doodles', imageUrl: '/stickers/mega-doodles/doodle-134.svg', defaultScale: 1.4, defaultRotation: -5 },
  { id: 'md-135', label: 'Cute Buddy', category: 'Doodles', imageUrl: '/stickers/mega-doodles/doodle-135.svg', defaultScale: 1.4, defaultRotation: 0 },
  { id: 'md-137', label: 'Comet Star', category: 'Doodles', imageUrl: '/stickers/mega-doodles/doodle-137.svg', defaultScale: 1.5, defaultRotation: -8 },
  { id: 'md-138', label: 'Heart +1', category: 'Doodles', imageUrl: '/stickers/mega-doodles/doodle-138.svg', defaultScale: 1.4, defaultRotation: 4 },
  { id: 'md-143', label: 'Pink Heart', category: 'Doodles', imageUrl: '/stickers/mega-doodles/doodle-143.svg', defaultScale: 1.4, defaultRotation: -6 },
  { id: 'md-152', label: 'Cloud Bubble', category: 'Doodles', imageUrl: '/stickers/mega-doodles/doodle-152.svg', defaultScale: 1.5, defaultRotation: 0 },
  { id: 'md-156', label: 'Boom Bubble', category: 'Doodles', imageUrl: '/stickers/mega-doodles/doodle-156.svg', defaultScale: 1.5, defaultRotation: 5 },

  // Dev / Open Source Stickers (SaraVieira / open-source-stickers)
  { id: 'oss-unicorn', label: 'Unicorn', category: 'Dev', imageUrl: '/stickers/open-source/unicorn.png', defaultScale: 2.0, defaultRotation: 0 },
  { id: 'oss-steak', label: 'Full Steak Dev', category: 'Dev', imageUrl: '/stickers/open-source/full-steak-developer.png', defaultScale: 1.8, defaultRotation: -6 },
  { id: 'oss-iddof', label: 'No Deploy Friday', category: 'Dev', imageUrl: '/stickers/open-source/iddof.svg', defaultScale: 1.8, defaultRotation: 3 },
];

export function getRakkaStickerById(id: string): RakkaStickerDef | undefined {
  return RAKKA_STICKERS.find((s) => s.id === id);
}
