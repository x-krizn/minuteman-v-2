/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type {
  ActionEffectStyle,
  BladeTrailEffect,
  InertiaModifiers,
  InertiaOutcomeBand,
  OrionAssignedActions,
  OrionParticle,
  OrionProjectile,
} from './combat';
import type {
  ArmorState,
  FrameLoadCapacity,
  FrameState,
  LevelBand,
  OrionDir,
  ReactorFamily,
  ReactorSystemState,
  ShieldState,
  TraitLine,
  WeaponWeightClass,
} from './common';
import type { EnemyEntity, PickupEntity } from './entities';
import type {
  FeatTier,
  GemId,
  LoadPenaltySummary,
  OrionEquipmentSlots,
  PilotSkillId,
  PilotSkillProgress,
} from './equipment';
import type { AetherFogGraphState, DungeonProgressionMode } from './world';

/**
 * Persistent lifetime pilot service record and per-bestiary-entry kill telemetry.
 */
export interface OrionPilotStats {
  /** Total accumulated session playtime in seconds while this pilot is loaded */
  playtimeSeconds: number;
  /** Lifetime defeated enemy count across all base archetypes and variants */
  totalKills: number;
  /** Lifetime frame destruction / death reboot count */
  totalDeaths: number;
  /** Per-enemy kill counts keyed by canonical bestiary entry ID (`type` or `type__variant`) */
  enemyKills: Record<string, number>;
}

/**
 * Type contract for `OrionSavedPilotEntry` (orion saved pilot entry) in `state.ts`.
 */
export interface OrionSavedPilotEntry {
  pilotId: string;
  pilotName: string;
  traitLine: TraitLine;
  frameModel: string;
  reactor: ReactorFamily;
  level: number;
  areaId: string;
  room: string;
  tutorialActive: boolean;
  updatedAt: number;
  /** Accumulated character playtime in seconds recorded on this save */
  playtimeSeconds?: number;
  /** Lifetime enemy kill count recorded on this save */
  totalKills?: number;
  /** Lifetime death count recorded on this save */
  totalDeaths?: number;
  savedDataJson: string;
}

/**
 * Type contract for `OrionGlidePhase` (orion glide phase) in `state.ts`.
 */
export type OrionGlidePhase = 'idle' | 'windup' | 'glide' | 'boost' | 'winddown';

/**
 * Master Player / Orion State.
 */
export interface OrionState {
  pilotId?: string;
  regionId?: string;
  areaId: string;
  mapId?: string;
  biomeId?: string;
  room: string;
  rx: number;
  ry: number;
  discoveredWaystations?: string[];
  discoveredWaygates?: string[];

