/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { ActionEffectStyle, BonusEffectSource } from '../../types/combat';

export type ActionSparkPattern =
  | 'tangential'
  | 'ground_burst'
  | 'forward_cone'
  | 'radial'
  | 'rake'
  | 'muzzle';

export type ActionPhase = 'idle' | 'windup' | 'attack' | 'recovery';

export type RigRole = 'main' | 'side' | 'enemy_main' | 'enemy_side';

export interface ActionStyleChoreographySpec {
  style: ActionEffectStyle;
  /** Fraction of active window (`0..1`) where explosive snap hits peak extension */
  snapEndFrac: number;
  /** Fraction of active window (`0..1`) where follow-through settle begins */
  holdEndFrac: number;
  /** Windup fraction (`0..1`) at which the anticipation glint lights up */
  glintThreshold: number;
  /** Hitstop multiplier relative to baseline weapon inertia hitstop */
  hitstopScale: number;
  /** Knockback / recoil impulse multiplier */
  impulseScale: number;
  /** Directional spark burst pattern on contact */
  sparkPattern: ActionSparkPattern;
  /** Whether trail graphics should emphasize a downward ground-impact accent */
  hasGroundImpactAccent: boolean;
}

export interface MovePose25D {
  thrustOffset: number;
  slamDropY: number;
  swingRot: number;
  lateralSweepX: number;
  scaleXMult: number;
  scaleYMult: number;
  windupGlintReady: boolean;
}

export const ACTION_STYLE_CHOREOGRAPHY: Record<ActionEffectStyle, ActionStyleChoreographySpec> = {
  slash: {
    style: 'slash',
    snapEndFrac: 0.28,
    holdEndFrac: 0.56,
    glintThreshold: 0.58,
    hitstopScale: 0.92,
    impulseScale: 1.0,
    sparkPattern: 'tangential',
    hasGroundImpactAccent: false,
  },
  chop: {
    style: 'chop',
    snapEndFrac: 0.24,
    holdEndFrac: 0.62,
    glintThreshold: 0.52,
    hitstopScale: 1.18,
    impulseScale: 1.14,
    sparkPattern: 'ground_burst',
    hasGroundImpactAccent: true,
  },
  thrust: {
    style: 'thrust',
    snapEndFrac: 0.2,
    holdEndFrac: 0.64,
    glintThreshold: 0.5,
    hitstopScale: 1.12,
    impulseScale: 1.08,
    sparkPattern: 'forward_cone',
    hasGroundImpactAccent: false,
  },
  slam: {
    style: 'slam',
    snapEndFrac: 0.22,
    holdEndFrac: 0.72,
    glintThreshold: 0.45,
    hitstopScale: 1.48,
    impulseScale: 1.32,
    sparkPattern: 'ground_burst',
    hasGroundImpactAccent: true,
  },
  bash: {
    style: 'bash',
    snapEndFrac: 0.24,
    holdEndFrac: 0.68,
    glintThreshold: 0.54,
    hitstopScale: 1.24,
    impulseScale: 1.38,
    sparkPattern: 'forward_cone',
    hasGroundImpactAccent: false,
  },
  whirlwind: {
    style: 'whirlwind',
    snapEndFrac: 0.35,
    holdEndFrac: 0.78,
    glintThreshold: 0.55,
    hitstopScale: 0.88,
    impulseScale: 1.02,
    sparkPattern: 'radial',
    hasGroundImpactAccent: false,
  },
  shockwave: {
    style: 'shockwave',
    snapEndFrac: 0.26,
    holdEndFrac: 0.66,
    glintThreshold: 0.5,
    hitstopScale: 1.22,
    impulseScale: 1.26,
    sparkPattern: 'radial',
    hasGroundImpactAccent: false,
  },
  claw_bite: {
    style: 'claw_bite',
    snapEndFrac: 0.22,
    holdEndFrac: 0.58,
    glintThreshold: 0.55,
    hitstopScale: 0.96,
    impulseScale: 0.94,
    sparkPattern: 'rake',
    hasGroundImpactAccent: false,
  },
  volley: {
    style: 'volley',
    snapEndFrac: 0.18,
    holdEndFrac: 0.48,
    glintThreshold: 0.6,
    hitstopScale: 0.82,
    impulseScale: 0.86,
    sparkPattern: 'muzzle',
    hasGroundImpactAccent: false,
  },
};

