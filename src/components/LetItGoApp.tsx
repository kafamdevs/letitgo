"use client";

import React, { useCallback, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Volume2, VolumeX } from "lucide-react";
import { getRitualMode } from "@/ritual/registry";
import { soundEngine } from "@/audio/soundEngine";
import { ForestBackdrop } from "./ForestBackdrop";
import { HearthCanvas } from "./HearthCanvas";
import { MapleLeafSurface } from "./MapleLeafSurface";
import { BurnCanvas } from "./BurnCanvas";

interface ActiveBurn {
  snapshot: HTMLCanvasElement;
  origin: { x: number; y: number };
  displaySize: number;
}

export const LetItGoApp: React.FC = () => {
  const mode = useMemo(() => getRitualMode("leaf-fire"), []);

  const [isMuted, setIsMuted] = useState(true);
  const userToggledMuteRef = useRef(false);
  const hasInteractedRef = useRef(false);

  const [isNearFire, setIsNearFire] = useState(false);
  const [activeBurn, setActiveBurn] = useState<ActiveBurn | null>(null);
  const [leafKey, setLeafKey] = useState(0);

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
  };

  const handleRelease = useCallback(
    (
      snapshot: HTMLCanvasElement,
      origin: { x: number; y: number },
      displaySize: number
    ) => {
      setIsNearFire(false);
      setActiveBurn({ snapshot, origin, displaySize });
      soundEngine.playBurnWhoosh();
    },
    []
  );

  const handleBurnComplete = useCallback(() => {
    setActiveBurn(null);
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

      {/* Minimal Header: Top-Left Wordmark & Top-Right Sound Toggle */}
      <header className="relative z-30 flex items-center justify-between px-5 pt-3 sm:px-8 sm:pt-5">
        <h1
          className="text-lg font-normal tracking-[0.14em] text-[#e6dfd5]/90 sm:text-xl"
          style={{ fontFamily: "var(--font-yuji), serif" }}
        >
          LetItGo
        </h1>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleMute();
          }}
          className="flex items-center gap-2 rounded-full border border-white/10 bg-[#12161c]/70 px-3 py-1.5 text-xs text-stone-300 backdrop-blur-md transition hover:border-white/20 hover:text-white"
          aria-label={isMuted ? "Unmute ambient fire sound" : "Mute ambient fire sound"}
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
      </header>

      {/* Upper-Center Interactive Maple Leaf Surface */}
      <section
        className="relative z-20 flex min-h-0 flex-1 items-center justify-center px-4"
        aria-label="Writing surface"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={leafKey}
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.85, ease: "easeOut" }}
          >
            <MapleLeafSurface
              mode={mode}
              isBurning={Boolean(activeBurn)}
              onDragNearFire={setIsNearFire}
              onRelease={handleRelease}
              onUserInteraction={handleUserInteraction}
            />
          </motion.div>
        </AnimatePresence>
      </section>

      {/* Bottom-Center Sunken Hearth (Irori) & Privacy Footer */}
      <footer className="relative z-10 flex flex-col items-center justify-end pb-2 sm:pb-3">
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
