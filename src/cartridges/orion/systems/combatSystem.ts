/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { soundSystem } from '../../../engine/core/soundSystem';
import {
  ASSIGNABLE_ACTION_CATALOG,
  getResolvedActionDescriptor,
} from '../database/equipment';
import {
  clampTempoMultiplier,
  classifyWeaponCombatArchetype,
  COMBAT_TEMPO_CONSTANTS,
  getWeaponDefinition,
} from '../database/equipment/weapons';
import {
  getWeaponGemCombatModifiers,
  getWeaponGemVisuals,
  getWeaponInstanceEquipWeight,
  normalizeCanonicalFeatId,
  resolveEquippedHardwareStats,
} from '../database/progression';
import { OrionCombatContext, OrionState } from '../types';
import {
  consumePlayerEnergy,
  notifyOrionStateChange,
  triggerActiveReactorLoading,
  updatePlayerEnergyBus,
} from './playerSystem';
import { updateBladeTrails } from './renderSystem';
import { cycleTargetLock, triggerEntityFlash } from './combat/combatHelpers';
import { applyDamageToLayers, resolveEnemyMeleeAttacks } from './combat/damageSystem';
import { executeBasicAttackShot, firePrimarySalvoShot } from './combat/projectileSystem';
import {
  activateAssignedLHoldAction,
  activateResolvedCombatSkill,
  executeActionPayload,
  getResolvedCombatSkills,
  getSkillCooldownKey,
  releaseHeldBlock,
  startHoldingBlock,
  triggerTacticalReload,
  updateActionTimers,
} from './combat/skillExecution';

export * from './combat/combatHelpers';
export * from './combat/damageSystem';
export * from './combat/projectileSystem';
export * from './combat/skillExecution';
export {
  ASSIGNABLE_ACTION_CATALOG,
  consumePlayerEnergy,
  getResolvedActionDescriptor,
  triggerActiveReactorLoading,
  updatePlayerEnergyBus,
};

const DOUBLE_TAP_WINDOW_SEC = 0.26;
const HOLD_TRIGGER_THRESHOLD_SEC = 0.22;

/**
 * Processes per-frame combat button inputs (`A`, `B`, `X`, `Y`, `L`, `R`), weapon swaps, target locking, and skill activations. Mutates `state: OrionState`.
 */
