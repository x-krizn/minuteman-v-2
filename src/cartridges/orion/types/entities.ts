/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { InertiaOutcomeBand, OrionCombatContext } from './combat';
import type {
  ArmorState,
  ArmorType,
  Base64SpriteConfig,
  DamageType,
  FrameLoadCapacity,
  FrameState,
  LootEntry,
  OrionDir,
  ShieldState,
} from './common';
import type { OrionState } from './state';

/**
 * Canonical tactical combat maneuver identifiers executed by Belldor enemies via `enemyTacticalAI.ts`.
 */
export type EnemyTacticalManeuverId =
  | 'primary_strike'
  | 'flank_ambush'
  | 'mire_surge'
  | 'corrosive_spit'
  | 'suppression_burst'
  | 'guard_break_slam'
  | 'shield_charge'
  | 'corona_pulse'
  | 'counter_lunge'
  | 'radiant_cleave'
  | 'aux_volley'
  | 'avalanche_surge'
  | 'execution_lunge'
  | 'arcane_blink_burst'
  | 'arcane_lance'
  | 'acid_barrage'
  | 'abyssal_slam'
  | 'brood_call'
  | 'feint_step'
  | 'flask_mend'
  | 'vigil_cleave'
  | 'sarissa_thrust'
  | 'sarissa_charge'
  | 'shield_bash_strike'
  | 'counter_brace';

/**
 * Canonical Equipment, Hardware, Component, Gemstone, and Active Feat Loadout for an enemy combatant.
 * Governs both live combat behavior (weapon movesets, shield/armor stats, active feat modifiers)
 * and direct loadout-driven drop tables upon defeat.
 */
export interface EnemyEquipmentLoadout {
  /** Primary Main Hand weapon ID (`slot1`) */
  mainWeaponId: string;
  /** Optional Side Hand weapon or Class III Physical Shield ID (`slot2`) */
  sideWeaponId?: string | null;
  /** Optional Dorsal Aux Carrier or Class II Advanced Energy Shield ID (`slot3`) */
  auxWeaponId?: string | null;
  /** Optional additional variant weapons carried in this archetype's field kit (eligible for loadout drops) */
  variantWeaponIds?: string[];
  /** Exterior Armor & Internal Sub-System hardware IDs equipped on this enemy's chassis */
  hardwareIds: string[];
  /** Bespoke Weapon Component IDs (`wmod_*`, looted field salvage) installed on the enemy's weapons */
  installedComponentIds: string[];
  /** Canonical Gemstone IDs socketed into the enemy's weapons and hardware */
  socketedGemIds: string[];
  /** Active Feat & Martial Discipline IDs (`Trees 0–5` & `MD-1.1..MD-6.5C`) enacted in combat */
  activeFeatIds: string[];
  /** Optional active Historical Specialist Martial Codex ID (`S-01..S-18`) */
  activeCodexId?: string | null;
  /** Emergent Historical Meta-Class / Tactical Doctrine title */
  doctrineTitle: string;
  /** Optional Cyclopean Dwarf Forge Armor Blueprint ID (`bp_armor_*`) unlocked on kill when this enemy wears Sets 12–15 (`forge_blueprint`) */
  blueprintDropId?: string;
  /** Base probability (`0.0..1.0`) to roll an equipment/component drop from this enemy's loadout on defeat */
  dropBaseChance?: number;
}

/**
 * Enemy / NPC / Spirit Entity.
 */
