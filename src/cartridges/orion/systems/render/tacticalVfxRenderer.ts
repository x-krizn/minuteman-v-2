/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Z_SCALE } from '../../constants';
import {
  ActionEffectStyle,
  BladeTrailEffect,
  DamageType,
  OrionParticle,
  OrionProjectile,
  OrionState,
  ProjectileVisualShape,
  VfxWeaponCategory,
} from '../../types';
import {
  getBonusSourcePalette,
  resolveAuthoritativeTrailStyle,
  shouldUseRangedReleaseGraphic,
} from '../combat/actionChoreography';
import { drawThinCurvedTurbineChain } from './turbineChainRenderer';

/**
 * Resolved visual signature for a weapon category × damage type combination under Tactical VFX mode.
 */
export interface TacticalVfxProfile {
  profileKey: string;
  weaponCategory: VfxWeaponCategory;
  damageType: DamageType;
  /** Primary edge or munition tint */
  primaryColor: string;
  /** Hot inner glint / core ray color */
  coreColor: string;
  /** Secondary spark / fleck / casing accent */
  sparkColor: string;
  /** Smoke / soot / shadow backing tint (translucent, never thick cartoon black outline) */
  shadowTint: string;
  /** Trail silhouette archetype */
  trailArchetype:
    | 'crescent_steel'
    | 'heavy_cleave'
    | 'needle_thrust'
    | 'shock_ticks'
    | 'shield_brace'
    | 'whip_ribbon'
    | 'muzzle_flash'
    | 'bow_release'
    | 'blast_frag'
    | 'harmonic_cast'
    | 'claw_rake';
  /** Maximum outer stroke thickness in logical px (`<= 1.6` for thin grounded silhouettes) */
  lineThicknessPx: number;
  /** Maximum core ray thickness in logical px */
  coreThicknessPx: number;
  /** Number of directional spark ticks emitted on trails */
  sparkCount: number;
  /** Particle scatter style multiplier */
  sparkLengthScale: number;
  /** Whether to draw crisp brass/armor debris flecks on trail */
  emitDebrisFlecks: boolean;
  /** Optional emitter tick marks (casters, railguns, optical lances) */
  emitterTicks: boolean;
}

/**
 * Tapered lance geometry computed for a narrow Tactical `beam` projectile.
 */
export interface TacticalBeamGeometry {
  lengthPx: number;
  /** Half-width of outer translucent sheath at peak waist (`px`, strictly clamped <= 0.95) */
  outerHalfWidthPx: number;
  /** Half-width of white-hot core needle at peak waist (`px`, strictly clamped <= 0.48) */
  coreHalfWidthPx: number;
  /** Half-span of pinpoint impact flare (`px`, strictly clamped <= 1.8) */
  tipFlareHalfPx: number;
  /** Emitter alignment notch half-span (`px`) */
  emitterTickHalfPx: number;
}

const DAMAGE_TYPE_PALETTES: Record<
  DamageType,
  { primary: string; core: string; spark: string; shadow: string }
> = {
  Pierce: {
    primary: '#93c5fd',
    core: '#f8fafc',
    spark: '#fde68a',
    shadow: 'rgba(15, 23, 42, 0.45)',
  },
  Impact: {
    primary: '#cbd5e1',
    core: '#fffbeb',
    spark: '#fbbf24',
    shadow: 'rgba(15, 23, 42, 0.5)',
  },
  Blast: {
    primary: '#f97316',
    core: '#fef9c3',
    spark: '#fb923c',
    shadow: 'rgba(28, 25, 23, 0.58)',
  },
  Beam: {
    primary: '#38bdf8',
    core: '#f0f9ff',
    spark: '#7dd3fc',
    shadow: 'rgba(8, 47, 73, 0.38)',
  },
  Pulse: {
    primary: '#22d3ee',
    core: '#ecfeff',
    spark: '#a5f3fc',
    shadow: 'rgba(8, 51, 68, 0.38)',
  },
  Wave: {
    primary: '#a78bfa',
    core: '#f5f3ff',
    spark: '#c4b5fd',
    shadow: 'rgba(30, 27, 75, 0.38)',
  },
};

const WEAPON_BASE_COLORS: Partial<Record<VfxWeaponCategory, { primary: string; spark: string }>> = {
  blade: { primary: '#cbd5e1', spark: '#fef08a' },
  spear: { primary: '#e2e8f0', spark: '#bae6fd' },
  axe: { primary: '#94a3b8', spark: '#fb923c' },
  blunt: { primary: '#a8a29e', spark: '#fbbf24' },
  shield: { primary: '#7dd3fc', spark: '#e0f2fe' },
  whip: { primary: '#d8b4fe', spark: '#f8fafc' },
  bow: { primary: '#a3e635', spark: '#fef08a' },
  firearm: { primary: '#fbbf24', spark: '#fde68a' },
  launcher: { primary: '#f97316', spark: '#fdba74' },
  caster: { primary: '#38bdf8', spark: '#e0f2fe' },
  natural: { primary: '#b91c1c', spark: '#f59e0b' },
};

/**
 * Infers a `VfxWeaponCategory` from an optional explicit tag, weapon ID substring, or trail/projectile shape.
 */
export function inferVfxWeaponCategory(opts: {
  explicitCategory?: VfxWeaponCategory;
  weaponId?: string;
  trailStyle?: ActionEffectStyle;
  visualShape?: ProjectileVisualShape;
  damageType?: DamageType;
  isEnemy?: boolean;
}): VfxWeaponCategory {
  if (opts.explicitCategory) return opts.explicitCategory;

  const wid = (opts.weaponId || '').toLowerCase();
  if (wid) {
    if (/(launcher|mortar|rocket|missile|cannon|grenade|howitzer|flak|tomahawk|siege_mortar|nova_howitzer)/.test(wid)) {
      return 'launcher';
    }
    if (/(shield|buckler|aegis|bulwark|pavise|heater|kite)/.test(wid)) {
      return 'shield';
    }
    if (/(bow|crossbow|arbalest|quiver|longbow|shortbow|recurve)/.test(wid)) {
      return 'bow';
    }
    if (/(spear|lance|pike|halberd|glaive|rapier|estoc|trident|javelin|partisan)/.test(wid)) {
      return 'spear';
    }
    if (/(axe|hatchet|cleaver|bardiche|bearded)/.test(wid)) {
      return 'axe';
    }
    if (/(mace|hammer|maul|flail|club|morningstar|baton|cudgel|knuckle|gauntlet)/.test(wid)) {
      return 'blunt';
    }
    if (/(whip|cord|chain|lash|scythe|khopesh|sickle)/.test(wid)) {
      return 'whip';
    }
    if (/(staff|rod|wand|catalyst|battery|orb|tome|prism|focus|emitter|beam|coil|scepter|chakram|ghost_rail|tempest|starfall)/.test(wid)) {
      return 'caster';
    }
    if (/(boltcaster|rifle|pistol|revolver|shotgun|carbine|smg|gun|musket|repeater|blaster|scatter|slug|flintlock|longshot)/.test(wid)) {
      return 'firearm';
    }
    if (/(sword|blade|saber|katana|gladius|claymore|dagger|knife|dirk|scimitar|falchion|longsword|broadsword|excalibur)/.test(wid)) {
      return 'blade';
    }
  }

  if (opts.visualShape) {
    switch (opts.visualShape) {
      case 'arrow':
      case 'dart':
        return 'bow';
      case 'javelin':
        return 'spear';
      case 'rocket':
      case 'blast_shell':
      case 'bolide':
        return 'launcher';
      case 'cord_whip':
        return 'whip';
      case 'beam':
      case 'wave':
      case 'pulse':
      case 'arc':
      case 'nova_orb':
      case 'chakram':
        return 'caster';
      case 'bolt':
      default:
        return opts.damageType === 'Beam' || opts.damageType === 'Wave' || opts.damageType === 'Pulse'
          ? 'caster'
          : 'firearm';
    }
  }

  if (opts.trailStyle) {
    switch (opts.trailStyle) {
      case 'thrust':
        return 'spear';
      case 'chop':
        return 'axe';
      case 'slam':
      case 'shockwave':
        return 'blunt';
      case 'bash':
        return 'shield';
      case 'claw_bite':
        return opts.isEnemy ? 'natural' : 'blade';
      case 'volley':
        return 'bow';
      case 'whirlwind':
      case 'slash':
      default:
        return 'blade';
    }
  }

  return opts.damageType === 'Beam' || opts.damageType === 'Wave' || opts.damageType === 'Pulse'
    ? 'caster'
    : 'blade';
}

