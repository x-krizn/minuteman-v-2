/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { SoundSystem } from '../../../engine/core/soundSystem';
import type {
  Base64SpriteConfig,
  DamageFamily,
  DamageType,
  TraitLine,
} from './common';
import type { PickupToastDescriptor } from './equipment';
import type { OrionState } from './state';

/**
 * Type contract for `ActionEffectStyle` (action effect style) in `combat.ts`.
 */
export type ActionEffectStyle =
  | 'slash'
  | 'chop'
  | 'thrust'
  | 'slam'
  | 'bash'
  | 'whirlwind'
  | 'shockwave'
  | 'claw_bite'
  | 'volley';

/**
 * High-level weapon silhouette family used by the Tactical VFX resolver to differentiate arcs,
 * tracers, and impact sparks across weapon types (`classic` mode ignores these optional tags).
 */
export type VfxWeaponCategory =
  | 'blade'
  | 'spear'
  | 'axe'
  | 'blunt'
  | 'shield'
  | 'whip'
  | 'bow'
  | 'firearm'
  | 'launcher'
  | 'caster'
  | 'natural';

/**
 * Ephemeral particle archetype tag used by the Tactical VFX renderer to emit crisp directional
 * sparks, metallic chips, wisps, and refraction ticks rather than generic bordered squares.
 */
export type TacticalParticleKind =
  | 'spark'
  | 'chip'
  | 'ember'
  | 'smoke'
  | 'wake'
  | 'blood'
  | 'debris'
  | 'arc_node'
  | 'refraction';

/** Visual origin tag distinguishing bonus hits, extra projectiles, and decoy actions from the primary weapon attack. */
export type BonusEffectSource = 'echo' | 'twin_link' | 'decoy' | 'mod';

/**
 * Type contract for `BladeTrailEffect` (blade trail effect) in `combat.ts`.
 */
export interface BladeTrailEffect {
  x: number;
  y: number;
  z: number;
  angle: number;
  arcSpan: number;
  radius: number;
  color: string;
  coreColor?: string;
  life: number;
  maxLife: number;
  flipDir?: boolean;
  style?: ActionEffectStyle;
  /** Linear reach for thrust/lunge corridors or forward offset for slams */
  length?: number;
  /** Corridor width for thrusts, shield wall width for bashes, or impact radius for slams */
  width?: number;
  /** Optional inner radius for shockwaves or thick cleaves */
  innerRadius?: number;
  /** True when emitted by an enemy attack */
  isEnemy?: boolean;
  /** Optional source weapon ID for Tactical VFX profile selection */
  weaponId?: string;
  /** Optional resolved weapon category for Tactical VFX profile selection */
  weaponCategory?: VfxWeaponCategory;
  /** Optional damage type for Tactical VFX profile selection */
  damageType?: DamageType;
  /** Optional bonus-action source tag for distinct echo / twin-link / decoy / mod styling */
  bonusSource?: BonusEffectSource;
  /** Optional origin coordinate for thin split/tether shimmer lines */
  linkOriginX?: number;
  linkOriginY?: number;
}

/**
 * Inertia System (`inertia-v0.md`) Outcome Bands & Modifier Hooks
 * - Displacement is governed by Weight (`m`, `m_eff = m * (1 + μ)`)
 * - Reaction & Recovery are governed by Stability (`S`, deadband `k1 * S`, recovery `k2 * S`)
 * - Excess ranged/heavy impulse converts into grounded `'knockdown'` instead of launching targets off-screen
 * - Inertia never alters damage dealt or taken (BCU invariant)
 */
export type InertiaOutcomeBand =
  | 'none'
  | 'flinch'
  | 'stagger'
  | 'knockback'
  | 'knockdown';
/**
 * Type contract for `AttackCommitmentClass` (attack commitment class) in `combat.ts`.
 */
export type AttackCommitmentClass = 'poke' | 'slash' | 'heavy';

/**
 * Type contract for `InertiaModifiers` (inertia modifiers) in `combat.ts`.
 */
export interface InertiaModifiers {
  weightFlat?: number;
  weightMult?: number;
  stabilityFlat?: number;
  stabilityMult?: number;
}

/**
 * Single step descriptor in a weapon-unique fluid melee combo sequence (`noReload: true`).
 */
export interface MeleeComboStepSpec {
  stepIndex: number;
  label: string;
  style: ActionEffectStyle;
  arcSpan: number;
  radius: number;
  length?: number;
  width?: number;
  damageMult: number;
  tellDurationSec: number;
  actionDurationSec: number;
  flipDir?: boolean;
  extraArmorDent?: number;
  knockbackScale?: number;
}

