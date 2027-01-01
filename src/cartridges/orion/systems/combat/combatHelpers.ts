/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { soundSystem } from '../../../../engine/core/soundSystem';
import { DIR_VECTORS, getDirFromVector } from '../../constants';
import {
  classifyWeaponCombatArchetype,
  getWeaponDefinition,
} from '../../database/equipment/weapons';
import { EnemyEntity, OrionCombatContext, OrionState } from '../../types';
import { notifyOrionStateChange } from '../playerSystem';
import { getPointVisibilityFactor } from '../renderSystem';

// ─── TARGET LOCK-ON, AIMING & HITBOX GEOMETRY ────────────────────────────────

const MAX_LOCK_ON_RANGE = 165;

/**
 * Global combat balance guardrails enforcing the Two-Bucket Unified Damage Budget
 * (Passive Build Pool + Active Tactical Window Pool) and anti-one-shot limits.
 */
export const COMBAT_BALANCE_CAPS = {
  /** Additive cap for passive build bonuses (feats, gems, components, specialist stance, codex passives). */
  PASSIVE_BUILD_DAMAGE_CAP: 1.4,
  /** Additive cap for active tactical windows (sweet-spot, stagger, backstab, execute, overdrive, optic mark). */
  TACTICAL_WINDOW_DAMAGE_CAP: 1.45,
  /** Hard ceiling on combined `passiveMult * tacticalMult` so builds reward tactical execution over buff stacking. */
  COMBINED_DAMAGE_MULT_CAP: 1.95,
  /** Boss single-hit Frame Integrity loss ceiling (`35%` of max HP). */
  BOSS_SINGLE_HIT_INTEGRITY_RATIO: 0.35,
  /** Elite single-hit Frame Integrity loss ceiling (`50%` of max HP). */
  ELITE_SINGLE_HIT_INTEGRITY_RATIO: 0.5,
  /** Slowdown multiplier applied to basic attack tells/recoveries while the reactor is in Thermal Lockout (`+35%` duration). */
  THERMAL_LOCKOUT_BASIC_TEMPO_MULT: 1.35,
} as const;

/**
 * Resolves the Two-Bucket Unified Damage Multiplier (`Passive Build Pool` + `Active Tactical Window Pool`):
 * - Positive bonuses (`factor > 1.0`) sum additively inside their respective bucket and are capped at
 *   `PASSIVE_BUILD_DAMAGE_CAP` (`1.40x`) and `TACTICAL_WINDOW_DAMAGE_CAP` (`1.45x`).
 * - Penalties (`factor < 1.0`, such as sour-spot glancing hits) remain multiplicative so bad spacing still hurts.
 * - The combined positive multiplier is strictly capped at `COMBINED_DAMAGE_MULT_CAP` (`1.95x`).
 */
export function resolveUnifiedPlayerDamageMultiplier(
  passiveFactors: readonly number[],
  tacticalFactors: readonly number[]
): number {
  let passiveBonus = 0;
  let tacticalBonus = 0;
  let penaltyMult = 1.0;

  for (const f of passiveFactors) {
    if (!Number.isFinite(f)) continue;
    if (f < 1.0) {
      penaltyMult *= Math.max(0.1, f);
    } else if (f > 1.0) {
      passiveBonus += f - 1.0;
    }
  }

  for (const f of tacticalFactors) {
    if (!Number.isFinite(f)) continue;
    if (f < 1.0) {
      penaltyMult *= Math.max(0.1, f);
    } else if (f > 1.0) {
      tacticalBonus += f - 1.0;
    }
  }

  const passiveMult = Math.min(
    COMBAT_BALANCE_CAPS.PASSIVE_BUILD_DAMAGE_CAP,
    1.0 + passiveBonus
  );
  const tacticalMult = Math.min(
    COMBAT_BALANCE_CAPS.TACTICAL_WINDOW_DAMAGE_CAP,
    1.0 + tacticalBonus
  );
  const combinedPositive = Math.min(
    COMBAT_BALANCE_CAPS.COMBINED_DAMAGE_MULT_CAP,
    passiveMult * tacticalMult
  );
  return Number((combinedPositive * penaltyMult).toFixed(4));
}

/**
 * Returns `true` only when a target is genuinely staggered, stunned, knocked down, guard-broken, or shield-overloaded.
 * Passive Lock-On (`lockedTargetId`) intentionally does NOT qualify as a stagger punish window.
 */