function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

/** Smooth ease-out curve for explosive snap-to-apex motion. */
function easeOutCubic(t: number): number {
  const u = 1 - clamp01(t);
  return 1 - u * u * u;
}

/** Smooth ease-in-out curve for heavy windups and deceleration. */
function easeInOutQuad(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

/** Ease-out with subtle anticipatory hang at peak loft (for slams & chops). */
function windupLoftCurve(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 2.4);
}

/** Crisp coil-back curve (builds tension near the end of windup). */
function windupCoilCurve(t: number): number {
  const x = clamp01(t);
  return Math.pow(x, 1.35);
}

/**
 * Evaluates a normalized 3-phase active envelope (`0 -> peak -> overshoot/hold -> 0`)
 * tailored to the move style so each attack has distinct snap and follow-through timing.
 */
export function evaluateActiveStrikeEnvelope(
  style: ActionEffectStyle,
  elapsedPct: number
): { drive: number; overshoot: number; settle: number } {
  const spec = ACTION_STYLE_CHOREOGRAPHY[style] || ACTION_STYLE_CHOREOGRAPHY.slash;
  const p = clamp01(elapsedPct);

  if (p <= spec.snapEndFrac) {
    const snapT = p / Math.max(0.05, spec.snapEndFrac);
    const snap = easeOutCubic(snapT);
    // Brief kinetic overshoot right as a slash, chop, or slam snaps into apex
    const over =
      style === 'slam' || style === 'chop' || style === 'slash'
        ? Math.sin(snapT * Math.PI) * 0.14
        : 0;
    return { drive: snap + over, overshoot: over, settle: 0 };
  }
  if (p <= spec.holdEndFrac) {
    const holdT = (p - spec.snapEndFrac) / Math.max(0.05, spec.holdEndFrac - spec.snapEndFrac);
    // Slight ground-bounce settle for slam/chop; firm held extension for thrust/bash
    const dip =
      style === 'slam'
        ? Math.sin(holdT * Math.PI) * -0.1
        : style === 'chop'
          ? Math.sin(holdT * Math.PI) * -0.05
          : 0;
    return { drive: 1.0 + dip, overshoot: 0, settle: holdT * 0.25 };
  }
  const recT = (p - spec.holdEndFrac) / Math.max(0.05, 1 - spec.holdEndFrac);
  const decay = 1 - easeInOutQuad(recT);
  return { drive: decay, overshoot: 0, settle: recT };
}

/**
 * Computes authoritative 2.5D held-weapon pose offsets for player main-hand, side-hand,
 * and enemy weapons across windup, active snap, follow-through, and recovery phases.
 */