/**
 * Moveset Action (One atomic unit of a 5-action moveset).
 */
export interface ActionDefinition {
  slot: 0 | 1 | 2 | 3 | 4; // Skill 0 = Auto-attack, Skills 1-4 = Active abilities
  name: string;
  damageType: DamageType;
  damageFamily: DamageFamily;
  damage: number;
  tellDurationSec: number; // Every ability has a tell (windup)
  actionDurationSec: number;
  cooldownSec: number;
  heatCost: number;
  /** Active burst energy draw when triggering this action (`v2.1` Energy System Overhaul §2) */
  actionEnergyCost?: number;
  /** Continuous energy draw per second while holding/channeling (e.g. Bow hold 1.5 E/s, Beam channel 8 E/s) */
  channelEnergyPerSec?: number;
  range: number;
  description: string;
  /** True if this skill fires/strikes as a multi-shot chain and activates a reload state (strictly Slot 0 ranged basic attacks) */
  isChain?: boolean;
  /** True if this action never triggers a reload state (all Melee/Shield actions and all Skills 1–4) */
  noReload?: boolean;
  /** Number of rounds/projectiles fired in a salvo or held as internal skill ammo for ranged skills */
  ammoCount?: number;
  /** Number of per-shot internal charges before the skill enters its full depletion cooldown */
  internalCharges?: number;
  /** Brief per-shot internal cycle time (seconds) between internal charges */
  internalCycleSec?: number;
  /** True when this action is a single-shot hold-to-charge Bow draw */
  isChargeable?: boolean;
  /** Full draw time in seconds for 100% Bow charge scaling */
  maxChargeSec?: number;
  /** Weapon-unique fluid melee combo step sequence for reload-free melee Basic Attacks */
  comboSequence?: MeleeComboStepSpec[];
  /** Internal idle window in seconds before the fluid melee combo resets to Step 1 */
  comboResetWindowSec?: number;
  /** Active duration in seconds for sustained/guard skills */
  activeDurationSec?: number;
  /** Reload state duration in seconds for Slot 0 ranged basic attacks */
  reloadDurationSec?: number;
  /** True if this skill is a Block action (always Skill 4 on blocking weapons) */
  isBlock?: boolean;
  /** Optional Inertia attack mass override (`m_attack` in `inertia-v0.md`) */
  attackWeight?: number;
  /** Optional Inertia attack speed override (`v_attack` in `inertia-v0.md`) */
  attackSpeed?: number;
  /** Optional attacker body momentum commitment factor (`0.35` poke, `0.65` slash, `1.0` heavy/ram) */
  commitment?: number;
  /** Optional ranged projectile weight override (`m_projectile` in `inertia-v0.md`) */
  projectileWeight?: number;
  execute?: (state: OrionState, ctx: OrionCombatContext) => void;
}

/**
 * Visual and geometric archetype for projectiles so each weapon's basic and skill shots
 * match its authored description (`Bolts < Pulses < Waves`, collimated `Beams`, chaining `Arcs`, etc.).
 */
export type ProjectileVisualShape =
  | 'bolt'
  | 'pulse'
  | 'wave'
  | 'beam'
  | 'arc'
  | 'arrow'
  | 'dart'
  | 'rocket'
  | 'blast_shell'
  | 'nova_orb'
  | 'bolide'
  | 'cord_whip'
  | 'chakram'
  | 'javelin';

/**
 * Projectiles.
 */
