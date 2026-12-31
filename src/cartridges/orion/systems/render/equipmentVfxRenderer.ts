/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { getWeaponDefinition } from '../../database/equipment';
import { classifyWeaponCombatArchetype } from '../../database/equipment/weapons/builder';
import { DIR_VECTORS, PERFECT_BLOCK_WINDOW_SEC, Z_SCALE } from '../../constants';
import { INERTIA_CONSTANTS } from '../inertiaSystem';
import { OrionState } from '../../types';
import {
  getOrionGraphicsSettings,
  OrionVfxProfile,
} from '../graphicsSettingsStore';
import { getEnemyDefinition } from '../../database/enemies';
import { inferVfxWeaponCategory } from './tacticalVfxRenderer';

// ─── EQUIPMENT VFX TYPES & PURE RESOLVERS ────────────────────────────────────

export type EquipmentLoadTier = 'light' | 'medium' | 'heavy';

export type BoosterModSignature =
  | 'default'
  | 'phase_thruster'
  | 'inertial_gyro'
  | 'carnelian_hauler'
  | 'pnsy_roughrider'
  | 'vx_slipstream';

export type ShieldVisualClass = 'buckler' | 'heater' | 'tower' | 'energy';

export type BowVisualClass = 'shortbow' | 'longbow' | 'heavy_bow';

export interface BoosterVfxProfile {
  loadTier: EquipmentLoadTier;
  modSignature: BoosterModSignature;
  plumeLengthPx: number;
  plumeHalfWidthPx: number;
  coreColor: string;
  midColor: string;
  outerColor: string;
  smokeColor: string;
  sparkColor: string;
  smokeCount: number;
  sparkCount: number;
  twinNozzle: boolean;
  hasEchoStreaks: boolean;
  hasGyroTicks: boolean;
  hasSlipstreamRibbon: boolean;
  lightRadius: number;
  lightColor: string;
  lightIntensity: number;
}

export interface ShieldVfxProfile {
  visualClass: ShieldVisualClass;
  arcHalfAngle: number;
  radiusPx: number;
  strokeWidthPx: number;
  primaryColor: string;
  highlightColor: string;
  segments: number;
  hasRivets: boolean;
  isOverloaded: boolean;
}

export interface EquipmentLightPop {
  x: number;
  y: number;
  radius: number;
  color: string;
  intensity: number;
}

/**
 * Resolves the mech's visual load tier (`light` | `medium` | `heavy`) from computed load penalties.
 */
export function resolveEquipmentLoadTier(state: Pick<OrionState, 'gates'>): EquipmentLoadTier {
  const bracket = state.gates?.loadPenalty?.loadBracket;
  if (bracket === 'light') return 'light';
  if (bracket === 'heavy' || bracket === 'overloaded') return 'heavy';
  return 'medium';
}

/**
 * Resolves the installed mobility mod signature from `equipmentSlots.installedMods.mobility`.
 */
export function resolveBoosterModSignature(
  mobilityModId?: string | null
): BoosterModSignature {
  switch (mobilityModId) {
    case 'mod_phase_thruster':
      return 'phase_thruster';
    case 'mod_inertial_gyro_telemetry':
      return 'inertial_gyro';
    case 'mod_mobility_crafted_carnelian_rig':
      return 'carnelian_hauler';
    case 'mod_mobility_looted_pnsy_roughrider':
      return 'pnsy_roughrider';
    case 'mod_mobility_looted_vx_slipstream':
      return 'vx_slipstream';
    default:
      return 'default';
  }
}

/**
 * Resolves the full booster exhaust VFX signature from active load class, installed mobility mod,
 * stealth state, and graphics VFX profile (`classic` | `tactical` | `retro_modern`).
 */
export function resolveBoosterVfxProfile(
  state: Pick<
    OrionState,
    | 'gates'
    | 'equipmentSlots'
    | 'isContinuousBoosting'
    | 'isBoosterDashing'
    | 'darkMatterConcealmentTimer'
    | 'skillActiveTimers'
  >,
  vfxProfile: OrionVfxProfile = 'classic'
): BoosterVfxProfile {
  const loadTier = resolveEquipmentLoadTier(state);
  const modSignature = resolveBoosterModSignature(
    state.equipmentSlots?.installedMods?.mobility
  );
  const isContinuous = Boolean(state.isContinuousBoosting);
  const isDarkStealth = (state.darkMatterConcealmentTimer || 0) > 0;
  const isCloaked = isDarkStealth || (state.skillActiveTimers?.['util_cloak'] || 0) > 0;

  // 1. Base geometry strictly driven by weight tier: light minimal, medium clean jet, heavy industrial
  let plumeLengthPx = isContinuous ? 10.5 : 8.5;
  let plumeHalfWidthPx = isContinuous ? 2.4 : 2.0;
  let smokeCount = 1;
  let sparkCount = 1;
  let twinNozzle = true;

  if (loadTier === 'light') {
    plumeLengthPx = isContinuous ? 7.2 : 6.0;
    plumeHalfWidthPx = isContinuous ? 1.4 : 1.15;
    smokeCount = 0;
    sparkCount = 1;
    twinNozzle = false;
  } else if (loadTier === 'heavy') {
    plumeLengthPx = isContinuous ? 13.5 : 11.2;
    plumeHalfWidthPx = isContinuous ? 3.4 : 2.9;
    smokeCount = 3;
    sparkCount = 3;
    twinNozzle = true;
  }

  // 2. Base palette by VFX style
  let coreColor = vfxProfile === 'retro_modern' ? '#fff7d6' : '#f0f9ff';
  let midColor =
    vfxProfile === 'retro_modern'
      ? '#f97316'
      : vfxProfile === 'tactical'
        ? '#7dd3fc'
        : '#38bdf8';
  let outerColor =
    vfxProfile === 'retro_modern'
      ? '#c2410c'
      : vfxProfile === 'tactical'
        ? '#475569'
        : '#0284c7';
  let smokeColor = vfxProfile === 'retro_modern' ? '#44403c' : '#64748b';
  let sparkColor = vfxProfile === 'retro_modern' ? '#fde047' : '#e0f2fe';
  let hasEchoStreaks = false;
  let hasGyroTicks = false;
  let hasSlipstreamRibbon = false;
  let lightRadius = loadTier === 'light' ? 11 : loadTier === 'heavy' ? 20 : 15;
  let lightIntensity = loadTier === 'light' ? 0.1 : loadTier === 'heavy' ? 0.2 : 0.15;

  // Heavy default gets industrial soot & orange furnace warmth
  if (loadTier === 'heavy' && modSignature === 'default') {
    coreColor = '#fff7d6';
    midColor = '#f97316';
    outerColor = '#9a3412';
    smokeColor = '#44403c';
    sparkColor = '#fde047';
  }

  // 3. Installed mobility mod signatures
  switch (modSignature) {
    case 'phase_thruster':
      coreColor = '#fdf4ff';
      midColor = '#c084fc';
      outerColor = '#6b21a8';
      smokeColor = '#3b0764';
      sparkColor = '#f5d0fe';
      hasEchoStreaks = true;
      plumeLengthPx += 1.6;
      break;
    case 'inertial_gyro':
      coreColor = '#fefce8';
      midColor = '#fbbf24';
      outerColor = '#78350f';
      smokeColor = '#57534e';
      sparkColor = '#fef08a';
      hasGyroTicks = true;
      twinNozzle = true;
      smokeCount = Math.max(0, smokeCount - 1);
      break;
    case 'carnelian_hauler':
      coreColor = '#fff7d6';
      midColor = '#ea580c';
      outerColor = '#7c2d12';
      smokeColor = '#292524';
      sparkColor = '#fbbf24';
      plumeHalfWidthPx += 0.6;
      plumeLengthPx += 1.4;
      smokeCount = Math.max(3, smokeCount + 1);
      sparkCount = Math.max(3, sparkCount + 1);
      twinNozzle = true;
      lightRadius = Math.max(lightRadius, 22);
      break;
    case 'pnsy_roughrider':
      coreColor = '#fef3c7';
      midColor = '#d97706';
      outerColor = '#78350f';
      smokeColor = '#57534e';
      sparkColor = '#fde047';
      smokeCount = Math.max(2, smokeCount);
      sparkCount = Math.max(2, sparkCount);
      plumeLengthPx += 1.0;
      break;
    case 'vx_slipstream':
      coreColor = '#f8fafc';
      midColor = '#67e8f9';
      outerColor = '#0e7490';
      smokeColor = '#334155';
      sparkColor = '#cffafe';
      hasSlipstreamRibbon = true;
      plumeLengthPx += 2.2;
      plumeHalfWidthPx = Math.max(1.0, plumeHalfWidthPx * 0.68);
      smokeCount = 0;
      twinNozzle = false;
      break;
    default:
      break;
  }

  // 4. Stealth damping keeps boosted silhouettes readable without giving away a bright flare
  if (isCloaked) {
    coreColor = isDarkStealth ? '#f5d0fe' : '#e0f2fe';
    midColor = isDarkStealth ? '#a855f7' : '#38bdf8';
    outerColor = isDarkStealth ? '#4c1d95' : '#0369a1';
    smokeColor = isDarkStealth ? '#2e1065' : '#0c4a6e';
    sparkColor = isDarkStealth ? '#e9d5ff' : '#bae6fd';
    lightRadius = Math.min(lightRadius, 10);
    lightIntensity *= 0.45;
  }

  if (vfxProfile === 'tactical') {
    lightRadius = Math.min(lightRadius, 14);
    lightIntensity *= 0.78;
  }

  return {
    loadTier,
    modSignature,
    plumeLengthPx,
    plumeHalfWidthPx,
    coreColor,
    midColor,
    outerColor,
    smokeColor,
    sparkColor,
    smokeCount,
    sparkCount,
    twinNozzle,
    hasEchoStreaks,
    hasGyroTicks,
    hasSlipstreamRibbon,
    lightRadius,
    lightColor: midColor,
    lightIntensity,
  };
}

