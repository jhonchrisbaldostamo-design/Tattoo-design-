import type { StencilSettings } from '../types/studio';

export const MM_PER_INCH = 25.4;

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function mmToPx(mm: number, dpi: number): number {
  return Math.round((mm / MM_PER_INCH) * dpi);
}

export function cmToMm(cm: number): number {
  return cm * 10;
}

export function mmToCm(mm: number): number {
  return Number((mm / 10).toFixed(2));
}

export function mmToIn(mm: number): number {
  return Number((mm / MM_PER_INCH).toFixed(2));
}

export function inToMm(inches: number): number {
  return Number((inches * MM_PER_INCH).toFixed(1));
}

export function computeAspectLockedSize(
  changed: 'width' | 'height',
  valueCm: number,
  aspectRatio: number
): { widthCm: number; heightCm: number } {
  const safeRatio = aspectRatio > 0.05 ? aspectRatio : 1;
  const safeVal = clamp(Number.isFinite(valueCm) ? valueCm : 10, 1, 120);
  if (changed === 'width') {
    return {
      widthCm: Number(safeVal.toFixed(1)),
      heightCm: Number(clamp(safeVal / safeRatio, 1, 140).toFixed(1)),
    };
  }
  return {
    widthCm: Number(clamp(safeVal * safeRatio, 1, 120).toFixed(1)),
    heightCm: Number(safeVal.toFixed(1)),
  };
}

export interface PosterTile {
  index: number;
  row: number;
  col: number;
  totalRows: number;
  totalCols: number;
  sourceXmm: number;
  sourceYmm: number;
  sourceWmm: number;
  sourceHmm: number;
}

/**
 * Splits a large tattoo design across multiple sheets with overlap for taping together accurately.
 */
export function calculatePosterTiles(
  designWidthMm: number,
  designHeightMm: number,
  paperWidthMm: number,
  paperHeightMm: number,
  marginMm: number,
  overlapMm: number
): PosterTile[] {
  const printableW = Math.max(40, paperWidthMm - marginMm * 2);
  const printableH = Math.max(40, paperHeightMm - marginMm * 2);
  const safeOverlap = clamp(overlapMm, 0, Math.min(printableW, printableH) * 0.3);
  const stepW = Math.max(20, printableW - safeOverlap);
  const stepH = Math.max(20, printableH - safeOverlap);

  const cols =
    designWidthMm <= printableW
      ? 1
      : 1 + Math.ceil((designWidthMm - printableW) / stepW);
  const rows =
    designHeightMm <= printableH
      ? 1
      : 1 + Math.ceil((designHeightMm - printableH) / stepH);

  const tiles: PosterTile[] = [];
  let index = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const sourceXmm = c * stepW;
      const sourceYmm = r * stepH;
      tiles.push({
        index: index++,
        row: r,
        col: c,
        totalRows: rows,
        totalCols: cols,
        sourceXmm,
        sourceYmm,
        sourceWmm: printableW,
        sourceHmm: printableH,
      });
    }
  }
  return tiles;
}

export interface GridPlacement {
  index: number;
  xMm: number;
  yMm: number;
  widthMm: number;
  heightMm: number;
}

/**
 * Packs multiple copies of a design onto a single sheet (for saving stencil paper on Epson L3210).
 */
export function calculateMultiCopyGrid(
  designWidthMm: number,
  designHeightMm: number,
  paperWidthMm: number,
  paperHeightMm: number,
  marginMm: number,
  gapMm: number,
  requestedCopies: number
): { placements: GridPlacement[]; cols: number; rows: number; maxFit: number } {
  const printableW = Math.max(20, paperWidthMm - marginMm * 2);
  const printableH = Math.max(20, paperHeightMm - marginMm * 2);
  const safeW = Math.max(10, Math.min(designWidthMm, printableW));
  const safeH = Math.max(10, Math.min(designHeightMm, printableH));

  const cols = Math.max(1, Math.floor((printableW + gapMm) / (safeW + gapMm)));
  const rows = Math.max(1, Math.floor((printableH + gapMm) / (safeH + gapMm)));
  const maxFit = cols * rows;
  const count = clamp(requestedCopies, 1, maxFit);

  const usedRows = Math.ceil(count / cols);
  const usedCols = Math.min(cols, count);
  const totalBlockW = usedCols * safeW + (usedCols - 1) * gapMm;
  const totalBlockH = usedRows * safeH + (usedRows - 1) * gapMm;
  const startX = (paperWidthMm - totalBlockW) / 2;
  const startY = (paperHeightMm - totalBlockH) / 2;

  const placements: GridPlacement[] = [];
  for (let i = 0; i < count; i++) {
    const r = Math.floor(i / cols);
    const c = i % cols;
    placements.push({
      index: i,
      xMm: startX + c * (safeW + gapMm),
      yMm: startY + r * (safeH + gapMm),
      widthMm: safeW,
      heightMm: safeH,
    });
  }

  return { placements, cols, rows, maxFit };
}

/**
 * Pure RGBA pixel processor converting tattoo artwork or client photos into stencil-ready output.
 * Mutates a copy (returns new Uint8ClampedArray) so it can be unit tested outside the DOM.
 */