export function computeMovePose25D(params: {
  style: ActionEffectStyle;
  phase: ActionPhase;
  phasePct: number;
  swingParity: 1 | -1;
  cardinalDir: 'N' | 'S' | 'E' | 'W';
  role?: RigRole;
}): MovePose25D {
  const { style, phase, swingParity, cardinalDir } = params;
  const pct = clamp01(params.phasePct);
  const role = params.role || 'main';
  const isSide = role === 'side' || role === 'enemy_side';
  const isEnemy = role === 'enemy_main' || role === 'enemy_side';
  const isNorth = cardinalDir === 'N';
  const isSouth = cardinalDir === 'S';
  const isNS = isNorth || isSouth;
  const parity = isSide ? (-swingParity as 1 | -1) : swingParity;
  const roleScale = isSide ? 0.78 : isEnemy ? 0.94 : 1.0;

  const spec = ACTION_STYLE_CHOREOGRAPHY[style] || ACTION_STYLE_CHOREOGRAPHY.slash;
  const out: MovePose25D = {
    thrustOffset: 0,
    slamDropY: 0,
    swingRot: 0,
    lateralSweepX: 0,
    scaleXMult: 1.0,
    scaleYMult: 1.0,
    windupGlintReady: phase === 'windup' && pct >= spec.glintThreshold,
  };

  if (phase === 'idle') return out;

  if (phase === 'recovery') {
    const r = (1 - pct) * roleScale;
    switch (style) {
      case 'slam':
        out.slamDropY = (isNorth ? -1.4 : 2.2) * r;
        out.swingRot = 0.36 * r;
        break;
      case 'chop':
        out.slamDropY = (isNorth ? -1.0 : 1.6) * r;
        out.swingRot = 0.28 * r;
        break;
      case 'thrust':
        out.thrustOffset = 1.6 * r;
        break;
      case 'bash':
        out.thrustOffset = 1.2 * r;
        out.slamDropY = -0.6 * r;
        break;
      default:
        out.slamDropY = 1.2 * r;
        out.swingRot = 0.2 * parity * r;
        break;
    }
    return out;
  }

  if (phase === 'windup') {
    const loft = windupLoftCurve(pct) * roleScale;
    const coil = windupCoilCurve(pct) * roleScale;
    switch (style) {
      case 'thrust':
        out.thrustOffset = -3.4 * coil;
        if (isNS) {
          out.swingRot = (isSouth ? 0.24 : -0.24) * coil;
          out.scaleXMult = 1 - 0.14 * coil;
        } else {
          out.swingRot = -0.14 * coil;
        }
        break;
      case 'slam':
        out.swingRot = -0.96 * loft;
        out.slamDropY = -4.3 * loft;
        out.thrustOffset = -1.2 * loft;
        if (isNS) {
          out.lateralSweepX = -1.0 * loft;
          out.scaleYMult = 1 + 0.12 * loft;
        }
        break;
      case 'chop':
        out.swingRot = -0.82 * loft;
        out.slamDropY = -3.0 * loft;
        out.thrustOffset = -1.4 * loft;
        if (isNS) {
          out.lateralSweepX = 1.2 * loft;
          out.scaleYMult = 1 + 0.08 * loft;
        }
        break;
      case 'whirlwind':
        out.swingRot = -parity * 1.02 * coil;
        out.thrustOffset = -1.0 * coil;
        break;
      case 'bash':
        out.thrustOffset = -2.2 * coil;
        out.slamDropY = -0.7 * coil;
        out.swingRot = isNS ? -0.1 * coil : -0.06 * coil;
        break;
      case 'shockwave':
        out.slamDropY = -1.8 * loft;
        out.thrustOffset = -0.8 * loft;
        out.scaleXMult = 1 - 0.08 * loft;
        out.scaleYMult = 1 + 0.08 * loft;
        break;
      case 'claw_bite':
        out.thrustOffset = -2.2 * coil;
        out.slamDropY = 0.8 * coil;
        out.swingRot = -0.45 * parity * coil;
        break;
      case 'volley':
        out.thrustOffset = 1.1 * coil;
        out.slamDropY = -0.4 * coil;
        break;
      case 'slash':
      default:
        out.swingRot = -parity * 0.68 * coil;
        out.thrustOffset = -1.4 * coil;
        if (isNS) {
          out.lateralSweepX = parity * 2.5 * coil;
        }
        break;
    }
    return out;
  }

  // Active phase: windup anticipation already completed; now snap -> hold -> follow-through settle
  const { drive } = evaluateActiveStrikeEnvelope(style, pct);
  const d = drive * roleScale;

  switch (style) {
    case 'thrust':
      out.thrustOffset = 7.4 * d;
      if (isNS) {
        out.swingRot = (isSouth ? 0.36 : -0.32) * d;
        out.lateralSweepX = -0.9 * d;
        out.scaleXMult = 1 - 0.18 * Math.min(1, d);
      } else {
        out.swingRot = 0.12 * d;
      }
      break;
    case 'slam':
      out.swingRot = 1.02 * d;
      out.slamDropY = (isNorth ? -3.4 : 4.6) * d;
      out.thrustOffset = 2.8 * d;
      if (isNS) {
        out.lateralSweepX = -1.1 * d;
        out.scaleXMult = 1 - 0.2 * Math.min(1, d);
      }
      break;
    case 'chop':
      out.swingRot = 0.86 * d;
      out.slamDropY = (isNorth ? -2.6 : 3.4) * d;
      out.thrustOffset = 2.9 * d;
      if (isNS) {
        out.lateralSweepX = -1.6 * d;
        out.scaleXMult = 1 - 0.16 * Math.min(1, d);
      }
      break;
    case 'whirlwind': {
      const spinT = easeInOutQuad(pct);
      out.swingRot = parity * spinT * Math.PI * 2;
      out.thrustOffset = 2.6 * d;
      if (isNS) {
        out.lateralSweepX = Math.cos(spinT * Math.PI * 2) * 3.4 * roleScale;
        out.scaleXMult = 0.76 + 0.24 * Math.abs(Math.cos(spinT * Math.PI * 2));
      }
      break;
    }
    case 'bash':
      out.thrustOffset = 5.0 * d;
      out.slamDropY = -0.4 * d;
      if (isNS) {
        out.lateralSweepX = (isSide ? 1.4 : -1.4) * d;
      }
      break;
    case 'shockwave':
      out.slamDropY = (isNorth ? -2.0 : 2.4) * d;
      out.thrustOffset = 1.6 * d;
      out.scaleXMult = 1 + 0.08 * Math.min(1, d);
      break;
    case 'claw_bite':
      out.thrustOffset = 4.8 * d;
      out.slamDropY = (isNorth ? -1.4 : 2.0) * d;
      out.swingRot = 0.62 * parity * d;
      if (isNS) {
        out.lateralSweepX = -parity * 2.2 * d;
      }
      break;
    case 'volley':
      out.thrustOffset = -2.4 * d;
      out.swingRot = isNS ? 0.08 * d : -0.16 * d;
      break;
    case 'slash':
    default:
      out.swingRot = parity * 0.88 * d;
      out.thrustOffset = 3.5 * d;
      if (isNS) {
        out.lateralSweepX = -parity * 4.4 * d;
        out.scaleXMult = 1 - 0.14 * Math.min(1, d);
      }
      break;
  }

  return out;
}