/**
 * Classifies an equipped shield ID (or enemy energy shield mode) into its distinct barrier silhouette.
 */
export function resolveShieldVisualClass(opts: {
  weaponId?: string | null;
  isEnergyShield?: boolean;
}): ShieldVisualClass {
  if (opts.isEnergyShield) return 'energy';
  const wid = (opts.weaponId || '').toLowerCase();
  if (wid) {
    const def = getWeaponDefinition(wid);
    const arch = classifyWeaponCombatArchetype(def, wid);
    if (arch.isTowerOrHeavyShield) return 'tower';
    if (arch.isBucklerOrDiscShield) return 'buckler';
    if (arch.isShield) return 'heater';
  }
  if (/(tower|scutum|rhom|pavise|bulwark)/.test(wid)) return 'tower';
  if (/(buckler|disc|mote)/.test(wid)) return 'buckler';
  return 'heater';
}

/**
 * Resolves barrier arc geometry and palette by shield visual class and perfect-block state.
 */
export function resolveShieldVfxProfile(opts: {
  visualClass: ShieldVisualClass;
  isPerfectWindow?: boolean;
  isOverloaded?: boolean;
  isTall?: boolean;
  vfxProfile?: OrionVfxProfile;
}): ShieldVfxProfile {
  const { visualClass, isPerfectWindow = false, isOverloaded = false, isTall = false } = opts;
  const vfxProfile = opts.vfxProfile || 'classic';
  const sizeBump = isTall ? 3 : 0;

  switch (visualClass) {
    case 'buckler':
      return {
        visualClass,
        arcHalfAngle: 0.72,
        radiusPx: 9.5 + sizeBump,
        strokeWidthPx: vfxProfile === 'tactical' ? 1.15 : 1.5,
        primaryColor: isPerfectWindow
          ? '#fde047'
          : vfxProfile === 'retro_modern'
            ? '#cbd5e1'
            : '#93c5fd',
        highlightColor: isPerfectWindow ? '#fff7d6' : '#f8fafc',
        segments: 1,
        hasRivets: false,
        isOverloaded,
      };
    case 'tower':
      return {
        visualClass,
        arcHalfAngle: 1.24,
        radiusPx: 11.5 + sizeBump,
        strokeWidthPx: vfxProfile === 'tactical' ? 1.55 : 2.1,
        primaryColor: isPerfectWindow
          ? '#fbbf24'
          : vfxProfile === 'retro_modern'
            ? '#94a3b8'
            : '#cbd5e1',
        highlightColor: isPerfectWindow ? '#fff7d6' : '#e2e8f0',
        segments: 3,
        hasRivets: true,
        isOverloaded,
      };
    case 'energy':
      return {
        visualClass,
        arcHalfAngle: 1.05,
        radiusPx: 11.2 + sizeBump,
        strokeWidthPx: vfxProfile === 'tactical' ? 1.2 : 1.6,
        primaryColor: isOverloaded
          ? '#ef4444'
          : isPerfectWindow
            ? '#e0f2fe'
            : '#38bdf8',
        highlightColor: isOverloaded ? '#fca5a5' : '#cffafe',
        segments: 4,
        hasRivets: false,
        isOverloaded,
      };
    case 'heater':
    default:
      return {
        visualClass: 'heater',
        arcHalfAngle: 0.96,
        radiusPx: 10.5 + sizeBump,
        strokeWidthPx: vfxProfile === 'tactical' ? 1.3 : 1.75,
        primaryColor: isPerfectWindow
          ? '#38bdf8'
          : vfxProfile === 'retro_modern'
            ? '#b4b8c4'
            : '#93c5fd',
        highlightColor: isPerfectWindow ? '#f8fafc' : '#dbeafe',
        segments: 2,
        hasRivets: vfxProfile !== 'tactical',
        isOverloaded,
      };
  }
}

/**
 * Classifies an equipped bow ID into its draw-tension visual weight class.
 */
export function resolveBowVisualClass(weaponId?: string | null): BowVisualClass {
  const wid = (weaponId || '').toLowerCase();
  if (/(arbalest|heavy|greatbow|siege|ballista)/.test(wid)) return 'heavy_bow';
  if (/(short|recurve|hunter|scout|composite)/.test(wid)) return 'shortbow';
  return 'longbow';
}

/**
 * Computes restrained floor/body light emitters for active booster exhaust and block/bow flares
 * so `effectsRenderer.ts` illuminates surroundings consistently across VFX styles.
 */