export interface EnemyEntity {
  id: number;
  type: string;
  name: string;
  x: number;
  y: number;
  z: number;
  vz: number;
  shields: ShieldState;
  armor: ArmorState;
  frame: FrameState;
  /** Optional enemy Reactor Energy pool for Class II Energy Shield parity (`CODE_RULES.md §11.4`). */
  energy?: number;
  /** Optional enemy maximum Reactor Energy capacity. */
  maxEnergy?: number;
  /** Optional enemy passive Reactor Energy generation per second. */
  energyRegenPerSec?: number;
  /** Optional enemy `0E` power-trip lockout timer in seconds (`0.45s`). */
  powerTripTimer?: number;
  /** Optional queued emergency reboot ratio (`0.15` base, `0.25` with Flash-Reboot Capacitor) applied when `powerTripTimer` ends. */
  pendingRebootEnergyRatio?: number;
  /** Optional enemy Reactor Heat value for thermal coupling parity. */
  heat?: number;
  /** Optional enemy maximum Reactor Heat capacity. */
  maxHeat?: number;
  dir: OrionDir;
  speed: number;
  damage: number;
  damageType: DamageType;
  stun: number;
  hurt: number;
  t: number;
  state: 'idle' | 'patrol' | 'windup' | 'attack' | 'recovery' | 'stagger';
  stateTimer: number;
  /** Initial duration of the active enemy state (used for normalized multi-frame animation progress) */
  stateMaxTimer?: number;
  /** Active combat flash-frame tint color */
  flashColor?: string;
  /** Remaining combat flash-frame timer in seconds */
  flashTimer?: number;
  /** Initial combat flash-frame duration in seconds */
  flashMaxTimer?: number;
  /** Semantic flash-frame effect kind ('sweet' | 'hit' | 'armor_deflect' | 'armor_shred' | 'shield' | 'shield_break' | 'parry' | 'stagger' | 'ready') */
  flashKind?: string;
  attackCd: number;
  tellRadius?: number;
  isFlying?: boolean;
  emissiveColor?: string;
  // Belldor Stage 1 & 2 AI State
  isSubmerged?: boolean; // Bog Wurm / Lady of the Lake submerged stealth
  hitsLanded?: number; // Bors stacking +10% damage per hit landed
  enraged?: boolean; // Bors <50% HP Grail Enrage
  faction?: 'hostile' | 'camelot' | 'orc' | 'npc' | 'poe';
  npcDisposition?: 'calm' | 'linger' | 'feral';
  /** Named Border Town NPC persona identifier ('garrick' | 'aldous' | 'mirella' | 'oswin' | 'elspeth' | 'caelum' | 'hale' | 'guard' | 'civilian') */
  npcRoleId?: string;
  /** Border Town AI survival law ('civilian_non_combat' never attacks unless struck first; 'militant_guard' defends against orc raiders) */
  npcAiClass?: 'civilian_non_combat' | 'militant_guard';
  /** True only when the pilot directly strikes this NPC first */
  provokedByPlayer?: boolean;
  isLoyalist?: boolean;
  lingerTimer?: number;
  attackAngle?: number;
  hasStruckThisAttack?: boolean;
  spawnKey?: string;
  /** True if this enemy is a runtime boss (such as a Border Town Wave 5 Raid Boss) */
  isBoss?: boolean;
  /** True if this enemy is a max-depth Æther Fog Boss whose defeat clears the fog and returns the pilot to the main path */
  isFogBoss?: boolean;
  /** Æther Fog depth (1 .. clvl + 1) or Off-Path chunk distance where this enemy was spawned, used for loot/gem drop scaling */
  fogDepth?: number;
  /** Continuous off-path Æther Fog intensity multiplier at spawn (scales loot, essence, and gem drops) */
  fogIntensity?: number;
  /** True if spawned in the deep off-path soft-cap abyss zone */
  isAbyssElite?: boolean;
  /** True if this enemy guards a random deep-fog dungeon entrance */
  isDungeonGuardian?: boolean;
  /** Runtime velocity & Inertia System (`inertia-v0.md`) state */
  vx?: number;
  vy?: number;
  prevX?: number;
  prevY?: number;
  knockbackVx?: number;
  knockbackVy?: number;
  currentMu?: number;
  baseWeight?: number;
  effectiveWeight?: number;
  stability?: number;
  hitstopTimer?: number;
  /** Remaining grounded knockdown duration in seconds when excess impulse floors the enemy in place */
  knockdownTimer?: number;
  lastInertiaOutcome?: InertiaOutcomeBand;
  lastInertiaOutcomeTimer?: number;
  /** Enemy Light / vision radius in tiles (defaults to 5 tiles = 80px) */
  visionRadiusTiles?: number;
  /** True when slain by Knives of the Lake of Fire (permanently disables resurrection/self-repair triggers) */
  preventResurrection?: boolean;
  /** Remaining petrification hard-lock freeze duration in seconds from Aegis of the Gorgon */
  petrifiedTimer?: number;
  /** Remaining Stone-Hardened petrification immunity duration in seconds after thawing from Gorgon's Gaze */
  petrifyImmunityTimer?: number;
  /** Remaining blinded duration in seconds from Glance of the Gatekeeper */
  blindedTimer?: number;
  /** v2.1.1 §3: Hard Crowd Control application count within the 6.0s rolling DR window (0..2) */
  ccDrCount?: number;
  /** v2.1.1 §3: Remaining seconds in the 6.0s rolling Crowd Control Diminishing Returns window */
  ccDrWindowTimer?: number;
  /** v2.1.1 §3: Remaining seconds of 3.0s Unstoppable Grace after 3rd Hard CC within 6.0s */
  unstoppableTimer?: number;
  /** Canonical equipped weapon, hardware, component, gem, and active feat loadout */
  equipmentLoadout?: EnemyEquipmentLoadout;
  /** Current combo step index (0..N-1) when executing weapon moveset combos */
  comboStepIndex?: number;
  /** Remaining seconds of active frontal physical shield guard or stance defense */
  activeGuardTimer?: number;
  /** True when enemy's 2.A3 Selfless Sacrifice or lethal-save feat has already triggered */
  selflessSacrificeUsed?: boolean;
  /** Currently telegraphed or executing tactical maneuver identifier */
  activeManeuverId?: EnemyTacticalManeuverId;
  /** Per-maneuver cooldown timers in seconds for tactical AI decisions */
  tacticalCooldowns?: Record<string, number>;
  /** Preferred lateral flanking/strafing direction (`1` clockwise, `-1` counter-clockwise) */
  tacticalStrafeDir?: 1 | -1;
  /** Remaining timer before flipping tactical strafe direction */
  tacticalStrafeTimer?: number;
  /** Active windup tell accent color for the current tactical maneuver */
  tacticalTellColor?: string;
  /** Damage multiplier enacted by the active tactical maneuver */
  activeManeuverDamageMult?: number;
  /** Inertia & guard-posture impulse multiplier enacted by the active tactical maneuver */
  activeManeuverImpulseMult?: number;
  /** Current boss encounter phase (`1` standard, `2` escalated Phase-2 overdrive) */
  bossPhase?: 1 | 2;
  /** Total health bars for true multi-bar bosses (e.g. `2` for Sir Bedivere `200 + 200 = 400` HP) */
  bossPhaseMaxBars?: number;
  /** Remaining health bars before final defeat (`2` -> `1` on Phase 2 transition -> `0` on kill) */
  bossPhaseBarsRemaining?: number;
  /** Difficulty tier for multi-tier instance bosses (`discover` Lv 15, `norm` Lv 20, `hard` Lv 25, `hell` 2× Lv 20) */
  bossTier?: 'discover' | 'norm' | 'hard' | 'hell';
  /** True once a boss discards their physical shield (e.g. Sir Bedivere Phase 2 2H Sarissa switch) */
  bossShieldDropped?: boolean;
  /** Simulated boss Reactor Heat (`0..bossHeatMax`) used by Hard (Lv 25) Over-Torque Heat engine (`3.A1`–`3.A3`) */
  bossHeat?: number;
  /** Maximum boss Reactor Heat capacity (`100` standard, `115` with `radiant_overflow`) */
  bossHeatMax?: number;
  /** Active `3.A1 Overclock Guard` damage reduction timer in seconds (`+30%` DR on vent) */
  bossOverclockDrTimer?: number;
  /** Cooldown in seconds before `3.A1 Overclock Guard` can trigger again */
  bossHeatVentCd?: number;
  /** True once Sir Bedivere consumes his `TI Lightwell Recovery System` (`Action 6`) charge */
  bossLightwellUsed?: boolean;
  /** Active combo chain step counter for multi-hit boss sequences */
  bossComboStep?: number;
  /** True while executing a `0.34s` Timed Parry or `Counter-Brace` guard stance */
  bossParryWindowTimer?: number;
  /** Optional queued follow-up maneuver ID executed immediately after a Phase-2 opening attack */
  comboChainPending?: EnemyTacticalManeuverId | null;
  /** Remaining cooldown in seconds before a brood-capable boss may summon reinforcements */
  broodSummonCd?: number;
  /** Remaining finite self-mend flask charges (`1` for Orc Scouts; `0` once consumed) */
  healCharges?: number;
  /** Cooldown in seconds after taking damage or being interrupted before another mend cast may start */
  healLockoutTimer?: number;
  /** True while actively performing a stationary, interruptible Mend Flask channel */
  isChannelingHeal?: boolean;
  /** Remaining seconds since last incoming hit (blocks mid-combo regeneration and submerged mending) */
  recentDamageTimer?: number;
  /** Last observed sum of Shield + Armor + Frame used to detect any incoming damage for heal-channel interruption */
  lastTrackedDefenseTotal?: number;
  /** Remaining seconds an Orc raider stays locked onto the player after taking damage or entering close range */
  raidPlayerAggroTimer?: number;
  /** Cached tile-grid BFS waypoints for navigating around buildings, torches, and doorways */
  cachedPathWaypoints?: Array<{ tx: number; ty: number }>;
  /** Target room+tile cache key for invalidating cachedPathWaypoints */
  cachedPathTargetKey?: string;
  /** Remaining cooldown seconds before recomputing cachedPathWaypoints */
  cachedPathTimer?: number;
}

