"use client";

import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { motion, useMotionValue, useSpring, animate } from "framer-motion";
import {
  Brush,
  Eraser,
  Flame,
  GripHorizontal,
  Mic,
  MicOff,
  Type,
  Undo2,
} from "lucide-react";
import { InputMode, RitualModeDefinition } from "@/ritual/types";
import { createLeafSnapshot } from "@/ritual/snapshotLeaf";
import { MapleLeafVisual } from "./MapleLeafVisual";
import { soundEngine } from "@/audio/soundEngine";

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [index: number]: { transcript: string };
    };
  };
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface MapleLeafSurfaceProps {
  mode: RitualModeDefinition;
  isBurning: boolean;
  onDragNearFire: (isNear: boolean) => void;
  onDragStateChange?: (isDragging: boolean) => void;
  onRelease: (
    snapshot: HTMLCanvasElement,
    origin: { x: number; y: number },
    displaySize: number
  ) => void;
  onUserInteraction: () => void;
}

export const MapleLeafSurface: React.FC<MapleLeafSurfaceProps> = ({
  mode,
  isBurning,
  onDragNearFire,
  onDragStateChange,
  onRelease,
  onUserInteraction,
}) => {
  const { writingSurface, boundaryMask, releasePhysics } = mode;
  const maxChars = writingSurface.maxCharacters;

  const [inputMode, setInputMode] = useState<InputMode>("type");
  const [text, setText] = useState("");
  const [selectedInk, setSelectedInk] = useState(
    () => writingSurface.inkPalette[0]
  );
  const [manualFontSize, setManualFontSize] = useState(
    writingSurface.fontSize.default
  );
  const [autoFontSize, setAutoFontSize] = useState(
    writingSurface.fontSize.default
  );
  const [hasBrushInk, setHasBrushInk] = useState(false);
  const [canUndoBrush, setCanUndoBrush] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const leafContainerRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const brushCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const baseTextBeforeSpeechRef = useRef("");

  // Drawing state refs
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const lastMidRef = useRef<{ x: number; y: number } | null>(null);
  const brushHistoryRef = useRef<ImageData[]>([]);

  // Motion values for smooth drag & tilt
  const dragX = useMotionValue(0);
  const dragY = useMotionValue(0);
  const springRotate = useSpring(0, { stiffness: 220, damping: 24 });

  // Auto-scale font size based on character count & actual scrollHeight fit
  const lengthTargetSize = useMemo(() => {
    const len = text.length;
    let reduction = 0;
    if (len > 140) reduction = 6;
    else if (len > 95) reduction = 4;
    else if (len > 50) reduction = 2;
    return Math.max(writingSurface.fontSize.min, manualFontSize - reduction);
  }, [text.length, manualFontSize, writingSurface.fontSize.min]);

  useLayoutEffect(() => {
    const ta = textareaRef.current;
    if (!ta) {
      setAutoFontSize(lengthTargetSize);
      return;
    }

    let candidate = lengthTargetSize;
    ta.style.fontSize = `${candidate}px`;

    // Step down if text overflows safe vertical bounds
    while (
      candidate > writingSurface.fontSize.min &&
      ta.scrollHeight > ta.clientHeight + 2
    ) {
      candidate -= 1;
      ta.style.fontSize = `${candidate}px`;
    }

    setAutoFontSize(candidate);
  }, [text, lengthTargetSize, writingSurface.fontSize.min]);

  // Initialize & clip brush canvas to exact leaf boundary
  useEffect(() => {
    const canvas = brushCanvasRef.current;
    if (!canvas) return;
    const size = 420;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, size, size);
  }, []);

  // Stop speech recognition on unmount or mode change
  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore if already stopped
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, []);

  useEffect(() => {
    return () => stopListening();
  }, [stopListening]);

  const startListening = useCallback(() => {
    onUserInteraction();
    setSpeechNotice(null);

    const SpeechRec =
      (
        window as unknown as {
          SpeechRecognition?: new () => SpeechRecognitionLike;
          webkitSpeechRecognition?: new () => SpeechRecognitionLike;
        }
      ).SpeechRecognition ||
      (
        window as unknown as {
          webkitSpeechRecognition?: new () => SpeechRecognitionLike;
        }
      ).webkitSpeechRecognition;

    if (!SpeechRec) {
      setSpeechNotice("Voice whisper is unavailable in this browser.");
      return;
    }

    const recognition = new SpeechRec();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    baseTextBeforeSpeechRef.current = text;

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      let transcript = "";
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      const prefix = baseTextBeforeSpeechRef.current;
      const spacer =
        prefix.length > 0 && !prefix.endsWith(" ") && transcript.length > 0
          ? " "
          : "";
      const combined = (prefix + spacer + transcript).slice(0, maxChars);
      setText(combined);
    };

    recognition.onerror = (ev) => {
      if (ev.error === "not-allowed") {
        setSpeechNotice("Microphone permission denied.");
      } else if (ev.error !== "aborted") {
        setSpeechNotice("Could not hear clearly. Try again.");
      }
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setIsListening(true);
    } catch {
      setSpeechNotice("Unable to start microphone.");
      setIsListening(false);
    }
  }, [maxChars, onUserInteraction, text]);

  const handleModeSwitch = (nextMode: InputMode) => {
    onUserInteraction();
    if (inputMode === "whisper" && nextMode !== "whisper") {
      stopListening();
      setSpeechNotice(null);
    }
    setInputMode(nextMode);
    if (nextMode === "whisper") {
      if (!isListening) startListening();
    } else if (nextMode === "type") {
      setTimeout(() => textareaRef.current?.focus(), 40);
    }
  };

  // Freehand brush drawing strictly clipped inside leaf boundary
  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = brushCanvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handleBrushPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (inputMode !== "brush" || isBurning) return;
    e.stopPropagation();
    onUserInteraction();
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getCanvasPoint(e);
    if (!pt) return;
    // Save snapshot for Undo (cap at 20 strokes)
    const canvas = brushCanvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) {
      const snap = ctx.getImageData(0, 0, canvas.width, canvas.height);
      brushHistoryRef.current = [...brushHistoryRef.current.slice(-19), snap];
      setCanUndoBrush(true);
    }

    isDrawingRef.current = true;
    lastPointRef.current = pt;
    lastMidRef.current = pt;

    // Draw initial dot inside clip
    if (canvas && ctx) {
      ctx.save();
      boundaryMask.traceCanvasPath(ctx, canvas.width, canvas.height);
      ctx.clip();
      ctx.fillStyle = selectedInk.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      setHasBrushInk(true);
    }
  };

  const handleBrushPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || inputMode !== "brush" || isBurning) return;
    const canvas = brushCanvasRef.current;
    const ctx = canvas?.getContext("2d");
    const pt = getCanvasPoint(e);
    const prev = lastPointRef.current;
    const prevMid = lastMidRef.current;
    if (!canvas || !ctx || !pt || !prev || !prevMid) return;

    ctx.save();
    boundaryMask.traceCanvasPath(ctx, canvas.width, canvas.height);
    ctx.clip();

    ctx.strokeStyle = selectedInk.color;
    ctx.lineWidth = 4.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.globalAlpha = 0.92;

    const midX = (prev.x + pt.x) / 2;
    const midY = (prev.y + pt.y) / 2;

    ctx.beginPath();
    ctx.moveTo(prevMid.x, prevMid.y);
    ctx.quadraticCurveTo(prev.x, prev.y, midX, midY);
    ctx.stroke();

    ctx.restore();
    lastPointRef.current = pt;
    lastMidRef.current = { x: midX, y: midY };
    setHasBrushInk(true);
  };

  const handleBrushPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    lastPointRef.current = null;
    lastMidRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const undoBrushInk = () => {
    onUserInteraction();
    const canvas = brushCanvasRef.current;
    const ctx = canvas?.getContext("2d");
    const prevSnap = brushHistoryRef.current.pop();
    if (canvas && ctx && prevSnap) {
      ctx.putImageData(prevSnap, 0, 0);
      const remaining = brushHistoryRef.current.length > 0;
      setCanUndoBrush(remaining);
      setHasBrushInk(remaining);
    }
  };

  const clearBrushInk = () => {
    onUserInteraction();
    const canvas = brushCanvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      brushHistoryRef.current = [];
      setCanUndoBrush(false);
      setHasBrushInk(false);
    }
  };

  // Trigger release into fire
  const triggerRelease = useCallback(
    (customOrigin?: { x: number; y: number }) => {
      if (isBurning) return;
      stopListening();
      onUserInteraction();

      const el = leafContainerRef.current;
      const rect = el?.getBoundingClientRect();
      const displaySize = rect ? rect.width : 340;
      const origin = customOrigin ?? {
        x: window.innerWidth / 2,
        y: window.innerHeight - 115,
      };

      const computedStyle = textareaRef.current
        ? window.getComputedStyle(textareaRef.current)
        : null;
      const fontFamily =
        computedStyle?.fontFamily || "Yuji Syuku, Caveat, cursive";

      const snapshot = createLeafSnapshot({
        mode,
        text,
        fontSizePx: autoFontSize,
        fontFamily,
        inkColor: selectedInk.color,
        brushCanvas: brushCanvasRef.current,
        size: 420,
      });

      onRelease(snapshot, origin, displaySize);
    },
    [
      autoFontSize,
      isBurning,
      mode,
      onRelease,
      onUserInteraction,
      selectedInk.color,
      stopListening,
      text,
    ]
  );

  // Check if leaf center is over the hearth zone (bottom center of viewport)
  const checkNearFire = useCallback(() => {
    const el = leafContainerRef.current;
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    const leafCenterY = rect.top + rect.height * 0.55;
    const leafCenterX = rect.left + rect.width * 0.5;
    const fireTargetY = window.innerHeight - 125;
    const fireTargetX = window.innerWidth / 2;

    const dy = Math.abs(leafCenterY - fireTargetY);
    const dx = Math.abs(leafCenterX - fireTargetX);
    return leafCenterY > window.innerHeight * 0.6 || (dy < 145 && dx < 160);
  }, []);

  const hasContent = text.trim().length > 0 || hasBrushInk;

  return (
    <div className="relative z-20 flex flex-col items-center justify-center">
      {/* Minimal floating input mode & font-size pill */}
      <div
        className={`mb-2 flex items-center gap-1.5 rounded-full border border-white/10 bg-[#12161c]/75 px-2.5 py-1 backdrop-blur-md transition-opacity duration-300 ${
          isBurning || isDragging ? "pointer-events-none opacity-0" : "opacity-100"
        }`}
      >
        <button
          type="button"
          onClick={() => handleModeSwitch("type")}
          className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs transition-colors ${
            inputMode === "type"
              ? "bg-amber-500/20 text-amber-200"
              : "text-stone-400 hover:text-stone-200"
          }`}
          title="Type onto leaf"
        >
          <Type className="h-3.5 w-3.5" />
          <span>Type</span>
        </button>

        <button
          type="button"
          onClick={() => handleModeSwitch("whisper")}
          className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs transition-colors ${
            inputMode === "whisper"
              ? "bg-amber-500/20 text-amber-200"
              : "text-stone-400 hover:text-stone-200"
          }`}
          title="Whisper via microphone"
        >
          {isListening ? (
            <Mic className="h-3.5 w-3.5 animate-pulse text-amber-400" />
          ) : (
            <MicOff className="h-3.5 w-3.5" />
          )}
          <span>Whisper</span>
        </button>

        <button
          type="button"
          onClick={() => handleModeSwitch("brush")}
          className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs transition-colors ${
            inputMode === "brush"
              ? "bg-amber-500/20 text-amber-200"
              : "text-stone-400 hover:text-stone-200"
          }`}
          title="Freehand brush drawing"
        >
          <Brush className="h-3.5 w-3.5" />
          <span>Brush</span>
        </button>

        <div className="mx-0.5 h-3.5 w-px bg-white/10" />

        {/* Manual Font Size Control (A- / A+) */}
        <div className="flex items-center gap-0.5" title="Adjust ink size">
          <button
            type="button"
            onClick={() => {
              onUserInteraction();
              setManualFontSize((s) =>
                Math.max(writingSurface.fontSize.min, s - 2)
              );
            }}
            disabled={manualFontSize <= writingSurface.fontSize.min}
            className="rounded-full px-1.5 py-0.5 text-[11px] font-medium text-stone-300 transition hover:bg-white/10 disabled:opacity-30"
            aria-label="Decrease font size"
          >
            A-
          </button>
          <button
            type="button"
            onClick={() => {
              onUserInteraction();
              setManualFontSize((s) =>
                Math.min(writingSurface.fontSize.max, s + 2)
              );
            }}
            disabled={manualFontSize >= writingSurface.fontSize.max}
            className="rounded-full px-1.5 py-0.5 text-xs font-medium text-stone-300 transition hover:bg-white/10 disabled:opacity-30"
            aria-label="Increase font size"
          >
            A+
          </button>
        </div>

        <div className="mx-0.5 h-3.5 w-px bg-white/10" />

        {/* Organic Ink Color Swatches */}
        <div className="flex items-center gap-1.5 px-0.5" title="Ink color">
          {writingSurface.inkPalette.map((ink) => {
            const isActive = selectedInk.id === ink.id;
            return (
              <button
                key={ink.id}
                type="button"
                onClick={() => {
                  onUserInteraction();
                  setSelectedInk(ink);
                }}
                aria-label={`Select ${ink.label} ink`}
                title={ink.label}
                className={`h-3.5 w-3.5 rounded-full border transition-transform ${
                  isActive
                    ? "scale-125 border-amber-300 ring-1 ring-amber-400/60"
                    : "border-white/25 hover:scale-110"
                }`}
                style={{ backgroundColor: ink.color }}
              />
            );
          })}
        </div>

        {inputMode === "brush" && (canUndoBrush || hasBrushInk) && (
          <>
            <div className="mx-0.5 h-3.5 w-px bg-white/10" />
            {canUndoBrush && (
              <button
                type="button"
                onClick={undoBrushInk}
                className="flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] text-stone-400 transition hover:bg-white/10 hover:text-stone-200"
                title="Undo last stroke"
                aria-label="Undo last stroke"
              >
                <Undo2 className="h-3 w-3" />
                <span>Undo</span>
              </button>
            )}
            {hasBrushInk && (
              <button
                type="button"
                onClick={clearBrushInk}
                className="flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] text-stone-400 transition hover:bg-white/10 hover:text-stone-200"
                title="Clear brush ink"
                aria-label="Clear brush ink"
              >
                <Eraser className="h-3 w-3" />
                <span>Clear</span>
              </button>
            )}
          </>
        )}
      </div>

      {/* Subtle Whisper status / notice */}
      {speechNotice && (
        <p className="mb-1.5 text-[11px] text-amber-300/80">{speechNotice}</p>
      )}
      {inputMode === "whisper" && isListening && (
        <p className="mb-1.5 flex items-center gap-1.5 text-[11px] text-amber-200/85">
          <span className="h-1.5 w-1.5 animate-ping rounded-full bg-amber-400" />
          Listening… speak softly
        </p>
      )}

      {/* Draggable Tactile Maple Leaf */}
      <motion.div
        ref={leafContainerRef}
        drag={!isBurning && inputMode !== "brush"}
        dragElastic={0.18}
        dragMomentum={false}
        style={{
          x: dragX,
          y: dragY,
          rotate: springRotate,
          touchAction: "none",
        }}
        animate={
          isBurning
            ? { opacity: 0, scale: 0.95 }
            : isDragging
              ? { scale: 1.03 }
              : {
                  opacity: 1,
                  scale: 1,
                  y: [0, -5, 0],
                }
        }
        transition={
          isDragging || isBurning
            ? { duration: 0.15 }
            : {
                y: {
                  duration: 5.5,
                  repeat: Infinity,
                  ease: "easeInOut",
                },
              }
        }
        onDragStart={() => {
          onUserInteraction();
          setIsDragging(true);
          onDragStateChange?.(true);
          soundEngine.playRustle(0.6);
        }}
        onDrag={(_, info) => {
          springRotate.set(Math.max(-14, Math.min(14, info.velocity.x * 0.02)));
          if (Math.abs(info.velocity.y) + Math.abs(info.velocity.x) > 80) {
            soundEngine.playRustle(0.45);
          }
          onDragNearFire(checkNearFire());
        }}
        onDragEnd={() => {
          setIsDragging(false);
          onDragStateChange?.(false);
          springRotate.set(0);
          const near = checkNearFire();
          onDragNearFire(false);

          if (near) {
            const rect = leafContainerRef.current?.getBoundingClientRect();
            const origin = rect
              ? {
                  x: rect.left + rect.width / 2,
                  y: rect.top + rect.height / 2,
                }
              : undefined;
            triggerRelease(origin);
          } else {
            animate(dragX, 0, { type: "spring", stiffness: 260, damping: 24 });
            animate(dragY, 0, { type: "spring", stiffness: 260, damping: 24 });
          }
        }}
        className={`relative h-[clamp(220px,38dvh,340px)] w-[clamp(220px,38dvh,340px)] max-w-[74vw] ${
          inputMode === "brush"
            ? "cursor-crosshair"
            : isDragging
              ? "cursor-grabbing"
              : "cursor-grab"
        }`}
      >
        {/* Ambient drop-shadow under the floating leaf */}
        <div
          className="h-full w-full"
          style={{
            filter: "drop-shadow(0 22px 28px rgba(0, 0, 0, 0.55))",
          }}
        >
          <MapleLeafVisual />
        </div>

        {/* Strict Leaf-Bounded Writing Area */}
        <div
          className="absolute flex flex-col items-center justify-between overflow-hidden"
          style={{
            left: `${writingSurface.safeBounds.leftPct}%`,
            top: `${writingSurface.safeBounds.topPct}%`,
            width: `${writingSurface.safeBounds.widthPct}%`,
            height: `${writingSurface.safeBounds.heightPct}%`,
          }}
        >
          <textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => {
              onUserInteraction();
              setText(e.target.value.slice(0, maxChars));
            }}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && hasContent) {
                e.preventDefault();
                triggerRelease();
              }
            }}
            onPointerDown={(e) => {
              if (inputMode === "type") {
                e.stopPropagation();
              }
            }}
            readOnly={inputMode === "brush"}
            maxLength={maxChars}
            placeholder={
              inputMode === "brush" ? "" : writingSurface.placeholder
            }
            aria-label="Write your thought on the maple leaf"
            className={`no-scrollbar h-full w-full resize-none bg-transparent text-center leading-[1.35] outline-none ${
              selectedInk.isLight
                ? "placeholder:text-[#fbf3e4]/60"
                : "placeholder:text-[#170e08]/50"
            } ${inputMode === "brush" ? "pointer-events-none" : ""}`}
            style={{
              fontFamily: "var(--font-yuji), var(--font-caveat), cursive",
              fontSize: `${autoFontSize}px`,
              color: selectedInk.color,
              textShadow: selectedInk.isLight
                ? "0 1px 3px rgba(32, 10, 4, 0.45)"
                : "0 1px 0 rgba(255, 220, 180, 0.14)",
            }}
          />
        </div>

        {/* Character Counter strictly inside lower-center palm (hidden in brush mode) */}
        {inputMode !== "brush" && (
          <div
            className="pointer-events-none absolute left-1/2 -translate-x-1/2 text-[10px] font-semibold tracking-wider"
            style={{
              top: `${
                writingSurface.safeBounds.topPct +
                writingSurface.safeBounds.heightPct +
                1
              }%`,
              color:
                text.length >= maxChars
                  ? selectedInk.isLight
                    ? "#fde68a"
                    : "#4a0b06"
                  : selectedInk.isLight
                    ? "rgba(251, 243, 228, 0.8)"
                    : "rgba(23, 14, 8, 0.78)",
              textShadow: selectedInk.isLight
                ? "0 1px 2px rgba(0, 0, 0, 0.45)"
                : "none",
            }}
          >
            {text.length} / {maxChars}
          </div>
        )}

        {/* Freehand Brush Drawing Canvas (strictly clipped to leaf path) */}
        <canvas
          ref={brushCanvasRef}
          onPointerDown={handleBrushPointerDown}
          onPointerMove={handleBrushPointerMove}
          onPointerUp={handleBrushPointerUp}
          onPointerCancel={handleBrushPointerUp}
          className={`absolute inset-0 h-full w-full ${
            inputMode === "brush"
              ? "pointer-events-auto touch-none"
              : "pointer-events-none"
          }`}
          style={{
            filter: selectedInk.isLight
              ? "drop-shadow(0 1px 2px rgba(32, 10, 4, 0.38))"
              : "none",
          }}
        />
      </motion.div>

      {/* Subtle drag hint & accessible Let It Go button */}
      <div
        className={`mt-1 flex flex-col items-center gap-2 transition-opacity duration-300 ${
          isBurning ? "pointer-events-none opacity-0" : "opacity-100"
        }`}
      >
        <p className="flex items-center gap-1.5 text-[11px] tracking-wide text-stone-400/75">
          <GripHorizontal className="h-3.5 w-3.5 text-stone-500" />
          <span>
            {inputMode === "brush"
              ? "Draw on the leaf, then release it to the fire"
              : "Drag the leaf into the fire below"}
          </span>
        </p>

        <button
          type="button"
          onClick={() => triggerRelease()}
          className={`group flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-medium tracking-wide transition-all duration-300 ${
            hasContent
              ? "border-amber-500/35 bg-amber-500/15 text-amber-200 hover:border-amber-400/60 hover:bg-amber-500/25 hover:shadow-[0_0_20px_rgba(245,158,11,0.2)]"
              : "border-white/10 bg-white/5 text-stone-400 hover:border-white/20 hover:text-stone-200"
          }`}
        >
          <Flame className="h-3.5 w-3.5 text-amber-400 transition-transform group-hover:scale-110" />
          <span>{releasePhysics.releaseActionLabel}</span>
        </button>
      </div>
    </div>
  );
};
