import type {
  PaperSize,
  PrintSettings,
  PrinterProfile,
  SketchStroke,
  StencilSettings,
  TextOverlay,
} from '../types/studio';
import {
  applyStencilFilterToPixels,
  calculateMultiCopyGrid,
  calculatePosterTiles,
  cmToMm,
  mmToPx,
} from './stencilMath';

export function resolvePaperDimensions(
  paper: PaperSize,
  print: PrintSettings
): { widthMm: number; heightMm: number } {
  const baseW = paper.id === 'custom' ? Math.max(50, print.customWidthMm) : paper.widthMm;
  const baseH = paper.id === 'custom' ? Math.max(50, print.customHeightMm) : paper.heightMm;
  if (print.orientation === 'landscape') {
    return { widthMm: Math.max(baseW, baseH), heightMm: Math.min(baseW, baseH) };
  }
  return { widthMm: Math.min(baseW, baseH), heightMm: Math.max(baseW, baseH) };
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load tattoo artwork image.'));
    img.src = src;
  });
}

/**
 * Generates a filtered offscreen canvas containing ONLY the processed tattoo artwork.
 */
export function buildFilteredArtworkCanvas(
  img: HTMLImageElement,
  settings: StencilSettings,
  draftInkSave = false,
  maxDimension = 900
): HTMLCanvasElement {
  const naturalW = img.naturalWidth || 600;
  const naturalH = img.naturalHeight || 600;
  const scale = Math.min(1, maxDimension / Math.max(naturalW, naturalH));
  const w = Math.max(24, Math.round(naturalW * scale));
  const h = Math.max(24, Math.round(naturalH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  const imageData = ctx.getImageData(0, 0, w, h);
  const filtered = applyStencilFilterToPixels(imageData.data, w, h, settings, draftInkSave);
  imageData.data.set(filtered);
  ctx.putImageData(imageData, 0, 0);
  return canvas;
}

function getFontCss(family: TextOverlay['fontFamily'], px: number): string {
  switch (family) {
    case 'script':
      return `italic 600 ${px}px Georgia, "Times New Roman", serif`;
    case 'serif':
      return `700 ${px}px Georgia, "Times New Roman", serif`;
    case 'mono':
      return `600 ${px}px "JetBrains Mono", monospace`;
    case 'sans':
    default:
      return `700 ${px}px "Bricolage Grotesque", "DM Sans", sans-serif`;
  }
}

export function drawSketchStrokes(
  ctx: CanvasRenderingContext2D,
  strokes: SketchStroke[],
  sheetW: number,
  sheetH: number,
  pxPerMm: number
) {
  for (const stroke of strokes) {
    if (stroke.points.length === 0) continue;
    const widthPx = Math.max(1, stroke.sizeMm * pxPerMm);
    const drawPath = (mirrorX: boolean) => {
      ctx.save();
      ctx.globalAlpha = stroke.opacity;
      ctx.strokeStyle = stroke.tool === 'eraser' ? '#FFFFFF' : stroke.color;
      ctx.fillStyle = stroke.tool === 'eraser' ? '#FFFFFF' : stroke.color;
      ctx.lineWidth = widthPx;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const px = (nx: number) => (mirrorX ? (1 - nx) * sheetW : nx * sheetW);
      const py = (ny: number) => ny * sheetH;

      if (stroke.tool === 'line' && stroke.points.length >= 2) {
        const a = stroke.points[0];
        const b = stroke.points[stroke.points.length - 1];
        ctx.beginPath();
        ctx.moveTo(px(a.x), py(a.y));
        ctx.lineTo(px(b.x), py(b.y));
        ctx.stroke();
      } else if (stroke.tool === 'circle' && stroke.points.length >= 2) {
        const a = stroke.points[0];
        const b = stroke.points[stroke.points.length - 1];
        const cx = px((a.x + b.x) / 2);
        const cy = py((a.y + b.y) / 2);
        const rx = Math.abs(px(b.x) - px(a.x)) / 2;
        const ry = Math.abs(py(b.y) - py(a.y)) / 2;
        ctx.beginPath();
        ctx.ellipse(cx, cy, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (stroke.points.length === 1) {
        const p = stroke.points[0];
        ctx.beginPath();
        ctx.arc(px(p.x), py(p.y), widthPx / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(px(stroke.points[0].x), py(stroke.points[0].y));
        for (let i = 1; i < stroke.points.length - 1; i++) {
          const midX = (px(stroke.points[i].x) + px(stroke.points[i + 1].x)) / 2;
          const midY = (py(stroke.points[i].y) + py(stroke.points[i + 1].y)) / 2;
          ctx.quadraticCurveTo(px(stroke.points[i].x), py(stroke.points[i].y), midX, midY);
        }
        const last = stroke.points[stroke.points.length - 1];
        ctx.lineTo(px(last.x), py(last.y));
        ctx.stroke();
      }
      ctx.restore();
    };

    drawPath(false);
    if (stroke.symmetryX) {
      drawPath(true);
    }
  }
}

export function drawTextOverlays(
  ctx: CanvasRenderingContext2D,
  overlays: TextOverlay[],
  sheetW: number,
  sheetH: number,
  pxPerMm: number,
  mirror = false
) {
  for (const t of overlays) {
    ctx.save();
    const x = t.x * sheetW;
    const y = t.y * sheetH;
    ctx.translate(x, y);
    ctx.rotate((t.rotationDeg * Math.PI) / 180);
    if (mirror) ctx.scale(-1, 1);
    const fontPx = Math.max(8, t.sizeMm * pxPerMm);
    ctx.font = getFontCss(t.fontFamily, fontPx);
    ctx.fillStyle = t.color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(t.text, 0, 0);
    ctx.restore();
  }
}

function drawCropAndRegistrationMarks(
  ctx: CanvasRenderingContext2D,
  sheetW: number,
  sheetH: number,
  pxPerMm: number,
  options: {
    marginMm: number;
    showCropMarks: boolean;
    showCrosshairs: boolean;
    showRulerStrip: boolean;
    showCalibrationSquare: boolean;
    designRect?: { x: number; y: number; w: number; h: number };
    footerText?: string;
  }
) {
  ctx.save();
  ctx.strokeStyle = '#18181B';
  ctx.fillStyle = '#18181B';
  const lw = Math.max(1, pxPerMm * 0.2);

  if (options.showCropMarks && options.designRect) {
    const { x, y, w, h } = options.designRect;
    const len = 5 * pxPerMm;
    const gap = 1.5 * pxPerMm;
    ctx.lineWidth = lw;
    ctx.beginPath();
    // Top-left
    ctx.moveTo(x - gap - len, y); ctx.lineTo(x - gap, y);
    ctx.moveTo(x, y - gap - len); ctx.lineTo(x, y - gap);
    // Top-right
    ctx.moveTo(x + w + gap, y); ctx.lineTo(x + w + gap + len, y);
    ctx.moveTo(x + w, y - gap - len); ctx.lineTo(x + w, y - gap);
    // Bottom-left
    ctx.moveTo(x - gap - len, y + h); ctx.lineTo(x - gap, y + h);
    ctx.moveTo(x, y + h + gap); ctx.lineTo(x, y + h + gap + len);
    // Bottom-right
    ctx.moveTo(x + w + gap, y + h); ctx.lineTo(x + w + gap + len, y + h);
    ctx.moveTo(x + w, y + h + gap); ctx.lineTo(x + w, y + h + gap + len);
    ctx.stroke();
  }

  if (options.showCrosshairs) {
    ctx.save();
    ctx.strokeStyle = '#52525B';
    ctx.setLineDash([2 * pxPerMm, 2 * pxPerMm]);
    ctx.lineWidth = Math.max(0.8, pxPerMm * 0.16);
    ctx.beginPath();
    ctx.moveTo(sheetW / 2, options.marginMm * pxPerMm);
    ctx.lineTo(sheetW / 2, sheetH - options.marginMm * pxPerMm);
    ctx.moveTo(options.marginMm * pxPerMm, sheetH / 2);
    ctx.lineTo(sheetW - options.marginMm * pxPerMm, sheetH / 2);
    ctx.stroke();
    ctx.restore();
  }

  if (options.showRulerStrip) {
    const startX = (options.marginMm + 4) * pxPerMm;
    const baseY = sheetH - (options.marginMm + 6) * pxPerMm;
    const rulerLenMm = Math.min(100, Math.floor((sheetW / pxPerMm) - options.marginMm * 2 - 40));
    if (rulerLenMm >= 30) {
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(startX, baseY);
      ctx.lineTo(startX + rulerLenMm * pxPerMm, baseY);
      for (let mm = 0; mm <= rulerLenMm; mm += 5) {
        const tx = startX + mm * pxPerMm;
        const tickH = mm % 10 === 0 ? 3.4 * pxPerMm : 1.8 * pxPerMm;
        ctx.moveTo(tx, baseY);
        ctx.lineTo(tx, baseY - tickH);
      }
      ctx.stroke();
      ctx.font = `500 ${Math.max(8, 2.2 * pxPerMm)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      for (let cm = 0; cm <= Math.floor(rulerLenMm / 10); cm += 2) {
        ctx.fillText(`${cm}`, startX + cm * 10 * pxPerMm, baseY - 4 * pxPerMm);
      }
      ctx.textAlign = 'left';
      ctx.fillText('cm (100% scale)', startX + rulerLenMm * pxPerMm + 2 * pxPerMm, baseY);
    }
  }

  if (options.showCalibrationSquare) {
    const sqSize = 20 * pxPerMm;
    const sx = sheetW - (options.marginMm + 24) * pxPerMm;
    const sy = sheetH - (options.marginMm + 26) * pxPerMm;
    ctx.lineWidth = Math.max(1, pxPerMm * 0.25);
    ctx.strokeStyle = '#18181B';
    ctx.strokeRect(sx, sy, sqSize, sqSize);
    ctx.font = `500 ${Math.max(7, 2 * pxPerMm)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('2×2 cm', sx + sqSize / 2, sy + sqSize / 2);
  }

  if (options.footerText) {
    ctx.font = `500 ${Math.max(10, 2.8 * pxPerMm)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#3F3F46';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(options.footerText, (options.marginMm + 4) * pxPerMm, (options.marginMm + 2.5) * pxPerMm);
  }

  ctx.restore();
}

/**
 * Renders one or more exact-scale print sheet canvases (Single, Poster Tile, or Multi-Copy Grid).
 */
export function renderPrintSheetPages(
  filteredArt: HTMLCanvasElement | null,
  settings: StencilSettings,
  strokes: SketchStroke[],
  textOverlays: TextOverlay[],
  paper: PaperSize,
  printer: PrinterProfile,
  print: PrintSettings,
  dpi = 150
): string[] {
  const { widthMm: paperW, heightMm: paperH } = resolvePaperDimensions(paper, print);
  const sheetW = mmToPx(paperW, dpi);
  const sheetH = mmToPx(paperH, dpi);
  const pxPerMm = sheetW / paperW;

  const designWmm = cmToMm(settings.widthCm);
  const designHmm = cmToMm(settings.heightCm);

  // Build master design canvas (artwork + rotation + mirror)
  const buildCompositeCanvas = (targetWpx: number, targetHpx: number) => {
    const c = document.createElement('canvas');
    c.width = Math.max(10, Math.round(targetWpx));
    c.height = Math.max(10, Math.round(targetHpx));
    const ctx = c.getContext('2d');
    if (!ctx) return c;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, c.width, c.height);

    if (filteredArt) {
      ctx.save();
      ctx.translate(c.width / 2, c.height / 2);
      if (settings.mirror) ctx.scale(-1, 1);
      ctx.rotate((settings.rotationDeg * Math.PI) / 180);
      ctx.globalAlpha = settings.opacity / 100;
      ctx.drawImage(filteredArt, -c.width / 2, -c.height / 2, c.width, c.height);
      ctx.restore();
    }
    return c;
  };

  const makeBlankPage = () => {
    const c = document.createElement('canvas');
    c.width = sheetW;
    c.height = sheetH;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, sheetW, sheetH);
    return { canvas: c, ctx };
  };

  const footerLabel = `${printer.name} · ${designWmm / 10}×${designHmm / 10} cm · ${
    settings.mirror ? 'MIRRORED' : 'NORMAL'
  } · 100% Scale`;

  if (print.layoutMode === 'poster') {
    const tiles = calculatePosterTiles(
      designWmm,
      designHmm,
      paperW,
      paperH,
      printer.marginMm,
      print.overlapMm
    );
    const master = buildCompositeCanvas(designWmm * pxPerMm, designHmm * pxPerMm);

    return tiles.map((tile) => {
      const { canvas, ctx } = makeBlankPage();
      const destX = printer.marginMm * pxPerMm;
      const destY = printer.marginMm * pxPerMm;
      const sx = tile.sourceXmm * pxPerMm;
      const sy = tile.sourceYmm * pxPerMm;
      const sw = Math.min(tile.sourceWmm * pxPerMm, master.width - sx);
      const sh = Math.min(tile.sourceHmm * pxPerMm, master.height - sy);

      if (sw > 0 && sh > 0) {
        ctx.drawImage(master, sx, sy, sw, sh, destX, destY, sw, sh);
      }

      // Draw overlap taping guides on tiled edges
      ctx.save();
      ctx.strokeStyle = '#254EDB';
      ctx.setLineDash([2 * pxPerMm, 2 * pxPerMm]);
      ctx.lineWidth = Math.max(1, pxPerMm * 0.2);
      if (tile.col > 0 && print.overlapMm > 0) {
        const lineX = (printer.marginMm + print.overlapMm) * pxPerMm;
        ctx.beginPath();
        ctx.moveTo(lineX, printer.marginMm * pxPerMm);
        ctx.lineTo(lineX, sheetH - printer.marginMm * pxPerMm);
        ctx.stroke();
      }
      if (tile.row > 0 && print.overlapMm > 0) {
        const lineY = (printer.marginMm + print.overlapMm) * pxPerMm;
        ctx.beginPath();
        ctx.moveTo(printer.marginMm * pxPerMm, lineY);
        ctx.lineTo(sheetW - printer.marginMm * pxPerMm, lineY);
        ctx.stroke();
      }
      ctx.restore();

      drawCropAndRegistrationMarks(ctx, sheetW, sheetH, pxPerMm, {
        marginMm: printer.marginMm,
        showCropMarks: true,
        showCrosshairs: false,
        showRulerStrip: tile.index === 0 && print.showRulerStrip,
        showCalibrationSquare: tile.index === 0 && print.showCalibrationSquare,
        footerText: `Tile ${tile.index + 1}/${tiles.length} (R${tile.row + 1} C${tile.col + 1}) · Overlap ${print.overlapMm}mm · ${printer.name}`,
      });

      return canvas.toDataURL('image/png');
    });
  }

  if (print.layoutMode === 'grid') {
    const { canvas, ctx } = makeBlankPage();
    const { placements } = calculateMultiCopyGrid(
      designWmm,
      designHmm,
      paperW,
      paperH,
      printer.marginMm,
      6,
      print.gridCopies
    );

    const artW = placements[0]?.widthMm * pxPerMm || designWmm * pxPerMm;
    const artH = placements[0]?.heightMm * pxPerMm || designHmm * pxPerMm;
    const piece = buildCompositeCanvas(artW, artH);

    for (const p of placements) {
      const dx = p.xMm * pxPerMm;
      const dy = p.yMm * pxPerMm;
      const dw = p.widthMm * pxPerMm;
      const dh = p.heightMm * pxPerMm;
      ctx.drawImage(piece, dx, dy, dw, dh);
      if (print.showCropMarks) {
        ctx.save();
        ctx.strokeStyle = '#A1A1AA';
        ctx.setLineDash([1.5 * pxPerMm, 1.5 * pxPerMm]);
        ctx.lineWidth = Math.max(0.8, pxPerMm * 0.15);
        ctx.strokeRect(dx, dy, dw, dh);
        ctx.restore();
      }
    }

    drawCropAndRegistrationMarks(ctx, sheetW, sheetH, pxPerMm, {
      marginMm: printer.marginMm,
      showCropMarks: false,
      showCrosshairs: false,
      showRulerStrip: print.showRulerStrip,
      showCalibrationSquare: print.showCalibrationSquare,
      footerText: `${placements.length}× Multi-Copy · ${footerLabel}`,
    });

    return [canvas.toDataURL('image/png')];
  }

  // Default: Single 1:1 Exact Scale sheet
  const { canvas, ctx } = makeBlankPage();
  const designWpx = designWmm * pxPerMm;
  const designHpx = designHmm * pxPerMm;
  const dx = sheetW / 2 - designWpx / 2 + settings.offsetXMm * pxPerMm;
  const dy = sheetH / 2 - designHpx / 2 + settings.offsetYMm * pxPerMm;

  if (filteredArt) {
    ctx.save();
    ctx.translate(dx + designWpx / 2, dy + designHpx / 2);
    if (settings.mirror) ctx.scale(-1, 1);
    ctx.rotate((settings.rotationDeg * Math.PI) / 180);
    ctx.globalAlpha = settings.opacity / 100;
    ctx.drawImage(filteredArt, -designWpx / 2, -designHpx / 2, designWpx, designHpx);
    ctx.restore();
  }

  drawSketchStrokes(ctx, strokes, sheetW, sheetH, pxPerMm);
  drawTextOverlays(ctx, textOverlays, sheetW, sheetH, pxPerMm, settings.mirror);

  drawCropAndRegistrationMarks(ctx, sheetW, sheetH, pxPerMm, {
    marginMm: printer.marginMm,
    showCropMarks: print.showCropMarks,
    showCrosshairs: print.showCrosshairs,
    showRulerStrip: print.showRulerStrip,
    showCalibrationSquare: print.showCalibrationSquare,
    designRect: { x: dx, y: dy, w: designWpx, h: designHpx },
    footerText: footerLabel,
  });

  return [canvas.toDataURL('image/png')];
}

/**
 * Generates an Epson L3210 / Universal calibration & nozzle-check test sheet at exact 1:1 scale.
 */
export function renderCalibrationTestSheet(
  paper: PaperSize,
  printer: PrinterProfile,
  print: PrintSettings,
  dpi = 150
): string {
  const { widthMm: paperW, heightMm: paperH } = resolvePaperDimensions(paper, print);
  const sheetW = mmToPx(paperW, dpi);
  const sheetH = mmToPx(paperH, dpi);
  const pxPerMm = sheetW / paperW;

  const canvas = document.createElement('canvas');
  canvas.width = sheetW;
  canvas.height = sheetH;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, sheetW, sheetH);

  const m = (printer.marginMm + 12) * pxPerMm;
  ctx.fillStyle = '#18181B';
  ctx.strokeStyle = '#18181B';
  ctx.font = `700 ${Math.round(5.5 * pxPerMm)}px "Bricolage Grotesque", sans-serif`;
  ctx.fillText('TintaPrint Stencil Calibration Sheet', m, m + 5 * pxPerMm);

  ctx.font = `500 ${Math.round(3 * pxPerMm)}px "JetBrains Mono", monospace`;
  ctx.fillStyle = '#52525B';
  ctx.fillText(`Printer: ${printer.name}  |  Paper: ${paperW} × ${paperH} mm  |  Scale: 100%`, m, m + 12 * pxPerMm);

  // 50mm x 50mm exact calibration box
  const boxSize = 50 * pxPerMm;
  const boxY = m + 24 * pxPerMm;
  ctx.strokeStyle = '#18181B';
  ctx.lineWidth = Math.max(1.5, 0.35 * pxPerMm);
  ctx.strokeRect(m, boxY, boxSize, boxSize);
  ctx.beginPath();
  ctx.moveTo(m + boxSize / 2, boxY);
  ctx.lineTo(m + boxSize / 2, boxY + boxSize);
  ctx.moveTo(m, boxY + boxSize / 2);
  ctx.lineTo(m + boxSize, boxY + boxSize / 2);
  ctx.stroke();

  ctx.fillStyle = '#18181B';
  ctx.textAlign = 'center';
  ctx.fillText('Measure 5.0 cm × 5.0 cm', m + boxSize / 2, boxY + boxSize + 6 * pxPerMm);
  ctx.textAlign = 'left';

  // Needle line-weight comparison bars
  const lineStartX = m + 65 * pxPerMm;
  const weights = [
    { label: '0.2 mm (1RL Fine Line)', mm: 0.2 },
    { label: '0.35 mm (3RL Tight)', mm: 0.35 },
    { label: '0.5 mm (5RL Standard)', mm: 0.5 },
    { label: '0.8 mm (7RL Bold)', mm: 0.8 },
    { label: '1.2 mm (9RL / Trad)', mm: 1.2 },
    { label: '1.8 mm (14RL Thick)', mm: 1.8 },
  ];
  weights.forEach((w, idx) => {
    const y = boxY + 6 * pxPerMm + idx * 8.5 * pxPerMm;
    ctx.strokeStyle = '#18181B';
    ctx.lineWidth = Math.max(1, w.mm * pxPerMm);
    ctx.beginPath();
    ctx.moveTo(lineStartX, y);
    ctx.lineTo(sheetW - m, y);
    ctx.stroke();
    ctx.font = `500 ${Math.round(2.4 * pxPerMm)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#3F3F46';
    ctx.fillText(w.label, lineStartX, y - 2 * pxPerMm);
  });

  // Grayscale ramp / Epson nozzle check bars
  const rampY = boxY + 76 * pxPerMm;
  ctx.fillStyle = '#18181B';
  ctx.font = `600 ${Math.round(3 * pxPerMm)}px "DM Sans", sans-serif`;
  ctx.fillText('Black & Carbon Stencil Density Test', m, rampY);

  const steps = 8;
  const cellW = (sheetW - m * 2) / steps;
  for (let i = 0; i < steps; i++) {
    const shade = Math.round(255 * (1 - i / (steps - 1)));
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(m + i * cellW, rampY + 5 * pxPerMm, cellW - 2, 18 * pxPerMm);
    ctx.strokeStyle = '#D4D4D8';
    ctx.lineWidth = 1;
    ctx.strokeRect(m + i * cellW, rampY + 5 * pxPerMm, cellW - 2, 18 * pxPerMm);
    ctx.fillStyle = '#52525B';
    ctx.font = `500 ${Math.round(2.3 * pxPerMm)}px "JetBrains Mono", monospace`;
    ctx.fillText(`${Math.round((i / (steps - 1)) * 100)}%`, m + i * cellW + 2, rampY + 27 * pxPerMm);
  }

  // Carbon Blue test bar
  const carbonY = rampY + 38 * pxPerMm;
  ctx.fillStyle = '#254EDB';
  ctx.fillRect(m, carbonY, sheetW - m * 2, 10 * pxPerMm);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `600 ${Math.round(3 * pxPerMm)}px "DM Sans", sans-serif`;
  ctx.fillText('Stencil Carbon Blue Reference Bar · Verify Crisp Edges & No Banding', m + 4 * pxPerMm, carbonY + 6.2 * pxPerMm);

  // Full 15cm metric ruler
  const rulerY = carbonY + 28 * pxPerMm;
  const rulerMm = Math.min(150, Math.floor(paperW - (printer.marginMm + 12) * 2));
  ctx.strokeStyle = '#18181B';
  ctx.fillStyle = '#18181B';
  ctx.lineWidth = Math.max(1, 0.25 * pxPerMm);
  ctx.beginPath();
  ctx.moveTo(m, rulerY);
  ctx.lineTo(m + rulerMm * pxPerMm, rulerY);
  for (let mm = 0; mm <= rulerMm; mm += 1) {
    const x = m + mm * pxPerMm;
    const h = mm % 10 === 0 ? 7 * pxPerMm : mm % 5 === 0 ? 4.5 * pxPerMm : 2.5 * pxPerMm;
    ctx.moveTo(x, rulerY);
    ctx.lineTo(x, rulerY - h);
  }
  ctx.stroke();
  ctx.font = `500 ${Math.round(2.6 * pxPerMm)}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'center';
  for (let cm = 0; cm <= Math.floor(rulerMm / 10); cm++) {
    ctx.fillText(`${cm}cm`, m + cm * 10 * pxPerMm, rulerY + 5 * pxPerMm);
  }

  return canvas.toDataURL('image/png');
}