export function handleCombatInput(
  input: {
    pressed: { a: boolean; b: boolean; x: boolean; y: boolean; l: boolean; r: boolean; select: boolean };
    held: { x: boolean; y: boolean; b: boolean; r?: boolean; l?: boolean };
  },
  state: OrionState,
  ctx: OrionCombatContext,
  dt: number
): void {
  const currentWeaponId =
    state.equipmentSlots?.slot1 ||
    state.equippedWeapons[state.activeWeaponIndex] ||
    'gladius_boltcaster';
  const weapon = getWeaponDefinition(currentWeaponId);
  if (!weapon) return;

  const skill0 = weapon.moveset[0];
  const arch = classifyWeaponCombatArchetype(weapon, currentWeaponId);
  const modProfile = getWeaponGemCombatModifiers(state, currentWeaponId).modificationProfile;
  const isBurstVolleyBow = modProfile?.effectiveAction1Mode === 'BURST_VOLLEY';
  const isMeleeOrShield = Boolean(skill0?.noReload) || arch.isMeleeOrShield;
  const isBowWeapon = !isBurstVolleyBow && (arch.isBow || Boolean(skill0?.isChargeable));

  // Melee & Shield weapons never reload
  if (isMeleeOrShield && state.isReloading) {
    state.isReloading = false;
    state.reloadTimer = 0;
    state.ammo = state.maxAmmo;
  }

  const equipped = (state.equippedFeats || []).map((id) => normalizeCanonicalFeatId(id));
  const activeWeaponWt = getWeaponInstanceEquipWeight(currentWeaponId, state);
  const isLightWpn = activeWeaponWt <= 8 || weapon.weightClass === 'light';
  const isMediumWpn = (activeWeaponWt >= 9 && activeWeaponWt <= 14) || weapon.weightClass === 'medium';
  const isHeavyWpn = activeWeaponWt >= 15 || weapon.weightClass === 'heavy';
  const isSuperHeavyWpn = activeWeaponWt >= 18 || (weapon.weightClass === 'heavy' && weapon.handing === '2-hand');

  const hasWeaponWeightHandlingFeat =
    (isLightWpn &&
      (equipped.includes('tree1_light_weapons') ||
        equipped.includes('tree1_medium_weapons') ||
        equipped.includes('tree1_heavy_weapons') ||
        equipped.includes('tree1_superheavy_weapons'))) ||
    (isMediumWpn &&
      (equipped.includes('tree1_medium_weapons') ||
        equipped.includes('tree1_heavy_weapons') ||
        equipped.includes('tree1_superheavy_weapons'))) ||
    (isHeavyWpn &&
      (equipped.includes('tree1_heavy_weapons') ||
        equipped.includes('tree1_superheavy_weapons'))) ||
    (isSuperHeavyWpn && equipped.includes('tree1_superheavy_weapons'));

  // 1. Tick primary chain reloading (strictly for Ranged Basic Attack)
  if (state.isReloading) {
    const hasSuppressedTarget =
      equipped.includes('suppression_chainfire') &&
      state.enemies.some((e) => e.frame.integrity > 0 && (e.stun || 0) > 0);
    const reloadMult =
      ((state.overdriveTimer || 0) > 0 ? 1.6 : 1.0) *
      (hasWeaponWeightHandlingFeat ? 1.18 : 1.0) *
      (hasSuppressedTarget ? 1.3 : 1.0);
    state.reloadTimer -= dt * reloadMult;
    const s1Key = getSkillCooldownKey(currentWeaponId, 0);
    if (state.skillReloadTimers) {
      state.skillReloadTimers[s1Key] = Math.max(0, state.reloadTimer);
    }
    if (state.reloadTimer <= 0) {
      state.isReloading = false;
      state.ammo = state.maxAmmo;
      if (state.skillReloadTimers) {
        state.skillReloadTimers[s1Key] = 0;
      }
      soundSystem.playSelect();
      triggerEntityFlash(state, '#38bdf8', 0.14, 'ready');
      notifyOrionStateChange();
    }
  }

  // 2. Initialize timer objects on state
  state.combatInputTimers = state.combatInputTimers || { x: 0, y: 0, r: 0, l: 0 };
  state.combatHoldTimers = state.combatHoldTimers || { x: 0, y: 0, r: 0, l: 0 };
  state.combatHoldTriggered = state.combatHoldTriggered || {
    x: false,
    y: false,
    r: false,
    l: false,
  };
  state.combatTapPending = state.combatTapPending || {
    x: false,
    y: false,
    r: false,
    l: false,
  };
  state.combatDoubleTapPending = state.combatDoubleTapPending || {
    x: false,
    y: false,
    r: false,
    l: false,
  };

  // Tick down double-tap windows
  for (const k of ['x', 'y', 'r', 'l'] as const) {
    if (state.combatInputTimers[k] > 0) {
      state.combatInputTimers[k] = Math.max(0, state.combatInputTimers[k] - dt);
    }
  }

  const p = input.pressed;
  const h = {
    x: !!input.held.x,
    y: !!input.held.y,
    r: !!input.held.r,
    l: !!input.held.l,
  };

  // ─── [X] BUTTON: Bow Hold-to-Charge · Melee Fluid Combo · Ranged Chain + Double-Tap Reload ───
  if (isBowWeapon) {
    const defaultCharge =
      weapon.weightClass === 'light'
        ? COMBAT_TEMPO_CONSTANTS.BOW_FULL_DRAW_SEC.light
        : weapon.weightClass === 'heavy'
          ? COMBAT_TEMPO_CONSTANTS.BOW_FULL_DRAW_SEC.heavy
          : COMBAT_TEMPO_CONSTANTS.BOW_FULL_DRAW_SEC.medium;
    const drawTimeMult =
      (modProfile
        ? clampTempoMultiplier(modProfile.statModifiers.bowDrawTimeMultiplier)
        : 1.0) * (hasWeaponWeightHandlingFeat ? 0.84 : 1.0);
    const maxCharge = Math.max(
      0.38,
      Math.min(1.5, (skill0?.maxChargeSec ?? defaultCharge) * drawTimeMult)
    );
    state.bowMaxChargeSec = maxCharge;

    if (p.x) {
      if (state.ammo <= 0 && !state.isReloading) {
        firePrimarySalvoShot(state, ctx, false, 0);
      } else if (!state.isReloading && !state.activeActionId && state.activeSkillSlot === null) {
        state.isChargingBow = true;
        state.bowChargeTimer = 0;
        soundSystem.playCharge();
        notifyOrionStateChange();
      }
    }

    if (h.x && state.isChargingBow) {
      if (
        state.isReloading ||
        state.activeActionId ||
        (state.reactorSystem?.powerTripTimer || 0) > 0
      ) {
        state.isChargingBow = false;
        state.bowChargeTimer = 0;
      } else {
        const bowHoldDrainMult = modProfile?.statModifiers.bowDrawHoldDrainMultiplier ?? 1.0;
        const channelDrain =
          (skill0?.channelEnergyPerSec ?? 3.5) * bowHoldDrainMult * dt;
        if (
          !consumePlayerEnergy(state, channelDrain, {
            isChannelOrBoost: true,
            ctx,
          })
        ) {
          state.isChargingBow = false;
          state.bowChargeTimer = 0;
        } else {
          const prevRatio = (state.bowChargeTimer || 0) / maxCharge;
          state.bowChargeTimer = Math.min(maxCharge, (state.bowChargeTimer || 0) + dt);
          const newRatio = state.bowChargeTimer / maxCharge;
          if (prevRatio < 1.0 && newRatio >= 1.0) {
            soundSystem.playSelect();
            triggerEntityFlash(state, '#fde047', 0.12, 'sweet');
          }
          if (Math.random() < 0.45) {
            const ang = Math.random() * Math.PI * 2;
            const dist = 10 + (1 - newRatio) * 8;
            state.particles.push({
              x: state.x + Math.cos(ang) * dist,
              y: state.y + Math.sin(ang) * dist,
              z: state.z + 6,
              vx: -Math.cos(ang) * 28,
              vy: -Math.sin(ang) * 28,
              vz: 4,
              life: 0.18,
              maxLife: 0.18,
              color: newRatio >= 0.85 ? '#fde047' : weapon.bladeTrailColor || '#38bdf8',
              size: newRatio >= 0.85 ? 2.5 : 1.8,
              fade: true,
            });
          }
        }
      }
    } else if (!h.x && state.isChargingBow) {
      const chargeRatio = Math.max(
        0,
        Math.min(1, (state.bowChargeTimer || 0) / Math.max(0.2, maxCharge))
      );
      state.isChargingBow = false;
      state.bowChargeTimer = 0;
      if (!state.isReloading && !state.activeActionId) {
        firePrimarySalvoShot(state, ctx, false, chargeRatio);
      }
      notifyOrionStateChange();
    }
  } else {
    state.isChargingBow = false;
    state.bowChargeTimer = 0;

    if (p.x) {
      state.combatHoldTimers.x = 0;
      state.combatHoldTriggered.x = false;

      const isMidBasicSwing = state.activeSkillSlot === 0 && !state.activeActionId;
      if (
        !isMeleeOrShield &&
        state.combatInputTimers.x > 0 &&
        !isMidBasicSwing &&
        state.ammo < state.maxAmmo &&
        !state.isReloading
      ) {
        state.combatInputTimers.x = 0;
        state.combatQueuedChainShot = false;
        triggerTacticalReload(state, ctx);
      } else {
        state.combatInputTimers.x = DOUBLE_TAP_WINDOW_SEC;
        if (!state.isReloading && !state.activeActionId) {
          if (state.activeSkillSlot === null) {
            firePrimarySalvoShot(state, ctx, false);
          } else if (state.activeSkillSlot === 0) {
            state.combatQueuedChainShot = true;
          }
        }
      }
    }

    if (h.x) {
      state.combatHoldTimers.x += dt;
      if (state.combatHoldTimers.x >= HOLD_TRIGGER_THRESHOLD_SEC && !state.combatHoldTriggered.x) {
        state.combatHoldTriggered.x = true;
        state.combatActiveChain = true;
        state.combatInputTimers.x = 0;
      }
      if (
        state.combatActiveChain &&
        !state.isReloading &&
        state.activeSkillSlot === null &&
        !state.activeActionId
      ) {
        firePrimarySalvoShot(state, ctx, true);
      }
    } else {
      state.combatHoldTimers.x = 0;
      state.combatHoldTriggered.x = false;
      state.combatActiveChain = false;
    }
  }

  // ─── [Y] BUTTON: Tap Release = [Skill 2] · Hold = [Skill 4 / Held Block] (No reload on Skills 2/4) ───
  if (p.y) {
    const isDoubleTap = state.combatInputTimers.y > 0;
    state.combatInputTimers.y = isDoubleTap ? 0 : DOUBLE_TAP_WINDOW_SEC;
    state.combatHoldTimers.y = 0;
    state.combatHoldTriggered.y = false;
    state.combatTapPending.y = true;
    state.combatDoubleTapPending.y = isDoubleTap;
  }

  if (h.y) {
    state.combatHoldTimers.y += dt;
    const skills = getResolvedCombatSkills(state);
    const isSkill4Block = Boolean(skills.skill4?.available && skills.skill4?.isBlock);
    const yHoldThreshold = isSkill4Block ? 0.14 : HOLD_TRIGGER_THRESHOLD_SEC;

    if (state.combatHoldTimers.y >= yHoldThreshold) {
      state.combatTapPending.y = false;
      state.combatDoubleTapPending.y = false;
      state.combatInputTimers.y = 0;
      if (!state.combatHoldTriggered.y && !state.activeActionId) {
        state.combatHoldTriggered.y = true;
        if (isSkill4Block) {
          startHoldingBlock(state, ctx, skills.skill4?.weaponId);
        } else {
          activateResolvedCombatSkill(state, ctx, 4);
        }
      }
    }
  } else {
    if (state.isHoldingBlock) {
      releaseHeldBlock(state);
    }
    if (state.combatTapPending.y && !state.combatHoldTriggered.y) {
      state.combatTapPending.y = false;
      state.combatDoubleTapPending.y = false;
      activateResolvedCombatSkill(state, ctx, 2);
    }
    state.combatHoldTimers.y = 0;
    state.combatHoldTriggered.y = false;
    state.combatTapPending.y = false;
    state.combatDoubleTapPending.y = false;
  }

  // ─── [R] BUTTON: Tap Release = [Skill 3] · Hold = [Skill 5] (No reload on Skills 3/5) ───
  if (p.r) {
    const isDoubleTap = state.combatInputTimers.r > 0;
    state.combatInputTimers.r = isDoubleTap ? 0 : DOUBLE_TAP_WINDOW_SEC;
    state.combatHoldTimers.r = 0;
    state.combatHoldTriggered.r = false;
    state.combatTapPending.r = true;
    state.combatDoubleTapPending.r = isDoubleTap;
  }

  if (h.r) {
    state.combatHoldTimers.r += dt;
    if (state.combatHoldTimers.r >= HOLD_TRIGGER_THRESHOLD_SEC) {
      state.combatTapPending.r = false;
      state.combatDoubleTapPending.r = false;
      state.combatInputTimers.r = 0;
      if (!state.combatHoldTriggered.r && !state.activeActionId) {
        state.combatHoldTriggered.r = true;
        activateResolvedCombatSkill(state, ctx, 5);
      }
    }
  } else {
    if (state.combatTapPending.r && !state.combatHoldTriggered.r) {
      state.combatTapPending.r = false;
      state.combatDoubleTapPending.r = false;
      activateResolvedCombatSkill(state, ctx, 3);
    }
    state.combatHoldTimers.r = 0;
    state.combatHoldTriggered.r = false;
    state.combatTapPending.r = false;
    state.combatDoubleTapPending.r = false;
  }

  // ─── [L] BUTTON: Single Tap Release = [lock/cycle] · Double Tap Release = [unlock] · Hold = [swap] ───
  if (p.l) {
    const isDoubleTap = state.combatInputTimers.l > 0 && state.lockedTargetId !== null;
    state.combatInputTimers.l = isDoubleTap ? 0 : DOUBLE_TAP_WINDOW_SEC;
    state.combatHoldTimers.l = 0;
    state.combatHoldTriggered.l = false;
    state.combatTapPending.l = true;
    state.combatDoubleTapPending.l = isDoubleTap;
  }

  if (h.l) {
    state.combatHoldTimers.l += dt;
    if (state.combatHoldTimers.l >= HOLD_TRIGGER_THRESHOLD_SEC) {
      state.combatTapPending.l = false;
      state.combatDoubleTapPending.l = false;
      state.combatInputTimers.l = 0;
      if (!state.combatHoldTriggered.l) {
        state.combatHoldTriggered.l = true;
        activateAssignedLHoldAction(state, ctx);
      }
    }
  } else {
    if (state.combatTapPending.l && !state.combatHoldTriggered.l) {
      const wasDoubleTap = state.combatDoubleTapPending.l;
      state.combatTapPending.l = false;
      state.combatDoubleTapPending.l = false;
      if (wasDoubleTap && state.lockedTargetId !== null) {
        state.lockedTargetId = null;
        soundSystem.playMenuBeep();
        notifyOrionStateChange();
      } else {
        cycleTargetLock(state, ctx);
      }
    }
    state.combatHoldTimers.l = 0;
    state.combatHoldTriggered.l = false;
    state.combatTapPending.l = false;
    state.combatDoubleTapPending.l = false;
  }
}

