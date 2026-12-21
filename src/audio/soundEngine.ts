/**
 * Procedural Web Audio API Soundscape for LetItGo.
 * Zero external audio files — all sounds are synthesized in browser memory.
 * Respects browser autoplay policies: remains muted until user interaction.
 */

export type AmbientPreset = "both" | "hearth" | "wind";

class ProceduralSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private fireGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private crackleTimer: number | null = null;
  private isMuted = true;
  private ambientPreset: AmbientPreset = "both";
  private isInitialized = false;
  private lastRustleTime = 0;
  private isBackgrounded = false;

  /** Suspend all audio (e.g. tab hidden or window unfocused). */
  public setBackgrounded(backgrounded: boolean): void {
    this.isBackgrounded = backgrounded;
    if (!this.ctx) return;
    if (backgrounded) {
      if (this.ctx.state === "running") void this.ctx.suspend();
    } else if (!this.isMuted && this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended" && !this.isBackgrounded) {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, seconds = 3): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * seconds;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    // Pink-ish / brown-ish warm noise using Paul Kellet's refined method
    let b0 = 0,
      b1 = 0,
      b2 = 0,
      b3 = 0,
      b4 = 0,
      b5 = 0,
      b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  private initGraph(): void {
    if (this.isInitialized) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.noiseBuffer = this.createNoiseBuffer(ctx, 4);

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = this.isMuted ? 0 : 0.75;
    this.masterGain.connect(ctx.destination);

    // Continuous warm hearth rumble
    this.fireGain = ctx.createGain();
    this.fireGain.gain.value = this.ambientPreset === "wind" ? 0 : 0.32;
    this.fireGain.connect(this.masterGain);

    const rumbleSource = ctx.createBufferSource();
    rumbleSource.buffer = this.noiseBuffer;
    rumbleSource.loop = true;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = "lowpass";
    lowpass.frequency.value = 340;
    lowpass.Q.value = 0.7;

    const warmth = ctx.createBiquadFilter();
    warmth.type = "peaking";
    warmth.frequency.value = 140;
    warmth.gain.value = 5;

    rumbleSource.connect(lowpass);
    lowpass.connect(warmth);
    warmth.connect(this.fireGain);
    rumbleSource.start();

    // Subtle mid-air shimmer of the fire
    const airSource = ctx.createBufferSource();
    airSource.buffer = this.noiseBuffer;
    airSource.loop = true;

    const airFilter = ctx.createBiquadFilter();
    airFilter.type = "bandpass";
    airFilter.frequency.value = 900;
    airFilter.Q.value = 1.2;

    const airGain = ctx.createGain();
    airGain.gain.value = 0.07;

    airSource.connect(airFilter);
    airFilter.connect(airGain);
    airGain.connect(this.fireGain);
    airSource.start(0, 1.3);

    // Soft night wind through autumn trees (LFO-modulated bandpass noise)
    this.windGain = ctx.createGain();
    this.windGain.gain.value = this.ambientPreset === "hearth" ? 0 : 0.16;
    this.windGain.connect(this.masterGain);

    const windSource = ctx.createBufferSource();
    windSource.buffer = this.noiseBuffer;
    windSource.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.frequency.value = 420;
    windFilter.Q.value = 1.6;

    const windLfo = ctx.createOscillator();
    windLfo.type = "sine";
    windLfo.frequency.value = 0.11;
    const windLfoGain = ctx.createGain();
    windLfoGain.gain.value = 160;
    windLfo.connect(windLfoGain);
    windLfoGain.connect(windFilter.frequency);
    windLfo.start();

    windSource.connect(windFilter);
    windFilter.connect(this.windGain);
    windSource.start(0, 0.7);

    this.isInitialized = true;
    this.scheduleNextCrackle();
  }

  private scheduleNextCrackle(): void {
    if (this.crackleTimer !== null) {
      window.clearTimeout(this.crackleTimer);
    }
    const delay = 90 + Math.random() * 420;
    this.crackleTimer = window.setTimeout(() => {
      if (
        !this.isMuted &&
        this.ambientPreset !== "wind" &&
        this.ctx &&
        this.ctx.state === "running"
      ) {
        this.triggerCracklePop();
      }
      this.scheduleNextCrackle();
    }, delay);
  }

  private triggerCracklePop(): void {
    if (!this.ctx || !this.fireGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const offset = Math.random() * 3.0;

    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1800 + Math.random() * 2800;
    bp.Q.value = 2.5 + Math.random() * 3;

    const gain = this.ctx.createGain();
    const peak = 0.04 + Math.random() * 0.11;
    const dur = 0.015 + Math.random() * 0.045;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.fireGain);

    src.start(now, offset, dur + 0.02);
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (!muted) {
      this.initGraph();
      const ctx = this.ensureContext();
      if (ctx && this.masterGain) {
        const now = ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(0.75, now, 0.18);
      }
    } else if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0, now, 0.12);
    }
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public setAmbientPreset(preset: AmbientPreset): void {
    this.ambientPreset = preset;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.fireGain) {
      this.fireGain.gain.cancelScheduledValues(now);
      this.fireGain.gain.setTargetAtTime(
        preset === "wind" ? 0 : 0.32,
        now,
        0.25
      );
    }
    if (this.windGain) {
      this.windGain.gain.cancelScheduledValues(now);
      this.windGain.gain.setTargetAtTime(
        preset === "hearth" ? 0 : 0.16,
        now,
        0.25
      );
    }
  }

  public getAmbientPreset(): AmbientPreset {
    return this.ambientPreset;
  }

  /** Gentle dried-leaf / paper rustle when dragging */
  public playRustle(intensity = 0.5): void {
    if (this.isMuted) return;
    const nowMs = performance.now();
    if (nowMs - this.lastRustleTime < 140) return;
    this.lastRustleTime = nowMs;

    this.initGraph();
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;

    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1600 + Math.random() * 600, now);
    filter.Q.value = 1.6;

    const gain = this.ctx.createGain();
    const peak = Math.min(0.22, 0.06 + intensity * 0.12);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    src.start(now, Math.random() * 2.5, 0.22);
  }

  /** Cathartic flame whoosh and sizzle when the leaf burns */
  public playBurnWhoosh(): void {
    if (this.isMuted) return;
    this.initGraph();
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;

    const now = this.ctx.currentTime;

    // 1. Deep warm whoosh
    const whooshSrc = this.ctx.createBufferSource();
    whooshSrc.buffer = this.noiseBuffer;
    whooshSrc.loop = true;

    const whooshFilter = this.ctx.createBiquadFilter();
    whooshFilter.type = "bandpass";
    whooshFilter.frequency.setValueAtTime(160, now);
    whooshFilter.frequency.exponentialRampToValueAtTime(680, now + 0.55);
    whooshFilter.frequency.exponentialRampToValueAtTime(220, now + 2.5);
    whooshFilter.Q.value = 1.1;

    const whooshGain = this.ctx.createGain();
    whooshGain.gain.setValueAtTime(0.001, now);
    whooshGain.gain.linearRampToValueAtTime(0.55, now + 0.35);
    whooshGain.gain.exponentialRampToValueAtTime(0.001, now + 2.6);

    whooshSrc.connect(whooshFilter);
    whooshFilter.connect(whooshGain);
    whooshGain.connect(this.masterGain);
    whooshSrc.start(now, 0.2, 2.7);

    // 2. Crisp sizzle & ember hiss
    const sizzleSrc = this.ctx.createBufferSource();
    sizzleSrc.buffer = this.noiseBuffer;
    sizzleSrc.loop = true;

    const sizzleFilter = this.ctx.createBiquadFilter();
    sizzleFilter.type = "highpass";
    sizzleFilter.frequency.setValueAtTime(2400, now);

    const sizzleGain = this.ctx.createGain();
    sizzleGain.gain.setValueAtTime(0.001, now);
    sizzleGain.gain.linearRampToValueAtTime(0.24, now + 0.25);
    sizzleGain.gain.exponentialRampToValueAtTime(0.001, now + 2.3);

    sizzleSrc.connect(sizzleFilter);
    sizzleFilter.connect(sizzleGain);
    sizzleGain.connect(this.masterGain);
    sizzleSrc.start(now, 1.1, 2.4);

    // 3. Temporarily boost ambient hearth gain
    if (this.fireGain) {
      this.fireGain.gain.cancelScheduledValues(now);
      this.fireGain.gain.setValueAtTime(0.32, now);
      this.fireGain.gain.linearRampToValueAtTime(0.52, now + 0.4);
      this.fireGain.gain.linearRampToValueAtTime(0.32, now + 2.8);
    }
  }
}

export const soundEngine = new ProceduralSoundEngine();
