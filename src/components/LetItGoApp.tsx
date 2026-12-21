"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Download, Share2, Volume2, VolumeX, Wind, X } from "lucide-react";
import { getRitualMode } from "@/ritual/registry";
import { AmbientPreset, soundEngine } from "@/audio/soundEngine";
import { ForestBackdrop } from "./ForestBackdrop";
import { HearthCanvas } from "./HearthCanvas";
import { MapleLeafSurface } from "./MapleLeafSurface";
import { BurnCanvas } from "./BurnCanvas";
import { PostReleaseOverlay } from "./PostReleaseOverlay";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const PRESET_LABELS: Record<AmbientPreset, string> = {
  both: "Hearth + Wind",
  hearth: "Hearth",
  wind: "Wind",
};

const PRESET_ORDER: AmbientPreset[] = ["both", "hearth", "wind"];

interface ActiveBurn {
  snapshot: HTMLCanvasElement;
  origin: { x: number; y: number };
  displaySize: number;
}

export const LetItGoApp: React.FC = () => {
  const mode = useMemo(() => getRitualMode("leaf-fire"), []);

  const [isMuted, setIsMuted] = useState(true);
  const [ambientPreset, setAmbientPreset] = useState<AmbientPreset>("both");
  const userToggledMuteRef = useRef(false);
  const hasInteractedRef = useRef(false);

  const [isNearFire, setIsNearFire] = useState(false);
  const [isDraggingLeaf, setIsDraggingLeaf] = useState(false);
  const [activeBurn, setActiveBurn] = useState<ActiveBurn | null>(null);
  const [showReflection, setShowReflection] = useState(false);
  const [releasedCount, setReleasedCount] = useState(0);
  const [leafKey, setLeafKey] = useState(0);
  const [headerCopied, setHeaderCopied] = useState(false);
  const [showOnboardingTip, setShowOnboardingTip] = useState(false);
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [srAnnouncement, setSrAnnouncement] = useState("");

  // Only play sound while this window is visible AND focused
  useEffect(() => {
    const sync = () => {
      const active = document.visibilityState === "visible" && document.hasFocus();
      soundEngine.setBackgrounded(!active);
    };
    sync();
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("blur", sync);
    window.addEventListener("focus", sync);
    window.addEventListener("pagehide", sync);
    return () => {
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("blur", sync);
      window.removeEventListener("focus", sync);
      window.removeEventListener("pagehide", sync);
    };
  }, []);

  // First-time onboarding tip + PWA service worker & install prompt
  useEffect(() => {
    try {
      if (window.localStorage.getItem("letitgo_seen_tip") !== "1") {
        window.setTimeout(() => setShowOnboardingTip(true), 0);
      }
    } catch {
      // ignore storage errors
    }

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // ignore registration errors
      });
    }

    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    };
  }, []);

  const dismissOnboardingTip = useCallback(() => {
    setShowOnboardingTip(false);
    try {
      window.localStorage.setItem("letitgo_seen_tip", "1");
    } catch {
      // ignore
    }
  }, []);

  const handleInstallApp = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === "accepted") {
      setInstallPrompt(null);
    }
  };

  const cycleAmbientPreset = () => {
    handleUserInteraction();
    const idx = PRESET_ORDER.indexOf(ambientPreset);
    const next = PRESET_ORDER[(idx + 1) % PRESET_ORDER.length];
    setAmbientPreset(next);
    soundEngine.setAmbientPreset(next);
    setSrAnnouncement(`Ambient sound set to ${PRESET_LABELS[next]}`);
  };

  // Unlock Web Audio API on first user interaction unless user explicitly muted
  const handleUserInteraction = useCallback(() => {
    if (!hasInteractedRef.current) {
      hasInteractedRef.current = true;
      if (!userToggledMuteRef.current) {
        soundEngine.setMuted(false);
        setIsMuted(false);
      }
    }
  }, []);

  const toggleMute = () => {
    userToggledMuteRef.current = true;
    hasInteractedRef.current = true;
    const nextMuted = !isMuted;
    soundEngine.setMuted(nextMuted);
    setIsMuted(nextMuted);
    setSrAnnouncement(nextMuted ? "Ambient sound muted" : "Ambient sound enabled");
  };

  const handleHeaderShare = async () => {
    handleUserInteraction();
    const shareUrl =
      typeof window !== "undefined"
        ? window.location.origin
        : "https://letitgo-ritual.netlify.app";

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: "LetItGo — Release Your Thoughts",
          text: "A quiet, zero-login sanctuary to write down what weighs on you and let it burn away.",
          url: shareUrl,
        });
        return;
      } catch {
        // Fall through to clipboard
      }
    }

    if (typeof navigator !== "undefined" && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        setHeaderCopied(true);
        window.setTimeout(() => setHeaderCopied(false), 2200);
      } catch {
        // ignore
      }
    }
  };

  const handleRelease = useCallback(
    (
      snapshot: HTMLCanvasElement,
      origin: { x: number; y: number },
      displaySize: number
    ) => {
      setIsNearFire(false);
      setIsDraggingLeaf(false);
      dismissOnboardingTip();
      setActiveBurn({ snapshot, origin, displaySize });
      setSrAnnouncement("Releasing your thought into the fire");
      soundEngine.playBurnWhoosh();
    },
    [dismissOnboardingTip]
  );

  const handleBurnComplete = useCallback(() => {
    setActiveBurn(null);
    setReleasedCount((c) => c + 1);
    setShowReflection(true);
  }, []);

  const handleWriteAnother = useCallback(() => {
    setShowReflection(false);
    setLeafKey((k) => k + 1);
  }, []);

  const fireIntensity = activeBurn ? 2.45 : isNearFire ? 1.55 : 1.0;

  return (
    <main
      className="relative flex h-[100dvh] w-full flex-col justify-between overflow-hidden"
      onPointerDown={handleUserInteraction}
    >
      {/* Full-screen moody Japanese twilight forest & ambient glow */}
      <ForestBackdrop fireIntensity={fireIntensity} />

      {/* Minimal Header: Top-Left Wordmark & Top-Right Controls */}
      <header className="relative z-30 flex items-center justify-between px-5 pt-3 sm:px-8 sm:pt-5">
        <div className="flex items-baseline gap-3">
          <h1
            className="text-lg font-normal tracking-[0.14em] text-[#e6dfd5]/90 sm:text-xl"
            style={{ fontFamily: "var(--font-yuji), serif" }}
          >
            LetItGo
          </h1>
          {releasedCount > 0 && !showReflection && (
            <span className="hidden text-[11px] text-stone-400/70 sm:inline">
              {releasedCount} released tonight
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {installPrompt && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                void handleInstallApp();
              }}
              className="flex items-center gap-1.5 rounded-full border border-amber-400/25 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-200 backdrop-blur-md transition hover:border-amber-300/40 hover:bg-amber-500/20"
              aria-label="Add LetItGo to Home Screen"
              title="Add to Home Screen"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Install</span>
            </button>
          )}

          {!isMuted && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                cycleAmbientPreset();
              }}
              className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-[#12161c]/70 px-2.5 py-1.5 text-[11px] text-stone-300 backdrop-blur-md transition hover:border-white/20 hover:text-white sm:flex"
              aria-label={`Ambient soundscape: ${PRESET_LABELS[ambientPreset]}. Click to switch.`}
              title="Switch ambient soundscape"
            >
              <Wind className="h-3 w-3 text-amber-300/80" />
              <span>{PRESET_LABELS[ambientPreset]}</span>
            </button>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              void handleHeaderShare();
            }}
            className="flex items-center gap-1.5 rounded-full border border-white/10 bg-[#12161c]/70 px-3 py-1.5 text-xs text-stone-300 backdrop-blur-md transition hover:border-white/20 hover:text-white"
            aria-label="Share LetItGo"
            title="Share LetItGo"
          >
            {headerCopied ? (
              <Check className="h-3.5 w-3.5 text-emerald-300" />
            ) : (
              <Share2 className="h-3.5 w-3.5 text-stone-400" />
            )}
            <span className="hidden sm:inline">
              {headerCopied ? "Copied" : "Share"}
            </span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleMute();
            }}
            aria-pressed={!isMuted}
            className="flex items-center gap-2 rounded-full border border-white/10 bg-[#12161c]/70 px-3 py-1.5 text-xs text-stone-300 backdrop-blur-md transition hover:border-white/20 hover:text-white"
            aria-label={
              isMuted ? "Unmute ambient fire sound" : "Mute ambient fire sound"
            }
            title={isMuted ? "Unmute soundscape" : "Mute soundscape"}
          >
            {isMuted ? (
              <VolumeX className="h-3.5 w-3.5 text-stone-400" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-amber-300" />
            )}
            <span className="hidden sm:inline">
              {isMuted ? "Sound off" : "Sound on"}
            </span>
          </button>
        </div>
      </header>

      {/* Screen-reader live announcements */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {srAnnouncement}
      </div>

      {/* First-time onboarding tip */}
      <AnimatePresence>
        {showOnboardingTip && !showReflection && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.4 }}
            className="relative z-20 mx-auto mt-1 flex max-w-md items-center gap-2 rounded-full border border-white/10 bg-[#12161c]/75 px-3.5 py-1.5 text-[11px] text-stone-300/90 backdrop-blur-md"
          >
            <span>
              Write, draw, or speak what weighs on you — then drag the leaf into
              the fire.
            </span>
            <button
              type="button"
              onClick={dismissOnboardingTip}
              className="rounded-full p-0.5 text-stone-400 transition hover:bg-white/10 hover:text-stone-200"
              aria-label="Dismiss tip"
            >
              <X className="h-3 w-3" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Upper-Center Interactive Maple Leaf Surface or Post-Release Moment */}
      <section
        className="relative z-20 flex min-h-0 flex-1 items-center justify-center px-4"
        aria-label="Writing surface"
      >
        <AnimatePresence mode="wait">
          {showReflection ? (
            <PostReleaseOverlay
              key="reflection"
              releasedCount={releasedCount}
              onWriteAnother={handleWriteAnother}
            />
          ) : (
            <motion.div
              key={`leaf-${leafKey}`}
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.85, ease: "easeOut" }}
            >
              <MapleLeafSurface
                mode={mode}
                isBurning={Boolean(activeBurn)}
                onDragNearFire={setIsNearFire}
                onDragStateChange={setIsDraggingLeaf}
                onRelease={handleRelease}
                onUserInteraction={handleUserInteraction}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* Bottom-Center Sunken Hearth (Irori) & Privacy Footer */}
      <footer className="relative z-10 flex flex-col items-center justify-end pb-2 sm:pb-3">
        {/* Subtle drag-target glow around the hearth */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-6 h-32 w-64 rounded-full blur-2xl transition-all duration-300 ${
            isNearFire
              ? "scale-125 bg-amber-500/30 opacity-100"
              : isDraggingLeaf
                ? "scale-105 bg-orange-500/20 opacity-85"
                : "scale-100 bg-orange-500/10 opacity-40"
          }`}
        />
        <AnimatePresence>
          {isDraggingLeaf && (
            <motion.p
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              className={`pointer-events-none mb-1 text-[11px] tracking-wider ${
                isNearFire
                  ? "font-medium text-amber-200"
                  : "text-amber-300/70"
              }`}
            >
              {isNearFire ? "Release to burn" : "Drop into the embers"}
            </motion.p>
          )}
        </AnimatePresence>

        <div className="-mb-2 sm:-mb-3">
          <HearthCanvas intensity={fireIntensity} isDropReady={isNearFire} />
        </div>

        <p className="relative z-20 px-4 text-center text-[11px] tracking-wide text-stone-400/70">
          Zero data stored. Once released, your words vanish forever.
        </p>
      </footer>

      {/* Procedural Burn & Ash Dissolve Layer */}
      {activeBurn && (
        <BurnCanvas
          mode={mode}
          snapshotCanvas={activeBurn.snapshot}
          origin={activeBurn.origin}
          displaySize={activeBurn.displaySize}
          onComplete={handleBurnComplete}
        />
      )}
    </main>
  );
};