export function isTargetTrulyStaggered(
  target: Pick<EnemyEntity, 'stun' | 'knockdownTimer' | 'shields' | 'state'> | undefined | null
): boolean {
  if (!target) return false;
  return (
    target.stun > 0 ||
    (target.knockdownTimer || 0) > 0 ||
    target.state === 'stagger' ||
    Boolean(target.shields?.overloaded)
  );
}

/**
 * Executes `isTargetableEnemy` (is targetable enemy) in `combatHelpers.ts`.
 */
export function isTargetableEnemy(e: EnemyEntity, state?: OrionState): boolean {
  if (e.frame.integrity <= 0) return false;
  if (e.isSubmerged) return false;
  if (e.type === 'bog_poe') return false;
  if (e.type === 'town_npc' && e.npcDisposition !== 'feral') return false;
  if (state) {
    const vis = getPointVisibilityFactor(e.x, e.y, state);
    if (vis < 0.26 && e.hurt <= 0 && e.state !== 'windup') {
      return false;
    }
  }
  return true;
}

/**
 * Executes `getLockedTarget` (get locked target) in `combatHelpers.ts`.
 */
export function getLockedTarget(state: OrionState): EnemyEntity | null {
  if (state.lockedTargetId === null || state.lockedTargetId === undefined) {
    return null;
  }
  const target = state.enemies.find(
    (e) => e.id === state.lockedTargetId && isTargetableEnemy(e, state)
  );
  if (!target) return null;
  const dist = Math.hypot(target.x - state.x, target.y - state.y);
  if (dist > MAX_LOCK_ON_RANGE) return null;
  return target;
}

/**
 * Executes `cycleTargetLock` (cycle target lock) in `combatHelpers.ts`. Mutates `state: OrionState`.
 */
export function cycleTargetLock(
  state: OrionState,
  _ctx?: OrionCombatContext
): EnemyEntity | null {
  const candidates = state.enemies
    .filter((e) => isTargetableEnemy(e, state))
    .map((e) => ({
      entity: e,
      dist: Math.hypot(e.x - state.x, e.y - state.y),
    }))
    .filter((item) => item.dist <= MAX_LOCK_ON_RANGE)
    .sort((a, b) => a.dist - b.dist)
    .map((item) => item.entity);

  if (candidates.length === 0) {
    state.lockedTargetId = null;
    soundSystem.playMenuBeep();
    notifyOrionStateChange();
    return null;
  }

  if (state.lockedTargetId === null || state.lockedTargetId === undefined) {
    const first = candidates[0];
    state.lockedTargetId = first.id;
    soundSystem.playSelect();
    notifyOrionStateChange();
    return first;
  }

  const currentIdx = candidates.findIndex((e) => e.id === state.lockedTargetId);
  if (currentIdx === -1) {
    const first = candidates[0];
    state.lockedTargetId = first.id;
    soundSystem.playSelect();
    notifyOrionStateChange();
    return first;
  }

  if (currentIdx + 1 < candidates.length) {
    const next = candidates[currentIdx + 1];
    state.lockedTargetId = next.id;
    soundSystem.playSelect();
    notifyOrionStateChange();
    return next;
  } else {
    state.lockedTargetId = null;
    soundSystem.playMenuBeep();
    notifyOrionStateChange();
    return null;
  }
}

/**
 * Executes `updateTargetLock` (update target lock) in `combatHelpers.ts`. Mutates `state: OrionState`.
 */
export function updateTargetLock(state: OrionState): EnemyEntity | null {
  const target = getLockedTarget(state);
  if (!target) {
    if (state.lockedTargetId !== null) {
      state.lockedTargetId = null;
      notifyOrionStateChange();
    }
    return null;
  }

  const dx = target.x - state.x;
  const dy = target.y - state.y;
  const dist = Math.hypot(dx, dy) || 1;
  state.faceX = dx / dist;
  state.faceY = dy / dist;
  state.dir = getDirFromVector(dx, dy);

  return target;
}

/**
 * Executes `getCombatAimVector` (get combat aim vector) in `combatHelpers.ts`.
 */
