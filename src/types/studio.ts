export type Language = 'fil' | 'en';

export type AppView = 'studio' | 'gallery' | 'ai' | 'print';

export type TattooStyle =
  | 'All'
  | '2026 Trends'
  | 'Cybersigilism'
  | 'Fine Line'
  | 'Japanese'
  | 'Traditional'
  | 'Geometric'
  | 'Blackwork'
  | 'Minimalist'
  | 'Saved';

export type StencilMode = 'original' | 'grayscale' | 'stencil' | 'carbon' | 'inverted';

export type Unit = 'cm' | 'mm' | 'in';

export type DrawTool = 'move' | 'pen' | 'shader' | 'eraser' | 'line' | 'circle' | 'text';

export type PrintLayoutMode = 'single' | 'poster' | 'grid';

export type BodyGuide = 'none' | 'forearm' | 'upper-arm' | 'calf' | 'chest' | 'back';

export interface TattooDesign {
  id: string;
  title: string;
  style: Exclude<TattooStyle, 'All' | '2026 Trends' | 'Saved'>;
  src: string; // Local asset URL, uploaded dataURL, or sanitized SVG dataURL
  aspectRatio: number; // width / height
  defaultWidthCm: number;
  source: 'builtin' | 'svg' | 'upload' | 'ai';
  trending?: boolean;
  yearTag?: '2026' | '2027' | 'Classic';
  tags?: string[];
  description?: string;
  stencilTip?: string;
  epsonTip?: string;
  createdAt: number;
}

export interface StencilSettings {
  mode: StencilMode;
  contrast: number; // -50 to 100
  brightness: number; // -50 to 50
  threshold: number; // 20 to 235
  edgeSensitivity: number; // 1 to 100
  lineBoldness: number; // 0 to 100 (blends thick edge strokes)
  opacity: number; // 15 to 100
  mirror: boolean;
  rotationDeg: number; // -180 to 180
  offsetXMm: number;
  offsetYMm: number;
  widthCm: number;
  heightCm: number;
  lockAspect: boolean;
  symmetryX: boolean;
}

export interface SketchPoint {
  x: number; // Normalized 0..1 on paper sheet
  y: number;
}

export interface SketchStroke {
  id: string;
  tool: 'pen' | 'shader' | 'eraser' | 'line' | 'circle';
  color: string;
  sizeMm: number;
  opacity: number;
  symmetryX: boolean;
  points: SketchPoint[];
}

export interface TextOverlay {
  id: string;
  text: string;
  x: number; // Normalized 0..1 on paper sheet
  y: number;
  fontFamily: 'serif' | 'sans' | 'mono' | 'script';
  sizeMm: number;
  color: string;
  rotationDeg: number;
}

export interface PaperSize {
  id: string;
  name: string;
  widthMm: number;
  heightMm: number;
  description: string;
}

export interface PrinterProfile {
  id: string;
  name: string;
  brand: string;
  category: 'EcoTank Inkjet' | 'Photo Wide Format' | 'Thermal Stencil' | 'Universal';
  featured?: boolean;
  defaultPaperId: string;
  marginMm: number;
  maxDpi: string;
  recommendedDpi: number;
  defaultStencilMode: StencilMode;
  defaultThreshold: number;
  recommendedPaperType: string;
  recommendedQuality: string;
  inkSavingNoteFil: string;
  inkSavingNoteEn: string;
  bestForFil: string;
  bestForEn: string;
}

export interface PrintSettings {
  printerId: string;
  paperId: string;
  customWidthMm: number;
  customHeightMm: number;
  orientation: 'portrait' | 'landscape';
  layoutMode: PrintLayoutMode;
  overlapMm: number;
  gridCopies: number;
  showCropMarks: boolean;
  showCrosshairs: boolean;
  showRulerStrip: boolean;
  showCalibrationSquare: boolean;
  draftInkSave: boolean;
}
