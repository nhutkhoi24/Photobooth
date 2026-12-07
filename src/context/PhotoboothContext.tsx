import React, { createContext, useCallback, useContext, useState } from 'react';
import { SAMPLE_FOUR_CUTS } from '../data/samplePhotos';
import { getRakkaStickerById, type RakkaStickerDef } from '../utils/rakkaStickers';
import { RAKKA_STRIP_TEMPLATES, type RakkaStripTemplate } from '../utils/rakkaTemplates';
import type {
  FilterId,
  LanguageCode,
  PageRoute,
  PlacedSticker,
  PlacedText,
  StripConfig,
} from '../types/photobooth';

export function buildConfigFromTemplate(
  tpl: RakkaStripTemplate,
  prev?: Partial<StripConfig>
): StripConfig {
  return {
    templateId: tpl.id,
    frameColor: prev?.frameColor ?? tpl.defaultBgColor,
    filterId: prev?.filterId ?? 'none',
    stickers: prev?.stickers ?? [],
    texts: prev?.texts ?? [],
  };
}

interface PhotoboothContextValue {
  route: PageRoute;
  navigate: (to: PageRoute) => void;
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;

  templates: RakkaStripTemplate[];
  selectedTemplate: RakkaStripTemplate;
  selectTemplate: (templateId: string) => void;

  photos: string[];
  setPhotos: React.Dispatch<React.SetStateAction<string[]>>;
  videoClips: (string | null)[];
  setVideoClips: React.Dispatch<React.SetStateAction<(string | null)[]>>;
  replacePhotoAt: (index: number, dataUrl: string) => void;
  retakeTargetIndex: number | null;
  setRetakeTargetIndex: (idx: number | null) => void;

  customStickers: RakkaStickerDef[];
  addCustomDieCutSticker: (label: string, imageUrl: string) => void;

  config: StripConfig;
  updateConfig: (
    updater: Partial<StripConfig> | ((prev: StripConfig) => StripConfig),
    recordHistory?: boolean
  ) => void;
  addSticker: (stickerId: string, customImageUrl?: string) => void;
  updateSticker: (uid: string, patch: Partial<PlacedSticker>, recordHistory?: boolean) => void;
  duplicateSticker: (uid: string) => void;
  deleteSticker: (uid: string) => void;
  addText: (text: string) => void;
  updateText: (uid: string, patch: Partial<PlacedText>, recordHistory?: boolean) => void;
  deleteText: (uid: string) => void;
  setFilter: (filterId: FilterId) => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  resetEditor: () => void;

  startNewPhotoboothSession: (templateId?: string) => void;
}

const PhotoboothContext = createContext<PhotoboothContextValue | null>(null);