  // 2.5D Position & Height
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  onGround: boolean;
  dir: OrionDir;
  faceX: number;
  faceY: number;
  t: number;
  /** Magic-current glide animation phase ('idle' | 'windup' | 'glide' | 'boost' | 'winddown') */
  glidePhase?: OrionGlidePhase;
  /** Active 0-based sprite column (0 = Frame 1 Idle, 1 = Frame 2, 2 = Frame 3 Glide, 3 = Frame 4 Boost/Apex) */
  glideFrame?: 0 | 1 | 2 | 3;
  /** Step index within the active windup, sustained glide cadence, or weight-scaled wind-down sequence */
  glideStepIndex?: number;
  /** Elapsed time in seconds within the current glide animation step */
  glideStepTimer?: number;
  /** Weight-scaled recovery frame sequence (0-based columns) for the active wind-down phase */
  glideRecoveryFrames?: Array<0 | 1 | 2 | 3>;
  /** Residual X velocity during weight-scaled stopping inertia */
  glideInertiaVx?: number;
  /** Residual Y velocity during weight-scaled stopping inertia */
  glideInertiaVy?: number;
  /** Physical displacement velocity from incoming Inertia impulse (`Δv = J / m_eff`) or recoil */
  knockbackVx?: number;
  knockbackVy?: number;
  /** Remaining duration of weapon recoil movement restriction (`Δv_recoil_eff / (k2 * S)`) */
  recoilRestrictionTimer?: number;
  /** Active movement speed multiplier during weapon recoil restriction */
  recoilSpeedMult?: number;
  /** Active hitstop freeze-frame timer in seconds */
  hitstopTimer?: number;
  /** Spawn / reboot grace period timer in seconds during which enemies cannot aggro onto the player */
  spawnGraceTimer?: number;
  /** Active stagger/knockback recovery timer in seconds (`Δv_eff / (k2 * S)`) */
  staggerRecoveryTimer?: number;
  /** Active grounded knockdown timer in seconds when excess impulse floors the mech */
  knockdownTimer?: number;
  /** v2.1.1 §3: Hard Crowd Control application count within the 6.0s rolling DR window (0..2) */
  ccDrCount?: number;
  /** v2.1.1 §3: Remaining seconds in the 6.0s rolling Crowd Control Diminishing Returns window */
  ccDrWindowTimer?: number;
  /** v2.1.1 §3: Remaining seconds of 3.0s Unstoppable Grace after 3rd Hard CC within 6.0s */
  unstoppableTimer?: number;
  /** Current directional forward momentum fraction `μ` (0..1) */
  currentMu?: number;
  /** Current base frame + loadout weight `m` */
  baseWeight?: number;
  /** Current effective weight `m_eff = m * (1 + μ)` */
  effectiveWeight?: number;
  /** Current frame stability `S` (governs shrug-off deadband `k1 * S` and recovery `k2 * S`) */
  stability?: number;
  /** Most recent collision outcome band (`none` | `flinch` | `stagger` | `knockback` | `knockdown`) */
  lastInertiaOutcome?: InertiaOutcomeBand;
  /** Visual feedback timer for the most recent inertia outcome */
  lastInertiaOutcomeTimer?: number;
  /** Last raw physical velocity change `Δv = J / m_eff` */
  lastImpactDv?: number;
  /** Last stability-reduced reaction severity `Δv_eff = max(0, Δv - k1 * S)` */
  lastImpactDvEff?: number;
  /** Optional external modifiers for Weight `m` and Stability `S` (feats, mods, Anchored state) */
  inertiaModifiers?: InertiaModifiers;
  /** Viewport camera top-left offset in world pixels (smoothly clamped to room bounds, or centered if smaller) */
  camX?: number;
  camY?: number;
  camRoomId?: string;

  // Pilot & Trait Line Identity
  pilotName: string;
  traitLine: TraitLine;
  reactor: ReactorFamily;

  // Level & Progression (LOCKED: Static stats law, 1-20 unlocks slots)
  level: number;
  heat: number;
  maxHeat: number;
  /** Grace delay in seconds after attacking or dashing before passive reactor heat dissipation resumes */
  heatDecayDelayTimer?: number;
  energy: number;
  maxEnergy: number;
  /** v2.1 Dynamic Reactor & Energy Bus runtime state */
  reactorSystem?: ReactorSystemState;

  // The Three Defense Layers
  shields: ShieldState;
  armor: ArmorState;
  frame: FrameState;

  // Weapon Sets & Weapon Swap
  equippedWeapons: string[]; // [slot 1, slot 2]
  activeWeaponIndex: number;
  weaponSwapCooldown: number; // 5.0s global cooldown

  // Weapon State, Ammo, Bow Charge & Fluid Melee Combo
  ammo: number; // e.g. 18 for Gladius (2x basic attack ammo)
  maxAmmo: number;
  isReloading: boolean;
  reloadTimer: number;
  reloadDuration: number;
  skillCooldowns: number[]; // Cooldowns for Skills 0..4
  /** True while holding [X] to draw & charge a single-shot Bow */
  isChargingBow?: boolean;
  /** Elapsed draw charge time in seconds on the active Bow */
  bowChargeTimer?: number;
  /** Target draw duration in seconds for 100% Bow charge */
  bowMaxChargeSec?: number;
  /** Charge ratio (0..1) captured on Bow release for the queued release shot */
  pendingBowChargeRatio?: number;
  /** Current 0-based combo step in the active melee weapon's fluid moveset */
  meleeComboStep?: number;
  /** Remaining idle window in seconds before the melee combo resets to Step 0 */
  meleeComboResetTimer?: number;
  /** Brief internal sequence reset cooldown in seconds after completing a melee combo finisher */
  meleeSequenceCooldownTimer?: number;
  /** Remaining internal per-shot charges for ranged skills (Slots 1..4) before long cooldown */
  skillInternalAmmo?: Record<string, number>;