/**
 * Advances combat timers, active melee hitboxes, projectiles, heat dissipation, shield recharge, and status effects by `dt` seconds. Mutates `state: OrionState`.
 */
export function updateCombat(
  state: OrionState,
  ctx: OrionCombatContext,
  dt: number
): void {
  const equipped = (state.equippedFeats || []).map((id) => normalizeCanonicalFeatId(id));

  if (state.weaponSwapCooldown > 0) {
    state.weaponSwapCooldown = Math.max(0, state.weaponSwapCooldown - dt);
  }

  // Tick fluid Melee Combo sequence cooldown & idle reset timers
  if ((state.meleeSequenceCooldownTimer || 0) > 0) {
    state.meleeSequenceCooldownTimer = Math.max(
      0,
      (state.meleeSequenceCooldownTimer || 0) - dt
    );
  }
  if ((state.meleeComboResetTimer || 0) > 0 && state.activeSkillSlot !== 0) {
    state.meleeComboResetTimer = Math.max(0, (state.meleeComboResetTimer || 0) - dt);
    if (state.meleeComboResetTimer <= 0) {
      state.meleeComboStep = 0;
    }
  }

  if (state.boosterCooldown > 0) state.boosterCooldown = Math.max(0, state.boosterCooldown - dt);
  if (state.isBoosterDashing && !state.isContinuousBoosting) {
    state.boosterTimer -= dt;
    if (state.boosterTimer <= 0) state.isBoosterDashing = false;
  }

  for (let s = 0; s < state.skillCooldowns.length; s++) {
    if (state.skillCooldowns[s] > 0) {
      state.skillCooldowns[s] = Math.max(0, state.skillCooldowns[s] - dt);
    }
  }
  if (state.flashTimer && state.flashTimer > 0) {
    state.flashTimer = Math.max(0, state.flashTimer - dt);
  }
  for (const e of state.enemies) {
    if (e.flashTimer && e.flashTimer > 0) {
      e.flashTimer = Math.max(0, e.flashTimer - dt);
    }
  }
  updateActionTimers(state, dt);
  updateBladeTrails(state, dt);

  const isPlayerStealthed =
    ((state.darkMatterConcealmentTimer || 0) > 0 ||
      (state.skillActiveTimers?.['util_cloak'] || 0) > 0) &&
    (state.revealedTimer || 0) <= 0;

  // 4.A2 Healing Shadow (Eclipse Regeneration): while stealthed, regenerates +12 Energy Shield/sec (or restores broken Basic Field) and +4 Armor DUR/sec
  if (isPlayerStealthed && equipped.includes('healing_shadow')) {
    if (state.shields.mode === 'advanced_energy') {
      if (!state.shields.overloaded) {
        state.shields.capacity = Math.min(
          state.shields.maxCapacity,
          state.shields.capacity + 12 * dt
        );
        state.shields.energyPool = state.shields.capacity;
      }
    } else if (state.shields.basicBroken) {
      state.shields.basicBroken = false;
      state.shields.overloaded = false;
      state.shields.basicBreakTimer = 0;
      state.shields.overloadTimer = 0;
      state.shields.capacity = state.shields.maxCapacity;
    }
    state.armor.durability = Math.min(
      state.armor.maxDurability,
      state.armor.durability + 4 * dt
    );
  }

  // 3.V2 Infinite Wellspring: passively vents +8 Heat/sec; while Energy > 25%, Energy Shield charging costs 0 Heat and broken Basic Field re-ignites after 4.0s
  if (equipped.includes('infinite_wellspring')) {
    state.heat = Math.max(0, state.heat - 8 * dt);
  }

  // 3.V1 Core Overclock: reaching >=98% Heat triggers 5.0s Overdrive and vents 35 Heat instead of overheating lockout
  state.actionCooldowns = state.actionCooldowns || {};
  if (
    equipped.includes('core_overclock') &&
    state.heat >= state.maxHeat * 0.98 &&
    (state.overdriveTimer || 0) <= 0 &&
    (state.actionCooldowns['feat_core_overclock_cd'] || 0) <= 0
  ) {
    state.overdriveTimer = Math.max(state.overdriveTimer || 0, 5.0);
    state.heat = Math.max(0, state.heat - 35);
    state.actionCooldowns['feat_core_overclock_cd'] = 14;
    triggerEntityFlash(state, '#f97316', 0.2, 'sweet');
    ctx.spawnParticles(state.x, state.y, state.z + 10, 10, '#f97316', 'CORE OVERCLOCK!');
  }

  // 3.A1 Overclock Guard: reaching >=85% Heat auto-vents 25 Heat, grants 2.5s thermal DR barrier, and restores Energy Shield / Guard Posture or Basic Field
  if (
    equipped.includes('overclock_guard') &&
    state.heat >= state.maxHeat * 0.85 &&
    (state.actionCooldowns['feat_overclock_guard_cd'] || 0) <= 0
  ) {
    state.heat = Math.max(0, state.heat - 25);
    state.stealthDrTimer = Math.max(state.stealthDrTimer || 0, 2.5);
    if (state.shields.mode === 'advanced_energy') {
      if (!state.shields.overloaded) {
        state.shields.capacity = Math.min(
          state.shields.maxCapacity,
          state.shields.capacity + 25
        );
        state.shields.energyPool = state.shields.capacity;
      }
    } else {
      state.shields.basicBroken = false;
      state.shields.overloaded = false;
      state.shields.basicBreakTimer = 0;
      state.shields.overloadTimer = 0;
      state.shields.capacity = state.shields.maxCapacity;
    }
    state.shields.guardPosture = Math.min(
      state.shields.maxGuardPosture || 100,
      (state.shields.guardPosture ?? 100) + 25
    );
    state.actionCooldowns['feat_overclock_guard_cd'] = 18;
    triggerEntityFlash(state, '#fb923c', 0.16, 'shield');
    ctx.spawnParticles(state.x, state.y, state.z + 10, 8, '#fb923c', 'OVERCLOCK GUARD (-25 HEAT)');
  }

  // ─── v2.1 / v2.1.1 Three-Class Shield Frame Tick (§6.2 & v2.1.1 §1.2) ──────
  // 1. Advanced Energy Shield Tick (Slot 3 Aux Projector)
  if (state.shields.mode === 'advanced_energy') {
    const maxPool = Math.max(1, state.shields.maxEnergyPool ?? state.shields.maxCapacity);
    state.shields.maxCapacity = maxPool;
    state.shields.maxEnergyPool = maxPool;

    // Sync if external code (e.g. Campfire/Waygate rest) reset overloaded = false & capacity = maxCapacity
    if (!state.shields.overloaded && state.shields.energyPhase === 'cooldown') {
      state.shields.cooldownTimer = 0;
      state.shields.energyPhase =
        state.shields.capacity >= maxPool ? 'active' : 'heat_charging';
    }

    if (state.shields.energyPhase === 'cooldown' || state.shields.overloaded) {
      const nextCd = Math.max(
        0,
        (state.shields.cooldownTimer ?? state.shields.overloadTimer ?? 0) - dt
      );
      state.shields.cooldownTimer = nextCd;
      state.shields.overloadTimer = nextCd;
      if (nextCd <= 0) {
        state.shields.overloaded = false;
        state.shields.cooldownTimer = 0;
        state.shields.overloadTimer = 0;
        const snapRatio = state.shields.snapRatio ?? 0.3;
        const snapAmount = Math.max(1, Math.floor(maxPool * snapRatio));
        state.shields.capacity = Math.min(maxPool, snapAmount);
        state.shields.energyPool = state.shields.capacity;
        state.shields.energyPhase =
          state.shields.capacity >= maxPool ? 'active' : 'heat_charging';
        // CL-150 Ward Mote (shield_07_mote / cl150_ward_mote): cleanses 1 active DoT / restriction on post-cooldown snap
        const slot3Id = state.equipmentSlots?.slot3 || '';
        if (slot3Id.includes('shield_07_mote') || slot3Id.includes('cl150_ward_mote')) {
          state.recoilRestrictionTimer = 0;
        }
        triggerEntityFlash(state, '#38bdf8', 0.12, 'shield');
      }
    } else if (state.shields.capacity < maxPool) {
      state.shields.energyPhase = 'heat_charging';
      // Reactor Overheat Lockout Rule (§3.2): pauses charging when Reactor hits 100% Heat until Heat drops below 80%
      if (state.heat >= state.maxHeat) {
        state.actionCooldowns['eshield_overheat_pause'] = 1;
      } else if (state.heat < state.maxHeat * 0.8) {
        state.actionCooldowns['eshield_overheat_pause'] = 0;
      }
      const isOverheatPaused = (state.actionCooldowns['eshield_overheat_pause'] || 0) > 0;
      if (!isOverheatPaused) {
        const chargeRate = state.shields.chargeRatePerSec || 12;
        const deltaS = Math.min(maxPool - state.shields.capacity, chargeRate * dt);
        state.shields.capacity = Math.min(maxPool, state.shields.capacity + deltaS);
        state.shields.energyPool = state.shields.capacity;

        const zeroHeatCharge =
          equipped.includes('unfaltering') ||
          equipped.includes('hardening_light') ||
          (equipped.includes('infinite_wellspring') &&
            state.energy > state.maxEnergy * 0.25);
        if (!zeroHeatCharge && deltaS > 0) {
          const heatRatio = state.shields.heatPerShieldRatio ?? 0.25;
          state.heat = Math.min(state.maxHeat, state.heat + deltaS * heatRatio);
        }
        if (state.shields.capacity >= maxPool) {
          state.shields.energyPhase = 'active';
        }
      }
    } else {
      state.shields.energyPhase = 'active';
      state.shields.energyPool = maxPool;
    }
  } else {
    // 2. Basic Aether Field Tick (Default When Slot 3 Has No Advanced Energy Shield)
    // v2.1.1 Section 1.2: Native Class I Basic Aether Field Regeneration Parity
    const basicVal = Math.max(1, state.shields.basicValue ?? state.shields.maxCapacity ?? 1);
    state.shields.maxCapacity = basicVal;
    if (!state.shields.overloaded && state.shields.basicBroken && state.shields.capacity > 0) {
      state.shields.basicBroken = false;
      state.shields.basicBreakTimer = 0;
      state.shields.basicReigniteTimer = 0;
    }
    if ((state.shields.basicOverloadImmuneTimer || 0) > 0) {
      state.shields.basicOverloadImmuneTimer = Math.max(
        0,
        (state.shields.basicOverloadImmuneTimer || 0) - dt
      );
    }

    if (state.shields.basicBroken || state.shields.overloaded) {
      state.shields.basicBroken = true;
      state.shields.overloaded = true;
      state.shields.capacity = 0;

      const hasWellspringReignite =
        equipped.includes('infinite_wellspring') && state.energy > state.maxEnergy * 0.25;
      const allGearIds = [
        state.equipmentSlots?.slot1,
        state.equipmentSlots?.slot2,
        state.equipmentSlots?.slot3,
      ].filter((id): id is string => Boolean(id));
      const hasMoonstone = allGearIds.some(
        (wId) => getWeaponGemVisuals(state, wId).gemId === 'moonstone'
      );
      const isOutOfCombat = !state.enemies.some(
        (e) =>
          e.frame.integrity > 0 &&
          (e.state === 'attack' || e.state === 'windup') &&
          Math.hypot(e.x - state.x, e.y - state.y) <= 108
      );

      const baseBreakDuration = hasWellspringReignite
        ? 4.0
        : hasMoonstone && isOutOfCombat
          ? state.reactor === 'Mana'
            ? 4.5
            : 4.75
          : 5.0;

      if (
        typeof state.shields.basicBreakTimer !== 'number' ||
        state.shields.basicBreakTimer <= 0
      ) {
        state.shields.basicBreakDuration = baseBreakDuration;
        state.shields.basicBreakTimer = baseBreakDuration;
      } else if (baseBreakDuration < (state.shields.basicBreakDuration || 5.0)) {
        state.shields.basicBreakDuration = baseBreakDuration;
        state.shields.basicBreakTimer = Math.min(state.shields.basicBreakTimer, baseBreakDuration);
      }

      // Pause overload recovery during 0-Energy Power-Trip lockout or 100% Reactor Overheat
      if (state.heat >= state.maxHeat) {
        state.actionCooldowns['eshield_overheat_pause'] = 1;
      } else if (state.heat < state.maxHeat * 0.8) {
        state.actionCooldowns['eshield_overheat_pause'] = 0;
      }
      const isOverheatPaused = (state.actionCooldowns['eshield_overheat_pause'] || 0) > 0;
      const isPowerTripPaused = (state.reactorSystem?.powerTripTimer || 0) > 0;

      if (!isOverheatPaused && !isPowerTripPaused && state.energy > 0) {
        const hwStats = resolveEquippedHardwareStats(state);
        const delayScale = 1 / Math.max(0.5, hwStats.shieldRechargeDelayMult);
        const heatRatio = state.heat / Math.max(1, state.maxHeat);
        const ventScale = Math.max(0.85, hwStats.heatVentMult * (1 - 0.25 * heatRatio));
        const moonstoneBonus = hasMoonstone ? 1.15 : 1.0;
        const regenStep = dt * delayScale * ventScale * moonstoneBonus;

        state.shields.basicBreakTimer = Math.max(0, state.shields.basicBreakTimer - regenStep);
        state.shields.overloadTimer = state.shields.basicBreakTimer;
        state.shields.basicReigniteTimer = Math.max(
          0,
          (state.shields.basicBreakDuration || 5.0) - state.shields.basicBreakTimer
        );

        if (state.shields.basicBreakTimer <= 0) {
          state.shields.basicBroken = false;
          state.shields.overloaded = false;
          state.shields.basicBreakTimer = 0;
          state.shields.overloadTimer = 0;
          state.shields.basicReigniteTimer = 0;
          state.shields.capacity = basicVal;
          triggerEntityFlash(state, '#38bdf8', 0.12, 'shield');
        }
      } else {
        state.shields.overloadTimer = state.shields.basicBreakTimer;
      }
    } else {
      state.shields.capacity = basicVal;
    }
  }

  // 3. Physical Shield Guard Posture Tick (Regenerates at 22/s after 1.0s of not blocking)
  const maxPosture = state.shields.maxGuardPosture || 100;
  if (state.isHoldingBlock || (state.blockTimer || 0) > 0) {
    state.shields.guardIdleTimer = 0;
  } else {
    state.shields.guardIdleTimer = (state.shields.guardIdleTimer || 0) + dt;
    if (
      state.shields.guardIdleTimer >= 1.0 &&
      (state.shields.guardPosture ?? maxPosture) < maxPosture
    ) {
      state.shields.guardPosture = Math.min(
        maxPosture,
        (state.shields.guardPosture ?? maxPosture) + 22 * dt
      );
    }
  }

  // 4. Enemy Layer 1 Shield Tick (Enemy Energy Shields follow v2.1 Cooldown -> 30% Snap -> Recharge)
  for (const e of state.enemies) {
    if (e.frame.integrity <= 0) continue;
    if (e.shields.type === 'energy' && e.shields.maxCapacity > 0) {
      if (e.shields.overloaded) {
        e.shields.overloadTimer = Math.max(0, (e.shields.overloadTimer || 0) - dt);
        e.shields.cooldownTimer = e.shields.overloadTimer;
        if (e.shields.overloadTimer <= 0) {
          e.shields.overloaded = false;
          e.shields.energyPhase = 'heat_charging';
          const snapAmt = Math.max(1, Math.floor(e.shields.maxCapacity * 0.3));
          e.shields.capacity = snapAmt;
          e.shields.energyPool = snapAmt;
        }
      } else if (e.shields.capacity < e.shields.maxCapacity) {
        const eChargeRate = e.shields.chargeRatePerSec || 10;
        e.shields.capacity = Math.min(
          e.shields.maxCapacity,
          e.shields.capacity + eChargeRate * dt
        );
        e.shields.energyPool = e.shields.capacity;
        if (e.shields.capacity >= e.shields.maxCapacity) {
          e.shields.energyPhase = 'active';
        }
      }
    }
  }

  // ─── v2.1 Dynamic Per-Frame Energy Bus, Discrete Pulse Cycles & Thermal Venting ───
  updatePlayerEnergyBus(state, ctx, dt);

  if (state.activeSkillSlot !== null || state.activeActionId) {
    const currentWeaponId =
      state.equipmentSlots?.slot1 ||
      state.equippedWeapons[state.activeWeaponIndex] ||
      'gladius_boltcaster';
    const weapon = getWeaponDefinition(currentWeaponId);
    const arch = classifyWeaponCombatArchetype(weapon, currentWeaponId);
    const isMeleeOrShield = arch.isMeleeOrShield;
    const gemVis = getWeaponGemVisuals(state, currentWeaponId);
    const isLegendaryWeapon = Boolean(
      weapon?.isLegendary || weapon?.weaponTier === 'legendary'
    );
    const trailColor =
      gemVis.gemId || isLegendaryWeapon
        ? gemVis.color
        : weapon?.bladeTrailColor || (isMeleeOrShield ? '#cbd5e1' : '#38bdf8');
    const coreColor =
      gemVis.gemId || isLegendaryWeapon ? gemVis.coreColor : '#fffbeb';

    if (state.skillTellTimer > 0) {
      state.skillTellTimer -= dt;
      if (Math.random() < 0.4) {
        state.particles.push({
          x: state.x + (Math.random() - 0.5) * 8,
          y: state.y + (Math.random() - 0.5) * 8,
          z: state.z + 8,
          vx: 0,
          vy: -10,
          vz: 10,
          life: 0.2,
          maxLife: 0.2,
          color: trailColor,
          size: 2,
          fade: true,
        });
      }

      if (state.skillTellTimer <= 0) {
        if (state.activeSkillSlot === 0 && !state.activeActionId) {
          executeBasicAttackShot(state, ctx, currentWeaponId, trailColor, coreColor);
        } else if (state.activeActionId) {
          executeActionPayload(state, ctx, state.activeActionId, applyDamageToLayers);
        }
      }
    } else {
      state.skillActionTimer -= dt;
      if (state.skillActionTimer <= 0) {
        const finishedBasicShot = state.activeSkillSlot === 0 && !state.activeActionId;
        state.activeSkillSlot = null;
        state.activeActionId = null;
        state.activeSkillCooldownKey = null;
        if (finishedBasicShot && state.combatQueuedChainShot && !state.isReloading) {
          state.combatQueuedChainShot = false;
          firePrimarySalvoShot(state, ctx, false);
        }
      }
    }
  }

  resolveEnemyMeleeAttacks(state, ctx);
}
