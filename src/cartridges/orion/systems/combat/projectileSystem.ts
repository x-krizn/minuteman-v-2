/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { soundSystem } from '../../../../engine/core/soundSystem';
import { TILE_SIZE } from '../../constants';
import { resolveEnemyLoadoutCombatProfile } from '../../database/enemies/belldor/enemyLoadouts';
import {
  clampTempoMultiplier,
  classifyWeaponCombatArchetype,
  COMBAT_TEMPO_CONSTANTS,
  getWeaponDefinition,
  isLauncherEquipment,
  resolveRangedBasicShotProfile,
} from '../../database/equipment/weapons';
import {
  SPEAR_POINT_BLANK_DAMAGE_MULT,
  SPEAR_POINT_BLANK_RADIUS_PX,
} from '../../database/equipment/weapons/builder';
import {
  ACTION_MODIFICATION_CATALOG,
  computeInterfaceFeatModifiers,
  doesLoadoutMeetDualWieldRequirement,
  doesPilotMeetFeatEquipmentRequirement,
  getActiveLegendaryEngineHooks,
  getNativeInteractionForSlot,
  getWeaponGemCombatModifiers,
  getWeaponGemVisuals,
  getWeaponInstanceEquipWeight,
  normalizeCanonicalFeatId,
  resolveEquippedHardwareStats,
} from '../../database/progression';
import { OrionCombatContext, OrionState } from '../../types';
import { inferVfxWeaponCategory } from '../render/tacticalVfxRenderer';
import { resolvePilotWeaponHandOffset } from '../render/turbineChainRenderer';
import {
  getActionHitFeelSpec,
  shouldTriggerSpectralVolley,
} from './actionChoreography';
import { resolveAmbushMultiHitPlan } from './tree0MobilityRuntime';
import {
  computeMeleeImpulse,
  computeMomentumFraction,
  computeRangedImpulse,
  formatInertiaOutcomeLabel,
  INERTIA_CONSTANTS,
  resolveEnemyInertiaProfile,
  resolveHitInertia,
  resolvePlayerInertiaProfile,
  resolveRecoil,
  resolveWeaponAttackInertiaSpec,
} from '../inertiaSystem';
import {
  computeAction1BaseHeatCost,
  consumePlayerEnergy,
  HEAT_DECAY_DELAY_SEC,
  isPlayerThermallyLocked,
  isProjectileBlockedAt,
  notifyOrionStateChange,
  triggerActiveReactorLoading,
  triggerThermalLockout,
} from '../playerSystem';
import {
  COMBAT_BALANCE_CAPS,
  evaluatePositionalHitQuality,
  getCombatAimVector,
  getLockedTarget,
  isTargetInDirectionalArc,
  isTargetInImpactZone,
  isTargetInThrustCorridor,
  isTargetTrulyStaggered,
  normalizeAngleDiff,
  resolveIndirectTargetPoint,
  resolveUnifiedPlayerDamageMultiplier,
  solveIndirectLobFlight,
  triggerEntityFlash,
} from './combatHelpers';
import {
  applyDamageToLayers,
  applyHardCrowdControl,
  buildEnemyClassIIDamageOptions,
  buildPlayerDamageLayerOptions,
  computeCappedPlayerNonGuardDamageMultiplier,
  PERFECT_BLOCK_WINDOW_SEC,
  resolveEnemyPerHitIntegrityCap,
  restorePlayerLayer1Shield,
  triggerGorgonsGazeCone,
} from './damageSystem';
import {
  applyMartialAndGrandmasterPostHit,
  resolveMartialCombatSnapshot,
} from './martialCodexCombatHooks';
import {
  breakDarkMatterConcealmentOnAction,
  getSkillCooldownKey,
} from './skillExecution';
import { resolveFieldSlowMultipliersAt } from './tree0MobilityRuntime';

/**
 * Executes `firePrimarySalvoShot` (fire primary salvo shot) in `projectileSystem.ts`. Mutates `state: OrionState`.
 */
export function firePrimarySalvoShot(
  state: OrionState,
  _ctx: OrionCombatContext,
  _isAuto: boolean,
  bowChargeRatio?: number
): boolean {
  if ((state.reactorSystem?.powerTripTimer || 0) > 0) {
    soundSystem.playMenuBeep();
    return false;
  }
  const currentWeaponId =
    state.equipmentSlots?.slot1 ||
    state.equippedWeapons[state.activeWeaponIndex] ||
    'gladius_boltcaster';
  const weapon = getWeaponDefinition(currentWeaponId);
  if (!weapon) return false;

  const skill0 = weapon.moveset[0];
  const arch = classifyWeaponCombatArchetype(weapon, currentWeaponId);
  const isMeleeOrShield = Boolean(skill0?.noReload) || arch.isMeleeOrShield;

  const s1Key = getSkillCooldownKey(currentWeaponId, 0);

  if (isMeleeOrShield) {
    if ((state.meleeSequenceCooldownTimer || 0) > 0) {
      return false;
    }
    state.isReloading = false;
    state.reloadTimer = 0;
    state.ammo = state.maxAmmo;
  } else if (state.ammo <= 0) {
    const reloadDur = state.reloadDuration || weapon.reloadDurationSec;
    state.isReloading = true;
    state.reloadTimer = reloadDur;
    state.skillReloadTimers = state.skillReloadTimers || {};
    state.skillReloadTimers[s1Key] = reloadDur;
    soundSystem.playMenuBeep();
    notifyOrionStateChange();
    return false;
  }

  const equipped = (state.equippedFeats || [])
    .map((fid) => normalizeCanonicalFeatId(fid))
    .filter((fid) => doesPilotMeetFeatEquipmentRequirement(state, fid).met);
  const isArtilleryAssistActive =
    equipped.includes('artillery_assist') &&
    state.activeMobilityStance === 'artillery_assist';
  const hasRecoilAnchorDeployed =
    isArtilleryAssistActive &&
    (equipped.includes('recoil_anchor') || equipped.includes('siege_outrigger')) &&
    (state.stationaryAnchorTimer || 0) >= 0.5;
  const artilleryTellMult = hasRecoilAnchorDeployed
    ? arch.weightClass === 'heavy'
      ? 0.72
      : 0.78
    : isArtilleryAssistActive
      ? 0.85
      : 1.0;

  const installedMeleeModId = state.equipmentSlots?.installedMods?.melee;
  const meleeMod = ACTION_MODIFICATION_CATALOG.find((m) => m.id === installedMeleeModId);
  const installedRangedModId = state.equipmentSlots?.installedMods?.ranged;
  const rangedMod = ACTION_MODIFICATION_CATALOG.find((m) => m.id === installedRangedModId);
  const hwStats = resolveEquippedHardwareStats(state);
  const gemCombatMods = getWeaponGemCombatModifiers(state, currentWeaponId);
  const modProfile = gemCombatMods.modificationProfile;
  const compDurationMult = modProfile
    ? 1.0 / Math.max(0.7, Math.min(1.3, modProfile.clampedTempoMultiplier || 1.0))
    : 1.0;
  const martialTellSnap = resolveMartialCombatSnapshot(state, {
    actionSlot: 1,
    isRanged: !isMeleeOrShield,
  });
  const thermalSlowMult = isPlayerThermallyLocked(state)
    ? COMBAT_BALANCE_CAPS.THERMAL_LOCKOUT_BASIC_TEMPO_MULT
    : 1.0;
  const tellMult =
    clampTempoMultiplier(
      (isMeleeOrShield
        ? (meleeMod?.modifiers.tellDurationMult ?? 1.0)
        : (rangedMod?.modifiers.tellDurationMult ?? 1.0)) *
        hwStats.tellDurationMult *
        compDurationMult *
        artilleryTellMult *
        martialTellSnap.tellDurationMult
    ) * thermalSlowMult;

  const rawComboSteps = isMeleeOrShield ? skill0.comboSequence : undefined;
  const comboSteps =
    rawComboSteps && modProfile?.comboStepCountOverride
      ? rawComboSteps.slice(0, Math.max(2, modProfile.comboStepCountOverride))
      : rawComboSteps;
  const currentStepIdx = comboSteps?.length
    ? (state.meleeComboStep || 0) % comboSteps.length
    : 0;
  const activeComboStep = comboSteps?.[currentStepIdx];

  state.activeSkillSlot = 0;
  state.activeActionId = null;
  state.activeSkillCooldownKey = s1Key;
  state.activeActionHand = isLauncherEquipment(currentWeaponId) ? 'dorsal' : 'main';
  state.activeActionWeight = weapon.weightClass || 'medium';
  state.activeMoveStyle = activeComboStep?.style || (isMeleeOrShield ? 'slash' : 'volley');
  state.pendingBowChargeRatio = bowChargeRatio;
  breakDarkMatterConcealmentOnAction(state, _ctx);

  if (isMeleeOrShield && activeComboStep) {
    const rawTell = Math.max(0.08, activeComboStep.tellDurationSec * tellMult);
    const minTotalStep = COMBAT_TEMPO_CONSTANTS.MELEE_COMBO_STEP_SEC.minFloor;
    const rawAction = Math.max(
      minTotalStep - rawTell,
      activeComboStep.actionDurationSec * tellMult
    );
    state.skillTellTimer = Number(rawTell.toFixed(3));
    state.skillTellMaxTimer = state.skillTellTimer;
    state.skillActionTimer = Number(rawAction.toFixed(3));
    state.skillActionMaxTimer = state.skillActionTimer;
    state.meleeComboResetTimer =
      (skill0.comboResetWindowSec ?? 1.45) + state.skillTellTimer + state.skillActionTimer;
  } else if (
    skill0.isChargeable &&
    bowChargeRatio !== undefined &&
    modProfile?.effectiveAction1Mode !== 'BURST_VOLLEY'
  ) {
    // Bow release: immediate crisp release tell since the player already held draw
    state.skillTellTimer = 0.045;
    state.skillTellMaxTimer = 0.045;
    state.skillActionTimer = Math.max(0.22, skill0.actionDurationSec * tellMult);
    state.skillActionMaxTimer = state.skillActionTimer;
  } else {
    // Ranged Basic Attack: per-shot cadence decoupled from doubled magazine size (`shotsPerChain`)
    const rawTell = Math.max(0.065, skill0.tellDurationSec * tellMult);
    const minTotalShot = COMBAT_TEMPO_CONSTANTS.RANGED_BASIC_SHOT_SEC.minFloor;
    const rawAction = Math.max(
      minTotalShot - rawTell,
      skill0.actionDurationSec * tellMult
    );
    state.skillTellTimer = Number(rawTell.toFixed(3));
    state.skillTellMaxTimer = state.skillTellTimer;
    state.skillActionTimer = Number(rawAction.toFixed(3));
    state.skillActionMaxTimer = state.skillActionTimer;
  }
  return true;
}

/**
 * Executes a single basic attack chain strike/shot (`activeSkillSlot === 0`) when `skillTellTimer` reaches 0.
 */
