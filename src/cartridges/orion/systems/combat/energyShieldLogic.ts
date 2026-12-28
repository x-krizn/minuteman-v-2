/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BESPOKE_WEAPON_COMPONENT_BY_ID } from '../../database/progression/weaponComponentCatalog';
import { EnemyEntity, EnemyEquipmentLoadout, ShieldState } from '../../types';

/**
 * Legacy base no-damage window constant retained for backwards compatibility with callers/docs.
 * Class II Energy Shield Redux retires the `10.0s` standby wait; Reactor Energy drives shield uptime directly.
 */
export const BASE_ENERGY_SHIELD_NO_DAMAGE_DELAY_SEC = 10.0;

/**
 * Lower bound (in seconds) for legacy no-damage recharge delay helpers.
 */
export const MIN_ENERGY_SHIELD_NO_DAMAGE_DELAY_SEC = 2.5;

/**
 * Upper bound (in seconds) for legacy no-damage recharge delay helpers.
 */
export const MAX_ENERGY_SHIELD_NO_DAMAGE_DELAY_SEC = 20.0;

/**
 * Lower bound for Class II Energy Shield `shieldAbsorptionRatio` (more efficient = lower ratio).
 */
export const MIN_SHIELD_ABSORPTION_RATIO = 0.35;

/**
 * Upper bound for Class II Energy Shield `shieldAbsorptionRatio`.
 */
export const MAX_SHIELD_ABSORPTION_RATIO = 1.5;

/**
 * Base fraction of `maxEnergy` restored on emergency reboot after a `0E` power-trip collapse (`15%`).
 */
export const BASE_ZERO_ENERGY_REBOOT_RATIO = 0.15;

/**
 * Standard `0-Energy` power-trip lockout duration in seconds (`0.45s`).
 */
export const ZERO_ENERGY_POWER_TRIP_SEC = 0.45;

/**
 * Reactor Heat spike applied when a `0-Energy` power-trip collapse occurs (`+15`).
 */
export const ZERO_ENERGY_HEAT_SPIKE = 15;

/**
 * Canonical Class II Energy Shield Redux base model parameters (`absorptionRatio` & `breakCooldownSec`).
 */
export interface ClassIIShieldBaseSpec {
  absorptionRatio: number;
  breakCooldownSec: number;
}

const CLASS_II_MODEL_SPECS: Record<string, ClassIIShieldBaseSpec> = {
  shield_07_mote: { absorptionRatio: 0.95, breakCooldownSec: 2.5 },
  cl150_ward_mote: { absorptionRatio: 0.95, breakCooldownSec: 2.5 },
  shield_08_disc: { absorptionRatio: 0.85, breakCooldownSec: 2.0 },
  vx10_eclipse_disc: { absorptionRatio: 0.85, breakCooldownSec: 2.0 },
  shield_06_corona: { absorptionRatio: 0.72, breakCooldownSec: 3.0 },
  ti350_radiant_corona: { absorptionRatio: 0.72, breakCooldownSec: 3.0 },
  shield_09_rhom: { absorptionRatio: 0.62, breakCooldownSec: 4.0 },
};

/**
 * Resolves the canonical Class II Energy Shield Redux base spec (`absorptionRatio`, `breakCooldownSec`)
 * for a weapon ID or instance ID (`Mote 0.95/2.5s`, `Disc 0.85/2.0s`, `Corona 0.72/3.0s`, `Rhom 0.62/4.0s`).
 */
export function getBaseClassIIShieldSpec(
  weaponId?: string | null
): ClassIIShieldBaseSpec {
  const cleanId = (weaponId || '').toLowerCase().split('::')[0];
  if (CLASS_II_MODEL_SPECS[cleanId]) {
    return CLASS_II_MODEL_SPECS[cleanId];
  }
  if (cleanId.includes('rhom')) return CLASS_II_MODEL_SPECS.shield_09_rhom;
  if (cleanId.includes('corona')) return CLASS_II_MODEL_SPECS.shield_06_corona;
  if (cleanId.includes('disc')) return CLASS_II_MODEL_SPECS.shield_08_disc;
  if (cleanId.includes('mote')) return CLASS_II_MODEL_SPECS.shield_07_mote;
  return { absorptionRatio: 0.95, breakCooldownSec: 2.5 };
}

/**
 * Clamps and rounds a Class II Energy Shield `shieldAbsorptionRatio` to `[0.35, 1.50]`.
 */