  // Active Skill / Action Windup & Tell
  activeSkillSlot: number | null;
  activeActionId?: string | null;
  activeSkillCooldownKey?: string | null;
  /** Authoritative move style (`slash`, `chop`, `thrust`, `slam`, `bash`, etc.) for the active attack/skill */
  activeMoveStyle?: ActionEffectStyle | null;
  /** Originating hand/mount (`main` | `side` | `twin` | `dorsal` | `guard` | `utility`) for strict limb animation isolation */
  activeActionHand?: 'main' | 'side' | 'twin' | 'dorsal' | 'guard' | 'utility' | null;
  /** Weight class (`light` | `medium` | `heavy`) of the currently acting weapon for body lean/recoil scaling */
  activeActionWeight?: 'light' | 'medium' | 'heavy';
  /** Alternating swing polarity for multi-hit melee animations */
  activeSwingFlip?: boolean;
  /** Pending staggered strikes or shots from multi-hit Actions 2–5 */
  pendingMultiHitSteps?: import('./combat').PendingMultiHitStep[];
  skillTellTimer: number;
  /** Initial tell duration of the active skill/attack (for normalized multi-frame windup animation) */
  skillTellMaxTimer?: number;
  skillActionTimer: number;
  /** Initial active/recovery duration of the active skill/attack (for normalized multi-frame strike/follow-through animation) */
  skillActionMaxTimer?: number;
  /** Active player combat flash-frame tint color */
  flashColor?: string;
  /** Remaining player combat flash-frame duration in seconds */
  flashTimer?: number;
  /** Initial player combat flash-frame duration in seconds */
  flashMaxTimer?: number;
  /** Semantic player flash-frame effect kind ('sweet' | 'hit' | 'armor_deflect' | 'armor_shred' | 'shield' | 'shield_break' | 'parry' | 'stagger' | 'ready') */
  flashKind?: string;

  // Assignable L & R Multi-Source Actions & Separate Per-Skill Cooldown/Active/Reload Tracking
  assignedActions: OrionAssignedActions;
  actionCooldowns: Record<string, number>;
  skillActiveTimers?: Record<string, number>;
  skillReloadTimers?: Record<string, number>;
  blockTimer?: number;
  isHoldingBlock?: boolean;
  blockHoldTimer?: number;
  blockingWeaponId?: string | null;
  overdriveTimer?: number;
  opticMarkTimer?: number;
  /** Remaining duration in seconds of the 0.75s Revealed debuff (Phantom Sniper: cannot enter or maintain stealth while > 0) */
  revealedTimer?: number;
  /** Remaining duration in seconds of the 2.5s Veil of Mercy self-only -15% incoming damage reduction after stealth entry */
  stealthDrTimer?: number;
  /** Remaining 14s internal cooldown in seconds for Aegis of the Gorgon's petrifying glare */
  gorgonGazeCooldownTimer?: number;
  /** Remaining duration in seconds of Reactor Thermal Lockout (triggered at 100% Heat; blocks skills & dash and slows basic attacks until vented) */
  thermalLockoutTimer?: number;

  // Target Lock-On & Multi-Function Input State
  lockedTargetId: number | null;
  combatInputTimers?: Record<'x' | 'y' | 'r' | 'l', number>;
  combatHoldTimers?: Record<'x' | 'y' | 'r' | 'l', number>;
  combatHoldTriggered?: Record<'x' | 'y' | 'r' | 'l', boolean>;
  combatTapPending?: Record<'x' | 'y' | 'r' | 'l', boolean>;
  combatDoubleTapPending?: Record<'x' | 'y' | 'r' | 'l', boolean>;
  combatQueuedChainShot?: boolean;
  combatActiveChain?: boolean;

