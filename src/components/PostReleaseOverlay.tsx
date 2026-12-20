"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { Check, Feather, Share2, Sparkles } from "lucide-react";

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
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.65, ease: "easeOut" }}
      className="flex max-w-sm flex-col items-center text-center"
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

      {/* Ephemeral in-memory satisfaction check-in */}
      {!feeling ? (
        <div className="mt-6 flex flex-col items-center gap-2.5">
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
        </div>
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
                  <span>Share this sanctuary</span>
                </>
              )}
            </button>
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