export function resolveEquipmentLightPops(
  state: OrionState,
  vfxProfile: OrionVfxProfile
): EquipmentLightPop[] {
  const pops: EquipmentLightPop[] = [];
  if (state.isFallingIntoPit) return pops;
  const py = state.y - state.z * Z_SCALE;

  if (state.isBoosterDashing || state.isContinuousBoosting) {
    const bp = resolveBoosterVfxProfile(state, vfxProfile);
    const dx = state.boosterDirX || 0;
    const dy = state.boosterDirY || 0;
    const len = Math.hypot(dx, dy) || 1;
    const nx = dx / len;
    const ny = dy / len;
    pops.push({
      x: state.x - nx * 8,
      y: py - 7 - ny * 6,
      radius: bp.lightRadius,
      color: bp.lightColor,
      intensity: bp.lightIntensity,
    });
  }

  if (state.isHoldingBlock && (state.blockHoldTimer || 0) <= PERFECT_BLOCK_WINDOW_SEC) {
    const shieldProfile = resolveShieldVfxProfile({
      visualClass: resolvePlayerShieldVisualClass(state),
      isPerfectWindow: true,
      vfxProfile,
    });
    const dirInfo = DIR_VECTORS[state.dir] || DIR_VECTORS.S;
    const ang = Math.atan2(dirInfo.dy, dirInfo.dx);
    pops.push({
      x: state.x + Math.cos(ang) * 9,
      y: py - 8 + Math.sin(ang) * 7,
      radius: vfxProfile === 'tactical' ? 11 : 14,
      color: shieldProfile.primaryColor,
      intensity: vfxProfile === 'tactical' ? 0.1 : 0.14,
    });
  }

  if (state.isChargingBow) {
    const maxCharge = Math.max(0.25, state.bowMaxChargeSec || 0.78);
    const ratio = Math.max(0, Math.min(1, (state.bowChargeTimer || 0) / maxCharge));
    if (ratio >= 0.9) {
      const dirInfo = DIR_VECTORS[state.dir] || DIR_VECTORS.S;
      const ang = Math.atan2(dirInfo.dy, dirInfo.dx);
      pops.push({
        x: state.x + Math.cos(ang) * 8,
        y: py - 8 + Math.sin(ang) * 6,
        radius: 10,
        color: '#fde047',
        intensity: 0.14,
      });
    }
  }

  return pops;
}

// ─── INTERNAL HELPERS ────────────────────────────────────────────────────────

function resolvePlayerActiveWeaponId(state: OrionState): string | undefined {
  const slot =
    state.activeWeaponIndex === 1 ? state.equipmentSlots?.slot2 : state.equipmentSlots?.slot1;
  return slot || state.equipmentSlots?.slot1 || state.equippedWeapons?.[state.activeWeaponIndex] || state.equippedWeapons?.[0];
}

function resolvePlayerShieldVisualClass(state: OrionState): ShieldVisualClass {
  const s1 = state.equipmentSlots?.slot1;
  const s2 = state.equipmentSlots?.slot2;
  const active = resolvePlayerActiveWeaponId(state);
  const candidates = [active, s2, s1].filter(Boolean) as string[];
  for (const wid of candidates) {
    const def = getWeaponDefinition(wid);
    const arch = classifyWeaponCombatArchetype(def, wid);
    if (arch.isShield) {
      return resolveShieldVisualClass({ weaponId: wid });
    }
  }
  const hasEnergyShield =
    (state.shields?.mode === 'advanced_energy' || state.shields?.type === 'energy') &&
    (state.shields?.capacity ?? 0) > 0;
  return resolveShieldVisualClass({
    weaponId: active,
    isEnergyShield: hasEnergyShield,
  });
}

function plotPx(g: CanvasRenderingContext2D, x: number, y: number, color: string): void {
  g.fillStyle = color;
  g.fillRect(Math.round(x), Math.round(y), 1, 1);
}

function plotStar4(
  g: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  arm: number,
  coreColor: string,
  armColor: string,
  isPixel: boolean
): void {
  if (isPixel) {
    const rx = Math.round(cx);
    const ry = Math.round(cy);
    const a = Math.max(1, Math.round(arm));
    for (let i = -a; i <= a; i++) {
      if (i === 0) continue;
      plotPx(g, rx + i, ry, Math.abs(i) === 1 ? coreColor : armColor);
      plotPx(g, rx, ry + i, Math.abs(i) === 1 ? coreColor : armColor);
    }
    plotPx(g, rx, ry, coreColor);
    return;
  }
  g.save();
  g.strokeStyle = armColor;
  g.lineWidth = 0.85;
  g.beginPath();
  g.moveTo(cx - arm, cy);
  g.lineTo(cx + arm, cy);
  g.moveTo(cx, cy - arm);
  g.lineTo(cx, cy + arm);
  g.stroke();
  g.fillStyle = coreColor;
  g.fillRect(cx - 0.6, cy - 0.6, 1.2, 1.2);
  g.restore();
}

function plotSmokePuffPixel(
  g: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
  rimColor: string
): void {
  const r = Math.max(1, Math.round(radius));
  const rx = Math.round(cx);
  const ry = Math.round(cy);
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const d2 = dx * dx + dy * dy;
      if (d2 > r * r + 0.35) continue;
      const isEdge = d2 >= (r - 0.85) * (r - 0.85);
      if (isEdge && (Math.abs(dx + dy) & 1) === 1) continue;
      plotPx(g, rx + dx, ry + dy, dy < 0 && dx < 0 ? rimColor : color);
    }
  }
}

// ─── INDIVIDUAL PASS B EQUIPMENT & STATUS RENDERERS ──────────────────────────

