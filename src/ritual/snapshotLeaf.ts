import { RitualModeDefinition } from "./types";

interface SnapshotOptions {
  mode: RitualModeDefinition;
  text: string;
  fontSizePx: number;
  fontFamily: string;
  brushCanvas: HTMLCanvasElement | null;
  size?: number;
}

/**
 * Composites the tactile maple leaf, its veins, the user's inscribed text,
 * and any freehand brush strokes onto an offscreen canvas for the burn shader.
 */
export function createLeafSnapshot({
  mode,
  text,
  fontSizePx,
  fontFamily,
  brushCanvas,
  size = 420,
}: SnapshotOptions): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  const { boundaryMask, writingSurface } = mode;

  // 1. Clip to exact leaf boundary
  ctx.save();
  boundaryMask.traceCanvasPath(ctx, size, size);
  ctx.clip();

  // 2. Warm autumn maple gradient fill
  const grad = ctx.createRadialGradient(
    size * 0.5,
    size * 0.48,
    size * 0.04,
    size * 0.5,
    size * 0.48,
    size * 0.52
  );
  grad.addColorStop(0, "#df7e4b");
  grad.addColorStop(0.38, "#c95a30");
  grad.addColorStop(0.72, "#9d371b");
  grad.addColorStop(1, "#6c2110");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // 3. Subtle veins (scaled from 500x500)
  const s = size / boundaryMask.viewBoxWidth;
  ctx.strokeStyle = "rgba(92, 31, 16, 0.42)";
  ctx.lineCap = "round";
  ctx.lineWidth = 2.2 * s;

  const veins: Array<[number, number, number, number, number, number]> = [
    [250, 375, 249, 240, 250, 54],
    [252, 342, 305, 220, 370, 100],
    [248, 342, 195, 220, 130, 100],
    [254, 345, 345, 275, 450, 214],
    [246, 345, 155, 275, 50, 214],
    [256, 350, 332, 340, 414, 352],
    [244, 350, 168, 340, 86, 352],
  ];
  for (const [x1, y1, cx, cy, x2, y2] of veins) {
    ctx.beginPath();
    ctx.moveTo(x1 * s, y1 * s);
    ctx.quadraticCurveTo(cx * s, cy * s, x2 * s, y2 * s);
    ctx.stroke();
  }

  // 4. Composite freehand brush ink
  if (brushCanvas) {
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.drawImage(brushCanvas, 0, 0, size, size);
    ctx.restore();
  }

  // 5. Render typed/whispered text inside safeBounds
  if (text.trim().length > 0) {
    const boxLeft = (writingSurface.safeBounds.leftPct / 100) * size;
    const boxTop = (writingSurface.safeBounds.topPct / 100) * size;
    const boxWidth = (writingSurface.safeBounds.widthPct / 100) * size;
    const boxHeight = (writingSurface.safeBounds.heightPct / 100) * size;

    // Scale fontSizePx from ~340px typical leaf display to snapshot `size`
    const scaledFont = Math.round(fontSizePx * (size / 340));
    const lineHeight = scaledFont * 1.35;

    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = writingSurface.inkColor;
    ctx.font = `${scaledFont}px ${fontFamily}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";

    // Word-wrap respecting newlines
    const paragraphs = text.split("\n");
    const lines: string[] = [];
    for (const para of paragraphs) {
      if (para === "") {
        lines.push("");
        continue;
      }
      const words = para.split(/\s+/);
      let currentLine = "";
      for (const word of words) {
        const testLine = currentLine ? `${currentLine} ${word}` : word;
        if (ctx.measureText(testLine).width <= boxWidth - 8) {
          currentLine = testLine;
        } else {
          if (currentLine) lines.push(currentLine);
          // Handle single long word
          if (ctx.measureText(word).width > boxWidth - 8) {
            let chunk = "";
            for (const ch of word) {
              if (ctx.measureText(chunk + ch).width > boxWidth - 8) {
                lines.push(chunk);
                chunk = ch;
              } else {
                chunk += ch;
              }
            }
            currentLine = chunk;
          } else {
            currentLine = word;
          }
        }
      }
      if (currentLine) lines.push(currentLine);
    }

    const totalTextHeight = lines.length * lineHeight;
    let y = boxTop + Math.max(0, (boxHeight - totalTextHeight) / 2);
    const centerX = boxLeft + boxWidth / 2;

    for (const line of lines) {
      if (y + lineHeight > boxTop + boxHeight + 6) break;
      ctx.fillText(line, centerX, y);
      y += lineHeight;
    }

    ctx.restore();
  }

  ctx.restore();
  return canvas;
}
