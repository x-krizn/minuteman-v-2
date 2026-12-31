/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Available graphics quality preset identifiers in Project Orion.
 */
export type OrionGraphicsPreset =
  | 'low'
  | 'medium'
  | 'high'
  | 'retro'
  | 'tactical'
  | 'retro_modern'
  | 'custom';

/**
 * Combat projectile, beam, arc, and particle rendering profile.
 * `'classic'` preserves the original bold high-contrast trails; `'tactical'` enables grounded
 * pixel-art munitions and narrow tapered beams; `'retro_modern'` enables crisp 1x integer-snapped
 * SNK / Neo Geo arcade pixel-art effects with stepped frames and rolling smoke explosions.
 */
export type OrionVfxProfile = 'classic' | 'tactical' | 'retro_modern';

/**
 * Cockpit overlay style selector.
 * `'mech'` is deprecated and automatically coerced to `'classic'` (the unified bottom-left stats /
 * bottom-right Skills 1–5 layout).
 */
export type OrionHudStyle = 'classic' | 'mech';

/**
 * Enemy / target health bar placement preference.
 * `'target'` renders compact overhead world bars directly above enemies;
 * `'screen_top'` pins a wider health bar at top-center while hiding the duplicate world bar on that enemy.
 */
export type OrionTargetHealthBarMode = 'target' | 'screen_top';

/**
 * Aspect-locked post-processing & lighting resolution multiplier (`1x` = `160x144`, `2x` = `320x288`, `3x` = `480x432`, `4x` = `640x576`).
 */
export type OrionEffectsScale = 1 | 2 | 3 | 4;

/**
 * Persistent graphics & post-processing settings for the Project Orion 2.5D render pipeline.
 */
export interface OrionGraphicsSettings {
  preset: OrionGraphicsPreset;
  effectsScale: OrionEffectsScale;
  lightingContrast: number;
  grittyGrainIntensity: number;
  bloomEnabled: boolean;
  bloomIntensity: number;
  dynamicLighting: boolean;
  ambientDarknessScale: number;
  weatherEnabled: boolean;
  weatherIntensityScale: number;
  liquidReflections: boolean;
  bladeTrails: boolean;
  outlinePass: boolean;
  screenShakeScale: number;
  scanlinesEnabled: boolean;
  hudResolution: 'hires' | 'pixel';
  vfxProfile: OrionVfxProfile;
  hudStyle: OrionHudStyle;
  mechHudScale: number;
  mechHudOpacity: number;
  targetHealthBarMode: OrionTargetHealthBarMode;
  hudTransparent: boolean;
  hudFlipped: boolean;
  devModeEnabled: boolean;
}

const STORAGE_KEY = 'orion_graphics_settings_v2';

/**
 * Predefined visual configurations for the five quick presets (`low`, `medium`, `high`, `retro`, `tactical`).
 * `high` defaults to the Gritty High-Contrast Classic profile; `tactical` enables grounded pixel-art
 * munition/beam VFX paired with the diegetic Mech Cockpit Visor HUD.
 */
export const ORION_GRAPHICS_PRESETS: Record<
  Exclude<OrionGraphicsPreset, 'custom'>,
  Omit<OrionGraphicsSettings, 'preset' | 'devModeEnabled'>