/**
 * Resolves the canonical trail rendering style so an explicit move `style`
 * (`slash`, `chop`, `thrust`, `slam`, `bash`, `whirlwind`, `shockwave`, `claw_bite`, `volley`)
 * always takes precedence over weapon-archetype defaults.
 */
export function resolveAuthoritativeTrailStyle(
  explicitStyle: ActionEffectStyle | undefined,
  trailArchetype?: string
): ActionEffectStyle {
  if (explicitStyle) return explicitStyle;
  switch (trailArchetype) {
    case 'needle_thrust':
      return 'thrust';
    case 'shock_ticks':
    case 'blast_frag':
      return 'shockwave';
    case 'shield_brace':
      return 'bash';
    case 'claw_rake':
      return 'claw_bite';
    case 'muzzle_flash':
    case 'bow_release':
      return 'volley';
    case 'heavy_cleave':
      return 'chop';
    default:
      return 'slash';
  }
}

/**
 * Returns true only when a ranged muzzle flash / bow release chevron should render,
 * preventing firearms and bows from drawing a muzzle flash during melee/bash/slam actions.
 */
export function shouldUseRangedReleaseGraphic(
  resolvedStyle: ActionEffectStyle,
  trailArchetype?: string
): boolean {
  if (resolvedStyle !== 'volley') return false;
  return trailArchetype === 'muzzle_flash' || trailArchetype === 'bow_release';
}

/**
 * Maps enemy maneuver IDs and weapon archetypes to an authoritative `ActionEffectStyle`
 * so enemy held-weapon rigs match their trail VFX and attack intent.
 */
