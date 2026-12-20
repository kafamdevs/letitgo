export type RitualModeId = "leaf-fire" | "water-lantern" | "wind-sky" | "zen-sand";

export type InputMode = "type" | "whisper" | "brush";

export type RitualPhase = "writing" | "dragging" | "burning" | "resetting";

export interface NormalizedRect {
  /** Left offset as a percentage (0-100) of the surface container */
  leftPct: number;
  /** Top offset as a percentage (0-100) of the surface container */
  topPct: number;
  /** Width as a percentage (0-100) of the surface container */
  widthPct: number;
  /** Height as a percentage (0-100) of the surface container */
  heightPct: number;
}

export interface InkPaletteOption {
  id: string;
  label: string;
  color: string;
  isLight: boolean;
}

export interface WritingSurfaceConfig {
  /** Safe inner rectangular bounds strictly inside the organic shape */
  safeBounds: NormalizedRect;
  /** Optional CSS clip-path for extra organic containment */
  textClipPath?: string;
  /** Default ink color used for both text and brush strokes */
  inkColor: string;
  /** Curated ink palette choices */
  inkPalette: InkPaletteOption[];
  /** Default character limit */
  maxCharacters: number;
  /** Font size bounds in px */
  fontSize: {
    min: number;
    max: number;
    default: number;
  };
  /** Subtle placeholder prompt */
  placeholder: string;
}

export interface BoundaryMask {
  /** ViewBox dimensions for vector coordinates */
  viewBoxWidth: number;
  viewBoxHeight: number;
  /** Traces the exact outer boundary onto a 2D canvas context scaled to width x height */
  traceCanvasPath: (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number
  ) => void;
  /** SVG path string for the outer boundary */
  svgPath: string;
}

export interface ReleasePhysicsConfig {
  /** Duration of the full release/burn animation in milliseconds */
  durationMs: number;
  /** Primary glow color during release */
  emberColor: string;
  /** Secondary bright core color */
  coreColor: string;
  /** Char/ash color */
  charColor: string;
  /** Verb shown on the accessible fallback button */
  releaseActionLabel: string;
}

export interface RitualModeDefinition {
  id: RitualModeId;
  name: string;
  description: string;
  writingSurface: WritingSurfaceConfig;
  boundaryMask: BoundaryMask;
  releasePhysics: ReleasePhysicsConfig;
}