/**
 * Enemy Wiki Definition (Self-Contained Entity Module Contract).
 */
export interface EnemyWikiDefinition {
  type: string;
  name: string;
  spawnChar?: string;
  faction?: 'hostile' | 'camelot' | 'orc' | 'npc' | 'poe';
  defaultZ?: number;
  isFlying?: boolean;
  tellRadius?: number;
  emissiveColor?: string;
  companionSpawnType?: string;
  companionSpawnChar?: string;
  description: string;
  lore: string;
  shields: { type: 'energy' | 'physical'; capacity: number };
  armor: { type: ArmorType; threshold: number; rating: number; durability: number };
  frameIntegrity: number;
  speed: number;
  damage: number;
  damageType: DamageType;
  tellDurationSec: number;
  attackCooldownSec: number;
  /** Optional enemy Light / vision radius in tiles (defaults to 5 tiles = 80px) */
  visionRadiusTiles?: number;
  /** Optional enemy frame weight class for Inertia System (`inertia-v0.md`) */
  weightClass?: FrameLoadCapacity;
  /** Optional numeric frame mass (`m`) override for Inertia System (`inertia-v0.md`) */
  baseWeight?: number;
  /** Optional numeric frame stability (`S`) override for Inertia System (`inertia-v0.md`) */
  baseStability?: number;
  /** Optional melee attack weight (`m_attack`) for Inertia System (`inertia-v0.md`) */
  attackWeight?: number;
  /** Optional melee attack speed (`v_attack`) for Inertia System (`inertia-v0.md`) */
  attackSpeed?: number;
  /** Optional melee commitment factor (`0..1`) for Inertia System (`inertia-v0.md`) */
  commitment?: number;
  /** Optional ranged projectile weight (`m_projectile`) for Inertia System (`inertia-v0.md`) */
  projectileWeight?: number;
  lootTable: LootEntry[];
  /** Optional enemy-specific equipment & weapon drop pool */
  equipmentLootPool?: string[];
  /** Base chance (0..1) for this enemy to drop a weapon/equipment piece from its pool */
  equipmentDropChance?: number;
  /** Canonical equipped weapon, hardware, component, gem, and active feat loadout */
  equipmentLoadout?: EnemyEquipmentLoadout;
  /** Optional embedded Base64 PNG sprite or grid animation/directional spritesheet */
  sprite?: Base64SpriteConfig;
  shouldSkipSpawn?: (state: OrionState) => boolean;
  customSpawnSetup?: (
    state: OrionState,
    px: number,
    py: number,
    spawnCountOfType: number
  ) => Partial<EnemyEntity>;
  onDeath?: (state: OrionState, e: EnemyEntity, ctx: OrionCombatContext) => void;
  render25D?: (
    g: CanvasRenderingContext2D,
    e: EnemyEntity,
    state: OrionState,
    ey: number,
    isHurt: boolean,
    isWindup: boolean
  ) => boolean | void;
  update: (
    rooms: Record<string, string[]>,
    state: OrionState,
    e: EnemyEntity,
    dt: number
  ) => void;
}

/**
 * Type contract for `PickupEntity` (pickup entity) in `entities.ts`.
 */
export interface PickupEntity {
  id: number;
  x: number;
  y: number;
  z: number;
  vz: number;
  kind: 'scrap' | 'key' | 'kit' | 'item';
  itemId?: string;
  value: number;
  color: string;
  t: number;
}
