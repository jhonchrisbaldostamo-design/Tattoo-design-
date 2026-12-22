import React, { useMemo } from 'react';
import { CheckSquare, Download, FlipHorizontal2, Printer, TestTube2 } from 'lucide-react';
import type {
  Language,
  PaperSize,
  PrintLayoutMode,
  PrinterProfile,
  PrintSettings,
  StencilSettings,
  TattooDesign,
} from '../types/studio';
import { getCopy } from '../data/i18n';
import { PAPER_SIZES, PRINTER_PROFILES } from '../data/printers';
import {
  calculateMultiCopyGrid,
  calculatePosterTiles,
  cmToMm,
} from '../utils/stencilMath';
import { resolvePaperDimensions } from '../utils/canvasRender';

interface PrintSetupViewProps {
  language: Language;
  activeDesign: TattooDesign;
  stencil: StencilSettings;
  onStencilChange: (next: Partial<StencilSettings>) => void;
  printSettings: PrintSettings;
  onPrintSettingsChange: (next: Partial<PrintSettings>) => void;
  previewPages: string[];
  onTriggerPrint: () => void;
  onPrintCalibration: () => void;
  onDownloadSheets: () => void;
}

export const PrintSetupView: React.FC<PrintSetupViewProps> = ({
  language,
  activeDesign,
  stencil,
  onStencilChange,
  printSettings,
  onPrintSettingsChange,
  previewPages,
  onTriggerPrint,
  onPrintCalibration,
  onDownloadSheets,
}) => {
  const t = getCopy(language);

  const activePrinter: PrinterProfile =
    PRINTER_PROFILES.find((p) => p.id === printSettings.printerId) ?? PRINTER_PROFILES[0];
  const activePaper: PaperSize =
    PAPER_SIZES.find((p) => p.id === printSettings.paperId) ?? PAPER_SIZES[0];
  const paperDim = resolvePaperDimensions(activePaper, printSettings);

  const layoutStats = useMemo(() => {
    const wMm = cmToMm(stencil.widthCm);
    const hMm = cmToMm(stencil.heightCm);
    const tiles = calculatePosterTiles(
      wMm,
      hMm,
      paperDim.widthMm,
      paperDim.heightMm,
      activePrinter.marginMm,
      printSettings.overlapMm
    );
    const grid = calculateMultiCopyGrid(
      wMm,
      hMm,
      paperDim.widthMm,
      paperDim.heightMm,
      activePrinter.marginMm,
      6,
      printSettings.gridCopies
    );
    return {
      fitsSinglePage: tiles.length === 1,
      tileCount: tiles.length,
      tileRows: tiles[0]?.totalRows ?? 1,
      tileCols: tiles[0]?.totalCols ?? 1,
      maxGridCopies: grid.maxFit,
    };
  }, [stencil.widthCm, stencil.heightCm, paperDim, activePrinter.marginMm, printSettings.overlapMm, printSettings.gridCopies]);

  const handleSelectPrinter = (printer: PrinterProfile) => {
    onPrintSettingsChange({
      printerId: printer.id,
      paperId: printer.defaultPaperId,
    });
    onStencilChange({
      mode: printer.defaultStencilMode,
      threshold: printer.defaultThreshold,
    });
  };

  const layoutModes: { id: PrintLayoutMode; label: string }[] = [
    { id: 'single', label: t.layoutSingle },
    { id: 'poster', label: t.layoutPoster },
    { id: 'grid', label: t.layoutGrid },
  ];

  return (
    <div className="mx-auto max-w-[1240px] px-4 sm:px-6 py-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-zinc-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900">
            {t.printTitle}
          </h1>
          <p className="mt-1.5 text-sm text-zinc-600 max-w-2xl">{t.printSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onPrintCalibration}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-3.5 py-2 text-xs font-medium text-zinc-800 hover:bg-zinc-50 cursor-pointer whitespace-nowrap"
          >
            <TestTube2 className="h-3.5 w-3.5" aria-hidden="true" />
            {t.printTestBtn}
          </button>
          <button
            type="button"
            onClick={onDownloadSheets}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-3.5 py-2 text-xs font-medium text-zinc-800 hover:bg-zinc-50 cursor-pointer whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            {t.downloadSheetBtn}
          </button>
          <button
            type="button"
            onClick={onTriggerPrint}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#254EDB] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1D3FAD] cursor-pointer whitespace-nowrap"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            {t.printNowBtn}
          </button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-[440px_1fr] gap-6 items-start">
        {/* Left Settings Column */}
        <div className="flex flex-col gap-5">
          {/* Printer Profile Selector */}
          <section className="rounded-lg border border-zinc-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-zinc-900 mb-3">{t.printerLabel}</h2>
            <div className="flex flex-col gap-2">
              {PRINTER_PROFILES.map((printer) => {
                const selected = printer.id === printSettings.printerId;
                return (
                  <button
                    key={printer.id}
                    type="button"
                    onClick={() => handleSelectPrinter(printer)}
                    aria-pressed={selected}
                    className={`w-full rounded-md border p-3 text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#254EDB] bg-[#254EDB]/5'
                        : 'border-zinc-200 bg-white hover:border-zinc-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-zinc-900">{printer.name}</span>
                      <span className="text-[10px] font-mono text-zinc-500 whitespace-nowrap">
                        {printer.featured ? 'Recommended · ' : ''}
                        {printer.maxDpi}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-zinc-600 leading-snug">
                      {language === 'fil' ? printer.bestForFil : printer.bestForEn}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Paper, Orientation & Layout Mode */}
          <section className="rounded-lg border border-zinc-200 bg-white p-5 flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="paper-size-select" className="block text-xs font-semibold text-zinc-900 mb-1">
                  {t.paperLabel}
                </label>
                <select
                  id="paper-size-select"
                  value={printSettings.paperId}
                  onChange={(e) => onPrintSettingsChange({ paperId: e.target.value })}
                  className="w-full rounded-md border border-zinc-300 bg-white px-2.5 py-2 text-xs text-zinc-900 focus:border-[#254EDB] focus:outline-none"
                >
                  {PAPER_SIZES.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block text-xs font-semibold text-zinc-900 mb-1">
                  {t.orientationLabel}
                </span>
                <div className="grid grid-cols-2 gap-1 p-1 bg-zinc-100 rounded-md">
                  {(['portrait', 'landscape'] as const).map((o) => (
                    <button
                      key={o}
                      type="button"
                      onClick={() => onPrintSettingsChange({ orientation: o })}
                      className={`rounded py-1 text-xs font-medium cursor-pointer ${
                        printSettings.orientation === o
                          ? 'bg-white text-zinc-900 shadow-xs'
                          : 'text-zinc-600'
                      }`}
                    >
                      {o === 'portrait' ? t.portrait : t.landscape}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {printSettings.paperId === 'custom' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="custom-w" className="block text-[11px] text-zinc-600 mb-1">
                    Width (mm)
                  </label>
                  <input
                    id="custom-w"
                    type="number"
                    min={50}
                    max={600}
                    value={printSettings.customWidthMm}
                    onChange={(e) => onPrintSettingsChange({ customWidthMm: Number(e.target.value) || 210 })}
                    className="w-full rounded-md border border-zinc-300 px-2.5 py-1.5 font-mono text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="custom-h" className="block text-[11px] text-zinc-600 mb-1">
                    Height (mm)
                  </label>
                  <input
                    id="custom-h"
                    type="number"
                    min={50}
                    max={900}
                    value={printSettings.customHeightMm}
                    onChange={(e) => onPrintSettingsChange({ customHeightMm: Number(e.target.value) || 297 })}
                    className="w-full rounded-md border border-zinc-300 px-2.5 py-1.5 font-mono text-xs tabular-nums"
                  />
                </div>
              </div>
            )}

            <div>
              <span className="block text-xs font-semibold text-zinc-900 mb-1">
                {t.layoutModeLabel}
              </span>
              <div className="grid grid-cols-3 gap-1 p-1 bg-zinc-100 rounded-md">
                {layoutModes.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onPrintSettingsChange({ layoutMode: m.id })}
                    aria-pressed={printSettings.layoutMode === m.id}
                    className={`rounded px-2 py-1.5 text-[11px] font-medium cursor-pointer whitespace-nowrap ${
                      printSettings.layoutMode === m.id
                        ? 'bg-white text-zinc-900 shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {printSettings.layoutMode === 'poster' && (
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <label htmlFor="overlap-slider" className="font-medium text-zinc-700">
                    {t.overlapLabel}
                  </label>
                  <span className="font-mono tabular-nums text-zinc-600">
                    {printSettings.overlapMm} mm · {layoutStats.tileCount} {t.pageWord} ({layoutStats.tileCols}×{layoutStats.tileRows})
                  </span>
                </div>
                <input
                  id="overlap-slider"
                  type="range"
                  min={5}
                  max={30}
                  value={printSettings.overlapMm}
                  onChange={(e) => onPrintSettingsChange({ overlapMm: Number(e.target.value) })}
                  className="studio-slider w-full"
                />
                {layoutStats.fitsSinglePage && (
                  <p className="mt-1.5 text-[11px] text-zinc-500">
                    {language === 'fil'
                      ? 'Kasya ang design sa 1 pahina. Lakihan ang cm width sa Studio para mag-split sa maraming A4 sheets.'
                      : 'Design currently fits on 1 sheet. Increase its cm width in Studio to split across multiple A4 pages.'}
                  </p>
                )}
              </div>
            )}

            {printSettings.layoutMode === 'grid' && (
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <label htmlFor="copies-slider" className="font-medium text-zinc-700">
                    {t.copiesLabel}
                  </label>
                  <span className="font-mono tabular-nums text-zinc-600">
                    {Math.min(printSettings.gridCopies, layoutStats.maxGridCopies)} / {layoutStats.maxGridCopies} max
                  </span>
                </div>
                <input
                  id="copies-slider"
                  type="range"
                  min={1}
                  max={Math.max(1, layoutStats.maxGridCopies)}
                  value={Math.min(printSettings.gridCopies, Math.max(1, layoutStats.maxGridCopies))}
                  onChange={(e) => onPrintSettingsChange({ gridCopies: Number(e.target.value) })}
                  className="studio-slider w-full"
                />
              </div>
            )}

            <button
              type="button"
              onClick={() => onStencilChange({ mirror: !stencil.mirror })}
              aria-pressed={stencil.mirror}
              className={`flex items-center justify-between rounded-md border px-3 py-2 text-xs font-medium cursor-pointer ${
                stencil.mirror
                  ? 'border-[#254EDB] bg-[#254EDB]/8 text-[#1D3FAD]'
                  : 'border-zinc-200 text-zinc-800 hover:bg-zinc-50'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <FlipHorizontal2 className="h-3.5 w-3.5" aria-hidden="true" />
                {t.mirrorLabel}
              </span>
              <span className="font-mono">{stencil.mirror ? 'ON' : 'OFF'}</span>
            </button>
          </section>

          {/* Stencil Marks & Ink Save */}
          <section className="rounded-lg border border-zinc-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-zinc-900 mb-3">{t.marksTitle}</h2>
            <div className="flex flex-col gap-2.5 text-xs">
              {(
                [
                  { key: 'showCropMarks', label: t.cropMarks },
                  { key: 'showCrosshairs', label: t.crosshairs },
                  { key: 'showRulerStrip', label: t.rulerStrip },
                  { key: 'showCalibrationSquare', label: t.calibrationSquare },
                  { key: 'draftInkSave', label: t.draftInkSave },
                ] as const
              ).map((item) => (
                <label key={item.key} className="flex items-center gap-2.5 cursor-pointer text-zinc-800">
                  <input
                    type="checkbox"
                    checked={printSettings[item.key]}
                    onChange={(e) => onPrintSettingsChange({ [item.key]: e.target.checked })}
                    className="h-4 w-4 rounded border-zinc-300 accent-[#254EDB]"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
          </section>

          {/* Epson L3210 Setup Checklist */}
          <section className="rounded-lg border border-zinc-200 bg-zinc-50 p-5">
            <div className="flex items-center gap-2 mb-3">
              <CheckSquare className="h-4 w-4 text-[#254EDB]" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-zinc-900">{t.checklistTitle}</h2>
            </div>
            <ol className="space-y-2 text-xs text-zinc-700 leading-relaxed list-decimal list-inside">
              {t.checklistSteps.map((step, idx) => (
                <li key={idx}>{step}</li>
              ))}
            </ol>
            <p className="mt-3 pt-3 border-t border-zinc-200 text-xs text-zinc-600">
              <span className="font-semibold text-zinc-900">{activePrinter.recommendedPaperType}</span>
              {' · '}
              <span>{activePrinter.recommendedQuality}</span>
              {' — '}
              {language === 'fil' ? activePrinter.inkSavingNoteFil : activePrinter.inkSavingNoteEn}
            </p>
          </section>
        </div>

        {/* Right Live Print Sheet Preview */}
        <section className="drafting-surface lg:sticky lg:top-20 rounded-lg border border-zinc-200 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white/95 border-b border-zinc-200 px-4 py-2.5 text-xs">
            <div className="font-medium text-zinc-900">
              {activeDesign.title}
              <span className="text-zinc-300 mx-2">·</span>
              <span className="font-mono text-zinc-600 tabular-nums">
                {stencil.widthCm.toFixed(1)} × {stencil.heightCm.toFixed(1)} cm
              </span>
            </div>
            <div className="font-mono text-zinc-600 tabular-nums">
              {previewPages.length} {t.pageWord} · {paperDim.widthMm}×{paperDim.heightMm} mm · {activePrinter.name}
            </div>
          </div>

          <div className="p-5 sm:p-8">

          <div
            className={`grid gap-6 ${
              previewPages.length === 1 ? 'grid-cols-1 max-w-[520px] mx-auto' : 'grid-cols-1 sm:grid-cols-2'
            }`}
          >
            {previewPages.map((src, idx) => (
              <figure key={idx} className="flex flex-col">
                <div className="bg-white shadow-[0_12px_32px_rgba(24,24,27,0.14)] ring-1 ring-zinc-300/80 overflow-hidden">
                  <img
                    src={src}
                    alt={`Print sheet preview page ${idx + 1}`}
                    className="block w-full h-auto"
                  />
                </div>
                <figcaption className="mt-2 flex items-center justify-between font-mono text-[11px] text-zinc-600 tabular-nums">
                  <span>
                    {t.pageWord} {idx + 1} / {previewPages.length}
                  </span>
                  <span>
                    {stencil.mirror ? 'MIRRORED' : 'NORMAL'} · 100%
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
          </div>
        </section>
      </div>
    </div>
  );
};