> = {
  low: {
    effectsScale: 1,
    lightingContrast: 1.0,
    grittyGrainIntensity: 0,
    bloomEnabled: false,
    bloomIntensity: 0,
    dynamicLighting: true,
    ambientDarknessScale: 0.85,
    weatherEnabled: false,
    weatherIntensityScale: 0,
    liquidReflections: false,
    bladeTrails: false,
    outlinePass: true,
    screenShakeScale: 0.5,
    scanlinesEnabled: false,
    hudResolution: 'hires',
    vfxProfile: 'classic',
    hudStyle: 'classic',
    mechHudScale: 1.0,
    mechHudOpacity: 0.9,
    targetHealthBarMode: 'target',
    hudTransparent: false,
    hudFlipped: false,
  },
  medium: {
    effectsScale: 2,
    lightingContrast: 1.08,
    grittyGrainIntensity: 0.65,
    bloomEnabled: true,
    bloomIntensity: 0.85,
    dynamicLighting: true,
    ambientDarknessScale: 0.96,
    weatherEnabled: true,
    weatherIntensityScale: 0.75,
    liquidReflections: true,
    bladeTrails: true,
    outlinePass: true,
    screenShakeScale: 0.85,
    scanlinesEnabled: false,
    hudResolution: 'hires',
    vfxProfile: 'classic',
    hudStyle: 'classic',
    mechHudScale: 1.0,
    mechHudOpacity: 0.9,
    targetHealthBarMode: 'target',
    hudTransparent: false,
    hudFlipped: false,
  },
  high: {
    effectsScale: 3,
    lightingContrast: 1.25,
    grittyGrainIntensity: 1.0,
    bloomEnabled: true,
    bloomIntensity: 1.15,
    dynamicLighting: true,
    ambientDarknessScale: 1.05,
    weatherEnabled: true,
    weatherIntensityScale: 1.0,
    liquidReflections: true,
    bladeTrails: true,
    outlinePass: true,
    screenShakeScale: 1.0,
    scanlinesEnabled: false,
    hudResolution: 'hires',
    vfxProfile: 'classic',
    hudStyle: 'classic',
    mechHudScale: 1.0,
    mechHudOpacity: 0.9,
    targetHealthBarMode: 'target',
    hudTransparent: false,
    hudFlipped: false,
  },
  retro: {
    effectsScale: 1,
    lightingContrast: 1.3,
    grittyGrainIntensity: 1.15,
    bloomEnabled: true,
    bloomIntensity: 1.15,
    dynamicLighting: true,
    ambientDarknessScale: 1.05,
    weatherEnabled: true,
    weatherIntensityScale: 1.0,
    liquidReflections: true,
    bladeTrails: true,
    outlinePass: true,
    screenShakeScale: 1.0,
    scanlinesEnabled: true,
    hudResolution: 'pixel',
    vfxProfile: 'classic',
    hudStyle: 'classic',
    mechHudScale: 1.0,
    mechHudOpacity: 0.9,
    targetHealthBarMode: 'target',
    hudTransparent: false,
    hudFlipped: false,
  },
  tactical: {
    effectsScale: 3,
    lightingContrast: 1.22,
    grittyGrainIntensity: 0.65,
    bloomEnabled: true,
    bloomIntensity: 0.55,
    dynamicLighting: true,
    ambientDarknessScale: 0.96,
    weatherEnabled: true,
    weatherIntensityScale: 0.9,
    liquidReflections: true,
    bladeTrails: true,
    outlinePass: true,
    screenShakeScale: 0.8,
    scanlinesEnabled: false,
    hudResolution: 'hires',
    vfxProfile: 'tactical',
    hudStyle: 'classic',
    mechHudScale: 1.0,
    mechHudOpacity: 0.9,
    targetHealthBarMode: 'target',
    hudTransparent: false,
    hudFlipped: false,
  },
  retro_modern: {
    effectsScale: 3,
    lightingContrast: 1.24,
    grittyGrainIntensity: 0.55,
    bloomEnabled: true,
    bloomIntensity: 0.62,
    dynamicLighting: true,
    ambientDarknessScale: 0.94,
    weatherEnabled: true,
    weatherIntensityScale: 0.95,
    liquidReflections: true,
    bladeTrails: true,
    outlinePass: true,
    screenShakeScale: 0.95,
    scanlinesEnabled: false,
    hudResolution: 'hires',
    vfxProfile: 'retro_modern',
    hudStyle: 'classic',
    mechHudScale: 1.0,
    mechHudOpacity: 0.9,
    targetHealthBarMode: 'target',
    hudTransparent: false,
    hudFlipped: false,
  },
};

/**
 * Default graphics configuration (`high` Gritty preset with `devModeEnabled: false`).
 */
export const DEFAULT_ORION_GRAPHICS_SETTINGS: OrionGraphicsSettings = {
  preset: 'high',
  ...ORION_GRAPHICS_PRESETS.high,
  devModeEnabled: false,
};

function sanitizeEffectsScale(val: unknown, fallback: OrionEffectsScale): OrionEffectsScale {
  if (val === 1 || val === 2 || val === 3 || val === 4) {
    return val;
  }
  return fallback;
}