export function applyStencilFilterToPixels(
  src: Uint8ClampedArray,
  width: number,
  height: number,
  settings: Pick<
    StencilSettings,
    'mode' | 'contrast' | 'brightness' | 'threshold' | 'edgeSensitivity' | 'lineBoldness'
  >,
  draftInkSave = false
): Uint8ClampedArray {
  const len = width * height;
  const out = new Uint8ClampedArray(src.length);

  if (settings.mode === 'original' && settings.contrast === 0 && settings.brightness === 0 && !draftInkSave) {
    out.set(src);
    return out;
  }

  // Contrast factor (-50..100 mapped smoothly)
  const contrastFactor = Math.pow((settings.contrast + 100) / 100, 1.5);
  const brightOffset = settings.brightness * 2.2;

  // Step 1: Grayscale luminance buffer with brightness + contrast adjustment
  const gray = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const p = i * 4;
    const alpha = src[p + 3] / 255;
    // Composite transparent pixels over pure white paper
    const r = src[p] * alpha + 255 * (1 - alpha);
    const g = src[p + 1] * alpha + 255 * (1 - alpha);
    const b = src[p + 2] * alpha + 255 * (1 - alpha);
    let lum = 0.299 * r + 0.587 * g + 0.114 * b;
    lum = (lum - 128) * contrastFactor + 128 + brightOffset;
    gray[i] = clamp(lum, 0, 255);
  }

  if (settings.mode === 'original') {
    for (let i = 0; i < len; i++) {
      const p = i * 4;
      const alpha = src[p + 3] / 255;
      const apply = (c: number) => {
        const base = c * alpha + 255 * (1 - alpha);
        const v = clamp((base - 128) * contrastFactor + 128 + brightOffset, 0, 255);
        return draftInkSave ? Math.round(v * 0.8 + 255 * 0.2) : Math.round(v);
      };
      out[p] = apply(src[p]);
      out[p + 1] = apply(src[p + 1]);
      out[p + 2] = apply(src[p + 2]);
      out[p + 3] = 255;
    }
    return out;
  }

  if (settings.mode === 'grayscale') {
    for (let i = 0; i < len; i++) {
      const p = i * 4;
      const v = draftInkSave ? Math.round(gray[i] * 0.78 + 255 * 0.22) : Math.round(gray[i]);
      out[p] = v;
      out[p + 1] = v;
      out[p + 2] = v;
      out[p + 3] = 255;
    }
    return out;
  }

  if (settings.mode === 'inverted') {
    for (let i = 0; i < len; i++) {
      const p = i * 4;
      const v = 255 - Math.round(gray[i]);
      out[p] = v;
      out[p + 1] = v;
      out[p + 2] = v;
      out[p + 3] = 255;
    }
    return out;
  }

  // Step 2: Sobel edge detection + threshold fusion for crisp stencil line art / carbon blue
  const edgeStrength = settings.edgeSensitivity / 100; // 0.01..1
  const boldWeight = settings.lineBoldness / 100; // 0..1
  const thresh = settings.threshold;

  // Carbon spirit-paper indigo tint vs crisp pure black ink
  const isCarbon = settings.mode === 'carbon';
  const inkR = isCarbon ? 37 : draftInkSave ? 42 : 0;
  const inkG = isCarbon ? 52 : draftInkSave ? 42 : 0;
  const inkB = isCarbon ? 175 : draftInkSave ? 42 : 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const p = i * 4;

      let mag = 0;
      if (x > 0 && x < width - 1 && y > 0 && y < height - 1) {
        const tl = gray[(y - 1) * width + (x - 1)];
        const t = gray[(y - 1) * width + x];
        const tr = gray[(y - 1) * width + (x + 1)];
        const l = gray[y * width + (x - 1)];
        const r = gray[y * width + (x + 1)];
        const bl = gray[(y + 1) * width + (x - 1)];
        const b = gray[(y + 1) * width + x];
        const br = gray[(y + 1) * width + (x + 1)];

        const gx = -tl - 2 * l - bl + tr + 2 * r + br;
        const gy = -tl - 2 * t - tr + bl + 2 * b + br;
        mag = Math.sqrt(gx * gx + gy * gy);
      }

      // Edge ink intensity + original dark-line preservation
      const edgeGate = Math.max(22, 165 - edgeStrength * 135);
      const isEdge = mag > edgeGate;
      const isDark = gray[i] < thresh;

      let inkAlpha = 0;
      if (isEdge) {
        const edgeRatio = clamp((mag - edgeGate) / Math.max(1, 255 - edgeGate), 0, 1);
        inkAlpha = Math.max(inkAlpha, clamp(0.45 + edgeRatio * 0.55 + boldWeight * 0.4, 0, 1));
      }
      if (isDark) {
        const darkRatio = clamp((thresh - gray[i]) / Math.max(20, thresh * 0.45), 0, 1);
        // Slightly soften solid fills when lineBoldness is low so stencil outlines stay clear
        const fillBoost = 0.55 + boldWeight * 0.45;
        inkAlpha = Math.max(inkAlpha, clamp(darkRatio * fillBoost, 0, 1));
      }

      out[p] = Math.round(255 * (1 - inkAlpha) + inkR * inkAlpha);
      out[p + 1] = Math.round(255 * (1 - inkAlpha) + inkG * inkAlpha);
      out[p + 2] = Math.round(255 * (1 - inkAlpha) + inkB * inkAlpha);
      out[p + 3] = 255;
    }
  }

  return out;
}