export function resolveEnemyManeuverMoveStyle(
  maneuverId: string | undefined,
  opts: {
    isSpearOrPolearm?: boolean;
    isShield?: boolean;
    isBluntOrStaff?: boolean;
    isImpactOrAxe?: boolean;
    isMelee?: boolean;
    isRanged?: boolean;
  } = {}
): ActionEffectStyle {
  const m = (maneuverId || '').toLowerCase();
  if (m === 'execution_lunge' || m === 'counter_lunge' || m.includes('thrust') || m.includes('impale') || m.includes('lance')) {
    return 'thrust';
  }
  if (m === 'shield_charge' || m.includes('bash') || m.includes('ram')) {
    return 'bash';
  }
  if (m === 'guard_break_slam' || m === 'avalanche_surge' || m.includes('slam') || m.includes('crush')) {
    return 'slam';
  }
  if (m === 'whirlwind' || m.includes('whirl') || m.includes('tempest') || m.includes('spin')) {
    return 'whirlwind';
  }
  if (m === 'mire_surge' || m.includes('bite') || m.includes('claw') || m.includes('rake')) {
    return 'claw_bite';
  }
  if (m === 'brood_call' || m === 'arcane_blink_burst' || m.includes('shockwave') || m.includes('nova') || m.includes('pulse')) {
    return 'shockwave';
  }
  if (
    m === 'aux_volley' ||
    m === 'suppression_burst' ||
    m === 'corrosive_spit' ||
    m === 'acid_barrage' ||
    m.includes('volley') ||
    m.includes('shot') ||
    m.includes('arrow')
  ) {
    return 'volley';
  }
  if (m === 'radiant_cleave' || m.includes('slash')) {
    return 'slash';
  }
  if (m.includes('chop') || m.includes('cleave') || m.includes('hew')) {
    return 'chop';
  }
  if (opts.isSpearOrPolearm) return 'thrust';
  if (opts.isShield) return 'bash';
  if (opts.isBluntOrStaff || opts.isImpactOrAxe) return 'chop';
  if (opts.isRanged && !opts.isMelee) return 'volley';
  return 'slash';
}

/** Returns hit-feel tuning weights for the given move style. */
export function getActionHitFeelSpec(style: ActionEffectStyle | undefined): ActionStyleChoreographySpec {
  if (!style) return ACTION_STYLE_CHOREOGRAPHY.slash;
  return ACTION_STYLE_CHOREOGRAPHY[style] || ACTION_STYLE_CHOREOGRAPHY.slash;
}

export interface BonusSourceVisualPalette {
  source: BonusEffectSource;
  primary: string;
  core: string;
  glow: string;
  label: string;
  alphaMult: number;
}

export const BONUS_SOURCE_VISUAL_PALETTES: Record<BonusEffectSource, BonusSourceVisualPalette> = {
  echo: {
    source: 'echo',
    primary: '#38bdf8',
    core: '#e0f2fe',
    glow: '#c084fc',
    label: 'ECHO',
    alphaMult: 0.78,
  },
  twin_link: {
    source: 'twin_link',
    primary: '#fbbf24',
    core: '#fffbeb',
    glow: '#fde047',
    label: 'LINK',
    alphaMult: 0.92,
  },
  decoy: {
    source: 'decoy',
    primary: '#f472b6',
    core: '#fdf2f8',
    glow: '#c084fc',
    label: 'DECOY',
    alphaMult: 0.72,
  },
  mod: {
    source: 'mod',
    primary: '#38bdf8',
    core: '#fffbeb',
    glow: '#fbbf24',
    label: 'SPLIT',
    alphaMult: 0.88,
  },
};

/** Returns the consistent visual tint palette for a bonus-effect source, or null for primary weapon hits. */
export function getBonusSourcePalette(
  source: BonusEffectSource | undefined
): BonusSourceVisualPalette | null {
  if (!source) return null;
  return BONUS_SOURCE_VISUAL_PALETTES[source] || null;
}

/** Converts a radian facing angle into one of the 4 canonical cardinal sprite facings (`N | S | E | W`). */
export function angleToCardinalFacing(angleRad: number): 'N' | 'S' | 'E' | 'W' {
  const deg = ((angleRad * 180) / Math.PI + 360) % 360;
  if (deg >= 45 && deg < 135) return 'S';
  if (deg >= 135 && deg < 225) return 'W';
  if (deg >= 225 && deg < 315) return 'N';
  return 'E';
}

/** Resolves whether `Spectral Volley` (4.B3) should split the Nth ranged/caster attack into 2 echo projectiles. */
export function shouldTriggerSpectralVolley(nextShotCount: number): boolean {
  return nextShotCount > 0 && nextShotCount % 3 === 0;
}

