/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { Printer, Wifi, WifiOff } from 'lucide-react';
import type {
  AppView,
  Language,
  PrintSettings,
  SketchStroke,
  StencilSettings,
  TattooDesign,
  TextOverlay,
} from './types/studio';
import { BUILTIN_DESIGNS } from './data/flashGallery';
import { PAPER_SIZES, PRINTER_PROFILES } from './data/printers';
import { getCopy } from './data/i18n';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { PWAInstallButton } from './components/PWAInstallButton';
import { StudioCanvasView } from './components/StudioCanvasView';
import { GalleryView } from './components/GalleryView';
import { AIGeneratorView } from './components/AIGeneratorView';
import { PrintSetupView } from './components/PrintSetupView';
import {
  buildFilteredArtworkCanvas,
  loadImageElement,
  renderCalibrationTestSheet,
  renderPrintSheetPages,
} from './utils/canvasRender';

const STORAGE_KEYS = {
  SAVED_DESIGNS: 'tintaprint.savedDesigns.v1',
  AI_HISTORY: 'tintaprint.aiHistory.v1',
  LANGUAGE: 'tintaprint.lang.v1',
  PRINT_SETTINGS: 'tintaprint.print.v1',
};

const DEFAULT_PRINT_SETTINGS: PrintSettings = {
  printerId: 'epson-l3210',
  paperId: 'a4',
  customWidthMm: 210,
  customHeightMm: 297,
  orientation: 'portrait',
  layoutMode: 'single',
  overlapMm: 14,
  gridCopies: 4,
  showCropMarks: true,
  showCrosshairs: false,
  showRulerStrip: true,
  showCalibrationSquare: true,
  draftInkSave: false,
};

