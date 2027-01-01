/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { soundSystem } from '../../../../engine/core/soundSystem';
import { classifyWeaponCombatArchetype } from '../../database/equipment/weapons';
import {
  ActionDefinition,
  ActionEffectStyle,
  OrionCombatContext,
  OrionState,
  WeaponDefinition,
} from '../../types';
import { inferVfxWeaponCategory } from '../render/tacticalVfxRenderer';
import { resolvePilotWeaponHandOffset } from '../render/turbineChainRenderer';
import {
  getCombatAimVector,
  isTargetInDirectionalArc,
  isTargetInImpactZone,
  isTargetInThrustCorridor,
  resolveIndirectTargetPoint,
  solveIndirectLobFlight,
  triggerEntityFlash,
} from './combatHelpers';
import {
  applyDamageToLayers,
  buildEnemyClassIIDamageOptions,
} from './damageSystem';

/**
 * Semantic movement behavior enacted when a skill triggers.
 */
export type SkillMovementKind =
  | 'none'
  | 'lunge_dash'
  | 'aerial_vault_leap'
  | 'evasive_backstep';

/**
 * Semantic target displacement or guard-interaction behavior enacted on hit.
 */
export type SkillDisplacementKind =
  | 'standard'
  | 'hook_pull'
  | 'shield_bypass'
  | 'heavy_shove';

/**
 * Semantic payload geometry enacted by the skill.
 */
export type SkillPayloadKind =
  | 'standard'
  | 'tethered_turbine_blade'
  | 'thrown_spear_or_axe'
  | 'returning_chakram_disc'
  | 'piercing_beam_lance'
  | 'mortar_meteor_lob'
  | 'arc_chain_lightning'
  | 'rolling_wave_crest'
  | 'omnidirectional_nova_whirlwind'
  | 'multi_flurry';

/**
 * Complete resolved behavioral profile for a weapon skill (`Slots 1–4` / Actions 2–5),
 * derived from its authored name, description, weapon category, and functional type.
 */
export interface ResolvedSkillBehaviorProfile {
  movementKind: SkillMovementKind;
  displacementKind: SkillDisplacementKind;
  payloadKind: SkillPayloadKind;
  /** Visual trail / hardpoint animation style */
  visualStyle: ActionEffectStyle;
  /** Shield damage multiplier for guard-tearing hooks (`1.0` default, `2.25` on hook/wrench skills) */
  guardBreakShieldMult: number;
  /** Fraction of damage that bypasses Layer 1 Shields directly to Armor/Frame (`0` default, `0.5` on bypass skills) */
  shieldBypassRatio: number;
  /** Extra Armor durability dent applied on hit */
  extraArmorDent: number;
  /** Knockback/pull scale multiplier */
  knockbackScale: number;
  /** Number of thrown/fired projectiles for thrown spears/axes, chakrams, or mortar clusters */
  projectileCount: number;
  /** True if the skill also grants a self-shield/heat/brace support pulse */
  grantsSupportPulse: boolean;
  /** Short tactical callout label shown on activation or impact */
  calloutLabel?: string;
}

/**
 * Parses a weapon skill's authored `name`, `description`, and `WeaponDefinition` archetype
 * to produce a deterministic `ResolvedSkillBehaviorProfile` that enacts every described
 * movement, hook/pull, shield-bypass, thrown/returning projectile, beam, mortar, and zone mechanic.
 * Does not mutate `state: OrionState`.
 */
