/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * 8-way directional navigation.
 */
export type OrionDir = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW';

/**
 * Six Canonical Trait Lines.
 */
export type TraitLine = 'Warrior' | 'Marauder' | 'Guardian' | 'Rogue' | 'Wizard' | 'Cleric';

/**
 * Reactor Families.
 */
export type ReactorFamily = 'Ichor' | 'Mana' | 'Ether';

/**
 * Damage Taxonomy (LOCKED: Kinetic & Energy families).
 */
export type DamageFamily = 'Kinetic' | 'Energy';
/**
 * Type contract for `DamageType` (damage type) in `common.ts`.
 */
export type DamageType = 'Pierce' | 'Impact' | 'Blast' | 'Beam' | 'Pulse' | 'Wave';

/**
 * Armor Taxonomy.
 */
export type ArmorType = 'Ablative' | 'Reactive' | 'Hardened' | 'Layered';

/**
 * Active Layer 1 Shield Mode (`docs/Shield System Overhaul Specification (v2.1).md` §1 & §8).
 * - `'basic_field'`: Class I Basic Aether Field (`slot3` is empty or holds a Carrier/Munition).
 * - `'advanced_energy'`: Class II Advanced Energy Shield (`slot3` holds a Mote, Disc, Corona, or Rhom).
 */
export type ShieldSystemMode = 'basic_field' | 'advanced_energy';

/**
 * Recharge phase for Class II Advanced Energy Shields (`docs/Shield System Overhaul Specification (v2.1).md` §3.2 & §8).
 */
export type EnergyShieldPhase = 'active' | 'standby' | 'cooldown' | 'heat_charging';

/**
 * Defense Layer 1: Shields (`docs/Shield System Overhaul Specification (v2.1).md` §8).
 */
export interface ShieldState {
  type: 'energy' | 'physical';
  /** Active Layer 1 shield mode ('basic_field' | 'advanced_energy') */
  mode?: ShieldSystemMode;

  // --- Class I: Basic Aether Field (Active when mode === 'basic_field') ---
  /** Flat post-modifier damage reduction per hit (clvl + floor(totalHardwareShield / 20) + basicBonus) */
  basicValue?: number;
  /** Overload break threshold (2 * basicValue default; 2.5x with 2.A2; 3.0x with 2.V1) */
  basicOverloadLimit?: number;
  /** True if overloaded by a single post-modifier hit > basicOverloadLimit or < 2E collapse */
  basicBroken?: boolean;
  /** Remaining duration in seconds of the 5.0s base overload break (ticks down dynamically with cooling & shield delay modifiers under v2.1.1 §1.2) */
  basicBreakTimer?: number;
  /** Initial duration in seconds of the active Class I overload break (default 5.0s) */
  basicBreakDuration?: number;
  /** Seconds remaining of overload-break immunity (e.g. from grail_water) */
  basicOverloadImmuneTimer?: number;
  /** Out-of-combat re-ignition timer for Moonstone or 3.V1 Infinite Wellspring */
  basicReigniteTimer?: number;