export function executeBasicAttackShot(
  state: OrionState,
  ctx: OrionCombatContext,
  currentWeaponId: string,
  trailColor: string,
  coreColor: string
): void {
  const weapon = getWeaponDefinition(currentWeaponId);
  const action = weapon?.moveset[0];
  const arch = classifyWeaponCombatArchetype(weapon, currentWeaponId);
  const gemCombatMods = getWeaponGemCombatModifiers(state, currentWeaponId);
  const modProfile = gemCombatMods.modificationProfile;
  const activeLegendaryHooks = modProfile?.activeLegendaryHooks || [];
  const hasBypassLayer1Shields = activeLegendaryHooks.includes('BYPASS_LAYER1_SHIELDS');
  const hasZeroHitStop = activeLegendaryHooks.includes('ZERO_HIT_STOP');
  const hasPermanentKill = activeLegendaryHooks.includes('PERMANENT_KILL_PREVENT_RESURRECT');
  const hasTwinBladeExecution = activeLegendaryHooks.includes('TWIN_BLADE_DUAL_EXECUTION');
  const hasGorgonsGaze =
    activeLegendaryHooks.includes('BYPASS_BOSS_CC_IMMUNITY_PETRIFY') ||
    getActiveLegendaryEngineHooks(state, state.equipmentSlots?.slot2).has(
      'BYPASS_BOSS_CC_IMMUNITY_PETRIFY'
    );
  const compStats = modProfile?.statModifiers;
  const isBurstVolleyBow = modProfile?.effectiveAction1Mode === 'BURST_VOLLEY';
  const isMeleeOrShield = Boolean(action?.noReload) || arch.isMeleeOrShield;
  const isBowWeapon = !isBurstVolleyBow && (arch.isBow || Boolean(action?.isChargeable));
  const gemVis = getWeaponGemVisuals(state, currentWeaponId);
  const activeFeats = (state.equippedFeats || [])
    .map((fid) => normalizeCanonicalFeatId(fid))
    .filter((fid) => doesPilotMeetFeatEquipmentRequirement(state, fid).met);
  const featMods = computeInterfaceFeatModifiers(state.equippedFeats || [], state);
  const loadPenalty = state.gates?.loadPenalty;
  const aim = getCombatAimVector(state);
  const currentWpnWt = getWeaponInstanceEquipWeight(currentWeaponId, state);
  const hasLightWpnFeat = currentWpnWt <= 8 && activeFeats.includes('tree1_light_weapons');
  const hasMediumWpnFeat = currentWpnWt <= 14 && activeFeats.includes('tree1_medium_weapons');
  const hasHeavyWpnFeat = currentWpnWt >= 15 && activeFeats.includes('tree1_heavy_weapons');
  const hasSuperHeavyWpnFeat =
    currentWpnWt >= 18 && activeFeats.includes('tree1_superheavy_weapons');

  const isStealthAmbush =
    (state.stealthDrTimer || 0) > 0 ||
    (state.darkMatterConcealmentTimer || 0) > 0 ||
    (state.skillActiveTimers?.['util_cloak'] || 0) > 0;
  const stealthAmbushMult =
    isStealthAmbush && activeFeats.includes('md_6_5c_quantum_assassin')
      ? 1.24
      : isStealthAmbush &&
          activeFeats.some((f) =>
            ['phantom_strike', 'md_2_2_half_shaft_anchor', 'md_3_2_pommel_hook_arc', 'angel_of_death'].includes(f)
          )
        ? 1.15
        : 1.0;
  const twinLinkMult =
    activeFeats.includes('main_weapon_twin_link') &&
    doesLoadoutMeetDualWieldRequirement(state, 'paired').met
      ? 1.12
      : activeFeats.includes('sidearm_twin_link') &&
          doesLoadoutMeetDualWieldRequirement(state, 'unpaired').met
        ? 1.08
        : 1.0;
  const martyrsMult =
    activeFeats.includes('martyrs_resolve') && state.frame.integrity <= 80 ? 1.15 : 1.0;
  const overdriveBonusMult = (state.overdriveTimer || 0) > 0 ? 1.22 : 1.0;

  if (!action) return;
  if (!isMeleeOrShield && state.ammo <= 0) return;

  const bowChargeRatio = isBowWeapon
    ? Math.max(0, Math.min(1, state.pendingBowChargeRatio ?? 0))
    : 0;
  state.pendingBowChargeRatio = undefined;

  // v2.1 Action Energy Cost deduction for Basic Attack (Casters, Firearms, Launchers; Bows drain while holding draw)
  const effectiveAction1DamageType = modProfile?.effectiveDamageType || action.damageType;
  const rawActionEnergy = action.actionEnergyCost ?? weapon?.actionEnergyCost ?? 0;
  if (!isBowWeapon && rawActionEnergy > 0) {
    const scaledActionEnergy =
      rawActionEnergy * (modProfile?.actionEnergyCostMultiplier ?? 1.0);
    if (
      !consumePlayerEnergy(state, scaledActionEnergy, {
        weaponId: currentWeaponId,
        actionSlot: 1,
        damageType: effectiveAction1DamageType,
        isCasterOrBeam:
          arch.category === 'Casters' || effectiveAction1DamageType === 'Beam',
        ctx,
      })
    ) {
      return;
    }
  }

  if (!isMeleeOrShield) {
    state.ammo = Math.max(0, state.ammo - 1);
  } else {
    state.ammo = state.maxAmmo;
    state.isReloading = false;
  }

  const rawComboSteps = isMeleeOrShield ? action.comboSequence : undefined;
  const comboSteps =
    rawComboSteps && modProfile?.comboStepCountOverride
      ? rawComboSteps.slice(0, Math.max(2, modProfile.comboStepCountOverride))
      : rawComboSteps;
  const stepCount = comboSteps?.length || 1;
  const stepIdx = isMeleeOrShield ? (state.meleeComboStep || 0) % stepCount : 0;
  const comboStep = comboSteps?.[stepIdx];
  const isStep1 = isMeleeOrShield && stepIdx === 0;
  const isFinisherStep = isMeleeOrShield && stepIdx === stepCount - 1 && stepCount > 1;
  if (isFinisherStep) {
    triggerActiveReactorLoading(state, 'melee_combo_finisher', ctx);
  }

  const bowHoldDrainMult = compStats?.bowDrawHoldDrainMultiplier ?? 1.0;
  const bowHeatMult = isBowWeapon ? 1.0 + 0.65 * bowChargeRatio * bowHoldDrainMult : 1.0;
  const bowDmgMult = isBowWeapon ? 1.0 + 0.85 * bowChargeRatio : 1.0;
  const overloadCleaveMult =
    isFinisherStep &&
    activeFeats.includes('md_6_4a_cleave_counter_suppression') &&
    state.heat >= state.maxHeat * 0.5
      ? 1.25
      : 1.0;
  const stepSpecificMult = isStep1
    ? (compStats?.step1BcuMultiplier ?? 1.0)
    : isFinisherStep
      ? (compStats?.finisherBcuMultiplier ?? 1.0) * overloadCleaveMult
      : 1.0;
  const comboDmgMult = (comboStep?.damageMult ?? 1.0) * stepSpecificMult;

  const baseActionHeat = computeAction1BaseHeatCost(
    action.heatCost,
    compStats,
    hasLightWpnFeat
  );
  const shotHeat =
    baseActionHeat *
    bowHeatMult *
    (loadPenalty?.heatMult ?? 1.0) *
    featMods.heatGenMult;
  state.heat = Math.min(state.maxHeat, state.heat + shotHeat);
  if (
    isFinisherStep &&
    activeFeats.includes('md_6_4a_cleave_counter_suppression') &&
    state.heat >= state.maxHeat * 0.5
  ) {
    state.heat = Math.max(0, state.heat - 10);
  }
  state.heatDecayDelayTimer = Math.max(
    state.heatDecayDelayTimer || 0,
    HEAT_DECAY_DELAY_SEC
  );
  if (state.heat >= state.maxHeat) {
    triggerThermalLockout(state, ctx);
  }
  const martialShotSnap = resolveMartialCombatSnapshot(state, {
    actionSlot: 1,
    isRanged: !isMeleeOrShield,
    isFinisher: isFinisherStep,
  });
  const baseShotDamage = action.damage * bowDmgMult * comboDmgMult;
  const preHitPassiveFactors = [
    featMods.damageMult,
    gemCombatMods.damageMult,
    martialShotSnap.damageMult,
    twinLinkMult,
    martyrsMult,
  ];
  const preHitTacticalFactors = [overdriveBonusMult, stealthAmbushMult];
  const shotDmg = Math.max(
    1,
    Math.round(
      baseShotDamage *
        resolveUnifiedPlayerDamageMultiplier(
          preHitPassiveFactors,
          preHitTacticalFactors
        )
    )
  );
  const thrPierceDelta =
    (compStats?.thrPierceDelta ?? 0) +
    martialShotSnap.armorThrIgnoreDelta +
    (isStealthAmbush && activeFeats.includes('phantom_strike') ? 10 : 0);
  const durShredMult =
    (compStats?.durShredMultiplier ?? 1.0) *
    martialShotSnap.armorDurShredMult *
    (hasHeavyWpnFeat ? 1.18 : 1.0) *
    (hasSuperHeavyWpnFeat ? 1.2 : 1.0) *
    (isStealthAmbush && activeFeats.includes('md_2_2_half_shaft_anchor') ? 1.3 : 1.0);
  const shieldDmgMult = compStats?.shieldDamageMultiplier ?? 1.0;

  // Track authoritative move style for this combo step so rigs and hit feel stay synchronized
  if (isMeleeOrShield) {
    state.activeMoveStyle = comboStep?.style || 'slash';
  } else {
    state.activeMoveStyle = 'volley';
  }

  // Advance Melee Combo Step & set internal reset timer / deliberate finisher recovery
  if (isMeleeOrShield) {
    const nextStep = ((state.meleeComboStep || 0) + 1) % stepCount;
    state.meleeComboStep = nextStep;
    if (nextStep === 0 && stepCount > 1) {
      const wClass = arch.weightClass;
      const baseFinisherRecovery =
        wClass === 'light' ? 0.45 : wClass === 'heavy' ? 0.75 : 0.58;
      const nativeRecoveryMult = clampTempoMultiplier(
        getNativeInteractionForSlot(state, 'slot1').payload.swapRecoveryMult *
          martialShotSnap.finisherRecoveryMult
      );
      state.meleeSequenceCooldownTimer = Number(
        (baseFinisherRecovery * nativeRecoveryMult).toFixed(3)
      );
      state.meleeComboResetTimer = 0;
    } else {
      state.meleeComboResetTimer = action.comboResetWindowSec ?? 1.45;
    }
  }

  // §3.5 Critical Frame State (LOCKED): 15% misfire chance per shot when Frame Integrity <= 40 HP
  const isCriticalMisfire = state.frame.integrity <= 40 && Math.random() < 0.15;

  if (isCriticalMisfire) {
    soundSystem.playMenuBeep();
    ctx.spawnParticles(
      state.x + aim.dx * 8,
      state.y + aim.dy * 8,
      state.z + 8,
      6,
      '#f87171',
      'MISFIRE! (CRITICAL)'
    );
  } else if (isMeleeOrShield) {
    const aimAngle = Math.atan2(aim.dy, aim.dx);
    const opticMult = (state.opticMarkTimer || 0) > 0 ? 1.25 : 1.0;
    const playerBasicProf = resolvePlayerInertiaProfile(state);
    const basicWeaponSpec = resolveWeaponAttackInertiaSpec(currentWeaponId, 0, state);
    const hwStats = resolveEquippedHardwareStats(state);
    const recoilScale = compStats?.recoilMultiplier ?? 1.0;

    // Apply Melee Attack Recoil / Movement Restriction (§2.3, §7)
    const meleeRecoilRes = resolveRecoil({
      recoilImpulseJ:
        basicWeaponSpec.attackWeight * basicWeaponSpec.attackSpeed * 0.45 * recoilScale,
      shooterFrameWeight: playerBasicProf.totalBaseWeight,
      shooterStability: playerBasicProf.stability,
    });
    if (meleeRecoilRes.restrictionSec > 0) {
      state.recoilRestrictionTimer = Math.max(
        state.recoilRestrictionTimer || 0,
        meleeRecoilRes.restrictionSec
      );
      state.recoilSpeedMult = meleeRecoilRes.speedMultiplier;
    }

    let basicHitGrantedBonus = false;
    const resolveMeleeHit = (
      e: (typeof state.enemies)[number],
      stunSec: number = 0.22,
      knockbackDist: number = 0,
      extraArmorDent: number = 0,
      shieldBypassRatio: number = 0,
      maxReach: number = 28
    ) => {
      e.hurt = 0.2;
      if (hasPermanentKill) {
        e.preventResurrection = true;
      }
      const hitEval = evaluatePositionalHitQuality(
        currentWeaponId,
        state.x,
        state.y,
        aimAngle,
        maxReach,
        e.x,
        e.y,
        false
      );
      const totalDent = Math.round(
        (extraArmorDent +
          (comboStep?.extraArmorDent || 0) +
          gemCombatMods.extraArmorDentOnHit) *
          durShredMult
      );
      if (totalDent > 0 && e.armor.durability > 0) {
        e.armor.durability = Math.max(0, e.armor.durability - totalDent);
      }

      // Hooked / Barbed Blade or Halberd Billhook strips target forward momentum fraction (μ)
      if ((compStats?.targetMuStripOnHit ?? 0) > 0) {
        const stripRatio = Math.max(0, Math.min(0.85, compStats?.targetMuStripOnHit ?? 0));
        e.vx = (e.vx || 0) * (1 - stripRatio);
        e.vy = (e.vy || 0) * (1 - stripRatio);
      }

      // Resolve Melee Inertia (`J_melee = (attack_weight + m_attacker * μ_attacker * commitment) * attack_speed`)
      const kdx = e.x - state.x;
      const kdy = e.y - state.y;
      const kNorm = Math.hypot(kdx, kdy) || 1;
      const impDx = kdx / kNorm;
      const impDy = kdy / kNorm;

      const rawAttackerMu = computeMomentumFraction(state.vx, state.vy, impDx, impDy);
      const hasKineticComp =
        (state.equippedFeats || []).includes('shock_dampening') &&
        state.activeMobilityStance === 'shock_dampening' &&
        (state.equippedFeats || []).includes('kinetic_compensation') &&
        (state.isBoosterDashing || state.isContinuousBoosting) &&
        rawAttackerMu > 0;
      const attackerMu = hasKineticComp ? rawAttackerMu * 2 : rawAttackerMu;
      const hitFeelSpec = getActionHitFeelSpec(comboStep?.style || state.activeMoveStyle || 'slash');
      const stepKbScale = (comboStep?.knockbackScale ?? 1.0) * hitFeelSpec.impulseScale;
      const meleeImpulseMult =
        (compStats?.meleeImpulseMultiplier ?? 1.0) * martialShotSnap.meleeImpulseMult;
      const impulseJ =
        computeMeleeImpulse(
          basicWeaponSpec.attackWeight *
            stepKbScale *
            (1 + knockbackDist * 0.04) *
            (hitEval.quality === 'sweet' ? 1.2 : 1.0),
          basicWeaponSpec.attackSpeed,
          playerBasicProf.totalBaseWeight,
          attackerMu,
          basicWeaponSpec.commitment
        ) * meleeImpulseMult;
      applyMartialAndGrandmasterPostHit(state, ctx, e, martialShotSnap, {
        actionSlot: 1,
        isRanged: false,
        isFinisher: isFinisherStep,
      });
      const eProf = resolveEnemyInertiaProfile(e);
      const defenderMu = computeMomentumFraction(e.vx || 0, e.vy || 0, -impDx, -impDy);
      const existingSpeed = Math.hypot(e.knockbackVx || 0, e.knockbackVy || 0);
      const rawInertiaRes = resolveHitInertia({
        impulseJ,
        defenderWeight: eProf.baseWeight,
        defenderMu,
        defenderStability: eProf.stability,
        isRanged: false,
        defenderShieldsActive: e.shields.capacity > 0,
        existingKnockbackSpeedPx: existingSpeed,
      });
      const enemyLoadoutProf = resolveEnemyLoadoutCombatProfile(e, state, {
        incomingFromX: state.x,
        incomingFromY: state.y,
        incomingDamageType: effectiveAction1DamageType,
      });
      const inertiaRes = enemyLoadoutProf.hasHyperArmorDuringAttack
        ? {
            ...rawInertiaRes,
            outcome: 'none' as const,
            displacementSpeedPx: 0,
            recoverySec: 0,
            knockdownSec: 0,
            hitstopSec: 0,
          }
        : rawInertiaRes;

      let nextKvx = (e.knockbackVx || 0) + impDx * inertiaRes.displacementSpeedPx;
      let nextKvy = (e.knockbackVy || 0) + impDy * inertiaRes.displacementSpeedPx;
      const nextMag = Math.hypot(nextKvx, nextKvy);
      if (nextMag > INERTIA_CONSTANTS.MAX_KNOCKBACK_SPEED_PX) {
        const capScale = INERTIA_CONSTANTS.MAX_KNOCKBACK_SPEED_PX / nextMag;
        nextKvx *= capScale;
        nextKvy *= capScale;
      }
      e.knockbackVx = nextKvx;
      e.knockbackVy = nextKvy;
      e.lastInertiaOutcome = inertiaRes.outcome;
      e.lastInertiaOutcomeTimer = 0.55;
      if (hasZeroHitStop) {
        state.hitstopTimer = 0;
      } else {
        const styledHitstop =
          (inertiaRes.hitstopSec + hitEval.extraHitstopSec) * hitFeelSpec.hitstopScale;
        state.hitstopTimer = Math.max(state.hitstopTimer || 0, styledHitstop);
      }

      // Directional contact sparks tuned to the move's physical motion
      const hitAng = Math.atan2(impDy, impDx);
      const sparkCount = hitFeelSpec.sparkPattern === 'ground_burst' ? 6 : 4;
      for (let s = 0; s < sparkCount; s++) {
        let spAng = hitAng + (Math.random() - 0.5) * 0.85;
        let vz = 16 + Math.random() * 20;
        let spd = 48 + Math.random() * 52;
        if (hitFeelSpec.sparkPattern === 'tangential') {
          spAng = hitAng + (comboStep?.flipDir ? -0.95 : 0.95) + (Math.random() - 0.5) * 0.55;
        } else if (hitFeelSpec.sparkPattern === 'ground_burst') {
          spAng = (s / sparkCount) * Math.PI * 2 + Math.random() * 0.4;
          vz = 26 + Math.random() * 28;
          spd = 36 + Math.random() * 44;
        } else if (hitFeelSpec.sparkPattern === 'forward_cone') {
          spAng = hitAng + (Math.random() - 0.5) * 0.42;
          spd = 66 + Math.random() * 64;
        } else if (hitFeelSpec.sparkPattern === 'radial') {
          spAng = (s / sparkCount) * Math.PI * 2 + hitAng;
        }
        const spLife = 0.14 + Math.random() * 0.12;
        state.particles.push({
          x: e.x - impDx * 2,
          y: e.y - impDy * 2,
          z: hitFeelSpec.sparkPattern === 'ground_burst' ? e.z + 2 : e.z + 8,
          vx: Math.cos(spAng) * spd,
          vy: Math.sin(spAng) * spd,
          vz,
          life: spLife,
          maxLife: spLife,
          color: s % 2 === 0 ? coreColor : trailColor,
          size: s % 2 === 0 ? 1.2 : 1.5,
          fade: true,
        });
      }

      if (inertiaRes.outcome === 'none') {
        triggerEntityFlash(e, '#94a3b8', 0.08, 'armor_deflect');
        ctx.spawnParticles(
          e.x,
          e.y,
          e.z + 10,
          3,
          '#94a3b8',
          enemyLoadoutProf.hasHyperArmorDuringAttack ? 'HYPER ARMOR' : ''
        );
      } else if (inertiaRes.outcome === 'knockdown') {
        applyHardCrowdControl(e, inertiaRes.knockdownSec, 'knockdown', {
          ctx,
          x: e.x,
          y: e.y,
          z: e.z,
        });
        e.stun = Math.max(e.stun, inertiaRes.recoverySec);
        e.state = 'stagger';
        e.stateTimer = inertiaRes.recoverySec;
        e.stateMaxTimer = inertiaRes.recoverySec;
        e.knockbackVx *= 0.3;
        e.knockbackVy *= 0.3;
        const outFmt = formatInertiaOutcomeLabel('knockdown');
        triggerEntityFlash(e, outFmt.color, 0.22, 'stagger');
        ctx.spawnParticles(e.x, e.y, e.z + 12, 8, outFmt.color, outFmt.label);
      } else {
        e.stun = Math.max(e.stun, inertiaRes.recoverySec, stunSec * 0.5);
        if (
          (inertiaRes.outcome === 'stagger' || inertiaRes.outcome === 'knockback') &&
          e.state === 'windup'
        ) {
          e.state = 'stagger';
          e.stateTimer = inertiaRes.recoverySec;
          e.stateMaxTimer = inertiaRes.recoverySec;
          const outFmt = formatInertiaOutcomeLabel(inertiaRes.outcome);
          triggerEntityFlash(e, '#ffffff', 0.16, 'stagger');
          ctx.spawnParticles(e.x, e.y, e.z + 12, 5, outFmt.color, '');
        }
      }
      if (!basicHitGrantedBonus) {
        basicHitGrantedBonus = true;
        triggerActiveReactorLoading(state, 'melee_hit', ctx);
        if (gemCombatMods.heatVentOnBasicHit > 0) {
          state.heat = Math.max(0, state.heat - gemCombatMods.heatVentOnBasicHit);
        }
        if (gemCombatMods.presenceGainOnHit > 0) {
          state.presence = Math.min(100, (state.presence || 0) + gemCombatMods.presenceGainOnHit);
        }
        if (
          arch.isShield &&
          (modProfile?.restoreBasicFieldOnBash || activeFeats.includes('unyielding_bulwark'))
        ) {
          restorePlayerLayer1Shield(state, 12, {
            canReigniteBrokenBasicField: true,
            restoreGuardPosture: true,
            postureAmount: 10,
          });
        }
        if (weapon?.supportPulseOnHit) {
          triggerActiveReactorLoading(state, 'support_or_guard_block', ctx);
          const sp = weapon.supportPulseOnHit;
          if (sp.shieldRestore) {
            restorePlayerLayer1Shield(state, sp.shieldRestore);
          }
          if (sp.armorRestore) {
            state.armor.durability = Math.min(
              state.armor.maxDurability,
              state.armor.durability + sp.armorRestore
            );
          }
          if (sp.heatVent) {
            state.heat = Math.max(0, state.heat - sp.heatVent);
          }
        }
      }
      const isStaggered = isTargetTrulyStaggered(e);
      const charoiteMult = isStaggered
        ? 1.0 +
          (Math.max(1.0, gemCombatMods.lockedOrStaggeredDamageMult) - 1.0) +
          (Math.max(1.0, hwStats.staggerDamageMult) - 1.0)
        : 1.0;
      const adaptiveMult = weapon?.adaptiveDamageTypes ? 1.08 : 1.0;
      const hasExecuteFeat =
        activeFeats.some((f) =>
          ['angel_of_death', 'md_6_5c_quantum_assassin', 'md_2_2_half_shaft_anchor'].includes(f)
        ) && e.frame.integrity <= e.frame.maxIntegrity * 0.4;
      const execMult = hasExecuteFeat ? 1.16 : 1.0;
      let backstabMult = 1.0;
      if (
        activeFeats.some((f) =>
          ['phantom_strike', 'md_2_2_half_shaft_anchor', 'md_3_2_pommel_hook_arc', 'md_6_5c_quantum_assassin'].includes(f)
        )
      ) {
        const enemyFaceAng = e.attackAngle ?? 0;
        const toEnemyAng = Math.atan2(e.y - state.y, e.x - state.x);
        if (
          isStealthAmbush ||
          Math.abs(normalizeAngleDiff(toEnemyAng, enemyFaceAng)) < Math.PI * 0.45 ||
          e.stun > 0
        ) {
          backstabMult = 1.16;
        }
      }
      if (activeFeats.includes('md_6_4a_cleave_counter_suppression')) {
        e.vx = (e.vx || 0) * 0.65;
        e.vy = (e.vy || 0) * 0.65;
      }
      const unifiedMeleeMult = resolveUnifiedPlayerDamageMultiplier(
        [...preHitPassiveFactors],
        [
          ...preHitTacticalFactors,
          hitEval.damageMult,
          opticMult > 1 ? 1.18 : 1.0,
          charoiteMult,
          adaptiveMult,
          execMult,
          backstabMult,
        ]
      );
      const hitDistFromPilot = Math.hypot(e.x - state.x, e.y - state.y);
      const spearPointBlankMult =
        arch.isSpearOrPolearm &&
        hitDistFromPilot < SPEAR_POINT_BLANK_RADIUS_PX &&
        (comboStep?.style || state.activeMoveStyle) !== 'bash'
          ? SPEAR_POINT_BLANK_DAMAGE_MULT
          : 1.0;
      const effDamage = Math.max(
        1,
        Math.round(
          baseShotDamage *
            unifiedMeleeMult *
            enemyLoadoutProf.incomingDamageMult *
            spearPointBlankMult
        )
      );
      const resolvedDmgType = weapon?.adaptiveDamageTypes
        ? e.shields.capacity > 0
          ? weapon.adaptiveDamageTypes[0]
          : weapon.adaptiveDamageTypes[1]
        : effectiveAction1DamageType;
      const hasDimensionalBypass =
        isStealthAmbush && activeFeats.includes('md_6_5c_quantum_assassin');
      const effectiveHitQuality =
        isStealthAmbush && activeFeats.includes('md_6_5c_quantum_assassin')
          ? 'sweet'
          : hitEval.quality;
      if (effectiveHitQuality === 'sweet' || backstabMult > 1.0) {
        triggerActiveReactorLoading(state, 'backstab_or_sweet_spot', ctx);
      }
      const layerOpts = {
        armorBypassRatio: hitEval.armorBypassRatio,
        bypassShields: hasBypassLayer1Shields || hasDimensionalBypass,
        thrPierceDelta,
        durShredMultiplier:
          durShredMult *
          (isStaggered && activeFeats.includes('suppression_chainfire') ? 1.25 : 1.0),
        shieldDamageMultiplier: shieldDmgMult,
        hitQuality: effectiveHitQuality,
        maxFrameDamageCap: resolveEnemyPerHitIntegrityCap(e),
        activePhysicalGuard: enemyLoadoutProf.activeFrontalPhysicalGuard,
        physicalGuardMultiplier: 1.0,
        defenderStability: eProf.stability,
        incomingImpulseJ: impulseJ,
        hasBarrierNetwork: enemyLoadoutProf.hasBarrierNetwork,
        onGuardBreak: (stunSec: number) => {
          applyHardCrowdControl(e, stunSec, 'stun', {
            ctx,
            x: e.x,
            y: e.y,
            z: e.z,
          });
        },
        onFlash: (color: string, dur: number, kind: string) =>
          triggerEntityFlash(e, color, dur, kind),
        ...buildEnemyClassIIDamageOptions(e, state, ctx),
      };
      if (
        !hasBypassLayer1Shields &&
        !hasDimensionalBypass &&
        shieldBypassRatio > 0 &&
        e.shields.capacity > 0
      ) {
        const bypassed = Math.max(1, Math.round(effDamage * shieldBypassRatio));
        const normalPortion = Math.max(0, effDamage - bypassed);
        if (normalPortion > 0) {
          applyDamageToLayers(
            e.shields,
            e.armor,
            e.frame,
            normalPortion,
            resolvedDmgType,
            undefined,
            layerOpts
          );
        }
        const savedShield = e.shields.capacity;
        e.shields.capacity = 0;
        applyDamageToLayers(
          e.shields,
          e.armor,
          e.frame,
          bypassed,
          resolvedDmgType,
          (count, color) => ctx.spawnParticles(e.x, e.y, e.z + 8, count, color, ''),
          layerOpts
        );
        e.shields.capacity = savedShield;
      } else {
        applyDamageToLayers(
          e.shields,
          e.armor,
          e.frame,
          effDamage,
          resolvedDmgType,
          (count, color) => ctx.spawnParticles(e.x, e.y, e.z + 8, count, color, ''),
          layerOpts
        );
      }

      if (
        effDamage > 0 &&
        activeFeats.includes('shadow_siphon') &&
        (isStealthAmbush || backstabMult > 1.0)
      ) {
        const siphonAmt = Math.max(1, Math.round(effDamage * 0.15));
        state.shields.capacity = Math.min(
          state.shields.maxCapacity,
          state.shields.capacity + siphonAmt
        );
      }

      // Fused Yawarakai-Te & Juuchi Yosamu: both blades strike simultaneously across the shared Katana choreography
      if (hasTwinBladeExecution) {
        applyDamageToLayers(
          e.shields,
          e.armor,
          e.frame,
          effDamage,
          resolvedDmgType,
          (count) => ctx.spawnParticles(e.x, e.y, e.z + 10, count, '#e11d48', ''),
          layerOpts
        );
      }

      if (effectiveHitQuality === 'sweet') {
        soundSystem.playPowerup();
      }
      soundSystem.playHit();
    };

    state.bladeTrails = state.bladeTrails || [];

    if (comboStep) {
      const reachMult =
        (compStats?.rangeMultiplier ?? 1.0) *
        (isFinisherStep ? (compStats?.finisherReachMultiplier ?? 1.0) : 1.0);
      const arcMult = compStats?.cleaveArcMultiplier ?? 1.0;
      const scaledRadius = Math.max(14, Math.round(comboStep.radius * reachMult));
      const scaledLength = comboStep.length
        ? Math.max(14, Math.round(comboStep.length * reachMult))
        : undefined;
      const scaledArcSpan = Math.min(Math.PI * 1.85, comboStep.arcSpan * arcMult);

      // Fluid Weapon-Unique Combo Step Execution (thrust / slash / chop / slam / bash)
      state.bladeTrails.push({
        x: state.x,
        y: state.y,
        z: state.z,
        angle: aimAngle,
        arcSpan: scaledArcSpan,
        radius: scaledRadius,
        length: scaledLength,
        width: comboStep.width,
        style: comboStep.style,
        color: trailColor,
        coreColor,
        life: Math.max(0.18, comboStep.actionDurationSec * 0.92),
        maxLife: Math.max(0.18, comboStep.actionDurationSec * 0.92),
        flipDir: comboStep.flipDir,
        weaponId: currentWeaponId,
        weaponCategory: inferVfxWeaponCategory({
          weaponId: currentWeaponId,
          trailStyle: comboStep.style,
          damageType: effectiveAction1DamageType,
        }),
        damageType: effectiveAction1DamageType,
      });

      // Fused Yawarakai-Te & Juuchi Yosamu Twin-Blade Simultaneous Water Trail
      if (hasTwinBladeExecution) {
        state.offhandSwingTimer = Math.max(0.24, comboStep.actionDurationSec);
        state.offhandSwingStyle = comboStep.style;
        state.bladeTrails.push({
          x: state.x,
          y: state.y,
          z: state.z,
          angle: aimAngle + (comboStep.flipDir ? -0.14 : 0.14),
          arcSpan: scaledArcSpan,
          radius: Math.max(16, scaledRadius - 1),
          length: scaledLength,
          width: Math.max(10, (comboStep.width || 12) - 1),
          style: comboStep.style,
          color: '#fbbf24',
          coreColor: '#fffbeb',
          life: Math.max(0.22, comboStep.actionDurationSec * 1.05),
          maxLife: Math.max(0.22, comboStep.actionDurationSec * 1.05),
          flipDir: !comboStep.flipDir,
          weaponId: currentWeaponId,
          weaponCategory: inferVfxWeaponCategory({
            weaponId: currentWeaponId,
            trailStyle: comboStep.style,
            damageType: effectiveAction1DamageType,
          }),
          damageType: effectiveAction1DamageType,
          bonusSource: 'twin_link',
        });
      }

      // Dual-Wield Companion Off-Hand / Twin-Link Assist Trail when wielding a secondary weapon in Slot 2
      const sideWeaponId = state.equipmentSlots?.slot2;
      const sideWeapon = sideWeaponId ? getWeaponDefinition(sideWeaponId) : undefined;
      const hasPairedTwinLink =
        activeFeats.includes('main_weapon_twin_link') &&
        doesLoadoutMeetDualWieldRequirement(state, 'paired').met;
      const hasUnpairedTwinLink =
        activeFeats.includes('sidearm_twin_link') &&
        doesLoadoutMeetDualWieldRequirement(state, 'unpaired').met &&
        (state.sidearmTwinLinkCd || 0) <= 0;
      const shouldFireMeleeOffhand =
        !hasTwinBladeExecution &&
        Boolean(sideWeaponId && sideWeapon) &&
        state.equipmentSlots?.mainGrip !== '2h' &&
        (hasPairedTwinLink ||
          hasUnpairedTwinLink ||
          (sideWeapon?.equipmentRole === 'melee' && stepIdx % 2 === 1));
      if (shouldFireMeleeOffhand && sideWeaponId && sideWeapon) {
        if (hasUnpairedTwinLink && !hasPairedTwinLink) {
          state.sidearmTwinLinkCd = 2.5;
          state.heat = Math.min(state.maxHeat, state.heat + 4);
        }
        const sideArch = classifyWeaponCombatArchetype(sideWeapon, sideWeaponId);
        const sideStyle =
          sideArch.isMeleeOrShield
            ? sideWeapon.moveset?.[0]?.comboSequence?.[0]?.style ||
              (sideArch.isSpearOrPolearm
                ? 'thrust'
                : sideArch.isShield
                  ? 'bash'
                  : sideArch.isImpactOrAxe || sideArch.isBluntOrStaff
                    ? 'chop'
                    : 'slash')
            : 'volley';
        state.offhandSwingTimer = Math.max(0.22, comboStep.actionDurationSec * 0.92);
        state.offhandSwingStyle = sideStyle;
        const sideIsTwinRelay = hasPairedTwinLink || hasUnpairedTwinLink;
        const sideGemVis = getWeaponGemVisuals(state, sideWeaponId);
        const isSideLeg = Boolean(
          sideWeapon.isLegendary || sideWeapon.weaponTier === 'legendary'
        );
        const sideTrailCol = sideIsTwinRelay
          ? '#fbbf24'
          : sideGemVis.gemId || isSideLeg
            ? sideGemVis.color
            : sideWeapon.bladeTrailColor || '#94a3b8';
        const sideCoreCol = sideIsTwinRelay
          ? '#fffbeb'
          : sideGemVis.gemId || isSideLeg
            ? sideGemVis.coreColor
            : '#ffffff';
        state.bladeTrails.push({
          x: state.x,
          y: state.y,
          z: state.z,
          angle: aimAngle + (comboStep.flipDir ? -0.18 : 0.18),
          arcSpan: sideStyle === 'thrust' ? Math.PI * 0.25 : Math.max(Math.PI * 0.48, scaledArcSpan * 0.85),
          radius: Math.max(18, scaledRadius - 2),
          length: sideStyle === 'thrust' ? Math.max(22, (scaledLength || scaledRadius) - 2) : undefined,
          width: Math.max(10, (comboStep.width || 12) - 2),
          style: sideStyle,
          color: sideTrailCol,
          coreColor: sideCoreCol,
          life: Math.max(0.18, comboStep.actionDurationSec * 0.85),
          maxLife: Math.max(0.18, comboStep.actionDurationSec * 0.85),
          flipDir: !comboStep.flipDir,
          weaponId: sideWeaponId,
          weaponCategory: inferVfxWeaponCategory({
            weaponId: sideWeaponId,
            trailStyle: sideStyle,
            damageType: sideWeapon.primaryDamageType,
          }),
          damageType: sideWeapon.primaryDamageType,
          bonusSource: 'twin_link',
        });
        if (!sideArch.isMeleeOrShield) {
          state.projectiles.push({
            x: state.x + aim.dx * 9,
            y: state.y + aim.dy * 9,
            z: state.z + 6,
            vx: aim.dx * 140,
            vy: aim.dy * 140,
            vz: 0,
            damage: Math.max(3, Math.round(shotDmg * 0.4)),
            damageType: sideWeapon.primaryDamageType || 'Impact',
            isPlayer: true,
            life: 0.72,
            initialLife: 0.72,
            radius: 3.2,
            visualShape: 'bolt',
            color: '#fbbf24',
            trailColor: '#fde047',
            lightRadius: 16,
            weaponId: sideWeaponId,
            bonusSource: 'twin_link',
            linkOriginX: state.x,
            linkOriginY: state.y,
          });
        }
      }

      const bypassShieldRatio = arch.hasShieldBypassEdge ? 0.25 : 0;

      for (const e of state.enemies) {
        if (e.isSubmerged || (e.type === 'town_npc' && e.npcDisposition !== 'feral')) continue;
        let isHit = false;
        let reach = scaledRadius + 4;
        if (comboStep.style === 'thrust') {
          reach = scaledLength || scaledRadius;
          isHit = isTargetInThrustCorridor(
            state.x,
            state.y,
            aimAngle,
            reach,
            comboStep.width || 12,
            e.x,
            e.y
          );
        } else if (comboStep.style === 'slam') {
          reach = (scaledLength || 16) + (comboStep.width || 18) * 0.6;
          isHit = isTargetInImpactZone(
            state.x,
            state.y,
            aimAngle,
            scaledLength || 16,
            comboStep.width || 18,
            e.x,
            e.y
          );
        } else {
          reach = scaledRadius + 4;
          isHit = isTargetInDirectionalArc(
            state.x,
            state.y,
            aimAngle,
            reach,
            scaledArcSpan + 0.14,
            e.x,
            e.y
          );
        }

        if (isHit) {
          resolveMeleeHit(
            e,
            0.22 * (comboStep.damageMult || 1),
            Math.round(3 * (comboStep.knockbackScale || 1)),
            comboStep.extraArmorDent || 0,
            bypassShieldRatio,
            reach
          );
        }
      }

      // Aegis of the Gorgon: Action 1 Shield Bash Finisher triggers Gorgon's Gaze petrify cone
      if (isFinisherStep && hasGorgonsGaze && arch.isShield) {
        triggerGorgonsGazeCone(state, ctx, aimAngle);
      }

      // Tree 0 Ambush Extra Echo Strikes (`Sneak Attack` 0.d1+ & `Sneak Attack +` 0.d1++, capped at 1.95×)
      if (isStealthAmbush) {
        const ambushPlan = resolveAmbushMultiHitPlan(activeFeats);
        if (ambushPlan.extraHitMults.length > 0) {
          const echoTrails = (state.bladeTrails = state.bladeTrails || []);
          ambushPlan.extraHitMults.forEach((echoMult, idx) => {
            const echoAngle = aimAngle + (idx % 2 === 0 ? 0.16 : -0.16);
            echoTrails.push({
              x: state.x + Math.cos(echoAngle) * (2 + idx * 2),
              y: state.y + Math.sin(echoAngle) * (2 + idx * 2),
              z: state.z + idx * 2,
              angle: echoAngle,
              arcSpan: Math.max(Math.PI * 0.5, scaledArcSpan * 0.92),
              radius: Math.max(16, scaledRadius + idx * 2),
              length: scaledLength,
              width: Math.max(8, (comboStep.width || 12) - 1),
              style: comboStep.style,
              color: '#38bdf8',
              coreColor: '#c084fc',
              life: Math.max(0.24, comboStep.actionDurationSec * (1.1 + idx * 0.18)),
              maxLife: Math.max(0.24, comboStep.actionDurationSec * (1.1 + idx * 0.18)),
              flipDir: idx % 2 === 0 ? !comboStep.flipDir : comboStep.flipDir,
              weaponId: currentWeaponId,
              weaponCategory: inferVfxWeaponCategory({
                weaponId: currentWeaponId,
                trailStyle: comboStep.style,
                damageType: effectiveAction1DamageType,
              }),
              damageType: effectiveAction1DamageType,
              bonusSource: 'echo',
            });
            const echoDmg = Math.max(2, Math.round(shotDmg * echoMult));
            for (const e of state.enemies) {
              if (e.isSubmerged || (e.type === 'town_npc' && e.npcDisposition !== 'feral')) continue;
              const hitDist = Math.hypot(e.x - state.x, e.y - state.y);
              if (hitDist <= (scaledLength || scaledRadius) + 8) {
                applyDamageToLayers(
                  e.shields,
                  e.armor,
                  e.frame,
                  echoDmg,
                  effectiveAction1DamageType,
                  (cnt) => ctx.spawnParticles(e.x, e.y, e.z + 10 + idx * 4, cnt, '#38bdf8', `ECHO ${echoDmg}`),
                  {
                    thrPierceDelta,
                    durShredMultiplier: durShredMult,
                    shieldDamageMultiplier: shieldDmgMult,
                    maxFrameDamageCap: resolveEnemyPerHitIntegrityCap(e),
                    ...buildEnemyClassIIDamageOptions(e, state, ctx),
                  }
                );
              }
            }
          });
          if (ambushPlan.totalHeatCost > 0) {
            state.heat = Math.min(state.maxHeat, state.heat + ambushPlan.totalHeatCost);
          }
        }
      }

      // MD-6.3A Radiant Cleave: Melee combo finisher projects a 180° crescent Wave arc
      if (isFinisherStep && activeFeats.includes('md_6_3a_radiant_cleave')) {
        state.projectiles.push({
          x: state.x + aim.dx * 10,
          y: state.y + aim.dy * 10,
          z: state.z + 6,
          vx: aim.dx * 124,
          vy: aim.dy * 124,
          vz: 0,
          damage: Math.max(4, Math.round(shotDmg * 0.55)),
          damageType: 'Wave',
          isPlayer: true,
          life: 0.45,
          initialLife: 0.45,
          radius: 6.4,
          visualShape: 'wave',
          waveSpanPx: 20,
          pierceRemaining: 1,
          color: '#38bdf8',
          trailColor: '#c084fc',
          lightRadius: 24,
          bonusSource: 'echo',
          linkOriginX: state.x,
          linkOriginY: state.y,
        });
      }

      // Bespoke Secondary Projectile Payloads (Conduit-Vented Crossguard Wave slash, Seismic Anvil Head shockwave, Capacitor Rim Emitter shock-cone)
      const secProj = modProfile?.secondaryProjectile;
      if (
        secProj &&
        ((secProj.triggerStep === 'FINISHER' && (isFinisherStep || stepCount === 1)) ||
          (secProj.triggerStep === 'STEP_1' && (isStep1 || arch.isShield)) ||
          secProj.triggerStep === 'EVERY_SHOT')
      ) {
        const secRangePx = Math.max(24, Math.round(secProj.rangeMeters * 14));
        const secDamage = Math.max(4, Math.round(shotDmg * secProj.bcuScale));
        if (secProj.damageType === 'Blast' || secProj.damageType === 'Pulse') {
          state.bladeTrails.push({
            x: state.x + aim.dx * 10,
            y: state.y + aim.dy * 10,
            z: state.z,
            angle: aimAngle,
            arcSpan: arch.isShield ? Math.PI * 0.85 : Math.PI * 2,
            radius: secRangePx,
            style: 'shockwave',
            color: trailColor,
            coreColor,
            life: 0.25,
            maxLife: 0.25,
            weaponId: currentWeaponId,
            weaponCategory: inferVfxWeaponCategory({
              weaponId: currentWeaponId,
              trailStyle: 'shockwave',
              damageType: secProj.damageType,
            }),
            damageType: secProj.damageType,
            bonusSource: 'mod',
          });
          for (const e of state.enemies) {
            if (e.isSubmerged || (e.type === 'town_npc' && e.npcDisposition !== 'feral')) continue;
            const inShock =
              arch.isShield
                ? isTargetInDirectionalArc(
                    state.x,
                    state.y,
                    aimAngle,
                    secRangePx,
                    Math.PI * 0.9,
                    e.x,
                    e.y
                  )
                : Math.hypot(e.x - (state.x + aim.dx * 10), e.y - (state.y + aim.dy * 10)) <=
                  secRangePx;
            if (inShock) {
              applyDamageToLayers(
                e.shields,
                e.armor,
                e.frame,
                secDamage,
                secProj.damageType,
                (cnt, col) => ctx.spawnParticles(e.x, e.y, e.z + 8, cnt, col, ''),
                {
                  thrPierceDelta,
                  durShredMultiplier: durShredMult,
                  shieldDamageMultiplier: shieldDmgMult,
                  maxFrameDamageCap: resolveEnemyPerHitIntegrityCap(e),
                  ...buildEnemyClassIIDamageOptions(e, state, ctx),
                }
              );
            }
          }
        } else {
          const secLife = Math.max(0.32, secRangePx / 120);
          state.projectiles.push({
            x: state.x + aim.dx * 10,
            y: state.y + aim.dy * 10,
            z: state.z + 6,
            vx: aim.dx * 120,
            vy: aim.dy * 120,
            vz: 0,
            damage: secDamage,
            damageType: secProj.damageType,
            isPlayer: true,
            life: secLife,
            initialLife: secLife,
            radius: 6.4,
            visualShape: 'wave',
            waveSpanPx: 18,
            pierceRemaining: 1,
            color: trailColor,
            trailColor: coreColor,
            lightRadius: 24,
            bonusSource: 'mod',
            linkOriginX: state.x,
            linkOriginY: state.y,
          });
        }
      }

      // Preserve hybrid projectiles on Beam lances and Wave mana staves/polearms
      if (arch.isLanceOrPike && effectiveAction1DamageType === 'Beam') {
        state.projectiles.push({
          x: state.x + aim.dx * 12,
          y: state.y + aim.dy * 12,
          z: state.z + 6,
          vx: aim.dx * 168,
          vy: aim.dy * 168,
          vz: 0,
          damage: shotDmg,
          damageType: effectiveAction1DamageType,
          isPlayer: true,
          life: 0.72,
          initialLife: 0.72,
          radius: 4.0,
          visualShape: 'beam',
          beamLengthPx: 34,
          pierceRemaining: 1,
          color: trailColor,
          trailColor: coreColor,
          lightRadius: 26,
        });
      } else if (
        (arch.isBluntOrStaff || arch.isSpearOrPolearm) &&
        effectiveAction1DamageType === 'Wave'
      ) {
        state.projectiles.push({
          x: state.x + aim.dx * 10,
          y: state.y + aim.dy * 10,
          z: state.z + 6,
          vx: aim.dx * 118,
          vy: aim.dy * 118,
          vz: 0,
          damage: Math.round(shotDmg * 0.75),
          damageType: 'Wave',
          isPlayer: true,
          life: 0.68,
          initialLife: 0.68,
          radius: 6.6,
          visualShape: 'wave',
          waveSpanPx: 18,
          pierceRemaining: 1,
          color: trailColor,
          trailColor: coreColor,
          lightRadius: 24,
        });
      }

      ctx.spawnParticles(
        state.x + aim.dx * 15,
        state.y + aim.dy * 15,
        state.z + 6,
        5,
        trailColor,
        ''
      );
      soundSystem.playSword();
    }
  } else {
    // Ranged Basic Shot (including Single-Shot Hold-to-Charge Bows and Functional-Type Caster/Carrier profiles)
    const shotProfile = resolveRangedBasicShotProfile(
      currentWeaponId,
      arch.category,
      arch.functionalType,
      arch.weightClass
    );
    const hwStats = resolveEquippedHardwareStats(state);
    const accMult =
      (loadPenalty?.accuracyMult ?? 1.0) * featMods.accuracyMult * hwStats.accuracyMult;
    const spreadRad =
      isBowWeapon && bowChargeRatio >= 0.5
        ? 0
        : accMult < 1.0
          ? (Math.random() - 0.5) * 0.22 * Math.max(0.25, 2.0 - accMult)
          : 0;
    const baseAngle = Math.atan2(aim.dy, aim.dx) + spreadRad;

    const installedRangedModId = state.equipmentSlots?.installedMods?.ranged;
    const rangedMod = ACTION_MODIFICATION_CATALOG.find((m) => m.id === installedRangedModId);
    const extraFromActionMod = isBowWeapon ? 0 : rangedMod?.modifiers.extraProjectiles || 0;
    const extraCount = extraFromActionMod + (modProfile?.volleyBonusCount ?? 0);
    const totalProjectiles = Math.max(1, shotProfile.projectilesPerShot + extraCount);
    const offsets: number[] = [];
    for (let i = 0; i < totalProjectiles; i++) {
      if (totalProjectiles === 1) {
        offsets.push(0);
      } else {
        const baseStepAng = shotProfile.spreadAngleRad || 0.1;
        const stepAng =
          extraFromActionMod > 0 ? Math.max(baseStepAng, 0.13) : baseStepAng;
        offsets.push((i - (totalProjectiles - 1) / 2) * stepAng);
      }
    }
    const projColor = gemVis.gemId ? trailColor : weapon?.bladeTrailColor || '#ffd27d';
    const projTrail = gemVis.gemId ? coreColor : '#f59e0b';

    state.bladeTrails = state.bladeTrails || [];
    state.bladeTrails.push({
      x: state.x,
      y: state.y,
      z: state.z,
      angle: baseAngle,
      arcSpan: isBowWeapon
        ? Math.PI * (0.42 + 0.18 * bowChargeRatio)
        : shotProfile.muzzleArcSpan,
      radius: isBowWeapon
        ? Math.round(14 + 5 * bowChargeRatio)
        : shotProfile.muzzleRadius,
      length: shotProfile.muzzleStyle === 'thrust' ? shotProfile.muzzleRadius + 8 : undefined,
      width: shotProfile.muzzleStyle === 'thrust' ? 10 : undefined,
      style: shotProfile.muzzleStyle,
      color: projColor,
      coreColor: projTrail,
      life: 0.18,
      maxLife: 0.18,
      weaponId: currentWeaponId,
      weaponCategory: inferVfxWeaponCategory({
        weaponId: currentWeaponId,
        trailStyle: shotProfile.muzzleStyle,
        damageType: effectiveAction1DamageType,
      }),
      damageType: effectiveAction1DamageType,
    });

    if (isBowWeapon && bowChargeRatio >= 0.85) {
      ctx.spawnParticles(
        state.x + aim.dx * 12,
        state.y + aim.dy * 12,
        state.z + 8,
        7,
        '#fde047',
        'FULL DRAW!'
      );
    }

    if (gemCombatMods.heatVentOnBasicHit > 0) {
      state.heat = Math.max(0, state.heat - gemCombatMods.heatVentOnBasicHit);
    }
    if (weapon?.supportPulseOnHit) {
      const sp = weapon.supportPulseOnHit;
      if (sp.shieldRestore) {
        state.shields.overloaded = false;
        state.shields.capacity = Math.min(
          state.shields.maxCapacity,
          state.shields.capacity + Math.max(1, Math.round(sp.shieldRestore * 0.5))
        );
      }
      if (sp.armorRestore) {
        state.armor.durability = Math.min(
          state.armor.maxDurability,
          state.armor.durability + Math.max(1, Math.round(sp.armorRestore * 0.5))
        );
      }
      if (sp.heatVent) {
        state.heat = Math.max(0, state.heat - Math.max(1, Math.round(sp.heatVent * 0.5)));
      }
    }
    // Apply Integration Action Mod thermal heat overhead on ranged basic shots (e.g. Splinter +4 Heat)
    const rangedModHeatDelta = rangedMod?.modifiers.heatCostDelta ?? 0;
    if (rangedModHeatDelta > 0) {
      const scaledModHeat =
        rangedModHeatDelta * (loadPenalty?.heatMult ?? 1.0) * featMods.heatGenMult;
      state.heat = Math.min(state.maxHeat, state.heat + scaledModHeat);
      state.heatDecayDelayTimer = Math.max(
        state.heatDecayDelayTimer || 0,
        HEAT_DECAY_DELAY_SEC
      );
      if (state.heat >= state.maxHeat) {
        triggerThermalLockout(state, ctx);
      }
    }
    const lockedTarget = getLockedTarget(state);
    const adaptiveDmgType = weapon?.adaptiveDamageTypes
      ? lockedTarget && lockedTarget.shields.capacity <= 0
        ? weapon.adaptiveDamageTypes[1]
        : weapon.adaptiveDamageTypes[0]
      : effectiveAction1DamageType;
    const volleyDamageScale =
      (modProfile?.volleyBonusCount ?? 0) >= 2 && totalProjectiles >= 3 ? 0.58 : 1.0;
    // Suppress splinter Action Mod free 2x DPS: 1->2 bolts deals ~0.60x per bolt (1.20x ceiling if both hit)
    const actionModSplinterScale =
      extraFromActionMod > 0
        ? (shotProfile.projectilesPerShot * 1.2) /
          (shotProfile.projectilesPerShot + extraFromActionMod)
        : 1.0;
    const adaptiveShotDmg = Math.max(
      2,
      Math.round(
        (weapon?.adaptiveDamageTypes ? shotDmg * 1.12 : shotDmg) *
          shotProfile.perProjectileDamageMult *
          volleyDamageScale *
          actionModSplinterScale
      )
    );
    const bowSpeedMult = isBowWeapon ? 1.0 + 0.42 * bowChargeRatio : 1.0;
    const projSpeedScale = clampTempoMultiplier(
      gemCombatMods.projectileSpeedMult * hwStats.accuracyMult
    );
    const baseProjSpeed =
      (isBowWeapon ? 142 * bowSpeedMult : 128 * shotProfile.speedMult) * projSpeedScale;
    const projLife =
      (isBowWeapon ? 0.92 + 0.42 * bowChargeRatio : 1.02) *
      shotProfile.lifeMult *
      (compStats?.rangeMultiplier ?? 1.0);
    const rangedPlayerProf = resolvePlayerInertiaProfile(state);
    const rangedWeaponSpec = resolveWeaponAttackInertiaSpec(currentWeaponId, 0, state);
    const equipped = activeFeats;
    const isArtilleryAssistActive =
      equipped.includes('artillery_assist') &&
      state.activeMobilityStance === 'artillery_assist';
    const hasRecoilAnchorDeployed =
      isArtilleryAssistActive &&
      (equipped.includes('recoil_anchor') || equipped.includes('siege_outrigger')) &&
      (state.stationaryAnchorTimer || 0) >= 0.5;
    const hasAnchoredAction =
      equipped.includes('anchored_action') && Math.hypot(state.vx || 0, state.vy || 0) < 4;
    const artilleryRecoilMult =
      hasRecoilAnchorDeployed || hasAnchoredAction
        ? 0
        : isArtilleryAssistActive
          ? 0.65
          : 1.0;
    const recoilScale =
      (compStats?.recoilMultiplier ?? 1.0) *
      artilleryRecoilMult *
      (hasMediumWpnFeat ? 0.8 : 1.0);
    const rangedImpulseMult = compStats?.rangedImpulseMultiplier ?? 1.0;
    const recoilJ =
      computeRangedImpulse(rangedWeaponSpec.projectileWeight, baseProjSpeed) * recoilScale;
    const recoilRes = resolveRecoil({
      recoilImpulseJ: recoilJ,
      shooterFrameWeight: rangedPlayerProf.totalBaseWeight,
      shooterStability: rangedPlayerProf.stability,
    });
    if (recoilRes.restrictionSec > 0) {
      state.recoilRestrictionTimer = Math.max(
        state.recoilRestrictionTimer || 0,
        recoilRes.restrictionSec
      );
      state.recoilSpeedMult = recoilRes.speedMultiplier;
      if (recoilRes.kickbackSpeedPx > 0) {
        state.knockbackVx =
          (state.knockbackVx || 0) - aim.dx * recoilRes.kickbackSpeedPx * 0.35;
        state.knockbackVy =
          (state.knockbackVy || 0) - aim.dy * recoilRes.kickbackSpeedPx * 0.35;
      }
    }

    const impactAoERadius = shotProfile.impactAoERadius
      ? Math.round(shotProfile.impactAoERadius * (compStats?.cleaveArcMultiplier ?? 1.0))
      : undefined;
    const baseShotCount = Math.max(1, shotProfile.projectilesPerShot);

    if (shotProfile.callOrbitalStrike) {
      const maxStrikeRange = Math.max(96, Math.round(baseProjSpeed * projLife));
      const sol = resolveIndirectTargetPoint(state, {
        maxRange: maxStrikeRange,
        minRange: 18,
        fallbackDist: 92,
        leadTimeSec: 0.5,
      });
      const strikeRadius = Math.round((impactAoERadius || 28) * sol.tracking.blastRadiusMult);
      state.delayedOrbitalStrikes = state.delayedOrbitalStrikes || [];
      state.delayedOrbitalStrikes.push({
        id: `orb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        x: sol.x,
        y: sol.y,
        radiusPx: strikeRadius,
        delayRemainingSec: 0.5,
        maxDelaySec: 0.5,
        damage: adaptiveShotDmg,
        damageType: 'Blast',
        color: projColor || '#fde047',
        isPlayer: true,
        kind: 'sky_bolide',
        impulseJ: computeRangedImpulse(
          rangedWeaponSpec.projectileWeight * rangedImpulseMult,
          baseProjSpeed
        ),
        durShredMult: durShredMult * 1.15,
        targetEntityId: sol.targetId,
        trackSpeedPx: sol.tracking.orbitalTrackingSpeedPx,
      });
      // Emit thin ground-paint designator beam from muzzle
      state.bladeTrails = state.bladeTrails || [];
      state.bladeTrails.push({
        x: state.x,
        y: state.y,
        z: state.z + 6,
        angle: Math.atan2(sol.dirY, sol.dirX),
        arcSpan: Math.PI * 0.08,
        radius: sol.dist,
        style: 'thrust',
        color: '#fde047',
        coreColor: '#ffffff',
        life: 0.16,
        maxLife: 0.16,
        weaponId: currentWeaponId,
        damageType: 'Beam',
      });
      soundSystem.playLaser();
      return;
    }

    const hasImpactEffect = Boolean(
      impactAoERadius || shotProfile.spawnHazardOnImpact || shotProfile.airburstSubCount
    );
    const buildImpactCallback = () =>
      hasImpactEffect
        ? (ix: number, iy: number, iz: number, st: OrionState) => {
            const blastRad = impactAoERadius || 26;
            st.bladeTrails = st.bladeTrails || [];
            st.bladeTrails.push({
              x: ix,
              y: iy,
              z: Math.max(0, iz),
              angle: 0,
              arcSpan: Math.PI * 2,
              radius: blastRad,
              innerRadius: 4,
              style: 'shockwave',
              color: projColor,
              coreColor: projTrail,
              life: 0.26,
              maxLife: 0.26,
            });
            for (const e of st.enemies) {
              if (
                e.isSubmerged ||
                (e.type === 'town_npc' && e.npcDisposition !== 'feral')
              ) {
                continue;
              }
              if (Math.hypot(e.x - ix, e.y - iy) <= blastRad) {
                applyDamageToLayers(
                  e.shields,
                  e.armor,
                  e.frame,
                  Math.max(2, Math.round(adaptiveShotDmg * (shotProfile.implosionPullRadiusPx ? 0.65 : 0.4))),
                  adaptiveDmgType,
                  (cnt, col) => ctx.spawnParticles(e.x, e.y, e.z + 6, cnt, col, ''),
                  {
                    thrPierceDelta,
                    durShredMultiplier: durShredMult,
                    shieldDamageMultiplier: shieldDmgMult,
                    maxFrameDamageCap: resolveEnemyPerHitIntegrityCap(e),
                    ...buildEnemyClassIIDamageOptions(e, state, ctx),
                  }
                );
              }
            }
            if (shotProfile.airburstSubCount && shotProfile.airburstSubCount > 0) {
              for (let s = 0; s < shotProfile.airburstSubCount; s++) {
                const subAng = baseAngle + (s - (shotProfile.airburstSubCount - 1) / 2) * 1.15;
                const sx = ix + Math.cos(subAng) * 18;
                const sy = iy + Math.sin(subAng) * 18;
                st.bladeTrails.push({
                  x: sx,
                  y: sy,
                  z: 0,
                  angle: 0,
                  arcSpan: Math.PI * 2,
                  radius: 16,
                  style: 'shockwave',
                  color: '#fb923c',
                  coreColor: '#fef08a',
                  life: 0.22,
                  maxLife: 0.22,
                });
                for (const e of st.enemies) {
                  if (e.isSubmerged || (e.type === 'town_npc' && e.npcDisposition !== 'feral')) continue;
                  if (Math.hypot(e.x - sx, e.y - sy) <= 18) {
                    applyDamageToLayers(
                      e.shields,
                      e.armor,
                      e.frame,
                      Math.max(2, Math.round(adaptiveShotDmg * 0.3)),
                      'Blast',
                      (cnt, col) => ctx.spawnParticles(e.x, e.y, e.z + 6, cnt, col, ''),
                      {
                        thrPierceDelta,
                        durShredMultiplier: durShredMult,
                        maxFrameDamageCap: resolveEnemyPerHitIntegrityCap(e),
                        ...buildEnemyClassIIDamageOptions(e, state, ctx),
                      }
                    );
                  }
                }
              }
            }
            if (shotProfile.spawnHazardOnImpact) {
              const hz = shotProfile.spawnHazardOnImpact;
              st.activeHazardZones = st.activeHazardZones || [];
              st.activeHazardZones.push({
                id: `hz_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                kind: hz.kind,
                x: ix,
                y: iy,
                radiusPx: Math.round(hz.radiusPx * (compStats?.cleaveArcMultiplier ?? 1.0)),
                remainingSec: hz.durationSec,
                maxDurationSec: hz.durationSec,
                damagePerTick: hz.damagePerTick,
                tickIntervalSec: hz.tickIntervalSec ?? 0.4,
                tickTimer: 0.08,
                slowMult: hz.slowMult,
                pullStrengthPx: hz.pullStrengthPx,
                color: hz.color || projColor,
                isPlayer: true,
                damageType: adaptiveDmgType,
              });
            }
          }
        : undefined;

    const isIndirectBasic = Boolean(
      (shotProfile.lobVz && shotProfile.lobVz > 0) ||
        shotProfile.visualShape === 'bolide' ||
        shotProfile.visualShape === 'nova_orb' ||
        shotProfile.spawnHazardOnImpact ||
        shotProfile.airburstSubCount
    );
    const indirectSol = isIndirectBasic
      ? resolveIndirectTargetPoint(state, {
          maxRange: Math.max(96, Math.round(baseProjSpeed * projLife)),
          minRange: 18,
          fallbackDist: 88,
          projectileSpeedPx: baseProjSpeed,
        })
      : null;

    for (let i = 0; i < offsets.length; i++) {
      const off = offsets[i];
      const ang = (indirectSol ? Math.atan2(indirectSol.dirY, indirectSol.dirX) : baseAngle) + off;
      const isModBonusBolt = extraCount > 0 && i >= baseShotCount;
      const lobParams =
        indirectSol && shotProfile.lobVz && shotProfile.lobVz > 0
          ? solveIndirectLobFlight(
              indirectSol.dist,
              baseProjSpeed * indirectSol.tracking.indirectSpeedMult,
              state.z + 6
            )
          : null;
      const shotSpeed = lobParams ? lobParams.speedPx : baseProjSpeed * (indirectSol?.tracking.indirectSpeedMult || 1);
      const shotLife = lobParams
        ? lobParams.flightTimeSec
        : indirectSol && shotProfile.visualShape === 'nova_orb'
          ? Math.max(0.32, Math.min(projLife, indirectSol.dist / shotSpeed))
          : projLife;
      const combinedHoming =
        (shotProfile.homingStrength || 0) +
        (indirectSol ? indirectSol.tracking.homingStrengthBonus : 0);
      const scaledHazard =
        shotProfile.spawnHazardOnImpact && indirectSol
          ? {
              ...shotProfile.spawnHazardOnImpact,
              radiusPx: Math.round(
                shotProfile.spawnHazardOnImpact.radiusPx * indirectSol.tracking.blastRadiusMult
              ),
            }
          : shotProfile.spawnHazardOnImpact;

      state.projectiles.push({
        x: state.x + Math.cos(ang) * 8,
        y: state.y + Math.sin(ang) * 8,
        z: lobParams ? lobParams.lobStartZ : state.z + 6,
        vx: Math.cos(ang) * shotSpeed,
        vy: Math.sin(ang) * shotSpeed,
        vz: lobParams ? 0 : shotProfile.lobVz || 0,
        isIndirectLob: Boolean(lobParams),
        lobStartZ: lobParams?.lobStartZ,
        lobArcHeight: lobParams?.lobArcHeight,
        targetEntityId: indirectSol?.targetId,
        damage: adaptiveShotDmg,
        damageType: adaptiveDmgType,
        isPlayer: true,
        life: shotLife,
        initialLife: shotLife,
        radius: isBowWeapon
          ? shotProfile.projectileRadius + bowChargeRatio * 1.4
          : shotProfile.projectileRadius,
        visualShape: shotProfile.visualShape,
        waveSpanPx: shotProfile.waveSpanPx
          ? Math.round(shotProfile.waveSpanPx * (compStats?.cleaveArcMultiplier ?? 1.0))
          : undefined,
        beamLengthPx: shotProfile.beamLengthPx,
        chainCount: shotProfile.chainCount,
        chainRangePx: shotProfile.chainRangePx,
        pierceRemaining:
          isBowWeapon && bowChargeRatio >= 0.85
            ? Math.max(1, shotProfile.pierceRemaining || 0)
            : shotProfile.pierceRemaining,
        homingStrength: combinedHoming > 0 ? combinedHoming : undefined,
        implosionPullRadiusPx: shotProfile.implosionPullRadiusPx,
        implosionPullStrengthPx: shotProfile.implosionPullStrengthPx,
        isPhaseRail: shotProfile.isPhaseRail,
        isAntiMaterielRail: shotProfile.isAntiMaterielRail,
        airburstSubCount: shotProfile.airburstSubCount,
        spawnHazardOnImpact: scaledHazard,
        color: isModBonusBolt ? '#38bdf8' : projColor,
        trailColor: isModBonusBolt ? '#fbbf24' : projTrail,
        lightRadius: isBowWeapon ? Math.round(18 + 10 * bowChargeRatio) : shotProfile.isAntiMaterielRail ? 24 : 18,
        projectileWeight:
          rangedWeaponSpec.projectileWeight *
          (isBowWeapon ? 0.9 + 0.45 * bowChargeRatio : 1.0) *
          rangedImpulseMult,
        projectileSpeed: shotSpeed,
        bonusSource: isModBonusBolt ? 'mod' : undefined,
        linkOriginX: isModBonusBolt ? state.x : undefined,
        linkOriginY: isModBonusBolt ? state.y : undefined,
        onImpact: buildImpactCallback(),
      });
    }

    if (extraCount > 0) {
      state.bladeTrails.push({
        x: state.x,
        y: state.y,
        z: state.z,
        angle: baseAngle,
        arcSpan: Math.PI * 0.48,
        radius: 14,
        style: 'volley',
        color: '#38bdf8',
        coreColor: '#fbbf24',
        life: 0.14,
        maxLife: 0.14,
        bonusSource: 'mod',
        weaponId: currentWeaponId,
        damageType: effectiveAction1DamageType,
      });
    }

    // `Spectral Volley` (4.B3): Every 3rd ranged/caster attack splits into 2 phase-locked echo projectiles (35% BCU)
    if (activeFeats.includes('spectral_volley')) {
      const nextCount = (state.spectralVolleyShotCount || 0) + 1;
      state.spectralVolleyShotCount = nextCount;
      if (shouldTriggerSpectralVolley(nextCount)) {
        const echoDmg = Math.max(2, Math.round(adaptiveShotDmg * 0.35));
        for (const echoSpread of [-0.22, 0.22]) {
          const eAng = baseAngle + echoSpread;
          state.projectiles.push({
            x: state.x + Math.cos(eAng) * 9,
            y: state.y + Math.sin(eAng) * 9,
            z: state.z + 7,
            vx: Math.cos(eAng) * baseProjSpeed * 1.04,
            vy: Math.sin(eAng) * baseProjSpeed * 1.04,
            vz: 0,
            damage: echoDmg,
            damageType: adaptiveDmgType,
            isPlayer: true,
            life: projLife * 0.92,
            initialLife: projLife * 0.92,
            radius: Math.max(2.6, shotProfile.projectileRadius * 0.85),
            visualShape: shotProfile.visualShape,
            color: '#38bdf8',
            trailColor: '#c084fc',
            lightRadius: 15,
            projectileWeight: rangedWeaponSpec.projectileWeight * 0.4,
            projectileSpeed: baseProjSpeed,
            weaponId: currentWeaponId,
            bonusSource: 'echo',
            linkOriginX: state.x,
            linkOriginY: state.y,
          });
        }
        ctx.spawnParticles(
          state.x + aim.dx * 10,
          state.y + aim.dy * 10,
          state.z + 8,
          5,
          '#38bdf8',
          'ECHO SPLIT'
        );
      }
    }

    // Ranged Dual-Wield / Twin-Link Assist (`main_weapon_twin_link` paired or `sidearm_twin_link` unpaired)
    const rangedSideId = state.equipmentSlots?.slot2;
    const rangedSideDef = rangedSideId ? getWeaponDefinition(rangedSideId) : undefined;
    const canRangedPairedLink =
      activeFeats.includes('main_weapon_twin_link') &&
      doesLoadoutMeetDualWieldRequirement(state, 'paired').met;
    const canRangedUnpairedLink =
      activeFeats.includes('sidearm_twin_link') &&
      doesLoadoutMeetDualWieldRequirement(state, 'unpaired').met &&
      (state.sidearmTwinLinkCd || 0) <= 0;
    if (
      rangedSideId &&
      rangedSideDef &&
      state.equipmentSlots?.mainGrip !== '2h' &&
      (canRangedPairedLink || canRangedUnpairedLink)
    ) {
      if (canRangedUnpairedLink && !canRangedPairedLink) {
        state.sidearmTwinLinkCd = 2.5;
        state.heat = Math.min(state.maxHeat, state.heat + 4);
      }
      state.offhandSwingTimer = 0.24;
      state.offhandSwingStyle = 'volley';
      const offAng = baseAngle + 0.08;
      state.bladeTrails.push({
        x: state.x - Math.sin(baseAngle) * 5,
        y: state.y + Math.cos(baseAngle) * 5,
        z: state.z,
        angle: offAng,
        arcSpan: Math.PI * 0.36,
        radius: 13,
        style: 'volley',
        color: '#fbbf24',
        coreColor: '#fffbeb',
        life: 0.14,
        maxLife: 0.14,
        bonusSource: 'twin_link',
        weaponId: rangedSideId,
        damageType: rangedSideDef.primaryDamageType || adaptiveDmgType,
      });
      state.projectiles.push({
        x: state.x - Math.sin(baseAngle) * 5 + Math.cos(offAng) * 8,
        y: state.y + Math.cos(baseAngle) * 5 + Math.sin(offAng) * 8,
        z: state.z + 6,
        vx: Math.cos(offAng) * (baseProjSpeed * 1.02),
        vy: Math.sin(offAng) * (baseProjSpeed * 1.02),
        vz: 0,
        damage: Math.max(2, Math.round(adaptiveShotDmg * (canRangedPairedLink ? 0.55 : 0.4))),
        damageType: rangedSideDef.primaryDamageType || adaptiveDmgType,
        isPlayer: true,
        life: projLife * 0.9,
        initialLife: projLife * 0.9,
        radius: 3.2,
        visualShape: 'bolt',
        color: '#fbbf24',
        trailColor: '#fde047',
        lightRadius: 15,
        projectileWeight: 8,
        projectileSpeed: baseProjSpeed,
        weaponId: rangedSideId,
        bonusSource: 'twin_link',
        linkOriginX: state.x - Math.sin(baseAngle) * 5,
        linkOriginY: state.y + Math.cos(baseAngle) * 5,
      });
    }
    soundSystem.playLaser();
  }

  if (!isMeleeOrShield && state.ammo <= 0 && weapon) {
    const reloadDur = state.reloadDuration || weapon.reloadDurationSec;
    const s1Key = getSkillCooldownKey(currentWeaponId, 0);
    state.isReloading = true;
    state.reloadTimer = reloadDur;
    state.skillReloadTimers = state.skillReloadTimers || {};
    state.skillReloadTimers[s1Key] = reloadDur;
  }
}