export function resolveSkillBehaviorProfile(
  weapon: WeaponDefinition | undefined,
  skill: ActionDefinition,
  slotIndex: 1 | 2 | 3 | 4
): ResolvedSkillBehaviorProfile {
  const arch = classifyWeaponCombatArchetype(weapon, weapon?.id);
  const text = `${skill.name} ${skill.description}`.toLowerCase();
  const ft = arch.functionalType.toLowerCase();
  const idLower = (weapon?.id || '').toLowerCase();

  // 1. Movement Kind: Evasive Backstep vs Aerial Vault/Leap vs Forward Lunge/Dash
  let movementKind: SkillMovementKind = 'none';
  if (
    text.includes('backstep') ||
    text.includes('hop backward') ||
    text.includes('vault clear') ||
    text.includes('peltast vault') ||
    text.includes('retreat') ||
    text.includes('backwash') ||
    text.includes('blast-jump') ||
    text.includes('recoil-hop') ||
    text.includes('ground-step') ||
    text.includes('vent step') ||
    text.includes('step out') ||
    text.includes('side-step') ||
    text.includes('pivot/slip') ||
    text.includes('slip step') ||
    text.includes('phase-shift') ||
    text.includes('cinder shroud') ||
    (slotIndex === 3 && !skill.isBlock && !arch.isMeleeOrShield)
  ) {
    movementKind = 'evasive_backstep';
  } else if (
    text.includes('vault') ||
    text.includes('leap') ||
    text.includes('sky-') ||
    text.includes('heaven-to-earth') ||
    text.includes('meteor') ||
    text.includes('downdraft') ||
    text.includes('drop') ||
    text.includes('dive')
  ) {
    movementKind = 'aerial_vault_leap';
  } else if (
    text.includes('step-in') ||
    text.includes('dash') ||
    text.includes('blink') ||
    text.includes('glide') ||
    text.includes('sprint') ||
    text.includes('charge') ||
    text.includes('battering ram') ||
    text.includes('lunge') ||
    text.includes('dart') ||
    text.includes('outrider') ||
    text.includes('cavalry wedge') ||
    text.includes('corsair') ||
    text.includes('rush') ||
    text.includes('bowl through')
  ) {
    movementKind = 'lunge_dash';
  }

  // 2. Displacement & Guard Interaction: Hook/Pull vs Shield Bypass vs Heavy Shove
  let displacementKind: SkillDisplacementKind = 'standard';
  let guardBreakShieldMult = 1.0;
  let shieldBypassRatio = arch.hasShieldBypassEdge ? 0.25 : 0;
  let extraArmorDent = slotIndex === 4 ? 4 : slotIndex === 2 ? 3 : 2;
  let knockbackScale = 1.0;

  if (
    text.includes('hook pull') ||
    text.includes('reel-pull') ||
    text.includes('guard-ripper') ||
    text.includes('fluke disarm') ||
    text.includes('beard-hook') ||
    text.includes('shield-splitter') ||
    text.includes('2.25×') ||
    text.includes('2.25x') ||
    text.includes('yank') ||
    text.includes('hook') ||
    text.includes('snag') ||
    text.includes('wrench') ||
    text.includes('drag') ||
    text.includes('pull') ||
    text.includes('shield-tear') ||
    text.includes('implosion') ||
    text.includes('undertow') ||
    text.includes('disarm') ||
    text.includes('trap an incoming') ||
    text.includes('expose their')
  ) {
    displacementKind = 'hook_pull';
    guardBreakShieldMult = 2.25;
    extraArmorDent += 2;
    knockbackScale = 0.85;
  } else if (
    text.includes('bypass') ||
    text.includes('55%') ||
    text.includes('shield-skirt') ||
    text.includes('blind-arc') ||
    text.includes('twin-moon') ||
    text.includes('beak hook-chop') ||
    text.includes('wave-edge bind') ||
    text.includes('clip-point') ||
    text.includes('around shield') ||
    text.includes('around frontal') ||
    text.includes('behind the target') ||
    text.includes('over the top edge') ||
    text.includes('over-the-shield') ||
    text.includes('ignore frontal') ||
    text.includes('kidney-hook') ||
    text.includes('throat slice') ||
    ft === 'shotel'
  ) {
    displacementKind = 'shield_bypass';
    shieldBypassRatio = 0.55;
    extraArmorDent += 2;
  } else if (
    text.includes('shove') ||
    text.includes('push back') ||
    text.includes('knock back') ||
    text.includes('knocks rushing') ||
    text.includes('battering ram') ||
    text.includes('wall press') ||
    text.includes('counter-slam') ||
    text.includes('shockwave') ||
    text.includes('thumper') ||
    text.includes('crushes enemy poise')
  ) {
    displacementKind = 'heavy_shove';
    guardBreakShieldMult = 1.5;
    extraArmorDent += 3;
    knockbackScale = 1.65;
  }

  // 3. Payload Kind: Tethered Turbine Blade vs Thrown Spear/Axe vs Returning Disc vs Piercing Beam vs Arc Lightning vs Wave Crest vs Mortar Lob vs 360 Whirlwind vs Multi-Flurry
  let payloadKind: SkillPayloadKind = 'standard';
  let projectileCount = skill.ammoCount || 1;

  const isTetheredTurbineSkill =
    (idLower === 's2_turbine_khopesh' && (slotIndex === 1 || slotIndex === 2)) ||
    (idLower === 's9_turbine_odachi' && (slotIndex === 1 || slotIndex === 4)) ||
    text.includes('chain-whip lash') ||
    text.includes('turbine reel-pull') ||
    text.includes('orbiting spool sweep') ||
    text.includes('tethered great-throw');

  if (isTetheredTurbineSkill) {
    payloadKind = 'tethered_turbine_blade';
    projectileCount = 1;
    if (text.includes('reel-pull') || (idLower === 's2_turbine_khopesh' && slotIndex === 2)) {
      displacementKind = 'hook_pull';
      guardBreakShieldMult = 2.25;
      extraArmorDent += 2;
      knockbackScale = 0.85;
    }
  } else if (
    arch.isMeleeOrShield &&
    (text.includes('hurl') ||
      text.includes('amentum') ||
      text.includes('sky-spear') ||
      text.includes('throwing') ||
      text.includes('bend pin') ||
      (ft === 'javelin' && (slotIndex === 1 || slotIndex === 2 || slotIndex === 4)) ||
      (ft === 'tomahawk' && text.includes('throw')))
  ) {
    payloadKind = 'thrown_spear_or_axe';
    projectileCount = text.includes('three') || text.includes('volley') ? 3 : 1;
  } else if (
    text.includes('boomerang') ||
    text.includes('chakram') ||
    text.includes('returning') ||
    text.includes('gyro') ||
    ((ft === 'disc' || ft === 'corona' || ft === 'rhom') &&
      (text.includes('throw') || text.includes('hurl') || text.includes('sling') || slotIndex === 4))
  ) {
    payloadKind = 'returning_chakram_disc';
    projectileCount = slotIndex === 4 ? 2 : 1;
  } else if (
    text.includes('beam') ||
    text.includes('ray') ||
    text.includes('focal lens') ||
    text.includes('thermal bore') ||
    text.includes('overburn') ||
    text.includes('star-fire') ||
    text.includes('syzygy') ||
    text.includes('quasar') ||
    text.includes('moonlight crescent') ||
    text.includes('vacuum wave') ||
    text.includes('pierce multiple targets in a line') ||
    ft === 'beam caster' ||
    ft === 'stellar caster' ||
    idLower.includes('arclight') ||
    idLower.includes('prism') ||
    idLower.includes('radiant_projector')
  ) {
    payloadKind = 'piercing_beam_lance';
    projectileCount = slotIndex === 4 ? 2 : 1;
  } else if (
    ft === 'arc caster' ||
    idLower.includes('sparkstrike') ||
    text.includes('chain-lightning') ||
    text.includes('chain-spark') ||
    text.includes('forked') ||
    text.includes('thunderclap') ||
    text.includes('arcs secondary lightning') ||
    text.includes('jumps between')
  ) {
    payloadKind = 'arc_chain_lightning';
    projectileCount = slotIndex === 4 ? 2 : 1;
  } else if (
    !arch.isMeleeOrShield &&
    (ft === 'wave caster' ||
      idLower.includes('wave_caster') ||
      idLower.includes('absolution') ||
      text.includes('tidal') ||
      text.includes('tsunami') ||
      text.includes('rip-current') ||
      text.includes('wave crest') ||
      text.includes('cleansing wave'))
  ) {
    payloadKind = 'rolling_wave_crest';
    projectileCount = 1;
  } else if (
    text.includes('bolide') ||
    text.includes('chondrite') ||
    text.includes('cluster') ||
    text.includes('downdraft') ||
    text.includes('extinction fall') ||
    text.includes('mortar') ||
    text.includes('howitzer') ||
    text.includes('thermobaric') ||
    text.includes('lob ') ||
    text.includes('craters') ||
    text.includes('orbital')
  ) {
    payloadKind = 'mortar_meteor_lob';
    projectileCount =
      text.includes('three') || text.includes('cluster') || slotIndex === 4 ? 3 : 1;
  } else if (
    text.includes('full-rotation') ||
    text.includes('horizon-severing') ||
    text.includes('omnidirectional') ||
    text.includes('cataclysmic nova') ||
    text.includes('ring expansion') ||
    text.includes('fortress shockwave') ||
    text.includes('wide radius') ||
    text.includes('all nearby') ||
    text.includes('surrounding')
  ) {
    payloadKind = 'omnidirectional_nova_whirlwind';
  } else if (
    text.includes('five-petal') ||
    text.includes('four-stroke') ||
    text.includes('crescent gale') ||
    text.includes('double-tap') ||
    text.includes('twin diagonal') ||
    text.includes('strikes twice') ||
    text.includes('flurry') ||
    text.includes('2-hit') ||
    text.includes('triple-stab') ||
    /\(\d+\s*\+\s*\d+/.test(text)
  ) {
    payloadKind = 'multi_flurry';
    const splitMatch = text.match(/\((\d+(?:\s*\+\s*\d+)+)/);
    if (splitMatch) {
      projectileCount = Math.max(2, splitMatch[1].split('+').length);
    }
  }

  // 4. Support / Defensive Self-Buff Pulse
  const grantsSupportPulse = Boolean(
    text.includes('riposte stance') ||
      text.includes('pressure shunt') ||
      text.includes('buffer') ||
      text.includes('clear heat') ||
      text.includes('clearing heat') ||
      text.includes('sanctuary') ||
      text.includes('aegis') ||
      text.includes('coronal mass') ||
      movementKind === 'evasive_backstep'
  );

  // 5. Visual Trail & Hardpoint Style
  let visualStyle: ActionEffectStyle = 'slash';
  if (
    payloadKind === 'omnidirectional_nova_whirlwind' ||
    text.includes('whirl') ||
    text.includes('tempest') ||
    text.includes('spin') ||
    text.includes('full-rotation')
  ) {
    visualStyle = arch.isMelee ? 'whirlwind' : 'shockwave';
  } else if (
    payloadKind === 'mortar_meteor_lob' ||
    displacementKind === 'heavy_shove' ||
    text.includes('slam') ||
    text.includes('guillotine') ||
    text.includes('crush') ||
    text.includes('downdraft')
  ) {
    visualStyle = arch.isShield && !text.includes('slam') ? 'bash' : 'slam';
  } else if (payloadKind === 'piercing_beam_lance') {
    visualStyle = 'thrust';
  } else if (payloadKind === 'arc_chain_lightning') {
    visualStyle = 'claw_bite';
  } else if (payloadKind === 'rolling_wave_crest') {
    visualStyle = 'slash';
  } else if (displacementKind === 'hook_pull') {
    visualStyle = 'chop';
  } else if (
    text.includes('thrust') ||
    text.includes('impale') ||
    text.includes('stab') ||
    text.includes('skewer') ||
    text.includes('peck') ||
    text.includes('lunge')
  ) {
    visualStyle = 'thrust';
  } else if (text.includes('bash') || text.includes('ram') || text.includes('shove')) {
    visualStyle = 'bash';
  } else if (text.includes('chop') || text.includes('hew') || text.includes('split')) {
    visualStyle = slotIndex === 4 && text.includes('split') ? 'slam' : 'chop';
  } else if (text.includes('slash') || text.includes('sweep') || text.includes('cleave')) {
    visualStyle = 'slash';
  } else if (arch.isSpearOrPolearm) {
    visualStyle = 'thrust';
  } else if (arch.isShield) {
    visualStyle = 'bash';
  } else if (arch.isImpactOrAxe) {
    visualStyle = slotIndex === 4 ? 'slam' : 'chop';
  } else if (!arch.isMeleeOrShield) {
    visualStyle = 'volley';
  }

  const calloutLabel =
    payloadKind === 'tethered_turbine_blade'
      ? displacementKind === 'hook_pull'
        ? 'REEL-PULL!'
        : text.includes('orbit')
          ? 'CHAIN ORBIT!'
          : 'CHAIN-THROW!'
      : displacementKind === 'hook_pull'
        ? 'HOOK & WRENCH!'
        : displacementKind === 'shield_bypass'
          ? 'GUARD BYPASS!'
          : displacementKind === 'heavy_shove'
            ? 'BULWARK SHOVE!'
            : movementKind === 'evasive_backstep'
              ? 'EVASIVE STEP!'
              : movementKind === 'aerial_vault_leap'
                ? 'VAULT STRIKE!'
                : movementKind === 'lunge_dash'
                  ? 'LUNGE!'
                  : payloadKind === 'piercing_beam_lance'
                    ? 'PIERCING LANCE!'
                    : payloadKind === 'arc_chain_lightning'
                      ? 'ARC CHAIN!'
                      : payloadKind === 'rolling_wave_crest'
                        ? 'TIDAL CREST!'
                        : payloadKind === 'returning_chakram_disc'
                          ? 'GYRO RETURN!'
                          : payloadKind === 'thrown_spear_or_axe'
                            ? 'BALLISTIC HURL!'
                            : undefined;

  return {
    movementKind,
    displacementKind,
    payloadKind,
    visualStyle,
    guardBreakShieldMult,
    shieldBypassRatio,
    extraArmorDent,
    knockbackScale,
    projectileCount,
    grantsSupportPulse,
    calloutLabel,
  };
}

/**
 * Applies the skill's movement impulse (`lunge_dash`, `aerial_vault_leap`, or `evasive_backstep`)
 * and optional support pulse (`grantsSupportPulse`) when the skill payload executes.
 * Mutates `state: OrionState`.
 */
export function applySkillMovementAndSupportImpulse(
  state: OrionState,
  ctx: OrionCombatContext,
  profile: ResolvedSkillBehaviorProfile,
  aimDx: number,
  aimDy: number,
  trailColor: string
): void {
  if (profile.movementKind === 'lunge_dash') {
    const lungeSpeed = 118;
    state.vx = aimDx * lungeSpeed;
    state.vy = aimDy * lungeSpeed;
    state.knockbackVx = (state.knockbackVx || 0) + aimDx * 42;
    state.knockbackVy = (state.knockbackVy || 0) + aimDy * 42;
    ctx.spawnParticles(state.x, state.y, state.z + 6, 6, trailColor, profile.calloutLabel || '');
  } else if (profile.movementKind === 'aerial_vault_leap') {
    const leapSpeed = 96;
    state.vx = aimDx * leapSpeed;
    state.vy = aimDy * leapSpeed;
    state.z = Math.max(state.z, 6);
    state.vz = Math.max(state.vz || 0, 38);
    ctx.spawnParticles(state.x, state.y, state.z + 8, 8, trailColor, profile.calloutLabel || '');
  } else if (profile.movementKind === 'evasive_backstep') {
    const backstepSpeed = 112;
    state.vx = -aimDx * backstepSpeed;
    state.vy = -aimDy * backstepSpeed;
    state.knockbackVx = (state.knockbackVx || 0) - aimDx * 38;
    state.knockbackVy = (state.knockbackVy || 0) - aimDy * 38;
    state.z = Math.max(state.z, 4);
    state.vz = Math.max(state.vz || 0, 22);
    state.blockTimer = Math.max(state.blockTimer || 0, 0.28);
    ctx.spawnParticles(state.x, state.y, state.z + 6, 6, '#38bdf8', profile.calloutLabel || '');
  }

  if (profile.grantsSupportPulse) {
    state.heat = Math.max(0, state.heat - 9);
    state.shields.overloaded = false;
    state.shields.capacity = Math.min(
      state.shields.maxCapacity,
      state.shields.capacity + 14
    );
    state.blockTimer = Math.max(state.blockTimer || 0, 0.45);
  }
}

/**
 * Executes specialized description-driven payloads (`thrown_spear_or_axe`, `returning_chakram_disc`,
 * `piercing_beam_lance`, `arc_chain_lightning`, `rolling_wave_crest`, `mortar_meteor_lob`) so skills
 * that promise ballistic throws, returning discs, piercing line beams, chaining lightning arcs,
 * wide horizontal waves, or high-angle mortar craters enact those exact mechanics on the battlefield.
 * Returns `true` if a specialized ranged/hybrid payload was fully handled, or `false` to continue with
 * standard melee/ranged execution enhanced by `profile`.
 */
export function executeSpecializedSkillPayload(
  state: OrionState,
  ctx: OrionCombatContext,
  weapon: WeaponDefinition | undefined,
  skill: ActionDefinition,
  profile: ResolvedSkillBehaviorProfile,
  skillDamage: number,
  trailColor: string,
  coreColor: string
): boolean {
  const aim = getCombatAimVector(state);
  const aimAngle = Math.atan2(aim.dy, aim.dx);
  state.bladeTrails = state.bladeTrails || [];
  const arch = classifyWeaponCombatArchetype(weapon, weapon?.id);
  const ft = arch.functionalType.toLowerCase();
  const wIdLower = (weapon?.id || '').toLowerCase();

  // 0a. SIGNATURE BEHAVIORS: 6 NEW MAGITECH CASTERS
  if (wIdLower === 'arc950_starfall') {
    state.delayedOrbitalStrikes = state.delayedOrbitalStrikes || [];
    const sol = resolveIndirectTargetPoint(state, {
      maxRange: 162,
      minRange: 18,
      fallbackDist: 92,
      leadTimeSec: 0.52,
    });
    const tx = sol.x;
    const ty = sol.y;
    const rMult = sol.tracking.blastRadiusMult;
    const trackSpd = sol.tracking.orbitalTrackingSpeedPx;
    if (skill.slot === 1) {
      // A2: Falling Star — single vertical meteor with DUR shred
      state.delayedOrbitalStrikes.push({
        id: `orb_a2_${Date.now()}`,
        x: tx,
        y: ty,
        radiusPx: Math.round(34 * rMult),
        delayRemainingSec: 0.55,
        maxDelaySec: 0.55,
        damage: skillDamage,
        damageType: 'Blast',
        color: '#fde047',
        isPlayer: true,
        kind: 'falling_star',
        durShredMult: 1.45,
        targetEntityId: sol.targetId,
        trackSpeedPx: trackSpd,
      });
    } else if (skill.slot === 2) {
      // A3: Twin-Comet Bracket — 2 staggered drop zones bracketing the target
      const perpX = -sol.dirY;
      const perpY = sol.dirX;
      for (let k = 0; k < 2; k++) {
        const s = k === 0 ? -1 : 1;
        state.delayedOrbitalStrikes.push({
          id: `orb_a3_${Date.now()}_${k}`,
          x: tx + perpX * s * 22,
          y: ty + perpY * s * 22,
          radiusPx: Math.round(32 * rMult),
          delayRemainingSec: 0.45 + k * 0.25,
          maxDelaySec: 0.45 + k * 0.25,
          damage: Math.max(12, Math.round(skillDamage * 0.6)),
          damageType: 'Blast',
          color: '#facc15',
          isPlayer: true,
          kind: 'twin_comet',
          durShredMult: 1.25,
          targetEntityId: sol.targetId,
          trackSpeedPx: trackSpd * 0.75,
        });
      }
    } else if (skill.slot === 3) {
      // A4: Flare-Step — recoil back-slide dropping warning ring at departure point
      state.delayedOrbitalStrikes.push({
        id: `orb_a4_${Date.now()}`,
        x: state.x,
        y: state.y,
        radiusPx: Math.round(34 * rMult),
        delayRemainingSec: 0.5,
        maxDelaySec: 0.5,
        damage: skillDamage,
        damageType: 'Blast',
        color: '#fde047',
        isPlayer: true,
        kind: 'falling_star',
        durShredMult: 1.2,
      });
      state.knockbackVx = (state.knockbackVx || 0) - sol.dirX * 115;
      state.knockbackVy = (state.knockbackVy || 0) - sol.dirY * 115;
    } else if (skill.slot === 4) {
      // A5: Meteor Shower — 5 delayed heavy meteors centered on the resolved target
      for (let k = 0; k < 5; k++) {
        const spreadAng = (k / 5) * Math.PI * 2 + Math.atan2(sol.dirY, sol.dirX);
        const radOff = k === 0 ? 0 : 28;
        state.delayedOrbitalStrikes.push({
          id: `orb_a5_${Date.now()}_${k}`,
          x: tx + Math.cos(spreadAng) * radOff,
          y: ty + Math.sin(spreadAng) * radOff,
          radiusPx: Math.round(36 * rMult),
          delayRemainingSec: 0.45 + k * 0.2,
          maxDelaySec: 0.45 + k * 0.2,
          damage: Math.max(14, Math.round(skillDamage * 0.48)),
          damageType: 'Blast',
          color: '#fef08a',
          isPlayer: true,
          kind: 'meteor_shower',
          durShredMult: 1.35,
          targetEntityId: k === 0 ? sol.targetId : undefined,
          trackSpeedPx: k === 0 ? trackSpd : 0,
        });
      }
    }
    state.bladeTrails.push({
      x: state.x,
      y: state.y,
      z: state.z + 6,
      angle: Math.atan2(sol.dirY, sol.dirX),
      arcSpan: Math.PI * 0.12,
      radius: sol.dist,
      style: 'thrust',
      color: '#fde047',
      coreColor: '#ffffff',
      life: 0.22,
      maxLife: 0.22,
      weaponId: weapon?.id,
      damageType: 'Beam',
    });
    ctx.spawnParticles(tx, ty, 6, 6, '#fde047', profile.calloutLabel || 'STARFALL!');
    soundSystem.playLaser();
    return true;
  }

  if (wIdLower === 'cl850_tempest') {
    state.activeHazardZones = state.activeHazardZones || [];
    const sol = resolveIndirectTargetPoint(state, {
      maxRange: 156,
      minRange: 18,
      fallbackDist: 82,
      leadTimeSec: 0.22,
    });
    const tx = sol.x;
    const ty = sol.y;
    const rMult = sol.tracking.blastRadiusMult;
    const seekSpd = sol.tracking.stormSeekSpeedPx;
    if (skill.slot === 1) {
      // A2: Squall Seed (~4.0s slow/DoT ring spawned directly on target)
      state.activeHazardZones.push({
        id: `hz_sq_${Date.now()}`,
        kind: 'tempest_storm',
        x: tx,
        y: ty,
        radiusPx: Math.round(34 * rMult),
        remainingSec: 4.0,
        maxDurationSec: 4.0,
        damagePerTick: Math.max(4, Math.round(skillDamage * 0.2)),
        tickIntervalSec: 0.45,
        tickTimer: 0.12,
        slowMult: 0.72,
        seekSpeedPx: seekSpd,
        color: '#818cf8',
        isPlayer: true,
        damageType: 'Pulse',
      });
    } else if (skill.slot === 2) {
      // A3: Stormfront Line (2 pods bridging across target path, drifting forward)
      const perpX = -sol.dirY;
      const perpY = sol.dirX;
      const wallDist = Math.max(24, Math.min(sol.dist * 0.75, sol.dist - 12));
      for (let k = 0; k < 2; k++) {
        const s = k === 0 ? -1 : 1;
        state.activeHazardZones.push({
          id: `hz_wl_${Date.now()}_${k}`,
          kind: 'tempest_wall',
          x: state.x + sol.dirX * wallDist + perpX * s * 20,
          y: state.y + sol.dirY * wallDist + perpY * s * 20,
          vx: sol.dirX * 26,
          vy: sol.dirY * 26,
          radiusPx: Math.round(28 * rMult),
          remainingSec: 3.6,
          maxDurationSec: 3.6,
          damagePerTick: Math.max(5, Math.round(skillDamage * 0.24)),
          tickIntervalSec: 0.4,
          tickTimer: 0.1,
          slowMult: 0.75,
          seekSpeedPx: seekSpd * 0.65,
          color: '#6366f1',
          isPlayer: true,
          damageType: 'Pulse',
        });
      }
    } else if (skill.slot === 3) {
      // A4: Updraft Disengage — hop + static veil
      state.activeHazardZones.push({
        id: `hz_veil_${Date.now()}`,
        kind: 'tempest_storm',
        x: state.x,
        y: state.y,
        radiusPx: Math.round(32 * rMult),
        remainingSec: 2.8,
        maxDurationSec: 2.8,
        damagePerTick: Math.max(5, Math.round(skillDamage * 0.22)),
        tickIntervalSec: 0.4,
        tickTimer: 0.08,
        slowMult: 0.68,
        seekSpeedPx: seekSpd * 0.5,
        color: '#a5b4fc',
        isPlayer: true,
        damageType: 'Pulse',
      });
      state.knockbackVx = (state.knockbackVx || 0) - sol.dirX * 110;
      state.knockbackVy = (state.knockbackVy || 0) - sol.dirY * 110;
      state.vz = Math.max(state.vz || 0, 20);
    } else if (skill.slot === 4) {
      // A5: Eye of the Tempest (~6.0s large lingering AoE storm centered on target with inward pull)
      state.activeHazardZones.push({
        id: `hz_eye_${Date.now()}`,
        kind: 'tempest_storm',
        x: tx,
        y: ty,
        radiusPx: Math.round(50 * rMult),
        remainingSec: 6.0,
        maxDurationSec: 6.0,
        damagePerTick: Math.max(6, Math.round(skillDamage * 0.22)),
        tickIntervalSec: 0.42,
        tickTimer: 0.1,
        slowMult: 0.64,
        pullStrengthPx: 48,
        seekSpeedPx: seekSpd * 0.8,
        color: '#818cf8',
        isPlayer: true,
        damageType: 'Pulse',
      });
    }
    state.bladeTrails.push({
      x: tx,
      y: ty,
      z: 0,
      angle: 0,
      arcSpan: Math.PI * 2,
      radius: Math.round((skill.slot === 4 ? 50 : 32) * rMult),
      style: 'shockwave',
      color: '#818cf8',
      coreColor: '#e0e7ff',
      life: 0.3,
      maxLife: 0.3,
      weaponId: weapon?.id,
      damageType: 'Pulse',
    });
    ctx.spawnParticles(tx, ty, 10, 8, '#818cf8', profile.calloutLabel || 'TEMPEST!');
    soundSystem.playLaser();
    return true;
  }

  if (wIdLower === 'm520_siege_mortar' && (skill.slot === 2 || skill.slot === 4)) {
    // A3 Airburst Cluster & A5 3-shell creeping artillery barrage centered on the resolved target
    const baseSol = resolveIndirectTargetPoint(state, {
      maxRange: 158,
      minRange: 18,
      fallbackDist: 92,
      projectileSpeedPx: 112,
    });
    const rMult = baseSol.tracking.blastRadiusMult;
    const count = skill.slot === 4 ? 3 : 1;
    for (let k = 0; k < count; k++) {
      const distOffset = skill.slot === 4 ? (k - 1) * 24 : 0;
      const shellDist = Math.max(18, Math.min(162, baseSol.dist + distOffset));
      const lob = solveIndirectLobFlight(
        shellDist,
        112 * baseSol.tracking.indirectSpeedMult,
        state.z + 10
      );
      const blastRad = Math.round(34 * rMult);
      state.projectiles.push({
        x: state.x + baseSol.dirX * 10,
        y: state.y + baseSol.dirY * 10,
        z: lob.lobStartZ,
        vx: baseSol.dirX * lob.speedPx,
        vy: baseSol.dirY * lob.speedPx,
        vz: 0,
        isIndirectLob: true,
        lobStartZ: lob.lobStartZ,
        lobArcHeight: lob.lobArcHeight + k * 2,
        targetEntityId: baseSol.targetId,
        homingStrength: baseSol.tracking.homingStrengthBonus,
        damage: skill.slot === 4 ? Math.max(16, Math.round(skillDamage * 0.45)) : skillDamage,
        damageType: 'Blast',
        isPlayer: true,
        life: lob.flightTimeSec,
        initialLife: lob.flightTimeSec,
        radius: 6.0,
        visualShape: 'bolide',
        airburstSubCount: skill.slot === 2 ? 3 : 2,
        color: '#f97316',
        trailColor: '#fef08a',
        lightRadius: 30,
        projectileWeight: 26,
        projectileSpeed: lob.speedPx,
        onImpact: (ix, iy, iz, st) => {
          soundSystem.playExplosion();
          st.bladeTrails = st.bladeTrails || [];
          st.bladeTrails.push({
            x: ix,
            y: iy,
            z: Math.max(0, iz),
            angle: 0,
            arcSpan: Math.PI * 2,
            radius: blastRad,
            style: 'shockwave',
            color: '#f97316',
            coreColor: '#fef08a',
            life: 0.28,
            maxLife: 0.28,
          });
          for (const e of st.enemies) {
            if (e.isSubmerged || (e.type === 'town_npc' && e.npcDisposition !== 'feral')) continue;
            if (Math.hypot(e.x - ix, e.y - iy) <= blastRad + 2) {
              applyDamageToLayers(
                e.shields,
                e.armor,
                e.frame,
                Math.max(10, Math.round(skillDamage * 0.42)),
                'Blast',
                (cnt, col) => ctx.spawnParticles(e.x, e.y, e.z + 8, cnt, col, ''),
                {
                  durShredMultiplier: 1.35,
                  ...buildEnemyClassIIDamageOptions(e, st, ctx),
                }
              );
            }
          }
        },
      });
    }
    ctx.spawnParticles(
      state.x + baseSol.dirX * 12,
      state.y + baseSol.dirY * 12,
      state.z + 10,
      8,
      '#f97316',
      profile.calloutLabel || 'SIEGE SALVO!'
    );
    soundSystem.playExplosion();
    return true;
  }

  if (wIdLower === 'arc900_nova_howitzer') {
    if (skill.slot === 3) {
      // A4: Phase-Nova Vent — stationary 360° radial pulse venting -12 Heat
      state.heat = Math.max(0, state.heat - 12);
      state.bladeTrails.push({
        x: state.x,
        y: state.y,
        z: state.z + 4,
        angle: 0,
        arcSpan: Math.PI * 2,
        radius: 54,
        style: 'shockwave',
        color: '#c084fc',
        coreColor: '#f5d0fe',
        life: 0.3,
        maxLife: 0.3,
      });
      for (const e of state.enemies) {
        if (e.isSubmerged || (e.type === 'town_npc' && e.npcDisposition !== 'feral')) continue;
        const d = Math.hypot(e.x - state.x, e.y - state.y);
        if (d <= 56) {
          applyDamageToLayers(
            e.shields,
            e.armor,
            e.frame,
            skillDamage,
            'Wave',
            (cnt, col) => ctx.spawnParticles(e.x, e.y, e.z + 8, cnt, col, ''),
            buildEnemyClassIIDamageOptions(e, state, ctx)
          );
          const nx = (e.x - state.x) / (d || 1);
          const ny = (e.y - state.y) / (d || 1);
          e.knockbackVx = (e.knockbackVx || 0) + nx * 90;
          e.knockbackVy = (e.knockbackVy || 0) + ny * 90;
        }
      }
      ctx.spawnParticles(state.x, state.y, state.z + 8, 10, '#c084fc', 'VENT -12 HEAT');
      soundSystem.playExplosion();
      return true;
    }
    const baseOrbSpeed = skill.slot === 4 ? 72 : 84;
    const sol = resolveIndirectTargetPoint(state, {
      maxRange: 152,
      minRange: 18,
      fallbackDist: 86,
      projectileSpeedPx: baseOrbSpeed,
    });
    const orbSpeed = baseOrbSpeed * sol.tracking.indirectSpeedMult;
    const orbLife = Math.max(0.35, Math.min(1.28, sol.dist / orbSpeed));
    const blastRad = Math.round((skill.slot === 4 ? 54 : 42) * sol.tracking.blastRadiusMult);
    state.projectiles.push({
      x: state.x + sol.dirX * 12,
      y: state.y + sol.dirY * 12,
      z: state.z + 8,
      vx: sol.dirX * orbSpeed,
      vy: sol.dirY * orbSpeed,
      vz: 0,
      targetEntityId: sol.targetId,
      homingStrength: sol.tracking.homingStrengthBonus,
      damage: skillDamage,
      damageType: 'Wave',
      isPlayer: true,
      life: orbLife,
      initialLife: orbLife,
      radius: skill.slot === 4 ? 8.6 : 7.4,
      visualShape: 'nova_orb',
      implosionPullRadiusPx: skill.slot === 4 ? 88 : 68,
      implosionPullStrengthPx: skill.slot === 4 ? 90 : 72,
      color: '#c084fc',
      trailColor: '#f5d0fe',
      lightRadius: 34,
      projectileWeight: 26,
      projectileSpeed: orbSpeed,
      onImpact: (ix, iy, _iz, st) => {
        soundSystem.playExplosion();
        st.bladeTrails = st.bladeTrails || [];
        st.bladeTrails.push({
          x: ix,
          y: iy,
          z: 0,
          angle: 0,
          arcSpan: Math.PI * 2,
          radius: blastRad,
          innerRadius: 6,
          style: 'shockwave',
          color: '#c084fc',
          coreColor: '#ffffff',
          life: 0.34,
          maxLife: 0.34,
        });
        for (const e of st.enemies) {
          if (e.isSubmerged || (e.type === 'town_npc' && e.npcDisposition !== 'feral')) continue;
          if (Math.hypot(e.x - ix, e.y - iy) <= blastRad + 4) {
            e.stun = Math.max(e.stun || 0, 0.55);
            applyDamageToLayers(
              e.shields,
              e.armor,
              e.frame,
              Math.max(12, Math.round(skillDamage * 0.72)),
              'Wave',
              (cnt, col) => ctx.spawnParticles(e.x, e.y, e.z + 8, cnt, col, ''),
              {
                durShredMultiplier: 1.25,
                ...buildEnemyClassIIDamageOptions(e, st, ctx),
              }
            );
          }
        }
      },
    });
    soundSystem.playLaser();
    return true;
  }

  if (wIdLower === 'vx700_ghost_rail' && (skill.slot === 1 || skill.slot === 2 || skill.slot === 4)) {
    const speed = 265;
    state.projectiles.push({
      x: state.x + aim.dx * 10,
      y: state.y + aim.dy * 10,
      z: state.z + 6,
      vx: aim.dx * speed,
      vy: aim.dy * speed,
      vz: 0,
      damage: skillDamage,
      damageType: 'Beam',
      isPlayer: true,
      life: 0.85,
      initialLife: 0.85,
      radius: skill.slot === 4 ? 3.8 : 3.0,
      visualShape: 'beam',
      beamLengthPx: skill.slot === 4 ? 54 : 45,
      pierceRemaining: skill.slot === 4 ? 4 : 2,
      isPhaseRail: true,
      color: '#67e8f9',
      trailColor: '#ecfeff',
      lightRadius: 24,
      projectileWeight: 14,
      projectileSpeed: speed,
    });
    soundSystem.playLaser();
    return true;
  }

  if (wIdLower === 'sr910_longshot' && (skill.slot === 1 || skill.slot === 2 || skill.slot === 4)) {
    const speed = 290;
    if (skill.slot === 1) {
      state.opticMarkTimer = Math.max(state.opticMarkTimer || 0, 4.0);
    }
    state.projectiles.push({
      x: state.x + aim.dx * 10,
      y: state.y + aim.dy * 10,
      z: state.z + 6,
      vx: aim.dx * speed,
      vy: aim.dy * speed,
      vz: 0,
      damage: skillDamage,
      damageType: 'Pierce',
      isPlayer: true,
      life: 0.9,
      initialLife: 0.9,
      radius: 3.6,
      visualShape: 'bolt',
      pierceRemaining: skill.slot === 4 ? 4 : 2,
      isAntiMaterielRail: true,
      color: '#f8fafc',
      trailColor: '#38bdf8',
      lightRadius: 26,
      projectileWeight: 26,
      projectileSpeed: speed,
    });
    soundSystem.playLaser();
    return true;
  }

  // 0. TETHERED TURBINE BLADE (S-2 Turbine Khopesh A2/A3 & S-9 Turbine Odachi A2/A5)
  // Launches a spinning chained blade connected to the pilot by a persistent visible tether line
  // that returns cleanly after hitting its apex (and reels hooked enemies inward on Turbine Reel-Pull).
  if (profile.payloadKind === 'tethered_turbine_blade') {
    const idLower = (weapon?.id || '').toLowerCase();
    const isGreatBlade = idLower === 's9_turbine_odachi' || arch.isGreatsword;
    const isOrbit = skill.name.toLowerCase().includes('orbit');
    const isReelPull = profile.displacementKind === 'hook_pull';
    const maxRangePx = isGreatBlade
      ? skill.slot === 4
        ? 104
        : 68
      : 76;
    const speed = isGreatBlade ? (skill.slot === 4 ? 172 : 148) : 168;
    const curveSign = (state.activeSwingFlip ? -1 : 1) * (isOrbit ? 1 : -1);
    const launchAng = isOrbit ? aimAngle - 0.72 * curveSign : aimAngle - 0.34 * curveSign;
    const angularVel = isOrbit
      ? 3.35 * curveSign
      : isGreatBlade
        ? 1.95 * curveSign
        : 1.55 * curveSign;
    const handOff = resolvePilotWeaponHandOffset(state);
    const originX = state.x + handOff.dx;
    const originY = state.y + handOff.dy;
    const spawnX = originX + Math.cos(launchAng) * 8;
    const spawnY = originY + Math.sin(launchAng) * 8;

    state.bladeTrails.push({
      x: state.x,
      y: state.y,
      z: state.z,
      angle: aimAngle,
      arcSpan: isOrbit ? Math.PI * 1.15 : Math.PI * 0.65,
      radius: isGreatBlade ? 34 : 24,
      style: isOrbit ? 'whirlwind' : 'slash',
      color: trailColor,
      coreColor,
      life: 0.28,
      maxLife: 0.28,
      weaponId: weapon?.id,
      weaponCategory: inferVfxWeaponCategory({
        weaponId: weapon?.id,
        trailStyle: isOrbit ? 'whirlwind' : 'slash',
        damageType: skill.damageType,
      }),
      damageType: skill.damageType,
    });

    state.projectiles.push({
      x: spawnX,
      y: spawnY,
      z: state.z + 6,
      vx: Math.cos(launchAng) * speed,
      vy: Math.sin(launchAng) * speed,
      vz: 0,
      damage: Math.max(12, Math.round(skillDamage * 0.72)),
      damageType: skill.damageType,
      isPlayer: true,
      life: 2.2,
      initialLife: 2.2,
      radius: isGreatBlade ? 7.2 : 5.6,
      visualShape: 'chakram',
      pierceRemaining: 8,
      color: trailColor,
      trailColor: coreColor,
      lightRadius: 28,
      projectileWeight: isGreatBlade ? 24 : 18,
      projectileSpeed: speed,
      linkOriginX: originX,
      linkOriginY: originY,
      isTetheredBlade: true,
      tetherReturnPhase: 'outbound',
      tetherMaxRangePx: maxRangePx,
      tetherShieldStripMult: isReelPull ? 2.25 : undefined,
      tetherHookPull: isReelPull,
      tetherElapsedSec: 0,
      tetherCurveSign: curveSign,
      tetherAngularVel: angularVel,
      tetherLastSampleX: spawnX,
      tetherLastSampleY: spawnY,
      tetherTrailPoints: [
        { x: originX, y: originY, z: state.z + 6 },
        { x: spawnX, y: spawnY, z: state.z + 6 },
      ],
    });

    ctx.spawnParticles(
      state.x + aim.dx * 14,
      state.y + aim.dy * 14,
      state.z + 8,
      8,
      trailColor,
      profile.calloutLabel || 'CHAIN-THROW!'
    );
    soundSystem.playSword();
    soundSystem.playLaser();
    return true;
  }

  // 1. THROWN SPEAR OR AXE (e.g. Javelin Amentum Hurl, Sky-Spear Volley, Soft-Iron Bend Pin, Tomahawk Hurl)
  if (profile.payloadKind === 'thrown_spear_or_axe') {
    const count = Math.max(1, profile.projectileCount);
    const perProjDmg =
      count === 1 ? skillDamage : Math.max(12, Math.round((skillDamage * 1.25) / count));
    const speed = 158;

    state.bladeTrails.push({
      x: state.x,
      y: state.y,
      z: state.z,
      angle: aimAngle,
      arcSpan: Math.PI * 0.35,
      radius: 22,
      length: 28,
      width: 12,
      style: 'thrust',
      color: trailColor,
      coreColor,
      life: 0.24,
      maxLife: 0.24,
      weaponId: weapon?.id,
      weaponCategory: inferVfxWeaponCategory({ weaponId: weapon?.id, trailStyle: 'thrust', damageType: skill.damageType }),
      damageType: skill.damageType,
    });

    for (let i = 0; i < count; i++) {
      const spread = count === 1 ? 0 : (i - (count - 1) / 2) * 0.12;
      const ang = aimAngle + spread;
      state.projectiles.push({
        x: state.x + Math.cos(ang) * 10,
        y: state.y + Math.sin(ang) * 10,
        z: state.z + 7,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        vz: count > 1 ? 8 : 4,
        damage: perProjDmg,
        damageType: skill.damageType,
        isPlayer: true,
        life: 0.95,
        initialLife: 0.95,
        radius: 4.5,
        visualShape: ft === 'tomahawk' ? 'chakram' : 'javelin',
        pierceRemaining: 1,
        color: trailColor,
        trailColor: coreColor,
        lightRadius: 22,
        projectileWeight: 18,
        projectileSpeed: speed,
        bonusSource: i > 0 ? 'mod' : undefined,
        linkOriginX: i > 0 ? state.x : undefined,
        linkOriginY: i > 0 ? state.y : undefined,
        onImpact: (ix, iy, iz, st) => {
          // Pin/snare effect on thrown javelin/axe impact
          for (const e of st.enemies) {
            if (Math.hypot(e.x - ix, e.y - iy) < 20) {
              e.stun = Math.max(e.stun, 0.42);
              e.armor.durability = Math.max(0, e.armor.durability - profile.extraArmorDent);
            }
          }
          ctx.spawnParticles(ix, iy, iz + 6, 7, trailColor, profile.calloutLabel || 'PINNED!');
        },
      });
    }
    soundSystem.playSword();
    soundSystem.playLaser();
    return true;
  }

  // 2. RETURNING CHAKRAM / BOOMERANG DISC (e.g. Disc / Corona / Chakram Returning Throw)
  if (profile.payloadKind === 'returning_chakram_disc') {
    const count = Math.max(1, profile.projectileCount);
    const perDiscDmg = Math.max(16, Math.round((skillDamage * 0.85) / count));
    const speed = 136;

    state.bladeTrails.push({
      x: state.x,
      y: state.y,
      z: state.z,
      angle: aimAngle,
      arcSpan: Math.PI * 0.85,
      radius: 24,
      style: 'slash',
      color: trailColor,
      coreColor,
      life: 0.26,
      maxLife: 0.26,
      weaponId: weapon?.id,
      weaponCategory: inferVfxWeaponCategory({ weaponId: weapon?.id, trailStyle: 'slash', damageType: skill.damageType }),
      damageType: skill.damageType,
    });

    for (let i = 0; i < count; i++) {
      const spread = count === 1 ? 0 : (i - (count - 1) / 2) * 0.22;
      const ang = aimAngle + spread;
      const vx0 = Math.cos(ang) * speed;
      const vy0 = Math.sin(ang) * speed;
      state.projectiles.push({
        x: state.x + Math.cos(ang) * 10,
        y: state.y + Math.sin(ang) * 10,
        z: state.z + 6,
        vx: vx0,
        vy: vy0,
        vz: 0,
        damage: perDiscDmg,
        damageType: skill.damageType,
        isPlayer: true,
        life: 0.78,
        initialLife: 0.78,
        radius: 5.2,
        visualShape: 'chakram',
        pierceRemaining: 1,
        color: trailColor,
        trailColor: coreColor,
        lightRadius: 24,
        projectileWeight: 16,
        projectileSpeed: speed,
        onImpact: (ix, iy, iz, st) => {
          // Spawn the returning boomerang pass back toward the pilot!
          const rdx = st.x - ix;
          const rdy = st.y - iy;
          const rNorm = Math.hypot(rdx, rdy) || 1;
          st.projectiles.push({
            x: ix + (rdx / rNorm) * 8,
            y: iy + (rdy / rNorm) * 8,
            z: iz,
            vx: (rdx / rNorm) * speed,
            vy: (rdy / rNorm) * speed,
            vz: 0,
            damage: Math.round(perDiscDmg * 0.75),
            damageType: skill.damageType,
            isPlayer: true,
            life: 0.65,
            initialLife: 0.65,
            radius: 4.8,
            visualShape: 'chakram',
            pierceRemaining: 1,
            color: '#38bdf8',
            trailColor: '#c084fc',
            lightRadius: 20,
            projectileWeight: 14,
            projectileSpeed: speed,
            bonusSource: 'echo',
            linkOriginX: ix,
            linkOriginY: iy,
          });
          ctx.spawnParticles(ix, iy, iz + 6, 6, '#38bdf8', 'RETURN ARC!');
        },
      });
    }
    soundSystem.playSword();
    return true;
  }

  // 3. PIERCING BEAM LANCE / VACUUM WAVE (e.g. Beam Caster, Stellar Caster, WZ-800 Arclight, Katana Moonlight Crescent)
  if (payloadKindIsPiercingBeam(profile, weapon)) {
    const beamLength = Math.max(54, Math.min(148, skill.range || 96));
    const beamWidth = skill.slot === 4 ? 20 : 15;
    const isMeleeVacuumWave = arch.isMeleeOrShield && skill.damageType === 'Wave';

    state.bladeTrails.push({
      x: state.x,
      y: state.y,
      z: state.z,
      angle: aimAngle,
      arcSpan: Math.PI * 0.24,
      radius: beamLength,
      length: beamLength,
      width: beamWidth,
      style: 'thrust',
      color: trailColor,
      coreColor: '#ffffff',
      life: 0.34,
      maxLife: 0.34,
      weaponId: weapon?.id,
      weaponCategory: inferVfxWeaponCategory({ weaponId: weapon?.id, trailStyle: 'thrust', damageType: skill.damageType }),
      damageType: skill.damageType,
    });

    for (const e of state.enemies) {
      if (e.isSubmerged || (e.type === 'town_npc' && e.npcDisposition !== 'feral')) continue;
      if (
        isTargetInThrustCorridor(
          state.x,
          state.y,
          aimAngle,
          beamLength,
          beamWidth,
          e.x,
          e.y
        )
      ) {
        e.hurt = 0.24;
        e.stun = Math.max(e.stun, 0.32);
        applyDamageToLayers(
          e.shields,
          e.armor,
          e.frame,
          skillDamage,
          skill.damageType,
          (cnt, col) => ctx.spawnParticles(e.x, e.y, e.z + 8, cnt, col, ''),
          {
            onFlash: (col, dur, kind) => triggerEntityFlash(e, col, dur, kind),
            ...buildEnemyClassIIDamageOptions(e, state, ctx),
          }
        );
        soundSystem.playHit();
      }
    }

    // Also emit a high-speed collimated beam or crescent wave projectile along the axis
    state.projectiles.push({
      x: state.x + aim.dx * 12,
      y: state.y + aim.dy * 12,
      z: state.z + 6,
      vx: aim.dx * (isMeleeVacuumWave ? 148 : 188),
      vy: aim.dy * (isMeleeVacuumWave ? 148 : 188),
      vz: 0,
      damage: Math.round(skillDamage * 0.45),
      damageType: skill.damageType,
      isPlayer: true,
      life: 0.78,
      initialLife: 0.78,
      radius: isMeleeVacuumWave ? 6.8 : 4.4,
      visualShape: isMeleeVacuumWave ? 'wave' : 'beam',
      waveSpanPx: isMeleeVacuumWave ? 22 : undefined,
      beamLengthPx: isMeleeVacuumWave ? undefined : skill.slot === 4 ? 46 : 36,
      pierceRemaining: 3,
      color: '#ffffff',
      trailColor,
      lightRadius: 28,
      projectileWeight: 16,
      projectileSpeed: isMeleeVacuumWave ? 148 : 188,
    });

    ctx.spawnParticles(
      state.x + aim.dx * 22,
      state.y + aim.dy * 22,
      state.z + 8,
      8,
      trailColor,
      profile.calloutLabel || ''
    );
    soundSystem.playLaser();
    return true;
  }

  // 4. ARC CHAIN LIGHTNING (e.g. Arc Caster, WZ-450 Sparkstrike, Chain-Lightning / Forked Overload / Thunderclap)
  if (profile.payloadKind === 'arc_chain_lightning') {
    const count = Math.max(1, profile.projectileCount);
    const arcSpeed = 162;

    state.bladeTrails.push({
      x: state.x,
      y: state.y,
      z: state.z,
      angle: aimAngle,
      arcSpan: Math.PI * 0.52,
      radius: 20,
      style: 'claw_bite',
      color: trailColor,
      coreColor: '#ffffff',
      life: 0.24,
      maxLife: 0.24,
      weaponId: weapon?.id,
      weaponCategory: inferVfxWeaponCategory({ weaponId: weapon?.id, trailStyle: 'claw_bite', damageType: skill.damageType }),
      damageType: skill.damageType,
    });

    for (let i = 0; i < count; i++) {
      const spread = count === 1 ? 0 : (i - (count - 1) / 2) * 0.16;
      const ang = aimAngle + spread;
      state.projectiles.push({
        x: state.x + Math.cos(ang) * 10,
        y: state.y + Math.sin(ang) * 10,
        z: state.z + 6,
        vx: Math.cos(ang) * arcSpeed,
        vy: Math.sin(ang) * arcSpeed,
        vz: 0,
        damage: count === 1 ? skillDamage : Math.round((skillDamage * 0.72)),
        damageType: skill.damageType || 'Pulse',
        isPlayer: true,
        life: 0.88,
        initialLife: 0.88,
        radius: 3.2,
        visualShape: 'arc',
        chainCount: skill.slot === 4 ? 4 : 3,
        chainRangePx: 54,
        color: trailColor,
        trailColor: coreColor,
        lightRadius: 26,
        projectileWeight: 14,
        projectileSpeed: arcSpeed,
        bonusSource: i > 0 ? 'echo' : undefined,
        linkOriginX: i > 0 ? state.x : undefined,
        linkOriginY: i > 0 ? state.y : undefined,
      });
    }
    ctx.spawnParticles(
      state.x + aim.dx * 16,
      state.y + aim.dy * 16,
      state.z + 8,
      8,
      trailColor,
      profile.calloutLabel || 'ARC CHAIN!'
    );
    soundSystem.playLaser();
    return true;
  }

  // 5. ROLLING WAVE CREST (e.g. Wave Caster Tidal Crest, Rip-Current, Undertow, Tsunami)
  if (profile.payloadKind === 'rolling_wave_crest') {
    const waveSpeed = 122;
    const waveSpan = skill.slot === 4 ? 26 : 22;

    state.bladeTrails.push({
      x: state.x,
      y: state.y,
      z: state.z,
      angle: aimAngle,
      arcSpan: Math.PI * 0.88,
      radius: 22,
      style: 'slash',
      color: trailColor,
      coreColor,
      life: 0.26,
      maxLife: 0.26,
      weaponId: weapon?.id,
      weaponCategory: inferVfxWeaponCategory({ weaponId: weapon?.id, trailStyle: 'slash', damageType: skill.damageType }),
      damageType: skill.damageType,
    });

    state.projectiles.push({
      x: state.x + aim.dx * 10,
      y: state.y + aim.dy * 10,
      z: state.z + 6,
      vx: aim.dx * waveSpeed,
      vy: aim.dy * waveSpeed,
      vz: 0,
      damage: skillDamage,
      damageType: 'Wave',
      isPlayer: true,
      life: 0.96,
      initialLife: 0.96,
      radius: skill.slot === 4 ? 7.6 : 7.0,
      visualShape: 'wave',
      waveSpanPx: waveSpan,
      pierceRemaining: skill.slot === 4 ? 4 : 3,
      color: trailColor,
      trailColor: coreColor,
      lightRadius: 30,
      projectileWeight: 20,
      projectileSpeed: waveSpeed,
    });

    ctx.spawnParticles(
      state.x + aim.dx * 16,
      state.y + aim.dy * 16,
      state.z + 6,
      8,
      trailColor,
      profile.calloutLabel || 'TIDAL CREST!'
    );
    soundSystem.playLaser();
    return true;
  }

  // 6. MORTAR / METEORIC / THERMOBARIC LOB (e.g. Meteoric Caster, Blast Caster, Ordnance Rack)
  if (profile.payloadKind === 'mortar_meteor_lob') {
    const count = Math.max(1, profile.projectileCount);
    const sol = resolveIndirectTargetPoint(state, {
      maxRange: 158,
      minRange: 18,
      fallbackDist: 86,
      projectileSpeedPx: 112,
    });
    const blastRadius = Math.round((skill.slot === 4 ? 38 : 28) * sol.tracking.blastRadiusMult);
    const impactDamage =
      count === 1 ? skillDamage : Math.max(16, Math.round((skillDamage * 1.25) / count));
    const lobShape =
      ft === 'meteoric caster'
        ? 'bolide'
        : ft === 'rack' || (weapon?.id || '').includes('avalanche')
          ? 'rocket'
          : 'blast_shell';
    const baseLobAng = Math.atan2(sol.dirY, sol.dirX);

    state.bladeTrails.push({
      x: state.x,
      y: state.y,
      z: state.z,
      angle: baseLobAng,
      arcSpan: Math.PI * 0.55,
      radius: 18,
      style: 'shockwave',
      color: trailColor,
      coreColor,
      life: 0.25,
      maxLife: 0.25,
      weaponId: weapon?.id,
      weaponCategory: inferVfxWeaponCategory({ weaponId: weapon?.id, trailStyle: 'shockwave', damageType: skill.damageType }),
      damageType: skill.damageType,
    });

    for (let i = 0; i < count; i++) {
      const spread = count === 1 ? 0 : (i - (count - 1) / 2) * 0.14;
      const ang = baseLobAng + spread;
      const lob = solveIndirectLobFlight(
        sol.dist,
        112 * sol.tracking.indirectSpeedMult,
        state.z + 10
      );
      state.projectiles.push({
        x: state.x + Math.cos(ang) * 10,
        y: state.y + Math.sin(ang) * 10,
        z: lob.lobStartZ,
        vx: Math.cos(ang) * lob.speedPx,
        vy: Math.sin(ang) * lob.speedPx,
        vz: 0,
        isIndirectLob: true,
        lobStartZ: lob.lobStartZ,
        lobArcHeight: lob.lobArcHeight + i * 1.5,
        targetEntityId: sol.targetId,
        homingStrength: sol.tracking.homingStrengthBonus,
        damage: impactDamage,
        damageType: skill.damageType,
        isPlayer: true,
        life: lob.flightTimeSec,
        initialLife: lob.flightTimeSec,
        radius: 5.5,
        visualShape: lobShape,
        color: trailColor,
        trailColor: coreColor,
        lightRadius: 28,
        projectileWeight: 24,
        projectileSpeed: lob.speedPx,
        onImpact: (ix, iy, iz, st) => {
          st.bladeTrails = st.bladeTrails || [];
          st.bladeTrails.push({
            x: ix,
            y: iy,
            z: Math.max(0, iz),
            angle: 0,
            arcSpan: Math.PI * 2,
            radius: blastRadius,
            innerRadius: 6,
            style: 'shockwave',
            color: trailColor,
            coreColor: '#fde047',
            life: 0.34,
            maxLife: 0.34,
            weaponId: weapon?.id,
            weaponCategory: inferVfxWeaponCategory({ weaponId: weapon?.id, trailStyle: 'shockwave', damageType: 'Blast' }),
            damageType: 'Blast',
          });
          for (const e of st.enemies) {
            if (e.isSubmerged || (e.type === 'town_npc' && e.npcDisposition !== 'feral')) continue;
            const d = Math.hypot(e.x - ix, e.y - iy);
            if (d <= blastRadius) {
              e.hurt = 0.25;
              e.stun = Math.max(e.stun, 0.38);
              e.armor.durability = Math.max(0, e.armor.durability - 4);
              applyDamageToLayers(
                e.shields,
                e.armor,
                e.frame,
                Math.round(impactDamage * 0.65),
                'Blast',
                (cnt, col) => ctx.spawnParticles(e.x, e.y, e.z + 8, cnt, col, ''),
                {
                  onFlash: (col, dur, kind) => triggerEntityFlash(e, col, dur, kind),
                  ...buildEnemyClassIIDamageOptions(e, st, ctx),
                }
              );
            }
          }
          ctx.spawnParticles(ix, iy, iz + 8, 12, '#fb923c', 'IMPACT CRATER!');
          soundSystem.playExplosion();
        },
      });
    }
    soundSystem.playLaser();
    return true;
  }

  void isTargetInDirectionalArc;
  void isTargetInImpactZone;
  return false;
}

function payloadKindIsPiercingBeam(
  profile: ResolvedSkillBehaviorProfile,
  weapon: WeaponDefinition | undefined
): boolean {
  if (profile.payloadKind !== 'piercing_beam_lance') return false;
  // Trigger piercing line beam for Casters and for Melee vacuum-wave skills (like Katana Moonlight Crescent)
  return Boolean(weapon);
}

/**
 * Single planned step in a multi-hit Action 2–5 skill sequence (melee or ranged).
 */
export interface MultiHitStepSpec {
  stepIndex: number;
  totalSteps: number;
  /** Delay after the previous step (`0` for step 0) */
  delayFromPrevSec: number;
  /** Cumulative delay from skill activation (`0` for step 0) */
  cumulativeDelaySec: number;
  /** Damage assigned to this individual hit/round */
  damage: number;
  /** Held-weapon pose & trail style */
  style: ActionEffectStyle;
  /** Alternated swing polarity for consecutive visual contrast */
  flipDir: boolean;
  /** Slight angular offset relative to live aim direction (radians) */
  angleOffsetRad: number;
  /** Multiplier applied to base reach/radius */
  reachScale: number;
  /** Multiplier applied to base arc span */
  arcScale: number;
  /** True on the final step inside the sequence */
  isFinisher: boolean;
}

/**
 * Weight-paced inter-strike pause matching weapon weight class (`light`, `medium`, `heavy`)
 * so every slash, stab, chop, or burst shot reads distinctly in motion.
 */
export function resolveMultiHitWeightDelaySec(
  weightClass: WeaponDefinition['weightClass'] | string | undefined,
  isBeforeFinisher: boolean
): number {
  const wc = (weightClass || 'medium').toLowerCase();
  if (wc === 'light') return isBeforeFinisher ? 0.12 : 0.09;
  if (wc === 'heavy') return isBeforeFinisher ? 0.22 : 0.175;
  return isBeforeFinisher ? 0.165 : 0.13;
}

function mapStageTokenToStyle(
  token: string,
  fallback: ActionEffectStyle,
  isMelee: boolean
): ActionEffectStyle {
  if (!isMelee) return 'volley';
  const t = token.toLowerCase();
  if (t.includes('pommel') || t.includes('bash') || t.includes('shove') || t.includes('check') || t.includes('brace')) {
    return 'bash';
  }
  if (t.includes('slam') || t.includes('drop') || t.includes('guillotine') || t.includes('crush')) {
    return 'slam';
  }
  if (t.includes('thrust') || t.includes('stab') || t.includes('impale') || t.includes('poke') || t.includes('nick') || t.includes('skewer')) {
    return 'thrust';
  }
  if (t.includes('chop') || t.includes('hew') || t.includes('cleave') || t.includes('overhead') || t.includes('hook')) {
    return 'chop';
  }
  if (t.includes('slash') || t.includes('cut') || t.includes('sweep') || t.includes('rip')) {
    return 'slash';
  }
  return fallback;
}

function parseSplitStageStyles(
  text: string,
  count: number,
  fallbackStyle: ActionEffectStyle,
  isMelee: boolean
): ActionEffectStyle[] {
  if (!isMelee) {
    return Array.from({ length: count }, () => 'volley');
  }
  // Check explicit arrows (e.g. "thrust -> slash", "slash -> chop")
  const arrowMatch = text.match(/\b(pommel|bash|shove|thrust|stab|slash|chop|hew|slam|hook[a-z\s-]*)\s*(?:->|→)\s*(pommel|bash|shove|thrust|stab|slash|chop|hew|slam|hook[a-z\s-]*)/i);
  if (arrowMatch && count >= 2) {
    const s0 = mapStageTokenToStyle(arrowMatch[1], fallbackStyle, true);
    const s1 = mapStageTokenToStyle(arrowMatch[2], fallbackStyle, true);
    return Array.from({ length: count }, (_, i) =>
      i === 0 ? s0 : i === count - 1 ? s1 : i % 2 === 0 ? s0 : s1
    );
  }
  // Check "X into Y" phrasing (e.g. "hook-yank into overhead chop", "bash into quick slash", "shove into downward chop")
  const intoMatch = text.match(/\b(hook[a-z-]*|yank|bash|shove|outer slash|slash|thrust|stab|bind|pommel[a-z\s-]*)\s+into\s+(?:a\s+|an\s+|quick\s+|overhead\s+|downward\s+|reverse-edge\s+|broad\s+)?([a-z-]+\s?[a-z-]*)/i);
  if (intoMatch && count >= 2) {
    const s0 = mapStageTokenToStyle(intoMatch[1], fallbackStyle, true);
    const s1 = mapStageTokenToStyle(intoMatch[2], fallbackStyle, true);
    return Array.from({ length: count }, (_, i) => (i === 0 ? s0 : s1));
  }
  return Array.from({ length: count }, (_, i) => {
    if (i === count - 1 && fallbackStyle === 'chop' && count >= 3) return 'slam';
    return fallbackStyle;
  });
}

/**
 * Resolves a structured, weight-paced multi-hit step plan for both melee and ranged
 * Actions 2–5 (`slotIndex 1..4`). Returns `null` for genuine single-hit skills.
 */
export function resolveMultiHitActionPlan(
  weapon: WeaponDefinition | undefined,
  skill: ActionDefinition,
  slotIndex: 1 | 2 | 3 | 4,
  baseTotalDamage: number,
  profile: ResolvedSkillBehaviorProfile
): MultiHitStepSpec[] | null {
  if (skill.isBlock) return null;
  if (
    profile.payloadKind === 'tethered_turbine_blade' ||
    profile.payloadKind === 'omnidirectional_nova_whirlwind'
  ) {
    return null;
  }

  const arch = classifyWeaponCombatArchetype(weapon, weapon?.id);
  const isMelee = arch.isMeleeOrShield;
  const text = `${skill.name} ${skill.description}`.toLowerCase();

  // 1. Parse explicit damage split notation, e.g. "(20 + 19 dmg)", "(18 + 18 + 25 dmg)"
  let explicitSplits: number[] | null = null;
  const splitMatch = text.match(/\((\d+(?:\s*\+\s*\d+)+)/);
  if (splitMatch) {
    const nums = splitMatch[1]
      .split('+')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n > 0);
    if (nums.length >= 2) {
      explicitSplits = nums.slice(0, 5);
    }
  }

  // 2. Determine total distinct animated hit count
  let count = explicitSplits ? explicitSplits.length : 0;
  if (count < 2) {
    if (
      text.includes('five-petal') ||
      text.includes('5-hit') ||
      text.includes('5-round')
    ) {
      count = 5;
    } else if (
      text.includes('four-stroke') ||
      text.includes('4-hit') ||
      text.includes('4-rocket') ||
      text.includes('four ')
    ) {
      count = 4;
    } else if (
      text.includes('triple') ||
      text.includes('3-hit') ||
      text.includes('three-') ||
      text.includes('three ')
    ) {
      count = 3;
    } else if (
      text.includes('double-tap') ||
      text.includes('double ') ||
      text.includes('twin ') ||
      text.includes('twin-') ||
      text.includes('2-hit') ||
      text.includes('two-stage') ||
      text.includes('two-step') ||
      text.includes('strikes twice') ||
      text.includes('twice')
    ) {
      count = 2;
    } else if (
      isMelee &&
      (profile.payloadKind === 'multi_flurry' || text.includes('flurry'))
    ) {
      count = Math.max(2, Math.min(4, profile.projectileCount || 3));
    } else if (
      !isMelee &&
      ((skill.ammoCount || 0) >= 2 ||
        text.includes('burst') ||
        text.includes('salvo') ||
        text.includes('mag dump') ||
        text.includes('saturation'))
    ) {
      count = Math.max(2, Math.min(5, skill.ammoCount || profile.projectileCount || 3));
    }
  }

  if (count < 2) return null;

  // Keep sequences crisp & readable (2..5 distinct hits/shots)
  count = Math.max(2, Math.min(5, count));

  // 3. Allocate exact per-step damages (matching explicit split ratios if authored)
  const targetTotal = Math.max(count, Math.round(baseTotalDamage));
  const damages: number[] = [];
  if (explicitSplits && explicitSplits.length === count) {
    const splitSum = explicitSplits.reduce((a, b) => a + b, 0) || 1;
    // If overdrive/buff scaled baseTotalDamage away from authored sum, scale proportionally
    const ratio = targetTotal / splitSum;
    let allocated = 0;
    for (let i = 0; i < count; i++) {
      if (i === count - 1) {
        damages.push(Math.max(1, targetTotal - allocated));
      } else {
        const d = Math.max(1, Math.round(explicitSplits[i] * ratio));
        damages.push(d);
        allocated += d;
      }
    }
  } else {
    // Give the final hit a crisp finisher weight on melee multi-hit skills
    const weights = Array.from({ length: count }, (_, i) =>
      isMelee && i === count - 1 ? 1.25 : 1.0
    );
    const weightSum = weights.reduce((a, b) => a + b, 0);
    let allocated = 0;
    for (let i = 0; i < count; i++) {
      if (i === count - 1) {
        damages.push(Math.max(1, targetTotal - allocated));
      } else {
        const d = Math.max(1, Math.round((targetTotal * weights[i]) / weightSum));
        damages.push(d);
        allocated += d;
      }
    }
  }

  // 4. Resolve per-step weapon pose styles, alternating flips, angles, and weight-paced delays
  const styles = parseSplitStageStyles(text, count, profile.visualStyle, isMelee);
  const weightClass = weapon?.weightClass || 'medium';
  const steps: MultiHitStepSpec[] = [];
  let cumulative = 0;
  for (let i = 0; i < count; i++) {
    const isFinisher = i === count - 1;
    const delayFromPrevSec =
      i === 0
        ? 0
        : isMelee
          ? resolveMultiHitWeightDelaySec(weightClass, isFinisher)
          : Number((resolveMultiHitWeightDelaySec(weightClass, false) * 0.72).toFixed(3));
    cumulative = Number((cumulative + delayFromPrevSec).toFixed(3));

    const style = styles[i];
    const anglePattern =
      count === 2
        ? [-0.14, 0.14]
        : count === 3
          ? [-0.22, 0.2, 0]
          : count === 4
            ? [-0.24, 0.18, -0.14, 0]
            : [-0.26, 0.22, -0.16, 0.14, 0];
    const angleOffsetRad = isMelee
      ? anglePattern[i] ?? 0
      : (i - (count - 1) / 2) * (text.includes('spread') || text.includes('fan') ? 0.1 : 0.035);

    steps.push({
      stepIndex: i,
      totalSteps: count,
      delayFromPrevSec,
      cumulativeDelaySec: cumulative,
      damage: damages[i],
      style,
      flipDir: i % 2 === 1,
      angleOffsetRad,
      reachScale: isFinisher ? 1.12 : 0.96,
      arcScale: isFinisher ? 1.18 : 0.94,
      isFinisher,
    });
  }
  void slotIndex;
  return steps;
}