function sanitizeSettings(raw: Partial<OrionGraphicsSettings>): OrionGraphicsSettings {
  const preset: OrionGraphicsPreset =
    raw.preset === 'low' ||
    raw.preset === 'medium' ||
    raw.preset === 'high' ||
    raw.preset === 'retro' ||
    raw.preset === 'tactical' ||
    raw.preset === 'retro_modern' ||
    raw.preset === 'custom'
      ? raw.preset
      : 'high';

  return {
    preset,
    effectsScale: sanitizeEffectsScale(
      raw.effectsScale,
      DEFAULT_ORION_GRAPHICS_SETTINGS.effectsScale
    ),
    lightingContrast:
      typeof raw.lightingContrast === 'number'
        ? Math.max(0.5, Math.min(1.5, Number(raw.lightingContrast.toFixed(2))))
        : DEFAULT_ORION_GRAPHICS_SETTINGS.lightingContrast,
    grittyGrainIntensity:
      typeof raw.grittyGrainIntensity === 'number'
        ? Math.max(0, Math.min(1.5, Number(raw.grittyGrainIntensity.toFixed(2))))
        : DEFAULT_ORION_GRAPHICS_SETTINGS.grittyGrainIntensity,
    bloomEnabled:
      typeof raw.bloomEnabled === 'boolean'
        ? raw.bloomEnabled
        : DEFAULT_ORION_GRAPHICS_SETTINGS.bloomEnabled,
    bloomIntensity:
      typeof raw.bloomIntensity === 'number'
        ? Math.max(0, Math.min(1.5, Number(raw.bloomIntensity.toFixed(2))))
        : DEFAULT_ORION_GRAPHICS_SETTINGS.bloomIntensity,
    dynamicLighting:
      typeof raw.dynamicLighting === 'boolean'
        ? raw.dynamicLighting
        : DEFAULT_ORION_GRAPHICS_SETTINGS.dynamicLighting,
    ambientDarknessScale:
      typeof raw.ambientDarknessScale === 'number'
        ? Math.max(0.3, Math.min(1.2, Number(raw.ambientDarknessScale.toFixed(2))))
        : DEFAULT_ORION_GRAPHICS_SETTINGS.ambientDarknessScale,
    weatherEnabled:
      typeof raw.weatherEnabled === 'boolean'
        ? raw.weatherEnabled
        : DEFAULT_ORION_GRAPHICS_SETTINGS.weatherEnabled,
    weatherIntensityScale:
      typeof raw.weatherIntensityScale === 'number'
        ? Math.max(0, Math.min(1.5, Number(raw.weatherIntensityScale.toFixed(2))))
        : DEFAULT_ORION_GRAPHICS_SETTINGS.weatherIntensityScale,
    liquidReflections:
      typeof raw.liquidReflections === 'boolean'
        ? raw.liquidReflections
        : DEFAULT_ORION_GRAPHICS_SETTINGS.liquidReflections,
    bladeTrails:
      typeof raw.bladeTrails === 'boolean'
        ? raw.bladeTrails
        : DEFAULT_ORION_GRAPHICS_SETTINGS.bladeTrails,
    outlinePass:
      typeof raw.outlinePass === 'boolean'
        ? raw.outlinePass
        : DEFAULT_ORION_GRAPHICS_SETTINGS.outlinePass,
    screenShakeScale:
      typeof raw.screenShakeScale === 'number'
        ? Math.max(0, Math.min(1.5, Number(raw.screenShakeScale.toFixed(2))))
        : DEFAULT_ORION_GRAPHICS_SETTINGS.screenShakeScale,
    scanlinesEnabled:
      typeof raw.scanlinesEnabled === 'boolean'
        ? raw.scanlinesEnabled
        : DEFAULT_ORION_GRAPHICS_SETTINGS.scanlinesEnabled,
    hudResolution: raw.hudResolution === 'pixel' ? 'pixel' : 'hires',
    vfxProfile:
      raw.vfxProfile === 'tactical' || raw.vfxProfile === 'retro_modern'
        ? raw.vfxProfile
        : 'classic',
    hudStyle: 'classic',
    mechHudScale:
      typeof raw.mechHudScale === 'number' && Number.isFinite(raw.mechHudScale)
        ? Math.max(0.6, Math.min(1.6, Number(raw.mechHudScale.toFixed(2))))
        : DEFAULT_ORION_GRAPHICS_SETTINGS.mechHudScale,
    mechHudOpacity:
      typeof raw.mechHudOpacity === 'number' && Number.isFinite(raw.mechHudOpacity)
        ? Math.max(0.2, Math.min(1.0, Number(raw.mechHudOpacity.toFixed(2))))
        : DEFAULT_ORION_GRAPHICS_SETTINGS.mechHudOpacity,
    targetHealthBarMode:
      raw.targetHealthBarMode === 'screen_top' ? 'screen_top' : 'target',
    hudTransparent:
      typeof raw.hudTransparent === 'boolean'
        ? raw.hudTransparent
        : DEFAULT_ORION_GRAPHICS_SETTINGS.hudTransparent,
    hudFlipped:
      typeof raw.hudFlipped === 'boolean'
        ? raw.hudFlipped
        : DEFAULT_ORION_GRAPHICS_SETTINGS.hudFlipped,
    devModeEnabled:
      typeof raw.devModeEnabled === 'boolean'
        ? raw.devModeEnabled
        : DEFAULT_ORION_GRAPHICS_SETTINGS.devModeEnabled,
  };
}

/**
 * Public sanitization helper for persisted or partial `OrionGraphicsSettings` payloads.
 */
export function sanitizeOrionGraphicsSettings(
  raw: Partial<OrionGraphicsSettings>
): OrionGraphicsSettings {
  return sanitizeSettings(raw);
}

function loadStoredGraphicsSettings(): OrionGraphicsSettings {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { ...DEFAULT_ORION_GRAPHICS_SETTINGS };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_ORION_GRAPHICS_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<OrionGraphicsSettings>;
    return sanitizeSettings(parsed);
  } catch {
    return { ...DEFAULT_ORION_GRAPHICS_SETTINGS };
  }
}

