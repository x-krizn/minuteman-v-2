/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { soundSystem } from '../../../../engine/core/soundSystem';
import { resolveEnemyLoadoutCombatProfile } from '../../database/enemies/belldor/enemyLoadouts';
import {
  doesPilotMeetFeatEquipmentRequirement,
  evaluateActiveSpecialistStance,
  getActiveLegendaryEngineHooks,
  getWeaponGemCombatModifiers,
  normalizeCanonicalFeatId,
  resolveActiveAction4DefensiveMode,
  resolveEquippedHardwareStats,
} from '../../database/progression';
import {
  ArmorState,
  DamageType,
  EnemyEntity,
  FrameState,
  OrionCombatContext,
  OrionState,
  ShieldState,
} from '../../types';
import {
  computeMeleeImpulse,
  computeMomentumFraction,
  formatInertiaOutcomeLabel,
  resolveEnemyInertiaProfile,
  resolveHitInertia,
  resolvePlayerInertiaProfile,
} from '../inertiaSystem';
import {
  applyParryThermalVent,
  resolveReactorEquipmentBiasEnergyMult,
  triggerActiveReactorLoading,
  triggerZeroEnergyCollapse,
} from '../playerSystem';
import {
  isTargetInDirectionalArc,
  isTargetInImpactZone,
  isTargetInThrustCorridor,
  PositionalHitQuality,
  triggerEntityFlash,
} from './combatHelpers';
import {
  BASE_ZERO_ENERGY_REBOOT_RATIO,
  computeShieldAbsorptionRatio,
  isAdvancedEnergyShieldState,
  ZERO_ENERGY_HEAT_SPIKE,
  ZERO_ENERGY_POWER_TRIP_SEC,
} from './energyShieldLogic';
import {
  applyMartialAndGrandmasterParryRetaliation,
  resolveMartialCombatSnapshot,
} from './martialCodexCombatHooks';

/**
 * Duration in seconds (`0.34` `s`) after raising a shield during which incoming hits trigger a Perfect Block (`mechanics-v1.md §5`).
 */
export const PERFECT_BLOCK_WINDOW_SEC = 0.34;

/**
 * Type contract for `DamageLayerOptions` (damage layer options) in `damageSystem.ts`.
 */
export interface DamageLayerOptions {
  /** Positional accuracy armor bypass ratio (+0.40 on sweet-spot crit, -0.35 on sour-spot glance) */
  armorBypassRatio?: number;
  /** Positional accuracy hit quality ('sweet' | 'normal' | 'sour') */
  hitQuality?: PositionalHitQuality;
  /** Flat Armor Threshold (THR) penetration delta from weapon components */
  thrPierceDelta?: number;
  /** Layer 2 Armor Durability (DUR) shred multiplier from weapon components */
  durShredMultiplier?: number;
  /** Layer 1 Shield damage multiplier from weapon components */
  shieldDamageMultiplier?: number;
  /** Optional extra seconds added to an energy shield's no-damage recharge delay on hit */
  shieldRegenDebuffSec?: number;
  /** True when Excalibur's Sovereign's Decree or 4.X3 Dimensional Strike bypasses Layer 1 Shields */
  bypassShields?: boolean;
  /** True when defender is actively guarding with a Physical Shield within their frontal guard cone (or passive 50% dash/fire guard) */
  activePhysicalGuard?: boolean;
  /** Multiplier for Physical Shield flat Guard Value (1.0 for held Action 4 Mode A, 0.5 for 0.2 Momentum Guard / M-02 Guarded Fire) */
  physicalGuardMultiplier?: number;
  /** Defender Stability (S) used for Physical Shield Posture drain and Guard-Break Stun calculation */
  defenderStability?: number;
  /** Multiplier on Guard-Break Stun duration from Physical Shield components/gems */
  guardBreakStunMult?: number;
  /** Optional incoming impact impulse J for Physical Shield Posture drain */
  incomingImpulseJ?: number;
  /** True when 2.B3 Barrier Network is active (-25% Beam/Wave/Blast while Energy Shield Pool > 50%) */
  hasBarrierNetwork?: boolean;
  /** True when Rhomboid Bulwark Array (shield_09_rhom) is equipped (-20% Blast/Beam against Energy Shield Pool) */
  hasRhomboidBulwark?: boolean;
  /** Callback invoked when Physical Shield Guard Posture reaches 0 and breaks guard */
  onGuardBreak?: (stunDurationSec: number) => void;
  /** Callback invoked when Advanced Energy Shield Pool transitions from > 0 to 0 */
  onEnergyShieldBreak?: () => void;
  /** Callback invoked when Class II Energy Shield absorbs damage (receives Reactor Energy drained). */
  onEnergyHitAbsorbed?: (energyDrained: number) => void;
  /** Optional Reactor Energy bus adapter for direct Class II Energy Shield coupling (player/enemy parity). */
  energyBus?: {
    energy: number;
    maxEnergy: number;
    drainEnergy: (amount: number) => { depleted: boolean };
    onZeroEnergyBreak: () => void;
  };
  /** Optional per-hit Frame Integrity damage cap used for Boss (35% max HP) and Elite (50% max HP) anti-one-shot guardrails */
  maxFrameDamageCap?: number;
  /** Callback invoked when Class I Basic Aether Field absorbs a hit (`v2.1.1` §1.1 `2 E` per hit draw) */
  onBasicFieldHit?: (rawShave: number) => {
    actualShave: number;
    brokeFromZeroEnergy: boolean;
  };
  /** Optional callback to trigger a sprite silhouette flash frame on the defender */
  onFlash?: (color: string, durationSec: number, kind: string) => void;
}

/**
 * Applies Hard Crowd Control (`Stun`, `Knockdown`, `Petrify`, `Guard-Break Stun`) with the
 * `v2.1.1` §3 Global `6.0s` Rolling Diminishing Returns Window (`1st = 100%`, `2nd = 50%`, `3rd = 0% + 3.0s Unstoppable Grace`).
 */
export function applyHardCrowdControl(
  target: EnemyEntity | OrionState,
  baseDurationSec: number,
  kind: 'stun' | 'knockdown' | 'petrify',
  options?: {
    bypassBossImmunityFirstHit?: boolean;
    ctx?: OrionCombatContext;
    x?: number;
    y?: number;
    z?: number;
  }
): number {
  if (baseDurationSec <= 0) return 0;

  const currentCount = (target.ccDrWindowTimer || 0) > 0 ? target.ccDrCount || 0 : 0;
  const isUnstoppable = (target.unstoppableTimer || 0) > 0;
  if (isUnstoppable && !(options?.bypassBossImmunityFirstHit && currentCount === 0)) {
    return 0;
  }

  const nextCount = currentCount + 1;
  let durationMult = 1.0;

  if (nextCount === 1) {
    durationMult = 1.0;
    target.ccDrCount = 1;
    target.ccDrWindowTimer = 6.0;
  } else if (nextCount === 2) {
    durationMult = 0.5;
    target.ccDrCount = 2;
    target.ccDrWindowTimer = 6.0;
  } else {
    durationMult = 0;
    target.ccDrCount = 0;
    target.ccDrWindowTimer = 0;
    target.unstoppableTimer = 3.0;
    if (options?.ctx && typeof options.x === 'number' && typeof options.y === 'number') {
      options.ctx.spawnParticles(
        options.x,
        options.y,
        (options.z || 0) + 10,
        7,
        '#f59e0b',
        'UNSTOPPABLE (3.0S)'
      );
    }
    return 0;
  }

  const effDur = Number((baseDurationSec * durationMult).toFixed(2));
  if (effDur <= 0) return 0;

  if (kind === 'petrify' && 'petrifiedTimer' in target) {
    target.petrifiedTimer = Math.max(target.petrifiedTimer || 0, effDur);
    target.stun = Math.max(target.stun || 0, effDur);
    target.state = 'stagger';
    target.stateTimer = Math.max(target.stateTimer || 0, effDur);
    target.stateMaxTimer = Math.max(target.stateMaxTimer || 0, effDur);
    target.comboChainPending = null;
    target.activeGuardTimer = 0;
    target.activeManeuverId = undefined;
  } else if (kind === 'knockdown') {
    target.knockdownTimer = Math.max(target.knockdownTimer || 0, effDur);
    if ('comboChainPending' in target) {
      target.comboChainPending = null;
      target.activeGuardTimer = 0;
      target.activeManeuverId = undefined;
    }
  } else if ('stun' in target) {
    target.stun = Math.max(target.stun || 0, effDur);
    target.state = 'stagger';
    target.stateTimer = Math.max(target.stateTimer || 0, effDur);
    target.stateMaxTimer = Math.max(target.stateMaxTimer || 0, effDur);
    target.comboChainPending = null;
    target.activeGuardTimer = 0;
    target.activeManeuverId = undefined;
  } else if ('staggerRecoveryTimer' in target) {
    target.staggerRecoveryTimer = Math.max(target.staggerRecoveryTimer || 0, effDur);
  }

  return effDur;
}

/**
 * Computes the `v2.1.1` §4 (`Rule P-08` Amendment) multiplicative non-guard Damage Reduction
 * multiplier across all active percentage DR sources, enforcing a hard cap of `35%` total DR
 * (`multiplier >= 0.65`).
 */