function createDefaultStencil(design: TattooDesign): StencilSettings {
  const widthCm = design.defaultWidthCm || 12;
  const heightCm = Number((widthCm / (design.aspectRatio || 1)).toFixed(1));
  return {
    mode: 'original',
    contrast: 10,
    brightness: 0,
    threshold: 148,
    edgeSensitivity: 55,
    lineBoldness: 45,
    opacity: 100,
    mirror: false,
    rotationDeg: 0,
    offsetXMm: 0,
    offsetYMm: 0,
    widthCm,
    heightCm,
    lockAspect: true,
    symmetryX: false,
  };
}

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const isOnline = useOnlineStatus();
  const [language, setLanguage] = useState<Language>(() =>
    readStorage<Language>(STORAGE_KEYS.LANGUAGE, 'fil')
  );
  const [view, setView] = useState<AppView>('studio');

  const [savedDesigns, setSavedDesigns] = useState<TattooDesign[]>(() =>
    readStorage<TattooDesign[]>(STORAGE_KEYS.SAVED_DESIGNS, [])
  );
  const [aiHistory, setAiHistory] = useState<TattooDesign[]>(() =>
    readStorage<TattooDesign[]>(STORAGE_KEYS.AI_HISTORY, [])
  );
  const [printSettings, setPrintSettings] = useState<PrintSettings>(() => ({
    ...DEFAULT_PRINT_SETTINGS,
    ...readStorage<Partial<PrintSettings>>(STORAGE_KEYS.PRINT_SETTINGS, {}),
  }));

  const [activeDesign, setActiveDesign] = useState<TattooDesign>(BUILTIN_DESIGNS[0]);
  const [stencil, setStencil] = useState<StencilSettings>(() =>
    createDefaultStencil(BUILTIN_DESIGNS[0])
  );

  // Sketch drawing history (undo / redo)
  const [strokes, setStrokes] = useState<SketchStroke[]>([]);
  const [redoStack, setRedoStack] = useState<SketchStroke[]>([]);
  const [textOverlays, setTextOverlays] = useState<TextOverlay[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  // Filtered canvas cache shared with Print Setup & PNG export
  const filteredArtRef = useRef<HTMLCanvasElement | null>(null);
  const [printPages, setPrintPages] = useState<string[]>([]);
  const [printOverridePages, setPrintOverridePages] = useState<string[] | null>(null);

  const t = getCopy(language);

  const activePrinter = useMemo(
    () => PRINTER_PROFILES.find((p) => p.id === printSettings.printerId) ?? PRINTER_PROFILES[0],
    [printSettings.printerId]
  );
  const activePaper = useMemo(
    () => PAPER_SIZES.find((p) => p.id === printSettings.paperId) ?? PAPER_SIZES[0],
    [printSettings.paperId]
  );

  // Persist offline state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.LANGUAGE, JSON.stringify(language));
    } catch {
      // ignore storage quota errors
    }
  }, [language]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SAVED_DESIGNS, JSON.stringify(savedDesigns));
    } catch {
      // ignore quota errors
    }
  }, [savedDesigns]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.AI_HISTORY, JSON.stringify(aiHistory));
    } catch {
      // ignore quota errors
    }
  }, [aiHistory]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.PRINT_SETTINGS, JSON.stringify(printSettings));
    } catch {
      // ignore quota errors
    }
  }, [printSettings]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3000);
  };

  // Re-generate live preview pages whenever Print Setup is open or print inputs change
  useEffect(() => {
    if (view !== 'print') return;
    let cancelled = false;

    const generate = async () => {
      let art = filteredArtRef.current;
      if (!art) {
        try {
          const img = await loadImageElement(activeDesign.src);
          art = buildFilteredArtworkCanvas(img, stencil, printSettings.draftInkSave, 900);
          filteredArtRef.current = art;
        } catch {
          art = null;
        }
      }
      if (cancelled) return;
      const pages = renderPrintSheetPages(
        art,
        stencil,
        strokes,
        textOverlays,
        activePaper,
        activePrinter,
        printSettings,
        110
      );
      setPrintPages(pages);
    };
    generate();

    return () => {
      cancelled = true;
    };
  }, [
    view,
    activeDesign.src,
    stencil,
    strokes,
    textOverlays,
    activePaper,
    activePrinter,
    printSettings,
  ]);

  const handleLoadDesign = (design: TattooDesign, targetView: AppView = 'studio') => {
    setActiveDesign(design);
    setStencil(createDefaultStencil(design));
    setStrokes([]);
    setRedoStack([]);
    setTextOverlays([]);
    filteredArtRef.current = null;
    setView(targetView);
  };

  const handleUploadFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      showToast(language === 'fil' ? 'Image file lang (PNG, JPG, SVG, WEBP).' : 'Please select an image file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result);
      let aspectRatio = 1;
      try {
        const img = await loadImageElement(dataUrl);
        aspectRatio = img.naturalHeight > 0 ? img.naturalWidth / img.naturalHeight : 1;
      } catch {
        aspectRatio = 1;
      }
      const uploaded: TattooDesign = {
        id: `upload-${Date.now()}`,
        title: file.name.replace(/\.[^.]+$/, '').slice(0, 32) || 'Uploaded Sketch',
        style: 'Fine Line',
        src: dataUrl,
        aspectRatio: Number(aspectRatio.toFixed(2)) || 1,
        defaultWidthCm: 12,
        source: 'upload',
        description: 'Uploaded client reference converted for stencil prep.',
        createdAt: Date.now(),
      };
      setSavedDesigns((prev) => [uploaded, ...prev]);
      handleLoadDesign(uploaded, 'studio');
      showToast(t.savedToast);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveCurrentDesign = () => {
    const exists = savedDesigns.some((d) => d.id === activeDesign.id);
    if (exists) {
      setSavedDesigns((prev) =>
        prev.map((d) =>
          d.id === activeDesign.id
            ? { ...d, defaultWidthCm: stencil.widthCm, aspectRatio: stencil.widthCm / Math.max(0.5, stencil.heightCm) }
            : d
        )
      );
    } else {
      const copy: TattooDesign = {
        ...activeDesign,
        id: `saved-${Date.now()}`,
        defaultWidthCm: stencil.widthCm,
        createdAt: Date.now(),
      };
      setSavedDesigns((prev) => [copy, ...prev]);
    }
    showToast(t.savedToast);
  };

  const handleDownloadHighResPng = async () => {
    try {
      const img = await loadImageElement(activeDesign.src);
      const art = buildFilteredArtworkCanvas(img, stencil, printSettings.draftInkSave, 1600);
      const pages = renderPrintSheetPages(
        art,
        stencil,
        strokes,
        textOverlays,
        activePaper,
        activePrinter,
        printSettings,
        240
      );
      pages.forEach((dataUrl, i) => {
        const link = document.createElement('a');
        const safeName = activeDesign.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        link.download = `${safeName}-${activePrinter.id}${pages.length > 1 ? `-p${i + 1}` : ''}.png`;
        link.href = dataUrl;
        document.body.appendChild(link);
        link.click();
        link.remove();
      });
      showToast(
        language === 'fil'
          ? `Na-download na ang ${pages.length} print sheet PNG.`
          : `Downloaded ${pages.length} print-ready PNG sheet${pages.length > 1 ? 's' : ''}.`
      );
    } catch {
      showToast(language === 'fil' ? 'Hindi ma-export ang PNG.' : 'Could not export PNG.');
    }
  };

  const triggerBrowserPrint = async (calibration = false) => {
    try {
      let pages: string[];
      if (calibration) {
        pages = [renderCalibrationTestSheet(activePaper, activePrinter, printSettings, 200)];
      } else {
        const img = await loadImageElement(activeDesign.src);
        const art = buildFilteredArtworkCanvas(img, stencil, printSettings.draftInkSave, 1500);
        pages = renderPrintSheetPages(
          art,
          stencil,
          strokes,
          textOverlays,
          activePaper,
          activePrinter,
          printSettings,
          200
        );
      }
      setPrintOverridePages(pages);
      window.setTimeout(() => {
        window.print();
        window.setTimeout(() => setPrintOverridePages(null), 800);
      }, 150);
    } catch {
      showToast(language === 'fil' ? 'Hindi maihanda ang print sheet.' : 'Could not prepare print sheet.');
    }
  };

  const navItems: { id: AppView; label: string }[] = [
    { id: 'studio', label: t.navStudio },
    { id: 'gallery', label: t.navGallery },
    { id: 'ai', label: t.navAI },
    { id: 'print', label: t.navPrint },
  ];

  const printablePages = printOverridePages ?? printPages;

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F5F3] text-[#18181B]">
      {/* Strictly 3-zone Top Bar Contract */}
      <header className="no-print sticky top-0 z-30 border-b border-zinc-200 bg-white/95 backdrop-blur-sm">
        <div className="flex items-center justify-between gap-8 px-4 sm:px-6 h-16">
          {/* Zone 1: Single brand wordmark */}
          <button
            type="button"
            onClick={() => setView('studio')}
            className="font-display text-xl font-bold tracking-tight text-zinc-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            TintaPrint
          </button>

          {/* Zone 2: 4 clean single-line text nav links */}
          <nav aria-label="Primary" className="hidden md:flex items-center gap-7 text-sm font-medium">
            {navItems.map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-[#254EDB] text-zinc-900'
                      : 'border-transparent text-zinc-500 hover:text-zinc-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <button
            type="button"
            onClick={() => {
              setView('print');
            }}
            className="inline-flex items-center gap-2 rounded-md bg-[#254EDB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D3FAD] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            {t.printAction}
          </button>
        </div>

        {/* Mobile navigation row */}
        <nav
          aria-label="Mobile navigation"
          className="flex md:hidden items-center justify-around border-t border-zinc-100 px-2 py-1.5 text-xs font-medium"
        >
          {navItems.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`rounded-md px-3 py-1.5 whitespace-nowrap cursor-pointer ${
                  active ? 'bg-zinc-900 text-white' : 'text-zinc-600'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <main className="no-print flex-1">
        {view === 'studio' && (
          <StudioCanvasView
            language={language}
            activeDesign={activeDesign}
            stencil={stencil}
            onStencilChange={(next) => setStencil((prev) => ({ ...prev, ...next }))}
            strokes={strokes}
            onPushStroke={(stroke) => {
              setStrokes((prev) => [...prev, stroke]);
              setRedoStack([]);
            }}
            onUndo={() => {
              if (strokes.length === 0) return;
              const last = strokes[strokes.length - 1];
              setStrokes((prev) => prev.slice(0, -1));
              setRedoStack((prev) => [...prev, last]);
            }}
            onRedo={() => {
              if (redoStack.length === 0) return;
              const restored = redoStack[redoStack.length - 1];
              setRedoStack((prev) => prev.slice(0, -1));
              setStrokes((prev) => [...prev, restored]);
            }}
            canUndo={strokes.length > 0}
            canRedo={redoStack.length > 0}
            onClearSketch={() => {
              setStrokes([]);
              setRedoStack([]);
              setTextOverlays([]);
            }}
            textOverlays={textOverlays}
            onAddText={(overlay) => setTextOverlays((prev) => [...prev, overlay])}
            onRemoveLastText={() => setTextOverlays((prev) => prev.slice(0, -1))}
            paper={activePaper}
            printer={activePrinter}
            printSettings={printSettings}
            onUploadFile={handleUploadFile}
            onSaveDesign={handleSaveCurrentDesign}
            onDownloadPng={handleDownloadHighResPng}
            onGoPrint={() => setView('print')}
            onFilteredArtReady={(canvas) => {
              filteredArtRef.current = canvas;
            }}
          />
        )}

        {view === 'gallery' && (
          <GalleryView
            language={language}
            builtinDesigns={BUILTIN_DESIGNS}
            savedDesigns={savedDesigns}
            onSelectEdit={(design) => handleLoadDesign(design, 'studio')}
            onSelectPrint={(design) => handleLoadDesign(design, 'print')}
            onDeleteSaved={(id) => {
              setSavedDesigns((prev) => prev.filter((d) => d.id !== id));
              setAiHistory((prev) => prev.filter((d) => d.id !== id));
            }}
            onUploadFile={handleUploadFile}
            onGoStudio={() => setView('studio')}
          />
        )}

        {view === 'ai' && (
          <AIGeneratorView
            language={language}
            history={aiHistory}
            onGenerated={(design) => {
              setAiHistory((prev) => [design, ...prev].slice(0, 12));
              setSavedDesigns((prev) => [design, ...prev]);
            }}
            onSendToStudio={(design) => handleLoadDesign(design, 'studio')}
            onPrintDirect={(design) => handleLoadDesign(design, 'print')}
          />
        )}

        {view === 'print' && (
          <PrintSetupView
            language={language}
            activeDesign={activeDesign}
            stencil={stencil}
            onStencilChange={(next) => setStencil((prev) => ({ ...prev, ...next }))}
            printSettings={printSettings}
            onPrintSettingsChange={(next) =>
              setPrintSettings((prev) => ({ ...prev, ...next }))
            }
            previewPages={printPages}
            onTriggerPrint={() => triggerBrowserPrint(false)}
            onPrintCalibration={() => triggerBrowserPrint(true)}
            onDownloadSheets={handleDownloadHighResPng}
          />
        )}
      </main>

      {/* Quiet Studio Footer with Language Toggle, Offline Indicator & PWA Install */}
      <footer className="no-print border-t border-zinc-200 bg-white px-4 sm:px-6 py-3">
        <div className="mx-auto flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-600">
          <div className="flex items-center gap-3">
            <span className="font-medium text-zinc-800">TintaPrint Studio</span>
            <span className="text-zinc-300" aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5">
              {isOnline ? (
                <>
                  <Wifi className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
                  <span>{t.onlineLabel}</span>
                </>
              ) : (
                <>
                  <WifiOff className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                  <span className="text-amber-700 font-medium">{t.offlineLabel}</span>
                </>
              )}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <PWAInstallButton language={language} />
            <div
              className="flex items-center gap-0.5 rounded-md bg-zinc-100 p-0.5"
              role="group"
              aria-label="Language"
            >
              <button
                type="button"
                onClick={() => setLanguage('fil')}
                aria-pressed={language === 'fil'}
                className={`rounded px-2 py-1 text-[11px] font-medium cursor-pointer ${
                  language === 'fil' ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-500'
                }`}
              >
                FIL
              </button>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                aria-pressed={language === 'en'}
                className={`rounded px-2 py-1 text-[11px] font-medium cursor-pointer ${
                  language === 'en' ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-500'
                }`}
              >
                EN
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Offline Banner (only shown when actually offline) */}
      {!isOnline && (
        <div
          role="status"
          className="no-print fixed bottom-14 left-4 z-40 rounded-md bg-amber-600 px-3 py-2 text-xs font-medium text-white shadow-md"
        >
          {t.offlineBanner}
        </div>
      )}

      {/* Action Toast */}
      {toast && (
        <div
          role="status"
          className="no-print fixed bottom-14 right-4 z-40 rounded-md bg-zinc-900 px-3.5 py-2 text-xs font-medium text-white shadow-md"
        >
          {toast}
        </div>
      )}

      {/* Exact-scale print-only output sheets */}
      <div className="print-only-root" aria-hidden="true">
        {printablePages.map((src, i) => (
          <div key={i} className="print-sheet-page">
            <img src={src} alt="" />
          </div>
        ))}
      </div>
    </div>
  );
}
