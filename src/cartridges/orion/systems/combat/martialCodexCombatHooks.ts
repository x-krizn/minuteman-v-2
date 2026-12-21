/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Project Orion — v2.2.0 Martial Disciplines & Grandmaster Codices Combat Execution Hooks
 *
 * Bridges the 25 Foundational Martial Discipline nodes (`MD-1.1` through `MD-6.5C`),
 * `MD-2.4` Single-Arm Gyro-Torque Mastery 1H trade-offs (`+12%` Windup/Recovery, `-15%`
 * Melee Impulse), and the 18 Tier V Grandmaster Capstones (`G-01` through `G-18`) into
 * live combat execution using the canonical typed modifier profiles from
 * `database/progression/martialDisciplines.ts` and `database/progression/grandmasterCodices.ts`.
 *
 * Wiring:
 * - Called in `src/cartridges/orion/systems/combat/projectileSystem.ts` (basic attack tell,
 *   finisher recovery, melee impulse, armor shred, and damage scaling).
 * - Called in `src/cartridges/orion/systems/combat/skillExecution.ts` (skill tell scaling,
 *   melee impulse, Action 2/4/5 damage scaling, and post-hit martial/Grandmaster procs).
 * - Called in `src/cartridges/orion/systems/combat/damageSystem.ts` (Mode A/B parry window,
 *   `MD-4.3` 50% Guarded Strikes during attack frames, and `MD-6.4A` / Grandmaster A4
 *   counter-riposte retaliation).
 *
 * Removal:
 * - Delete this file and remove its single-line imports/calls from `projectileSystem.ts`,
 *   `skillExecution.ts`, and `damageSystem.ts`.
 */

import {
  evaluateActiveSpecialistStance,
  GrandmasterCapstoneDefinition,
  resolveActiveMartialDisciplineModifiers,
  ResolvedMartialDisciplineProfile,
} from '../../database/progression';
import type {
  ArmorState,
  DamageType,
  EnemyEntity,
  FrameState,
  OrionCombatContext,
  OrionState,
  ShieldState,
} from '../../types';
import { triggerEntityFlash } from './combatHelpers';

/**
 * Consolidated runtime combat multipliers and triggers derived from active `MD-1.1..MD-6.5C`
 * Martial Disciplines, `MD-2.4` 1H Gyro-Torque status, and active `G-01..G-18` Grandmaster
 * Codex Capstones.
 */
export interface MartialCombatSnapshot {
  profile: ResolvedMartialDisciplineProfile;
  tellDurationMult: number;
  finisherRecoveryMult: number;
  meleeImpulseMult: number;
  damageMult: number;
  armorThrIgnoreDelta: number;
  armorDurShredMult: number;
  parryWindowBonusSec: number;
  guardedStrikeActive: boolean;
  hasCounterRiposte: boolean;
  gyroTorque1HActive: boolean;
  activeGrandmaster: GrandmasterCapstoneDefinition | null;
}

/**
 * Resolves all active `v2.2.0` Martial Discipline (`MD-1.1..MD-6.5C`), `MD-2.4` Single-Arm
 * Gyro-Torque Mastery, and `G-01..G-18` Grandmaster Capstone combat modifiers for the
 * pilot's current frame state and weapon/action slot.
 * Does not mutate `state: OrionState`.
 */
