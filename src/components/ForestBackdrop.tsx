"use client";

import React, { useEffect, useRef } from "react";

interface ForestBackdropProps {
  /** 1 = calm ambient hearth, >1 = intensified during drag-near or burn */
  fireIntensity: number;
}

interface DustParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  isEmber: boolean;
}

export const ForestBackdrop: React.FC<ForestBackdropProps> = ({
  fireIntensity,
}) => {
  const dustCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const intensityRef = useRef(fireIntensity);

  useEffect(() => {
    intensityRef.current = fireIntensity;
  }, [fireIntensity]);

  // Subtle floating dust & stray high-altitude embers
  useEffect(() => {
    const canvas = dustCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", handleResize);

    const count = Math.min(48, Math.max(24, Math.floor((width * height) / 28000)));
    const particles: DustParticle[] = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.22,
      vy: -0.15 - Math.random() * 0.35,
      size: 0.8 + Math.random() * 1.8,
      alpha: 0.12 + Math.random() * 0.32,
      phase: Math.random() * Math.PI * 2,
      isEmber: Math.random() < 0.35,
    }));

    let t = 0;
    const render = () => {
      t += 0.016;
      ctx.clearRect(0, 0, width, height);

      const boost = Math.max(1, intensityRef.current);

      for (const p of particles) {
        p.x += p.vx + Math.sin(t * 0.7 + p.phase) * 0.12;
        p.y += p.vy * (p.isEmber ? 0.85 + boost * 0.25 : 1);

        if (p.y < -10) {
          p.y = height + 10;
          p.x = Math.random() * width;
        }
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;

        const flicker = 0.65 + 0.35 * Math.sin(t * 2.2 + p.phase);
        const a = p.alpha * flicker * (p.isEmber ? Math.min(1.5, boost * 0.8) : 1);

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        if (p.isEmber) {
          ctx.fillStyle = `rgba(255, 165, 92, ${Math.min(0.65, a)})`;
        } else {
          ctx.fillStyle = `rgba(215, 224, 235, ${Math.min(0.35, a)})`;
        }
        ctx.fill();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  const glowOpacity = Math.min(0.72, 0.26 + (fireIntensity - 1) * 0.28);
  const glowScale = 1 + (fireIntensity - 1) * 0.22;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      aria-hidden="true"
    >
      {/* Twilight Japanese night sky gradient */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, #0b0e11 0%, #0f141a 48%, #161b22 100%)",
        }}
      />

      {/* Subtle moonlit horizon mist */}
      <div
        className="absolute inset-x-0 bottom-0 h-[55%]"
        style={{
          background:
            "radial-gradient(ellipse 80% 50% at 50% 85%, rgba(36, 48, 62, 0.25) 0%, transparent 75%)",
        }}
      />

      {/* Distant mountain ridge & layered Japanese cedar silhouettes */}
      <svg
        className="absolute inset-x-0 bottom-0 h-[44vh] w-full object-cover opacity-90"
        viewBox="0 0 1440 420"
        preserveAspectRatio="none"
      >
        {/* Far mountain mist */}
        <path
          d="M0,260 Q180,210 380,248 T760,235 T1140,252 T1440,220 L1440,420 L0,420 Z"
          fill="#0e1318"
          opacity="0.85"
        />
        {/* Mid-ground cedar treeline */}
        <path
          d="M0,310 L30,275 L55,305 L85,260 L110,300 L140,270 L170,312 L210,255 L240,302 L275,268 L305,310 L345,280 L380,318 L430,295 L480,322 L540,310 L620,330 L720,335 L820,330 L900,312 L960,324 L1015,292 L1065,315 L1105,272 L1140,308 L1180,258 L1215,304 L1255,264 L1290,306 L1335,254 L1370,298 L1405,268 L1440,305 L1440,420 L0,420 Z"
          fill="#0a0e12"
        />
        {/* Foreground framing pine/cedar silhouettes on far left & right */}
        <path
          d="M0,420 L0,180 L28,220 L12,225 L48,270 L24,274 L68,325 L40,328 L95,380 L140,420 Z"
          fill="#07090c"
        />
        <path
          d="M1440,420 L1440,170 L1410,215 L1428,220 L1388,268 L1414,272 L1368,325 L1396,328 L1340,382 L1295,420 Z"
          fill="#07090c"
        />
      </svg>

      {/* Dynamic warm radial amber glow from the hearth illuminating the night */}
      <div
        className="absolute bottom-[-8%] left-1/2 -translate-x-1/2 transition-all duration-500 ease-out"
        style={{
          width: "min(96vw, 760px)",
          height: "min(58vh, 460px)",
          opacity: glowOpacity,
          transform: `translateX(-50%) scale(${glowScale})`,
          background:
            "radial-gradient(ellipse at 50% 82%, rgba(255, 136, 43, 0.55) 0%, rgba(224, 88, 22, 0.24) 36%, rgba(120, 38, 12, 0.08) 62%, transparent 78%)",
        }}
      />

      {/* Soft floating dust & stray ember particles */}
      <canvas ref={dustCanvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
};