export function computeCappedPlayerNonGuardDamageMultiplier(
  state: OrionState,
  incomingDamageType: DamageType
): number {
  const equipped = (state.equippedFeats || [])
    .map((fid) => normalizeCanonicalFeatId(fid))
    .filter((fid) => doesPilotMeetFeatEquipmentRequirement(state, fid).met);

  let product = 1.0;

  // 4.A2 Healing Shadow / 4.V2 Veil of Mercy during stealth/shroud: -18%
  if (
    ((state.stealthDrTimer || 0) > 0 || (state.darkMatterConcealmentTimer || 0) > 0) &&
    (equipped.includes('healing_shadow') || equipped.includes('veil_of_mercy'))
  ) {
    product *= 0.82;
  }

  // 0.b Momentum Guard while dashing, continuous boosting, or 1.0s post-dash: -18%
  if (
    (state.isBoosterDashing ||
      state.isContinuousBoosting ||
      (state.momentumGuardPostDashTimer || 0) > 0) &&
    equipped.includes('momentum_guard')
  ) {
    product *= 0.82;
  }

  // 0.c1 Siege Shielding: >= 0.75s stationary root while Siege stance active grants -25% DR (capped at 35%)
  if (
    state.siegeShieldingActive ||
    (equipped.includes('siege_shielding') &&
      (state.activeMobilityStance === 'shock_dampening' ||
        state.activeMobilityStance === 'artillery_assist') &&
      (state.stationaryAnchorTimer || 0) >= 0.75)
  ) {
    product *= 0.75;
  }

  // 2.V2 Hardening Light (-20%) or 2.B2 Empowered Ward (-12%) while Shields active
  if (state.shields.capacity > 0) {
    if (equipped.includes('hardening_light')) {
      product *= 0.8;
    } else if (equipped.includes('empowered_ward')) {
      product *= 0.88;
    }
  }

  // 2.A2 Siege Ward: -20% Blast/Impact damage while stationary or guarding
  if (
    equipped.includes('siege_ward') &&
    (incomingDamageType === 'Impact' || incomingDamageType === 'Blast') &&
    (Math.hypot(state.vx || 0, state.vy || 0) < 6 || state.isHoldingBlock)
  ) {
    product *= 0.8;
  }

  // 3.X2 Martyr's Resolve: -20% damage taken when Frame Integrity <= 80
  if (equipped.includes('martyrs_resolve') && state.frame.integrity <= 80) {
    product *= 0.8;
  }

  // Legendary weapon frame DR hooks (-20%)
  const activeHooks = getActiveLegendaryEngineHooks(state);
  const isInActiveHitFrames =
    state.activeSkillSlot !== null &&
    (state.skillTellTimer || 0) <= 0 &&
    (state.skillActionTimer || 0) > 0;
  if (
    (!isInActiveHitFrames && activeHooks.has('DR_OUTSIDE_ACTIVE_HIT_FRAMES')) ||
    (isInActiveHitFrames && activeHooks.has('DR_DURING_ACTIVE_HIT_FRAMES'))
  ) {
    product *= 0.8;
  }

  // Hard cap: DR_total <= 0.35 -> damage multiplier >= 0.65
  return Math.max(0.65, product);
}

/**
 * Restores the player's Layer 1 Shield state according to the v2.1 / v2.1.1 Three-Class Shield System:
 * - In `'advanced_energy'` mode: restores `amount` to `energyPool` (`capacity`) and optionally ends break cooldown.
 * - In `'basic_field'` mode: re-ignites a broken Basic Aether Field when `canReigniteBrokenBasicField` is true, and optionally grants overload-break immunity.
 * - Optionally restores `guardPosture` on equipped Physical Shields.
 */
export function restorePlayerLayer1Shield(
  state: OrionState,
  amount: number,
  options?: {
    canReigniteBrokenBasicField?: boolean;
    endEnergyCooldown?: boolean;
    resetRechargeDelay?: boolean;
    restoreGuardPosture?: boolean;
    postureAmount?: number;
    overloadImmunitySec?: number;
  }
): void {
  const s = state.shields;
  const isAdv = s.mode === 'advanced_energy';

  if (isAdv) {
    // Class II Redux: discrete generation pulses & restores feed Reactor Energy directly
    const maxE = Math.max(1, state.maxEnergy || 100);
    if (options?.endEnergyCooldown && (s.energyPhase === 'cooldown' || s.overloaded)) {
      s.energyPhase = 'active';
      s.cooldownTimer = 0;
      s.overloaded = false;
      s.overloadTimer = 0;
      s.rechargeDelay = 0;
    }
    state.energy = Math.min(maxE, (state.energy ?? 0) + Math.max(0, amount));
    if (state.reactorSystem) {
      state.reactorSystem.energy = state.energy;
      state.reactorSystem.storedEnergy = state.energy;
    }
    s.maxCapacity = maxE;
    s.maxEnergyPool = maxE;
    if (s.energyPhase !== 'cooldown' && !s.overloaded) {
      s.capacity = state.energy;
      s.energyPool = state.energy;
    }
  } else {
    const basicVal = Math.max(1, s.basicValue ?? s.maxCapacity ?? 1);
    if (options?.canReigniteBrokenBasicField) {
      s.basicBroken = false;
      s.overloaded = false;
      s.basicBreakTimer = 0;
      s.basicReigniteTimer = 0;
      s.overloadTimer = 0;
      s.maxCapacity = basicVal;
      s.capacity = basicVal;
    }
    if (options?.overloadImmunitySec && options.overloadImmunitySec > 0) {
      s.basicOverloadImmuneTimer = Math.max(
        s.basicOverloadImmuneTimer || 0,
        options.overloadImmunitySec
      );
    }
  }

  if (options?.restoreGuardPosture) {
    const maxPosture = s.maxGuardPosture || 100;
    const pGain = options.postureAmount ?? Math.max(15, amount);
    s.guardPosture = Math.min(maxPosture, (s.guardPosture ?? maxPosture) + pGain);
  }
}

/**
 * Triggers the radial blind/stagger flash when an Advanced Energy Shield breaks while
 * `TI-350 Radiant Corona` (`shield_06_corona` / `ti350_radiant_corona`) or `2.B1 Radiant Ward Flare` is active.
 */
export function triggerEnergyShieldBreakFlare(
  state: OrionState,
  ctx?: OrionCombatContext
): void {
  const slot3Id = state.equipmentSlots?.slot3 || '';
  const hasRadiantCorona =
    slot3Id.includes('shield_06_corona') || slot3Id.includes('ti350_radiant_corona');
  const equipped = (state.equippedFeats || [])
    .map((fid) => normalizeCanonicalFeatId(fid))
    .filter((fid) => doesPilotMeetFeatEquipmentRequirement(state, fid).met);
  const hasWardFlare =
    equipped.includes('radiant_ward_flare') || equipped.includes('reactive_overload');
  const prismDamage = Math.max(0, state.shields.breakShockwaveDamage || 0);
  const prismRadius = Math.max(0, state.shields.breakShockwaveRadiusPx || 0);

  if (!hasRadiantCorona && !hasWardFlare && prismDamage <= 0) return;

  const blindSec = hasRadiantCorona && hasWardFlare ? 2.5 : hasRadiantCorona ? 1.5 : 1.1;
  const flareRadius = Math.max(
    hasRadiantCorona && hasWardFlare ? 54 : hasRadiantCorona || hasWardFlare ? 38 : 0,
    prismDamage > 0 ? prismRadius : 0
  );
  for (const target of state.enemies) {
    if (target.frame.integrity <= 0 || target.isSubmerged) continue;
    if (target.type === 'town_npc' && target.npcDisposition !== 'feral') continue;
    const dist = Math.hypot(target.x - state.x, target.y - state.y);
    if ((hasRadiantCorona || hasWardFlare) && dist <= flareRadius) {
      applyHardCrowdControl(target, blindSec, 'stun', {
        ctx,
        x: target.x,
        y: target.y,
        z: target.z,
      });
      if (hasWardFlare) {
        applyDamageToLayers(target.shields, target.armor, target.frame, 14, 'Pulse');
      }
    }
    if (prismDamage > 0 && dist <= prismRadius) {
      applyDamageToLayers(target.shields, target.armor, target.frame, prismDamage, 'Pulse');
    }
  }
  if (prismDamage > 0) {
    state.bladeTrails = state.bladeTrails || [];
    state.bladeTrails.push({
      x: state.x,
      y: state.y,
      z: state.z,
      angle: 0,
      arcSpan: Math.PI * 2,
      radius: prismRadius,
      style: 'shockwave',
      color: '#38bdf8',
      coreColor: '#e0f2fe',
      life: 0.24,
      maxLife: 0.24,
    });
  }
  ctx?.spawnParticles(
    state.x,
    state.y,
    state.z + 10,
    10,
    '#38bdf8',
    prismDamage > 0
      ? `PRISM SHOCKWAVE (${prismDamage} PULSE)!`
      : hasRadiantCorona
        ? 'CORONA BLIND FLARE!'
        : 'WARD FLARE!'
  );
}

const BOSS_ENEMY_TYPES = new Set<string>([
  'bedivere_knight',
  'percival_knight',
  'tristan_knight',
  'bors_knight',
  'lady_of_the_lake',
  'bog_wurm_queen',
  'bog_wurm_hivelord',
]);

const ELITE_ENEMY_TYPES = new Set<string>([
  'camelot_knight',
  'camelot_duelist_knight',
  'camelot_siege_knight',
  'orc_warrior',
]);

/**
 * Computes the single-hit Frame Integrity damage cap for an enemy to prevent endgame boss and elite one-shots
 * while keeping normal trash enemies responsive:
 * - Bosses (`isBoss`, named boss types, or `maxIntegrity >= 180`): `35%` of `maxIntegrity` per hit.
 * - Elites (`camelot_knight`, `camelot_duelist_knight`, `camelot_siege_knight`, `orc_warrior`, or `maxIntegrity >= 90`): `50%` of `maxIntegrity` per hit.
 * - Standard enemies: uncapped (`undefined`).
 */