/**
 * Updates active projectiles, wall collisions, soft-lock homing, arc chaining, piercing corridors,
 * and ranged Inertia v0 impacts (`J_ranged = projectile_weight × projectile_speed`).
 */
export function updateProjectiles(
  rooms: Record<string, string[]>,
  state: OrionState,
  ctx: OrionCombatContext,
  dt: number
): void {
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const p = state.projectiles[i];
    p.life -= dt;

    // Tethered returning turbine blades (S-2 Khopesh & S-9 Odachi):
    // Keep the chain anchored to the live active weapon hand, curve outbound flight along a whip/orbit arc,
    // record rolling path breadcrumbs so the thin chain bends along the real flight path,
    // reset hitEnemyIds once on return so the blade cleaves both ways, and reel cleanly back into hand.
    if (p.isTetheredBlade) {
      const handOff = resolvePilotWeaponHandOffset(state);
      const handX = state.x + handOff.dx;
      const handY = state.y + handOff.dy;
      p.linkOriginX = handX;
      p.linkOriginY = handY;
      p.tetherElapsedSec = (p.tetherElapsedSec || 0) + dt;
      const dxPilot = p.x - handX;
      const dyPilot = p.y - handY;
      const distFromPilot = Math.hypot(dxPilot, dyPilot);
      const maxRange = p.tetherMaxRangePx || 74;
      const returnSpeed = Math.max(152, p.projectileSpeed || 164);

      if (p.tetherReturnPhase !== 'return') {
        if (p.tetherAngularVel) {
          const curAng = Math.atan2(p.vy, p.vx);
          const curSpd = Math.hypot(p.vx, p.vy) || returnSpeed;
          const nextAng = curAng + p.tetherAngularVel * dt;
          p.vx = Math.cos(nextAng) * curSpd;
          p.vy = Math.sin(nextAng) * curSpd;
        }
        if (distFromPilot >= maxRange || p.tetherElapsedSec >= 0.44) {
          p.tetherReturnPhase = 'return';
          p.hitEnemyIds = [];
          p.damage = Math.max(8, Math.round(p.damage * 0.78));
          const rNorm = distFromPilot || 1;
          p.vx = (-dxPilot / rNorm) * returnSpeed;
          p.vy = (-dyPilot / rNorm) * returnSpeed;
          ctx.spawnParticles(p.x, p.y, p.z + 6, 5, p.color, 'REELING!');
        }
      } else {
        const rNorm = distFromPilot || 1;
        // Blend a slight tangential reel swirl early in return so the curve snaps smoothly inward
        const nx = -dxPilot / rNorm;
        const ny = -dyPilot / rNorm;
        const swirl =
          distFromPilot > 28
            ? 0.28 * (p.tetherCurveSign || 1) * Math.min(1, distFromPilot / maxRange)
            : 0;
        const tx = -ny * swirl;
        const ty = nx * swirl;
        const mag = Math.hypot(nx + tx, ny + ty) || 1;
        p.vx = ((nx + tx) / mag) * returnSpeed;
        p.vy = ((ny + ty) / mag) * returnSpeed;
        if (distFromPilot <= 14 || p.tetherElapsedSec >= 1.95) {
          ctx.spawnParticles(handX, handY, state.z + 6, 4, p.color, '');
          state.projectiles.splice(i, 1);
          continue;
        }
      }

      // Record evenly-spaced path breadcrumbs so the thin chain bends behind the spinning weapon
      p.tetherTrailPoints = p.tetherTrailPoints || [{ x: handX, y: handY, z: p.z }];
      const lastX = p.tetherLastSampleX ?? handX;
      const lastY = p.tetherLastSampleY ?? handY;
      if (Math.hypot(p.x - lastX, p.y - lastY) >= 4.2) {
        p.tetherTrailPoints.push({ x: p.x, y: p.y, z: p.z });
        p.tetherLastSampleX = p.x;
        p.tetherLastSampleY = p.y;
        const maxCrumbs = p.tetherReturnPhase === 'return' ? 12 : 16;
        while (p.tetherTrailPoints.length > maxCrumbs) {
          p.tetherTrailPoints.shift();
        }
      } else if (p.tetherReturnPhase === 'return' && p.tetherTrailPoints.length > 4) {
        // Gradually pull slack out of the oldest crumbs as the turbine reels in
        if (Math.hypot(p.tetherTrailPoints[0].x - handX, p.tetherTrailPoints[0].y - handY) < 12) {
          p.tetherTrailPoints.shift();
        }
      }
    }

    // Soft-lock homing guidance for Battery / Tomahawk & tracking-feat indirect projectiles
    if (p.isPlayer && p.homingStrength && p.homingStrength > 0) {
      let bestTarget =
        p.targetEntityId !== undefined
          ? state.enemies.find(
              (e) =>
                e.id === p.targetEntityId &&
                !e.isSubmerged &&
                !(e.type === 'town_npc' && e.npcDisposition !== 'feral')
            ) || null
          : null;
      if (!bestTarget) {
        bestTarget = getLockedTarget(state);
      }
      if (!bestTarget) {
        let bestDist = 148;
        for (const e of state.enemies) {
          if (e.isSubmerged || (e.type === 'town_npc' && e.npcDisposition !== 'feral')) continue;
          const d = Math.hypot(e.x - p.x, e.y - p.y);
          if (d < bestDist) {
            bestDist = d;
            bestTarget = e;
          }
        }
      }
      if (bestTarget) {
        const curAng = Math.atan2(p.vy, p.vx);
        const targetAng = Math.atan2(bestTarget.y - p.y, bestTarget.x - p.x);
        const diff = normalizeAngleDiff(targetAng, curAng);
        const maxTurn = p.homingStrength * dt;
        const turn = Math.max(-maxTurn, Math.min(maxTurn, diff));
        const nextAng = curAng + turn;
        const spd = Math.hypot(p.vx, p.vy) || 128;
        p.vx = Math.cos(nextAng) * spd;
        p.vy = Math.sin(nextAng) * spd;
      }
    }

    // Inward gravity pull for ARC-900 Nova Howitzer implosion orbs while in flight
    if (p.isPlayer && p.implosionPullRadiusPx && p.implosionPullRadiusPx > 0) {
      const pullR = p.implosionPullRadiusPx;
      const pullStr = p.implosionPullStrengthPx || 64;
      for (const e of state.enemies) {
        if (e.isSubmerged || (e.type === 'town_npc' && e.npcDisposition !== 'feral')) continue;
        const dx = p.x - e.x;
        const dy = p.y - e.y;
        const d = Math.hypot(dx, dy);
        if (d > 4 && d <= pullR) {
          const falloff = 1 - d / pullR;
          const stepPull = pullStr * (0.45 + 0.55 * falloff) * dt;
          e.x += (dx / d) * stepPull;
          e.y += (dy / d) * stepPull;
        }
      }
    }

    const equippedFeats = state.equippedFeats || [];
    // Tree 0 Line C (`Siege Dampening` 96px -30%) & Line E (`Wake Stabilizer` 84px -20%)
    const fieldSlows = !p.isPlayer
      ? resolveFieldSlowMultipliersAt(state, p.x, p.y)
      : { enemyMoveMult: 1.0, enemyAtkMomentumMult: 1.0, projectileSpeedMult: 1.0 };
    const projMoveScale = fieldSlows.projectileSpeedMult;

    p.x += p.vx * dt * projMoveScale;
    p.y += p.vy * dt * projMoveScale;
    if (p.isIndirectLob && p.initialLife && p.initialLife > 0.01) {
      // Deterministic target-locked parabolic arc: always lands squarely at z = 2 on expiry
      const u = Math.max(0, Math.min(1, 1 - p.life / p.initialLife));
      const startZ = p.lobStartZ ?? 8;
      const arcH = p.lobArcHeight ?? 10;
      p.z = startZ * (1 - u) + 2 * u + 4 * arcH * u * (1 - u);
    } else if (
      p.vz !== 0 ||
      (p.z > 6 &&
        (p.visualShape === 'bolide' ||
          p.visualShape === 'blast_shell' ||
          p.visualShape === 'dart' ||
          p.visualShape === 'rocket'))
    ) {
      p.vz -= 34 * dt;
      p.z = Math.max(2, p.z + p.vz * dt);
    } else {
      p.z += p.vz * dt;
    }

    if (Math.random() < 0.6) {
      state.particles.push({
        x: p.x + (Math.random() - 0.5) * 4,
        y: p.y + (Math.random() - 0.5) * 4,
        z: p.z + (Math.random() - 0.5) * 2,
        vx: -p.vx * 0.1,
        vy: -p.vy * 0.1,
        vz: 4,
        life: 0.18,
        maxLife: 0.18,
        color: p.trailColor,
        size: p.visualShape === 'bolt' ? 1.5 : p.visualShape === 'wave' ? 2.5 : 2,
        fade: true,
        vfxKind: 'wake',
      });
    }

    const tx = Math.floor(p.x / TILE_SIZE);
    const ty = Math.floor(p.y / TILE_SIZE);
    if (isProjectileBlockedAt(rooms, state, tx, ty, p.z)) {
      if (p.isTetheredBlade && p.tetherReturnPhase !== 'return') {
        p.tetherReturnPhase = 'return';
        p.hitEnemyIds = [];
        p.vx = -p.vx;
        p.vy = -p.vy;
        ctx.spawnParticles(p.x, p.y, p.z + 6, 4, p.color, 'CLANK!');
        continue;
      }
      if (p.onImpact) {
        p.onImpact(p.x, p.y, p.z, state);
      }
      state.projectiles.splice(i, 1);
      continue;
    }

    if (p.isPlayer) {
      let shouldRemoveProjectile = false;
      const hitRadius =
        p.visualShape === 'wave' || p.visualShape === 'cord_whip'
          ? Math.max(15, 11 + (p.waveSpanPx || 18) * 0.45)
          : p.visualShape === 'nova_orb'
            ? 16
            : p.visualShape === 'bolt'
              ? 12.5
              : 14;

      for (const e of state.enemies) {
        if (e.isSubmerged) continue;
        if (e.type === 'town_npc' && e.npcDisposition !== 'feral') continue;
        if (p.hitEnemyIds && p.hitEnemyIds.includes(e.id)) continue;

        let dist = Math.hypot(e.x - p.x, e.y - p.y);
        // Collimated beam lance segment check so elongated beams hit along their full ray length
        if (p.visualShape === 'beam' && p.beamLengthPx && dist >= hitRadius) {
          const spd = Math.hypot(p.vx, p.vy) || 1;
          const nx = p.vx / spd;
          const ny = p.vy / spd;
          const tailX = p.x - nx * p.beamLengthPx;
          const tailY = p.y - ny * p.beamLengthPx;
          const segDx = p.x - tailX;
          const segDy = p.y - tailY;
          const segLenSq = segDx * segDx + segDy * segDy || 1;
          const t = Math.max(
            0,
            Math.min(1, ((e.x - tailX) * segDx + (e.y - tailY) * segDy) / segLenSq)
          );
          const closestX = tailX + t * segDx;
          const closestY = tailY + t * segDy;
          dist = Math.hypot(e.x - closestX, e.y - closestY);
        }

        if (dist < hitRadius && Math.abs(e.z - p.z) < 16) {
          e.hurt = 0.2;
          const hitEval = evaluatePositionalHitQuality(
            'ranged_projectile',
            p.x,
            p.y,
            Math.atan2(p.vy, p.vx),
            hitRadius,
            e.x,
            e.y,
            true
          );

          // Resolve Ranged Inertia (`J_ranged = projectile_weight × projectile_speed`, NO shooter weight term — §2.6, §4, §9.6)
          const projSpeed = p.projectileSpeed || Math.hypot(p.vx, p.vy) || 185;
          const projWeight =
            p.projectileWeight ??
            (p.damageType === 'Blast'
              ? INERTIA_CONSTANTS.PROJECTILE_WEIGHT_BY_CLASS.heavy
              : p.damageType === 'Beam' || p.damageType === 'Pulse'
                ? INERTIA_CONSTANTS.PROJECTILE_WEIGHT_BY_CLASS.medium
                : INERTIA_CONSTANTS.PROJECTILE_WEIGHT_BY_CLASS.light);
          const impulseJ = computeRangedImpulse(projWeight, projSpeed);
          const eProf = resolveEnemyInertiaProfile(e);
          const defenderMu = computeMomentumFraction(e.vx || 0, e.vy || 0, -p.vx, -p.vy);
          const existingSpeed = Math.hypot(e.knockbackVx || 0, e.knockbackVy || 0);
          const rawInertiaRes = resolveHitInertia({
            impulseJ,
            defenderWeight: eProf.baseWeight,
            defenderMu,
            defenderStability: eProf.stability,
            isRanged: true,
            defenderShieldsActive: e.shields.capacity > 0,
            existingKnockbackSpeedPx: existingSpeed,
          });
          const enemyLoadoutProf = resolveEnemyLoadoutCombatProfile(e, state, {
            incomingFromX: p.x - p.vx * 0.05,
            incomingFromY: p.y - p.vy * 0.05,
            incomingDamageType: p.damageType,
          });
          const inertiaRes = enemyLoadoutProf.hasHyperArmorDuringAttack
            ? {
                ...rawInertiaRes,
                outcome: 'none' as const,
                displacementSpeedPx: 0,
                recoverySec: 0,
                knockdownSec: 0,
                hitstopSec: 0,
              }
            : rawInertiaRes;

          const pNorm = Math.hypot(p.vx, p.vy) || 1;
          const impDx = p.vx / pNorm;
          const impDy = p.vy / pNorm;
          let nextKvx = (e.knockbackVx || 0) + impDx * inertiaRes.displacementSpeedPx;
          let nextKvy = (e.knockbackVy || 0) + impDy * inertiaRes.displacementSpeedPx;
          const nextMag = Math.hypot(nextKvx, nextKvy);
          if (nextMag > INERTIA_CONSTANTS.MAX_KNOCKBACK_SPEED_PX) {
            const capScale = INERTIA_CONSTANTS.MAX_KNOCKBACK_SPEED_PX / nextMag;
            nextKvx *= capScale;
            nextKvy *= capScale;
          }
          e.knockbackVx = nextKvx;
          e.knockbackVy = nextKvy;
          e.lastInertiaOutcome = inertiaRes.outcome;
          e.lastInertiaOutcomeTimer = 0.55;
          state.hitstopTimer = Math.max(
            state.hitstopTimer || 0,
            inertiaRes.hitstopSec + hitEval.extraHitstopSec
          );

          if (inertiaRes.outcome === 'none') {
            triggerEntityFlash(e, '#94a3b8', 0.08, 'armor_deflect');
            ctx.spawnParticles(
              e.x,
              e.y,
              e.z + 10,
              3,
              '#94a3b8',
              enemyLoadoutProf.hasHyperArmorDuringAttack ? 'HYPER ARMOR' : ''
            );
          } else if (inertiaRes.outcome === 'knockdown') {
            applyHardCrowdControl(e, inertiaRes.knockdownSec, 'knockdown', {
              ctx,
              x: e.x,
              y: e.y,
              z: e.z,
            });
            e.stun = Math.max(e.stun, inertiaRes.recoverySec);
            e.state = 'stagger';
            e.stateTimer = inertiaRes.recoverySec;
            e.stateMaxTimer = inertiaRes.recoverySec;
            e.knockbackVx *= 0.25;
            e.knockbackVy *= 0.25;
            const outFmt = formatInertiaOutcomeLabel('knockdown');
            triggerEntityFlash(e, outFmt.color, 0.22, 'stagger');
            ctx.spawnParticles(e.x, e.y, e.z + 12, 8, outFmt.color, outFmt.label);
          } else {
            e.stun = Math.max(e.stun, inertiaRes.recoverySec);
            if (
              (inertiaRes.outcome === 'stagger' || inertiaRes.outcome === 'knockback') &&
              e.state === 'windup'
            ) {
              e.state = 'stagger';
              e.stateTimer = inertiaRes.recoverySec;
              e.stateMaxTimer = inertiaRes.recoverySec;
              const outFmt = formatInertiaOutcomeLabel(inertiaRes.outcome);
              triggerEntityFlash(e, '#ffffff', 0.16, 'stagger');
              ctx.spawnParticles(e.x, e.y, e.z + 12, 5, outFmt.color, '');
            }
          }

          const activeProjFeats = (state.equippedFeats || [])
            .map((fid) => normalizeCanonicalFeatId(fid))
            .filter((fid) => doesPilotMeetFeatEquipmentRequirement(state, fid).met);
          const opticMult = (state.opticMarkTimer || 0) > 0 ? 1.18 : 1.0;
          const isStationaryFocus = Math.hypot(state.vx || 0, state.vy || 0) < 6;
          const hasAnchoredFocus =
            (p.damageType === 'Beam' || p.damageType === 'Wave' || isStationaryFocus) &&
            activeProjFeats.some((f) =>
              [
                'anchored_action',
                'phase_beam',
                'arcane_mastery',
                'spectral_volley',
                'arcane_annihilation',
                'radiant_barrage',
                'lightstorm_barrage',
              ].includes(f)
            );
          const beamMult = hasAnchoredFocus ? 1.12 : 1.0;
          const hasExecuteFeat =
            activeProjFeats.some((f) =>
              ['angel_of_death', 'md_6_5c_quantum_assassin', 'md_2_2_half_shaft_anchor'].includes(f)
            ) && e.frame.integrity <= e.frame.maxIntegrity * 0.4;
          const execMult = hasExecuteFeat ? 1.16 : 1.0;
          if (activeProjFeats.includes('suppression_link')) {
            e.vx = (e.vx || 0) * 0.65;
            e.vy = (e.vy || 0) * 0.65;
            e.stun = Math.max(e.stun, 0.35);
          }
          const isStealthShot =
            (state.stealthDrTimer || 0) > 0 || (state.darkMatterConcealmentTimer || 0) > 0;
          const projImpactMult = resolveUnifiedPlayerDamageMultiplier(
            [],
            [hitEval.damageMult, opticMult, beamMult, execMult]
          );
          const effDamage = Math.max(
            1,
            Math.round(p.damage * projImpactMult * enemyLoadoutProf.incomingDamageMult)
          );
          if (
            effDamage > 0 &&
            activeProjFeats.includes('shadow_siphon') &&
            isStealthShot
          ) {
            const siphonAmt = Math.max(1, Math.round(effDamage * 0.15));
            const shieldRoom = Math.max(
              0,
              state.shields.maxCapacity - state.shields.capacity
            );
            const toShield = Math.min(shieldRoom, siphonAmt);
            state.shields.capacity += toShield;
            const toFrame = siphonAmt - toShield;
            if (toFrame > 0) {
              state.frame.integrity = Math.min(
                state.frame.maxIntegrity,
                state.frame.integrity + toFrame
              );
            }
          }

          applyDamageToLayers(
            e.shields,
            e.armor,
            e.frame,
            effDamage,
            p.damageType,
            (count, color) => ctx.spawnParticles(e.x, e.y, e.z + 8, count, color, ''),
            {
              armorBypassRatio: hitEval.armorBypassRatio,
              bypassShields:
                Boolean(p.isPhaseRail) ||
                (isStealthShot && activeProjFeats.includes('md_6_5c_quantum_assassin')),
              thrPierceDelta: isStealthShot && activeProjFeats.includes('phantom_strike') ? 10 : 0,
              durShredMultiplier:
                (isTargetTrulyStaggered(e) && activeProjFeats.includes('suppression_chainfire') ? 1.25 : 1.0) *
                (isStealthShot && activeProjFeats.includes('md_2_2_half_shaft_anchor') ? 1.3 : 1.0),
              shieldDamageMultiplier: p.tetherShieldStripMult || 1.0,
              hitQuality:
                isStealthShot && activeProjFeats.includes('md_6_5c_quantum_assassin')
                  ? 'sweet'
                  : hitEval.quality,
              maxFrameDamageCap: resolveEnemyPerHitIntegrityCap(e),
              activePhysicalGuard: enemyLoadoutProf.activeFrontalPhysicalGuard,
              physicalGuardMultiplier: 1.0,
              ...buildEnemyClassIIDamageOptions(e, state, ctx),
              defenderStability: eProf.stability,
              incomingImpulseJ: impulseJ,
              hasBarrierNetwork: enemyLoadoutProf.hasBarrierNetwork,
              onGuardBreak: (stunSec: number) => {
                applyHardCrowdControl(e, stunSec, 'stun', {
                  ctx,
                  x: e.x,
                  y: e.y,
                  z: e.z,
                });
              },
              onFlash: (color, dur, kind) => triggerEntityFlash(e, color, dur, kind),
            }
          );

          // Turbine Reel-Pull hooks and drags hit enemies inward toward the pilot
          if (p.isTetheredBlade && p.tetherHookPull) {
            const pullDx = state.x - e.x;
            const pullDy = state.y - e.y;
            const pullDist = Math.hypot(pullDx, pullDy) || 1;
            const pullStrength = Math.min(155, Math.max(85, pullDist * 2.4));
            e.knockbackVx = (pullDx / pullDist) * pullStrength;
            e.knockbackVy = (pullDy / pullDist) * pullStrength;
            e.stun = Math.max(e.stun, 0.35);
            ctx.spawnParticles(e.x, e.y, e.z + 10, 5, p.color, 'HOOKED!');
          }

          if (
            hitEval.quality === 'sweet' ||
            (isStealthShot && activeProjFeats.includes('md_6_5c_quantum_assassin'))
          ) {
            triggerActiveReactorLoading(state, 'ranged_sweetspot_hit', ctx);
            soundSystem.playPowerup();
          }
          soundSystem.playHit();

          if (p.onImpact) {
            p.onImpact(p.x, p.y, p.z, state);
          }

          p.hitEnemyIds = p.hitEnemyIds || [];
          p.hitEnemyIds.push(e.id);

          // Tethered blades stay attached to the chain and continue through targets until returning to hand
          if (p.isTetheredBlade) {
            shouldRemoveProjectile = false;
            continue;
          }

          // 1. Arc Chaining: Jump crackling lightning arc to nearest unhit enemy within chainRangePx
          if (p.visualShape === 'arc' && (p.chainCount || 0) > 0) {
            const chainRadius = p.chainRangePx || 48;
            let nextEnemy: (typeof state.enemies)[number] | undefined;
            let bestChainDist = chainRadius;
            for (const cand of state.enemies) {
              if (cand.isSubmerged) continue;
              if (cand.type === 'town_npc' && cand.npcDisposition !== 'feral') continue;
              if (p.hitEnemyIds.includes(cand.id)) continue;
              const cd = Math.hypot(cand.x - e.x, cand.y - e.y);
              if (cd <= bestChainDist) {
                bestChainDist = cd;
                nextEnemy = cand;
              }
            }
            if (nextEnemy) {
              const jumpAng = Math.atan2(nextEnemy.y - e.y, nextEnemy.x - e.x);
              const spd = Math.hypot(p.vx, p.vy) || 148;
              state.bladeTrails = state.bladeTrails || [];
              state.bladeTrails.push({
                x: e.x,
                y: e.y,
                z: e.z + 4,
                angle: jumpAng,
                arcSpan: Math.PI * 0.35,
                radius: Math.max(14, Math.round(bestChainDist * 0.65)),
                style: 'claw_bite',
                color: p.color,
                coreColor: '#ffffff',
                life: 0.18,
                maxLife: 0.18,
              });
              p.x = e.x;
              p.y = e.y;
              p.vx = Math.cos(jumpAng) * spd;
              p.vy = Math.sin(jumpAng) * spd;
              p.chainCount = (p.chainCount || 1) - 1;
              p.damage = Math.max(2, Math.round(p.damage * 0.75));
              p.life = Math.max(p.life, 0.38);
              shouldRemoveProjectile = false;
              break;
            }
          }

          // 2. Piercing: Beams, Waves, Great Arrows, and Ballista Javelins pass through targets
          if ((p.pierceRemaining || 0) > 0) {
            p.pierceRemaining = (p.pierceRemaining || 1) - 1;
            p.damage = Math.max(2, Math.round(p.damage * 0.78));
            shouldRemoveProjectile = false;
            break;
          }

          shouldRemoveProjectile = true;
          break;
        }
      }

      if (shouldRemoveProjectile) {
        state.projectiles.splice(i, 1);
        continue;
      }
    } else {
      const dist = Math.hypot(state.x - p.x, state.y - p.y);
      const isShockDampeningActive =
        equippedFeats.includes('shock_dampening') &&
        (state.activeMobilityStance === 'shock_dampening' ||
          state.activeMobilityStance === 'artillery_assist');
      const hasShieldChargeDeflect =
        isShockDampeningActive &&
        equippedFeats.includes('cavalry_charge') &&
        Boolean(state.isContinuousBoosting) &&
        (state.currentMu || 0) > 0.15 &&
        (p.projectileWeight ?? 14) <= 16 &&
        p.damageType !== 'Blast';

      if (dist < 14 && Math.abs(state.z - p.z) < 12 && hasShieldChargeDeflect) {
        soundSystem.playSword();
        triggerEntityFlash(state, '#38bdf8', 0.1, 'shield');
        ctx.spawnParticles(
          p.x,
          p.y,
          p.z + 4,
          6,
          '#38bdf8',
          'CHARGE DEFLECT!'
        );
        state.projectiles.splice(i, 1);
        continue;
      }

      // I. Dynamic Engagement grants 'dash' i-frames (reduced on II. Backstep)
      if (dist < 12 && Math.abs(state.z - p.z) < 12 && (state.dashIFrameTimer || 0) <= 0) {
        const slot1Id = state.equipmentSlots?.slot1 || state.equippedWeapons[0];
        const slot2Id = state.equipmentSlots?.slot2;
        const activeBlockWpnId = state.blockingWeaponId || slot1Id;
        const playerHooks = new Set([
          ...getActiveLegendaryEngineHooks(state, slot1Id),
          ...getActiveLegendaryEngineHooks(state, slot2Id),
          ...getActiveLegendaryEngineHooks(state, activeBlockWpnId),
        ]);
        const hasUnbreakableGuard = playerHooks.has('UNBREAKABLE_DIRECTIONAL_GUARD');
        const hasGorgonsGaze = playerHooks.has('BYPASS_BOSS_CC_IMMUNITY_PETRIFY');
        const hasSiegeOutriggerImmunity =
          equippedFeats.includes('artillery_assist') &&
          state.activeMobilityStance === 'artillery_assist' &&
          equippedFeats.includes('siege_outrigger') &&
          (state.stationaryAnchorTimer || 0) >= 0.75;
        const hasAlwaysHyperArmor =
          playerHooks.has('ALWAYS_HYPER_ARMOR') || hasSiegeOutriggerImmunity;
        const hasZeroHitStop = playerHooks.has('ZERO_HIT_STOP');
        const nonGuardDrMult = computeCappedPlayerNonGuardDamageMultiplier(
          state,
          p.damageType
        );

        const isPerfectBlock = Boolean(
          state.isHoldingBlock && (state.blockHoldTimer || 0) <= PERFECT_BLOCK_WINDOW_SEC
        );
        const isGuarding = Boolean(state.isHoldingBlock || (state.blockTimer || 0) > 0);

        if (isPerfectBlock) {
          soundSystem.playPowerup();
          triggerEntityFlash(state, '#fde047', 0.16, 'parry');
          state.hitstopTimer = hasZeroHitStop ? 0 : Math.max(state.hitstopTimer || 0, 0.05);
          restorePlayerLayer1Shield(state, 14, {
            canReigniteBrokenBasicField:
              equippedFeats.includes('md_4_2_sidearm_twin_link') ||
              equippedFeats.includes('stabilizer_pulse'),
            restoreGuardPosture: true,
            postureAmount: equippedFeats.includes('stabilizer_pulse') ? 25 : 15,
          });
          const extraKineticVent =
            isShockDampeningActive && equippedFeats.includes('shock_dampening') ? 8 : 0;
          state.heat = Math.max(0, state.heat - (8 + extraKineticVent));
          triggerActiveReactorLoading(state, 'timed_parry', ctx);
          ctx.spawnParticles(state.x, state.y, state.z + 10, 8, '#fde047', '');
          if (hasGorgonsGaze) {
            triggerGorgonsGazeCone(state, ctx, Math.atan2(-p.vy, -p.vx));
          }
        } else {
          soundSystem.playHit();
          const hasPhysicalShieldGuard =
            isGuarding && (state.shields.physicalGuardValue || 0) > 0;
          const finalProjDamage = Math.max(
            1,
            Math.round(
              (isGuarding && !hasPhysicalShieldGuard ? Math.round(p.damage * 0.35) : p.damage) *
                nonGuardDrMult
            )
          );
          let projImpulseJ = 0;
          if (isGuarding) {
            if (isShockDampeningActive && equippedFeats.includes('kinetic_compensation')) {
              state.heat = Math.max(0, state.heat - 8);
            }
            triggerEntityFlash(
              state,
              hasUnbreakableGuard ? '#facc15' : '#38bdf8',
              0.1,
              'shield'
            );
            ctx.spawnParticles(
              state.x,
              state.y,
              state.z + 8,
              4,
              hasUnbreakableGuard ? '#facc15' : '#38bdf8',
              hasUnbreakableGuard ? 'AEGIS GUARD' : ''
            );
          } else if (hasAlwaysHyperArmor) {
            state.hitstopTimer = hasZeroHitStop ? 0 : state.hitstopTimer;
            triggerEntityFlash(state, '#38bdf8', 0.08, 'armor_deflect');
          } else {
            const projSpeed = p.projectileSpeed || Math.hypot(p.vx, p.vy) || 155;
            const projWeight = p.projectileWeight ?? 14;
            const shockDampMult = isShockDampeningActive ? 0.65 : 1.0;
            const impulseJ = computeRangedImpulse(projWeight, projSpeed) * shockDampMult;
            projImpulseJ = impulseJ;
            const playerProf = resolvePlayerInertiaProfile(state);
            const defenderMu = computeMomentumFraction(state.vx, state.vy, -p.vx, -p.vy);
            const existingPlayerKb = Math.hypot(state.knockbackVx || 0, state.knockbackVy || 0);
            const inertiaRes = resolveHitInertia({
              impulseJ,
              defenderWeight: playerProf.totalBaseWeight,
              defenderMu,
              defenderStability: playerProf.stability,
              isRanged: true,
              defenderShieldsActive: state.shields.capacity > 0,
              existingKnockbackSpeedPx: existingPlayerKb,
            });
            const pNorm = Math.hypot(p.vx, p.vy) || 1;
            let nextKvx =
              (state.knockbackVx || 0) + (p.vx / pNorm) * inertiaRes.displacementSpeedPx;
            let nextKvy =
              (state.knockbackVy || 0) + (p.vy / pNorm) * inertiaRes.displacementSpeedPx;
            const nextMag = Math.hypot(nextKvx, nextKvy);
            if (nextMag > INERTIA_CONSTANTS.MAX_KNOCKBACK_SPEED_PX) {
              const capScale = INERTIA_CONSTANTS.MAX_KNOCKBACK_SPEED_PX / nextMag;
              nextKvx *= capScale;
              nextKvy *= capScale;
            }
            state.knockbackVx = nextKvx;
            state.knockbackVy = nextKvy;
            state.lastInertiaOutcome = inertiaRes.outcome;
            state.lastInertiaOutcomeTimer = 0.65;
            state.lastImpactDv = inertiaRes.dv;
            state.lastImpactDvEff = inertiaRes.dvEff;
            state.hitstopTimer = hasZeroHitStop
              ? 0
              : Math.max(state.hitstopTimer || 0, inertiaRes.hitstopSec);

            if (inertiaRes.outcome === 'none') {
              triggerEntityFlash(state, '#94a3b8', 0.08, 'armor_deflect');
              ctx.spawnParticles(state.x, state.y, state.z + 10, 3, '#94a3b8', '');
            } else if (inertiaRes.outcome === 'flinch') {
              state.staggerRecoveryTimer = Math.max(
                state.staggerRecoveryTimer || 0,
                inertiaRes.recoverySec
              );
              state.isContinuousBoosting = false;
              state.isBoosterDashing = false;
            } else {
              if (inertiaRes.outcome === 'knockdown') {
                applyHardCrowdControl(state, inertiaRes.knockdownSec, 'knockdown', {
                  ctx,
                  x: state.x,
                  y: state.y,
                  z: state.z,
                });
                state.knockbackVx *= 0.25;
                state.knockbackVy *= 0.25;
              }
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
              }
              const outFmt = formatInertiaOutcomeLabel(inertiaRes.outcome);
              triggerEntityFlash(state, '#ffffff', 0.16, 'stagger');
              ctx.spawnParticles(
                state.x,
                state.y,
                state.z + 12,
                5,
                outFmt.color,
                inertiaRes.outcome === 'knockdown' ? outFmt.label : ''
              );
            }
          }
          const preHitArmorDur = state.armor.durability;
          applyDamageToLayers(
            state.shields,
            state.armor,
            state.frame,
            finalProjDamage,
            p.damageType,
            (count, color) =>
              ctx.spawnParticles(state.x, state.y, state.z + 8, count, color, ''),
            buildPlayerDamageLayerOptions(state, ctx, {
              activePhysicalGuard: hasPhysicalShieldGuard ? true : undefined,
              physicalGuardMultiplier: hasPhysicalShieldGuard ? 1.0 : undefined,
              incomingImpulseJ: projImpulseJ || undefined,
            })
          );
          if (isGuarding && hasUnbreakableGuard && state.armor.durability <= 0 && preHitArmorDur > 0) {
            state.armor.durability = 1;
          }
        }

        if (p.onImpact) {
          p.onImpact(p.x, p.y, p.z, state);
        }
        state.projectiles.splice(i, 1);
        continue;
      }
    }

    if (p.life <= 0) {
      if (
        p.onImpact &&
        (p.isIndirectLob ||
          p.visualShape === 'nova_orb' ||
          p.visualShape === 'bolide' ||
          p.visualShape === 'blast_shell' ||
          p.spawnHazardOnImpact ||
          p.airburstSubCount)
      ) {
        p.onImpact(p.x, p.y, p.z, state);
      }
      state.projectiles.splice(i, 1);
    }
  }

  updateHazardZonesAndOrbitalStrikes(state, ctx, dt);
}