export function computeShieldAbsorptionRatio(
  baseRatio: number,
  delta: number = 0
): number {
  const raw = baseRatio + delta;
  const clamped = Math.max(
    MIN_SHIELD_ABSORPTION_RATIO,
    Math.min(MAX_SHIELD_ABSORPTION_RATIO, raw)
  );
  return Number(clamped.toFixed(2));
}

/**
 * Computes the effective Break Cooldown duration (in seconds) after modifiers (e.g. Capacitance Coil `+1.0s`, Flash-Reboot Capacitor `-15%`).
 */
export function resolveEnergyShieldBreakCooldownSec(
  baseCooldownSec: number,
  flatDeltaSec: number = 0,
  mult: number = 1.0
): number {
  const raw = (baseCooldownSec + flatDeltaSec) * Math.max(0.25, mult);
  return Math.max(0.5, Number(raw.toFixed(2)));
}

/**
 * Input modifiers used to compute the effective no-damage delay (legacy helper retained for compatibility).
 */
export interface EnergyShieldDelayModifiers {
  baseDelaySec?: number;
  componentChargeRateMult?: number;
  hardwareRechargeRateMult?: number;
  hardwareRechargeDelayMult?: number;
  hasEmpoweredWard?: boolean;
  hasThermalSiphonHot?: boolean;
  hasMediumArmorDelayPenalty?: boolean;
  hasRadiantWardFlarePenalty?: boolean;
  extraFlatDelaySec?: number;
}

/**
 * Per-frame execution options for stepping a Class II Energy Shield Break Cooldown timer.
 */
export interface EnergyShieldTickOptions {
  /** Legacy flag retained for API compatibility. */
  overheatPaused?: boolean;
  /** Legacy flag retained for API compatibility. */
  zeroHeatCharge?: boolean;
  /** Legacy fallback retained for API compatibility. */
  fallbackChargeRatePerSec?: number;
  /** Legacy fallback retained for API compatibility. */
  fallbackNoDamageDelaySec?: number;
}

/**
 * Deterministic outcome emitted by `tickAdvancedEnergyShield` for a single simulation step.
 */
export interface EnergyShieldTickResult {
  /** True when a broken Class II shield finished its Break Cooldown and came back online. */
  snappedOnline: boolean;
  /** Always `0` under Class II Energy Shield Redux (Reactor Energy handles regeneration directly). */
  shieldRestored: number;
  /** Always `0` under Class II Energy Shield Redux (heat charging loop retired). */
  heatAdded: number;
  /** True on the tick the shield finishes Break Cooldown and returns to `'active'`. */
  reachedFullCapacity: boolean;
}

/**
 * Resolved Class II Energy Shield Redux configuration computed from an enemy's `EnemyEquipmentLoadout`.
 */
export interface EnemyClassIIShieldConfig {
  absorptionRatio: number;
  breakCooldownBaseSec: number;
  cooldownDuration: number;
  rebootEnergyRatio: number;
  absorbedHitHeatMult: number;
  breakShockwaveDamage: number;
  breakShockwaveRadiusPx: number;
}

/**
 * Computes the effective Class II Energy Shield Redux configuration for an enemy from its canonical
 * `auxWeaponId` and `EnemyEquipmentLoadout` (player/enemy parity per `CODE_RULES.md §11.4`).
 */
export function buildEnemyClassIIShieldConfig(
  auxWeaponId?: string | null,
  loadout?: EnemyEquipmentLoadout
): EnemyClassIIShieldConfig {
  const baseSpec = getBaseClassIIShieldSpec(auxWeaponId);
  let ratioDelta = 0;
  let flatCdDelta = 0;
  let cdMultDelta = 0;
  let rebootDelta = 0;
  let heatMultDelta = 0;
  let breakShockwaveDamage = 0;
  let breakShockwaveRadiusPx = 0;

  for (const compId of loadout?.installedComponentIds || []) {
    const comp = BESPOKE_WEAPON_COMPONENT_BY_ID[compId];
    if (!comp?.statModifiers) continue;
    const s = comp.statModifiers;
    ratioDelta += s.shieldAbsorptionRatioDelta ?? 0;
    flatCdDelta += s.breakCooldownSecDelta ?? 0;
    cdMultDelta += s.breakCooldownMultDelta ?? 0;
    rebootDelta += s.rebootEnergyRatioDelta ?? 0;
    heatMultDelta += s.absorbedHitHeatMultDelta ?? 0;
    if ((s.breakShockwaveDamage ?? 0) > breakShockwaveDamage) {
      breakShockwaveDamage = s.breakShockwaveDamage ?? 0;
    }
    if ((s.breakShockwaveRadiusPx ?? 0) > breakShockwaveRadiusPx) {
      breakShockwaveRadiusPx = s.breakShockwaveRadiusPx ?? 0;
    }
  }

  const feats = new Set(loadout?.activeFeatIds || []);
  if (feats.has('empowered_ward') || feats.has('overclocked_ward')) {
    ratioDelta -= 0.05;
  }
  if (feats.has('hardening_light') || feats.has('unfaltering')) {
    rebootDelta += 0.1;
  }

  const absorptionRatio = computeShieldAbsorptionRatio(baseSpec.absorptionRatio, ratioDelta);
  const cooldownDuration = resolveEnergyShieldBreakCooldownSec(
    baseSpec.breakCooldownSec,
    flatCdDelta,
    Math.max(0.4, 1 + cdMultDelta)
  );
  const rebootEnergyRatio = Number(
    Math.max(0.1, Math.min(0.5, BASE_ZERO_ENERGY_REBOOT_RATIO + rebootDelta)).toFixed(2)
  );
  const absorbedHitHeatMult = Number(Math.max(0.25, 1 + heatMultDelta).toFixed(2));

  return {
    absorptionRatio,
    breakCooldownBaseSec: baseSpec.breakCooldownSec,
    cooldownDuration,
    rebootEnergyRatio,
    absorbedHitHeatMult,
    breakShockwaveDamage,
    breakShockwaveRadiusPx,
  };
}