export function getCombatAimVector(state: OrionState): { dx: number; dy: number } {
  const locked = getLockedTarget(state);
  if (locked) {
    const dx = locked.x - state.x;
    const dy = locked.y - state.y;
    const norm = Math.hypot(dx, dy) || 1;
    return { dx: dx / norm, dy: dy / norm };
  }
  if (state.faceX !== 0 || state.faceY !== 0) {
    const norm = Math.hypot(state.faceX, state.faceY) || 1;
    return { dx: state.faceX / norm, dy: state.faceY / norm };
  }
  const dirInfo = DIR_VECTORS[state.dir] || DIR_VECTORS.S;
  return { dx: dirInfo.dx, dy: dirInfo.dy };
}

/**
 * Computed ballistic guidance & target-leading capabilities granted by Tree 5 Branch C feats
 * (`5.C1 ballistic_lead_computer`, `5.C2 terminal_guidance_link`, `5.C3 orbital_ballistics_suite`)
 * and Optical Mark synergy.
 */
export interface IndirectTrackingProfile {
  /** Fraction of target velocity predicted during flight/telegraph (`0..1`) */
  leadRatio: number;
  /** Maximum lead offset in pixels so sudden enemy dashes never throw casts off-screen */
  maxLeadPx: number;
  /** Extra half-angle cone width (radians) when acquiring an untargeted enemy in front of aim */
  aimConeHalfAngleRad: number;
  /** Bonus flight speed multiplier for indirect shells/meteors */
  indirectSpeedMult: number;
  /** In-flight homing steering (`rad/s`) added to indirect projectiles */
  homingStrengthBonus: number;
  /** Reticle pursuit speed (`px/s`) for queued delayed orbital strikes before final lock-in */
  orbitalTrackingSpeedPx: number;
  /** Smooth drift pursuit speed (`px/s`) for active storm/plasma hazard zones */
  stormSeekSpeedPx: number;
  /** Blast & storm radius multiplier for indirect ordnance */
  blastRadiusMult: number;
}

/**
 * Resolves the pilot's active indirect-projectile guidance and target-leading profile.
 */
export function getIndirectTrackingFeatProfile(state: OrionState): IndirectTrackingProfile {
  const feats = state.equippedFeats || [];
  const has = (id: string, code: string) =>
    feats.includes(id) || feats.includes(code);

  const hasLead = has('ballistic_lead_computer', '5.C1');
  const hasTerminal = has('terminal_guidance_link', '5.C2');
  const hasOrbital = has('orbital_ballistics_suite', '5.C3');
  const opticBonus = (state.opticMarkTimer || 0) > 0 ? 0.25 : 0;

  let leadRatio = 0;
  let maxLeadPx = 0;
  let aimConeHalfAngleRad = 0.54; // ~31° baseline forward cone so untargeted casts hit cleanly
  let indirectSpeedMult = 1.0;
  let homingStrengthBonus = 0;
  let orbitalTrackingSpeedPx = 0;
  let stormSeekSpeedPx = 0;
  let blastRadiusMult = 1.0;

  if (hasLead || hasTerminal || hasOrbital) {
    leadRatio = 0.55;
    maxLeadPx = 42;
    aimConeHalfAngleRad = 0.72; // ~41°
    indirectSpeedMult = 1.1;
  }
  if (hasTerminal || hasOrbital) {
    leadRatio = 0.9;
    maxLeadPx = 68;
    homingStrengthBonus = 2.4;
    orbitalTrackingSpeedPx = 38;
    stormSeekSpeedPx = 20;
  }
  if (hasOrbital) {
    leadRatio = 1.0;
    maxLeadPx = 88;
    homingStrengthBonus = 4.2;
    orbitalTrackingSpeedPx = 68;
    stormSeekSpeedPx = 36;
    blastRadiusMult = 1.12;
  }

  if (opticBonus > 0 && leadRatio > 0) {
    leadRatio = Math.min(1.0, leadRatio + opticBonus);
    maxLeadPx = Math.max(maxLeadPx, 64);
  } else if (opticBonus > 0) {
    // Even without Branch C feats, an active optic mark gives light predictive leading
    leadRatio = 0.35;
    maxLeadPx = 32;
  }

  return {
    leadRatio,
    maxLeadPx,
    aimConeHalfAngleRad,
    indirectSpeedMult,
    homingStrengthBonus,
    orbitalTrackingSpeedPx,
    stormSeekSpeedPx,
    blastRadiusMult,
  };
}