/**
 * Infers a canonical `DamageType` when a trail or particle lacks an explicit damage type tag.
 */
export function inferDamageTypeFromContext(opts: {
  explicitDamageType?: DamageType;
  trailStyle?: ActionEffectStyle;
  visualShape?: ProjectileVisualShape;
}): DamageType {
  if (opts.explicitDamageType) return opts.explicitDamageType;
  if (opts.visualShape) {
    if (opts.visualShape === 'beam') return 'Beam';
    if (opts.visualShape === 'wave' || opts.visualShape === 'cord_whip') return 'Wave';
    if (opts.visualShape === 'pulse' || opts.visualShape === 'nova_orb' || opts.visualShape === 'arc') {
      return 'Pulse';
    }
    if (opts.visualShape === 'rocket' || opts.visualShape === 'blast_shell' || opts.visualShape === 'bolide') {
      return 'Blast';
    }
    return 'Pierce';
  }
  if (opts.trailStyle) {
    if (opts.trailStyle === 'slam' || opts.trailStyle === 'bash' || opts.trailStyle === 'shockwave') {
      return 'Impact';
    }
    if (opts.trailStyle === 'chop') return 'Impact';
    return 'Pierce';
  }
  return 'Pierce';
}

/**
 * Resolves the distinct Tactical VFX profile for a weapon category × damage type pairing.
 */
export function resolveTacticalVfxProfile(
  weaponCategory: VfxWeaponCategory,
  damageType: DamageType,
  overrideColor?: string,
  overrideCore?: string
): TacticalVfxProfile {
  const dmgPal = DAMAGE_TYPE_PALETTES[damageType] || DAMAGE_TYPE_PALETTES.Pierce;
  const wpnPal = WEAPON_BASE_COLORS[weaponCategory];
  const isEnergyType = damageType === 'Beam' || damageType === 'Pulse' || damageType === 'Wave' || damageType === 'Blast';

  let primaryColor = isEnergyType ? dmgPal.primary : wpnPal?.primary || dmgPal.primary;
  // Blend authored non-cartoon override color for energy/elemental identities
  if (overrideColor && isEnergyType) {
    const low = overrideColor.toLowerCase();
    // Avoid jarring bright neon pink/magenta overrides on grounded tactical silhouettes
    if (!low.includes('e879f9') && !low.includes('f472b6') && !low.includes('ff00ff')) {
      primaryColor = overrideColor;
    }
  }

  let trailArchetype: TacticalVfxProfile['trailArchetype'] = 'crescent_steel';
  let lineThicknessPx = 0.95;
  let coreThicknessPx = 0.48;
  let sparkCount = 4;
  let sparkLengthScale = 1.0;
  let emitDebrisFlecks = false;
  let emitterTicks = false;

  switch (weaponCategory) {
    case 'blade':
      trailArchetype = damageType === 'Impact' ? 'heavy_cleave' : damageType === 'Beam' || damageType === 'Wave' ? 'harmonic_cast' : 'crescent_steel';
      lineThicknessPx = damageType === 'Impact' ? 1.15 : 0.85;
      coreThicknessPx = 0.42;
      sparkCount = 4;
      sparkLengthScale = 1.0;
      emitterTicks = isEnergyType;
      break;
    case 'spear':
      trailArchetype = 'needle_thrust';
      lineThicknessPx = 0.72;
      coreThicknessPx = 0.36;
      sparkCount = 3;
      sparkLengthScale = 1.25;
      emitterTicks = damageType === 'Beam';
      break;
    case 'axe':
      trailArchetype = 'heavy_cleave';
      lineThicknessPx = 1.25;
      coreThicknessPx = 0.48;
      sparkCount = 5;
      sparkLengthScale = 0.9;
      emitDebrisFlecks = true;
      break;
    case 'blunt':
      trailArchetype = damageType === 'Blast' ? 'blast_frag' : 'shock_ticks';
      lineThicknessPx = 1.0;
      coreThicknessPx = 0.45;
      sparkCount = 6;
      sparkLengthScale = 0.8;
      emitDebrisFlecks = true;
      break;
    case 'shield':
      trailArchetype = 'shield_brace';
      lineThicknessPx = 1.05;
      coreThicknessPx = 0.45;
      sparkCount = 5;
      sparkLengthScale = 0.85;
      emitDebrisFlecks = true;
      break;
    case 'whip':
      trailArchetype = 'whip_ribbon';
      lineThicknessPx = 0.68;
      coreThicknessPx = 0.32;
      sparkCount = 3;
      sparkLengthScale = 1.1;
      emitterTicks = damageType === 'Pulse' || damageType === 'Wave';
      break;
    case 'bow':
      trailArchetype = 'bow_release';
      lineThicknessPx = 0.62;
      coreThicknessPx = 0.32;
      sparkCount = 3;
      sparkLengthScale = 1.15;
      break;
    case 'firearm':
      trailArchetype = damageType === 'Blast' ? 'blast_frag' : 'muzzle_flash';
      lineThicknessPx = damageType === 'Blast' ? 1.05 : 0.68;
      coreThicknessPx = 0.35;
      sparkCount = 4;
      sparkLengthScale = 1.2;
      emitDebrisFlecks = true;
      emitterTicks = damageType === 'Beam';
      break;
    case 'launcher':
      trailArchetype = 'blast_frag';
      lineThicknessPx = 1.15;
      coreThicknessPx = 0.48;
      sparkCount = 7;
      sparkLengthScale = 1.05;
      emitDebrisFlecks = true;
      break;
    case 'caster':
      trailArchetype = 'harmonic_cast';
      lineThicknessPx = damageType === 'Beam' ? 0.8 : 0.72;
      coreThicknessPx = 0.34;
      sparkCount = 4;
      sparkLengthScale = 0.95;
      emitterTicks = true;
      break;
    case 'natural':
      trailArchetype = 'claw_rake';
      lineThicknessPx = 0.82;
      coreThicknessPx = 0.36;
      sparkCount = 3;
      sparkLengthScale = 0.85;
      break;
  }

  return {
    profileKey: `${weaponCategory}:${damageType}`,
    weaponCategory,
    damageType,
    primaryColor,
    coreColor: overrideCore || dmgPal.core,
    sparkColor: isEnergyType ? dmgPal.spark : wpnPal?.spark || dmgPal.spark,
    shadowTint: dmgPal.shadow,
    trailArchetype,
    lineThicknessPx: Math.min(1.4, Math.max(0.5, lineThicknessPx)),
    coreThicknessPx: Math.min(0.6, Math.max(0.25, coreThicknessPx)),
    sparkCount,
    sparkLengthScale,
    emitDebrisFlecks,
    emitterTicks,
  };
}

/**
 * Computes narrow, tapered optical lance geometry for Tactical `beam` projectiles.
 * Guarantees crisp beam proportions regardless of how large the underlying collision `radius` is.
 */