export interface OrionProjectile {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  damage: number;
  damageType: DamageType;
  isPlayer: boolean;
  life: number;
  radius: number;
  color: string;
  trailColor: string;
  lightRadius: number;
  /** Visual and collision silhouette matching weapon description */
  visualShape?: ProjectileVisualShape;
  /** Perpendicular crest width (`px`) for rolling `wave` or `cord_whip` projectiles */
  waveSpanPx?: number;
  /** Collimated ray length (`px`) for coherent `beam` lances */
  beamLengthPx?: number;
  /** Remaining secondary lightning jumps on hit for `arc` projectiles */
  chainCount?: number;
  /** Search radius (`px`) for secondary `arc` jumps */
  chainRangePx?: number;
  /** Remaining enemies a piercing `beam`, `wave`, or `arrow` can pass through */
  pierceRemaining?: number;
  /** Enemy IDs already struck by this piercing/chaining projectile */
  hitEnemyIds?: number[];
  /** Soft-lock homing turn rate (`rad/s`) for guided `Battery` / `Tomahawk` micro-munitions */
  homingStrength?: number;
  /** Initial lifetime (`s`) used to compute expansion progress for `wave` and `nova_orb` projectiles */
  initialLife?: number;
  /** Projectile mass (`m_projectile`) for ranged impulse `J = m_projectile * v_projectile` (no shooter weight term) */
  projectileWeight?: number;
  /** Projectile speed (`v_projectile`) at launch for ranged impulse calculation */
  projectileSpeed?: number;
  /** Optional source weapon ID for Tactical VFX profile selection */
  weaponId?: string;
  /** Optional resolved weapon category for Tactical VFX profile selection */
  weaponCategory?: VfxWeaponCategory;
  /** Optional bonus-action source tag for distinct echo / twin-link / decoy / mod styling */
  bonusSource?: BonusEffectSource;
  /** Optional origin coordinate for thin split/tether shimmer lines */
  linkOriginX?: number;
  linkOriginY?: number;
  /** True when projectile is a turbine-chained weapon (`S-2`, `S-9`) connected to the pilot by a persistent chain tether */
  isTetheredBlade?: boolean;
  /** Current phase of a tethered returning blade projectile */
  tetherReturnPhase?: 'outbound' | 'apex' | 'return';
  /** Maximum outbound distance (`px`) before turbine tether reverses to return phase */
  tetherMaxRangePx?: number;
  /** Optional Layer 1 shield damage multiplier on chained blade hits (e.g. `2.25` for S-2 Turbine Reel-Pull) */
  tetherShieldStripMult?: number;
  /** True when chained blade pulls struck targets inward toward the pilot */
  tetherHookPull?: boolean;
  /** Elapsed flight time (`s`) for spinning blade animation */
  tetherElapsedSec?: number;
  /** Bounded rolling world-space path breadcrumbs so the turbine chain bends smoothly behind the blade */
  tetherTrailPoints?: Array<{ x: number; y: number; z: number }>;
  /** Lateral whip/orbit sign (+1 or -1) for curved tethered turbine trajectories */
  tetherCurveSign?: number;
  /** Angular turn rate (rad/s) applied during outbound curved turbine flight */
  tetherAngularVel?: number;
  /** Last breadcrumb X coordinate recorded for even spacing */
  tetherLastSampleX?: number;
  /** Last breadcrumb Y coordinate recorded for even spacing */
  tetherLastSampleY?: number;
  /** Optional radial inward pull radius for imploding `nova_orb` projectiles (`ARC-900 Nova Howitzer`) */
  implosionPullRadiusPx?: number;
  /** Optional inward pull speed (`px/s`) applied during the implosion phase */
  implosionPullStrengthPx?: number;
  /** True when projectile is a stealth phase-rail lance (`VX-700 Ghost Rail`) that bypasses Layer 1 shields */
  isPhaseRail?: boolean;
  /** True when projectile is a heavy anti-materiel kinetic rail bolt (`SR-910 Longshot`) with sonic wake VFX */
  isAntiMaterielRail?: boolean;
  /** Optional count of airburst sub-shells spawned on impact (`M-520 Siege Mortar`) */
  airburstSubCount?: number;
  /** True when projectile uses a deterministic target-locked parabolic arc that always lands at `z = 2` on expiry */
  isIndirectLob?: boolean;
  /** Launch altitude (`z`) for deterministic parabolic lobs */
  lobStartZ?: number;
  /** Peak arc height added above the linear chord between `lobStartZ` and ground (`z = 2`) */
  lobArcHeight?: number;
  /** Optional locked enemy ID for soft terminal tracking & orbital guidance */
  targetEntityId?: number;
  /** Optional lingering ground hazard spawned at projectile impact (`CL-850 Tempest`, `Meteoric Caster`) */
  spawnHazardOnImpact?: {
    kind: ActiveHazardZoneKind;
    radiusPx: number;
    durationSec: number;
    damagePerTick: number;
    tickIntervalSec?: number;
    slowMult?: number;
    pullStrengthPx?: number;
    color?: string;
  };
  onImpact?: (x: number, y: number, z: number, state: OrionState) => void;
}

/**
 * Visual & behavioral family for lingering area-denial ground hazard zones.
 */
export type ActiveHazardZoneKind =
  | 'tempest_storm'
  | 'tempest_wall'
  | 'static_line'
  | 'scorch_crater'
  | 'plasma_field';

/**
 * Active lingering ground hazard zone (e.g., `CL-850 Tempest` storm-pod, Squall Seed,
 * Stormfront Line, Eye of the Tempest, or `Meteoric Caster` scorch crater).
 */