export function resolveEnemyPerHitIntegrityCap(
  target: Pick<EnemyEntity, 'type' | 'frame'> & { isBoss?: boolean }
): number | undefined {
  const maxHp = Math.max(1, target.frame.maxIntegrity || 1);
  if (target.isBoss || BOSS_ENEMY_TYPES.has(target.type) || maxHp >= 180) {
    return Math.max(1, Math.ceil(maxHp * 0.35));
  }
  if (ELITE_ENEMY_TYPES.has(target.type) || maxHp >= 90) {
    return Math.max(1, Math.ceil(maxHp * 0.5));
  }
  return undefined;
}

// [ORION-ANCHOR: COMBAT-DEFENSE-MATH]
/**
 * Canonical 6 Damage Types (`Impact`, `Pierce`, `Blast`, `Beam`, `Pulse`, `Wave`)
 * × 3 Defense Layers (`v2.1` / `v2.1.1` Three-Class Shields, `Armor` [`Ablative`, `Reactive`, `Hardened`, `Layered`], `Frame Integrity`).
 */
export function applyDamageToLayers(
  shields: ShieldState,
  armor: ArmorState,
  frame: FrameState,
  rawDamage: number,
  damageType: DamageType,
  spawnParticles?: (count: number, color: string, label: string) => void,
  options?: DamageLayerOptions
): { absorbedByShield: number; stoppedByArmor: boolean; frameDamage: number } {
  const postModDamage = Math.max(1, rawDamage);
  let remaining = postModDamage;
  let absorbedByShield = 0;
  let stoppedByArmor = false;
  let frameDamage = 0;
  const hitQuality = options?.hitQuality || 'normal';
  const armorBypassRatio = options?.armorBypassRatio || 0;
  const thrPierceDelta = options?.thrPierceDelta || 0;
  const compDurShredMult = options?.durShredMultiplier ?? 1.0;
  const compShieldDmgMult = options?.shieldDamageMultiplier ?? 1.0;

  const isAdvancedEnergy = isAdvancedEnergyShieldState(shields);

  // 1. LAYER 1 SHIELD & ACTIVE GUARD RESOLUTION (v2.1 / v2.1.1 Three-Class Shield Architecture)
  // Step 1: Layer 1 Bypass Evaluation (Excalibur BYPASS_LAYER1_SHIELDS or 4.X3 Dimensional Strike)
  if (!options?.bypassShields) {
    if (isAdvancedEnergy) {
      // Branch A — Class II Energy Shield Redux (Direct Reactor Energy Drain via shieldAbsorptionRatio)
      const bus = options?.energyBus;
      const maxEnergy = Math.max(
        1,
        bus ? bus.maxEnergy : (shields.maxEnergyPool ?? shields.maxCapacity ?? 1)
      );
      if (!shields.overloaded && shields.energyPhase === 'cooldown') {
        shields.cooldownTimer = 0;
        shields.overloadTimer = 0;
        shields.energyPhase = 'active';
      }
      const availableEnergy = Math.max(0, bus ? bus.energy : shields.capacity);
      shields.maxEnergyPool = maxEnergy;
      shields.maxCapacity = maxEnergy;
      shields.rechargeDelay = 0;

      if (availableEnergy > 0 && shields.energyPhase !== 'cooldown' && !shields.overloaded) {
        let energyHit = remaining;
        // Rhomboid Bulwark Array (-20% Blast and Beam damage while Class II shield is active)
        if (options?.hasRhomboidBulwark && (damageType === 'Blast' || damageType === 'Beam')) {
          energyHit = Math.max(1, Math.round(energyHit * 0.8));
        }
        // 2.B3 Barrier Network (-25% Beam, Wave, and Blast while Reactor Energy > 50%)
        if (
          options?.hasBarrierNetwork &&
          availableEnergy > maxEnergy * 0.5 &&
          (damageType === 'Beam' || damageType === 'Wave' || damageType === 'Blast')
        ) {
          energyHit = Math.max(1, Math.round(energyHit * 0.75));
        }

        const ratio = computeShieldAbsorptionRatio(shields.absorptionRatio ?? 0.95, 0);
        const energyLost = Math.max(1, Math.round(energyHit * compShieldDmgMult * ratio));

        if (energyLost >= availableEnergy) {
          // 0-Energy collapse: absorb partial damage proportional to remaining energy, then trigger Break CD + Power Trip
          const absorbedFraction = Math.max(0, Math.min(1, availableEnergy / Math.max(1, energyLost)));
          const absorbedDmg = Math.min(energyHit, Math.round(energyHit * absorbedFraction));
          if (bus) {
            bus.drainEnergy(availableEnergy);
          }
          shields.capacity = 0;
          shields.energyPool = 0;
          shields.energyPhase = 'cooldown';
          shields.overloaded = true;
          shields.rechargeDelay = 0;
          const cdSec = Math.max(0.5, shields.cooldownDuration ?? shields.breakCooldownBaseSec ?? 2.5);
          shields.cooldownTimer = cdSec;
          shields.overloadTimer = cdSec;
          absorbedByShield += Math.min(remaining, absorbedDmg);
          remaining = Math.max(0, energyHit - absorbedDmg);
          options?.onEnergyHitAbsorbed?.(availableEnergy);
          bus?.onZeroEnergyBreak();
          spawnParticles?.(10, '#c084fc', '0E SHIELD BREAK');
          options?.onFlash?.('#c084fc', 0.18, 'shield_break');
          options?.onEnergyShieldBreak?.();
        } else {
          // Shield holds: drain Reactor Energy directly, absorb 100% of hit
          if (bus) {
            bus.drainEnergy(energyLost);
          }
          const nextEnergy = Math.max(0, availableEnergy - energyLost);
          shields.capacity = nextEnergy;
          shields.energyPool = nextEnergy;
          shields.energyPhase = 'active';
          absorbedByShield += remaining;
          remaining = 0;
          options?.onEnergyHitAbsorbed?.(energyLost);
          const shieldColor = damageType === 'Pulse' ? '#38bdf8' : '#77c7ff';
          spawnParticles?.(5, shieldColor, '');
          options?.onFlash?.('#38bdf8', 0.1, 'shield');
          return { absorbedByShield, stoppedByArmor: false, frameDamage: 0 };
        }
      }
    } else {
      // Branch B — Basic Aether Field + Optional Physical Shield Active Guard
      if (!shields.overloaded && shields.basicBroken && shields.capacity > 0) {
        shields.basicBroken = false;
        shields.basicBreakTimer = 0;
      }
      const basicVal = Math.max(
        1,
        shields.basicValue ?? Math.max(2, Math.round((shields.maxCapacity || 8) * 0.25))
      );
      const overloadLimit = Math.max(
        basicVal + 1,
        shields.basicOverloadLimit ?? basicVal * 2
      );
      shields.basicValue = basicVal;
      shields.basicOverloadLimit = overloadLimit;

      if (!shields.basicBroken && !shields.overloaded && shields.capacity > 0) {
        const rawDisrupt = Math.min(remaining, basicVal);
        const basicHitRes = options?.onBasicFieldHit
          ? options.onBasicFieldHit(rawDisrupt)
          : { actualShave: rawDisrupt, brokeFromZeroEnergy: false };
        const basicDisrupt = Math.min(remaining, basicHitRes.actualShave);
        remaining = Math.max(0, remaining - basicDisrupt);
        absorbedByShield += basicDisrupt;

        // Overload Break Rule (§2.2 & v2.1.1 §1.1–§1.2): single hit whose post-modifier damage > 2x Basic Field Value, OR < 2E low-energy collapse, breaks the field for 5.0s base recovery
        if (
          basicHitRes.brokeFromZeroEnergy ||
          (postModDamage > overloadLimit && (shields.basicOverloadImmuneTimer || 0) <= 0)
        ) {
          shields.basicBroken = true;
          shields.overloaded = true;
          shields.capacity = 0;
          shields.basicBreakDuration = 5.0;
          shields.basicBreakTimer = 5.0;
          shields.overloadTimer = 5.0;
          shields.basicReigniteTimer = 0;
          if (!basicHitRes.brokeFromZeroEnergy) {
            spawnParticles?.(9, '#c084fc', 'FIELD OVERLOAD!');
            options?.onFlash?.('#c084fc', 0.16, 'shield_break');
          }
        }
      }
    }

    // Physical Shield Active Guard (stacks with Basic Aether Field flat disruption)
    const guardMult = options?.physicalGuardMultiplier ?? 1.0;
    const rawGuardVal =
      shields.physicalGuardValue ??
      (!shields.mode && shields.type === 'physical'
        ? Math.max(2, Math.round((shields.maxCapacity || 10) * 0.2))
        : 0);
    const guardVal = Math.max(0, Math.round(rawGuardVal * guardMult));

    if (options?.activePhysicalGuard && guardVal > 0 && remaining > 0) {
      const guardDisrupt = Math.min(remaining, guardVal);
      remaining = Math.max(0, remaining - guardDisrupt);
      absorbedByShield += guardDisrupt;
      shields.guardIdleTimer = 0;

      // Guard Posture drain only applies during held Mode A block (guardMult >= 1.0) and when not Aegis UNBREAKABLE_DIRECTIONAL_GUARD
      if (guardMult >= 1.0 && !shields.unbreakableGuard) {
        const S = options?.defenderStability ?? 20;
        const rawImpulse = options?.incomingImpulseJ
          ? options.incomingImpulseJ * 0.18
          : postModDamage * 0.55;
        const postureDrain = Math.max(3, Math.round(rawImpulse - S * 0.22));
        const maxPosture = shields.maxGuardPosture || 100;
        const curPosture = shields.guardPosture ?? maxPosture;
        shields.guardPosture = Math.max(0, curPosture - postureDrain);

        if (shields.guardPosture <= 0) {
          const baseStun = Math.max(0.45, Math.min(1.6, 1.6 - 0.015 * S));
          const stunSec = Number(
            (baseStun * (options?.guardBreakStunMult ?? 1.0)).toFixed(2)
          );
          spawnParticles?.(10, '#f97316', 'GUARD BROKEN!');
          options?.onFlash?.('#f97316', 0.22, 'stagger');
          options?.onGuardBreak?.(stunSec);
        }
      }
    }

    if (remaining <= 0) {
      spawnParticles?.(5, '#38bdf8', '');
      options?.onFlash?.('#38bdf8', 0.1, 'shield');
      return { absorbedByShield, stoppedByArmor: false, frameDamage: 0 };
    }
  } else if (isAdvancedEnergy) {
    // Class II Redux retires the 10s standby wait; bypassing shields leaves Reactor Energy untouched
    shields.rechargeDelay = 0;
  }

  // 2. ARMOR LAYER (Ablative, Reactive, Hardened, Layered vs 6 Damage Types)
  if (armor.durability > 0 && remaining > 0) {
    const armorType = armor.type || 'Reactive';

    // Durability Shred Multiplier: Blast & Impact dent physical plating heavily; Ablative sheds outer layers faster
    let durShredMult =
      damageType === 'Blast'
        ? 0.48
        : damageType === 'Impact'
          ? 0.38
          : damageType === 'Beam'
            ? 0.34
            : 0.26;
    if (armorType === 'Ablative') {
      durShredMult *= 1.25;
    } else if (armorType === 'Hardened' && (damageType === 'Pierce' || damageType === 'Pulse')) {
      durShredMult *= 0.8;
    }
    if (hitQuality === 'sweet') {
      durShredMult *= 1.25;
    }
    durShredMult *= compDurShredMult;

    const durabilityLoss = Math.min(
      armor.durability,
      Math.max(2, Math.round(remaining * durShredMult))
    );
    armor.durability -= durabilityLoss;

    const durRatio = Math.max(0.15, armor.durability / Math.max(1, armor.maxDurability));

    // Armor Threshold & Rating Modifiers by DamageType × ArmorType
    let thresholdMult = 1.0;
    let ratingMult = 1.0;

    if (damageType === 'Pierce') {
      // Pierce (AP bolts, blades, lances) bypasses 35% of Threshold and 30% of Rating
      thresholdMult *= 0.65;
      ratingMult *= 0.7;
    } else if (damageType === 'Blast') {
      // Blast concussive shockwaves ignore 25% of Rating
      ratingMult *= 0.75;
    } else if (damageType === 'Wave') {
      // Wave (Mana) bypasses Hardened physical armor but is refracted by Layered lattice
      if (armorType === 'Hardened') ratingMult *= 0.7;
      if (armorType === 'Layered') {
        thresholdMult *= 1.15;
        ratingMult *= 1.2;
      }
    } else if (damageType === 'Beam' || damageType === 'Pulse') {
      // Layered crystal lattice resists Beam & Pulse; Ablative sheds thermal beams
      if (armorType === 'Layered') {
        thresholdMult *= 1.15;
        ratingMult *= 1.2;
      }
    }

    if (armorType === 'Reactive' && (damageType === 'Impact' || damageType === 'Blast')) {
      // Reactive counter-plating dampens kinetic Impact & Blast
      ratingMult *= 1.2;
    } else if (armorType === 'Hardened' && (damageType === 'Impact' || damageType === 'Pierce')) {
      thresholdMult *= 1.15;
    } else if (armorType === 'Ablative' && durRatio > 0.5) {
      ratingMult *= 1.15;
    }

    // Apply Positional Accuracy ("Sweet-Spot" bypass vs "Sour-Spot" glance) & Weapon Component THR Pierce
    const positionalArmorScale = Math.max(0.25, 1 - armorBypassRatio);
    const baseThrAfterPierce = Math.max(0, armor.threshold - thrPierceDelta);
    const effThreshold = baseThrAfterPierce * durRatio * thresholdMult * positionalArmorScale;
    const effRating = armor.rating * durRatio * ratingMult * positionalArmorScale;

    if (remaining <= effThreshold) {
      stoppedByArmor = true;
      spawnParticles?.(6, '#fbbf24', '');
      options?.onFlash?.('#fbbf24', 0.1, 'armor_deflect');
      return { absorbedByShield, stoppedByArmor: true, frameDamage: 0 };
    }

    remaining = Math.max(1, remaining - effRating);
    spawnParticles?.(5, hitQuality === 'sweet' ? '#fde047' : '#ffd27d', '');
    if (hitQuality !== 'sweet') {
      options?.onFlash?.('#fef08a', 0.1, 'armor_shred');
    }
  }

  // 3. FRAME INTEGRITY LAYER
  if (remaining > 0) {
    const uncappedFrameDamage = Math.round(remaining);
    frameDamage =
      typeof options?.maxFrameDamageCap === 'number' && options.maxFrameDamageCap > 0
        ? Math.min(uncappedFrameDamage, Math.round(options.maxFrameDamageCap))
        : uncappedFrameDamage;
    frame.integrity = Math.max(0, frame.integrity - frameDamage);

    if (frame.integrity <= 0) {
      frame.state = 'Defeated';
      spawnParticles?.(12, '#ff9b9b', '');
      options?.onFlash?.('#ffffff', 0.2, 'stagger');
    } else if (hitQuality === 'sweet') {
      if (frame.integrity <= 40) {
        frame.state = 'Critical';
      } else {
        frame.state = 'Operational';
      }
      spawnParticles?.(9, '#fde047', '');
      options?.onFlash?.('#fde047', 0.16, 'sweet');
    } else if (frame.integrity <= 40) {
      frame.state = 'Critical';
      spawnParticles?.(8, '#ff9b9b', '');
      options?.onFlash?.('#f87171', 0.13, 'hit');
    } else {
      frame.state = 'Operational';
      spawnParticles?.(6, hitQuality === 'sour' ? '#fbbf24' : '#f87171', '');
      options?.onFlash?.(
        hitQuality === 'sour' ? '#fbbf24' : '#f87171',
        0.1,
        hitQuality === 'sour' ? 'armor_deflect' : 'hit'
      );
    }
  }

  return { absorbedByShield, stoppedByArmor, frameDamage };
}