export interface IndirectTargetSolution {
  /** World-space ground coordinates to cast at (with optional predictive lead applied) */
  x: number;
  y: number;
  /** Distance from caster to resolved target point (`px`) */
  dist: number;
  /** Unit aim direction vector toward the resolved point */
  dirX: number;
  dirY: number;
  /** Matched enemy entity ID (locked target or forward-cone target), if any */
  targetId?: number;
  /** Active tracking feat profile used for this solution */
  tracking: IndirectTrackingProfile;
}

/**
 * Resolves the exact target ground point for indirect projectiles, storms, mortars, and orbital
 * strikes so they cast directly at the locked target (or nearest enemy in the forward aim cone)
 * instead of overshooting at a hardcoded range. Applies predictive target leading when Branch C
 * tracking feats or Optical Mark are active.
 */
export function resolveIndirectTargetPoint(
  state: OrionState,
  opts: {
    maxRange?: number;
    minRange?: number;
    fallbackDist?: number;
    /** Estimated flight or telegraph time in seconds used to lead moving targets */
    leadTimeSec?: number;
    /** Speed (`px/s`) used to compute dynamic flight time when `leadTimeSec` is omitted */
    projectileSpeedPx?: number;
  } = {}
): IndirectTargetSolution {
  const maxRange = opts.maxRange ?? MAX_LOCK_ON_RANGE;
  const minRange = opts.minRange ?? 14;
  const fallbackDist = Math.min(maxRange, opts.fallbackDist ?? 88);
  const tracking = getIndirectTrackingFeatProfile(state);
  const aim = getCombatAimVector(state);

  let target: EnemyEntity | null = getLockedTarget(state);
  if (target && Math.hypot(target.x - state.x, target.y - state.y) > maxRange) {
    target = null;
  }

  // Soft forward aim-cone acquisition when unlocked so indirect casts land naturally like direct shots
  if (!target) {
    const minDot = Math.cos(tracking.aimConeHalfAngleRad);
    let bestScore = Infinity;
    for (const e of state.enemies) {
      if (!isTargetableEnemy(e, state)) continue;
      const dx = e.x - state.x;
      const dy = e.y - state.y;
      const d = Math.hypot(dx, dy);
      if (d < 4 || d > maxRange) continue;
      const dot = (dx / d) * aim.dx + (dy / d) * aim.dy;
      if (dot < minDot) continue;
      // Score favors tight angular alignment with distance as a tie-breaker
      const score = (1 - dot) * 260 + d;
      if (score < bestScore) {
        bestScore = score;
        target = e;
      }
    }
  }

  let tx = state.x + aim.dx * fallbackDist;
  let ty = state.y + aim.dy * fallbackDist;
  let targetId: number | undefined;

  if (target) {
    targetId = target.id;
    tx = target.x;
    ty = target.y;
    if (tracking.leadRatio > 0) {
      const baseDist = Math.hypot(target.x - state.x, target.y - state.y);
      const estSpeed = Math.max(40, (opts.projectileSpeedPx ?? 110) * tracking.indirectSpeedMult);
      const estTime = opts.leadTimeSec ?? Math.min(1.05, baseDist / estSpeed);
      let leadDx = (target.vx || 0) * estTime * tracking.leadRatio;
      let leadDy = (target.vy || 0) * estTime * tracking.leadRatio;
      const leadMag = Math.hypot(leadDx, leadDy);
      if (leadMag > tracking.maxLeadPx && leadMag > 0) {
        const s = tracking.maxLeadPx / leadMag;
        leadDx *= s;
        leadDy *= s;
      }
      tx += leadDx;
      ty += leadDy;
    }
  }

  const rawDx = tx - state.x;
  const rawDy = ty - state.y;
  const rawDist = Math.hypot(rawDx, rawDy);
  const dirX = rawDist > 0.001 ? rawDx / rawDist : aim.dx;
  const dirY = rawDist > 0.001 ? rawDy / rawDist : aim.dy;
  const clampedDist = Math.max(minRange, Math.min(maxRange, rawDist || fallbackDist));

  return {
    x: state.x + dirX * clampedDist,
    y: state.y + dirY * clampedDist,
    dist: clampedDist,
    dirX,
    dirY,
    targetId,
    tracking,
  };
}

/**
 * Solves exact flight time, horizontal speed, and peak arc height for a deterministic
 * parabolic indirect lob so it lands squarely on `(targetX, targetY, z = 2)` with zero overshoot.
 */