  // --- Class II: Advanced Energy Shield (Active when mode === 'advanced_energy') ---
  /** Current Energy Shield pool (0 .. maxEnergyPool) */
  energyPool?: number;
  /** Maximum Energy Shield pool (baseShieldPool + totalHardwareShield + mod/gem/feat bonuses) */
  maxEnergyPool?: number;
  /** Current Energy Shield recharge phase ('active' | 'standby' | 'cooldown' | 'heat_charging') */
  energyPhase?: EnergyShieldPhase;
  /** Break cooldown timer in seconds (max(1, floor(maxEnergyPool / 50) + cdDelta)) */
  cooldownTimer?: number;
  /** Break cooldown total duration in seconds */
  cooldownDuration?: number;
  /** Native recharge rate in shield points per second during 'heat_charging' */
  chargeRatePerSec?: number;
  /** Effective no-damage window (in seconds, base 10.0s modified by shield recharge modifiers) before an unbroken Energy Shield begins 'heat_charging' */
  noDamageRechargeDelaySec?: number;
  /** Reactor Heat added per 1 Shield point restored during 'heat_charging' (default 0.25 = 4:1; 0.20 = 5:1; 0.1667 = 6:1; 0 = free) */
  heatPerShieldRatio?: number;
  /** Instant post-cooldown snap ratio (default 0.30; +0.05 from Capacitance Coil or Titanite; 0.50 from 2.V1) */
  snapRatio?: number;
  /** Flat reduction subtracted before draining energyPool (legacy Class II field; kept optional for compat) */
  flatEnergyDamageReduction?: number;
  /** Class II Redux: Reactor Energy lost per 1 point of incoming damage (`0.62`–`0.95` base, clamped `[0.35, 1.50]`) */
  absorptionRatio?: number;
  /** Class II Redux: Base break cooldown duration in seconds before modifiers (`Mote 2.5s`, `Disc 2.0s`, `Corona 3.0s`, `Rhom 4.0s`) */
  breakCooldownBaseSec?: number;
  /** Class II Redux: Fraction of `maxEnergy` restored on emergency reboot after a `0E` power trip (`0.15` base; `0.25` with Flash-Reboot Capacitor) */
  rebootEnergyRatio?: number;
  /** Class II Redux: Multiplier applied to Reactor Heat generated per absorbed hit (`1.0` base; `0.70` with Cryo-Insulated Charge Baffle) */
  absorbedHitHeatMult?: number;
  /** Class II Redux: Break shockwave Pulse damage (BCU) triggered when a Class II shield collapses (`18` with Refractive Aether Prism) */
  breakShockwaveDamage?: number;
  /** Class II Redux: Break shockwave radius in px (`36` with Refractive Aether Prism) */
  breakShockwaveRadiusPx?: number;
  /** Class II Redux: Pending Reactor Energy emergency reboot ratio queued during `0.45s` `powerTripTimer` */
  pendingRebootEnergyRatio?: number;

  // --- Class III: Physical Shield Active Guard (Active while holding Action 4 Mode A) ---
  /** Flat post-modifier damage subtracted while actively blocking within the frontal guard cone */
  physicalGuardValue?: number;
  /** Current Physical Shield Guard Posture (0 .. maxGuardPosture) */
  guardPosture?: number;
  /** Maximum Physical Shield Guard Posture (round(45 + S * 1.2 + shieldPostureBonus)) */
  maxGuardPosture?: number;
  /** Seconds spent not blocking (Posture regenerates at 22/s once guardIdleTimer >= 1.0s) */
  guardIdleTimer?: number;
  /** True when equipped with Legendary Aegis (UNBREAKABLE_DIRECTIONAL_GUARD: infinite posture, 0s guard-break stun) */
  unbreakableGuard?: boolean;

  // --- Synchronized Legacy / Enemy Compatibility Fields ---
  capacity: number;
  maxCapacity: number;
  overloaded: boolean;
  overloadTimer: number;
  rechargeDelay: number;
}

/**
 * Dynamic Reactor & Energy Bus State (`v2.1` & `v2.1.1` Reactor & Energy System Overhaul).
 */
export interface ReactorSystemState {
  energyPerCycle: number;
  cycleIntervalSec: number;
  cycleTimer: number;
  thermalEfficiency: number;
  passiveHeatVent: number;
  storedEnergy: number;
  energy: number;
  maxEnergy: number;
  maxDischargePerSec: number;
  maxDischargeRate: number;
  rollingDischargeUsed: number;
  rollingDischargeWindowSec: number;
  totalConstantUpkeep: number;
  constantUpkeepPerSec: number;
  grossGenerationPerSec: number;
  grossEnergyPerSec: number;
  netEnergyBalancePerSec: number;
  netEnergyPerSec: number;
  powerTripTimer: number;
  emergencyReserveCooldownTimer: number;
  spinelSwapIcdTimer: number;
  /** v2.1.1 §2.2: Normalized 0.90s–1.20s internal cooldown timer for 0G Active Loading sub-systems */
  activeLoaderIcdTimer: number;
  /** v2.1.1 §2.1: Equipped Core Reactor ID for evaluating lore-verified Equipment Efficiency Biases */
  reactorEquipmentBiasId?: string | null;
  kyaniteCadenceTimer: number;
  demantoidEfficiencyTimer: number;
  overflowRoutingMode?:
    | 'beam_overcharge'
    | 'aegis_shunt'
    | 'heat_vent'
    | 'shield_pulse'
    | null;
  allowOvercurrentSurge?: boolean;
  overcurrentHeatPerExcessE?: number;
  shieldEmergencyShunt?: boolean;
  activeLoadingMode?:
    | 'rad_dynamo'
    | 'kinetic_dynamo'
    | 'vx_siphon'
    | 'phase_siphon'
    | 'sanc_cycler'
    | 'sanc_harmonic'
    | 'harmonic_cycler'
    | 'hematite_turbine'
    | 'spinel_flywheel'
    | null;
  emergencyReserveBuffer?: boolean;
}