export function computeTacticalBeamGeometry(
  projectile: Pick<OrionProjectile, 'beamLengthPx' | 'radius'>
): TacticalBeamGeometry {
  const lengthPx = Math.max(18, Math.min(54, projectile.beamLengthPx || 30));
  const scaledHalf = Math.min(0.92, Math.max(0.45, 0.35 + (projectile.radius || 2) * 0.08));
  const coreHalf = Math.min(0.44, Math.max(0.22, scaledHalf * 0.46));
  const tipFlareHalfPx = Math.min(1.7, Math.max(1.0, scaledHalf * 1.9));
  return {
    lengthPx,
    outerHalfWidthPx: Number(scaledHalf.toFixed(2)),
    coreHalfWidthPx: Number(coreHalf.toFixed(2)),
    tipFlareHalfPx: Number(tipFlareHalfPx.toFixed(2)),
    emitterTickHalfPx: Number((scaledHalf * 1.85).toFixed(2)),
  };
}

/**
 * Clamps projectile dynamic light / bloom radius under Tactical VFX mode so beams and munitions
 * cast sharp restrained glints instead of wide screen-washing circles.
 */
export function clampTacticalProjectileLightRadius(
  projectile: Pick<OrionProjectile, 'lightRadius' | 'visualShape' | 'damageType'>
): number {
  const base = projectile.lightRadius || 0;
  if (base <= 0) return 0;
  const shape = projectile.visualShape;
  if (shape === 'beam' || projectile.damageType === 'Beam') {
    return Math.min(14, base * 0.48);
  }
  if (shape === 'bolt' || shape === 'arrow' || shape === 'dart' || shape === 'javelin') {
    return Math.min(10, base * 0.45);
  }
  if (shape === 'wave' || shape === 'pulse' || shape === 'arc') {
    return Math.min(16, base * 0.56);
  }
  return Math.min(22, base * 0.68);
}

/**
 * Renders a crisp tapered polygon lance between `(tailX, tailY)` and `(headX, headY)`.
 */
function fillTaperedLance(
  g: CanvasRenderingContext2D,
  tailX: number,
  tailY: number,
  headX: number,
  headY: number,
  px: number,
  py: number,
  tailHalfW: number,
  waistHalfW: number,
  headHalfW: number
): void {
  const waistX = tailX + (headX - tailX) * 0.72;
  const waistY = tailY + (headY - tailY) * 0.72;
  const rearWaistX = tailX + (headX - tailX) * 0.16;
  const rearWaistY = tailY + (headY - tailY) * 0.16;
  g.beginPath();
  g.moveTo(tailX, tailY);
  g.lineTo(rearWaistX + px * (waistHalfW * 0.68), rearWaistY + py * (waistHalfW * 0.68));
  g.lineTo(waistX + px * waistHalfW, waistY + py * waistHalfW);
  g.lineTo(headX + px * headHalfW, headY + py * headHalfW);
  g.lineTo(headX - px * headHalfW, headY - py * headHalfW);
  g.lineTo(waistX - px * waistHalfW, waistY - py * waistHalfW);
  g.lineTo(rearWaistX - px * (waistHalfW * 0.68), rearWaistY - py * (waistHalfW * 0.68));
  g.closePath();
  g.fill();

  if (tailHalfW > 0.05) {
    g.fillRect(tailX - tailHalfW, tailY - tailHalfW, tailHalfW * 2, tailHalfW * 2);
  }
}

/**
 * Draws a tapered thin crescent smear arc centered at `(cx, cy)`.
 */
function fillThinCrescentArc(
  g: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  startAngle: number,
  endAngle: number,
  maxThickness: number,
  steps: number = 14
): void {
  const outerPts: Array<{ x: number; y: number }> = [];
  const innerPts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const ang = startAngle + (endAngle - startAngle) * t;
    // Razor-narrow ends, crisp tight peak near leading edge (t ≈ 0.72)
    const envelope = Math.sin(Math.PI * Math.pow(t, 0.85));
    const thick = maxThickness * envelope;
    const rOut = radius + thick * 0.42;
    const rIn = Math.max(2, radius - thick * 0.58);
    outerPts.push({ x: cx + Math.cos(ang) * rOut, y: cy + Math.sin(ang) * rOut });
    innerPts.push({ x: cx + Math.cos(ang) * rIn, y: cy + Math.sin(ang) * rIn });
  }
  g.beginPath();
  g.moveTo(outerPts[0].x, outerPts[0].y);
  for (let i = 1; i < outerPts.length; i++) {
    g.lineTo(outerPts[i].x, outerPts[i].y);
  }
  for (let i = innerPts.length - 1; i >= 0; i--) {
    g.lineTo(innerPts[i].x, innerPts[i].y);
  }
  g.closePath();
  g.fill();
}

/**
 * Draws a single grounded Tactical weapon trail / slash / thrust / slam / cast arc.
 */