/** Evaluates decoy attack phase (`windup` / `attack` / `recovery` / `idle`) from remaining animation countdown. */
export function evaluateDecoyAttackPhase(
  attackAnimTimer: number | undefined,
  attackAnimDuration: number | undefined
): { phase: ActionPhase; phasePct: number } {
  const rem = attackAnimTimer || 0;
  const dur = Math.max(0.05, attackAnimDuration || 0.34);
  if (rem <= 0) return { phase: 'idle', phasePct: 0 };
  const elapsedPct = Math.max(0, Math.min(1, 1 - rem / dur));
  if (elapsedPct < 0.28) {
    return { phase: 'windup', phasePct: elapsedPct / 0.28 };
  }
  if (elapsedPct < 0.72) {
    return { phase: 'attack', phasePct: (elapsedPct - 0.28) / 0.44 };
  }
  return { phase: 'recovery', phasePct: (elapsedPct - 0.72) / 0.28 };
}

/** Originating limb or mount driving the current pilot action animation. */
export type ActiveActionHand = 'main' | 'side' | 'twin' | 'dorsal' | 'guard' | 'utility';

/** Weapon weight tier scaling torso lean, coil, and recoil during combat actions. */
export type ActiveActionWeight = 'light' | 'medium' | 'heavy';

/** Per-limb animation activation mask ensuring inactive hands hold a natural ready/guard pose. */
export interface CharacterHandMask {
  mainActive: boolean;
  sideActive: boolean;
  dorsalActive: boolean;
  mainGuarding: boolean;
  sideGuarding: boolean;
  showMainGlint: boolean;
  showSideGlint: boolean;
}

/**
 * Computes which weapon mount(s) should animate for the current action state so attacking
 * with the side hand never swings the main hand, main-hand skills leave the side hand in a
 * natural ready/guard pose, dorsal launchers kick only on the back mount, and utilities
 * never trigger phantom weapon swings.
 */
export function resolveCharacterHandMask(params: {
  actionHand: ActiveActionHand | null | undefined;
  isWindingUp: boolean;
  isAttacking: boolean;
  isGuarding: boolean;
  blockingWeaponId?: string | null;
  mainWeaponId?: string | null;
  sideWeaponId?: string | null;
  dorsalSourceSlot?: 'aux' | 'side' | 'main' | null;
  isTwinLinkOffhandActive?: boolean;
  isDorsalSalvoKick?: boolean;
  isDecoy?: boolean;
}): CharacterHandMask {
  const {
    actionHand,
    isWindingUp,
    isAttacking,
    isGuarding,
    blockingWeaponId,
    mainWeaponId,
    sideWeaponId,
    dorsalSourceSlot,
    isTwinLinkOffhandActive,
    isDorsalSalvoKick,
    isDecoy,
  } = params;
  const acting = isWindingUp || isAttacking;

  if (isDecoy) {
    return {
      mainActive: acting,
      sideActive: false,
      dorsalActive: false,
      mainGuarding: false,
      sideGuarding: false,
      showMainGlint: acting && isWindingUp,
      showSideGlint: false,
    };
  }

  const sideMatchesBlock = Boolean(
    sideWeaponId && blockingWeaponId && blockingWeaponId === sideWeaponId
  );
  const mainMatchesBlock = Boolean(
    mainWeaponId && blockingWeaponId && blockingWeaponId === mainWeaponId
  );
  const sideGuarding = Boolean(
    isGuarding &&
      sideWeaponId &&
      (sideMatchesBlock || (!mainMatchesBlock && !blockingWeaponId))
  );
  const mainGuarding = Boolean(
    isGuarding &&
      mainWeaponId &&
      (mainMatchesBlock || (!sideGuarding && !sideMatchesBlock))
  );

  let mainActive = false;
  let sideActive = false;
  let dorsalActive = Boolean(isDorsalSalvoKick);

  if (acting) {
    switch (actionHand) {
      case 'side':
        sideActive = dorsalSourceSlot !== 'side';
        if (dorsalSourceSlot === 'side') dorsalActive = true;
        break;
      case 'dorsal':
        dorsalActive = true;
        break;
      case 'twin':
        mainActive = dorsalSourceSlot !== 'main';
        sideActive = dorsalSourceSlot !== 'side';
        if (dorsalSourceSlot === 'main' || dorsalSourceSlot === 'side') {
          dorsalActive = true;
        }
        break;
      case 'guard':
      case 'utility':
        // Non-weapon utility/belt/hardware or pure guard never swings held weapons
        break;
      case 'main':
      case null:
      case undefined:
      default:
        mainActive = dorsalSourceSlot !== 'main';
        if (dorsalSourceSlot === 'main') dorsalActive = true;
        break;
    }
  }

  if (isTwinLinkOffhandActive && dorsalSourceSlot !== 'side') {
    sideActive = true;
  }

  return {
    mainActive,
    sideActive,
    dorsalActive,
    mainGuarding,
    sideGuarding,
    showMainGlint: mainActive && isWindingUp,
    showSideGlint: sideActive && isWindingUp,
  };
}