function drawBoosterPlume(
  g: CanvasRenderingContext2D,
  state: OrionState,
  py: number,
  vfxProfile: OrionVfxProfile
): void {
  if (!state.isBoosterDashing && !state.isContinuousBoosting) return;

  const bp = resolveBoosterVfxProfile(state, vfxProfile);
  const dx = state.boosterDirX || 0;
  const dy = state.boosterDirY || 0;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dx / len; // exhaust direction X
  const ny = -dy / len; // exhaust direction Y
  const px = -ny; // perpendicular X
  const pyPerp = nx; // perpendicular Y

  // Nozzle anchor sits behind the mech's back/torso instead of floating under feet
  const anchorX = state.x + nx * 4.5;
  const anchorY = py - 7.5 + ny * 3.5;

  // Stepped flicker cadence for retro_modern, crisp oscillation for tactical, smooth for classic
  const t = state.t || 0;
  const flickerPhase =
    vfxProfile === 'retro_modern'
      ? Math.floor(t * 18) % 3
      : Math.sin(t * 42);
  const lenScale =
    vfxProfile === 'retro_modern'
      ? flickerPhase === 0
        ? 1.08
        : flickerPhase === 1
          ? 0.86
          : 0.98
      : 0.92 + flickerPhase * 0.12;
  const jetLen = bp.plumeLengthPx * lenScale;
  const halfW = bp.plumeHalfWidthPx;

  const nozzleOffsets = bp.twinNozzle ? [-2.4, 2.4] : [0];
  const isPixel = vfxProfile === 'retro_modern';

  g.save();
  for (let ni = 0; ni < nozzleOffsets.length; ni++) {
    const off = nozzleOffsets[ni];
    const ox = anchorX + px * off;
    const oy = anchorY + pyPerp * off * 0.72;
    const tipX = ox + nx * jetLen;
    const tipY = oy + ny * jetLen * 0.82;
    const midX = ox + nx * jetLen * 0.48;
    const midY = oy + ny * jetLen * 0.4;

    if (isPixel) {
      // 1x integer-pixel Metal Slug stepped flame tongue with espresso edge accents
      const steps = Math.max(3, Math.round(jetLen));
      for (let s = 0; s <= steps; s++) {
        const u = s / steps;
        const sx = ox + nx * jetLen * u;
        const sy = oy + ny * jetLen * 0.82 * u;
        const w = Math.max(0, Math.round(halfW * (1 - u * 0.92)));
        for (let j = -w; j <= w; j++) {
          const ex = sx + px * j;
          const ey = sy + pyPerp * j * 0.78;
          const absJ = Math.abs(j);
          let col = bp.midColor;
          if (u < 0.34 && absJ <= Math.max(0, w - 1)) col = bp.coreColor;
          else if (u > 0.72 || absJ === w) col = u > 0.86 ? '#140e0b' : bp.outerColor;
          plotPx(g, ex, ey, col);
        }
      }
      plotStar4(g, ox, oy, bp.loadTier === 'light' ? 1 : 2, bp.coreColor, bp.sparkColor, true);
    } else if (vfxProfile === 'tactical') {
      // Crisp hairline directional nozzle jet with zero cartoon blob halo
      g.fillStyle = bp.outerColor;
      g.globalAlpha = 0.42;
      g.beginPath();
      g.moveTo(ox + px * (halfW * 0.85), oy + pyPerp * (halfW * 0.65));
      g.lineTo(tipX, tipY);
      g.lineTo(ox - px * (halfW * 0.85), oy - pyPerp * (halfW * 0.65));
      g.closePath();
      g.fill();

      g.fillStyle = bp.midColor;
      g.globalAlpha = 0.88;
      g.beginPath();
      g.moveTo(ox + px * (halfW * 0.45), oy + pyPerp * (halfW * 0.35));
      g.lineTo(ox + nx * (jetLen * 0.78), oy + ny * (jetLen * 0.64));
      g.lineTo(ox - px * (halfW * 0.45), oy - pyPerp * (halfW * 0.35));
      g.closePath();
      g.fill();

      g.strokeStyle = bp.coreColor;
      g.lineWidth = 0.55;
      g.globalAlpha = 0.96;
      g.beginPath();
      g.moveTo(ox, oy);
      g.lineTo(midX, midY);
      g.stroke();
    } else {
      // Classic: smooth feathered tapered jet cone (replaces the legacy flat circle!)
      g.fillStyle = bp.outerColor;
      g.globalAlpha = 0.34;
      g.beginPath();
      g.moveTo(ox + px * (halfW * 1.15), oy + pyPerp * (halfW * 0.88));
      g.lineTo(ox + nx * (jetLen * 1.12), oy + ny * (jetLen * 0.92));
      g.lineTo(ox - px * (halfW * 1.15), oy - pyPerp * (halfW * 0.88));
      g.closePath();
      g.fill();

      g.fillStyle = bp.midColor;
      g.globalAlpha = 0.84;
      g.beginPath();
      g.moveTo(ox + px * (halfW * 0.72), oy + pyPerp * (halfW * 0.55));
      g.lineTo(tipX, tipY);
      g.lineTo(ox - px * (halfW * 0.72), oy - pyPerp * (halfW * 0.55));
      g.closePath();
      g.fill();

      g.fillStyle = bp.coreColor;
      g.globalAlpha = 0.96;
      g.beginPath();
      g.moveTo(ox + px * (halfW * 0.36), oy + pyPerp * (halfW * 0.28));
      g.lineTo(midX, midY);
      g.lineTo(ox - px * (halfW * 0.36), oy - pyPerp * (halfW * 0.28));
      g.closePath();
      g.fill();
    }
  }

  // Secondary equipment-specific accents (smoke puffs, sparks, phase echoes, gyro ticks, slipstream ribbon)
  if (bp.smokeCount > 0) {
    for (let s = 0; s < bp.smokeCount; s++) {
      const seed = (t * (isPixel ? 9 : 14) + s * 0.37) % 1;
      const dist = jetLen * (0.45 + seed * 1.05);
      const drift = Math.sin(t * 11 + s * 2.1) * (bp.loadTier === 'heavy' ? 3.2 : 1.6);
      const sx = anchorX + nx * dist + px * drift;
      const sy = anchorY + ny * dist * 0.8 + pyPerp * drift * 0.6;
      const sr = (bp.loadTier === 'heavy' ? 1.8 : 1.1) + seed * (bp.loadTier === 'heavy' ? 1.4 : 0.7);
      if (isPixel) {
        g.globalAlpha = Math.max(0.28, 0.88 - seed * 0.58);
        plotSmokePuffPixel(g, sx, sy, sr, bp.smokeColor, '#78716c');
      } else {
        g.fillStyle = bp.smokeColor;
        g.globalAlpha = Math.max(0.14, 0.45 - seed * 0.3);
        g.beginPath();
        g.arc(sx, sy, sr, 0, Math.PI * 2);
        g.fill();
      }
    }
  }

  if (bp.sparkCount > 0) {
    for (let k = 0; k < bp.sparkCount; k++) {
      const u = (t * 19 + k * 0.43) % 1;
      const dist = 3 + u * (jetLen + 5);
      const spread = (k % 2 === 0 ? 1 : -1) * (1.2 + u * 3.0);
      const kx = anchorX + nx * dist + px * spread;
      const ky = anchorY + ny * dist * 0.8 + pyPerp * spread * 0.6;
      g.globalAlpha = Math.max(0.2, 0.95 - u * 0.75);
      if (isPixel) {
        plotPx(g, kx, ky, u < 0.35 ? bp.coreColor : bp.sparkColor);
      } else {
        g.fillStyle = u < 0.35 ? bp.coreColor : bp.sparkColor;
        g.fillRect(kx - 0.45, ky - 0.45, 0.9, 0.9);
      }
    }
  }

  if (bp.hasEchoStreaks) {
    // Afterburner Phase Mobility Kit: twin violet ghost chevron echoes
    for (let e = 1; e <= 2; e++) {
      const ex = anchorX + nx * (4 + e * 5.2);
      const ey = anchorY + ny * (3 + e * 4.2);
      g.globalAlpha = 0.55 - e * 0.18;
      if (isPixel) {
        plotPx(g, ex - px * 2.5, ey - pyPerp * 2, bp.midColor);
        plotPx(g, ex + px * 2.5, ey + pyPerp * 2, bp.midColor);
        plotPx(g, ex, ey, bp.sparkColor);
      } else {
        g.strokeStyle = bp.midColor;
        g.lineWidth = 0.75;
        g.beginPath();
        g.moveTo(ex + px * 3.2, ey + pyPerp * 2.4);
        g.lineTo(ex - nx * 2.0, ey - ny * 1.6);
        g.lineTo(ex - px * 3.2, ey - pyPerp * 2.4);
        g.stroke();
      }
    }
  }

  if (bp.hasGyroTicks) {
    // Inertial Gyro-Telemetry Mobility Kit: tiny lateral stabilizer vernier ticks
    g.globalAlpha = 0.85;
    for (const side of [-1, 1]) {
      const gx = state.x + px * side * 7.2;
      const gy = py - 7 + pyPerp * side * 5.2;
      if (isPixel) {
        plotPx(g, gx, gy, bp.coreColor);
        plotPx(g, gx + px * side, gy + pyPerp * side * 0.8, bp.midColor);
      } else {
        g.strokeStyle = bp.sparkColor;
        g.lineWidth = 0.7;
        g.beginPath();
        g.moveTo(gx, gy);
        g.lineTo(gx + px * side * 2.5, gy + pyPerp * side * 1.8);
        g.stroke();
      }
    }
  }

  if (bp.hasSlipstreamRibbon) {
    // VX Slipstream Vector Mobility Kit: razor-thin long trailing slipstream ribbons
    g.globalAlpha = 0.7;
    for (const side of [-1, 1]) {
      const sx = anchorX + px * side * 3.0;
      const sy = anchorY + pyPerp * side * 2.2;
      const ex = sx + nx * (jetLen * 1.45);
      const ey = sy + ny * (jetLen * 1.18);
      if (isPixel) {
        const steps = 6;
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          plotPx(g, sx + (ex - sx) * u, sy + (ey - sy) * u, u < 0.4 ? bp.coreColor : bp.midColor);
        }
      } else {
        g.strokeStyle = bp.midColor;
        g.lineWidth = 0.55;
        g.beginPath();
        g.moveTo(sx, sy);
        g.lineTo(ex, ey);
        g.stroke();
      }
    }
  }

  g.restore();
}