  // Booster Kit / Mobility Kit [B] Spell-Focus (Tap Dash / Toggle Stance + Hold Continuous Boost)
  hasBoosterKit: boolean;
  isBoosterDashing: boolean;
  isContinuousBoosting?: boolean;
  bHoldTimer?: number;
  boosterTimer: number;
  boosterCooldown: number;
  boosterDirX: number;
  boosterDirY: number;
  /** Target burst speed (`px/s`) computed at dash/backstep launch so burst dashes cover 3–6 weight-scaled tiles cleanly */
  boosterBurstSpeed?: number;
  /** Currently toggled `'Toggleable'` Mobility Stance (`'shock_dampening' | 'wake_stabilizer' | 'artillery_assist' | null`) */
  activeMobilityStance?: 'artillery_assist' | 'shock_dampening' | 'wake_stabilizer' | null;
  /** Player-selected active `[B]` root lineage mode when multiple Tree 0 lineages are socketed */
  activeMobilityMode?:
    | 'aggressive'
    | 'guard'
    | 'siege'
    | 'stealth'
    | 'wake'
    | 'backstep'
    | null;
  /** Elapsed stationary time (`μ = 0`) in seconds for `Siege Outrigger` (`0.5s`) and T4 Siege nodes (`0.75s`) */
  stationaryAnchorTimer?: number;
  /** Remaining `0.25s` movement lockout timer when breaking deployed `Siege Outrigger` braces */
  outriggerMoveDelayTimer?: number;
  /** Stored origin point and remaining `1.5s` return window for `Phase Echo` (legacy / compatibility) */
  phaseEchoOrigin?: { x: number; y: number; z: number; timer: number; room?: string } | null;
  /** Remaining duration in seconds of `Sanctified Wake` / slow aura (`up to 6.0s`) */
  sanctifiedWakeTimer?: number;
  /** Remaining duration in seconds of dash / backstep invulnerability frames */
  dashIFrameTimer?: number;
  /** Remaining duration in seconds of `Shadow Step` optical stealth (`0.5s` base, up to `3.0s`+ with `Shadow Walk`/`Shadow Stride`) */
  darkMatterConcealmentTimer?: number;
  /** Remaining `0.5s` post-stealth grace window for `Ambush` / `Sneak Attack` */
  postStealthAmbushTimer?: number;
  /** Armor DUR repaired during the current stealth cycle (capped at `30 DUR` by `Shadow Stride`) */
  shadowStrideArmorRepaired?: number;
  /** Tracks whether `Shadow Stride` exit heat spike is armed for the current stealth cycle */
  shadowStrideExitHeatPending?: boolean;
  /** Remaining window in seconds after `Blink`/`Teleport` arrival for ranged/caster overlap */
  pendingPhaseArrivalOverlapTimer?: number;
  /** Remaining `6.0s` internal cooldown for `Shield Crash` (`b2`, T3) */
  shieldCrashCooldownTimer?: number;
  /** Enemy IDs already struck during the active dash (`1×` per target per dash for `Dash Strike`/`Shield Bash`) */
  dashHitTargetIds?: number[];
  /** Active `Juxtaposition` / `Juxtaposed` & `Refractive Afterimage` decoys */
  mobilityDecoys?: Array<{
    id: number;
    x: number;
    y: number;
    z: number;
    hp: number;
    maxHp: number;
    remainingSec: number;
    maxDurationSec: number;
    canAttack: boolean;
    attackCd: number;
    facingAngle: number;
    /** Authoritative move style of the decoy's last/active weapon strike */
    moveStyle?: import('./combat').ActionEffectStyle;
    /** Active attack animation countdown (`attackAnimDuration` -> `0`) driving decoy windup/snap/recovery */
    attackAnimTimer?: number;
    /** Total duration of the decoy's current attack animation cycle */
    attackAnimDuration?: number;
    /** True when the decoy's equipped Main Hand weapon fires projectiles rather than melee arcs */
    weaponIsRanged?: boolean;
    /** Optional tag distinguishing `juxtaposition` vs `afterimage` explosive decoys */
    decoyKind?: 'juxtaposition' | 'afterimage';
  }>;
  /** Monotonic counter for assigning unique `mobilityDecoys` IDs */
  nextMobilityDecoyId?: number;
  /** Shot counter driving `Spectral Volley` (every 3rd ranged/caster shot splits into 2 echo projectiles) */
  spectralVolleyShotCount?: number;
  /** Internal cooldown (`2.5s`) for `Sidearm Twin-Link` synchronized off-hand assist strikes */
  sidearmTwinLinkCd?: number;
  /** Internal cooldown (`10s`) for `Radiant Barrage` concurrent dorsal micro-salvos on Action 5 */
  radiantBarrageCd?: number;
  /** Brief countdown animating the off-hand weapon on dual-wield / twin-link companion strikes */
  offhandSwingTimer?: number;
  /** Active move style used by the off-hand companion swing animation */
  offhandSwingStyle?: import('./combat').ActionEffectStyle;
  /** Brief countdown kicking the dorsal auxiliary launcher on `Radiant Barrage` micro-salvos */
  dorsalSalvoRecoilTimer?: number;
  /** Brief fading afterimage left behind on `Phase Echo` return teleports */
  phaseEchoGhost?: {
    x: number;
    y: number;
    z: number;
    facingAngle: number;
    life: number;
    maxLife: number;
  } | null;
  /** True when `Siege Shielding` (`c1`, T4) is actively mitigating incoming damage */
  siegeShieldingActive?: boolean;
  /** True when `Siege Dampening` (`c2`, T4) `96px` `-30%` slow field is active */
  siegeDampeningActive?: boolean;
  /** True when `Wake Stabilizer` (`e`, T1–T4) `84px` aura is active */
  wakeAuraActive?: boolean;
  /** Remaining seconds of `Momentum Guard` (`b`, T1) post-dash stagger resistance */
  momentumGuardPostDashTimer?: number;