export interface ActiveHazardZone {
  id: string;
  kind: ActiveHazardZoneKind;
  x: number;
  y: number;
  radiusPx: number;
  remainingSec: number;
  maxDurationSec: number;
  damagePerTick: number;
  tickIntervalSec: number;
  tickTimer: number;
  /** Enemy movement speed multiplier inside the zone (`< 1.0` slows targets) */
  slowMult?: number;
  /** Inward radial vortex pull speed (`px/s`) toward zone center */
  pullStrengthPx?: number;
  /** Optional pursuit speed (`px/s`) drifting storm hazards toward nearby hostiles (unlocked via tracking feats) */
  seekSpeedPx?: number;
  /** Optional linear drift velocity (`px/s`) for moving Stormfront walls */
  vx?: number;
  vy?: number;
  color: string;
  isPlayer: boolean;
  damageType: DamageType;
}

/**
 * Visual & behavioral family for delayed orbital sky-strike telegraphs (`ARC-950 Starfall`).
 */
export type DelayedOrbitalStrikeKind =
  | 'sky_bolide'
  | 'falling_star'
  | 'twin_comet'
  | 'meteor_shower'
  | 'orbital_bolide'
  | 'flare_ring';

/**
 * Queued delayed orbital meteor strike with shrinking ground-paint reticle telegraph.
 */
export interface DelayedOrbitalStrike {
  id: string;
  x: number;
  y: number;
  radiusPx: number;
  delayRemainingSec: number;
  maxDelaySec: number;
  damage: number;
  damageType: DamageType;
  color: string;
  isPlayer: boolean;
  kind: DelayedOrbitalStrikeKind;
  impulseJ?: number;
  durShredMult?: number;
  /** Optional target entity ID tracked while the reticle is still open */
  targetEntityId?: number;
  /** Optional reticle pursuit speed (`px/s`) unlocked by Tree 5 Branch C guidance feats */
  trackSpeedPx?: number;
}

/**
 * Scheduled follow-up strike or projectile shot belonging to a multi-hit Action 2–5 skill.
 * Executed sequentially by `updatePendingMultiHitSteps` with weight-paced pauses.
 */
export interface PendingMultiHitStep {
  /** Remaining delay in seconds before this hit/shot executes */
  delaySec: number;
  /** Room ID where the skill started; clears automatically on room transition */
  originRoom: string;
  /** Source weapon ID for trail/VFX profiling */
  weaponId: string;
  /** Weapon moveset slot index (1..4 corresponds to Actions 2..5) */
  slot: 1 | 2 | 3 | 4;
  /** Originating limb/mount so follow-up swings keep animating only the active hand */
  actionHand?: 'main' | 'side' | 'twin' | 'dorsal' | 'guard' | 'utility';
  /** Active weapon weight class for distinct body lean and recoil */
  weightClass?: 'light' | 'medium' | 'heavy';
  /** Whether this step performs a melee swing or fires a ranged projectile */
  kind: 'melee' | 'ranged';
  /** 0-based index inside the multi-hit sequence */
  stepIndex: number;
  /** Total hit count in the sequence */
  totalSteps: number;
  /** True on the final hit of a multi-hit combo for stronger visual/audio accent */
  isFinisher: boolean;
  /** Authored damage for this individual hit/shot (already scaled by overdrive) */
  damage: number;
  /** Damage type for this step */
  damageType: DamageType;
  /** Held-weapon pose & trail style (`slash`, `chop`, `thrust`, `bash`, `slam`, `volley`) */
  style: ActionEffectStyle;
  /** Alternated swing polarity for visual contrast between consecutive strikes */
  flipDir: boolean;
  /** Angular offset relative to live aim vector (radians) */
  angleOffsetRad: number;
  /** Reach / radius in pixels */
  reachPx: number;
  /** Directional arc span in radians */
  arcSpanRad: number;
  /** Corridor width for thrust/slam zones */
  corridorWidthPx?: number;
  /** Outer trail color */
  trailColor: string;
  /** Core highlight color */
  coreColor: string;
  /** Hitstun duration on melee hit */
  stunSec: number;
  /** Knockback/pull distance on melee hit */
  knockbackDist: number;
  /** Extra armor durability dent */
  extraArmorDent: number;
  /** Optional Layer 1 shield bypass ratio (`0..1`) */
  shieldBypassRatio?: number;
  /** Optional Layer 1 shield damage multiplier */
  guardBreakShieldMult?: number;
  /** Optional displacement mechanic */
  displacementKind?: 'standard' | 'hook_pull' | 'shield_bypass' | 'heavy_shove';
  /** Optional callout label shown on the final or key strike */
  calloutLabel?: string;
  /** Ranged projectile launch speed */
  speed?: number;
  /** Ranged projectile lifetime */
  life?: number;
  /** Ranged projectile radius */
  radius?: number;
  /** Ranged projectile vertical lob velocity */
  vz?: number;
  /** Ranged projectile visual shape */
  visualShape?: OrionProjectile['visualShape'];
  /** Ranged wave width */
  waveSpanPx?: number;
  /** Ranged beam length */
  beamLengthPx?: number;
  /** Ranged arc chain jump count */
  chainCount?: number;
  /** Ranged arc chain search radius */
  chainRangePx?: number;
  /** Ranged pierce count */
  pierceRemaining?: number;
  /** Ranged homing turn rate */
  homingStrength?: number;
  /** Ranged projectile mass for Inertia v0 */
  projectileWeight?: number;
  /** True if ranged shot triggers an AoE blast crater on impact */
  isExplosive?: boolean;
  /** AoE blast radius on impact */
  aoeRadiusPx?: number;
  /** AoE splash damage on impact */
  aoeDamage?: number;
  /** Optional bonus-source visual tint tag */
  bonusSource?: BonusEffectSource;
}