function drawShieldBarrierArc(
  g: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  aimAngle: number,
  profile: ShieldVfxProfile,
  vfxProfile: OrionVfxProfile,
  alpha: number,
  isPerfectWindow: boolean
): void {
  const isPixel = vfxProfile === 'retro_modern';
  g.save();
  g.globalAlpha = alpha;

  const r = profile.radiusPx;
  const half = profile.arcHalfAngle;
  const segs = Math.max(1, profile.segments);
  const gap = segs > 1 ? 0.08 : 0;
  const totalSpan = half * 2 - gap * (segs - 1);
  const segSpan = totalSpan / segs;

  for (let i = 0; i < segs; i++) {
    const a0 = aimAngle - half + i * (segSpan + gap);
    const a1 = a0 + segSpan;

    if (isPixel) {
      const steps = Math.max(4, Math.round(r * segSpan * 1.4));
      for (let s = 0; s <= steps; s++) {
        const u = s / steps;
        const a = a0 + segSpan * u;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * (r * 0.85);
        const col =
          profile.isOverloaded && (s & 1) === 1
            ? '#7f1d1d'
            : u > 0.2 && u < 0.8
              ? profile.primaryColor
              : profile.highlightColor;
        plotPx(g, px, py, col);
        if (profile.visualClass === 'tower') {
          plotPx(g, px + Math.cos(a), py + Math.sin(a) * 0.85, '#140e0b');
        }
      }
      if (profile.hasRivets) {
        const am = (a0 + a1) * 0.5;
        plotPx(g, cx + Math.cos(am) * (r - 1.2), cy + Math.sin(am) * ((r - 1.2) * 0.85), profile.highlightColor);
      }
    } else {
      g.strokeStyle = profile.primaryColor;
      g.lineWidth = profile.strokeWidthPx;
      g.lineCap = vfxProfile === 'tactical' ? 'butt' : 'round';
      g.beginPath();
      g.arc(cx, cy, r, a0, a1);
      g.stroke();

      // Inner crisp highlight edge
      g.strokeStyle = profile.highlightColor;
      g.lineWidth = Math.max(0.45, profile.strokeWidthPx * 0.38);
      g.beginPath();
      g.arc(cx, cy, r - 0.85, a0 + 0.04, a1 - 0.04);
      g.stroke();

      // Tower shield bulkhead bracket ticks
      if (profile.hasRivets) {
        const am = (a0 + a1) * 0.5;
        const rx = cx + Math.cos(am) * (r + 0.8);
        const ry = cy + Math.sin(am) * (r + 0.8);
        g.fillStyle = profile.highlightColor;
        g.fillRect(rx - 0.55, ry - 0.55, 1.1, 1.1);
      }
    }
  }

  // Buckler parry glint or perfect-block apex flash
  if (isPerfectWindow) {
    const fx = cx + Math.cos(aimAngle) * (r + 0.6);
    const fy = cy + Math.sin(aimAngle) * (r * (isPixel ? 0.85 : 1) + 0.5);
    plotStar4(
      g,
      fx,
      fy,
      profile.visualClass === 'buckler' ? 3.2 : 2.6,
      '#ffffff',
      profile.primaryColor,
      isPixel
    );
  }

  g.restore();
}

function drawChargeSlipstream(
  g: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  ang: number,
  loadTier: EquipmentLoadTier,
  vfxProfile: OrionVfxProfile
): void {
  const isPixel = vfxProfile === 'retro_modern';
  const cos = Math.cos(ang);
  const sin = Math.sin(ang);
  const px = -sin;
  const py = cos;

  const span = loadTier === 'heavy' ? 8.5 : loadTier === 'light' ? 4.8 : 6.4;
  const depth = loadTier === 'heavy' ? 5.0 : loadTier === 'light' ? 3.0 : 3.8;
  const noseDist = loadTier === 'heavy' ? 11.5 : 9.8;
  const nx = cx + cos * noseDist;
  const ny = cy + sin * noseDist * 0.84;

  const color =
    vfxProfile === 'retro_modern'
      ? loadTier === 'heavy'
        ? '#fde047'
        : '#f8fafc'
      : vfxProfile === 'tactical'
        ? loadTier === 'heavy'
          ? '#fbbf24'
          : '#bae6fd'
        : '#7dd3fc';

  g.save();
  g.globalAlpha = loadTier === 'heavy' ? 0.9 : 0.78;
  if (isPixel) {
    const steps = loadTier === 'heavy' ? 6 : 4;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const lx = nx - cos * (depth * u) + px * (span * u);
      const ly = ny - sin * (depth * u * 0.8) + py * (span * u * 0.78);
      const rx = nx - cos * (depth * u) - px * (span * u);
      const ry = ny - sin * (depth * u * 0.8) - py * (span * u * 0.78);
      plotPx(g, lx, ly, i === 0 ? '#ffffff' : color);
      plotPx(g, rx, ry, i === 0 ? '#ffffff' : color);
      if (loadTier === 'heavy' && i > 0 && i < steps) {
        plotPx(g, lx - cos * 2, ly - sin * 1.6, '#f97316');
        plotPx(g, rx - cos * 2, ry - sin * 1.6, '#f97316');
      }
    }
  } else {
    g.strokeStyle = color;
    g.lineWidth =
      vfxProfile === 'tactical'
        ? loadTier === 'heavy'
          ? 1.05
          : 0.7
        : loadTier === 'heavy'
          ? 1.35
          : 0.95;
    g.beginPath();
    g.moveTo(nx - cos * depth + px * span, ny - sin * depth * 0.8 + py * span * 0.78);
    g.lineTo(nx, ny);
    g.lineTo(nx - cos * depth - px * span, ny - sin * depth * 0.8 - py * span * 0.78);
    g.stroke();

    if (loadTier !== 'light') {
      const bnx = nx - cos * 3.0;
      const bny = ny - sin * 2.4;
      g.globalAlpha = 0.45;
      g.lineWidth = 0.6;
      g.beginPath();
      g.moveTo(
        bnx - cos * (depth * 0.75) + px * (span * 0.78),
        bny - sin * (depth * 0.6) + py * (span * 0.6)
      );
      g.lineTo(bnx, bny);
      g.lineTo(
        bnx - cos * (depth * 0.75) - px * (span * 0.78),
        bny - sin * (depth * 0.6) - py * (span * 0.6)
      );
      g.stroke();
    }
  }
  g.restore();
}