  // Inventory, Currencies & 3-Layer Build State (Pilot Skills, Frame Feats, 13-Slot Equipment)
  salvageScrap: number; // Currency
  inventorySlots: Array<{ itemId: string; count: number }>;
  equippedFeats: string[];
  socketedFeatGems?: Record<string, Partial<Record<GemId, number>>>; // Gems retained in build per Feat Node (refunded on unsocket)
  pilotSkills?: Record<PilotSkillId, PilotSkillProgress>;
  equipmentSlots?: OrionEquipmentSlots;
  presence?: number; // Force-reaction field (decays unless maintained)

  // World & Incursion State
  clearedRooms: Record<string, boolean>;
  lootedCaches: Record<string, boolean>;
  unlockedGates: Record<string, boolean>;
  incursionEnabled: boolean; // Æther Incursion (defaults ON)

  // Multi-Domain State Gates (System Mode, Progression Gates, Narrative Flags, Spawn Anchor)
  tutorialActive: boolean; // True only while tutorial state is active; areas act as standard world zones when false
  tutorialStep: string; // Current onboarding step identifier when tutorialActive is true
  bypassProgressionGates: boolean; // Dev/Sandbox override to unlock all hardware/skill gates regardless of level
  flags: Record<string, boolean | number | string>; // Persistent world & narrative state flags
  spawnAnchor: OrionSpawnAnchor; // Active Drop-Pod / Spawn Anchor coordinates for death/reboot
  gates?: OrionCapabilityGates; // Computed active hardware & skill capability gates
  fogGraph?: AetherFogGraphState; // Dynamic 5-node Aether Fog graph (key, general, side, loop, end)

  // Dynamic Entities & Visual Effect Layers
  enemies: EnemyEntity[];
  pickups: PickupEntity[];
  projectiles: OrionProjectile[];
  particles: OrionParticle[];
  bladeTrails?: BladeTrailEffect[];
  activeHazardZones?: import('./combat').ActiveHazardZone[];
  delayedOrbitalStrikes?: import('./combat').DelayedOrbitalStrike[];
  /** Active companion Poe orb state when the pilot chooses to travel with the Poe (`poe_state === 'companion'`) */
  poeCompanion?: {
    x: number;
    y: number;
    z: number;
    vx?: number;
    vy?: number;
    hoveringObjective?: boolean;
    objectiveX?: number;
    objectiveY?: number;
    pulsePhase?: number;
    targetX?: number;
    targetY?: number;
    objectiveLabel?: string;
    /** Temporary timer (seconds) while the Poe darts to auto-kindle a local Shrine */
    shrineKindleTimer?: number;
    shrineKindleX?: number;
    shrineKindleY?: number;
  };
  /** Saved world position & progression gate state before entering the [-4,0] Training Sandbox Room */
  preTrainingReturnAnchor?: {
    room: string;
    rx: number;
    ry: number;
    x: number;
    y: number;
    areaId: string;
    mapId?: string;
    biomeId?: string;
    bypassProgressionGates?: boolean;
  };