function drawTacticalTrail(
  g: CanvasRenderingContext2D,
  trail: BladeTrailEffect,
  state: OrionState
): void {
  const progress = 1 - Math.max(0, trail.life / Math.max(0.01, trail.maxLife));
  const snapAlpha = Math.pow(Math.max(0, 1 - progress), 1.65);
  if (snapAlpha <= 0.015) return;

  const style = trail.style || 'slash';
  const activeWeaponId = trail.weaponId || (!trail.isEnemy ? state.equipmentSlots?.slot1 || state.equippedWeapons?.[0] : undefined);
  const dmgType = inferDamageTypeFromContext({
    explicitDamageType: trail.damageType,
    trailStyle: style,
  });
  const wpnCat = inferVfxWeaponCategory({
    explicitCategory: trail.weaponCategory,
    weaponId: activeWeaponId,
    trailStyle: style,
    damageType: dmgType,
    isEnemy: trail.isEnemy,
  });
  const prof = resolveTacticalVfxProfile(wpnCat, dmgType, trail.color, trail.coreColor);
  const resolvedStyle = resolveAuthoritativeTrailStyle(trail.style, prof.trailArchetype);

  const cy = trail.y - trail.z * Z_SCALE - 6;
  const cos = Math.cos(trail.angle);
  const sin = Math.sin(trail.angle);
  const px = -sin;
  const py = cos;

  g.save();
  g.lineCap = 'butt';
  g.lineJoin = 'miter';

  // 1. NEEDLE THRUST (Spears, rapiers, lances, piercing strikes)
  if (resolvedStyle === 'thrust') {
    const reach = (trail.length || trail.radius || 36) * (0.78 + 0.22 * Math.min(1, progress * 3.5));
    const startDist = 3 + progress * 9;
    const sx = trail.x + cos * startDist;
    const sy = cy + sin * startDist;
    const tx = trail.x + cos * reach;
    const ty = cy + sin * reach;
    const outerHalf = Math.max(0.45, prof.lineThicknessPx * (1 - progress * 0.65));

    g.globalAlpha = snapAlpha * 0.45;
    g.fillStyle = prof.shadowTint;
    fillTaperedLance(g, sx, sy, tx + cos * 1.5, ty + sin * 1.5, px, py, 0, outerHalf * 1.4, 0.1);

    g.globalAlpha = snapAlpha * 0.92;
    g.fillStyle = prof.primaryColor;
    fillTaperedLance(g, sx, sy, tx + cos * 1.8, ty + sin * 1.8, px, py, 0, outerHalf, 0.08);

    // Razor core needle
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = Math.min(1, snapAlpha * 0.98);
    g.strokeStyle = prof.coreColor;
    g.lineWidth = prof.coreThicknessPx;
    g.beginPath();
    g.moveTo(sx + cos * 1.5, sy + sin * 1.5);
    g.lineTo(tx + cos * 2.5, ty + sin * 2.5);
    g.stroke();

    // Subtle micro shock chevron along shaft
    g.globalCompositeOperation = 'source-over';
    const cvDist = startDist + (reach - startDist) * 0.56;
    const cvX = trail.x + cos * cvDist;
    const cvY = cy + sin * cvDist;
    g.globalAlpha = snapAlpha * 0.65;
    g.strokeStyle = prof.sparkColor;
    g.lineWidth = 0.5;
    g.beginPath();
    g.moveTo(cvX - cos * 3.2 + px * 2.1, cvY - sin * 3.2 + py * 2.1);
    g.lineTo(cvX + cos * 0.8, cvY + sin * 0.8);
    g.lineTo(cvX - cos * 3.2 - px * 2.1, cvY - sin * 3.2 - py * 2.1);
    g.stroke();

    // Pinpoint entry sparks at tip
    for (let i = 0; i < prof.sparkCount; i++) {
      const spread = (i - (prof.sparkCount - 1) * 0.5) * 0.18;
      const sa = trail.angle + spread;
      const len = (2.4 + (i % 2) * 1.6) * prof.sparkLengthScale * (0.45 + progress * 0.55);
      g.strokeStyle = i % 2 === 0 ? prof.coreColor : prof.sparkColor;
      g.lineWidth = 0.48;
      g.beginPath();
      g.moveTo(tx + Math.cos(sa) * (progress * 2.2), ty + Math.sin(sa) * (progress * 2.2));
      g.lineTo(tx + Math.cos(sa) * (progress * 2.2 + len), ty + Math.sin(sa) * (progress * 2.2 + len));
      g.stroke();
    }
    g.restore();
    return;
  }

  // 2. SLAM / SHOCKWAVE / BLUNT IMPACT (Maces, hammers, artillery blasts)
  if (resolvedStyle === 'slam' || resolvedStyle === 'shockwave') {
    const isDirectSlam = resolvedStyle === 'slam';
    const offset = isDirectSlam ? (trail.length ?? 14) : 0;
    const maxR = Math.min(34, trail.width || trail.radius || (isDirectSlam ? 18 : 26));
    const impactR = maxR * (0.36 + Math.pow(progress, 0.5) * 0.64);
    const ix = trail.x + cos * offset;
    const iy = trail.y + sin * offset - trail.z * Z_SCALE + (isDirectSlam ? 0 : 1);

    // Thin hairline elliptical ground pressure ring
    g.globalAlpha = snapAlpha * 0.72;
    g.strokeStyle = prof.primaryColor;
    g.lineWidth = Math.max(0.45, (1 - progress * 0.65) * 0.9);
    g.beginPath();
    g.ellipse(ix, iy, impactR, impactR * 0.56, 0, 0, Math.PI * 2);
    g.stroke();

    // Inner white-hot flash ring early in impact
    if (progress < 0.35) {
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = (1 - progress / 0.35) * 0.85;
      g.strokeStyle = prof.coreColor;
      g.lineWidth = 0.5;
      g.beginPath();
      g.ellipse(ix, iy, impactR * 0.58, impactR * 0.33, 0, 0, Math.PI * 2);
      g.stroke();
      g.globalCompositeOperation = 'source-over';
    }

    // Crisp radial fracture / fragmentation ticks
    const tickCount = prof.trailArchetype === 'blast_frag' ? 8 : 6;
    for (let i = 0; i < tickCount; i++) {
      const ang = trail.angle + (i / tickCount) * Math.PI * 2 + (isDirectSlam ? 0.25 : 0);
      const r0 = impactR * (0.48 + progress * 0.22);
      const r1 = r0 + (2.6 + (i % 2) * 1.8) * prof.sparkLengthScale * (1 - progress * 0.35);
      g.globalAlpha = snapAlpha * 0.9;
      g.strokeStyle = i % 2 === 0 ? prof.sparkColor : prof.coreColor;
      g.lineWidth = 0.55;
      g.beginPath();
      g.moveTo(ix + Math.cos(ang) * r0, iy + Math.sin(ang) * r0 * 0.56);
      g.lineTo(ix + Math.cos(ang) * r1, iy + Math.sin(ang) * r1 * 0.56);
      g.stroke();
    }

    // Downward kinetic drop line for heavy slams
    if (isDirectSlam && progress < 0.48) {
      g.globalAlpha = (1 - progress / 0.48) * 0.78;
      g.strokeStyle = prof.coreColor;
      g.lineWidth = 0.65;
      g.beginPath();
      g.moveTo(ix, iy - 13 * (1 - progress));
      g.lineTo(ix, iy - 1);
      g.stroke();
    }
    g.restore();
    return;
  }

  // 3. SHIELD BASH / DEFLECTION BRACE
  if (resolvedStyle === 'bash') {
    const r = (trail.radius || 20) * (0.72 + progress * 0.22);
    const halfSpan = Math.min(18, (trail.width || 16) * 0.48);
    const bx = trail.x + cos * (r * 0.72);
    const by = cy + sin * (r * 0.72);

    g.globalAlpha = snapAlpha * 0.92;
    g.strokeStyle = prof.primaryColor;
    g.lineWidth = 1.05 * (1 - progress * 0.45);
    g.beginPath();
    g.moveTo(bx + px * halfSpan - cos * 3, by + py * halfSpan - sin * 3);
    g.lineTo(bx + cos * 2.5, by + sin * 2.5);
    g.lineTo(bx - px * halfSpan - cos * 3, by - py * halfSpan - sin * 3);
    g.stroke();

    // Inner kinetic brace line
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = snapAlpha * 0.95;
    g.strokeStyle = prof.coreColor;
    g.lineWidth = 0.5;
    g.beginPath();
    g.moveTo(bx + px * (halfSpan * 0.68), by + py * (halfSpan * 0.68));
    g.lineTo(bx + cos * 1.8, by + sin * 1.8);
    g.lineTo(bx - px * (halfSpan * 0.68), by - py * (halfSpan * 0.68));
    g.stroke();
    g.restore();
    return;
  }

  // 4. WHIP / KHOPESH / SCYTHE SLENDER RIBBON (only on slash moves so chops/slams keep distinct geometry)
  if (resolvedStyle === 'slash' && prof.trailArchetype === 'whip_ribbon') {
    const span = Math.max(0.5, trail.arcSpan || 1.65);
    const r = Math.max(12, trail.radius || 24);
    const sweep = trail.flipDir ? -span : span;
    const sAng = trail.angle - sweep * 0.52;
    const eAng = trail.angle + sweep * 0.48;

    g.globalAlpha = snapAlpha * 0.9;
    g.fillStyle = prof.primaryColor;
    fillThinCrescentArc(g, trail.x, cy, r, sAng, eAng, 0.85 * (1 - progress * 0.4), 16);

    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = snapAlpha * 0.95;
    g.fillStyle = prof.coreColor;
    fillThinCrescentArc(g, trail.x, cy, r + 0.5, sAng + sweep * 0.25, eAng, 0.4, 10);

    // Pinpoint whip crack spark at tip
    const tipX = trail.x + Math.cos(eAng) * r;
    const tipY = cy + Math.sin(eAng) * r;
    g.strokeStyle = prof.sparkColor;
    g.lineWidth = 0.45;
    g.beginPath();
    g.moveTo(tipX - 1.6, tipY);
    g.lineTo(tipX + 1.6, tipY);
    g.moveTo(tipX, tipY - 1.6);
    g.lineTo(tipX, tipY + 1.6);
    g.stroke();
    g.restore();
    return;
  }

  // 5. NATURAL CLAW RAKE (3 thin parallel scratches)
  if (resolvedStyle === 'claw_bite') {
    const r = Math.max(10, Math.min(22, trail.radius || 16));
    const span = Math.min(1.4, Math.max(0.65, trail.arcSpan || 1.0));
    const sAng = trail.angle - span * 0.5;
    const eAng = trail.angle + span * 0.5;
    for (const offsetPx of [-2.4, 0, 2.4]) {
      g.globalAlpha = snapAlpha * (offsetPx === 0 ? 0.92 : 0.68);
      g.fillStyle = offsetPx === 0 ? prof.coreColor : prof.primaryColor;
      fillThinCrescentArc(g, trail.x, cy, r + offsetPx, sAng, eAng, 0.68 * (1 - progress * 0.35), 10);
    }
    g.restore();
    return;
  }

  // 6. BLADE / AXE / CASTER / FIREARM / BOW (razor crescent smears & focused release ticks)
  const isChop = resolvedStyle === 'chop';
  const r = Math.max(12, trail.radius || 22);
  const rawSpan =
    resolvedStyle === 'whirlwind'
      ? Math.PI * 1.92
      : Math.max(0.55, trail.arcSpan || (isChop ? 1.12 : 1.35));
  const dir = trail.flipDir ? -1 : 1;
  const startAng = trail.angle - (rawSpan * 0.5) * dir;
  const endAng = trail.angle + (rawSpan * 0.5) * dir;

  if (shouldUseRangedReleaseGraphic(resolvedStyle, prof.trailArchetype)) {
    const mx = trail.x + cos * 7;
    const my = cy + sin * 7;
    const len = (prof.trailArchetype === 'muzzle_flash' ? 6.2 : 4.2) * (1 - progress * 0.45);
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = snapAlpha * 0.95;
    g.strokeStyle = prof.coreColor;
    g.lineWidth = 0.65;
    g.beginPath();
    g.moveTo(mx, my);
    g.lineTo(mx + cos * len, my + sin * len);
    g.stroke();

    // Fine release / muzzle cross ticks
    g.strokeStyle = prof.sparkColor;
    g.lineWidth = 0.48;
    const wing = prof.trailArchetype === 'muzzle_flash' ? 2.6 : 3.2;
    g.beginPath();
    g.moveTo(mx + px * wing - cos * 1.0, my + py * wing - sin * 1.0);
    g.lineTo(mx + cos * 1.2, my + sin * 1.2);
    g.lineTo(mx - px * wing - cos * 1.0, my - py * wing - sin * 1.0);
    g.stroke();
    g.restore();
    return;
  }

  // Translucent dark edge backing for readability on bright tiles (thin, never cartoonish)
  const arcThickness = (isChop ? 2.45 : prof.trailArchetype === 'heavy_cleave' ? 2.1 : 1.3) * (1 - progress * 0.42);
  g.globalAlpha = snapAlpha * 0.36;
  g.fillStyle = prof.shadowTint;
  fillThinCrescentArc(g, trail.x, cy, r - 0.3, startAng, endAng, arcThickness + 0.65, 16);

  // Primary steel/energy crescent
  g.globalAlpha = snapAlpha * 0.88;
  g.fillStyle = prof.primaryColor;
  fillThinCrescentArc(g, trail.x, cy, r, startAng, endAng, arcThickness, 16);

  // Steep downward cleave wedge + ground-bite spark accent to separate CHOP from horizontal SLASH
  if (isChop) {
    const chopTipX = trail.x + Math.cos(endAng) * r;
    const chopTipY = cy + Math.sin(endAng) * r;
    const dropTopY = chopTipY - 10 * (1 - progress * 0.45);
    g.globalAlpha = snapAlpha * 0.82;
    g.strokeStyle = prof.coreColor;
    g.lineWidth = 0.75;
    g.beginPath();
    g.moveTo(chopTipX - dir * 3.5, dropTopY);
    g.lineTo(chopTipX, chopTipY + 2.5);
    g.stroke();

    // Small V-shaped ground bite spark where the chop arrests
    g.globalAlpha = snapAlpha * 0.9;
    g.strokeStyle = prof.sparkColor;
    g.lineWidth = 0.52;
    g.beginPath();
    g.moveTo(chopTipX - 3.0, chopTipY + 1.0);
    g.lineTo(chopTipX, chopTipY + 3.0);
    g.lineTo(chopTipX + 3.0, chopTipY + 1.0);
    g.stroke();
  }

  // Razor-thin leading glint edge
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = Math.min(1, snapAlpha * 0.98);
  g.fillStyle = prof.coreColor;
  const edgeStart = startAng + (endAng - startAng) * 0.22;
  fillThinCrescentArc(g, trail.x, cy, r + arcThickness * 0.25, edgeStart, endAng, 0.55 * (1 - progress * 0.3), 12);

  // Optional subtle inner echo line for harmonic caster arcs
  if (prof.emitterTicks && progress < 0.72) {
    g.globalAlpha = snapAlpha * 0.55;
    g.strokeStyle = prof.sparkColor;
    g.lineWidth = 0.45;
    g.beginPath();
    g.arc(trail.x, cy, Math.max(5, r - 3.2), Math.min(startAng, endAng), Math.max(startAng, endAng));
    g.stroke();
  }

  // Directional crisp metal glint sparks peeling off leading tip
  g.globalCompositeOperation = 'source-over';
  for (let i = 0; i < prof.sparkCount; i++) {
    const frac = 0.55 + (i / Math.max(1, prof.sparkCount)) * 0.42;
    const sa = startAng + (endAng - startAng) * frac;
    const tangent = sa + dir * Math.PI * 0.45;
    const sx = trail.x + Math.cos(sa) * (r + progress * 1.4);
    const sy = cy + Math.sin(sa) * (r + progress * 1.4);
    const sLen = (1.9 + (i % 2) * 1.5) * prof.sparkLengthScale * (1 - progress * 0.45);
    g.globalAlpha = snapAlpha * 0.85;
    g.strokeStyle = i % 2 === 0 ? prof.coreColor : prof.sparkColor;
    g.lineWidth = 0.48;
    g.beginPath();
    g.moveTo(sx, sy);
    g.lineTo(sx + Math.cos(tangent) * sLen, sy + Math.sin(tangent) * sLen);
    g.stroke();
  }

  g.restore();
}