/**
 * Computes pixel-lightweight torso lean, shoulder twist, and kickback recoil `(offsetX, offsetY)`
 * calibrated by the active hand (`main`, `side`, `twin`, `dorsal`, `guard`, `utility`),
 * weapon weight class (`light`, `medium`, `heavy`), move style, and animation phase.
 */
export function computePilotBodyMotion25D(params: {
  actionHand: ActiveActionHand | null | undefined;
  weightClass?: ActiveActionWeight | string | null;
  style?: ActionEffectStyle | null;
  phase: ActionPhase;
  phasePct: number;
  cardinalDir: 'N' | 'S' | 'E' | 'W';
  isGuarding?: boolean;
  isDorsalSalvoKick?: boolean;
}): { offsetX: number; offsetY: number } {
  const {
    actionHand,
    weightClass,
    style,
    phase,
    phasePct,
    cardinalDir,
    isGuarding,
    isDorsalSalvoKick,
  } = params;

  const wc = (weightClass || 'medium').toLowerCase();
  const wAmp = wc === 'heavy' ? 1.45 : wc === 'light' ? 0.65 : 1.0;

  const fwdX = cardinalDir === 'E' ? 1 : cardinalDir === 'W' ? -1 : 0;
  const fwdY = cardinalDir === 'S' ? 1 : cardinalDir === 'N' ? -1 : 0;

  // Hand lateral bias: main (right shoulder +1), side (left shoulder -1), centered otherwise
  const latSign =
    actionHand === 'main' ? 1 : actionHand === 'side' ? -1 : 0;
  const twistX = cardinalDir === 'N' || cardinalDir === 'S' ? latSign * 0.5 * wAmp : 0;
  const twistY = cardinalDir === 'E' || cardinalDir === 'W' ? latSign * -0.35 * wAmp : 0;

  if (isGuarding || actionHand === 'guard') {
    return {
      offsetX: fwdX * 0.45,
      offsetY: 1.0,
    };
  }

  if (isDorsalSalvoKick || (actionHand === 'dorsal' && phase === 'attack')) {
    const kick = phase === 'attack' ? Math.max(0, 1 - Math.min(1, phasePct)) : 0.7;
    return {
      offsetX: -fwdX * 0.85 * wAmp * kick,
      offsetY: 0.75 * wAmp * kick,
    };
  }

  if (phase === 'idle') {
    return { offsetX: 0, offsetY: 0 };
  }

  if (actionHand === 'utility') {
    const brace = phase === 'windup' ? Math.min(1, phasePct) : Math.max(0, 1 - phasePct);
    return { offsetX: 0, offsetY: 0.6 * brace };
  }

  const p = Math.max(0, Math.min(1, phasePct));

  if (phase === 'windup') {
    const coil = Math.sin(p * Math.PI * 0.5);
    return {
      offsetX: -fwdX * 0.8 * wAmp * coil + twistX * coil,
      offsetY: (-fwdY * 0.45 + 0.8) * wAmp * coil + twistY * coil,
    };
  }

  // Attack / Follow-through
  const isRangedRecoil = style === 'volley';
  if (isRangedRecoil) {
    const kick = Math.max(0, 1 - p);
    return {
      offsetX: -fwdX * 1.15 * wAmp * kick + twistX * 0.35 * kick,
      offsetY: -fwdY * 0.5 * wAmp * kick + 0.35 * wAmp * kick,
    };
  }

  // Melee / Shield drive into target with smooth return curve
  const drive = Math.sin(Math.min(1, p * 1.35) * Math.PI);
  const slamDrop = style === 'slam' || style === 'chop' ? 0.5 * wAmp * drive : 0;
  return {
    offsetX: fwdX * 1.3 * wAmp * drive - twistX * 0.4 * drive,
    offsetY: fwdY * 0.7 * wAmp * drive + slamDrop,
  };
}