/**
 * Defense Layer 2: Armor (Threshold, Rating, Degrading Durability).
 */
export interface ArmorState {
  type: ArmorType;
  threshold: number; // Hits below threshold stopped completely
  rating: number; // Flat reduction on penetrating hits
  durability: number; // Current durability
  maxDurability: number; // Base durability
}

/**
 * Defense Layer 3: Frame Integrity (Static 200 HP).
 */
export interface FrameState {
  integrity: number; // 200 base
  maxIntegrity: number; // 200 base (Static stats law)
  state: 'Operational' | 'Critical' | 'Defeated'; // <= 20% (40 HP) is Critical
}

/**
 * Loot drop entry.
 */
export interface LootEntry {
  itemId: string;
  chance: number;
  count?: number;
}

/**
 * Type contract for `WorldScope` (world scope) in `common.ts`.
 */
export type WorldScope = 'global' | 'local';

/**
 * Declarative Base64 PNG Sprite or Grid Spritesheet / Tilemap Configuration.
 * Supports both standalone Base64 PNGs and grid-sliced atlases/animation strips.
 */
export interface Base64SpriteConfig {
  /** Full `data:image/png;base64,...` URI, raw Base64 PNG payload, or registered atlas key */
  base64: string;
  /** Cell width in pixels when slicing a grid spritesheet or tilemap (defaults to full image width) */
  cellWidth?: number;
  /** Cell height in pixels when slicing a grid spritesheet or tilemap (defaults to full image height) */
  cellHeight?: number;
  /** Column index (0-based) in a grid tilemap or spritesheet */
  col?: number;
  /** Row index (0-based) in a grid tilemap or spritesheet */
  row?: number;
  /** Optional animation frame count (advances horizontally from `col` to `col + frameCount - 1`) */
  frameCount?: number;
  /** Optional animation speed in frames per second (default: 6) */
  fps?: number;
  /** Optional directional row mapping for 4-dir or 8-dir spritesheets */
  dirRowMap?: Partial<Record<OrionDir, number>>;
  /** Optional per-direction standalone Base64 PNG mapping (e.g. 4-facing `SW`/`SE`/`NW`/`NE` boss sprites) */
  dirBase64Map?: Partial<Record<OrionDir, string>>;
  /** Optional per-direction animated Base64 PNG frame arrays (index 0 idle fallback via `dirBase64Map`, cycled while moving) */
  dirAnimBase64Map?: Partial<Record<OrionDir, readonly string[]>>;
  /** Optional state row mapping for enemies (e.g. idle, patrol, windup, attack, recovery, stagger) */
  stateRowMap?: Record<string, number>;
  /** Destination render width in canvas pixels (defaults to cellWidth or image width) */
  renderWidth?: number;
  /** Destination render height in canvas pixels (defaults to cellHeight or image height) */
  renderHeight?: number;
  /** Pixel X offset from anchor point */
  offsetX?: number;
  /** Pixel Y offset from anchor point */
  offsetY?: number;
  /** Optional uniform scale multiplier (default: 1) */
  scale?: number;
  /** Anchor mode: 'top-left' (default for tiles) or 'bottom-center' (default for 2.5D props/entities) */
  anchor?: 'top-left' | 'center' | 'bottom-center';
  /** Optional 1px pixel-art silhouette outline color baked automatically offscreen */
  outlineColor?: string;
  /** If true, sprite is authored facing East ('E') and uses 2D canvas transforms for other directions */
  orientFromEast?: boolean;
}

/**
 * Type contract for `LightSourceConfig` (light source config) in `common.ts`.
 */
export interface LightSourceConfig {
  color: string;
  radius: number;
  intensity?: number;
  pulseSpeed?: number;
  offsetY?: number;
}

/**
 * Type contract for `FrameLoadCapacity` (frame load capacity) in `common.ts`.
 */
export type FrameLoadCapacity = 'light' | 'medium' | 'heavy' | 'superheavy';
/**
 * Type contract for `WeaponWeightClass` (weapon weight class) in `common.ts`.
 */
export type WeaponWeightClass = 'light' | 'medium' | 'heavy';
/**
 * Type contract for `LevelBand` (level band) in `common.ts`.
 */
export type LevelBand = 'Lesson' | 'Challenge' | 'Expression';
