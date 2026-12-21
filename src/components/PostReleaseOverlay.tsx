"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Check, Download, Feather, Share2, Sparkles } from "lucide-react";

type FeelingChoice = "lighter" | "calm" | "heavy";

interface PostReleaseOverlayProps {
  releasedCount: number;
  onWriteAnother: () => void;
}

export const PostReleaseOverlay: React.FC<PostReleaseOverlayProps> = ({
  releasedCount,
  onWriteAnother,
}) => {
  const [feeling, setFeeling] = useState<FeelingChoice | null>(null);
  const [copied, setCopied] = useState(false);
  const [showCheckIn, setShowCheckIn] = useState(false);
  const [cardSaved, setCardSaved] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    containerRef.current?.focus();
    const timer = window.setTimeout(() => setShowCheckIn(true), 2200);
    return () => window.clearTimeout(timer);
  }, []);

  const createShareCardBlob = async (): Promise<Blob | null> => {
    const size = 800;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    // Twilight sky gradient
    const bg = ctx.createLinearGradient(0, 0, 0, size);
    bg.addColorStop(0, "#0b0e11");
    bg.addColorStop(0.65, "#131720");
    bg.addColorStop(1, "#1e140e");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    // Warm hearth ember glow at bottom
    const glow = ctx.createRadialGradient(
      size / 2,
      size * 0.78,
      20,
      size / 2,
      size * 0.78,
      320
    );
    glow.addColorStop(0, "rgba(245, 158, 11, 0.35)");
    glow.addColorStop(0.5, "rgba(217, 119, 6, 0.12)");
    glow.addColorStop(1, "rgba(11, 14, 17, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, size, size);

    // Subtle maple leaf silhouette in center
    ctx.save();
    ctx.translate(size / 2, size * 0.36);
    ctx.scale(1.35, 1.35);
    ctx.fillStyle = "rgba(217, 119, 6, 0.22)";
    ctx.strokeStyle = "rgba(251, 191, 36, 0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -68);
    ctx.lineTo(14, -36);
    ctx.lineTo(52, -44);
    ctx.lineTo(36, -12);
    ctx.lineTo(66, 8);
    ctx.lineTo(28, 22);
    ctx.lineTo(34, 52);
    ctx.lineTo(4, 34);
    ctx.lineTo(0, 68);
    ctx.lineTo(-4, 34);
    ctx.lineTo(-34, 52);
    ctx.lineTo(-28, 22);
    ctx.lineTo(-66, 8);
    ctx.lineTo(-36, -12);
    ctx.lineTo(-52, -44);
    ctx.lineTo(-14, -36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Calming quote (no user text)
    ctx.fillStyle = "#e6dfd5";
    ctx.textAlign = "center";
    ctx.font = "28px Georgia, serif";
    ctx.fillText("Some things are meant to be", size / 2, size * 0.62);
    ctx.fillText("released, not carried.", size / 2, size * 0.675);

    ctx.fillStyle = "rgba(214, 211, 209, 0.55)";
    ctx.font = "18px sans-serif";
    ctx.fillText("LetItGo", size / 2, size * 0.88);

    return new Promise((resolve) =>
      canvas.toBlob((blob) => resolve(blob), "image/png")
    );
  };

  const handleShareCard = async () => {
    const blob = await createShareCardBlob();
    if (!blob) return;
    const file = new File([blob], "letitgo-release.png", { type: "image/png" });

    if (
      typeof navigator !== "undefined" &&
      navigator.canShare &&
      navigator.canShare({ files: [file] })
    ) {
      try {
        await navigator.share({
          title: "LetItGo — Released to the embers",
          files: [file],
        });
        return;
      } catch {
        // Fall through to download
      }
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "letitgo-release.png";
    a.click();
    URL.revokeObjectURL(url);
    setCardSaved(true);
    window.setTimeout(() => setCardSaved(false), 2400);
  };

  const handleShare = async () => {
    const shareUrl =
      typeof window !== "undefined"
        ? window.location.origin
        : "https://letitgo-ritual.netlify.app";
    const shareData = {
      title: "LetItGo — Release Your Thoughts",
      text: "A quiet, zero-login sanctuary to write down what weighs on you and let it burn away.",
      url: shareUrl,
    };

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        // User canceled or unsupported; fall back to clipboard
      }
    }

    if (typeof navigator !== "undefined" && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2400);
      } catch {
        // ignore
      }
    }
  };

  return (
    <motion.div
      ref={containerRef}
      tabIndex={-1}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.65, ease: "easeOut" }}
      className="flex max-w-sm flex-col items-center text-center outline-none"
    >
      {/* Gentle breathing ember ring */}
      <motion.div
        animate={{
          scale: [1, 1.18, 1],
          opacity: [0.45, 0.85, 0.45],
        }}
        transition={{
          duration: 4.5,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-amber-400/35 bg-amber-500/10 shadow-[0_0_28px_rgba(245,158,11,0.18)]"
      >
        <Sparkles className="h-5 w-5 text-amber-300/85" />
      </motion.div>

      <h2
        className="text-xl tracking-wide text-[#e6dfd5]"
        style={{ fontFamily: "var(--font-yuji), serif" }}
      >
        Released to the embers
      </h2>
      <p className="mt-1.5 text-xs leading-relaxed text-stone-400">
        Take a slow breath. Your words are gone.
        {releasedCount > 1
          ? ` (${releasedCount} thoughts released tonight)`
          : ""}
      </p>

      {/* Ephemeral in-memory satisfaction check-in (appears after a brief breathing pause) */}
      {!showCheckIn ? (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.75 }}
          className="mt-6 text-[11px] tracking-widest text-amber-200/75"
        >
          Breathe in… breathe out…
        </motion.p>
      ) : !feeling ? (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mt-6 flex flex-col items-center gap-2.5"
        >
          <span className="text-[11px] tracking-wide text-stone-400/85">
            How do you feel right now?
          </span>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setFeeling("lighter")}
              className="rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs text-stone-200 transition hover:border-amber-400/40 hover:bg-amber-500/15 hover:text-amber-100"
            >
              Lighter
            </button>
            <button
              type="button"
              onClick={() => setFeeling("calm")}
              className="rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs text-stone-200 transition hover:border-amber-400/40 hover:bg-amber-500/15 hover:text-amber-100"
            >
              Calm
            </button>
            <button
              type="button"
              onClick={() => setFeeling("heavy")}
              className="rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs text-stone-300 transition hover:border-white/25 hover:bg-white/10"
            >
              Still heavy
            </button>
          </div>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-5 flex flex-col items-center gap-3"
        >
          <p className="text-xs leading-relaxed text-amber-200/85">
            {feeling === "heavy"
              ? "Some weights take more than one breath. Take all the time you need."
              : "Glad the fire could hold that for you. Know someone carrying a heavy day?"}
          </p>

          {feeling !== "heavy" && (
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={handleShare}
                className="flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/10 px-3.5 py-1.5 text-xs text-amber-200 transition hover:border-amber-400/55 hover:bg-amber-500/20"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-300" />
                    <span>Link copied</span>
                  </>
                ) : (
                  <>
                    <Share2 className="h-3.5 w-3.5" />
                    <span>Share link</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => void handleShareCard()}
                className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs text-stone-200 transition hover:border-amber-400/40 hover:bg-amber-500/15"
              >
                {cardSaved ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-300" />
                    <span>Card saved</span>
                  </>
                ) : (
                  <>
                    <Download className="h-3.5 w-3.5" />
                    <span>Share card</span>
                  </>
                )}
              </button>
            </div>
          )}
        </motion.div>
      )}

      {/* Return to fresh leaf */}
      <button
        type="button"
        onClick={onWriteAnother}
        className="mt-6 flex items-center gap-2 rounded-full border border-white/15 bg-[#12161c]/80 px-4 py-2 text-xs font-medium text-stone-200 backdrop-blur-md transition hover:border-amber-400/45 hover:text-amber-100"
      >
        <Feather className="h-3.5 w-3.5 text-amber-300" />
        <span>Write another leaf</span>
      </button>
    </motion.div>
  );
};
