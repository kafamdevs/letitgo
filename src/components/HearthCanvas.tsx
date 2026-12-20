"use client";

import React, { useEffect, useRef } from "react";

interface HearthCanvasProps {
  /** 1 = calm hearth, 1.5 = leaf hovering near fire, 2.4 = leaf actively burning */
  intensity: number;
  /** Highlights the drop target subtly when user is dragging the leaf */
  isDropReady: boolean;
}

interface FlameParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
  seed: number;
}

interface EmberSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  seed: number;
}

export const HearthCanvas: React.FC<HearthCanvasProps> = ({
  intensity,
  isDropReady,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const targetIntensityRef = useRef(intensity);
  const currentIntensityRef = useRef(intensity);
  const dropReadyRef = useRef(isDropReady);

  useEffect(() => {
    targetIntensityRef.current = intensity;
  }, [intensity]);

  useEffect(() => {
    dropReadyRef.current = isDropReady;
  }, [isDropReady]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssWidth = 360;
    const cssHeight = 220;
    canvas.width = cssWidth * dpr;
    canvas.height = cssHeight * dpr;
    ctx.scale(dpr, dpr);

    const cx = cssWidth / 2;
    const baseY = cssHeight - 36;

    const flames: FlameParticle[] = [];
    const embers: EmberSpark[] = [];

    const spawnFlame = (boost: number) => {
      const spread = 34 + boost * 8;
      flames.push({
        x: cx + (Math.random() - 0.5) * spread,
        y: baseY + (Math.random() - 0.5) * 6,
        vx: (Math.random() - 0.5) * 0.45,
        vy: -(1.15 + Math.random() * 1.45) * (0.85 + boost * 0.25),
        radius: (12 + Math.random() * 16) * (0.9 + boost * 0.16),
        life: 0,
        maxLife: 28 + Math.random() * 24 + boost * 6,
        seed: Math.random() * 100,
      });
    };

    const spawnEmber = (boost: number) => {
      embers.push({
        x: cx + (Math.random() - 0.5) * (46 + boost * 14),
        y: baseY - 6 - Math.random() * 12,
        vx: (Math.random() - 0.5) * 0.85,
        vy: -(1.2 + Math.random() * 1.8) * (0.85 + boost * 0.28),
        size: 0.9 + Math.random() * 1.8,
        life: 0,
        maxLife: 45 + Math.random() * 55,
        seed: Math.random() * 50,
      });
    };

    let animId = 0;
    let time = 0;

    const drawHearthBase = (boost: number, dropReady: boolean) => {
      // Sunken Irori stone / ash pit
      ctx.save();
      const pitGrad = ctx.createRadialGradient(cx, baseY + 6, 8, cx, baseY + 8, 92);
      pitGrad.addColorStop(0, `rgba(255, 110, 30, ${0.42 + boost * 0.14})`);
      pitGrad.addColorStop(0.5, "rgba(65, 28, 12, 0.72)");
      pitGrad.addColorStop(1, "rgba(12, 14, 17, 0)");
      ctx.fillStyle = pitGrad;
      ctx.beginPath();
      ctx.ellipse(cx, baseY + 8, 96, 26, 0, 0, Math.PI * 2);
      ctx.fill();

      // Subtle rim / sunken hearth stones
      ctx.strokeStyle = dropReady
        ? "rgba(255, 178, 92, 0.45)"
        : "rgba(120, 108, 98, 0.22)";
      ctx.lineWidth = dropReady ? 2 : 1.5;
      ctx.beginPath();
      ctx.ellipse(cx, baseY + 9, 76, 17, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Charred wood logs
      ctx.lineCap = "round";
      const logs = [
        { x1: cx - 42, y1: baseY + 8, x2: cx + 22, y2: baseY + 2, w: 8 },
        { x1: cx + 44, y1: baseY + 9, x2: cx - 18, y2: baseY + 1, w: 7.5 },
        { x1: cx - 28, y1: baseY + 12, x2: cx + 32, y2: baseY + 11, w: 7 },
      ];
      for (const log of logs) {
        ctx.strokeStyle = "#1c130e";
        ctx.lineWidth = log.w;
        ctx.beginPath();
        ctx.moveTo(log.x1, log.y1);
        ctx.lineTo(log.x2, log.y2);
        ctx.stroke();

        // Glowing ember edge along logs
        ctx.strokeStyle = `rgba(255, 92, 20, ${0.28 + Math.sin(time * 3) * 0.08 + boost * 0.1})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo((log.x1 + log.x2) / 2 - 12, (log.y1 + log.y2) / 2);
        ctx.lineTo((log.x1 + log.x2) / 2 + 12, (log.y1 + log.y2) / 2);
        ctx.stroke();
      }
      ctx.restore();
    };

    const render = () => {
      time += 0.016;
      // Smoothly interpolate intensity
      currentIntensityRef.current +=
        (targetIntensityRef.current - currentIntensityRef.current) * 0.08;
      const boost = currentIntensityRef.current;

      ctx.clearRect(0, 0, cssWidth, cssHeight);

      drawHearthBase(boost, dropReadyRef.current);

      // Spawn flames proportional to intensity
      const flameSpawns = Math.floor(2 + boost * 1.8);
      for (let i = 0; i < flameSpawns; i++) {
        if (flames.length < 130) spawnFlame(boost);
      }

      if (Math.random() < 0.25 * boost && embers.length < 55) {
        spawnEmber(boost);
      }

      // Additive flame rendering
      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      for (let i = flames.length - 1; i >= 0; i--) {
        const f = flames[i];
        f.life += 1;
        if (f.life >= f.maxLife) {
          flames.splice(i, 1);
          continue;
        }

        const progress = f.life / f.maxLife;
        // Organic curl
        f.x += f.vx + Math.sin(time * 5 + f.seed + progress * 4) * 0.35;
        f.y += f.vy;
        // Gently pull inward near the tip
        f.x += (cx - f.x) * 0.018;

        const r = f.radius * (1 - progress * 0.72);
        if (r <= 0.5) continue;

        const alpha = Math.sin(progress * Math.PI) * (0.34 + boost * 0.08);
        const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);

        if (progress < 0.35) {
          grad.addColorStop(0, `rgba(255, 244, 195, ${alpha})`);
          grad.addColorStop(0.45, `rgba(255, 162, 46, ${alpha * 0.85})`);
          grad.addColorStop(1, "rgba(255, 72, 12, 0)");
        } else {
          grad.addColorStop(0, `rgba(255, 148, 38, ${alpha * 0.9})`);
          grad.addColorStop(0.55, `rgba(218, 56, 12, ${alpha * 0.6})`);
          grad.addColorStop(1, "rgba(120, 20, 4, 0)");
        }

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(f.x, f.y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Rising glowing embers
      for (let i = embers.length - 1; i >= 0; i--) {
        const e = embers[i];
        e.life += 1;
        if (e.life >= e.maxLife) {
          embers.splice(i, 1);
          continue;
        }
        const p = e.life / e.maxLife;
        e.x += e.vx + Math.sin(time * 4 + e.seed) * 0.38;
        e.y += e.vy;

        const alpha = (1 - p) * (0.7 + 0.3 * Math.sin(time * 12 + e.seed));
        ctx.fillStyle = `rgba(255, 188, 92, ${alpha})`;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.size * (1 - p * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, []);

  return (
    <div className="pointer-events-none relative flex items-end justify-center">
      <canvas
        ref={canvasRef}
        className="h-[clamp(130px,22dvh,195px)] w-[clamp(220px,36dvh,330px)]"
        aria-label="Sunken hearth campfire"
      />
    </div>
  );
};
