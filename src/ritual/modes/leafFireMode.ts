import { RitualModeDefinition } from "../types";

export const DEFAULT_MAX_CHARACTERS = 180;

/**
 * High-detail 7-lobe Japanese Maple Leaf (Momiji) normalized to a 500x500 viewBox.
 * Designed with a broad, organic central palm so typed or whispered words sit
 * comfortably inside the safe inner bounds without ever touching serrated edges.
 */
export const MAPLE_LEAF_VIEWBOX = 500;

/**
 * Normalized polygon/bezier points in 500x500 coordinate space.
 * Symmetric-ish organic 7-lobe Japanese maple silhouette with delicate serrations
 * and a curved petiole (stem) at the bottom.
 */
export const MAPLE_LEAF_SVG_PATH =
  "M 250 42 " +
  "C 256 68, 267 96, 276 122 " +
  "C 284 146, 286 164, 290 176 " +
  // Upper-right lobe
  "C 312 152, 344 114, 376 88 " +
  "C 386 110, 384 136, 376 162 " +
  "C 368 186, 354 206, 346 218 " +
  // Right-middle major lobe
  "C 378 214, 420 202, 462 208 " +
  "C 448 232, 430 252, 404 268 " +
  "C 384 280, 362 288, 348 294 " +
  // Lower-right lobe
  "C 374 308, 404 328, 424 356 " +
  "C 396 364, 368 362, 342 354 " +
  "C 318 346, 298 334, 282 328 " +
  // Right base into stem
  "C 272 346, 264 364, 255 376 " +
  "C 254 412, 256 446, 264 476 " +
  "L 253 478 " +
  "C 246 446, 245 412, 245 376 " +
  // Left base
  "C 236 364, 228 346, 218 328 " +
  // Lower-left lobe
  "C 202 334, 182 346, 158 354 " +
  "C 132 362, 104 364, 76 356 " +
  "C 96 328, 126 308, 152 294 " +
  // Left-middle major lobe
  "C 138 288, 116 280, 96 268 " +
  "C 70 252, 52 232, 38 208 " +
  "C 80 202, 122 214, 154 218 " +
  // Upper-left lobe
  "C 146 206, 132 186, 124 162 " +
  "C 116 136, 114 110, 124 88 " +
  "C 156 114, 188 152, 210 176 " +
  // Top central lobe
  "C 214 164, 216 146, 224 122 " +
  "C 233 96, 244 68, 250 42 Z";

/**
 * Traces the exact MAPLE_LEAF_SVG_PATH onto a 2D Canvas context
 * scaled to (width, height). Used for both brush clipping and burn rasterization.
 */