function drawBowDrawTensionCue(
  g: CanvasRenderingContext2D,
  state: OrionState,
  py: number,
  vfxProfile: OrionVfxProfile
): void {
  if (!state.isChargingBow) return;
  const maxCharge = Math.max(0.25, state.bowMaxChargeSec || 0.78);
  const ratio = Math.max(0, Math.min(1, (state.bowChargeTimer || 0) / maxCharge));
  const isFullDraw = ratio >= 0.92;
  const dirInfo = DIR_VECTORS[state.dir] || DIR_VECTORS.S;
  const ang = Math.atan2(dirInfo.dy, dirInfo.dx);
  const cos = Math.cos(ang);
  const sin = Math.sin(ang);
  const px = -sin;
  const pPy = cos;

  const bowClass = resolveBowVisualClass(resolvePlayerActiveWeaponId(state));
  const spreadStart = bowClass === 'heavy_bow' ? 10.5 : bowClass === 'shortbow' ? 6.8 : 8.5;
  const spread = spreadStart * (1 - ratio * 0.68);
  const tipX = state.x + cos * 11.5;
  const tipY = py - 8 + sin * 9.5;

  const isPixel = vfxProfile === 'retro_modern';
  const color = isFullDraw
    ? '#fde047'
    : vfxProfile === 'tactical'
      ? '#bae6fd'
      : '#38bdf8';

  g.save();
  g.globalAlpha = 0.92;
  // Converging bowstring tension chevron arms
  if (isPixel) {
    for (let s = 0; s <= 4; s++) {
      const u = s / 4;
      const lx = tipX - cos * (4.5 * u) + px * (spread * u);
      const ly = tipY - sin * (3.6 * u) + pPy * (spread * u * 0.78);
      const rx = tipX - cos * (4.5 * u) - px * (spread * u);
      const ry = tipY - sin * (3.6 * u) - pPy * (spread * u * 0.78);
      plotPx(g, lx, ly, color);
      plotPx(g, rx, ry, color);
    }
  } else {
    g.strokeStyle = color;
    g.lineWidth = vfxProfile === 'tactical' ? 0.75 : 1.05;
    g.beginPath();
    g.moveTo(tipX - cos * 4.5 + px * spread, tipY - sin * 3.6 + pPy * spread * 0.78);
    g.lineTo(tipX, tipY);
    g.lineTo(tipX - cos * 4.5 - px * spread, tipY - sin * 3.6 - pPy * spread * 0.78);
    g.stroke();
  }

  // Nock glint flares brightly on full draw
  if (isFullDraw) {
    plotStar4(g, tipX, tipY, bowClass === 'heavy_bow' ? 3.5 : 2.6, '#ffffff', '#fde047', isPixel);
  } else {
    plotPx(g, tipX, tipY, '#e0f2fe');
  }

  // Slim hairline tension gauge below feet/above head (1px crisp, replaces chunky 3px box bar)
  const barW = bowClass === 'heavy_bow' ? 16 : 12;
  const bx = Math.round(state.x - barW / 2);
  const by = Math.round(py - 23);
  g.fillStyle = 'rgba(2, 6, 23, 0.75)';
  g.fillRect(bx - 1, by, barW + 2, 2);
  g.fillStyle = color;
  g.fillRect(bx, by + 0.5, Math.max(1, Math.round(barW * ratio)), 1);
  g.restore();
}

function drawPerimeterAuraTicks(
  g: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
  segments: number,
  rotation: number,
  vfxProfile: OrionVfxProfile,
  alpha: number
): void {
  const isPixel = vfxProfile === 'retro_modern';
  g.save();
  g.globalAlpha = alpha;
  const arcHalf = 0.085;
  for (let i = 0; i < segments; i++) {
    const a = rotation + (i / segments) * Math.PI * 2;
    if (isPixel) {
      for (let t = -2; t <= 2; t++) {
        const aa = a + t * 0.032;
        plotPx(g, cx + Math.cos(aa) * radius, cy + Math.sin(aa) * radius * 0.92, color);
      }
    } else {
      g.strokeStyle = color;
      g.lineWidth = vfxProfile === 'tactical' ? 0.75 : 1.0;
      g.beginPath();
      g.arc(cx, cy, radius, a - arcHalf, a + arcHalf);
      g.stroke();
    }
  }
  g.restore();
}