export function resolveMartialCombatSnapshot(
  state: OrionState,
  options?: {
    actionSlot?: 1 | 2 | 3 | 4 | 5;
    isRanged?: boolean;
    isFinisher?: boolean;
  }
): MartialCombatSnapshot {
  const profile = resolveActiveMartialDisciplineModifiers(state);
  const specEval = evaluateActiveSpecialistStance(state);
  const activeGm =
    specEval.active && specEval.activeGrandmaster ? specEval.activeGrandmaster : null;
  const slot = options?.actionSlot;
  const isRanged = Boolean(options?.isRanged);

  let tellDurationMult = profile.gyroTorque1H.windupRecoveryMult;
  let finisherRecoveryMult =
    profile.gyroTorque1H.windupRecoveryMult * profile.meleeRecoveryMult;
  let meleeImpulseMult = profile.gyroTorque1H.meleeImpulseMult;
  let damageMult = 1.0;
  let armorThrIgnoreDelta = isRanged
    ? profile.rangedArmorThrIgnore
    : profile.thrustArmorThrIgnore;
  let armorDurShredMult = profile.armorDurShredMult;
  let parryWindowBonusSec = profile.parryWindowBonusSec;

  if (!isRanged) {
    if (options?.isFinisher) {
      meleeImpulseMult *= profile.finisherImpulseMult;
    }
    if (slot === 3) {
      meleeImpulseMult *= Math.max(
        profile.shieldChargeImpulseMult,
        profile.guardBreakImpulseMult
      );
    }
    if (profile.sidearmTwinLinkBcuMult > 0 && (options?.isFinisher || slot === 2)) {
      damageMult *= 1 + profile.sidearmTwinLinkBcuMult * 0.2;
    }
  } else {
    if (profile.rangedSweetspotMult > 1.0) {
      damageMult *= 1.03;
    }
    if (profile.blastWaveStaggerMult > 1.0) {
      meleeImpulseMult *= profile.blastWaveStaggerMult;
    }
  }

  // Pillar 6 Apex passive amplification (tactical mechanics lead; flat damage kept disciplined)
  if (profile.radiantCleaveEnabled && !isRanged && (options?.isFinisher || slot === 5)) {
    damageMult *= 1.05;
  }
  if (profile.radiantBarrageEnabled && isRanged) {
    damageMult *= 1.04;
  }
  if (profile.salvoLinkApexEnabled && slot === 5) {
    damageMult *= 1.06;
  }
  if (profile.lightstormConvergenceEnabled && slot === 5) {
    damageMult *= 1.06;
  }
  if (profile.quantumAssassinEnabled && slot === 5) {
    tellDurationMult *= 0.92;
    damageMult *= 1.07;
  }

  // Active Tier V Grandmaster Capstone (G-01..G-18) Action 2/4/5 upgrades
  if (activeGm) {
    const up = activeGm.actionUpgrades;
    if (slot === 2) {
      if (up.action2DamageMult) damageMult *= up.action2DamageMult;
      if (up.action2ArmorDurShredRatio) {
        armorDurShredMult *= 1 + up.action2ArmorDurShredRatio;
      }
      if (up.action2BypassGuard) armorThrIgnoreDelta += 6;
      if (up.action2PierceAndKnockdown) meleeImpulseMult *= 1.22;
    } else if (slot === 5) {
      if (up.action5DamageMult) damageMult *= up.action5DamageMult;
      if (up.action5ExtraArmorShredRatio) {
        armorDurShredMult *= 1 + up.action5ExtraArmorShredRatio;
      }
      if (up.action5GuardPiercing) armorThrIgnoreDelta += 8;
      if (up.action5PierceAndKnockdown) meleeImpulseMult *= 1.25;
    }
    if (
      up.action4ParryGrantsThrustTempoMult ||
      up.action4DeflectResetsAction2 ||
      up.action4DeflectResetsAction5 ||
      up.action4ReflectsProjectiles ||
      up.action4ChainsFreeAction2Daze
    ) {
      parryWindowBonusSec += 0.06;
    }
  }

  const isAttackingNow =
    (state.skillTellTimer || 0) > 0 || (state.skillActionTimer || 0) > 0;
  const guardedStrikeActive = Boolean(profile.guardedStrikesEnabled && isAttackingNow);

  const hasCounterRiposte = Boolean(
    profile.cleaveCounterSuppressionEnabled ||
      activeGm?.actionUpgrades.action4ChainsFreeAction2Daze ||
      activeGm?.actionUpgrades.action4DeflectResetsAction2 ||
      activeGm?.actionUpgrades.action4DeflectResetsAction5 ||
      activeGm?.actionUpgrades.action4ParryGrantsThrustTempoMult
  );

  return {
    profile,
    tellDurationMult: Number(Math.max(0.7, Math.min(1.3, tellDurationMult)).toFixed(3)),
    finisherRecoveryMult: Number(
      Math.max(0.7, Math.min(1.3, finisherRecoveryMult)).toFixed(3)
    ),
    meleeImpulseMult: Number(Math.max(0.65, Math.min(1.45, meleeImpulseMult)).toFixed(3)),
    damageMult: Number(Math.min(1.22, damageMult).toFixed(3)),
    armorThrIgnoreDelta,
    armorDurShredMult: Number(Math.min(1.75, armorDurShredMult).toFixed(3)),
    parryWindowBonusSec: Number(Math.min(0.18, parryWindowBonusSec).toFixed(3)),
    guardedStrikeActive,
    hasCounterRiposte,
    gyroTorque1HActive: profile.gyroTorque1H.activeIn1HGrip,
    activeGrandmaster: activeGm,
  };
}

/**
 * Executes post-hit secondary effects for Foundational Martial Disciplines (`MD-3.2`,
 * `MD-5.4`, `MD-6.3A..MD-6.5C`) and active Tier V Grandmaster Capstones (`G-01..G-18`)
 * when a player melee strike or skill hits an enemy.
 *
 * Mutates `state: OrionState` and `target: EnemyEntity`.
 */