  // Dynamic Off-Screen Chunk Streaming & Enemy Hibernation (100x90 / 10x10 Chunks)
  activeChunkX?: number;
  activeChunkY?: number;
  generatedChunks?: Record<string, boolean>;
  hibernatedChunkEnemies?: Record<string, EnemyEntity[]>;
  /** Last visited Set-Path Spine chunk coordinates for fast-travel return after clearing a Deep-Fog Dungeon */
  lastSafeChunkCoord?: {
    roomId: string;
    cx: number;
    cy: number;
    x: number;
    y: number;
    title: string;
  };
  /** Permanent place-marker Lanterns ignited by the pilot (`${roomId}:L:${tx},${ty}` -> true) */
  litChunkLanterns?: Record<string, boolean>;
  /** Persistent mini-map pins for every lit Wayfarer Lantern (`${room}:L:${tx},${ty}` -> OrionLitLanternPin) */
  litLanternPins?: Record<string, OrionLitLanternPin>;
  /** Persistent mini-map pins for every lighted Campfire Waystation (`${room}:A:${tx},${ty}` -> OrionLitCampfirePin) */
  litCampfirePins?: Record<string, OrionLitCampfirePin>;
  /** Legacy field retained for backward-compatible save parsing; cleared on load/transition */
  lanternAnchor?: (OrionSpawnAnchor & { label?: string; effectiveRoom?: string }) | null;
  /** Temporary local-area respawn Shrine automatically kindled by the Poe companion; cleared on leaving the local area */
  activeShrineAnchor?: OrionShrineAnchor | null;
  /** Isolated per-dungeon & per-descent progression state keyed by `dungeonId` */
  dungeonProgress?: Record<string, OrionDungeonProgressEntry>;
  /** Persistent registry of object categories (`targetType`) inspected at least once by the pilot */
  inspectedObjects?: Record<string, boolean>;
  /** Persistent registry of individual lootable containers (`room:tx,ty`) inspected once for +35% bonus item roll */
  inspectedLootables?: Record<string, boolean>;
  /** Active blue-flame "Return to Entrance" beacons spawned in cleared boss arenas keyed by room ID */
  bossReturnFlames?: Record<string, OrionBossReturnFlame>;
  /** Deep-Fog Dungeon chunks cleared by the pilot (`${roomId}:${cx},${cy}` -> true) */
  clearedDeepFogDungeons?: Record<string, boolean>;

  // Feedback, Light, Fog-of-War Exploration & Interactable Context Menu
  /** Base player Light stat in tiles (defaults to 5 tiles = half one screen; modified by feats, items, skills, and spells) */
  baseLight?: number;
  /** Temporary Light stat modifier in tiles from active skills, spells, or status effects */
  lightBuffDelta?: number;
  /** Remaining duration in seconds for `lightBuffDelta` */
  lightBuffTimer?: number;
  /** Base enemy Light / Vision radius stat in tiles (defaults to 5 tiles = half one screen) */
  enemyBaseLight?: number;
  /** Persistent explored tile coordinates per room (`exploredTiles[roomKey]["tx,ty"] = true`) */
  exploredTiles?: Record<string, Record<string, boolean>>;
  /** Persistent Pilot Codex discovery registry (entries unlocked as enemies, weapons, items, and zones are encountered) */
  discoveredCodex?: {
    enemies?: Record<string, boolean>;
    weapons?: Record<string, boolean>;
    items?: Record<string, boolean>;
    lore?: Record<string, boolean>;
  };
  /** Persistent lifetime pilot telemetry (playtime, total kills, total deaths, per-bestiary-entry kills) */
  pilotStats?: OrionPilotStats;
  /** Authoritative Unix epoch millisecond timestamp stamped on save (embedded in exported `.save`/`.json` files) */
  savedAt?: number;
  /** Non-persisted wall-clock timestamp anchor (ms) used to accumulate continuous loaded session playtime */
  lastPlaytimeCheckpointMs?: number;
  /** Active world interactable context menu state */
  contextMenu?: OrionContextMenuState | null;
  /** Transient transparent HUD pickup notifications strictly for first-time item discoveries and gemstone pickups */
  pickupToasts?: OrionPickupToast[];
  /** Transient upward-scrolling toast feed rendered above the bottom-left stats display */
  systemToasts?: OrionHudFeedItem[];
  /** Transient upward-scrolling combat notification feed rendered above the bottom-right Skills 1–5 display */
  combatFeed?: OrionHudFeedItem[];
  /** Internal tracker used to mirror newly written `toastText` values into `systemToasts` */
  lastObservedToastText?: string | null;
  toastText: string | null;
  toastTimer: number;
  promptText: string | null;
  flickerTimer: number; // Desynchronization visual flicker
  useStandardResolutionHud?: boolean;
  isFallingIntoPit?: boolean; // Falling into abyssal sinkhole / pit
  /** Last grounded non-chasm, non-hazard landing coordinate used to respawn the pilot after a pitfall drop */
  lastSafeLandingPos?: { room: string; x: number; y: number } | null;
  dismissedPromptKey?: string | null; // Currently dismissed interactive prompt tile
  atTitleMenu?: boolean; // True on cartridge boot until New Game / Load Game / Continue is chosen
  titleMenuCursor?: number; // Selected index on the main title menu (0: New, 1: Continue, 2: Load, 3: Training, 4: Options, 5: Patch Notes)
  titleMenuSubView?: 'root' | 'new' | 'load' | 'options' | 'patch_notes'; // Active subview inside the Main Menu
  titleMenuLoadCursor?: number; // Selected pilot index inside the Load Roster subview
  titleMenuOptionCursor?: number; // Selected setting row inside the Options subview
  /** Active World Map modal access authority: 'menu' (view-only), 'campfire' (within world), or 'waygate' (world-to-world & within world) */
  worldMapModalMode?: 'none' | 'menu' | 'campfire' | 'waygate';
  /** True when the Campfire Hearth / Magitech Artificer 10:1 Gemstone Exchange modal is open */
  campfireGemExchangeOpen?: boolean;
  /** Active in-world Vendor & Forge modal ID (supports all 4 Cyclopean Forge specialists and town/field merchants) */
  activeVendorModal?: OrionVendorModalId | null;
  /** Session scope for the active vendor modal: 'anvil_forge' opens the combined 4-tab Forge Anvil workbench */
  activeVendorModalScope?: 'single' | 'anvil_forge' | null;
  /** Monotonic restock generation counter incremented on Waystation rest or map/area change */
  vendorStockEpoch?: number;
  /** Persistent limited randomized equipment stocks per vendor keyed by `${vendorId}@${epoch}` */
  vendorStocks?: Record<string, OrionVendorStockEntry[]>;
  /** Active Campfire Rest fade-out / full-black midpoint refresh / fade-in sequence state */
  restSequence?: OrionCampfireRestSequenceState | null;
}