function drawMuzzleAndReleasePuffs(
  g: CanvasRenderingContext2D,
  state: OrionState,
  vfxProfile: OrionVfxProfile
): void {
  if (!state.bladeTrails || state.bladeTrails.length === 0) return;
  const isPixel = vfxProfile === 'retro_modern';

  g.save();
  for (const trail of state.bladeTrails) {
    if (!trail || !Number.isFinite(trail.life) || !Number.isFinite(trail.maxLife)) continue;
    const progress = 1 - Math.max(0, trail.life / Math.max(0.01, trail.maxLife));
    if (progress > 0.36) continue;

    const activeWeaponId =
      trail.weaponId ||
      (!trail.isEnemy ? resolvePlayerActiveWeaponId(state) : undefined);
    const cat =
      trail.weaponCategory ||
      inferVfxWeaponCategory({
        weaponId: activeWeaponId,
        trailStyle: trail.style,
      });

    if (cat !== 'firearm' && cat !== 'launcher' && cat !== 'bow' && cat !== 'caster') {
      continue;
    }

    const u = progress / 0.36;
    const alpha = (1 - u) * 0.85;
    const originX = trail.x + Math.cos(trail.angle) * 7;
    const originY = trail.y - trail.z * Z_SCALE - 6 + Math.sin(trail.angle) * 5;
    g.globalAlpha = alpha;

    if (cat === 'firearm') {
      // Crisp muzzle flash star + tiny brass-smoke puff
      plotStar4(
        g,
        originX,
        originY,
        (1 - u) * (vfxProfile === 'tactical' ? 2.4 : 3.4),
        '#fff7d6',
        vfxProfile === 'retro_modern' ? '#f97316' : '#fbbf24',
        isPixel
      );
      if (u > 0.25) {
        const sx = originX + Math.cos(trail.angle) * (u * 4);
        const sy = originY + Math.sin(trail.angle) * (u * 3) - u * 1.6;
        if (isPixel) {
          plotSmokePuffPixel(g, sx, sy, 1.2, '#57534e', '#a8a29e');
        } else {
          g.fillStyle = '#94a3b8';
          g.beginPath();
          g.arc(sx, sy, 1.2 + u * 0.8, 0, Math.PI * 2);
          g.fill();
        }
      }
    } else if (cat === 'launcher') {
      // Rear back-blast soot cone + bright ignition spark
      const backX = trail.x - Math.cos(trail.angle) * (5 + u * 5);
      const backY = trail.y - trail.z * Z_SCALE - 6 - Math.sin(trail.angle) * (4 + u * 3);
      if (isPixel) {
        plotSmokePuffPixel(g, backX, backY, 1.6 + u * 1.3, '#44403c', '#78716c');
      } else {
        g.fillStyle = '#57534e';
        g.beginPath();
        g.arc(backX, backY, 1.8 + u * 1.5, 0, Math.PI * 2);
        g.fill();
      }
      plotStar4(g, originX, originY, (1 - u) * 3.8, '#fff7d6', '#f97316', isPixel);
    } else if (cat === 'bow') {
      // Subtle taut string-release dust/feather tuft
      const px = -Math.sin(trail.angle);
      const py = Math.cos(trail.angle);
      const spread = 2.0 + u * 3.0;
      if (isPixel) {
        plotPx(g, originX + px * spread, originY + py * spread * 0.8, '#e2e8f0');
        plotPx(g, originX - px * spread, originY - py * spread * 0.8, '#e2e8f0');
      } else {
        g.strokeStyle = '#e2e8f0';
        g.lineWidth = 0.65;
        g.beginPath();
        g.moveTo(originX + px * spread, originY + py * spread * 0.8);
        g.lineTo(originX - px * spread, originY - py * spread * 0.8);
        g.stroke();
      }
    } else if (cat === 'caster') {
      // Tiny arcane rune spark cross
      plotStar4(
        g,
        originX,
        originY,
        (1 - u) * 2.8,
        '#f8fafc',
        trail.color || '#a855f7',
        isPixel
      );
    }
  }
  g.restore();
}

// ─── MAIN PASS B ENTRY POINT ─────────────────────────────────────────────────

/**
 * Pass B equipment and combat status effects renderer.
 * Draws booster plumes, shield barriers, charge slipstreams, bow draw cues, mobility auras,
 * stealth/decoy indicators, weapon muzzle puffs, and enemy crit/shield hit flares aligned to
 * the active VFX style (`classic` | `tactical` | `retro_modern`).
 */