export function applyMartialAndGrandmasterPostHit(
  state: OrionState,
  ctx: OrionCombatContext,
  target: EnemyEntity,
  snapshot: MartialCombatSnapshot,
  options?: {
    actionSlot?: 1 | 2 | 3 | 4 | 5;
    isRanged?: boolean;
    isFinisher?: boolean;
  }
): void {
  const { profile, activeGrandmaster } = snapshot;
  const slot = options?.actionSlot;
  const isRanged = Boolean(options?.isRanged);

  // MD-3.2 point-blank pommel daze (< 24px)
  if (!isRanged && profile.pointBlankDazeSec > 0) {
    const dist = Math.hypot(target.x - state.x, target.y - state.y);
    if (dist <= 24) {
      target.stun = Math.max(target.stun || 0, profile.pointBlankDazeSec);
    }
  }

  // MD-5.4 & MD-6.4B dorsal carrier cooldown refund & energy restore
  if (
    (isRanged && profile.carrierCooldownRefundOnRangedHitSec > 0) ||
    (!isRanged && profile.judgmentBatteryEnabled)
  ) {
    const refundSec = isRanged ? profile.carrierCooldownRefundOnRangedHitSec : 0.5;
    if (state.actionCooldowns) {
      for (const [k, cd] of Object.entries(state.actionCooldowns)) {
        if (cd > 0 && (k.includes('slot3') || k.includes('aux') || k.includes('carrier'))) {
          state.actionCooldowns[k] = Math.max(0, cd - refundSec);
        }
      }
    }
    if (!isRanged && profile.judgmentBatteryEnabled) {
      state.energy = Math.min(state.maxEnergy, state.energy + 6);
    }
  }

  // MD-6.3A Radiant Cleave wave / MD-6.4A suppression on finisher or Action 5
  if (profile.radiantCleaveEnabled && !isRanged && (options?.isFinisher || slot === 5)) {
    if (profile.cleaveCounterSuppressionEnabled) {
      target.shields.capacity = Math.max(0, target.shields.capacity - 12);
      target.stun = Math.max(target.stun || 0, 0.3);
    }
    ctx.spawnParticles(target.x, target.y, target.z + 10, 6, '#38bdf8', 'RADIANT CLEAVE');
  }

  // MD-6.5B Lightstorm Convergence 48px Radiant Shockwave on Action 5
  if (profile.lightstormConvergenceEnabled && slot === 5) {
    target.stun = Math.max(target.stun || 0, 0.45);
    ctx.spawnParticles(target.x, target.y, target.z + 12, 10, '#60a5fa', 'LIGHTSTORM');
  }

  // MD-6.5C Quantum Assassin explicit 2.0s Stealth & blink flash on Action 5
  if (profile.quantumAssassinEnabled && slot === 5) {
    state.actionCooldowns = state.actionCooldowns || {};
    if ((state.actionCooldowns['md_6_5c_icd'] || 0) <= 0) {
      state.stealthDrTimer = Math.max(state.stealthDrTimer || 0, 2.0);
      state.actionCooldowns['md_6_5c_icd'] = 16.0;
      triggerEntityFlash(target, '#c084fc', 0.18, 'crit');
      ctx.spawnParticles(target.x, target.y, target.z + 12, 10, '#c084fc', 'QUANTUM BLINK');
    }
  }

  // Active Tier V Grandmaster Capstone (G-01..G-18) Action 2 & Action 5 triggers
  if (activeGrandmaster) {
    const up = activeGrandmaster.actionUpgrades;
    if (slot === 2) {
      if (up.action2HeatVent) {
        state.heat = Math.max(0, state.heat - up.action2HeatVent);
      }
      if (up.action2PierceAndKnockdown) {
        target.knockdownTimer = Math.max(target.knockdownTimer || 0, 0.85);
      }
      if (up.action2ResetsAction5 && state.actionCooldowns) {
        for (const key of Object.keys(state.actionCooldowns)) {
          if (key.includes('skill_5') || key.endsWith('_4')) {
            state.actionCooldowns[key] = 0;
          }
        }
      }
    } else if (slot === 5) {
      if (up.action5GuardBreakStunSec) {
        target.stun = Math.max(target.stun || 0, up.action5GuardBreakStunSec);
      }
      if (up.action5PierceAndKnockdown) {
        target.knockdownTimer = Math.max(target.knockdownTimer || 0, 1.0);
      }
      if (up.action5SingularityPullPx && up.action5SingularityPullPx > 0) {
        const pullAng = Math.atan2(state.y - target.y, state.x - target.x);
        target.knockbackVx = (target.knockbackVx || 0) + Math.cos(pullAng) * 65;
        target.knockbackVy = (target.knockbackVy || 0) + Math.sin(pullAng) * 65;
      }
      ctx.spawnParticles(
        target.x,
        target.y,
        target.z + 12,
        8,
        '#fbbf24',
        `${activeGrandmaster.nodeCode} GRANDMASTER`
      );
    }
  }
}