/**
 * Draws a single grounded Tactical projectile (compact munitions, narrow tapered beams, thin waves/arcs).
 */
function drawTacticalProjectile(
  g: CanvasRenderingContext2D,
  p: OrionProjectile,
  state: OrionState
): void {
  const py = p.y - p.z * Z_SCALE;
  const speed = Math.hypot(p.vx, p.vy) || 1;
  const nx = p.vx / speed;
  const ny = p.vy / speed;
  const px = -ny;
  const perpY = nx;
  const shape: ProjectileVisualShape =
    p.visualShape ||
    (p.damageType === 'Beam'
      ? 'beam'
      : p.damageType === 'Wave'
        ? 'wave'
        : p.damageType === 'Pulse'
          ? 'pulse'
          : p.damageType === 'Blast'
            ? 'blast_shell'
            : 'bolt');

  const wpnId = p.weaponId || (p.isPlayer ? state.equipmentSlots?.slot1 || state.equippedWeapons?.[0] : undefined);
  const wpnCat = inferVfxWeaponCategory({
    explicitCategory: p.weaponCategory,
    weaponId: wpnId,
    visualShape: shape,
    damageType: p.damageType,
    isEnemy: !p.isPlayer,
  });
  const prof = resolveTacticalVfxProfile(wpnCat, p.damageType, p.color);

  // Subtle airborne ground shadow
  if (p.z > 8) {
    g.save();
    g.fillStyle = 'rgba(2, 6, 23, 0.36)';
    g.beginPath();
    g.ellipse(p.x, p.y, Math.max(1.2, Math.min(3.0, p.radius * 0.55)), Math.max(0.8, Math.min(1.6, p.radius * 0.3)), 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  // Anti-materiel railgun sonic wake rings (SR-910 Longshot)
  if (p.isAntiMaterielRail) {
    const ang = Math.atan2(ny, nx);
    g.save();
    g.globalAlpha = 0.55;
    g.strokeStyle = '#fde68a';
    g.lineWidth = 0.7;
    for (let ring = 1; ring <= 2; ring++) {
      const rx = p.x - nx * (ring * 7.5);
      const ry = py - ny * (ring * 7.5);
      g.beginPath();
      g.ellipse(rx, ry, 1.3 + ring * 0.7, 3.2 + ring * 1.4, ang, 0, Math.PI * 2);
      g.stroke();
    }
    g.restore();
  }

  // Phase-rail offset spectral afterimage (VX-700 Ghost Rail)
  if (p.isPhaseRail) {
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.42;
    g.strokeStyle = '#22d3ee';
    g.lineWidth = 0.9;
    g.beginPath();
    g.moveTo(p.x - nx * 24 + px * 1.6, py - ny * 24 + perpY * 1.6);
    g.lineTo(p.x + nx * 2 + px * 0.5, py + ny * 2 + perpY * 0.5);
    g.stroke();
    g.restore();
  }

  // Inward gravity pull streaks spiraling around heavy nova orbs (ARC-900 Nova Howitzer)
  if (p.implosionPullRadiusPx && p.implosionPullRadiusPx > 0) {
    const pullR = Math.min(22, p.implosionPullRadiusPx * 0.48);
    g.save();
    g.globalAlpha = 0.5;
    g.strokeStyle = '#c4b5fd';
    g.lineWidth = 0.65;
    for (let k = 0; k < 3; k++) {
      const a = p.life * 7.5 + (k * Math.PI * 2) / 3;
      const startR = pullR * (0.75 + 0.25 * Math.sin(p.life * 11 + k));
      g.beginPath();
      g.moveTo(p.x + Math.cos(a) * startR, py + Math.sin(a) * startR * 0.72);
      g.lineTo(p.x + Math.cos(a + 0.45) * 4.5, py + Math.sin(a + 0.45) * 3.2);
      g.stroke();
    }
    g.restore();
  }

  // 1. NARROW TAPERED BEAM LANCE (fixes wide blunt rectangle beams completely)
  if (shape === 'beam') {
    const geom = computeTacticalBeamGeometry(p);
    const headX = p.x + nx * 1.4;
    const headY = py + ny * 1.4;
    const tailX = p.x - nx * geom.lengthPx;
    const tailY = py - ny * geom.lengthPx;

    g.save();
    // Subtle dark backing trace only for light-tile legibility (very narrow)
    g.globalAlpha = 0.28;
    g.fillStyle = prof.shadowTint;
    fillTaperedLance(
      g,
      tailX,
      tailY,
      headX,
      headY,
      px,
      perpY,
      0.1,
      geom.outerHalfWidthPx + 0.35,
      0.08
    );

    // Tapered outer tinted optical sheath
    g.globalAlpha = 0.88;
    g.fillStyle = prof.primaryColor;
    fillTaperedLance(
      g,
      tailX,
      tailY,
      headX,
      headY,
      px,
      perpY,
      0.08,
      geom.outerHalfWidthPx,
      0.05
    );

    // Razor white-hot core needle
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.98;
    g.fillStyle = prof.coreColor;
    fillTaperedLance(
      g,
      tailX + nx * (geom.lengthPx * 0.14),
      tailY + ny * (geom.lengthPx * 0.14),
      headX + nx * 0.8,
      headY + ny * 0.8,
      px,
      perpY,
      0.04,
      geom.coreHalfWidthPx,
      0.03
    );

    // Subtle emitter pinch tick near rear waist
    const emX = tailX + nx * (geom.lengthPx * 0.18);
    const emY = tailY + ny * (geom.lengthPx * 0.18);
    g.globalAlpha = 0.55;
    g.strokeStyle = prof.sparkColor;
    g.lineWidth = 0.4;
    g.beginPath();
    g.moveTo(emX - px * geom.emitterTickHalfPx, emY - perpY * geom.emitterTickHalfPx);
    g.lineTo(emX + px * geom.emitterTickHalfPx, emY + perpY * geom.emitterTickHalfPx);
    g.stroke();

    // Tight pinpoint impact flare at nose (never a bloated X)
    g.globalAlpha = 0.95;
    g.strokeStyle = prof.coreColor;
    g.lineWidth = 0.48;
    const f = geom.tipFlareHalfPx;
    g.beginPath();
    g.moveTo(headX - px * f, headY - perpY * f);
    g.lineTo(headX + px * f, headY + perpY * f);
    g.moveTo(headX - nx * (f * 0.7), headY - ny * (f * 0.7));
    g.lineTo(headX + nx * (f * 0.95), headY + ny * (f * 0.95));
    g.stroke();
    g.restore();
    return;
  }

  // 2. THIN ARC FILAMENT (multi-segment hairline lightning with micro twig)
  if (shape === 'arc') {
    const arcLen = 15;
    const segs = 5;
    const phase = p.life * 68;
    const pts: Array<{ x: number; y: number }> = [{ x: p.x + nx * 1.4, y: py + ny * 1.4 }];
    for (let s = 1; s < segs; s++) {
      const t = s / segs;
      const jitter = Math.sin(phase + s * 4.7) * 2.1 * Math.sin(t * Math.PI);
      pts.push({
        x: p.x - nx * arcLen * t + px * jitter,
        y: py - ny * arcLen * t + perpY * jitter,
      });
    }
    pts.push({ x: p.x - nx * arcLen, y: py - ny * arcLen });

    g.save();
    g.globalAlpha = 0.88;
    g.strokeStyle = prof.primaryColor;
    g.lineWidth = 0.85;
    g.beginPath();
    g.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
    g.stroke();

    // Micro fork branch
    g.globalAlpha = 0.65;
    g.lineWidth = 0.4;
    const mid = pts[2];
    g.beginPath();
    g.moveTo(mid.x, mid.y);
    g.lineTo(mid.x - nx * 3.2 + px * 2.3, mid.y - ny * 3.2 + perpY * 2.3);
    g.stroke();

    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.95;
    g.strokeStyle = prof.coreColor;
    g.lineWidth = 0.42;
    g.beginPath();
    g.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
    g.stroke();
    g.restore();
    return;
  }

  // 3. HAIRLINE WAVE CRESCENT
  if (shape === 'wave') {
    const waveR = Math.max(7, Math.min(18, (p.waveSpanPx || 16) * 0.46));
    const ang = Math.atan2(ny, nx);
    g.save();
    g.globalAlpha = 0.82;
    g.fillStyle = prof.primaryColor;
    fillThinCrescentArc(g, p.x - nx * (waveR * 0.45), py - ny * (waveR * 0.45), waveR, ang - 0.88, ang + 0.88, 1.05, 14);

    // Subtle trailing echo hairline
    g.globalAlpha = 0.38;
    g.strokeStyle = prof.sparkColor;
    g.lineWidth = 0.4;
    g.beginPath();
    g.arc(p.x - nx * (waveR * 0.45 + 2.4), py - ny * (waveR * 0.45 + 2.4), waveR * 0.86, ang - 0.68, ang + 0.68);
    g.stroke();

    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.95;
    g.fillStyle = prof.coreColor;
    fillThinCrescentArc(g, p.x - nx * (waveR * 0.45), py - ny * (waveR * 0.45), waveR + 0.2, ang - 0.55, ang + 0.55, 0.42, 10);
    g.restore();
    return;
  }

  // 4. CONDENSED PULSE / NOVA energy pellet (replaces chunky 8-point star cage)
  if (shape === 'pulse' || shape === 'nova_orb') {
    const r = shape === 'nova_orb' ? Math.max(2.0, Math.min(3.4, p.radius * 0.58)) : Math.max(1.3, Math.min(2.4, p.radius * 0.48));
    g.save();
    g.globalAlpha = 0.42;
    g.fillStyle = prof.primaryColor;
    g.beginPath();
    g.arc(p.x, py, r * 1.38, 0, Math.PI * 2);
    g.fill();

    // Thin horizontal/vertical optical crosshair tick for tactical energy signature
    g.globalAlpha = 0.68;
    g.strokeStyle = prof.sparkColor;
    g.lineWidth = 0.4;
    g.beginPath();
    g.moveTo(p.x - r * 1.9, py);
    g.lineTo(p.x + r * 1.9, py);
    g.moveTo(p.x, py - r * 1.45);
    g.lineTo(p.x, py + r * 1.45);
    g.stroke();

    g.globalAlpha = 0.94;
    g.fillStyle = prof.primaryColor;
    g.beginPath();
    g.moveTo(p.x + nx * (r * 1.15), py + ny * (r * 1.15));
    g.lineTo(p.x + px * (r * 0.78), py + perpY * (r * 0.78));
    g.lineTo(p.x - nx * (r * 0.95), py - ny * (r * 0.95));
    g.lineTo(p.x - px * (r * 0.78), py - perpY * (r * 0.78));
    g.closePath();
    g.fill();

    g.globalCompositeOperation = 'lighter';
    g.fillStyle = prof.coreColor;
    g.fillRect(p.x - 0.55, py - 0.55, 1.1, 1.1);
    g.restore();
    return;
  }

  // 5. CORD WHIP filament
  if (shape === 'cord_whip') {
    const len = Math.max(9, Math.min(18, p.waveSpanPx || 14));
    g.save();
    g.strokeStyle = prof.primaryColor;
    g.lineWidth = 0.72;
    g.beginPath();
    g.moveTo(p.x + nx * 1.2, py + ny * 1.2);
    g.quadraticCurveTo(
      p.x - nx * (len * 0.45) + px * Math.sin(p.life * 40) * 2.2,
      py - ny * (len * 0.45) + perpY * Math.sin(p.life * 40) * 2.2,
      p.x - nx * len,
      py - ny * len
    );
    g.stroke();
    g.fillStyle = prof.coreColor;
    g.fillRect(p.x + nx * 0.8 - 0.5, py + ny * 0.8 - 0.5, 1, 1);
    g.restore();
    return;
  }

  // 6. COMPACT MUNITION BOLT / SLUG / TRACER
  if (shape === 'bolt') {
    const bodyLen = Math.max(3.6, Math.min(5.8, 2.8 + p.radius * 0.6));
    const halfW = Math.max(0.55, Math.min(0.85, p.radius * 0.24));
    const tipX = p.x + nx * (bodyLen * 0.55);
    const tipY = py + ny * (bodyLen * 0.55);
    const tailX = p.x - nx * (bodyLen * 0.45);
    const tailY = py - ny * (bodyLen * 0.45);

    g.save();
    // Thin crisp tracer line
    g.globalAlpha = 0.58;
    g.strokeStyle = prof.sparkColor;
    g.lineWidth = 0.48;
    g.beginPath();
    g.moveTo(tailX, tailY);
    g.lineTo(tailX - nx * 6.5, tailY - ny * 6.5);
    g.stroke();

    // Brass / steel ogive slug silhouette
    g.globalAlpha = 0.96;
    g.fillStyle = prof.primaryColor;
    g.beginPath();
    g.moveTo(tipX, tipY);
    g.lineTo(p.x + px * halfW, py + perpY * halfW);
    g.lineTo(tailX + px * (halfW * 0.75), tailY + perpY * (halfW * 0.75));
    g.lineTo(tailX - px * (halfW * 0.75), tailY - perpY * (halfW * 0.75));
    g.lineTo(p.x - px * halfW, py - perpY * halfW);
    g.closePath();
    g.fill();

    // Glint tip
    g.fillStyle = prof.coreColor;
    g.fillRect(tipX - nx * 0.7 - 0.35, tipY - ny * 0.7 - 0.35, 0.7, 0.7);
    g.restore();
    return;
  }

  // 7. SLENDER ARROW / JAVELIN / DART
  if (shape === 'arrow' || shape === 'javelin' || shape === 'dart') {
    const shaftLen = shape === 'javelin' ? 11.5 : shape === 'arrow' ? 8.5 : 5.8;
    const tipX = p.x + nx * (shaftLen * 0.5);
    const tipY = py + ny * (shaftLen * 0.5);
    const tailX = p.x - nx * (shaftLen * 0.5);
    const tailY = py - ny * (shaftLen * 0.5);

    g.save();
    // Hairline air slipstream
    g.globalAlpha = 0.35;
    g.strokeStyle = '#cbd5e1';
    g.lineWidth = 0.4;
    g.beginPath();
    g.moveTo(tailX, tailY);
    g.lineTo(tailX - nx * 4.5, tailY - ny * 4.5);
    g.stroke();

    // Slim iron/wood shaft
    g.globalAlpha = 0.94;
    g.strokeStyle = shape === 'arrow' ? '#a16207' : '#94a3b8';
    g.lineWidth = shape === 'javelin' ? 0.95 : 0.65;
    g.beginPath();
    g.moveTo(tipX - nx * 1.4, tipY - ny * 1.4);
    g.lineTo(tailX, tailY);
    g.stroke();

    // Minimal swept fletch vanes
    g.strokeStyle = prof.primaryColor;
    g.lineWidth = 0.48;
    g.beginPath();
    g.moveTo(tailX + nx * 1.6, tailY + ny * 1.6);
    g.lineTo(tailX - nx * 0.8 + px * 1.2, tailY - ny * 0.8 + perpY * 1.2);
    g.moveTo(tailX + nx * 1.6, tailY + ny * 1.6);
    g.lineTo(tailX - nx * 0.8 - px * 1.2, tailY - ny * 0.8 - perpY * 1.2);
    g.stroke();

    // Narrow bodkin tip
    g.fillStyle = '#f8fafc';
    g.beginPath();
    g.moveTo(tipX + nx * 1.2, tipY + ny * 1.2);
    g.lineTo(tipX - nx * 1.6 + px * 0.95, tipY - ny * 1.6 + perpY * 0.95);
    g.lineTo(tipX - nx * 1.6 - px * 0.95, tipY - ny * 1.6 - perpY * 0.95);
    g.closePath();
    g.fill();
    g.restore();
    return;
  }

  // 8. COMPACT MICRO-ROCKET
  if (shape === 'rocket') {
    const noseX = p.x + nx * 3.8;
    const noseY = py + ny * 3.8;
    const rearX = p.x - nx * 3.4;
    const rearY = py - ny * 3.4;
    const flameLen = 2.8 + Math.sin(p.life * 92) * 1.1;

    g.save();
    // Tight nozzle jet
    g.fillStyle = '#ea580c';
    g.beginPath();
    g.moveTo(rearX + px * 0.85, rearY + perpY * 0.85);
    g.lineTo(rearX - nx * flameLen, rearY - ny * flameLen);
    g.lineTo(rearX - px * 0.85, rearY - perpY * 0.85);
    g.closePath();
    g.fill();

    g.fillStyle = '#fef9c3';
    g.beginPath();
    g.moveTo(rearX + px * 0.42, rearY + perpY * 0.42);
    g.lineTo(rearX - nx * (flameLen * 0.52), rearY - ny * (flameLen * 0.52));
    g.lineTo(rearX - px * 0.42, rearY - perpY * 0.42);
    g.closePath();
    g.fill();

    // Small rear fin ticks
    g.strokeStyle = '#64748b';
    g.lineWidth = 0.6;
    g.beginPath();
    g.moveTo(rearX - nx * 0.3 + px * 1.7, rearY - ny * 0.3 + perpY * 1.7);
    g.lineTo(rearX + nx * 1.1, rearY + ny * 1.1);
    g.lineTo(rearX - nx * 0.3 - px * 1.7, rearY - ny * 0.3 - perpY * 1.7);
    g.stroke();

    // Slim ordnance tube
    g.strokeStyle = '#cbd5e1';
    g.lineWidth = 1.45;
    g.beginPath();
    g.moveTo(noseX - nx * 1.3, noseY - ny * 1.3);
    g.lineTo(rearX, rearY);
    g.stroke();

    // Warhead cone
    g.fillStyle = '#dc2626';
    g.beginPath();
    g.moveTo(noseX + nx * 0.9, noseY + ny * 0.9);
    g.lineTo(noseX - nx * 1.3 + px * 0.78, noseY - ny * 1.3 + perpY * 0.78);
    g.lineTo(noseX - nx * 1.3 - px * 0.78, noseY - ny * 1.3 - perpY * 0.78);
    g.closePath();
    g.fill();
    g.restore();
    return;
  }

  // 9. THIN RAZOR CHAKRAM
  if (shape === 'chakram') {
    const spin = p.life * 34;
    const discR = Math.max(3.0, Math.min(4.8, p.radius * 0.85));
    g.save();
    g.strokeStyle = '#cbd5e1';
    g.lineWidth = 0.78;
    g.beginPath();
    g.arc(p.x, py, discR, 0, Math.PI * 2);
    g.stroke();

    // 4 crisp edge glint notches instead of chunky saw teeth
    g.strokeStyle = '#f8fafc';
    g.lineWidth = 0.45;
    for (let i = 0; i < 4; i++) {
      const a = spin + (i * Math.PI) / 2;
      g.beginPath();
      g.moveTo(p.x + Math.cos(a) * (discR - 0.5), py + Math.sin(a) * (discR - 0.5));
      g.lineTo(p.x + Math.cos(a + 0.18) * (discR + 0.9), py + Math.sin(a + 0.18) * (discR + 0.9));
      g.stroke();
    }
    g.restore();
    return;
  }

  // 10. COMPACT MORTAR / GRENADE / BOLIDE
  const shellR = Math.max(1.5, Math.min(2.6, p.radius * 0.56));
  g.save();
  g.globalAlpha = 0.42;
  g.strokeStyle = shape === 'bolide' ? '#ea580c' : '#94a3b8';
  g.lineWidth = 0.55;
  g.beginPath();
  g.moveTo(p.x, py);
  g.lineTo(p.x - nx * 5.2, py - ny * 5.2);
  g.stroke();

  g.globalAlpha = 0.96;
  g.fillStyle = shape === 'bolide' ? '#c2410c' : '#475569';
  g.beginPath();
  g.ellipse(p.x, py, shellR * 1.1, shellR * 0.85, Math.atan2(ny, nx), 0, Math.PI * 2);
  g.fill();

  g.fillStyle = '#fde68a';
  g.fillRect(p.x + nx * (shellR * 0.35) - 0.45, py + ny * (shellR * 0.35) - 0.45, 0.9, 0.9);
  g.restore();
}

/**
 * Renders all active trails and projectiles using the grounded Tactical VFX pipeline.
 */
export function drawTacticalProjectilesAndTrails(
  g: CanvasRenderingContext2D,
  state: OrionState,
  includeBladeTrails: boolean
): void {
  if (includeBladeTrails && state.bladeTrails && state.bladeTrails.length > 0) {
    for (const trail of state.bladeTrails) {
      if (
        !trail ||
        !Number.isFinite(trail.x) ||
        !Number.isFinite(trail.y) ||
        !Number.isFinite(trail.z) ||
        !Number.isFinite(trail.angle) ||
        !Number.isFinite(trail.life) ||
        !Number.isFinite(trail.maxLife)
      ) {
        continue;
      }
      const bonusPal = getBonusSourcePalette(trail.bonusSource);
      if (bonusPal) {
        g.save();
        g.globalAlpha *= bonusPal.alphaMult;
        if (trail.bonusSource === 'echo' || trail.bonusSource === 'decoy') {
          g.setLineDash([3, 2]);
        }
        drawTacticalTrail(
          g,
          { ...trail, color: bonusPal.primary, coreColor: bonusPal.core },
          state
        );
        g.restore();
      } else {
        drawTacticalTrail(g, trail, state);
      }
    }
  }

  for (const p of state.projectiles || []) {
    if (
      !p ||
      !Number.isFinite(p.x) ||
      !Number.isFinite(p.y) ||
      !Number.isFinite(p.z) ||
      !Number.isFinite(p.vx) ||
      !Number.isFinite(p.vy) ||
      !Number.isFinite(p.radius) ||
      p.radius <= 0
    ) {
      continue;
    }
    if (p.isTetheredBlade) {
      drawThinCurvedTurbineChain(g, p, state, 'tactical', Z_SCALE);
    }
    const bonusPal = getBonusSourcePalette(p.bonusSource);
    if (bonusPal) {
      if (
        p.linkOriginX !== undefined &&
        p.linkOriginY !== undefined &&
        p.initialLife &&
        p.life / p.initialLife > 0.58
      ) {
        const a = Math.max(0, Math.min(0.38, ((p.life / p.initialLife) - 0.58) / 0.42 * 0.38));
        g.save();
        g.strokeStyle = bonusPal.glow;
        g.lineWidth = p.bonusSource === 'twin_link' ? 1.0 : 0.75;
        g.globalAlpha = a;
        if (p.bonusSource === 'echo' || p.bonusSource === 'decoy') {
          g.setLineDash([2, 2]);
        }
        g.beginPath();
        g.moveTo(p.linkOriginX, p.linkOriginY - p.z * Z_SCALE);
        g.lineTo(p.x, p.y - p.z * Z_SCALE);
        g.stroke();
        g.restore();
      }
      g.save();
      g.globalAlpha *= bonusPal.alphaMult;
      drawTacticalProjectile(
        g,
        { ...p, color: bonusPal.primary, trailColor: bonusPal.glow },
        state
      );
      g.restore();
    } else {
      drawTacticalProjectile(g, p, state);
    }
  }
}

/**
 * Renders crisp, thin directional sparks, micro debris chips, muted blood flecks, and wisps
 * without heavy cartoon outlines.
 */
export function drawTacticalParticlesPass(
  g: CanvasRenderingContext2D,
  state: OrionState
): void {
  if (!state.particles || state.particles.length === 0) return;

  g.save();
  g.lineCap = 'butt';
  for (const p of state.particles as OrionParticle[]) {
    const py = p.y - p.z * Z_SCALE;
    const lifeRatio = Math.max(0.06, Math.min(1, p.life / Math.max(0.04, p.maxLife || 0.35)));
    const speedSq = p.vx * p.vx + p.vy * p.vy;
    const colLower = (p.color || '').toLowerCase();

    // Tone down any neon pink/magenta colors into crisp ember/crimson
    const isNeonPink = colLower.includes('e879f9') || colLower.includes('f472b6') || colLower.includes('f43f5e');
    const resolvedColor = isNeonPink ? '#fbbf24' : p.color;

    if (p.vfxKind === 'wake' || p.vfxKind === 'smoke') {
      const sz = Math.max(0.55, Math.min(1.4, p.size * 0.48 * lifeRatio));
      g.globalAlpha = lifeRatio * 0.42;
      g.fillStyle = resolvedColor;
      g.fillRect(p.x - sz * 0.5, py - sz * 0.5, sz, sz);
      continue;
    }

    if (speedSq > 160 || p.vfxKind === 'spark') {
      const speed = Math.sqrt(Math.max(1, speedSq));
      const nx = p.vx / speed;
      const ny = p.vy / speed;
      const streakLen = Math.min(4.8, Math.max(1.4, speed * 0.052 * lifeRatio));
      g.globalAlpha = Math.min(1, lifeRatio * 1.15);
      g.strokeStyle = resolvedColor;
      g.lineWidth = p.vfxKind === 'spark' ? 0.48 : Math.max(0.45, Math.min(0.8, p.size * 0.34));
      g.beginPath();
      g.moveTo(p.x, py);
      g.lineTo(p.x - nx * streakLen, py - (ny - (p.vz || 0) * 0.012) * streakLen);
      g.stroke();

      // Tiny crisp white-hot tip dot for sparks/embers
      if (
        p.vfxKind === 'spark' ||
        colLower.includes('fbbf24') ||
        colLower.includes('f59e0b') ||
        colLower.includes('fef') ||
        colLower.includes('fff')
      ) {
        g.fillStyle = '#fffbeb';
        g.fillRect(p.x - 0.35, py - 0.35, 0.7, 0.7);
      }
    } else {
      // Tiny grounded metallic chip, soot speck, or droplet (no thick black border)
      const sz = Math.max(0.6, Math.min(1.35, p.size * (0.36 + 0.32 * lifeRatio)));
      g.globalAlpha = lifeRatio * 0.92;
      g.fillStyle = resolvedColor;
      g.fillRect(p.x - sz * 0.5, py - sz * 0.5, sz, sz);
    }
  }
  g.restore();
}
