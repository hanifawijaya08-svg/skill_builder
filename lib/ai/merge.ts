import type { AiVariantPatch, SkillConfig } from "../types";
import { DEFAULT_AUTH_UI, DEFAULT_COMPONENTS, DEFAULT_LAYOUT, DEFAULT_RESPONSIVE, MOTION_PRESETS } from "../visual-defaults";

export function mergeVariantPatch(current: SkillConfig, patch: AiVariantPatch): SkillConfig {
  const next: SkillConfig = structuredClone(current);
  if (patch.designDna) {
    next.designDna = {
      ...next.designDna,
      ...patch.designDna,
      colors: { ...next.designDna.colors, ...(patch.designDna.colors ?? {}) },
      typography: { ...next.designDna.typography, ...(patch.designDna.typography ?? {}) },
      spacing: { ...next.designDna.spacing, ...(patch.designDna.spacing ?? {}) },
      radius: { ...next.designDna.radius, ...(patch.designDna.radius ?? {}) },
      shadow: { ...next.designDna.shadow, ...(patch.designDna.shadow ?? {}) },
    };
  }
  if (patch.layout) {
    next.layout = { ...DEFAULT_LAYOUT, ...(next.layout ?? {}), ...patch.layout };
  }
  if (patch.components) {
    const baseCmp = { ...DEFAULT_COMPONENTS, ...(next.components ?? {}) };
    next.components = {
      ...baseCmp,
      ...patch.components,
      states: { ...baseCmp.states, ...(patch.components.states ?? {}) },
    };
  }
  if (patch.responsive) {
    const baseResp = { ...DEFAULT_RESPONSIVE, ...(next.responsive ?? {}) };
    next.responsive = {
      ...baseResp,
      ...patch.responsive,
      breakpoints: { ...baseResp.breakpoints, ...(patch.responsive.breakpoints ?? {}) },
    };
  }
  if (patch.authUi) {
    next.authUi = { ...DEFAULT_AUTH_UI, ...(next.authUi ?? {}), ...patch.authUi };
  }
  if (patch.motion) {
    next.motion = { ...MOTION_PRESETS.subtle, ...(next.motion ?? {}), ...patch.motion };
  }
  return next;
}
