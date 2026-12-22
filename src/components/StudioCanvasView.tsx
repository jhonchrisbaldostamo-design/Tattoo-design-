import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  Circle,
  Download,
  Eraser,
  FlipHorizontal2,
  Lock,
  Minus,
  Move,
  Paintbrush,
  PenTool,
  Printer,
  Redo2,
  Save,
  Trash2,
  Type,
  Undo2,
  Unlock,
  Upload,
} from 'lucide-react';
import type {
  BodyGuide,
  DrawTool,
  Language,
  PaperSize,
  PrinterProfile,
  PrintSettings,
  SketchPoint,
  SketchStroke,
  StencilMode,
  StencilSettings,
  TattooDesign,
  TextOverlay,
  Unit,
} from '../types/studio';
import { getCopy } from '../data/i18n';
import {
  buildFilteredArtworkCanvas,
  drawSketchStrokes,
  drawTextOverlays,
  loadImageElement,
  resolvePaperDimensions,
} from '../utils/canvasRender';
import { cmToMm, computeAspectLockedSize, mmToIn } from '../utils/stencilMath';

interface StudioCanvasViewProps {
  language: Language;
  activeDesign: TattooDesign;
  stencil: StencilSettings;
  onStencilChange: (next: Partial<StencilSettings>) => void;
  strokes: SketchStroke[];
  onPushStroke: (stroke: SketchStroke) => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onClearSketch: () => void;
  textOverlays: TextOverlay[];
  onAddText: (overlay: TextOverlay) => void;
  onRemoveLastText: () => void;
  paper: PaperSize;
  printer: PrinterProfile;
  printSettings: PrintSettings;
  onUploadFile: (file: File) => void;
  onSaveDesign: () => void;
  onDownloadPng: () => void;
  onGoPrint: () => void;
  onFilteredArtReady: (canvas: HTMLCanvasElement | null) => void;
}

const BODY_GUIDE_DIMENSIONS: Record<Exclude<BodyGuide, 'none'>, { label: string; wCm: number; hCm: number }> = {
  forearm: { label: 'Forearm', wCm: 9, hCm: 20 },
  'upper-arm': { label: 'Upper Arm', wCm: 13, hCm: 18 },
  calf: { label: 'Calf', wCm: 12, hCm: 22 },
  chest: { label: 'Chest', wCm: 18, hCm: 14 },
  back: { label: 'Back', wCm: 24, hCm: 32 },
};

const QUICK_SIZE_PRESETS = [
  { label: '5 cm', w: 5 },
  { label: '8 cm', w: 8 },
  { label: '12 cm', w: 12 },
  { label: '16 cm', w: 16 },
  { label: '20 cm', w: 20 },
];