export function solveIndirectLobFlight(
  distPx: number,
  desiredSpeedPx: number,
  startZ: number
): { speedPx: number; flightTimeSec: number; lobArcHeight: number; lobStartZ: number } {
  const safeDist = Math.max(14, distPx);
  const safeSpeed = Math.max(60, desiredSpeedPx);
  const flightTimeSec = Math.max(0.24, Math.min(1.2, safeDist / safeSpeed));
  const speedPx = safeDist / flightTimeSec;
  const lobArcHeight = Math.max(5, Math.min(14, safeDist * 0.14));
  return {
    speedPx,
    flightTimeSec,
    lobArcHeight,
    lobStartZ: Math.max(4, startZ),
  };
}

/**
 * Executes `normalizeAngleDiff` (normalize angle diff) in `combatHelpers.ts`.
 */
export function normalizeAngleDiff(a: number, b: number): number {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
  const twoPi = Math.PI * 2;
  let diff = (a - b) % twoPi;
  if (diff > Math.PI) diff -= twoPi;
  else if (diff < -Math.PI) diff += twoPi;
  return diff;
}

/**
 * Triggers a fighting-game / Souls-style silhouette flash frame on an entity or player state.
 */
export function triggerEntityFlash(
  target: {
    flashColor?: string;
    flashTimer?: number;
    flashMaxTimer?: number;
    flashKind?: string;
  },
  color: string,
  durationSec: number,
  kind: string = 'hit'
): void {
  // Prioritize sweet-spot crits, shield breaks, and parries over weaker glances
  const isHighPriority =
    kind === 'sweet' || kind === 'parry' || kind === 'shield_break' || kind === 'stagger';
  if ((target.flashTimer || 0) > 0.04 && !isHighPriority && target.flashKind === 'sweet') {
    return;
  }
  target.flashColor = color;
  target.flashTimer = durationSec;
  target.flashMaxTimer = durationSec;
  target.flashKind = kind;
}

/**
 * Type contract for `PositionalHitQuality` (positional hit quality) in `combatHelpers.ts`.
 */
export type PositionalHitQuality = 'sweet' | 'normal' | 'sour';

/**
 * Type contract for `PositionalHitEvaluation` (positional hit evaluation) in `combatHelpers.ts`.
 */
export interface PositionalHitEvaluation {
  quality: PositionalHitQuality;
  damageMult: number;
  armorBypassRatio: number;
  extraHitstopSec: number;
}

/**
 * Evaluates positional accuracy ("sweet-spot" vs "sour-spot") for a melee strike or projectile impact.
 * Critical hits are a spatial accuracy variable rather than a random chance variable:
 * - Spear / Lance tip (`0.68 <= rNorm <= 1.05` & tight centerline): `1.35x` damage, `+40%` armor bypass.
 * - Hammer / Mace / Axe head (`0.60 <= rNorm <= 0.98`): `1.35x` damage, `+40%` armor bypass.
 * - Sword / Blade upper cutting sweet-spot (`0.54 <= rNorm <= 0.92` & centered arc): `1.30x` damage, `+35%` armor bypass.
 * - Haft / hilt / sour-spot (`rNorm < 0.42`): `0.72x` glancing damage, `-35%` armor bypass (enemy armor is 35% more effective).
 */
