import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyStencilFilterToPixels,
  calculateMultiCopyGrid,
  calculatePosterTiles,
  computeAspectLockedSize,
  mmToPx,
} from './stencilMath';

test('mmToPx calculates accurate print dimensions at 300 DPI', () => {
  // 210mm A4 width at 300 DPI ≈ 2480 px
  assert.equal(mmToPx(210, 300), 2480);
  // 25.4mm (1 inch) at 300 DPI = 300 px
  assert.equal(mmToPx(25.4, 300), 300);
});

test('computeAspectLockedSize preserves width/height ratio', () => {
  const locked = computeAspectLockedSize('width', 12, 0.75);
  assert.equal(locked.widthCm, 12);
  assert.equal(locked.heightCm, 16);

  const lockedFromH = computeAspectLockedSize('height', 20, 0.5);
  assert.equal(lockedFromH.widthCm, 10);
  assert.equal(lockedFromH.heightCm, 20);
});

test('calculatePosterTiles returns 1 tile when design fits inside Epson L3210 A4', () => {
  const tiles = calculatePosterTiles(180, 240, 210, 297, 3, 12);
  assert.equal(tiles.length, 1);
  assert.equal(tiles[0].totalRows, 1);
  assert.equal(tiles[0].totalCols, 1);
});

test('calculatePosterTiles splits oversized back piece across multiple sheets with overlap', () => {
  const tiles = calculatePosterTiles(350, 420, 210, 297, 3, 15);
  assert.equal(tiles[0].totalCols, 2);
  assert.equal(tiles[0].totalRows, 2);
  assert.equal(tiles.length, 4);
  // Second column starts at printableW - overlap (204 - 15 = 189)
  assert.equal(tiles[1].sourceXmm, 189);
});

test('calculateMultiCopyGrid packs multiple copies onto one A4 sheet', () => {
  const grid = calculateMultiCopyGrid(60, 80, 210, 297, 3, 6, 4);
  assert.equal(grid.cols, 3);
  assert.equal(grid.rows, 3);
  assert.equal(grid.maxFit, 9);
  assert.equal(grid.placements.length, 4);
  assert.ok(grid.placements[0].xMm >= 3);
  assert.ok(grid.placements[0].yMm >= 3);
});

test('applyStencilFilterToPixels converts dark strokes to carbon blue stencil ink on white paper', () => {
  // 5x5 test image with a sharp black vertical bar in the center column
  const width = 5;
  const height = 5;
  const src = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const isBlack = x === 2;
      const val = isBlack ? 10 : 250;
      src[idx] = val;
      src[idx + 1] = val;
      src[idx + 2] = val;
      src[idx + 3] = 255;
    }
  }

  const out = applyStencilFilterToPixels(src, width, height, {
    mode: 'carbon',
    contrast: 20,
    brightness: 0,
    threshold: 140,
    edgeSensitivity: 60,
    lineBoldness: 50,
  });

  // Top-left pure white pixel stays white
  assert.equal(out[0], 255);
  assert.equal(out[1], 255);
  assert.equal(out[2], 255);

  // Center black bar pixel (x=2, y=2) gets tinted carbon blue (B > R)
  const centerIdx = (2 * width + 2) * 4;
  assert.ok(out[centerIdx + 2] > out[centerIdx]);
  assert.ok(out[centerIdx + 2] > 140);
});