/**
 * Transparent HUD toast notification entry strictly emitted on first-time item discoveries and every gemstone pickup.
 */
export interface OrionPickupToast {
  id: string;
  kind: 'new_item' | 'gem';
  itemKey: string;
  label: string;
  count: number;
  accentColor: string;
  timer: number;
  duration: number;
}

/**
 * Transient upward-scrolling, fading HUD feed notification (used for both left-side toasts and right-side combat callouts).
 */
export interface OrionHudFeedItem {
  id: string;
  label: string;
  accentColor: string;
  timer: number;
  duration: number;
  kind?: 'toast' | 'combat' | 'gem' | 'new_item';
}

/**
 * Animated blue-flame Return-to-Entrance beacon spawned in the center of a cleared boss arena.
 * Illuminates the room like a blue-tinted Campfire and warps the pilot outside the dungeon or mini-dungeon entrance door.
 */
export interface OrionBossReturnFlame {
  room: string;
  effectiveRoom: string;
  x: number;
  y: number;
  exitRoom: string;
  exitX: number;
  exitY: number;
  exitLabel: string;
  bossLabel: string;
  spawnedAt: number;
}

/**
 * Canonical identifier union for every in-world Forge and Town/Field Vendor modal.
 */
export type OrionVendorModalId =
  | 'cyclopse_vendor_custom'
  | 'cyclopse_vendor_crafting'
  | 'cyclopse_vendor_magitech'
  | 'cyclopse_vendor_legendary'
  | 'vendor_oswin'
  | 'vendor_mirella'
  | 'vendor_aldous'
  | 'vendor_caelum'
  | 'vendor_scavenger';

/**
 * Persistent rotating equipment stock entry carried by randomized gear vendors.
 */
export interface OrionVendorStockEntry {
  weaponId: string;
  stock: number;
  maxStock: number;
  powerScore: number;
  basePrice: number;
}

/**
 * Type contract for `OrionCampfireRestSequenceState` (orion campfire rest sequence state) in `state.ts`.
 */
export interface OrionCampfireRestSequenceState {
  elapsed: number;
  duration: number;
  midpointTriggered: boolean;
  effectiveRoom: string;
  wasFirstKindle: boolean;
  campfireX: number;
  campfireY: number;
  caption?: string;
}

/**
 * Type contract for `OrionContextMenuOption` (orion context menu option) in `state.ts`.
 */
export interface OrionContextMenuOption {
  id: string;
  label: string;
  detail?: string;
  disabled?: boolean;
}

/**
 * Type contract for `OrionContextMenuState` (orion context menu state) in `state.ts`.
 */
export interface OrionContextMenuState {
  title: string;
  subtitle?: string;
  /** Spoken NPC / spirit dialogue rendered inside the context menu dialogue box */
  dialogueText?: string;
  /** Optional speaker role or faction tag displayed beside the dialogue header */
  speakerRole?: string;
  /** Optional hex accent color for the context menu header and dialogue frame */
  accentColor?: string;
  targetType: string;
  targetKey?: string;
  x?: number;
  y?: number;
  worldX?: number;
  worldY?: number;
  tx?: number;
  ty?: number;
  entityId?: number;
  selectedIndex: number;
  options: OrionContextMenuOption[];
}