export const PhotoboothProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<PageRoute>('templates');
  const [language, setLanguage] = useState<LanguageCode>('vi');

  const templates = RAKKA_STRIP_TEMPLATES;
  const [photos, setPhotos] = useState<string[]>(SAMPLE_FOUR_CUTS);
  const [videoClips, setVideoClips] = useState<(string | null)[]>([null, null, null, null]);
  const [retakeTargetIndex, setRetakeTargetIndex] = useState<number | null>(null);
  const [customStickers, setCustomStickers] = useState<RakkaStickerDef[]>([]);

  const [config, setConfig] = useState<StripConfig>(() =>
    buildConfigFromTemplate(RAKKA_STRIP_TEMPLATES[0])
  );
  const [undoStack, setUndoStack] = useState<StripConfig[]>([]);
  const [redoStack, setRedoStack] = useState<StripConfig[]>([]);

  const navigate = useCallback((to: PageRoute) => {
    setRoute(to);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const selectedTemplate =
    templates.find((t) => t.id === config.templateId) ?? templates[0];

  const updateConfig = useCallback(
    (
      updater: Partial<StripConfig> | ((prev: StripConfig) => StripConfig),
      recordHistory = true
    ) => {
      setConfig((prev) => {
        const next =
          typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };
        if (recordHistory) {
          setUndoStack((u) => [...u.slice(-24), prev]);
          setRedoStack([]);
        }
        return next;
      });
    },
    []
  );

  const selectTemplate = useCallback(
    (templateId: string) => {
      const tpl = templates.find((t) => t.id === templateId);
      if (!tpl) return;
      updateConfig({ templateId: tpl.id, frameColor: tpl.defaultBgColor });
    },
    [templates, updateConfig]
  );

  const replacePhotoAt = useCallback((index: number, dataUrl: string) => {
    setPhotos((prev) => {
      const copy = [...prev];
      copy[index] = dataUrl;
      return copy;
    });
    setVideoClips((prev) => {
      const copy = [...prev];
      copy[index] = null;
      return copy;
    });
  }, []);

  const addSticker = useCallback(
    (stickerId: string, customImageUrl?: string) => {
      const def = getRakkaStickerById(stickerId);
      const uid = `stk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const offset = (config.stickers.length % 5) * 6;
      const newSticker: PlacedSticker = {
        uid,
        stickerId,
        customImageUrl,
        x: 34 + offset,
        y: 26 + offset * 1.4,
        scale: def?.defaultScale ?? 1.4,
        rotation: def?.defaultRotation ?? 0,
      };
      updateConfig((prev) => ({
        ...prev,
        stickers: [...prev.stickers, newSticker],
      }));
    },
    [config.stickers.length, updateConfig]
  );

  const addCustomDieCutSticker = useCallback(
    (label: string, imageUrl: string) => {
      const id = `custom-${Date.now().toString(36)}`;
      const def: RakkaStickerDef = {
        id,
        label,
        category: 'Cute',
        imageUrl,
        defaultScale: 1.7,
        defaultRotation: 0,
      };
      setCustomStickers((prev) => [def, ...prev]);
      addSticker(id, imageUrl);
    },
    [addSticker]
  );

  const updateSticker = useCallback(
    (uid: string, patch: Partial<PlacedSticker>, recordHistory = true) => {
      updateConfig(
        (prev) => ({
          ...prev,
          stickers: prev.stickers.map((s) => (s.uid === uid ? { ...s, ...patch } : s)),
        }),
        recordHistory
      );
    },
    [updateConfig]
  );

  const duplicateSticker = useCallback(
    (uid: string) => {
      updateConfig((prev) => {
        const target = prev.stickers.find((s) => s.uid === uid);
        if (!target) return prev;
        const copy: PlacedSticker = {
          ...target,
          uid: `stk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          x: Math.min(92, target.x + 7),
          y: Math.min(92, target.y + 5),
        };
        return { ...prev, stickers: [...prev.stickers, copy] };
      });
    },
    [updateConfig]
  );

  const deleteSticker = useCallback(
    (uid: string) => {
      updateConfig((prev) => ({
        ...prev,
        stickers: prev.stickers.filter((s) => s.uid !== uid),
      }));
    },
    [updateConfig]
  );

  const addText = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      const newText: PlacedText = {
        uid: `txt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        text: trimmed,
        x: 50,
        y: 50,
        fontSize: 16,
        color: '#1A3C8F',
        fontFamily: 'Pretendard',
        rotation: 0,
      };
      updateConfig((prev) => ({
        ...prev,
        texts: [...prev.texts, newText],
      }));
    },
    [updateConfig]
  );

  const updateText = useCallback(
    (uid: string, patch: Partial<PlacedText>, recordHistory = true) => {
      updateConfig(
        (prev) => ({
          ...prev,
          texts: prev.texts.map((t) => (t.uid === uid ? { ...t, ...patch } : t)),
        }),
        recordHistory
      );
    },
    [updateConfig]
  );

  const deleteText = useCallback(
    (uid: string) => {
      updateConfig((prev) => ({
        ...prev,
        texts: prev.texts.filter((t) => t.uid !== uid),
      }));
    },
    [updateConfig]
  );

  const setFilter = useCallback(
    (filterId: FilterId) => {
      updateConfig({ filterId });
    },
    [updateConfig]
  );

  const undo = useCallback(() => {
    setUndoStack((u) => {
      if (u.length === 0) return u;
      const prev = u[u.length - 1];
      setConfig((curr) => {
        setRedoStack((r) => [...r, curr]);
        return prev;
      });
      return u.slice(0, -1);
    });
  }, []);

  const redo = useCallback(() => {
    setRedoStack((r) => {
      if (r.length === 0) return r;
      const next = r[r.length - 1];
      setConfig((curr) => {
        setUndoStack((u) => [...u, curr]);
        return next;
      });
      return r.slice(0, -1);
    });
  }, []);

  const resetEditor = useCallback(() => {
    const fresh = buildConfigFromTemplate(selectedTemplate);
    updateConfig(fresh, true);
  }, [selectedTemplate, updateConfig]);

  const startNewPhotoboothSession = useCallback(
    (templateId?: string) => {
      if (templateId) {
        selectTemplate(templateId);
      }
      setRetakeTargetIndex(null);
      setVideoClips([null, null, null, null]);
      navigate('templates');
    },
    [navigate, selectTemplate]
  );

  return (
    <PhotoboothContext.Provider
      value={{
        route,
        navigate,
        language,
        setLanguage,
        templates,
        selectedTemplate,
        selectTemplate,
        photos,
        setPhotos,
        videoClips,
        setVideoClips,
        replacePhotoAt,
        retakeTargetIndex,
        setRetakeTargetIndex,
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
        redo,
        canUndo: undoStack.length > 0,
        canRedo: redoStack.length > 0,
        resetEditor,
        startNewPhotoboothSession,
      }}
    >
      {children}
    </PhotoboothContext.Provider>
  );
};

export function usePhotobooth(): PhotoboothContextValue {
  const ctx = useContext(PhotoboothContext);
  if (!ctx) {
    throw new Error('usePhotobooth must be used inside PhotoboothProvider');
  }
  return ctx;
}