export const StudioCanvasView: React.FC<StudioCanvasViewProps> = ({
  language,
  activeDesign,
  stencil,
  onStencilChange,
  strokes,
  onPushStroke,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onClearSketch,
  textOverlays,
  onAddText,
  onRemoveLastText,
  paper,
  printer,
  printSettings,
  onUploadFile,
  onSaveDesign,
  onDownloadPng,
  onGoPrint,
  onFilteredArtReady,
}) => {
  const t = getCopy(language);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [rawImg, setRawImg] = useState<HTMLImageElement | null>(null);
  const [filteredCanvas, setFilteredCanvas] = useState<HTMLCanvasElement | null>(null);
  const [imgError, setImgError] = useState<string | null>(null);

  // Interactive tool state
  const [tool, setTool] = useState<DrawTool>('move');
  const [brushSizeMm, setBrushSizeMm] = useState<number>(0.8);
  const [brushColor, setBrushColor] = useState<string>('#111111');
  const [unit, setUnit] = useState<Unit>('cm');
  const [bodyGuide, setBodyGuide] = useState<BodyGuide>('none');

  // Text input state
  const [textDraft, setTextDraft] = useState('');
  const [textFont, setTextFont] = useState<TextOverlay['fontFamily']>('script');
  const [textSizeMm, setTextSizeMm] = useState(14);

  // Pointer drawing / dragging state
  const [activeStroke, setActiveStroke] = useState<SketchStroke | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; origX: number; origY: number } | null>(null);

  const paperDim = useMemo(
    () => resolvePaperDimensions(paper, printSettings),
    [paper, printSettings]
  );

  // Load source artwork image when activeDesign changes
  useEffect(() => {
    let cancelled = false;
    setImgError(null);
    loadImageElement(activeDesign.src)
      .then((img) => {
        if (!cancelled) setRawImg(img);
      })
      .catch(() => {
        if (!cancelled) {
          setRawImg(null);
          setImgError(
            language === 'fil'
              ? 'Hindi ma-load ang larawan. Subukan mag-upload ng PNG/JPG/SVG.'
              : 'Could not load artwork. Try uploading a PNG/JPG/SVG.'
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [activeDesign.src, language]);

  // Re-run stencil filter only when artwork or image filter sliders change (instant & cached)
  useEffect(() => {
    if (!rawImg) {
      setFilteredCanvas(null);
      onFilteredArtReady(null);
      return;
    }
    const processed = buildFilteredArtworkCanvas(
      rawImg,
      stencil,
      printSettings.draftInkSave,
      900
    );
    setFilteredCanvas(processed);
    onFilteredArtReady(processed);
  }, [
    rawImg,
    stencil.mode,
    stencil.contrast,
    stencil.brightness,
    stencil.threshold,
    stencil.edgeSensitivity,
    stencil.lineBoldness,
    printSettings.draftInkSave,
  ]);

  // Render live paper preview canvas
  const previewScale = 3.2; // px per mm for crisp desktop display inside paper frame
  const canvasW = Math.round(paperDim.widthMm * previewScale);
  const canvasH = Math.round(paperDim.heightMm * previewScale);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = canvasW;
    canvas.height = canvasH;

    // Crisp white paper sheet
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvasW, canvasH);

    // Subtle printer margin dashed box
    const mPx = printer.marginMm * previewScale;
    ctx.save();
    ctx.strokeStyle = '#E4E4E7';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1;
    ctx.strokeRect(mPx, mPx, canvasW - mPx * 2, canvasH - mPx * 2);
    ctx.restore();

    // Optional body placement outline guide
    if (bodyGuide !== 'none') {
      const guide = BODY_GUIDE_DIMENSIONS[bodyGuide];
      const gw = cmToMm(guide.wCm) * previewScale;
      const gh = cmToMm(guide.hCm) * previewScale;
      const gx = canvasW / 2 - gw / 2;
      const gy = canvasH / 2 - gh / 2;
      ctx.save();
      ctx.strokeStyle = 'rgba(37, 78, 219, 0.4)';
      ctx.fillStyle = 'rgba(37, 78, 219, 0.04)';
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(gx, gy, gw, gh, Math.min(gw, gh) * 0.28);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#254EDB';
      ctx.font = '500 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${guide.label} · ${guide.wCm}×${guide.hCm} cm`, canvasW / 2, Math.max(16, gy - 6));
      ctx.restore();
    }

    // Center symmetry axis guide when symmetry drawing is active
    if (stencil.symmetryX) {
      ctx.save();
      ctx.strokeStyle = 'rgba(37, 78, 219, 0.45)';
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(canvasW / 2, 0);
      ctx.lineTo(canvasW / 2, canvasH);
      ctx.stroke();
      ctx.restore();
    }

    // Artwork placement
    const artW = cmToMm(stencil.widthCm) * previewScale;
    const artH = cmToMm(stencil.heightCm) * previewScale;
    const ax = canvasW / 2 - artW / 2 + stencil.offsetXMm * previewScale;
    const ay = canvasH / 2 - artH / 2 + stencil.offsetYMm * previewScale;

    if (filteredCanvas) {
      ctx.save();
      ctx.translate(ax + artW / 2, ay + artH / 2);
      if (stencil.mirror) ctx.scale(-1, 1);
      ctx.rotate((stencil.rotationDeg * Math.PI) / 180);
      ctx.globalAlpha = stencil.opacity / 100;
      ctx.drawImage(filteredCanvas, -artW / 2, -artH / 2, artW, artH);
      ctx.restore();
    }

    // Committed sketch strokes + active drawing preview
    const allStrokes = activeStroke ? [...strokes, activeStroke] : strokes;
    drawSketchStrokes(ctx, allStrokes, canvasW, canvasH, previewScale);

    // Lettering / text overlays
    drawTextOverlays(ctx, textOverlays, canvasW, canvasH, previewScale, stencil.mirror);

    // Subtle bounding box while in Move mode
    if (tool === 'move') {
      ctx.save();
      ctx.strokeStyle = 'rgba(37, 78, 219, 0.35)';
      ctx.lineWidth = 1;
      ctx.strokeRect(ax, ay, artW, artH);
      ctx.restore();
    }
  }, [
    canvasW,
    canvasH,
    filteredCanvas,
    stencil,
    strokes,
    activeStroke,
    textOverlays,
    printer.marginMm,
    bodyGuide,
    tool,
  ]);

  const getNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>): SketchPoint => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getNormalizedPoint(e);

    if (tool === 'move') {
      dragStartRef.current = {
        x: pt.x,
        y: pt.y,
        origX: stencil.offsetXMm,
        origY: stencil.offsetYMm,
      };
      return;
    }

    if (tool === 'text') return;

    const strokeTool =
      tool === 'pen' || tool === 'shader' || tool === 'eraser' || tool === 'line' || tool === 'circle'
        ? tool
        : 'pen';

    setActiveStroke({
      id: `stroke-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      tool: strokeTool,
      color: strokeTool === 'eraser' ? '#FFFFFF' : brushColor,
      sizeMm: strokeTool === 'shader' ? brushSizeMm * 2.8 : brushSizeMm,
      opacity: strokeTool === 'shader' ? 0.28 : 1,
      symmetryX: stencil.symmetryX,
      points: [pt],
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getNormalizedPoint(e);

    if (tool === 'move' && dragStartRef.current) {
      const dxMm = (pt.x - dragStartRef.current.x) * paperDim.widthMm;
      const dyMm = (pt.y - dragStartRef.current.y) * paperDim.heightMm;
      onStencilChange({
        offsetXMm: Math.round(dragStartRef.current.origX + dxMm),
        offsetYMm: Math.round(dragStartRef.current.origY + dyMm),
      });
      return;
    }

    if (activeStroke) {
      if (activeStroke.tool === 'line' || activeStroke.tool === 'circle') {
        setActiveStroke({
          ...activeStroke,
          points: [activeStroke.points[0], pt],
        });
      } else {
        setActiveStroke({
          ...activeStroke,
          points: [...activeStroke.points, pt],
        });
      }
    }
  };

  const handlePointerUp = () => {
    if (dragStartRef.current) {
      dragStartRef.current = null;
    }
    if (activeStroke) {
      onPushStroke(activeStroke);
      setActiveStroke(null);
    }
  };

  const handleSizeInput = (dim: 'width' | 'height', rawValue: number) => {
    if (!Number.isFinite(rawValue) || rawValue <= 0) return;
    // Convert display unit to cm
    const valueCm =
      unit === 'cm' ? rawValue : unit === 'mm' ? rawValue / 10 : rawValue * 2.54;

    if (stencil.lockAspect) {
      const locked = computeAspectLockedSize(dim, valueCm, activeDesign.aspectRatio);
      onStencilChange(locked);
    } else if (dim === 'width') {
      onStencilChange({ widthCm: Number(Math.max(1, Math.min(120, valueCm)).toFixed(1)) });
    } else {
      onStencilChange({ heightCm: Number(Math.max(1, Math.min(140, valueCm)).toFixed(1)) });
    }
  };

  const formatDim = (cm: number) => {
    if (unit === 'mm') return Math.round(cm * 10);
    if (unit === 'in') return mmToIn(cm * 10);
    return Number(cm.toFixed(1));
  };

  const handleAddTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = textDraft.trim();
    if (!cleaned) return;
    onAddText({
      id: `txt-${Date.now()}`,
      text: cleaned,
      x: 0.5,
      y: 0.8,
      fontFamily: textFont,
      sizeMm: textSizeMm,
      color: brushColor,
      rotationDeg: 0,
    });
    setTextDraft('');
  };

  const stencilModes: { id: StencilMode; label: string }[] = [
    { id: 'original', label: t.modeOriginal },
    { id: 'grayscale', label: t.modeGrayscale },
    { id: 'stencil', label: t.modeStencil },
    { id: 'carbon', label: t.modeCarbon },
    { id: 'inverted', label: t.modeInverted },
  ];

  const tools: { id: DrawTool; icon: React.ReactNode; label: string }[] = [
    { id: 'move', icon: <Move className="h-4 w-4" />, label: t.toolMove },
    { id: 'pen', icon: <PenTool className="h-4 w-4" />, label: t.toolPen },
    { id: 'shader', icon: <Paintbrush className="h-4 w-4" />, label: t.toolShader },
    { id: 'line', icon: <Minus className="h-4 w-4 -rotate-45" />, label: t.toolLine },
    { id: 'circle', icon: <Circle className="h-4 w-4" />, label: t.toolCircle },
    { id: 'text', icon: <Type className="h-4 w-4" />, label: t.toolText },
    { id: 'eraser', icon: <Eraser className="h-4 w-4" />, label: t.toolEraser },
  ];

  // Top & Left ruler ticks in cm
  const cmTicksX = Math.floor(paperDim.widthMm / 10);
  const cmTicksY = Math.floor(paperDim.heightMm / 10);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[72px_1fr_320px] min-h-[calc(100vh-112px)]">
      {/* Left Tool Rail */}
      <aside
        aria-label="Sketch tools"
        className="flex lg:flex-col items-center justify-between lg:justify-start gap-1 border-b lg:border-b-0 lg:border-r border-zinc-200 bg-white px-2 py-2 lg:px-2 lg:py-4 overflow-x-auto"
      >
        <div className="flex lg:flex-col items-center gap-0.5 lg:gap-1">
          {tools.map((item) => {
            const active = tool === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTool(item.id)}
                title={item.label}
                aria-label={item.label}
                aria-pressed={active}
                className={`flex flex-col items-center justify-center gap-1 rounded-md px-2 py-1.5 lg:px-2.5 lg:py-2 lg:w-14 text-[10px] lg:text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-zinc-900 text-white'
                    : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
                }`}
              >
                {item.icon}
                <span className="leading-none">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="h-6 w-px lg:h-px lg:w-9 bg-zinc-200 lg:my-2 shrink-0" />

        <div className="flex lg:flex-col items-center gap-1">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title={t.undo}
            aria-label={t.undo}
            className="flex h-9 w-9 items-center justify-center rounded-md text-zinc-700 hover:bg-zinc-100 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            title={t.redo}
            aria-label={t.redo}
            className="flex h-9 w-9 items-center justify-center rounded-md text-zinc-700 hover:bg-zinc-100 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          >
            <Redo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onClearSketch}
            disabled={strokes.length === 0 && textOverlays.length === 0}
            title={t.clearSketch}
            aria-label={t.clearSketch}
            className="flex h-9 w-9 items-center justify-center rounded-md text-zinc-700 hover:bg-red-50 hover:text-red-700 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </aside>

      {/* Central Drafting Table Viewport */}
      <section className="drafting-surface relative flex flex-col min-w-0">
        {/* Quiet workspace sub-toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 bg-white/90 px-4 py-2.5 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-semibold text-zinc-900 truncate max-w-[200px]">
              {activeDesign.title}
            </span>
            <span className="text-zinc-300" aria-hidden="true">·</span>
            <span className="text-zinc-600 whitespace-nowrap">{activeDesign.style}</span>
            <span className="hidden sm:inline text-zinc-300" aria-hidden="true">·</span>
            <span className="hidden sm:inline font-mono text-zinc-600 tabular-nums whitespace-nowrap">
              {paperDim.widthMm}×{paperDim.heightMm} mm ({printer.name})
            </span>
          </div>

          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onUploadFile(file);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              {t.uploadBtn}
            </button>
            <button
              type="button"
              onClick={onSaveDesign}
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              {t.saveDesign}
            </button>
          </div>
        </div>

        {/* Paper Sheet with Metric Rulers */}
        <div className="flex-1 flex items-center justify-center p-5 sm:p-8 overflow-auto">
          <div className="relative inline-block">
            {/* Top metric ruler (cm) */}
            <div
              className="hidden sm:flex items-end justify-between h-5 pl-6 pr-0 text-[10px] font-mono text-zinc-500 tabular-nums select-none"
              aria-hidden="true"
            >
              {Array.from({ length: Math.min(22, cmTicksX + 1) }, (_, cm) =>
                cm % 2 === 0 ? (
                  <span key={cm} className="leading-none">
                    {cm}
                  </span>
                ) : null
              )}
            </div>

            <div className="flex items-stretch">
              {/* Left metric ruler (cm) */}
              <div
                className="hidden sm:flex flex-col items-end justify-between w-6 pr-1.5 py-0 text-[10px] font-mono text-zinc-500 tabular-nums select-none"
                aria-hidden="true"
              >
                {Array.from({ length: Math.min(31, cmTicksY + 1) }, (_, cm) =>
                  cm % 3 === 0 ? (
                    <span key={cm} className="leading-none">
                      {cm}
                    </span>
                  ) : null
                )}
              </div>

              {/* Paper Sheet Shadow Frame */}
              <div className="relative bg-white shadow-[0_14px_40px_rgba(24,24,27,0.14)] ring-1 ring-zinc-300/80">
                {imgError ? (
                  <div className="flex h-[480px] w-[340px] flex-col items-center justify-center p-6 text-center text-sm text-zinc-600">
                    <p>{imgError}</p>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="mt-3 rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white cursor-pointer"
                    >
                      {t.uploadBtn}
                    </button>
                  </div>
                ) : (
                  <canvas
                    ref={canvasRef}
                    data-testid="studio-canvas"
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                    className={`block max-h-[68vh] w-auto max-w-[calc(100vw-88px)] lg:max-w-[calc(100vw-480px)] touch-none ${
                      tool === 'move' ? 'cursor-grab active:cursor-grabbing' : 'cursor-crosshair'
                    }`}
                  />
                )}
              </div>
            </div>

            {/* Quiet bottom readout line */}
            <div className="mt-2.5 flex items-center justify-between text-[11px] font-mono text-zinc-600 tabular-nums px-0 sm:pl-6">
              <span>
                {stencil.widthCm.toFixed(1)} × {stencil.heightCm.toFixed(1)} cm
                {stencil.mirror ? ' · MIRROR' : ''}
              </span>
              <span>
                {stencil.mode.toUpperCase()} · {printer.recommendedDpi} DPI
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Right Inspector Rail */}
      <aside className="border-t lg:border-t-0 lg:border-l border-zinc-200 bg-white p-4 flex flex-col gap-5 overflow-y-auto max-h-none lg:max-h-[calc(100vh-64px)]">
        {/* Stencil Conversion Mode */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-xs font-semibold text-zinc-900">{t.stencilMode}</h2>
            <span className="text-[11px] font-mono text-zinc-500 tabular-nums">
              {stencil.mode === 'carbon' ? 'Spirit Blue' : stencil.mode === 'stencil' ? 'Line Art' : ''}
            </span>
          </div>
          <div className="grid grid-cols-6 gap-1 p-1 bg-zinc-100 rounded-md">
            {stencilModes.map((m, idx) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onStencilChange({ mode: m.id })}
                aria-pressed={stencil.mode === m.id}
                className={`${
                  idx < 3 ? 'col-span-2' : 'col-span-3'
                } rounded px-2 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  stencil.mode === m.id
                    ? 'bg-white text-zinc-900 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="mt-3 flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => onStencilChange({ mirror: !stencil.mirror })}
              aria-pressed={stencil.mirror}
              className={`flex w-full items-center justify-between gap-2 rounded-md border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                stencil.mirror
                  ? 'border-[#254EDB] bg-[#254EDB]/8 text-[#1D3FAD]'
                  : 'border-zinc-200 bg-white text-zinc-800 hover:bg-zinc-50'
              }`}
            >
              <span className="inline-flex items-center gap-2 whitespace-nowrap truncate">
                <FlipHorizontal2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {t.mirrorLabel}
              </span>
              <span className="font-mono text-[11px] shrink-0">{stencil.mirror ? 'ON' : 'OFF'}</span>
            </button>

            <button
              type="button"
              onClick={() => onStencilChange({ symmetryX: !stencil.symmetryX })}
              aria-pressed={stencil.symmetryX}
              className={`flex w-full items-center justify-between gap-2 rounded-md border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                stencil.symmetryX
                  ? 'border-zinc-900 bg-zinc-900 text-white'
                  : 'border-zinc-200 bg-white text-zinc-800 hover:bg-zinc-50'
              }`}
            >
              <span className="whitespace-nowrap truncate">{t.symmetryLabel}</span>
              <span className="font-mono text-[11px] shrink-0">{stencil.symmetryX ? 'ON' : 'OFF'}</span>
            </button>
          </div>
        </div>

        <hr className="border-zinc-200" />

        {/* Real-time Sliders */}
        <div className="flex flex-col gap-3">
          {stencil.mode === 'stencil' || stencil.mode === 'carbon' ? (
            <>
              <SliderControl
                label={t.threshold}
                value={stencil.threshold}
                min={30}
                max={225}
                display={`${stencil.threshold}`}
                onChange={(v) => onStencilChange({ threshold: v })}
              />
              <SliderControl
                label={t.edgeSensitivity}
                value={stencil.edgeSensitivity}
                min={10}
                max={100}
                display={`${stencil.edgeSensitivity}%`}
                onChange={(v) => onStencilChange({ edgeSensitivity: v })}
              />
              <SliderControl
                label={t.lineBoldness}
                value={stencil.lineBoldness}
                min={0}
                max={100}
                display={`${stencil.lineBoldness}%`}
                onChange={(v) => onStencilChange({ lineBoldness: v })}
              />
            </>
          ) : null}

          <SliderControl
            label={t.contrast}
            value={stencil.contrast}
            min={-40}
            max={90}
            display={`${stencil.contrast > 0 ? '+' : ''}${stencil.contrast}`}
            onChange={(v) => onStencilChange({ contrast: v })}
          />
          <SliderControl
            label={t.brightness}
            value={stencil.brightness}
            min={-40}
            max={40}
            display={`${stencil.brightness > 0 ? '+' : ''}${stencil.brightness}`}
            onChange={(v) => onStencilChange({ brightness: v })}
          />
          <SliderControl
            label={t.opacity}
            value={stencil.opacity}
            min={20}
            max={100}
            display={`${stencil.opacity}%`}
            onChange={(v) => onStencilChange({ opacity: v })}
          />
          <SliderControl
            label={t.rotation}
            value={stencil.rotationDeg}
            min={-180}
            max={180}
            display={`${stencil.rotationDeg}°`}
            onChange={(v) => onStencilChange({ rotationDeg: v })}
          />
        </div>

        {/* Drawing / Brush Settings when sketch tool active */}
        {(tool === 'pen' || tool === 'shader' || tool === 'line' || tool === 'circle' || tool === 'eraser') && (
          <>
            <hr className="border-zinc-200" />
            <div className="flex flex-col gap-3">
              <SliderControl
                label={t.brushSize}
                value={brushSizeMm}
                min={0.2}
                max={4}
                step={0.1}
                display={`${brushSizeMm.toFixed(1)} mm`}
                onChange={setBrushSizeMm}
              />
              {tool !== 'eraser' && (
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-zinc-700">{t.brushColor}</span>
                  <div className="flex items-center gap-1.5">
                    {['#111111', '#254EDB', '#DC2626', '#52525B'].map((col) => (
                      <button
                        key={col}
                        type="button"
                        onClick={() => setBrushColor(col)}
                        aria-label={`Ink color ${col}`}
                        className={`h-6 w-6 rounded-full cursor-pointer border-2 ${
                          brushColor === col ? 'border-zinc-900 scale-105' : 'border-white ring-1 ring-zinc-300'
                        }`}
                        style={{ backgroundColor: col }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {/* Text / Lettering Tool Controls */}
        {tool === 'text' && (
          <>
            <hr className="border-zinc-200" />
            <form onSubmit={handleAddTextSubmit} className="flex flex-col gap-2.5">
              <label htmlFor="tattoo-text-input" className="text-xs font-semibold text-zinc-900">
                {t.toolText}
              </label>
              <input
                id="tattoo-text-input"
                type="text"
                value={textDraft}
                onChange={(e) => setTextDraft(e.target.value)}
                placeholder={t.addTextPlaceholder}
                className="w-full rounded-md border border-zinc-300 px-3 py-1.5 text-xs text-zinc-900 focus:border-[#254EDB] focus:outline-none"
              />
              <div className="grid grid-cols-4 gap-1">
                {(['script', 'serif', 'sans', 'mono'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setTextFont(f)}
                    className={`rounded border py-1 text-[11px] font-medium capitalize cursor-pointer ${
                      textFont === f
                        ? 'border-zinc-900 bg-zinc-900 text-white'
                        : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
              <SliderControl
                label={t.width}
                value={textSizeMm}
                min={5}
                max={42}
                display={`${textSizeMm} mm`}
                onChange={setTextSizeMm}
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 rounded-md bg-zinc-900 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 cursor-pointer"
                >
                  {t.addTextBtn}
                </button>
                {textOverlays.length > 0 && (
                  <button
                    type="button"
                    onClick={onRemoveLastText}
                    className="rounded-md border border-zinc-300 px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                  >
                    Undo
                  </button>
                )}
              </div>
            </form>
          </>
        )}

        <hr className="border-zinc-200" />

        {/* Exact Scale Sizing */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold text-zinc-900">{t.sizeTitle}</h2>
            <div className="flex items-center gap-0.5 rounded bg-zinc-100 p-0.5">
              {(['cm', 'mm', 'in'] as Unit[]).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setUnit(u)}
                  className={`rounded px-1.5 py-0.5 text-[10px] font-mono font-medium cursor-pointer ${
                    unit === u ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-500'
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
            <div>
              <label htmlFor="size-width" className="block text-[11px] text-zinc-600 mb-1">
                {t.width} ({unit})
              </label>
              <input
                id="size-width"
                type="number"
                step={unit === 'mm' ? 1 : 0.5}
                value={formatDim(stencil.widthCm)}
                onChange={(e) => handleSizeInput('width', parseFloat(e.target.value))}
                className="w-full rounded-md border border-zinc-300 px-2.5 py-1.5 font-mono text-xs tabular-nums focus:border-[#254EDB] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => onStencilChange({ lockAspect: !stencil.lockAspect })}
              title={t.lockRatio}
              aria-label={t.lockRatio}
              aria-pressed={stencil.lockAspect}
              className="mb-1 flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 text-zinc-700 hover:bg-zinc-50 cursor-pointer"
            >
              {stencil.lockAspect ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
            </button>

            <div>
              <label htmlFor="size-height" className="block text-[11px] text-zinc-600 mb-1">
                {t.height} ({unit})
              </label>
              <input
                id="size-height"
                type="number"
                step={unit === 'mm' ? 1 : 0.5}
                value={formatDim(stencil.heightCm)}
                onChange={(e) => handleSizeInput('height', parseFloat(e.target.value))}
                className="w-full rounded-md border border-zinc-300 px-2.5 py-1.5 font-mono text-xs tabular-nums focus:border-[#254EDB] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-5 gap-1">
            {QUICK_SIZE_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => handleSizeInput('width', unit === 'mm' ? p.w * 10 : unit === 'in' ? mmToIn(p.w * 10) : p.w)}
                className="rounded border border-zinc-200 py-1 font-mono text-[10px] text-zinc-700 hover:bg-zinc-100 tabular-nums cursor-pointer whitespace-nowrap"
              >
                {p.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onStencilChange({ offsetXMm: 0, offsetYMm: 0, rotationDeg: 0 })}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-zinc-200 bg-zinc-50 py-1.5 text-[11px] font-medium text-zinc-700 hover:bg-zinc-100 cursor-pointer"
          >
            <AlignCenter className="h-3.5 w-3.5" aria-hidden="true" />
            {t.resetPos} (0, 0 · 0°)
          </button>

          <div>
            <label htmlFor="body-guide-select" className="block text-[11px] text-zinc-600 mb-1">
              {t.bodyGuide}
            </label>
            <select
              id="body-guide-select"
              value={bodyGuide}
              onChange={(e) => setBodyGuide(e.target.value as BodyGuide)}
              className="w-full rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900 focus:border-[#254EDB] focus:outline-none"
            >
              <option value="none">{language === 'fil' ? 'Wala (Hidden)' : 'None (Hidden)'}</option>
              <option value="forearm">Forearm (9 × 20 cm)</option>
              <option value="upper-arm">Upper Arm (13 × 18 cm)</option>
              <option value="calf">Calf (12 × 22 cm)</option>
              <option value="chest">Chest (18 × 14 cm)</option>
              <option value="back">Back Piece (24 × 32 cm)</option>
            </select>
          </div>
        </div>

        <hr className="border-zinc-200" />

        {/* Fast Epson Actions */}
        <div className="flex flex-col gap-2 mt-auto">
          <button
            type="button"
            onClick={onGoPrint}
            className="flex w-full items-center justify-center gap-2 rounded-md bg-[#254EDB] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1D3FAD] transition-colors cursor-pointer"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            {t.directPrint}
          </button>
          <button
            type="button"
            onClick={onDownloadPng}
            className="flex w-full items-center justify-center gap-2 rounded-md border border-zinc-300 bg-white px-4 py-2 text-xs font-medium text-zinc-800 hover:bg-zinc-50 transition-colors cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            {t.exportPng}
          </button>
        </div>
      </aside>
    </div>
  );
};

interface SliderControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  display: string;
  onChange: (value: number) => void;
}

const SliderControl: React.FC<SliderControlProps> = ({
  label,
  value,
  min,
  max,
  step = 1,
  display,
  onChange,
}) => {
  const id = `slider-${label.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;
  return (
    <div>
      <div className="flex items-center justify-between text-xs mb-1">
        <label htmlFor={id} className="font-medium text-zinc-700">
          {label}
        </label>
        <span className="font-mono text-[11px] text-zinc-600 tabular-nums">{display}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="studio-slider w-full"
      />
    </div>
  );
};