/**
 * Unleashes Aegis of the Gorgon's (`BYPASS_BOSS_CC_IMMUNITY_PETRIFY`) conical petrifying glare,
 * turning struck enemies in the forward arc to stone (`Hard-Lock Freeze`) for `2.0s`—bypassing
 * Boss and Unstoppable crowd-control immunity on the 1st application (`14s` internal cooldown; `8s` Stone-Hardened immunity after thawing).
 * Mutates `state: OrionState`.
 */
export function triggerGorgonsGazeCone(
  state: OrionState,
  ctx: OrionCombatContext,
  facingAngle: number
): boolean {
  if ((state.gorgonGazeCooldownTimer || 0) > 0) return false;
  let petrifiedCount = 0;

  for (const target of state.enemies) {
    if (target.frame.integrity <= 0 || target.type === 'bog_poe') continue;
    if ((target.petrifyImmunityTimer || 0) > 0) continue;
    const inCone =
      Math.hypot(target.x - state.x, target.y - state.y) <= 24 ||
      isTargetInDirectionalArc(
        state.x,
        state.y,
        facingAngle,
        64,
        Math.PI * 0.75,
        target.x,
        target.y
      );
    if (!inCone) continue;

    const effDur = applyHardCrowdControl(target, 2.0, 'petrify', {
      bypassBossImmunityFirstHit: true,
      ctx,
      x: target.x,
      y: target.y,
      z: target.z,
    });
    if (effDur > 0) {
      triggerEntityFlash(target, '#4ade80', 0.35, 'stagger');
      ctx.spawnParticles(
        target.x,
        target.y,
        target.z + 10,
        10,
        '#22c55e',
        `PETRIFIED (${effDur.toFixed(1)}S)`
      );
      petrifiedCount += 1;
    }
  }

  if (petrifiedCount > 0) {
    state.gorgonGazeCooldownTimer = 14.0;
    state.bladeTrails = state.bladeTrails || [];
    state.bladeTrails.push({
      x: state.x,
      y: state.y,
      z: state.z,
      angle: facingAngle,
      arcSpan: Math.PI * 0.75,
      radius: 64,
      style: 'shockwave',
      color: '#22c55e',
      coreColor: '#86efac',
      life: 0.28,
      maxLife: 0.28,
    });
    soundSystem.playPowerup();
    ctx.say("GORGON'S GAZE: TARGETS TURNED TO STONE!");
    return true;
  }
  return false;
}

/**
 * Builds `DamageLayerOptions` for an incoming hit against the player (`state`), wiring
 * Physical Shield Active Guard (or passive `50%` guard during `0.2 Momentum Guard` dash / `M-02 Guarded Fire`),
 * Guard-Break Stun callback, Class I Basic Aether Field `2 E` per-hit energy draw (`v2.1.1` §1.1),
 * `2.B3 Barrier Network`, `Rhomboid Bulwark Array`, `TI-350` / `2.B1` break flare,
 * `VX-10 Eclipse Disc` emergency Phase Shroud, and `Aether-Refraction Prism` heat gain.
 */