/**
 * Legacy helper retained for compatibility; Class II Redux retires the `10.0s` standby delay.
 */
export function computeEnergyShieldNoDamageDelaySec(
  mods: EnergyShieldDelayModifiers = {}
): number {
  const baseDelay = mods.baseDelaySec ?? BASE_ENERGY_SHIELD_NO_DAMAGE_DELAY_SEC;
  const compMult = Math.max(0.25, mods.componentChargeRateMult ?? 1.0);
  const hwRateMult = Math.max(0.25, mods.hardwareRechargeRateMult ?? 1.0);
  const hwDelayMult = Math.max(0.4, mods.hardwareRechargeDelayMult ?? 1.0);
  const featRateMult =
    (mods.hasEmpoweredWard ? 1.2 : 1.0) * (mods.hasThermalSiphonHot ? 1.25 : 1.0);
  const featDelayMult = mods.hasMediumArmorDelayPenalty ? 1.05 : 1.0;
  const flatPenaltySec =
    (mods.hasRadiantWardFlarePenalty ? 0.4 : 0) + (mods.extraFlatDelaySec ?? 0);
  const combinedRateMult = Math.max(0.25, compMult * hwRateMult * featRateMult);
  const rawDelay = (baseDelay / combinedRateMult) * hwDelayMult * featDelayMult + flatPenaltySec;
  const clamped = Math.max(
    MIN_ENERGY_SHIELD_NO_DAMAGE_DELAY_SEC,
    Math.min(MAX_ENERGY_SHIELD_NO_DAMAGE_DELAY_SEC, rawDelay)
  );
  return Number(clamped.toFixed(2));
}

/**
 * Legacy helper retained for compatibility; returns `0` for Class II Redux shields that use direct Reactor coupling.
 */
export function computeEnemyEnergyShieldNoDamageDelaySec(
  _loadout?: EnemyEquipmentLoadout
): number {
  void _loadout;
  return 0;
}

/**
 * Returns true when `shields` operates as a Class II Advanced Energy Shield.
 */
export function isAdvancedEnergyShieldState(shields: ShieldState): boolean {
  return (
    shields.mode === 'advanced_energy' ||
    (!shields.mode && shields.type === 'energy' && shields.maxCapacity > 0)
  );
}

/**
 * Legacy no-op under Class II Energy Shield Redux (standby wait & heat-charging interruption are retired).
 */
export function interruptEnergyShieldOnDamage(
  shields: ShieldState,
  _extraDelayDebuffSec: number = 0
): void {
  void _extraDelayDebuffSec;
  if (!isAdvancedEnergyShieldState(shields)) return;
  shields.rechargeDelay = 0;
}

/**
 * Advances a Class II Energy Shield Redux Break Cooldown timer by `dt` seconds.
 *
 * The legacy `standby` wait and separate `4:1` `heat_charging` pool loop are retired:
 * active Class II shields absorb damage directly from stored Reactor Energy, and broken
 * shields simply tick down their per-model Break Cooldown (`2.0s–4.0s`) before re-engaging.
 */