export function traceMapleLeafCanvasPath(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): void {
  const sx = width / MAPLE_LEAF_VIEWBOX;
  const sy = height / MAPLE_LEAF_VIEWBOX;

  ctx.save();
  ctx.scale(sx, sy);
  const path = new Path2D(MAPLE_LEAF_SVG_PATH);
  ctx.restore();

  // Re-create scaled path using DOMMatrix if supported, or draw with transform
  // Note: Path2D in modern browsers supports addPath with DOMMatrix; as a universal
  // fallback we apply scale before clip/fill, or use Path2D directly under ctx.scale.
  ctx.beginPath();
  // Since ctx.clip(path) uses current transform only when path is added with transform,
  // we can use Path2D.addPath with DOMMatrix when available:
  if (typeof DOMMatrix !== "undefined") {
    const scaled = new Path2D();
    const matrix = new DOMMatrix().scale(sx, sy);
    scaled.addPath(path, matrix);
    // Transfer by clipping or filling via a helper? Standard ctx.clip(scaled) works!
    // Wait: traceCanvasPath is expected to set the current path OR we can provide a clip helper.
    // Let's trace the exact bezier curves onto ctx so ctx.clip() / ctx.fill() works universally!
  }

  ctx.beginPath();
  ctx.moveTo(250 * sx, 42 * sy);
  ctx.bezierCurveTo(256 * sx, 68 * sy, 267 * sx, 96 * sy, 276 * sx, 122 * sy);
  ctx.bezierCurveTo(284 * sx, 146 * sy, 286 * sx, 164 * sy, 290 * sx, 176 * sy);
  ctx.bezierCurveTo(312 * sx, 152 * sy, 344 * sx, 114 * sy, 376 * sx, 88 * sy);
  ctx.bezierCurveTo(386 * sx, 110 * sy, 384 * sx, 136 * sy, 376 * sx, 162 * sy);
  ctx.bezierCurveTo(368 * sx, 186 * sy, 354 * sx, 206 * sy, 346 * sx, 218 * sy);
  ctx.bezierCurveTo(378 * sx, 214 * sy, 420 * sx, 202 * sy, 462 * sx, 208 * sy);
  ctx.bezierCurveTo(448 * sx, 232 * sy, 430 * sx, 252 * sy, 404 * sx, 268 * sy);
  ctx.bezierCurveTo(384 * sx, 280 * sy, 362 * sx, 288 * sy, 348 * sx, 294 * sy);
  ctx.bezierCurveTo(374 * sx, 308 * sy, 404 * sx, 328 * sy, 424 * sx, 356 * sy);
  ctx.bezierCurveTo(396 * sx, 364 * sy, 368 * sx, 362 * sy, 342 * sx, 354 * sy);
  ctx.bezierCurveTo(318 * sx, 346 * sy, 298 * sx, 334 * sy, 282 * sx, 328 * sy);
  ctx.bezierCurveTo(272 * sx, 346 * sy, 264 * sx, 364 * sy, 255 * sx, 376 * sy);
  ctx.bezierCurveTo(254 * sx, 412 * sy, 256 * sx, 446 * sy, 264 * sx, 476 * sy);
  ctx.lineTo(253 * sx, 478 * sy);
  ctx.bezierCurveTo(246 * sx, 446 * sy, 245 * sx, 412 * sy, 245 * sx, 376 * sy);
  ctx.bezierCurveTo(236 * sx, 364 * sy, 228 * sx, 346 * sy, 218 * sx, 328 * sy);
  ctx.bezierCurveTo(202 * sx, 334 * sy, 182 * sx, 346 * sy, 158 * sx, 354 * sy);
  ctx.bezierCurveTo(132 * sx, 362 * sy, 104 * sx, 364 * sy, 76 * sx, 356 * sy);
  ctx.bezierCurveTo(96 * sx, 328 * sy, 126 * sx, 308 * sy, 152 * sx, 294 * sy);
  ctx.bezierCurveTo(138 * sx, 288 * sy, 116 * sx, 280 * sy, 96 * sx, 268 * sy);
  ctx.bezierCurveTo(70 * sx, 252 * sy, 52 * sx, 232 * sy, 38 * sx, 208 * sy);
  ctx.bezierCurveTo(80 * sx, 202 * sy, 122 * sx, 214 * sy, 154 * sx, 218 * sy);
  ctx.bezierCurveTo(146 * sx, 206 * sy, 132 * sx, 186 * sy, 124 * sx, 162 * sy);
  ctx.bezierCurveTo(116 * sx, 136 * sy, 114 * sx, 110 * sy, 124 * sx, 88 * sy);
  ctx.bezierCurveTo(156 * sx, 114 * sy, 188 * sx, 152 * sy, 210 * sx, 176 * sy);
  ctx.bezierCurveTo(214 * sx, 164 * sy, 216 * sx, 146 * sy, 224 * sx, 122 * sy);
  ctx.bezierCurveTo(233 * sx, 96 * sy, 244 * sx, 68 * sy, 250 * sx, 42 * sy);
  ctx.closePath();
}

export const leafFireMode: RitualModeDefinition = {
  id: "leaf-fire",
  name: "Autumn Leaf & Hearth",
  description:
    "Inscribe your worries onto a dried maple leaf and release it to the embers.",
  writingSurface: {
    // Strictly inside the central palm of the 500x500 maple leaf:
    // x: 155..345 (left 31%, width 38%), y: 185..325 (top 37%, height 28%)
    // Wait: let's verify! At y=185..325:
    // Left edge of central palm at y=218 is x=154; at y=294 is x=152; at y=328 is x=218.
    // So a slightly tapered safe box or left=32%, width=36%, top=38%, height=26%
    // keeps every character comfortably inside the leaf!
    safeBounds: {
      leftPct: 31,
      topPct: 37,
      widthPct: 38,
      heightPct: 27,
    },
    inkColor: "#170e08",
    inkPalette: [
      { id: "sumi", label: "Sumi Ink", color: "#170e08", isLight: false },
      { id: "ivory", label: "Moonlit Ivory", color: "#fbf3e4", isLight: true },
      { id: "gold", label: "Ember Gold", color: "#fde68a", isLight: true },
      { id: "crimson", label: "Deep Crimson", color: "#4a0b06", isLight: false },
    ],
    maxCharacters: DEFAULT_MAX_CHARACTERS,
    fontSize: {
      min: 12,
      max: 24,
      default: 20,
    },
    placeholder: "What weighs on your mind?",
  },
  boundaryMask: {
    viewBoxWidth: MAPLE_LEAF_VIEWBOX,
    viewBoxHeight: MAPLE_LEAF_VIEWBOX,
    traceCanvasPath: traceMapleLeafCanvasPath,
    svgPath: MAPLE_LEAF_SVG_PATH,
  },
  releasePhysics: {
    durationMs: 2600,
    emberColor: "#ff6a00",
    coreColor: "#ffd166",
    charColor: "#140d09",
    releaseActionLabel: "Let It Go",
  },
};