export function buildPlayerDamageLayerOptions(
  state: OrionState,
  ctx?: OrionCombatContext,
  overrides?: Partial<DamageLayerOptions>
): DamageLayerOptions {
  const equipped = (state.equippedFeats || [])
    .map((fid) => normalizeCanonicalFeatId(fid))
    .filter((fid) => doesPilotMeetFeatEquipmentRequirement(state, fid).met);
  const playerProf = resolvePlayerInertiaProfile(state);
  const slot3Id = state.equipmentSlots?.slot3 || '';
  const slot3Mod = slot3Id
    ? getWeaponGemCombatModifiers(state, slot3Id).modificationProfile
    : undefined;
  const blockWpnId =
    state.blockingWeaponId ||
    state.equipmentSlots?.slot2 ||
    state.equipmentSlots?.slot1 ||
    undefined;
  const blockMod = blockWpnId
    ? getWeaponGemCombatModifiers(state, blockWpnId).modificationProfile
    : undefined;

  const isDashingWithMomentumGuard =
    (state.isBoosterDashing || state.isContinuousBoosting) &&
    equipped.includes('momentum_guard') &&
    (state.shields.physicalGuardValue || 0) > 0;
  const isAttackingWithGuardedStrikes =
    (state.activeSkillSlot !== null || state.activeActionId !== null) &&
    equipped.includes('md_4_3_shield_wall_sync') &&
    (state.shields.physicalGuardValue || 0) > 0;
  const passiveGuardActive = isDashingWithMomentumGuard || isAttackingWithGuardedStrikes;

  return {
    defenderStability: playerProf.stability,
    guardBreakStunMult: blockMod?.guardBreakStunMultiplier ?? 1.0,
    hasBarrierNetwork: equipped.includes('barrier_network'),
    hasRhomboidBulwark: slot3Id.includes('shield_09_rhom'),
    activePhysicalGuard: overrides?.activePhysicalGuard ?? passiveGuardActive,
    physicalGuardMultiplier:
      overrides?.physicalGuardMultiplier ?? (passiveGuardActive ? 0.5 : 1.0),
    onBasicFieldHit: (rawShave) => {
      if (rawShave <= 0) {
        return { actualShave: 0, brokeFromZeroEnergy: false };
      }
      const cost = Number(
        (
          2.0 *
          resolveReactorEquipmentBiasEnergyMult(state, {
            isBasicFieldHit: true,
          })
        ).toFixed(2)
      );
      if ((state.reactorSystem?.powerTripTimer || 0) > 0 || state.energy <= 0) {
        return { actualShave: 0, brokeFromZeroEnergy: true };
      }
      if (state.energy >= cost) {
        state.energy = Number(Math.max(0, state.energy - cost).toFixed(2));
        if (state.reactorSystem) {
          state.reactorSystem.storedEnergy = state.energy;
          state.reactorSystem.energy = state.energy;
        }
        if (state.energy <= 0) {
          triggerZeroEnergyCollapse(state, ctx);
          return { actualShave: rawShave, brokeFromZeroEnergy: true };
        }
        return { actualShave: rawShave, brokeFromZeroEnergy: false };
      }
      // Low-energy (< 2E) failure mode: absorb remaining fraction, trigger 0-Energy collapse & 5.0s overload break
      const ratio = Math.max(0, Math.min(1, state.energy / Math.max(0.1, cost)));
      const actualShave = Math.round(rawShave * ratio);
      triggerZeroEnergyCollapse(state, ctx);
      return { actualShave, brokeFromZeroEnergy: true };
    },
    onGuardBreak: (stunSec) => {
      state.isHoldingBlock = false;
      state.blockTimer = 0;
      const effStun = applyHardCrowdControl(state, stunSec, 'stun', {
        ctx,
        x: state.x,
        y: state.y,
        z: state.z,
      });
      state.isContinuousBoosting = false;
      state.isBoosterDashing = false;
      ctx?.say(`GUARD BROKEN (${effStun.toFixed(2)}S STUN)!`);
    },
    energyBus:
      state.shields.mode === 'advanced_energy'
        ? {
            energy: state.energy ?? 0,
            maxEnergy: Math.max(1, state.maxEnergy || 100),
            drainEnergy: (amount: number) => {
              const nextE = Math.max(0, Number(((state.energy ?? 0) - Math.max(0, amount)).toFixed(2)));
              state.energy = nextE;
              if (state.reactorSystem) {
                state.reactorSystem.energy = nextE;
                state.reactorSystem.storedEnergy = nextE;
              }
              return { depleted: nextE <= 0 };
            },
            onZeroEnergyBreak: () => {
              triggerZeroEnergyCollapse(state, ctx);
            },
          }
        : undefined,
    onEnergyShieldBreak: () => {
      triggerEnergyShieldBreakFlare(state, ctx);
    },
    onEnergyHitAbsorbed: (energyDrained: number) => {
      const heatMult = state.shields.absorbedHitHeatMult ?? 1.0;
      const baseHeat = Math.max(0, energyDrained) * 0.12;
      const extraHeat = slot3Mod?.heatPerHitAbsorbedDelta ?? 0;
      const totalHeat = (baseHeat + extraHeat) * heatMult;
      if (totalHeat > 0) {
        state.heat = Math.min(state.maxHeat, state.heat + totalHeat);
      }
      // VX-10 Eclipse Disc (shield_08_disc / vx10_eclipse_disc): 1.2s Phase Shroud when Reactor Energy drops below 35% (12s ICD)
      const isEclipseDisc =
        slot3Id.includes('shield_08_disc') || slot3Id.includes('vx10_eclipse_disc');
      state.actionCooldowns = state.actionCooldowns || {};
      if (
        isEclipseDisc &&
        (state.energy ?? 0) > 0 &&
        (state.energy ?? 0) < Math.max(1, state.maxEnergy || 100) * 0.35 &&
        (state.actionCooldowns['vx10_eclipse_shroud_cd'] || 0) <= 0
      ) {
        state.darkMatterConcealmentTimer = Math.max(
          state.darkMatterConcealmentTimer || 0,
          1.2
        );
        state.stealthDrTimer = Math.max(state.stealthDrTimer || 0, 1.2);
        state.actionCooldowns['vx10_eclipse_shroud_cd'] = 12.0;
        ctx?.spawnParticles(
          state.x,
          state.y,
          state.z + 10,
          8,
          '#c084fc',
          'ECLIPSE PHASE SHROUD (1.2S)'
        );
      }
    },
    onFlash: (color, dur, kind) => triggerEntityFlash(state, color, dur, kind),
    ...overrides,
  };
}

/**
 * Builds Class II Energy Shield Redux `energyBus` and break-shockwave options for an enemy (`CODE_RULES.md §11.4` parity).
 */
export function buildEnemyClassIIDamageOptions(
  enemy: EnemyEntity,
  state?: OrionState,
  ctx?: OrionCombatContext
): Partial<DamageLayerOptions> {
  if (!isAdvancedEnergyShieldState(enemy.shields)) return {};
  const maxEnergy = Math.max(1, enemy.maxEnergy ?? enemy.shields.maxCapacity ?? 100);
  if (enemy.energy === undefined) {
    enemy.energy = Math.max(0, Math.min(maxEnergy, enemy.shields.capacity ?? maxEnergy));
  }
  enemy.maxEnergy = maxEnergy;
  return {
    energyBus: {
      energy: enemy.energy,
      maxEnergy,
      drainEnergy: (amount: number) => {
        const nextE = Math.max(0, Number(((enemy.energy ?? 0) - Math.max(0, amount)).toFixed(2)));
        enemy.energy = nextE;
        return { depleted: nextE <= 0 };
      },
      onZeroEnergyBreak: () => {
        enemy.energy = 0;
        enemy.powerTripTimer = Math.max(enemy.powerTripTimer || 0, ZERO_ENERGY_POWER_TRIP_SEC);
        enemy.pendingRebootEnergyRatio =
          enemy.shields.rebootEnergyRatio ?? BASE_ZERO_ENERGY_REBOOT_RATIO;
        if (enemy.maxHeat !== undefined) {
          enemy.heat = Math.min(enemy.maxHeat, (enemy.heat || 0) + ZERO_ENERGY_HEAT_SPIKE);
        }
      },
    },
    onEnergyHitAbsorbed: (energyDrained: number) => {
      if (enemy.maxHeat !== undefined) {
        const heatMult = enemy.shields.absorbedHitHeatMult ?? 1.0;
        enemy.heat = Math.min(enemy.maxHeat, (enemy.heat || 0) + energyDrained * 0.12 * heatMult);
      }
    },
    onEnergyShieldBreak: () => {
      const dmg = Math.max(0, enemy.shields.breakShockwaveDamage || 0);
      const rad = Math.max(0, enemy.shields.breakShockwaveRadiusPx || 0);
      if (dmg > 0 && rad > 0 && state) {
        if (Math.hypot(state.x - enemy.x, state.y - enemy.y) <= rad) {
          applyDamageToLayers(
            state.shields,
            state.armor,
            state.frame,
            dmg,
            'Pulse',
            (c, col) => ctx?.spawnParticles(state.x, state.y, state.z + 8, c, col, ''),
            buildPlayerDamageLayerOptions(state, ctx)
          );
        }
        ctx?.spawnParticles(
          enemy.x,
          enemy.y,
          enemy.z + 10,
          10,
          '#38bdf8',
          `PRISM SHOCKWAVE (${dmg} PULSE)!`
        );
      }
    },
  };
}