/**
 * Executes `MD-6.4A` Cleave Counter and Tier V Grandmaster `A4` parry/guard counter-riposte
 * retaliation when the pilot lands a Mode B Timed Parry or Guard Counter.
 *
 * Mutates `state: OrionState` and `attacker: EnemyEntity`.
 */
export function applyMartialAndGrandmasterParryRetaliation(
  state: OrionState,
  ctx: OrionCombatContext,
  attacker: EnemyEntity,
  snapshot: MartialCombatSnapshot,
  applyDamageFn: (
    shields: ShieldState,
    armor: ArmorState,
    frame: FrameState,
    rawDamage: number,
    damageType: DamageType,
    spawnParticles?: (count: number, color: string, label: string) => void,
    options?: {
      hitQuality?: 'sweet' | 'normal' | 'sour';
      armorBypassRatio?: number;
      onFlash?: (color: string, durationSec: number, kind: string) => void;
    }
  ) => void
): boolean {
  const activeGm = snapshot.activeGrandmaster;
  if (!snapshot.hasCounterRiposte && !activeGm) return false;

  if (activeGm) {
    const up = activeGm.actionUpgrades;
    if (up.action4HeatVent) {
      state.heat = Math.max(0, state.heat - up.action4HeatVent);
    }
    if (up.action4ShieldRestore && !state.shields.overloaded) {
      state.shields.capacity = Math.min(
        state.shields.maxCapacity,
        state.shields.capacity + up.action4ShieldRestore
      );
    }
    if (up.action4ResetsBoostDash) {
      state.boosterCooldown = 0;
    }
    if (up.action4ReloadMagRatio && up.action4ReloadMagRatio > 0) {
      state.ammo = Math.min(
        state.maxAmmo,
        state.ammo + Math.max(1, Math.round(state.maxAmmo * up.action4ReloadMagRatio))
      );
    }
    if (up.action4AppliesOpticPaintBonus) {
      state.opticMarkTimer = Math.max(state.opticMarkTimer || 0, 5.0);
    }
    if ((up.action4DeflectResetsAction2 || up.action4DeflectResetsAction5) && state.actionCooldowns) {
      for (const key of Object.keys(state.actionCooldowns)) {
        if (up.action4DeflectResetsAction2 && (key.includes('skill_2') || key.endsWith('_1'))) {
          state.actionCooldowns[key] = 0;
        }
        if (up.action4DeflectResetsAction5 && (key.includes('skill_5') || key.endsWith('_4'))) {
          state.actionCooldowns[key] = 0;
        }
      }
    }
  }

  if (!snapshot.hasCounterRiposte) return Boolean(activeGm);

  const riposteAngle = Math.atan2(attacker.y - state.y, attacker.x - state.x);
  state.bladeTrails = state.bladeTrails || [];
  state.bladeTrails.push({
    x: state.x,
    y: state.y,
    z: state.z,
    angle: riposteAngle,
    arcSpan: Math.PI * 1.05,
    radius: 42,
    style: 'slash',
    color: activeGm ? '#fbbf24' : '#38bdf8',
    coreColor: '#fffbeb',
    life: 0.24,
    maxLife: 0.24,
  });
  const riposteDmg = activeGm ? 32 : 26;
  applyDamageFn(
    attacker.shields,
    attacker.armor,
    attacker.frame,
    riposteDmg,
    'Impact',
    (count, color) => ctx.spawnParticles(attacker.x, attacker.y, attacker.z + 8, count, color, ''),
    {
      hitQuality: 'sweet',
      armorBypassRatio: 0.35,
      onFlash: (color, dur, kind) => triggerEntityFlash(attacker, color, dur, kind),
    }
  );
  if (snapshot.profile.cleaveCounterSuppressionEnabled) {
    attacker.shields.capacity = Math.max(0, attacker.shields.capacity - 12);
  }
  ctx.spawnParticles(
    attacker.x,
    attacker.y,
    attacker.z + 12,
    8,
    activeGm ? '#fbbf24' : '#38bdf8',
    activeGm ? `${activeGm.nodeCode} COUNTER!` : 'CLEAVE COUNTER!'
  );
  return true;
}