/**
 * Type contract for `OrionParticle` (orion particle) in `combat.ts`.
 */
export interface OrionParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  label?: string;
  fade?: boolean;
  /** Optional Tactical VFX particle archetype tag */
  vfxKind?: TacticalParticleKind;
  /** Optional weapon category hint for Tactical VFX impact rendering */
  weaponCategory?: VfxWeaponCategory;
  /** Optional damage type hint for Tactical VFX impact rendering */
  damageType?: DamageType;
}

/**
 * Type contract for `OrionCombatContext` (orion combat context) in `combat.ts`.
 */
export interface OrionCombatContext {
  state: OrionState;
  sound: SoundSystem;
  spawnParticles: (
    x: number,
    y: number,
    z: number,
    count: number,
    color: string,
    label?: string
  ) => void;
  say: (text: string) => void;
}

/**
 * Type contract for `OrionExecutionContext` (orion execution context) in `combat.ts`.
 */
export interface OrionExecutionContext {
  say: (text: string) => void;
  sound: SoundSystem;
  onToast?: (toast: PickupToastDescriptor) => void;
}

/**
 * Type contract for `OrionActionSourceCategory` (orion action source category) in `combat.ts`.
 */
export type OrionActionSourceCategory =
  | 'weapon'
  | 'hardware'
  | 'reactor'
  | 'utility'
  | 'belt';

/**
 * Type contract for `OrionActionTemplate` (orion action template) in `combat.ts`.
 */
export interface OrionActionTemplate {
  id: string;
  name: string;
  shortLabel: string;
  sourceCategory: OrionActionSourceCategory;
  sourceLabel: string;
  hardwareSlot?: 'Head' | 'Torso' | 'Arms' | 'Legs' | 'Reactor' | 'Utility' | 'Belt';
  weaponSkillSlot?: 1 | 2 | 3 | 4;
  weaponId?: string;
  itemId?: string;
  beltSlotIndex?: 0 | 1 | 2 | 3;
  traitLineId?: TraitLine;
  sortOrder?: number;
  description: string;
  tellDurationSec?: number;
  actionDurationSec?: number;
  cooldownSec?: number;
  isChain?: boolean;
  noReload?: boolean;
  ammoCount?: number;
  internalCharges?: number;
  internalCycleSec?: number;
  isChargeable?: boolean;
  maxChargeSec?: number;
  comboSequence?: MeleeComboStepSpec[];
  comboResetWindowSec?: number;
  activeDurationSec?: number;
  reloadDurationSec?: number;
  isBlock?: boolean;
  heatCost?: number; // Negative values vent heat
  actionEnergyCost?: number;
  channelEnergyPerSec?: number;
  damage?: number;
  damageType?: DamageType;
  damageFamily?: DamageFamily;
  range?: number;
  /** Optional embedded Base64 PNG icon for hardware/skill displays */
  iconSprite?: Base64SpriteConfig;
}

/**
 * Type contract for `OrionActionDescriptor` (orion action descriptor) in `combat.ts`.
 */
export interface OrionActionDescriptor extends OrionActionTemplate {
  tellDurationSec: number;
  actionDurationSec: number;
  cooldownSec: number;
  heatCost: number; // Negative values vent heat
  damage: number;
  damageType: DamageType;
  damageFamily: DamageFamily;
  range: number;
}

/**
 * Type contract for `OrionAssignedActions` (orion assigned actions) in `combat.ts`.
 */
export interface OrionAssignedActions {
  L: string; // Default: 'weapon_swap'
  R: string; // Default: 'weapon_skill_2'
  B?: string; // Default: 'booster_dash'
}