/**
 * Resolves enemy melee/lunge/slam strikes against the player, including Perfect Block, Held Guard,
 * `v2.1.1` §4 35% DR cap, and Inertia v0 impulse/displacement/stagger resolution.
 */
export function resolveEnemyMeleeAttacks(
  state: OrionState,
  ctx: OrionCombatContext
): void {
  const equipped = (state.equippedFeats || [])
    .map((fid) => normalizeCanonicalFeatId(fid))
    .filter((fid) => doesPilotMeetFeatEquipmentRequirement(state, fid).met);
  const isShockDampeningActive =
    equipped.includes('shock_dampening') &&
    state.activeMobilityStance === 'shock_dampening';
  const hasKineticCompensation =
    isShockDampeningActive && equipped.includes('kinetic_compensation');
  const hasSiegeOutriggerImmunity =
    equipped.includes('artillery_assist') &&
    state.activeMobilityStance === 'artillery_assist' &&
    equipped.includes('siege_outrigger') &&
    (state.stationaryAnchorTimer || 0) >= 0.75;
  const hasUnfalteringHyperArmor =
    equipped.includes('unfaltering') && state.armor.durability > 0;
  const hasUnyieldingBulwark = equipped.includes('unyielding_bulwark');

  for (const e of state.enemies) {
    if (e.type === 'bog_poe') continue;
    if (e.type === 'town_npc' && e.npcDisposition !== 'feral') continue;
    if (e.type === 'orc_scout') continue;

    if (
      e.state === 'attack' &&
      e.stateTimer > 0.08 &&
      !e.hasStruckThisAttack &&
      (state.dashIFrameTimer || 0) <= 0
    ) {
      const mId = e.activeManeuverId;
      // Pure ranged tactical maneuvers resolve via their spawned projectiles, not melee body contact
      if (
        mId === 'aux_volley' ||
        mId === 'corrosive_spit' ||
        mId === 'acid_barrage' ||
        mId === 'suppression_burst' ||
        mId === 'radiant_cleave' ||
        mId === 'arcane_lance'
      ) {
        continue;
      }

      const ang = e.attackAngle ?? Math.atan2(state.y - e.y, state.x - e.x);
      let isHit = false;

      if (mId === 'corona_pulse' || mId === 'arcane_blink_burst') {
        isHit = Math.hypot(state.x - e.x, state.y - e.y) <= 32;
      } else if (mId === 'abyssal_slam') {
        isHit =
          isTargetInImpactZone(e.x, e.y, ang, 12, 30, state.x, state.y) ||
          Math.hypot(state.x - e.x, state.y - e.y) <= 36;
      } else if (mId === 'brood_call') {
        const pulseRadius = e.type === 'bog_wurm_hivelord' ? 38 : 34;
        isHit = Math.hypot(state.x - e.x, state.y - e.y) <= pulseRadius;
      } else if (mId === 'execution_lunge' || mId === 'shield_charge') {
        isHit = isTargetInThrustCorridor(e.x, e.y, ang, 34, 14, state.x, state.y);
      } else if (mId === 'avalanche_surge' || mId === 'guard_break_slam') {
        isHit = isTargetInImpactZone(e.x, e.y, ang, 14, 24, state.x, state.y);
      } else if (e.type === 'bors_knight' || e.type === 'camelot_siege_knight') {
        if (e.enraged) {
          // Enraged Sir Bors: Long linear piercing execution lunge corridor
          isHit = isTargetInThrustCorridor(e.x, e.y, ang, 34, 13, state.x, state.y);
        } else {
          // Sir Bors / Camelot Siege Knight: Heavy frontal slam impact zone
          isHit = isTargetInImpactZone(
            e.x,
            e.y,
            ang,
            12,
            e.type === 'bors_knight' ? 20 : 18,
            state.x,
            state.y
          );
        }
      } else if (
        e.type === 'tristan_knight' ||
        e.type === 'bedivere_knight' ||
        e.type === 'camelot_duelist_knight'
      ) {
        // Sir Tristan / Sir Bedivere / Camelot Duelist Knight: Knightly sword cleave lunge arc
        isHit = isTargetInDirectionalArc(
          e.x,
          e.y,
          ang,
          e.type === 'camelot_duelist_knight' ? 24 : 27,
          Math.PI * 0.82,
          state.x,
          state.y
        );
      } else if (e.type === 'percival_knight' || e.type === 'camelot_knight') {
        // Sir Percival / Camelot Phalanx Knight: Directional pike sweep / scutum bash
        isHit = isTargetInDirectionalArc(e.x, e.y, ang, 26, Math.PI * 0.8, state.x, state.y);
      } else if (e.type === 'orc_warrior') {
        // Orc Warrior: Heavy frontal boarding-axe chop & shield brawl sector
        isHit = isTargetInDirectionalArc(e.x, e.y, ang, 24, Math.PI * 0.85, state.x, state.y);
      } else if (e.type === 'bog_crawler') {
        // Bog Crawler: Narrow mandible/claw ambush lunge cone
        isHit = isTargetInDirectionalArc(e.x, e.y, ang, 22, Math.PI * 0.65, state.x, state.y);
      } else if (e.type === 'bog_wurm_hivelord') {
        // Bog Wurm Hivelord: Colossal hive shockwave + fang cleave radius
        isHit = Math.hypot(state.x - e.x, state.y - e.y) <= 34;
      } else if (e.type === 'bog_wurm_queen') {
        // Bog Wurm Queen: Expanded brood-matriarch mire surge & bio-electric ring
        isHit = Math.hypot(state.x - e.x, state.y - e.y) <= 30;
      } else if (e.type === 'bog_wurm' || e.type === 'lady_of_the_lake') {
        // Bog Wurm / Lady of the Lake: Bio-electric pulse ring + fang strike
        isHit = Math.hypot(state.x - e.x, state.y - e.y) <= 25;
      } else {
        // Feral Town NPC (Loyalist sword slash or Scavenger chop)
        isHit = isTargetInDirectionalArc(
          e.x,
          e.y,
          ang,
          e.isLoyalist ? 23 : 21,
          e.isLoyalist ? Math.PI * 0.85 : Math.PI * 0.65,
          state.x,
          state.y
        );
      }

      if (isHit) {
        e.hasStruckThisAttack = true;
        e.stateTimer = 0.05;
        const enemyLoadoutProf = resolveEnemyLoadoutCombatProfile(e, state);
        const hitDmgType = enemyLoadoutProf.effectiveDamageType;
        const maneuverDmgMult = e.activeManeuverDamageMult ?? 1.0;
        let hitDamage = Math.max(
          1,
          Math.round(e.damage * maneuverDmgMult * enemyLoadoutProf.outgoingDamageMult)
        );
        if (e.type === 'bors_knight') {
          e.hitsLanded = (e.hitsLanded || 0) + 1;
          hitDamage = Math.round(hitDamage * (1 + 0.1 * (e.hitsLanded - 1)));
        }

        // M-06 Radiant Cleave / Conduit-Vented Crossguard: bonus Wave arc trail on melee strike
        if (enemyLoadoutProf.emitsRadiantWaveArc) {
          state.bladeTrails = state.bladeTrails || [];
          state.bladeTrails.push({
            x: e.x,
            y: e.y,
            z: e.z + 2,
            angle: ang,
            arcSpan: Math.PI * 0.85,
            radius: 30,
            width: 14,
            style: 'slash',
            color: '#38bdf8',
            coreColor: '#e0f2fe',
            life: 0.22,
            maxLife: 0.22,
            isEnemy: true,
          });
        }

        // v2.1.1 §4 (Rule P-08 Amendment): Multiplicative Non-Guard DR Capped at 35% (multiplier >= 0.65)
        const nonGuardDrMult = computeCappedPlayerNonGuardDamageMultiplier(
          state,
          hitDmgType
        );
        hitDamage = Math.max(1, Math.round(hitDamage * nonGuardDrMult));
        const activeHooks = getActiveLegendaryEngineHooks(state);

        // Rule P-10 Action 4 [Y] Defensive Resolution: Mode A (Sustained Directional Block) vs. Mode B (Timed Parry)
        const action4Profile = resolveActiveAction4DefensiveMode(state);
        const isParryMode = action4Profile.mode === 'parry';
        const isDefending = isParryMode
          ? (state.blockTimer || 0) > 0
          : state.isHoldingBlock || (state.blockTimer || 0) > 0;
        if (isDefending) {
          // I. Shock Dampening & Rule P-10 Defense Compatibility:
          // When blocking, parrying, or executing a weapon-specific Action 4 defensive counter,
          // boosters push back against incoming attacks, destabilizing attackers.
          if (isShockDampeningActive) {
            const pushAng = Math.atan2(e.y - state.y, e.x - state.x);
            e.knockbackVx = (e.knockbackVx || 0) + Math.cos(pushAng) * 85;
            e.knockbackVy = (e.knockbackVy || 0) + Math.sin(pushAng) * 85;
            applyHardCrowdControl(e, 0.9, 'stun', {
              ctx,
              x: e.x,
              y: e.y,
              z: e.z,
            });
            if (hasKineticCompensation) {
              // II. Kinetic Compensation: Boost pushback on block or parry vents minor reactor heat (-8)
              state.heat = Math.max(0, state.heat - 8);
            }
          }

          const isShieldBlock = Boolean(
            (state.blockingWeaponId &&
              (state.blockingWeaponId.includes('shield') ||
                state.blockingWeaponId.includes('aegis'))) ||
              (state.shields.physicalGuardValue || 0) > 0 ||
              activeHooks.has('UNBREAKABLE_DIRECTIONAL_GUARD')
          );
          const blockWpnMod = getWeaponGemCombatModifiers(
            state,
            state.blockingWeaponId || state.equipmentSlots?.slot1 || undefined
          ).modificationProfile;
          const hwStats = resolveEquippedHardwareStats(state);
          const compParryBonusSec =
            (blockWpnMod?.parryWindowBonusSec ?? 0) + hwStats.parryWindowBonusSec;
          const compHeatVentOnBlock = blockWpnMod?.heatVentOnBlock ?? 0;
          const compGuardMitigationMult = Math.max(
            0.75,
            (blockWpnMod?.guardMitigationMultiplier ?? 1.0) +
              hwStats.guardMitigationBonusPct
          );

          const hasOffHandDeflection = equipped.some((f) =>
            ['md_4_2_sidearm_twin_link', 'md_1_2_shield_bash'].includes(f)
          );
          const hasStabilizerPulse = equipped.includes('stabilizer_pulse');
          const specEval = evaluateActiveSpecialistStance(state);
          const martialSnap = resolveMartialCombatSnapshot(state, { actionSlot: 4 });
          const isPerfectParryOrCounter =
            (isParryMode || action4Profile.overrideKind === 'balmung_gram_counter') &&
            (state.blockHoldTimer ?? 0) <=
              PERFECT_BLOCK_WINDOW_SEC +
                specEval.passiveModifiers.perfectBlockWindowBonusSec +
                martialSnap.parryWindowBonusSec +
                compParryBonusSec +
                (hasOffHandDeflection ? 0.06 : 0);

          if (isPerfectParryOrCounter) {
            // Mode B (Timed Parry) or Priority 1 Balmung Gram Counter: 0 damage taken, heavy parry stagger, v2.1 shield/posture restore & heat vent!
            const parryStun =
              (isShieldBlock ? 1.85 : 1.55) + (isShockDampeningActive ? 0.35 : 0);
            applyHardCrowdControl(e, parryStun, 'stun', {
              ctx,
              x: e.x,
              y: e.y,
              z: e.z,
            });
            triggerEntityFlash(e, '#ffffff', 0.2, 'stagger');
            triggerEntityFlash(state, '#fde047', 0.18, 'parry');
            state.hitstopTimer = activeHooks.has('ZERO_HIT_STOP')
              ? 0
              : Math.max(state.hitstopTimer || 0, 0.06);
            restorePlayerLayer1Shield(
              state,
              (hasStabilizerPulse ? 18 : isShieldBlock ? 22 : 14) +
                hwStats.parryShieldRestoreBonus,
              {
                canReigniteBrokenBasicField: hasOffHandDeflection || hasStabilizerPulse,
                restoreGuardPosture: true,
                postureAmount: hasStabilizerPulse ? 25 : 15,
              }
            );
            if (hwStats.parryEnergyRestoreBonus > 0) {
              state.energy = Math.min(
                state.maxEnergy,
                state.energy + hwStats.parryEnergyRestoreBonus
              );
            }
            applyParryThermalVent(state, 18 + compHeatVentOnBlock, ctx);
            triggerActiveReactorLoading(state, 'timed_parry', ctx);
            soundSystem.playPowerup();
            soundSystem.playSword();
            ctx.spawnParticles(
              state.x,
              state.y,
              state.z + 10,
              12,
              '#fde047',
              isShockDampeningActive ? 'SHOCK DAMPENING PARRY!' : ''
            );

            // Aegis of the Gorgon (BYPASS_BOSS_CC_IMMUNITY_PETRIFY): Perfect Block unleashes Gorgon's Gaze
            if (activeHooks.has('BYPASS_BOSS_CC_IMMUNITY_PETRIFY')) {
              const gazeAngle = Math.atan2(e.y - state.y, e.x - state.x);
              triggerGorgonsGazeCone(state, ctx, gazeAngle);
            }

            // Balmung (PERFECT_BLOCK_MELEE_AUTO_COUNTER) or MD-6.4A Cleave Counter & Suppression
            if (
              activeHooks.has('PERFECT_BLOCK_MELEE_AUTO_COUNTER') ||
              equipped.includes('md_6_4a_cleave_counter_suppression')
            ) {
              const riposteAngle = Math.atan2(e.y - state.y, e.x - state.x);
              state.bladeTrails = state.bladeTrails || [];
              state.bladeTrails.push({
                x: state.x,
                y: state.y,
                z: state.z,
                angle: riposteAngle,
                arcSpan: Math.PI * 0.95,
                radius: 38,
                style: 'slash',
                color: '#38bdf8',
                coreColor: '#fde047',
                life: 0.24,
                maxLife: 0.24,
              });
              applyDamageToLayers(
                e.shields,
                e.armor,
                e.frame,
                28,
                'Impact',
                (count, color) =>
                  ctx.spawnParticles(e.x, e.y, e.z + 8, count, color, ''),
                {
                  hitQuality: 'sweet',
                  armorBypassRatio: 0.35,
                  onFlash: (color, dur, kind) =>
                    triggerEntityFlash(e, color, dur, kind),
                }
              );
              ctx.spawnParticles(
                e.x,
                e.y,
                e.z + 12,
                8,
                '#38bdf8',
                activeHooks.has('PERFECT_BLOCK_MELEE_AUTO_COUNTER')
                  ? "SIEGFRIED'S RIPOSTE!"
                  : 'COUNTER RIPOSTE!'
              );
            } else {
              applyMartialAndGrandmasterParryRetaliation(
                state,
                ctx,
                e,
                martialSnap,
                applyDamageToLayers
              );
            }
            continue;
          }

          if (compHeatVentOnBlock > 0) {
            state.heat = Math.max(0, state.heat - compHeatVentOnBlock);
          }

          // Aegis (UNBREAKABLE_DIRECTIONAL_GUARD): Guard can never be staggered, crushed, or guard-broken
          if (activeHooks.has('UNBREAKABLE_DIRECTIONAL_GUARD')) {
            state.staggerRecoveryTimer = 0;
            state.knockdownTimer = 0;
            state.knockbackVx = 0;
            state.knockbackVy = 0;
          }

          const guardStun =
            (isShieldBlock ? 0.95 : 0.7) + (isShockDampeningActive ? 0.35 : 0);
          applyHardCrowdControl(e, guardStun, 'stun', {
            ctx,
            x: e.x,
            y: e.y,
            z: e.z,
          });
          triggerEntityFlash(state, '#38bdf8', 0.12, 'shield');
          triggerActiveReactorLoading(state, 'support_or_guard_block', ctx);
          soundSystem.playSword();
          ctx.spawnParticles(
            state.x,
            state.y,
            state.z + 8,
            7,
            '#38bdf8',
            activeHooks.has('UNBREAKABLE_DIRECTIONAL_GUARD')
              ? 'AEGIS UNBREAKABLE'
              : isShockDampeningActive
                ? 'SHOCK DAMPENING PUSHBACK'
                : ''
          );

          if (isShieldBlock && (state.shields.physicalGuardValue || 0) > 0) {
            // v2.1 Physical Shield Active Guard: resolved inside applyDamageToLayers via flat physicalGuardValue (-X) & Guard Posture drain
            const maneuverImpMult = e.activeManeuverImpulseMult ?? 1.0;
            const guardEProf = resolveEnemyInertiaProfile(e);
            const blockedImpulseJ =
              computeMeleeImpulse(
                guardEProf.attackWeight,
                guardEProf.attackSpeed,
                guardEProf.baseWeight,
                Math.max(0.35, e.currentMu || 0),
                guardEProf.commitment
              ) *
              enemyLoadoutProf.impulseMultiplier *
              maneuverImpMult;
            applyDamageToLayers(
              state.shields,
              state.armor,
              state.frame,
              hitDamage,
              hitDmgType,
              undefined,
              buildPlayerDamageLayerOptions(state, ctx, {
                activePhysicalGuard: true,
                physicalGuardMultiplier: Math.max(
                  0.85,
                  1.0 + hwStats.guardMitigationBonusPct
                ),
                incomingImpulseJ: blockedImpulseJ,
                thrPierceDelta: enemyLoadoutProf.thrPierceDelta,
                durShredMultiplier: enemyLoadoutProf.durShredMultiplier,
                shieldDamageMultiplier: enemyLoadoutProf.shieldDamageMultiplier,
              })
            );
          } else {
            // Non-shield weapon Mode A block mitigation
            const baseBlockMult = hasOffHandDeflection ? 0.21 : 0.28;
            const blockMult = Math.max(0.05, baseBlockMult / compGuardMitigationMult);
            const blockedDamage = Math.max(0, Math.round(hitDamage * blockMult));
            if (blockedDamage > 0) {
              applyDamageToLayers(
                state.shields,
                state.armor,
                state.frame,
                blockedDamage,
                hitDmgType,
                undefined,
                buildPlayerDamageLayerOptions(state, ctx, {
                  thrPierceDelta: enemyLoadoutProf.thrPierceDelta,
                  durShredMultiplier: enemyLoadoutProf.durShredMultiplier,
                  shieldDamageMultiplier: enemyLoadoutProf.shieldDamageMultiplier,
                })
              );
            }
          }
          continue;
        }

        // Resolve Enemy Melee / Charge / Slam Inertia on Player (§4, §6, §10 of `inertia-v0.md`)
        const eProf = resolveEnemyInertiaProfile(e);
        const impDx = Math.cos(ang);
        const impDy = Math.sin(ang);
        // Enemies lunging/charging into their attack (Percival/Knight shield charge, Bors lunge, Gorgath avalanche) carry forward momentum μ
        const isChargingManeuver =
          e.activeManeuverId === 'shield_charge' ||
          e.activeManeuverId === 'avalanche_surge' ||
          e.activeManeuverId === 'execution_lunge' ||
          e.activeManeuverId === 'mire_surge' ||
          e.activeManeuverId === 'guard_break_slam';
        const enemyAttackMu =
          isChargingManeuver ||
          e.type === 'percival_knight' ||
          (e.type === 'bors_knight' && e.enraged)
            ? 0.9
            : Math.max(0.25, e.currentMu || 0);
        // I. Shock Dampening: When active, boosters actuate to counter-act incoming hit inertia (-35%)
        const shockDampMult = isShockDampeningActive ? 0.65 : 1.0;
        const maneuverImpulseMult = e.activeManeuverImpulseMult ?? 1.0;
        const impulseJ =
          computeMeleeImpulse(
            eProf.attackWeight,
            eProf.attackSpeed,
            eProf.baseWeight,
            enemyAttackMu,
            eProf.commitment
          ) *
          enemyLoadoutProf.impulseMultiplier *
          maneuverImpulseMult *
          shockDampMult;

        const playerProf = resolvePlayerInertiaProfile(state);
        // Directional Charge Bonus (§6): only applies while player is moving TOWARD the incoming hit!
        const playerDefenderMu = computeMomentumFraction(
          state.vx,
          state.vy,
          e.x - state.x,
          e.y - state.y
        );
        const existingPlayerKbSpeed = Math.hypot(
          state.knockbackVx || 0,
          state.knockbackVy || 0
        );
        const rawInertiaRes = resolveHitInertia({
          impulseJ,
          defenderWeight: playerProf.totalBaseWeight,
          defenderMu: playerDefenderMu,
          defenderStability: playerProf.stability,
          isRanged: false,
          defenderShieldsActive: state.shields.capacity > 0,
          existingKnockbackSpeedPx: existingPlayerKbSpeed,
        });
        // Balmung (ALWAYS_HYPER_ARMOR), III. Siege Outrigger (0.75s μ = 0), 2.V1 Unfaltering, or 2.X1 Unyielding Bulwark
        const inertiaRes =
          activeHooks.has('ALWAYS_HYPER_ARMOR') ||
          hasSiegeOutriggerImmunity ||
          hasUnfalteringHyperArmor ||
          hasUnyieldingBulwark
            ? {
                ...rawInertiaRes,
                outcome: 'none' as const,
                displacementSpeedPx: 0,
                recoverySec: 0,
                knockdownSec: 0,
                hitstopSec: 0,
              }
            : rawInertiaRes;

        state.knockbackVx =
          (state.knockbackVx || 0) + impDx * inertiaRes.displacementSpeedPx;
        state.knockbackVy =
          (state.knockbackVy || 0) + impDy * inertiaRes.displacementSpeedPx;
        state.lastInertiaOutcome = inertiaRes.outcome;
        state.lastInertiaOutcomeTimer = 0.75;
        state.lastImpactDv = inertiaRes.dv;
        state.lastImpactDvEff = inertiaRes.dvEff;
        state.hitstopTimer = activeHooks.has('ZERO_HIT_STOP')
          ? 0
          : Math.max(state.hitstopTimer || 0, inertiaRes.hitstopSec);

        if (inertiaRes.outcome === 'none') {
          // Charging heavy / high-stability frame or Balmung Hyper Armor shrugged off the hit!
          triggerEntityFlash(state, '#94a3b8', 0.09, 'armor_deflect');
          ctx.spawnParticles(
            state.x,
            state.y,
            state.z + 12,
            4,
            '#94a3b8',
            activeHooks.has('ALWAYS_HYPER_ARMOR') ? 'HYPER ARMOR' : ''
          );
        } else if (inertiaRes.outcome === 'flinch') {
          state.staggerRecoveryTimer = Math.max(
            state.staggerRecoveryTimer || 0,
            inertiaRes.recoverySec
          );
          state.isContinuousBoosting = false;
          state.isBoosterDashing = false;
          const outFmt = formatInertiaOutcomeLabel('flinch');
          triggerEntityFlash(state, outFmt.color, 0.12, 'hit');
          ctx.spawnParticles(state.x, state.y, state.z + 12, 4, outFmt.color, '');
        } else if (inertiaRes.outcome === 'knockdown') {
          applyHardCrowdControl(state, inertiaRes.knockdownSec, 'knockdown', {
            ctx,
            x: state.x,
            y: state.y,
            z: state.z,
          });
          state.staggerRecoveryTimer = Math.max(
            state.staggerRecoveryTimer || 0,
            inertiaRes.recoverySec
          );
          state.isContinuousBoosting = false;
          state.isBoosterDashing = false;
          state.isChargingBow = false;
          state.glidePhase = 'winddown';
          if (state.skillTellTimer > 0) {
            state.skillTellTimer = 0;
            state.skillActionTimer = 0;
            state.activeSkillSlot = null;
            state.activeActionId = null;
            state.activeActionHand = null;
            state.activeActionWeight = undefined;
          }
          const outFmt = formatInertiaOutcomeLabel('knockdown');
          triggerEntityFlash(state, outFmt.color, 0.22, 'stagger');
          ctx.spawnParticles(state.x, state.y, state.z + 10, 8, outFmt.color, 'KNOCKDOWN!');
        } else {
          // Stagger or Knockback (e.g. Sir Bors big slow hit breaking a charge!)
          state.staggerRecoveryTimer = Math.max(
            state.staggerRecoveryTimer || 0,
            inertiaRes.recoverySec
          );
          state.isContinuousBoosting = false;
          state.isBoosterDashing = false;
          state.glidePhase = 'winddown';
          if (state.skillTellTimer > 0) {
            state.skillTellTimer = 0;
            state.skillActionTimer = 0;
            state.activeSkillSlot = null;
            state.activeActionId = null;
            state.activeActionHand = null;
            state.activeActionWeight = undefined;
          }
          const outFmt = formatInertiaOutcomeLabel(inertiaRes.outcome);
          triggerEntityFlash(state, '#ffffff', 0.18, 'stagger');
          ctx.spawnParticles(state.x, state.y, state.z + 12, 6, outFmt.color, '');
        }

        soundSystem.playHit();
        if (equipped.includes('attrition_guard')) {
          restorePlayerLayer1Shield(state, 4, {
            restoreGuardPosture: true,
            postureAmount: 4,
          });
        }
        if (hasUnyieldingBulwark) {
          const reflectDmg = Math.max(2, Math.round(hitDamage * 0.35));
          applyDamageToLayers(e.shields, e.armor, e.frame, reflectDmg, 'Impact');
        }
        if (enemyLoadoutProf.inflictsSuppression) {
          state.recoilRestrictionTimer = Math.max(
            state.recoilRestrictionTimer || 0,
            0.55
          );
          state.recoilSpeedMult = Math.min(state.recoilSpeedMult || 1.0, 0.72);
        }
        const incomingMartialSnap = resolveMartialCombatSnapshot(state);
        const useGuardedStrike =
          incomingMartialSnap.guardedStrikeActive &&
          (state.shields.physicalGuardValue || 0) > 0;
        if (useGuardedStrike) {
          ctx.spawnParticles(state.x, state.y, state.z + 10, 5, '#38bdf8', 'GUARDED STRIKE');
        }
        applyDamageToLayers(
          state.shields,
          state.armor,
          state.frame,
          hitDamage,
          hitDmgType,
          (count, color) => ctx.spawnParticles(state.x, state.y, state.z + 8, count, color, ''),
          buildPlayerDamageLayerOptions(state, ctx, {
            activePhysicalGuard: useGuardedStrike,
            physicalGuardMultiplier: useGuardedStrike ? 0.5 : 1.0,
            incomingImpulseJ: impulseJ,
            thrPierceDelta: enemyLoadoutProf.thrPierceDelta,
            durShredMultiplier: enemyLoadoutProf.durShredMultiplier,
            shieldDamageMultiplier: enemyLoadoutProf.shieldDamageMultiplier,
          })
        );

        // 2.A3 Selfless Sacrifice: Lethal hit prevention at 15 HP with 50% Energy Shield / re-ignited Basic Field + 4s overload immunity & 100% Guard Posture (45s CD)
        state.actionCooldowns = state.actionCooldowns || {};
        if (
          state.frame.integrity <= 0 &&
          equipped.includes('selfless_sacrifice') &&
          (state.actionCooldowns['feat_selfless_sacrifice_cd'] || 0) <= 0
        ) {
          state.frame.integrity = 15;
          state.frame.state = 'Critical';
          const halfPool = Math.max(25, Math.floor((state.shields.maxCapacity || 50) * 0.5));
          restorePlayerLayer1Shield(state, halfPool, {
            canReigniteBrokenBasicField: true,
            endEnergyCooldown: true,
            restoreGuardPosture: true,
            postureAmount: 100,
            overloadImmunitySec: 4.0,
          });
          state.dashIFrameTimer = Math.max(state.dashIFrameTimer || 0, 3.0);
          state.actionCooldowns['feat_selfless_sacrifice_cd'] = 45.0;
          soundSystem.playPowerup();
          ctx.spawnParticles(
            state.x,
            state.y,
            state.z + 12,
            14,
            '#fde047',
            'SELFLESS SACRIFICE · LETHAL PREVENTED!'
          );
        }
      }
    }
  }
}