/**
 * Type contract for `OrionSpawnAnchor` (orion spawn anchor) in `state.ts`.
 */
export interface OrionSpawnAnchor {
  areaId: string;
  room: string;
  x: number;
  y: number;
}

/**
 * Local-area respawn Shrine anchor automatically kindled by the Poe companion upon entering a mini-dungeon or boss arena.
 * Remains active strictly while the pilot stays within `localAreaScopeKey`.
 */
export interface OrionShrineAnchor extends OrionSpawnAnchor {
  tx: number;
  ty: number;
  effectiveRoom: string;
  localAreaScopeKey: string;
  label?: string;
}

/**
 * Persistent cartographic pin for a lit Wayfarer Lantern (`'L'`), preserved on the Local Mini-Map
 * across Campfire rests, death reboots, and Æther Fog chunk resets.
 */
export interface OrionLitLanternPin {
  room: string;
  effectiveRoom: string;
  tx: number;
  ty: number;
  label: string;
}

/**
 * Persistent cartographic pin for a lighted Campfire Waystation (`'A'`), preserved on the Local Mini-Map
 * across Campfire rests, death reboots, and Æther Fog chunk resets.
 */
export type OrionLitCampfirePin = OrionLitLanternPin;

/**
 * Isolated per-dungeon / per-descent progress entry keyed by `dungeonId` in `OrionState.dungeonProgress`.
 * Fixed-depth Dungeons (`mode: 'dungeon'`) track finite completion (`completed`) at Depth 1;
 * Escalating Descents (`mode: 'descent'`) track independent unlocked & completed depth tiers (`1..maxUnlockedDepth`).
 */
export interface OrionDungeonProgressEntry {
  dungeonId: string;
  mode: DungeonProgressionMode;
  currentFloor: number;
  surfaceReturnRoom: string;
  completed: boolean;
  clearedRooms: Record<string, boolean>;
  unlockedGates: Record<string, boolean>;
  switchFlags: Record<string, boolean>;
  /** Optional difficulty tier identifier for isolated multi-tier boss instances (e.g. `bedivere_instance`). */
  activeTier?: string;
  currentDepth: number;
  maxUnlockedDepth: number;
  highestCompletedDepth: number;
}

/**
 * Type contract for `OrionCapabilityGates` (orion capability gates) in `state.ts`.
 */
export interface OrionCapabilityGates {
  levelBand: LevelBand; // Lesson (1-5), Challenge (6-12), Expression (13-20)
  standardProgressionUnlocked: boolean; // Locked out until tutorial is cleared (or bypass enabled)
  maxWeaponSlots: number; // 1 (Lvl 1), 2 (Lvl 2), 4 (Lvl 13)
  unlockedSkillSlots: number[]; // Set 1 active action slots (0..4)
  set1UnlockedActions: number[]; // L1: [1], L2: [1,2], L3+: [1,2,3,4,5]
  set2UnlockedActions: number[]; // L1: [], L2: [1], L3: [1,2], L4+: [1,2,3,4,5]
  beltSlotsUnlocked: number; // L1: 2, L2+: 4
  auxSlotsUnlocked: number; // L1-3: 0, L4: 2, L5+: 4
  utilitySlotActive: boolean; // L6+
  legsSlotActive: boolean; // L2+
  headSlotActive: boolean; // L3+
  generatorSlotActive: boolean; // L4+
  armsSlotActive: boolean; // L5+
  canBoosterDash: boolean; // L1 basic dash / L2+ Legs slot
  canWeaponSwap: boolean; // L2+ (Poe interaction)
  heatSystemActive: boolean; // L4+ Generator slot
  energySystemActive: boolean; // L4+ Generator slot
  opticsActive: boolean; // L3+ Head slot
  armSidearmActive: boolean; // L5+ Arms slot
  defensiveSlots: number; // Aux slots (0 -> 2 at L4 -> 4 at L5)
  featSlots: number; // Number of unlocked Feat Tiers (I-V)
  unlockedFeatTiers: FeatTier[]; // Tiers I-V gated by pilot skill levels
  presenceActive: boolean; // Presence force-reaction field
  coreSystemActive: boolean; // Reactor identity specialization
  effectiveLoadCapacity: FrameLoadCapacity;
  activeWeaponWeight: WeaponWeightClass;
  loadPenalty: LoadPenaltySummary;
}