/**
 * Ticks persistent area-denial hazard zones (`CL-850 Tempest` storms, drifting Stormfront Lines,
 * scorch craters) and delayed orbital strike telegraphs (`ARC-950 Starfall`).
 */
export function updateHazardZonesAndOrbitalStrikes(
  state: OrionState,
  ctx: OrionCombatContext,
  dt: number
): void {
  if (state.activeHazardZones && state.activeHazardZones.length > 0) {
    for (let i = state.activeHazardZones.length - 1; i >= 0; i--) {
      const hz = state.activeHazardZones[i];
      hz.remainingSec -= dt;
      if (hz.vx) hz.x += hz.vx * dt;
      if (hz.vy) hz.y += hz.vy * dt;

      // Tree 5 Branch C tracking feats gently steer active storm/plasma clouds toward nearby hostiles
      if (hz.seekSpeedPx && hz.seekSpeedPx > 0 && hz.isPlayer) {
        let closestEnemy: (typeof state.enemies)[number] | null = null;
        let closestDist = 140;
        for (const e of state.enemies) {
          if (e.isSubmerged || (e.type === 'town_npc' && e.npcDisposition !== 'feral')) continue;
          const d = Math.hypot(e.x - hz.x, e.y - hz.y);
          if (d < closestDist) {
            closestDist = d;
            closestEnemy = e;
          }
        }
        if (closestEnemy && closestDist > 6) {
          const step = Math.min(closestDist - 4, hz.seekSpeedPx * dt);
          hz.x += ((closestEnemy.x - hz.x) / closestDist) * step;
          hz.y += ((closestEnemy.y - hz.y) / closestDist) * step;
        }
      }

      if (hz.pullStrengthPx && hz.pullStrengthPx > 0) {
        for (const e of state.enemies) {
          if (e.isSubmerged || (e.type === 'town_npc' && e.npcDisposition !== 'feral')) continue;
          const dx = hz.x - e.x;
          const dy = hz.y - e.y;
          const d = Math.hypot(dx, dy);
          if (d > 5 && d <= hz.radiusPx * 1.45) {
            const pullStep = hz.pullStrengthPx * (1 - d / (hz.radiusPx * 1.45)) * dt;
            e.x += (dx / d) * pullStep;
            e.y += (dy / d) * pullStep;
          }
        }
      }

      if (hz.slowMult && hz.slowMult < 1) {
        for (const e of state.enemies) {
          if (e.isSubmerged || (e.type === 'town_npc' && e.npcDisposition !== 'feral')) continue;
          if (Math.hypot(e.x - hz.x, e.y - hz.y) <= hz.radiusPx) {
            e.vx = (e.vx || 0) * (1 - (1 - hz.slowMult) * Math.min(1, dt * 6));
            e.vy = (e.vy || 0) * (1 - (1 - hz.slowMult) * Math.min(1, dt * 6));
          }
        }
      }

      hz.tickTimer -= dt;
      if (hz.tickTimer <= 0) {
        hz.tickTimer += Math.max(0.15, hz.tickIntervalSec);
        for (const e of state.enemies) {
          if (e.isSubmerged || (e.type === 'town_npc' && e.npcDisposition !== 'feral')) continue;
          if (Math.hypot(e.x - hz.x, e.y - hz.y) <= hz.radiusPx) {
            applyDamageToLayers(
              e.shields,
              e.armor,
              e.frame,
              Math.max(1, hz.damagePerTick),
              hz.damageType || 'Pulse',
              (cnt, col) => ctx.spawnParticles(e.x, e.y, e.z + 6, cnt, col, ''),
              {
                maxFrameDamageCap: resolveEnemyPerHitIntegrityCap(e),
                ...buildEnemyClassIIDamageOptions(e, state, ctx),
              }
            );
          }
        }
      }

      if (hz.remainingSec <= 0) {
        state.activeHazardZones.splice(i, 1);
      }
    }
  }

  if (state.delayedOrbitalStrikes && state.delayedOrbitalStrikes.length > 0) {
    for (let i = state.delayedOrbitalStrikes.length - 1; i >= 0; i--) {
      const orb = state.delayedOrbitalStrikes[i];
      orb.delayRemainingSec -= dt;

      // Tree 5 Branch C tracking feats allow queued orbital reticles to track targets before final 0.15s lock-in
      if (
        orb.isPlayer &&
        orb.trackSpeedPx &&
        orb.trackSpeedPx > 0 &&
        orb.delayRemainingSec > 0.15
      ) {
        const trackTarget =
          orb.targetEntityId !== undefined
            ? state.enemies.find(
                (e) =>
                  e.id === orb.targetEntityId &&
                  !e.isSubmerged &&
                  !(e.type === 'town_npc' && e.npcDisposition !== 'feral')
              )
            : getLockedTarget(state);
        if (trackTarget) {
          const dx = trackTarget.x - orb.x;
          const dy = trackTarget.y - orb.y;
          const d = Math.hypot(dx, dy);
          if (d > 2) {
            const step = Math.min(d, orb.trackSpeedPx * dt);
            orb.x += (dx / d) * step;
            orb.y += (dy / d) * step;
          }
        }
      }

      if (orb.delayRemainingSec <= 0) {
        soundSystem.playExplosion();
        state.bladeTrails = state.bladeTrails || [];
        state.bladeTrails.push({
          x: orb.x,
          y: orb.y,
          z: 0,
          angle: 0,
          arcSpan: Math.PI * 2,
          radius: orb.radiusPx,
          innerRadius: 4,
          style: 'shockwave',
          color: orb.color || '#fde047',
          coreColor: '#ffffff',
          life: 0.34,
          maxLife: 0.34,
        });
        ctx.spawnParticles(orb.x, orb.y, 12, 10, orb.color || '#fde047', '');
        for (const e of state.enemies) {
          if (e.isSubmerged || (e.type === 'town_npc' && e.npcDisposition !== 'feral')) continue;
          if (Math.hypot(e.x - orb.x, e.y - orb.y) <= orb.radiusPx + 4) {
            e.stun = Math.max(e.stun || 0, 0.55);
            const dx = e.x - orb.x;
            const dy = e.y - orb.y;
            const d = Math.hypot(dx, dy) || 1;
            e.knockbackVx = (e.knockbackVx || 0) + (dx / d) * 65;
            e.knockbackVy = (e.knockbackVy || 0) + (dy / d) * 65;
            applyDamageToLayers(
              e.shields,
              e.armor,
              e.frame,
              Math.max(1, orb.damage),
              orb.damageType || 'Blast',
              (cnt, col) => ctx.spawnParticles(e.x, e.y, e.z + 8, cnt, col, ''),
              {
                durShredMultiplier: orb.durShredMult || 1.15,
                maxFrameDamageCap: resolveEnemyPerHitIntegrityCap(e),
                ...buildEnemyClassIIDamageOptions(e, state, ctx),
              }
            );
          }
        }
        state.delayedOrbitalStrikes.splice(i, 1);
      }
    }
  }
}