export function drawEquipmentAndStatusEffectsPass(
  g: CanvasRenderingContext2D,
  state: OrionState
): void {
  const gfx = getOrionGraphicsSettings();
  const vfxProfile = gfx.vfxProfile;
  const isPixel = vfxProfile === 'retro_modern';
  const py = state.y - state.z * Z_SCALE;
  const isFalling = Boolean(state.isFallingIntoPit || state.z < 0);

  // 1. Subtle ground-plane mobility aura bracket ticks (replaces raw dashed circle strokes)
  if (!isFalling) {
    if (state.wakeAuraActive) {
      drawPerimeterAuraTicks(
        g,
        state.x,
        py,
        84,
        '#2dd4bf',
        12,
        state.t * 0.14,
        vfxProfile,
        0.42
      );
    }
    if (state.siegeDampeningActive) {
      drawPerimeterAuraTicks(
        g,
        state.x,
        py,
        96,
        '#38bdf8',
        16,
        -state.t * 0.08,
        vfxProfile,
        0.4
      );
    }
  }

  // 2. Holographic Decoys: crisp scanline interlace & slim duration hairline
  if (state.mobilityDecoys && state.mobilityDecoys.length > 0) {
    g.save();
    for (const decoy of state.mobilityDecoys) {
      if (decoy.hp <= 0 || decoy.remainingSec <= 0) continue;
      const dy = decoy.y - decoy.z * Z_SCALE;
      const pct = Math.max(
        0.04,
        Math.min(1, decoy.remainingSec / Math.max(0.1, decoy.maxDurationSec))
      );
      const col = decoy.canAttack ? '#f472b6' : '#c084fc';
      // 3 subtle horizontal holographic interlace scan ticks
      g.globalAlpha = 0.55;
      g.fillStyle = col;
      const scanOffset = Math.floor(state.t * 16 + decoy.id) % 4;
      for (let i = 0; i < 3; i++) {
        const sy = Math.round(dy - 14 + ((i * 5 + scanOffset) % 13));
        g.fillRect(Math.round(decoy.x - 5), sy, 10, 0.75);
      }
      // Slim 1px duration hairline
      g.globalAlpha = 0.9;
      g.fillStyle = 'rgba(2, 6, 23, 0.75)';
      g.fillRect(Math.round(decoy.x - 6), Math.round(dy - 20), 12, 2);
      g.fillStyle = col;
      g.fillRect(Math.round(decoy.x - 6), Math.round(dy - 19.5), Math.max(1, Math.round(12 * pct)), 1);
      if (decoy.decoyKind === 'afterimage') {
        g.strokeStyle = '#c084fc';
        g.lineWidth = 0.9;
        g.globalAlpha = 0.65 * pct;
        g.beginPath();
        g.ellipse(decoy.x, dy + 0.5, 9, 3.6, 0, 0, Math.PI * 2);
        g.stroke();
      }
    }
    g.restore();
  }

  // 2.5 Amber Twin-Link / Dorsal Salvo relay glint pops
  if (!isFalling && ((state.offhandSwingTimer || 0) > 0 || (state.dorsalSalvoRecoilTimer || 0) > 0)) {
    g.save();
    if ((state.offhandSwingTimer || 0) > 0) {
      const a = Math.max(0, Math.min(1, (state.offhandSwingTimer || 0) / 0.28));
      g.globalAlpha = 0.85 * a;
      g.fillStyle = '#fde047';
      g.fillRect(Math.round(state.x - 7), Math.round(py - 9), 3, 2);
      g.fillStyle = '#fffbeb';
      g.fillRect(Math.round(state.x - 6), Math.round(py - 9), 1, 1);
    }
    if ((state.dorsalSalvoRecoilTimer || 0) > 0) {
      const a = Math.max(0, Math.min(1, (state.dorsalSalvoRecoilTimer || 0) / 0.34));
      g.globalAlpha = 0.9 * a;
      g.fillStyle = '#fbbf24';
      g.fillRect(Math.round(state.x - 3), Math.round(py - 16), 6, 2);
      g.fillStyle = '#fffbeb';
      g.fillRect(Math.round(state.x - 1), Math.round(py - 16), 2, 1);
    }
    g.restore();
  }

  // 3. Player Booster Plume, Stealth Rim, Charge Slipstream, Block Arc, Bow Draw
  if (!isFalling) {
    drawBoosterPlume(g, state, py, vfxProfile);

    const stealthRemaining = Math.max(
      state.darkMatterConcealmentTimer || 0,
      state.skillActiveTimers?.['util_cloak'] || 0
    );
    if (stealthRemaining > 0) {
      const isDark = (state.darkMatterConcealmentTimer || 0) > 0;
      const col = isDark ? '#c084fc' : '#38bdf8';
      const pct = Math.max(0.05, Math.min(1, stealthRemaining / 6.0));
      const barW = 14;
      g.save();
      // Subtle refractive edge flicker ticks beside shoulders
      g.globalAlpha = 0.65;
      const jitter = Math.sin(state.t * 28) * 1.4;
      if (isPixel) {
        plotPx(g, state.x - 6.5, py - 10 + jitter, col);
        plotPx(g, state.x + 6.5, py - 12 - jitter, col);
      } else {
        g.fillStyle = col;
        g.fillRect(state.x - 7, py - 10 + jitter, 1, 2.5);
        g.fillRect(state.x + 6, py - 12 - jitter, 1, 2.5);
      }
      // Slim 1px cloak meter
      g.globalAlpha = 0.9;
      g.fillStyle = 'rgba(2, 6, 23, 0.72)';
      g.fillRect(Math.round(state.x - barW / 2), Math.round(py - 22), barW, 2);
      g.fillStyle = col;
      g.fillRect(
        Math.round(state.x - barW / 2),
        Math.round(py - 21.5),
        Math.max(1, Math.round(barW * pct)),
        1
      );
      g.restore();
    }

    const dirInfo = DIR_VECTORS[state.dir] || DIR_VECTORS.S;
    if (state.isHoldingBlock) {
      const isPerfectWindow = (state.blockHoldTimer || 0) <= PERFECT_BLOCK_WINDOW_SEC;
      const blockAng = Math.atan2(dirInfo.dy, dirInfo.dx);
      const shieldProfile = resolveShieldVfxProfile({
        visualClass: resolvePlayerShieldVisualClass(state),
        isPerfectWindow,
        isOverloaded: Boolean(state.shields?.overloaded || state.shields?.energyPhase === 'cooldown'),
        vfxProfile,
      });
      drawShieldBarrierArc(
        g,
        state.x,
        py - 8,
        blockAng,
        shieldProfile,
        vfxProfile,
        isPerfectWindow ? 0.96 : 0.76,
        isPerfectWindow
      );
    }

    if (
      (state.currentMu || 0) >= INERTIA_CONSTANTS.CHARGE_VISUAL_MU_THRESHOLD &&
      (state.staggerRecoveryTimer || 0) <= 0
    ) {
      const cAng =
        Math.hypot(state.vx, state.vy) > 1
          ? Math.atan2(state.vy, state.vx)
          : Math.atan2(dirInfo.dy, dirInfo.dx);
      drawChargeSlipstream(
        g,
        state.x,
        py - 8,
        cAng,
        resolveEquipmentLoadTier(state),
        vfxProfile
      );
    }

    drawBowDrawTensionCue(g, state, py, vfxProfile);
  }

  // 4. Enemy Guard Barriers, Charge Slipstreams & Tapered Sweet-Spot / Shield-Break Flares
  if (state.enemies && state.enemies.length > 0) {
    for (const e of state.enemies) {
      if (!e || (e.frame?.integrity ?? 0) <= 0) continue;
      const ey = e.y - e.z * Z_SCALE;
      const def = getEnemyDefinition(e.type);
      const spriteH = def?.sprite
        ? (def.sprite.renderHeight ?? def.sprite.cellHeight ?? 20) * (def.sprite.scale ?? 1)
        : 20;
      const isTall = spriteH >= 28;
      const isMid = !isTall && spriteH >= 22;
      const bodyMidY = isTall || isMid ? ey - Math.round(spriteH * 0.5) : ey - 9;
      const isWindup = e.state === 'windup';

      // Active enemy shield guard barrier
      if ((e.activeGuardTimer || 0) > 0 && !isWindup && e.state !== 'attack') {
        const guardAng = Math.atan2(state.y - e.y, state.x - e.x);
        const isEnergy =
          e.shields?.mode === 'advanced_energy' || e.shields?.type === 'energy';
        const shieldClass: ShieldVisualClass = isEnergy
          ? 'energy'
          : isTall
            ? 'tower'
            : 'heater';
        const shieldProfile = resolveShieldVfxProfile({
          visualClass: shieldClass,
          isOverloaded: Boolean(e.shields?.overloaded || e.shields?.energyPhase === 'cooldown'),
          isTall,
          vfxProfile,
        });
        drawShieldBarrierArc(g, e.x, bodyMidY, guardAng, shieldProfile, vfxProfile, 0.82, false);
      }

      // Enemy forward charge slipstream (μ >= 0.55)
      if ((e.currentMu || 0) >= INERTIA_CONSTANTS.CHARGE_VISUAL_MU_THRESHOLD && e.stun <= 0) {
        const evx = e.vx || 0;
        const evy = e.vy || 0;
        const eAng =
          Math.hypot(evx, evy) > 1
            ? Math.atan2(evy, evx)
            : Math.atan2(state.y - e.y, state.x - e.x);
        drawChargeSlipstream(
          g,
          e.x,
          bodyMidY,
          eAng,
          isTall ? 'heavy' : 'medium',
          vfxProfile
        );
      }

      // Enemy sweet-spot / shield / shield-break crisp hit flares (replaces chunky rectangles!)
      if ((e.flashTimer || 0) > 0) {
        const flashKind = e.flashKind || 'hit';
        const flashMax = Math.max(0.05, e.flashMaxTimer || 0.12);
        const flashRatio = Math.max(0, Math.min(1, (e.flashTimer || 0) / flashMax));
        if (flashKind === 'sweet') {
          g.save();
          g.globalAlpha = Math.min(0.95, 0.5 + flashRatio * 0.5);
          const arm = (isTall ? 9.5 : 7.0) * (0.65 + flashRatio * 0.55);
          plotStar4(
            g,
            e.x,
            bodyMidY,
            arm,
            '#ffffff',
            vfxProfile === 'retro_modern' ? '#f97316' : '#fde047',
            isPixel
          );
          if (vfxProfile === 'retro_modern' && flashRatio > 0.55) {
            plotStar4(g, e.x, bodyMidY, arm * 0.58, '#fff7d6', '#fde047', true);
          }
          g.restore();
        } else if (flashKind === 'shield' || flashKind === 'shield_break') {
          const isBreak = flashKind === 'shield_break';
          const hitAng = Math.atan2(state.y - e.y, state.x - e.x);
          const isEnergy =
            e.shields?.mode === 'advanced_energy' || e.shields?.type === 'energy';
          const sp = resolveShieldVfxProfile({
            visualClass: isEnergy ? 'energy' : isTall ? 'tower' : 'heater',
            isOverloaded: isBreak,
            isTall,
            vfxProfile,
          });
          sp.radiusPx += isBreak ? (1 - flashRatio) * 5.5 : 1.0;
          sp.primaryColor = e.flashColor || sp.primaryColor;
          drawShieldBarrierArc(
            g,
            e.x,
            bodyMidY,
            hitAng,
            sp,
            vfxProfile,
            Math.min(0.95, 0.45 + flashRatio * 0.55),
            isBreak && flashRatio > 0.45
          );
        }
      }
    }
  }

  // 5. Class-specific weapon muzzle / vent / release puffs
  drawMuzzleAndReleasePuffs(g, state, vfxProfile);
}