let activeGraphicsSettings: OrionGraphicsSettings = loadStoredGraphicsSettings();
/** Active graphics-setting subscribers; entries are evicted when their `subscribeOrionGraphicsSettings` cleanup callback runs on unmount. */
const listeners: Set<(settings: OrionGraphicsSettings) => void> = new Set();

function persistAndNotify(): void {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(activeGraphicsSettings));
    } catch {
      // Ignore storage quota errors
    }
  }
  listeners.forEach((fn) => {
    try {
      fn(activeGraphicsSettings);
    } catch {
      // Ignore subscriber errors
    }
  });
}

/**
 * Returns the current active `OrionGraphicsSettings` snapshot for the 60fps render pipeline.
 */
export function getOrionGraphicsSettings(): OrionGraphicsSettings {
  return activeGraphicsSettings;
}

/**
 * Subscribes to updates on `OrionGraphicsSettings`.
 */
export function subscribeOrionGraphicsSettings(
  listener: (settings: OrionGraphicsSettings) => void
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Applies one of the four named quality presets (`low`, `medium`, `high`, `retro`), preserving `devModeEnabled`.
 */
export function applyOrionGraphicsPreset(
  preset: Exclude<OrionGraphicsPreset, 'custom'>
): OrionGraphicsSettings {
  const template = ORION_GRAPHICS_PRESETS[preset];
  activeGraphicsSettings = sanitizeSettings({
    preset,
    ...template,
    targetHealthBarMode: activeGraphicsSettings.targetHealthBarMode,
    hudTransparent: activeGraphicsSettings.hudTransparent,
    hudFlipped: activeGraphicsSettings.hudFlipped,
    devModeEnabled: activeGraphicsSettings.devModeEnabled,
  });
  persistAndNotify();
  return activeGraphicsSettings;
}

/**
 * Updates one or more individual graphics properties and marks the active profile as `'custom'`
 * unless `patch.preset` is explicitly provided or only `devModeEnabled` is updated.
 */
export function updateOrionGraphicsSettings(
  patch: Partial<OrionGraphicsSettings>
): OrionGraphicsSettings {
  const patchKeys = Object.keys(patch);
  const preservesPreset =
    patchKeys.length > 0 &&
    patchKeys.every(
      (k) =>
        k === 'devModeEnabled' ||
        k === 'mechHudScale' ||
        k === 'mechHudOpacity' ||
        k === 'targetHealthBarMode' ||
        k === 'hudTransparent' ||
        k === 'hudFlipped'
    );
  const nextPreset: OrionGraphicsPreset =
    patch.preset ?? (preservesPreset ? activeGraphicsSettings.preset : 'custom');
  activeGraphicsSettings = sanitizeSettings({
    ...activeGraphicsSettings,
    ...patch,
    preset: nextPreset,
  });
  persistAndNotify();
  return activeGraphicsSettings;
}

/**
 * Toggles the Developer Mode telemetry flag (`devModeEnabled`) and persists it to `localStorage`.
 */
export function toggleOrionDevMode(): boolean {
  const nextVal = !activeGraphicsSettings.devModeEnabled;
  updateOrionGraphicsSettings({ devModeEnabled: nextVal });
  return nextVal;
}

/**
 * Formats a world, area, room, or landmark title for player-facing UI vs. Developer Mode.
 * When `devMode` is `false`, strips internal module codes (`M00`, `M01`, `u00`), engine prefixes
 * (`Set-Path`), and coordinate brackets (`[x,y]`).
 */
export function formatOrionLoreLabel(
  rawLabel: string | undefined,
  devMode: boolean = activeGraphicsSettings.devModeEnabled
): string {
  if (!rawLabel) return '';
  if (devMode) return rawLabel;
  return rawLabel
    .replace(/\bu00\s+/gi, '')
    .replace(/\bM00\s+The\s+Bog\b/gi, 'The Sunken Bog')
    .replace(/\bM00\s+Unified\s+Bog\s+Spine\b/gi, 'Sunken Bog Causeway')
    .replace(/\bM00\s+/gi, '')
    .replace(/\bM01\s+/gi, '')
    .replace(/\bSet-Path\s+Causeway\b/gi, 'Ancient Causeway')
    .replace(/\bAbyssal\s+Fog\s+Loop\s+Dungeon\b/gi, 'Sunken Ruin Sanctum')
    .replace(/\s*\[[-0-9,\s]+\]/g, '')
    .replace(/\s*\([-0-9]+,\s*[-0-9]+\)/g, '')
    .trim();
}

/**
 * Resets all graphics settings back to the factory `high` preset.
 */
export function resetOrionGraphicsSettings(): OrionGraphicsSettings {
  return applyOrionGraphicsPreset('high');
}
