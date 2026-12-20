"use client";

import React, { useEffect, useRef } from "react";
import { RitualModeDefinition } from "@/ritual/types";

interface BurnCanvasProps {
  mode: RitualModeDefinition;
  /** Snapshot canvas containing the rendered leaf, veins, typed text, and brush ink */
  snapshotCanvas: HTMLCanvasElement;
  /** Screen position (center X, center Y) where the leaf ignited */
  origin: { x: number; y: number };
  /** Rendered display size of the leaf in CSS pixels */
  displaySize: number;
  /** Called once the burn and ash particles have completely finished */
  onComplete: () => void;
}

interface AshSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  isSpark: boolean;
  seed: number;
}

// Fast deterministic 2D hash + smooth value noise for organic burn front
function hash2D(ix: number, iy: number): number {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2D(ix, iy);
  const b = hash2D(ix + 1, iy);
  const c = hash2D(ix, iy + 1);
  const d = hash2D(ix + 1, iy + 1);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbmNoise(x: number, y: number): number {
  let v = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < 4; i++) {
    v += amp * valueNoise(x * freq, y * freq);
    freq *= 2.05;
    amp *= 0.5;
  }
  return v;
}

export const BurnCanvas: React.FC<BurnCanvasProps> = ({
  mode,
  snapshotCanvas,
  origin,
  displaySize,
  onComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    const outCanvas = canvasRef.current;
    if (!outCanvas) return;
    const outCtx = outCanvas.getContext("2d");
    if (!outCtx) return;

    const fullW = window.innerWidth;
    const fullH = window.innerHeight;
    outCanvas.width = fullW;
    outCanvas.height = fullH;

    // Internal burn simulation resolution (fast 60fps per-pixel dissolve)
    const simSize = 340;
    const simCanvas = document.createElement("canvas");
    simCanvas.width = simSize;
    simCanvas.height = simSize;
    const simCtx = simCanvas.getContext("2d");
    if (!simCtx) return;

    simCtx.drawImage(snapshotCanvas, 0, 0, simSize, simSize);
    const srcImage = simCtx.getImageData(0, 0, simSize, simSize);
    const srcData = srcImage.data;
    const dstImage = simCtx.createImageData(simSize, simSize);
    const dstData = dstImage.data;

    // Precompute organic burn threshold map [0..1]
    const totalPixels = simSize * simSize;
    const burnMap = new Float32Array(totalPixels);
    const noiseOffsetX = Math.random() * 100;
    const noiseOffsetY = Math.random() * 100;

    for (let y = 0; y < simSize; y++) {
      const ny = y / simSize; // 0 top -> 1 bottom
      for (let x = 0; x < simSize; x++) {
        const nx = x / simSize;
        const dx = nx - 0.5;
        const dy = ny - 0.5;
        const edgeDist = Math.sqrt(dx * dx + dy * dy); // 0 center -> ~0.7 corners

        const n = fbmNoise(nx * 7 + noiseOffsetX, ny * 7 + noiseOffsetY);
        // Bottom burns first, outer edges burn faster, noise creates organic tendrils
        const threshold =
          (1 - ny) * 0.52 + (0.45 - edgeDist) * 0.35 + n * 0.42;
        burnMap[y * simSize + x] = Math.max(0.02, Math.min(0.98, threshold));
      }
    }

    const particles: AshSpark[] = [];
    const duration = mode.releasePhysics.durationMs;
    const startTime = performance.now();
    let animId = 0;
    let finished = false;

    const render = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // Ease-in-out burn progression up to 1.15 so every pixel clears
      const burnThreshold = t < 0.85 ? (t / 0.85) * 1.12 : 1.12;

      outCtx.clearRect(0, 0, fullW, fullH);

      // Gentle inward curl & upward drift as it turns to ash
      const curlScale = 1 - Math.min(0.24, t * 0.24);
      const liftY = -t * 36;
      const drawSize = displaySize * curlScale;
      const drawLeft = origin.x - drawSize / 2;
      const drawTop = origin.y - drawSize / 2 + liftY;

      if (t < 0.88) {
        let burnFrontCount = 0;

        for (let i = 0; i < totalPixels; i++) {
          const pIdx = i * 4;
          const a = srcData[pIdx + 3];
          if (a === 0) {
            dstData[pIdx + 3] = 0;
            continue;
          }

          const diff = burnMap[i] - burnThreshold;

          if (diff < 0) {
            // Completely burned away
            dstData[pIdx + 3] = 0;
          } else if (diff < 0.038) {
            // Active glowing ember front
            const emberRatio = 1 - diff / 0.038; // 1 = hottest edge
            dstData[pIdx] = 255;
            dstData[pIdx + 1] = Math.floor(95 + emberRatio * 145);
            dstData[pIdx + 2] = Math.floor(15 + emberRatio * 90);
            dstData[pIdx + 3] = a;

            // Spawn rising ash/sparks from the active burn front
            burnFrontCount++;
            if (
              particles.length < 180 &&
              burnFrontCount % 48 === 0 &&
              Math.random() < 0.45
            ) {
              const px = i % simSize;
              const py = Math.floor(i / simSize);
              const screenX = drawLeft + (px / simSize) * drawSize;
              const screenY = drawTop + (py / simSize) * drawSize;
              const isSpark = Math.random() < 0.62;
              particles.push({
                x: screenX,
                y: screenY,
                vx: (Math.random() - 0.5) * 1.4,
                vy: -(1.2 + Math.random() * 2.4),
                size: isSpark ? 1.2 + Math.random() * 2.2 : 2 + Math.random() * 3.5,
                life: 0,
                maxLife: 32 + Math.random() * 44,
                isSpark,
                seed: Math.random() * 100,
              });
            }
          } else if (diff < 0.11) {
            // Charring zone ahead of ember front
            const charBlend = (diff - 0.038) / 0.072; // 0 = black char, 1 = original
            dstData[pIdx] = Math.floor(18 * (1 - charBlend) + srcData[pIdx] * charBlend);
            dstData[pIdx + 1] = Math.floor(
              11 * (1 - charBlend) + srcData[pIdx + 1] * charBlend
            );
            dstData[pIdx + 2] = Math.floor(
              8 * (1 - charBlend) + srcData[pIdx + 2] * charBlend
            );
            dstData[pIdx + 3] = a;
          } else {
            // Unburned leaf
            dstData[pIdx] = srcData[pIdx];
            dstData[pIdx + 1] = srcData[pIdx + 1];
            dstData[pIdx + 2] = srcData[pIdx + 2];
            dstData[pIdx + 3] = a;
          }
        }

        simCtx.putImageData(dstImage, 0, 0);

        // Draw subtle ember bloom behind burning leaf
        outCtx.save();
        if (t < 0.78) {
          const glowAlpha = Math.sin((t / 0.78) * Math.PI) * 0.45;
          const grad = outCtx.createRadialGradient(
            origin.x,
            origin.y + liftY,
            drawSize * 0.08,
            origin.x,
            origin.y + liftY,
            drawSize * 0.65
          );
          grad.addColorStop(0, `rgba(255, 130, 35, ${glowAlpha})`);
          grad.addColorStop(1, "rgba(255, 60, 10, 0)");
          outCtx.fillStyle = grad;
          outCtx.beginPath();
          outCtx.arc(origin.x, origin.y + liftY, drawSize * 0.65, 0, Math.PI * 2);
          outCtx.fill();
        }
        outCtx.drawImage(simCanvas, drawLeft, drawTop, drawSize, drawSize);
        outCtx.restore();
      }

      // Update and draw rising ash & sparks
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += 1;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        const progress = p.life / p.maxLife;
        p.x += p.vx + Math.sin(elapsed * 0.005 + p.seed) * 0.55;
        p.y += p.vy;
        p.vy *= 0.992;

        const alpha = (1 - progress) * (p.isSpark ? 0.95 : 0.65);

        outCtx.save();
        if (p.isSpark) {
          outCtx.globalCompositeOperation = "lighter";
          outCtx.fillStyle = `rgba(255, ${Math.floor(190 - progress * 110)}, 50, ${alpha})`;
          outCtx.beginPath();
          outCtx.arc(p.x, p.y, p.size * (1 - progress * 0.5), 0, Math.PI * 2);
          outCtx.fill();
        } else {
          // Flaky dark ash
          outCtx.translate(p.x, p.y);
          outCtx.rotate(elapsed * 0.003 + p.seed);
          outCtx.fillStyle = `rgba(38, 32, 30, ${alpha})`;
          outCtx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
        }
        outCtx.restore();
      }

      if (t >= 1 && particles.length === 0 && !finished) {
        finished = true;
        onCompleteRef.current();
        return;
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [mode, snapshotCanvas, origin, displaySize]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-40 h-full w-full"
      aria-hidden="true"
    />
  );
};
