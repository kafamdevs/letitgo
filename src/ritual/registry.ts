import { RitualModeDefinition, RitualModeId } from "./types";
import { leafFireMode } from "./modes/leafFireMode";

const RITUAL_MODE_REGISTRY: Partial<Record<RitualModeId, RitualModeDefinition>> = {
  "leaf-fire": leafFireMode,
};

export function getRitualMode(id: RitualModeId = "leaf-fire"): RitualModeDefinition {
  return RITUAL_MODE_REGISTRY[id] ?? leafFireMode;
}

export function getAvailableRitualModes(): RitualModeDefinition[] {
  return Object.values(RITUAL_MODE_REGISTRY).filter(
    (mode): mode is RitualModeDefinition => Boolean(mode)
  );
}