export function tickAdvancedEnergyShield(
  shields: ShieldState,
  dt: number,
  _options: EnergyShieldTickOptions = {}
): EnergyShieldTickResult {
  void _options;
  const result: EnergyShieldTickResult = {
    snappedOnline: false,
    shieldRestored: 0,
    heatAdded: 0,
    reachedFullCapacity: false,
  };

  if (dt <= 0) return result;
  shields.rechargeDelay = 0;

  // Sync if external reset (e.g. Campfire / Waygate / Flask) cleared overloaded
  if (!shields.overloaded && shields.energyPhase === 'cooldown') {
    shields.cooldownTimer = 0;
    shields.overloadTimer = 0;
    shields.energyPhase = 'active';
    return result;
  }

  // Only tick Break Cooldown when collapsed
  if (shields.energyPhase === 'cooldown' || shields.overloaded) {
    const nextCd = Math.max(0, (shields.cooldownTimer ?? shields.overloadTimer ?? 0) - dt);
    shields.cooldownTimer = nextCd;
    shields.overloadTimer = nextCd;
    if (nextCd <= 0) {
      shields.overloaded = false;
      shields.cooldownTimer = 0;
      shields.overloadTimer = 0;
      shields.energyPhase = 'active';
      result.snappedOnline = true;
      result.reachedFullCapacity = true;
    }
    return result;
  }

  // Active Class II shields never sit in standby/heat_charging under Redux
  shields.energyPhase = 'active';
  return result;
}

/**
 * Ticks an enemy's Reactor Energy pool, `0E` power-trip lockout + emergency reboot, passive heat cooling,
 * and Class II Energy Shield Break Cooldown with full player parity (`CODE_RULES.md §11.4`).
 */
export function tickEnemyEnergyAndShield(
  enemy: EnemyEntity,
  dt: number
): EnergyShieldTickResult {
  const emptyResult: EnergyShieldTickResult = {
    snappedOnline: false,
    shieldRestored: 0,
    heatAdded: 0,
    reachedFullCapacity: false,
  };
  if (dt <= 0 || enemy.frame.integrity <= 0) return emptyResult;

  const isAdv = isAdvancedEnergyShieldState(enemy.shields);
  if (!isAdv) return emptyResult;

  const maxEnergy = Math.max(1, enemy.maxEnergy ?? enemy.shields.maxCapacity ?? 100);
  enemy.maxEnergy = maxEnergy;
  if (enemy.energy === undefined) {
    enemy.energy = Math.max(0, Math.min(maxEnergy, enemy.shields.capacity ?? maxEnergy));
  }

  // Keep enemy energy & shield capacity synced if a bare call site mutated shields.capacity directly
  if (
    !enemy.shields.overloaded &&
    enemy.shields.energyPhase !== 'cooldown' &&
    enemy.shields.capacity < enemy.energy
  ) {
    enemy.energy = Math.max(0, enemy.shields.capacity);
  }

  // Tick 0E power-trip lockout -> emergency reboot to 15% (or 25% w/ Flash-Reboot Capacitor)
  if ((enemy.powerTripTimer || 0) > 0) {
    enemy.powerTripTimer = Math.max(0, (enemy.powerTripTimer || 0) - dt);
    if (enemy.powerTripTimer <= 0) {
      const rebootRatio =
        enemy.pendingRebootEnergyRatio ??
        enemy.shields.rebootEnergyRatio ??
        BASE_ZERO_ENERGY_REBOOT_RATIO;
      enemy.pendingRebootEnergyRatio = undefined;
      enemy.energy = Math.min(maxEnergy, Math.max(1, Math.round(maxEnergy * rebootRatio)));
    }
  } else {
    const regenRate = enemy.energyRegenPerSec ?? Math.max(6, Math.round(maxEnergy * 0.1));
    enemy.energy = Math.min(maxEnergy, enemy.energy + regenRate * dt);
  }

  // Passive heat venting for enemies with Reactor Heat tracking
  if ((enemy.heat || 0) > 0) {
    enemy.heat = Math.max(0, (enemy.heat || 0) - 8 * dt);
  }

  const tickRes = tickAdvancedEnergyShield(enemy.shields, dt);

  // Mirror Reactor Energy onto legacy capacity fields so existing HUD/AI checks stay accurate
  enemy.shields.maxCapacity = maxEnergy;
  enemy.shields.maxEnergyPool = maxEnergy;
  if (enemy.shields.overloaded || enemy.shields.energyPhase === 'cooldown') {
    enemy.shields.capacity = 0;
    enemy.shields.energyPool = 0;
  } else {
    enemy.shields.capacity = enemy.energy;
    enemy.shields.energyPool = enemy.energy;
  }

  return tickRes;
}