export function evaluatePositionalHitQuality(
  weaponId: string,
  ox: number,
  oy: number,
  aimAngle: number,
  maxReach: number,
  tx: number,
  ty: number,
  isRanged: boolean = false
): PositionalHitEvaluation {
  const dist = Math.hypot(tx - ox, ty - oy);

  if (isRanged) {
    // Ranged projectiles: dead-center impact (`dist <= 5.5px` from bolt core) is a sweet-spot critical
    if (dist <= 5.5) {
      return {
        quality: 'sweet',
        damageMult: 1.3,
        armorBypassRatio: 0.35,
        extraHitstopSec: 0.035,
      };
    }
    if (dist >= 11.5) {
      return {
        quality: 'sour',
        damageMult: 0.78,
        armorBypassRatio: -0.25,
        extraHitstopSec: 0,
      };
    }
    return {
      quality: 'normal',
      damageMult: 1.0,
      armorBypassRatio: 0,
      extraHitstopSec: 0,
    };
  }

  const rNorm = dist / Math.max(12, maxReach);
  const targetAng = Math.atan2(ty - oy, tx - ox);
  const angDiff = Math.abs(normalizeAngleDiff(targetAng, aimAngle));

  const arch = classifyWeaponCombatArchetype(getWeaponDefinition(weaponId), weaponId);
  const isSpearOrLance = arch.isSpearOrPolearm;
  const isHammerMaceOrAxe = arch.isImpactOrAxe || arch.isBluntOrStaff;

  if (isSpearOrLance) {
    // Spear / Lance: tipper sweet-spot at outer 68%..105% reach near thrust centerline; shaft sour-spot inside 45%
    if (rNorm >= 0.68 && rNorm <= 1.06 && angDiff <= 0.34) {
      return {
        quality: 'sweet',
        damageMult: 1.35,
        armorBypassRatio: 0.4,
        extraHitstopSec: 0.045,
      };
    }
    if (rNorm < 0.45) {
      return {
        quality: 'sour',
        damageMult: 0.72,
        armorBypassRatio: -0.35,
        extraHitstopSec: 0,
      };
    }
    return {
      quality: 'normal',
      damageMult: 1.0,
      armorBypassRatio: 0,
      extraHitstopSec: 0,
    };
  }

  if (isHammerMaceOrAxe) {
    // Hammer / Mace / Axe: heavy head sweet-spot at 60%..98% reach; handle/haft sour-spot inside 42%
    if (rNorm >= 0.6 && rNorm <= 1.0 && angDiff <= 0.48) {
      return {
        quality: 'sweet',
        damageMult: 1.35,
        armorBypassRatio: 0.4,
        extraHitstopSec: 0.045,
      };
    }
    if (rNorm < 0.42) {
      return {
        quality: 'sour',
        damageMult: 0.72,
        armorBypassRatio: -0.35,
        extraHitstopSec: 0,
      };
    }
    return {
      quality: 'normal',
      damageMult: 1.0,
      armorBypassRatio: 0,
      extraHitstopSec: 0,
    };
  }

  // Swords / Blades / Daggers / Shields: upper-blade cutting sweet-spot at 55%..92% reach near center of swing
  if (rNorm >= 0.55 && rNorm <= 0.94 && angDiff <= 0.36) {
    return {
      quality: 'sweet',
      damageMult: 1.3,
      armorBypassRatio: 0.35,
      extraHitstopSec: 0.04,
    };
  }
  if (rNorm < 0.36) {
    return {
      quality: 'sour',
      damageMult: 0.78,
      armorBypassRatio: -0.25,
      extraHitstopSec: 0,
    };
  }
  return {
    quality: 'normal',
    damageMult: 1.0,
    armorBypassRatio: 0,
    extraHitstopSec: 0,
  };
}

/**
 * Linear piercing corridor test (for Short Spear, Avalon Lance, Stinger Thrust, Enraged Bors Lunge).
 * Checks forward projection along `angle` within `[-4, length]` and perpendicular distance `<= halfWidth`.
 */
export function isTargetInThrustCorridor(
  ox: number,
  oy: number,
  angle: number,
  length: number,
  halfWidth: number,
  tx: number,
  ty: number
): boolean {
  const rx = tx - ox;
  const ry = ty - oy;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const forward = rx * cos + ry * sin;
  const perp = Math.abs(-rx * sin + ry * cos);
  return forward >= -4 && forward <= length && perp <= halfWidth;
}

/**
 * Directional sector/arc test (for Long Sword slashes, Shotel cleaves, Hand Axe chops, Shield bashes).
 */
export function isTargetInDirectionalArc(
  ox: number,
  oy: number,
  angle: number,
  reach: number,
  arcSpan: number,
  tx: number,
  ty: number
): boolean {
  const dist = Math.hypot(tx - ox, ty - oy);
  if (dist > reach) return false;
  if (dist < 6 || arcSpan >= Math.PI * 1.85) return true;
  const targetAng = Math.atan2(ty - oy, tx - ox);
  return Math.abs(normalizeAngleDiff(targetAng, angle)) <= arcSpan * 0.5 + 0.16;
}

/**
 * Concentrated circular impact zone test centered at `forwardOffset` ahead of the attacker (for Mace slams & Ground tremors).
 */
export function isTargetInImpactZone(
  ox: number,
  oy: number,
  angle: number,
  forwardOffset: number,
  radius: number,
  tx: number,
  ty: number
): boolean {
  const ix = ox + Math.cos(angle) * forwardOffset;
  const iy = oy + Math.sin(angle) * forwardOffset;
  return Math.hypot(tx - ix, ty - iy) <= radius;
}