/**
 * Executes a single distinct strike or shot from a multi-hit Action 2–5 sequence,
 * updating the pilot's active move style & swing polarity, spawning its own trail/projectile,
 * and applying independent hit detection, damage, displacement, sparks, and audio.
 */
export function executeMultiHitStepNow(
  state: OrionState,
  ctx: OrionCombatContext,
  step: import('../../types').PendingMultiHitStep
): void {
  const aim = getCombatAimVector(state);
  const aimAngle = Math.atan2(aim.dy, aim.dx) + step.angleOffsetRad;
  const dirX = Math.cos(aimAngle);
  const dirY = Math.sin(aimAngle);
  state.bladeTrails = state.bladeTrails || [];
  state.activeMoveStyle = step.style;
  if (step.actionHand) {
    state.activeActionHand = step.actionHand;
  }
  if (step.weightClass) {
    state.activeActionWeight = step.weightClass;
  }
  state.activeSwingFlip = step.flipDir;
  state.skillActionTimer = Math.max(state.skillActionTimer || 0, step.isFinisher ? 0.18 : 0.13);
  state.skillActionMaxTimer = Math.max(state.skillActionMaxTimer || 0.18, state.skillActionTimer);

  const weaponCategory = inferVfxWeaponCategory({
    weaponId: step.weaponId,
    trailStyle: step.style,
    damageType: step.damageType,
  });

  if (step.kind === 'ranged') {
    const handOff = resolvePilotWeaponHandOffset(state);
    const muzzleX = state.x + handOff.dx + dirX * 6;
    const muzzleY = state.y + handOff.dy + dirY * 6;
    const speed = step.speed || 152;
    state.bladeTrails.push({
      x: muzzleX,
      y: muzzleY,
      z: state.z,
      angle: aimAngle,
      arcSpan: Math.PI * (step.isFinisher ? 0.42 : 0.3),
      radius: step.isFinisher ? 15 : 11,
      style: 'volley',
      color: step.trailColor,
      coreColor: step.coreColor,
      life: 0.16,
      maxLife: 0.16,
      flipDir: step.flipDir,
      weaponId: step.weaponId,
      weaponCategory,
      damageType: step.damageType,
    });
    const isExplosive = Boolean(step.isExplosive);
    const aoeRadius = step.aoeRadiusPx || 28;
    const aoeDamage = step.aoeDamage || Math.round(step.damage * 0.65);
    state.projectiles.push({
      x: muzzleX + dirX * 4,
      y: muzzleY + dirY * 4,
      z: state.z + 6,
      vx: dirX * speed,
      vy: dirY * speed,
      vz: step.vz || 0,
      damage: step.damage,
      damageType: step.damageType,
      isPlayer: true,
      life: step.life || 1.0,
      initialLife: step.life || 1.0,
      radius: step.radius || 3.8,
      visualShape: step.visualShape || 'bolt',
      waveSpanPx: step.waveSpanPx,
      beamLengthPx: step.beamLengthPx,
      chainCount: step.chainCount,
      chainRangePx: step.chainRangePx,
      pierceRemaining: step.pierceRemaining,
      homingStrength: step.homingStrength,
      color: step.trailColor,
      trailColor: step.coreColor,
      lightRadius: isExplosive ? 28 : 20,
      projectileWeight: step.projectileWeight || 16,
      projectileSpeed: speed,
      bonusSource: step.bonusSource,
      onImpact: isExplosive
        ? (ix, iy, _iz, st) => {
            soundSystem.playExplosion();
            st.bladeTrails = st.bladeTrails || [];
            st.bladeTrails.push({
              x: ix,
              y: iy,
              z: 0,
              angle: 0,
              arcSpan: Math.PI * 2,
              radius: aoeRadius,
              style: 'shockwave',
              color: step.trailColor,
              coreColor: step.coreColor,
              life: 0.26,
              maxLife: 0.26,
            });
            for (const e of st.enemies) {
              if (e.isSubmerged || (e.type === 'town_npc' && e.npcDisposition !== 'feral')) continue;
              if (Math.hypot(e.x - ix, e.y - iy) < aoeRadius + 2) {
                e.stun = Math.max(e.stun, 0.72);
                applyDamageToLayers(
                  e.shields,
                  e.armor,
                  e.frame,
                  aoeDamage,
                  'Blast',
                  (cnt, col) => ctx.spawnParticles(e.x, e.y, e.z + 8, cnt, col, ''),
                  {
                    onFlash: (col, dur, kind) => triggerEntityFlash(e, col, dur, kind),
                    ...buildEnemyClassIIDamageOptions(e, st, ctx),
                  }
                );
              }
            }
          }
        : undefined,
    });
    soundSystem.playLaser();
    return;
  }

  // MELEE DISTINCT SWING / THRUST / CHOP / BASH / SLAM
  const isThrust = step.style === 'thrust';
  const isSlam = step.style === 'slam';
  const width = step.corridorWidthPx || (isThrust ? 12 : isSlam ? 22 : step.style === 'chop' ? 16 : 14);
  state.bladeTrails.push({
    x: state.x + (isSlam ? dirX * 4 : 0),
    y: state.y + (isSlam ? dirY * 4 : 0),
    z: state.z,
    angle: aimAngle,
    arcSpan: step.arcSpanRad,
    radius: step.reachPx,
    length: isThrust ? step.reachPx : isSlam ? 16 : undefined,
    width,
    style: step.style,
    color: step.trailColor,
    coreColor: step.isFinisher ? '#ffffff' : step.coreColor,
    life: step.isFinisher ? 0.28 : 0.21,
    maxLife: step.isFinisher ? 0.28 : 0.21,
    flipDir: step.flipDir,
    weaponId: step.weaponId,
    weaponCategory,
    damageType: step.damageType,
  });

  const hitFeel = getActionHitFeelSpec(step.style);
  let hitAny = false;
  for (const e of state.enemies) {
    if (e.isSubmerged || (e.type === 'town_npc' && e.npcDisposition !== 'feral')) continue;
    const isHit = isThrust
      ? isTargetInThrustCorridor(state.x, state.y, aimAngle, step.reachPx + 2, width, e.x, e.y)
      : isSlam
        ? isTargetInImpactZone(state.x, state.y, aimAngle, 18, width, e.x, e.y)
        : isTargetInDirectionalArc(
            state.x,
            state.y,
            aimAngle,
            step.reachPx + 4,
            Math.max(step.arcSpanRad, Math.PI * 0.78),
            e.x,
            e.y
          );
    if (!isHit) continue;
    hitAny = true;

    const kdx = e.x - state.x;
    const kdy = e.y - state.y;
    const kNorm = Math.hypot(kdx, kdy) || 1;
    const pullSign = step.displacementKind === 'hook_pull' || step.knockbackDist < 0 ? -1 : 1;
    const pushMag = step.displacementKind === 'hook_pull' ? 92 : step.isFinisher ? 86 : 48;
    e.knockbackVx = (e.knockbackVx || 0) + (kdx / kNorm) * pullSign * pushMag;
    e.knockbackVy = (e.knockbackVy || 0) + (kdy / kNorm) * pullSign * pushMag;
    e.hurt = Math.max(e.hurt || 0, step.isFinisher ? 0.24 : 0.16);
    e.stun = Math.max(e.stun || 0, step.stunSec);
    if (step.extraArmorDent > 0) {
      e.armor.durability = Math.max(0, e.armor.durability - step.extraArmorDent);
    }

    const layerOpts = {
      shieldDamageMultiplier: step.guardBreakShieldMult || 1.0,
      maxFrameDamageCap: resolveEnemyPerHitIntegrityCap(e),
      onFlash: (col: string, dur: number, kind?: string) => triggerEntityFlash(e, col, dur, kind),
      ...buildEnemyClassIIDamageOptions(e, state, ctx),
    };
    const bypassRatio = Math.max(0, Math.min(0.85, step.shieldBypassRatio || 0));
    if (bypassRatio > 0 && e.shields.capacity > 0) {
      const bypassDmg = Math.max(1, Math.round(step.damage * bypassRatio));
      const normalDmg = Math.max(0, step.damage - bypassDmg);
      if (normalDmg > 0) {
        applyDamageToLayers(e.shields, e.armor, e.frame, normalDmg, step.damageType, undefined, layerOpts);
      }
      const savedShield = e.shields.capacity;
      e.shields.capacity = 0;
      applyDamageToLayers(
        e.shields,
        e.armor,
        e.frame,
        bypassDmg,
        step.damageType,
        (cnt, col) => ctx.spawnParticles(e.x, e.y, e.z + 8, cnt, col, ''),
        layerOpts
      );
      e.shields.capacity = savedShield;
    } else {
      applyDamageToLayers(
        e.shields,
        e.armor,
        e.frame,
        step.damage,
        step.damageType,
        (cnt, col) => ctx.spawnParticles(e.x, e.y, e.z + 8, cnt, col, ''),
        layerOpts
      );
    }
    soundSystem.playHit();
  }

  if (hitAny) {
    state.hitstopTimer = Math.max(state.hitstopTimer || 0, (step.isFinisher ? 0.042 : 0.024) * hitFeel.hitstopScale);
  }
  ctx.spawnParticles(
    state.x + dirX * Math.min(20, step.reachPx * 0.55),
    state.y + dirY * Math.min(20, step.reachPx * 0.55),
    state.z + 6,
    step.isFinisher ? 8 : 5,
    step.trailColor,
    step.isFinisher && step.calloutLabel ? step.calloutLabel : ''
  );
  soundSystem.playSword();
}

/**
 * Advances all pending weight-paced follow-up hits/shots from multi-hit Action 2–5 skills.
 * Clears automatically on room transition or pilot defeat so stale swings never leak across scenes.
 */
export function updatePendingMultiHitSteps(
  state: OrionState,
  ctx: OrionCombatContext,
  dt: number
): void {
  const queue = state.pendingMultiHitSteps;
  if (!queue || queue.length === 0) return;
  if (state.frame.integrity <= 0) {
    state.pendingMultiHitSteps = [];
    return;
  }
  for (let i = queue.length - 1; i >= 0; i--) {
    const step = queue[i];
    if (step.originRoom !== state.room) {
      queue.splice(i, 1);
      continue;
    }
    step.delaySec -= dt;
    if (step.delaySec <= 0) {
      queue.splice(i, 1);
      executeMultiHitStepNow(state, ctx, step);
    }
  }
}

