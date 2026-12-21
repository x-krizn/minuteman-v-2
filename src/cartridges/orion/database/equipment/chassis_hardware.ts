/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  ArmorAcquisitionType,
  ArmorGemResonanceCombo,
  ExteriorArmorSocketEvalResult,
  FrameLoadCapacity,
  GemId,
  ModPartOrigin,
  OrionState,
  StatDelta,
  SubSystemOrigin,
  SubSystemStatDelta,
} from '../../types';
import { TRAIT_REGISTRY } from '../characters';
import { CANONICAL_ARMS } from './arms';
import {
  evaluateExteriorArmorPieceSockets,
  formatStatDeltaBadges,
  getPerSlotGemstoneHarmonicText,
  sumStatDeltas,
} from './exterior_armor_harmonics';
import { CANONICAL_HEAD_OPTICS } from './head';
import { CANONICAL_LEGS } from './legs';
import {
  buildEquipmentInstanceId,
  formatModifiedEquipmentName,
  parseEquipmentInstanceId,
} from './mod_naming';
import { CANONICAL_FRAME_PLATING } from './plating';
import { CANONICAL_REACTORS } from './reactors';
import { CANONICAL_SENSORY_ARRAYS } from './sensory';
import { getWeaponDefinition } from './weapons';

/**
 * Sprite strip and directional atlas configuration for a mech hardware piece (`64x16` 4-frame strip,
 * `64x64` 4-direction part sheet, or `192x768` 3-column master armor sheet).
 */
export interface MechPartSpriteStripConfig {
  /** Optional Base64 PNG sprite sheet or strip (64x16 strip, 64x64 4-dir part sheet, or 192x768 master armor sheet) */
  base64?: string;
  /** Number of animation frames per row in the strip (defaults to 4) */
  frameCount?: number;
  /** Number of directional rows in the part block (1 for 64x16 strip, 4 for 64x64 4-dir sheet: 0=E, 1=W, 2=S, 3=N) */
  directionalRows?: number;
  /** Optional column index in a 3-column master armor sheet (0 = Frame Plating, 1 = Arms, 2 = Head) */
  atlasColumn?: 0 | 1 | 2;
  /** Optional set row index (0..11) in a master armor sheet (each set band is 64px tall) */
  atlasSetRow?: number;
  /** Width of each frame cell in pixels (defaults to 16) */
  cellWidth?: number;
  /** Height of each frame cell in pixels (defaults to 16) */
  cellHeight?: number;
}

/**
 * Canonical schema for any exterior armor plate (`head`, `arms`, `plating`) or internal chassis sub-module
 * (`optics`, `sensoryA`, `sensoryB`, `actuators`, `reactor`, `legs`, `aux3`, `aux4`).
 */
export interface CanonicalHardwareItemDefinition {
  id: string;
  name: string;
  /** Optional legacy item names for backward-compatible save & loadout resolution */
  legacyNames?: string[];
  slot:
    | 'head'
    | 'optics'
    | 'arms'
    | 'actuators'
    | 'plating'
    | 'legs'
    | 'reactor'
    | 'reactorStorage'
    | 'reactorDischarge'
    | 'reactorLoader'
    | 'sensoryA'
    | 'sensoryB'
    | 'aux3'
    | 'aux4';
  canonicalSlotLabel: string;
  subtype: string;
  /** Optional visual set index (0..15 for canonical sets; omit for standalone pieces without a full set) */
  setIndex?: number;
  /** Optional set identifier for grouping matching pieces (`'set_00'..'set_05'`, `'set_12'..'set_15'`) */
  setId?: string;
  /** 4-frame (64x16px, 16x16px per frame) aligned sprite strip configuration for head, arms, or frame plating */
  partSprite?: MechPartSpriteStripConfig;
  /** Procedural/fallback palette and geometry theme for the 4-frame 16x16 part strip */
  spriteTheme?: {
    armColor?: string;
    cuffColor?: string;
    shoulderColor?: string;
    shoulderStyle?: string;
    armWidth?: number;
    helmColor?: string;
    visorColor?: string;
    crestColor?: string;
    crestStyle?: string;
    baseArmorColor?: string;
    trimColor?: string;
    reactorGlowColor?: string;
    legColor?: string;
    chassisWidth?: number;
    chassisHeight?: number;
    torsoStyle?: string;
  };
  armorType?: 'Ablative' | 'Reactive' | 'Hardened' | 'Layered';
  baseLoadCapacity?: FrameLoadCapacity;
  /** Exact numeric Base Load Capacity in WT (`84`, `90`, `94`, `112`, `116`) for Core Frame Plating (`slot: 'plating'`) */
  baseLoadCapacityNumber?: number;
  armorThreshold?: number;
  armorRating?: number;
  armorDurability?: number;
  shieldBonus?: number;
  /** Passive Light stat bonus in tiles granted by this hardware component (e.g. Head Optics, Sensory Array) */
  lightBonus?: number;
  /** Physical weight of this piece for both Equip Load and Inertia mass (m_eff) */
  weight?: number;
  /** Frame Load Capacity bonus granted by Frame Plating or Frame Sub-Mods (Reactor Core, Leg Actuators) */
  capacityBonus?: number;
  /** Movement / glide speed multiplier granted by Leg Actuators (e.g. 1.06 = +6% stride speed) */
  moveSpeedMult?: number;
  /** Reactor thermal venting multiplier granted by Reactor Cores (e.g. 1.15 = +15% cooling rate) */
  heatVentMult?: number;
  /** Action cooldown multiplier granted by Actuators, Sensory Arrays, or Reactors (e.g. 0.92 = -8% cooldowns) */
  cooldownMult?: number;
  /** Weapon attack windup (tell) duration multiplier granted by Arm Actuators (e.g. 0.90 = -10% windup time) */
  tellDurationMult?: number;
  /** Target lock range & projectile tracking/velocity multiplier granted by Head Optics & Sensory Arrays */
  accuracyMult?: number;
  /** Bonus damage multiplier against locked or staggered targets granted by Head Optics & Sensory Arrays */
  staggerDamageMult?: number;
  /** Flat Frame Stability (S) bonus granted by Leg Actuators, Arm Actuators, or Gyro Sensory Arrays */
  stabilityBonus?: number;
  /** Flat Melee Attack Impulse Mass (attack_weight) bonus granted by high-torque Arm Actuators */
  attackMassBonus?: number;
  /** Energy v2.1: Discrete pulse yield per generation cycle (`energyPerCycle`) */
  energyPerCycle?: number;
  /** Energy v2.1: Seconds between discrete reactor generation cycles (`cycleIntervalSec`) */
  cycleIntervalSec?: number;
  /** Energy v2.1: Reactor thermal conversion efficiency (`0.0` to `1.0`) */
  thermalEfficiency?: number;
  /** Energy v2.1: Base passive heat dissipation in Heat/sec (`passiveHeatVent`) */
  passiveHeatVent?: number;
  /** Energy v2.1: Maximum stored energy capacity granted by an Energy Storage sub-system (`maxEnergy`) */
  maxEnergy?: number;
  maxEnergyDelta?: number;
  /** Energy v2.1: Peak energy discharge ceiling in E/s granted by an Energy Discharge sub-system (`maxDischargePerSec`) */
  maxDischargePerSec?: number;
  maxDischargeRateDelta?: number;
  /** Energy v2.1: Active loading energy per event display badge */
  activeLoadEnergyPerEvent?: number;
  /** Energy v2.1: Constant passive energy draw in E/s (`upkeepPerSec`) */
  upkeepPerSec?: number;
  /** Energy v2.1: Multiplicative constant upkeep delta (`-0.08` = `-8%` all constant upkeep) */
  upkeepMultDelta?: number;
  /** Energy v2.1: Multiplicative active burst energy cost delta (`-0.10` = `-10%` burst cost) */
  actionEnergyCostMultDelta?: number;
  /** Energy v2.1: Emergency Reserve Buffer (`20s` CD prevents `0E` trip once by injecting `+18 E` at `1 E`) */
  emergencyReserveBuffer?: boolean;
  /** Energy v2.1: Overflow routing mode when a pulse completes at `100%` energy */
  overflowRoutingMode?:
    | 'beam_overcharge'
    | 'aegis_shunt'
    | 'heat_vent'
    | 'shield_pulse'
    | null;
  /** Energy v2.1: Whether this discharge sub-system allows overcurrent surge above `maxDischargePerSec` at `+8` Heat */
  allowOvercurrentSurge?: boolean;
  overcurrentHeatPerExcessE?: number;
  shieldEmergencyShunt?: boolean;
  /** Energy v2.1: Kinetic / Siphon / Harmonic active loading trigger mode */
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
  /** Installed gemstones resolved on a composite hardware instance */
  installedGems?: Array<GemId | null>;
  /** Whether this hardware/sub-mod part is crafted from gems or looted standalone */
  origin?: ModPartOrigin;
  /** Internal sub-system classification (`'mech_unique_tech' | 'material_looted' | 'material_crafted'`) */
  subSystemOrigin?: SubSystemOrigin;
  /** Lore heritage or material substrate tag (e.g., `'Warrior'`, `'Quartz'`, `'Kyanite'`) */
  heritageOrMaterial?: string;
  /** Structured internal sub-system modifiers from Internal Sub-Systems Spec §3 */
  subSystemModifiers?: SubSystemStatDelta;
  /** Whether this Sensory B module unlocks the live Inertia HUD readout */
  enablesInertiaHud?: boolean;
  /** Scrap cost required at the Armory workbench when `subSystemOrigin === 'material_crafted'` */
  scrapCost?: number;
  /** Acquisition pathway for Exterior Armor (`'starter_post_boss' | 'forge_blueprint'`) */
  acquisition?: ArmorAcquisitionType;
  /** Required Cyclopean Dwarf Forge blueprint ID if `acquisition === 'forge_blueprint'` */
  blueprintId?: string;
  /** Structured base stat modifiers from Exterior Armor Spec §3 */
  baseModifiers?: StatDelta;
  /** Evaluated socket harmonics & combo breakdown when socketed with gemstones */
  socketEvalResult?: ExteriorArmorSocketEvalResult;
  /** Maximum additional gem slots on this hardware/sub-mod part (`0` on Sensory/Actuators/Legs/Reactor Sub-Systems, `1` on Optics & Crafted Reactors, `2` on Mech-Unique Reactors, `2..3` on Exterior Armor) */
  maxGemSlots?: 0 | 1 | 2 | 3;
  /** Variable gem cost when origin === 'crafted' */
  gemCost?: Array<{ gemId: GemId; count: number }>;
  /** Explicit zero-sum stat/weight drawback description */
  drawbackDescription?: string;
  reactorFamily?: 'Ichor' | 'Mana' | 'Ether';
  linkedActionId: string;
  description: string;
  /** Whether the hardware currently uses a generic or placeholder icon/visual asset */
  isPlaceholderAsset?: boolean;
  /** Detailed note on planned future dedicated sprite or 3D asset */
  futureAssetPlanned?: string;
}

/**
 * Gem-Crafted Sub-Modules (`material_crafted`) for Sensory A/B (`Head Mods 2-3`), Reactor Core (`Frame Mod 1`),
 * Parallel `0G` Reactor Sub-Systems (`reactorStorage`, `reactorDischarge`, `reactorLoader`), and Leg Actuators (`Frame Mod 2`).
 * - Sensory A/B, Parallel Reactor Sub-Systems, and Leg Actuators are pure mechanical/electronic hardware (`maxGemSlots: 0`).
 * - Crafted Reactor Cores are crystalline energy conduits (`maxGemSlots: 1`).
 * - Internal sub-modules never grant exterior Armor Durability/Rating/Threshold; their bonuses map strictly to their physical domain.
 */
export const CRAFTED_SUBMODULE_HARDWARE: CanonicalHardwareItemDefinition[] = [
  {
    id: 'sensory_a_crafted_demantoid_pulse',
    name: 'Synthesized Harmonic Field Sensor',
    slot: 'sensoryA',
    canonicalSlotLabel: 'Sensory A',
    subtype: 'Material-Crafted Sensory A · 0G Pure Hardware',
    shieldBonus: 8,
    lightBonus: 0.5,
    cooldownMult: 0.94,
    weight: 4,
    origin: 'crafted',
    subSystemOrigin: 'material_crafted',
    heritageOrMaterial: 'Demantoid',
    maxGemSlots: 0,
    scrapCost: 25,
    gemCost: [{ gemId: 'demantoid', count: 1 }],
    subSystemModifiers: {
      shield: 8,
      lightRadius: 0.5,
      cooldownPct: -0.06,
    },
    drawbackDescription: '+4 WT Sensor Array Draw (25 Scrap + 1 Demantoid · 0G Pure Hardware)',
    linkedActionId: 'mod_head_optic_scan',
    description:
      'Material-crafted Sensory A sub-module: +8 Shield Harmonics, +0.5 Light Radius & -6% Cooldowns, drawing +4 WT load.',
    isPlaceholderAsset: true,
  },
  {
    id: 'sensory_b_crafted_titanite_gyro',
    name: 'Synthesized Aegis Gyro-Scanner',
    slot: 'sensoryB',
    canonicalSlotLabel: 'Sensory B',
    subtype: 'Material-Crafted Sensory B · 0G Pure Hardware',
    stabilityBonus: 14,
    shieldBonus: 8,
    accuracyMult: 1.06,
    weight: 6,
    origin: 'crafted',
    subSystemOrigin: 'material_crafted',
    heritageOrMaterial: 'Titanite + Moonstone',
    maxGemSlots: 0,
    scrapCost: 30,
    gemCost: [
      { gemId: 'titanite', count: 1 },
      { gemId: 'moonstone', count: 1 },
    ],
    subSystemModifiers: {
      stability: 14,
      shield: 8,
      lockAccuracyPct: 0.06,
    },
    drawbackDescription: '+6 WT Heavy Gyro Housing (30 Scrap + 1 Titanite + 1 Moonstone · 0G Pure Hardware)',
    linkedActionId: 'mod_head_optic_scan',
    description:
      'Material-crafted Sensory B sub-module: +14 Gyro Stability, +8 Shield & +6% Target Lock Accuracy, adding +6 WT.',
    isPlaceholderAsset: true,
  },
  {
    id: 'reactor_crafted_hematite_furnace',
    name: 'Synthesized Ichor Overbore Core',
    legacyNames: ['Synthesized Hematite Furnace'],
    slot: 'reactor',
    canonicalSlotLabel: 'Reactor Core',
    subtype: 'Material-Crafted Reactor Core · 1G Conduit',
    reactorFamily: 'Ichor',
    heatVentMult: 1.18,
    cooldownMult: 0.94,
    capacityBonus: 28,
    weight: 18,
    energyPerCycle: 22,
    cycleIntervalSec: 1.45,
    thermalEfficiency: 0.7,
    passiveHeatVent: 9.5,
    origin: 'crafted',
    subSystemOrigin: 'material_crafted',
    heritageOrMaterial: 'Hematite + Carnelian',
    maxGemSlots: 1,
    scrapCost: 40,
    gemCost: [
      { gemId: 'hematite', count: 2 },
      { gemId: 'carnelian', count: 1 },
    ],
    subSystemModifiers: {
      loadCapacity: 28,
      heatVentingPct: 0.18,
      cooldownPct: -0.06,
      energyPerCycle: 22,
      cycleIntervalSec: 1.45,
      thermalEfficiency: 0.7,
      passiveHeatVent: 9.5,
    },
    drawbackDescription: '+18 WT Heavy Boiler Mass (40 Scrap + 2 Hematite + 1 Carnelian · 1G Socket)',
    linkedActionId: 'mod_torso_reactive_burst',
    description:
      'High-output thermal boiler built for sustained heavy suppression (22 E / 1.45s = 15.2 E/s · 70% Eff · 9.5 Heat/s Vent · Melee & Heavy Suppression Bias: -12% Energy Cost on Melee finishers and Bolt/Blast sustained fire): Grants +28 Load Capacity, +18% Thermal Venting & -6% Cooldowns, weighing 18 WT.',
    isPlaceholderAsset: true,
  },
  {
    id: 'reactor_crafted_moonstone_well',
    name: 'Synthesized Harmonic Mana Condenser',
    legacyNames: ['reactor_crafted_moonstone_core', 'Synthesized Moonstone Core'],
    slot: 'reactor',
    canonicalSlotLabel: 'Reactor Core',
    subtype: 'Material-Crafted Reactor Core · Shield & Utility Bias · 1G Conduit',
    reactorFamily: 'Mana',
    shieldBonus: 20,
    heatVentMult: 1.1,
    capacityBonus: 18,
    weight: 11,
    energyPerCycle: 17,
    cycleIntervalSec: 1.2,
    thermalEfficiency: 0.85,
    passiveHeatVent: 7.5,
    origin: 'crafted',
    subSystemOrigin: 'material_crafted',
    heritageOrMaterial: 'Moonstone + Demantoid',
    maxGemSlots: 1,
    scrapCost: 35,
    gemCost: [
      { gemId: 'moonstone', count: 1 },
      { gemId: 'demantoid', count: 1 },
    ],
    subSystemModifiers: {
      loadCapacity: 18,
      shield: 20,
      heatVentingPct: 0.1,
      energyPerCycle: 17,
      cycleIntervalSec: 1.2,
      thermalEfficiency: 0.85,
      passiveHeatVent: 7.5,
    },
    drawbackDescription: '+11 WT Condenser Coils & Lower Load Cap (+18 vs +28 Heavy · 35 Scrap + 1 Moonstone + 1 Demantoid · 1G Socket)',
    linkedActionId: 'mod_torso_reactive_burst',
    description:
      'Stabilized harmonic condenser built for barrier integrity and cooldown cycling (17 E / 1.20s = 14.2 E/s · 85% Eff · 7.5 Heat/s Vent · Shield & Cooldown Utility Bias: -12% Energy Cost on Shield skills and Action 3/5/6 active abilities): Grants +20 Shield Capacity, +10% Cooling & +18 Load Capacity at 11 WT.',
    isPlaceholderAsset: true,
  },
  {
    id: 'reactor_crafted_rubellite_well',
    name: 'Synthesized Ether Phase-Well Core',
    legacyNames: ['reactor_crafted_rubellite_cell', 'Synthesized Rubellite Cell'],
    slot: 'reactor',
    canonicalSlotLabel: 'Reactor Core',
    subtype: 'Material-Crafted Reactor Core · Precision Ranged & Beam Bias · 1G Conduit',
    reactorFamily: 'Ether',
    cooldownMult: 0.92,
    shieldBonus: 12,
    stabilityBonus: -5,
    capacityBonus: 20,
    weight: 7,
    energyPerCycle: 14,
    cycleIntervalSec: 0.95,
    thermalEfficiency: 0.8,
    passiveHeatVent: 7.0,
    origin: 'crafted',
    subSystemOrigin: 'material_crafted',
    heritageOrMaterial: 'Rubellite + Kyanite',
    maxGemSlots: 1,
    scrapCost: 35,
    gemCost: [
      { gemId: 'rubellite', count: 1 },
      { gemId: 'kyanite', count: 1 },
    ],
    subSystemModifiers: {
      loadCapacity: 20,
      cooldownPct: -0.08,
      shield: 12,
      stability: -5,
      energyPerCycle: 14,
      cycleIntervalSec: 0.95,
      thermalEfficiency: 0.8,
      passiveHeatVent: 7.0,
    },
    drawbackDescription: '-5 Frame Stability for Ultralight 7 WT Ether Core (35 Scrap + 1 Rubellite + 1 Kyanite · 1G Socket)',
    linkedActionId: 'mod_torso_reactive_burst',
    description:
      'High-frequency phase-well tuned for precision ranged and beam bursts (14 E / 0.95s = 14.7 E/s · 80% Eff · 7.0 Heat/s Vent · Precision Ranged & Beam Bias: -12% Energy Cost on Bows, Beam/Arc Casters & sweetspot hits): Grants -8% Cooldowns, +12 Shield Capacity & +20 Load Capacity at an ultralight 7 WT (-5 Stability).',
    isPlaceholderAsset: true,
  },
  // ─── 6 Crafted 0G Parallel Reactor Sub-Systems (Energy v2.1 §4.1–§4.3) ───
  {
    id: 'rstore_crafted_kyanite_stack',
    name: 'Synthesized Kyanite Cell Stack',
    slot: 'reactorStorage',
    canonicalSlotLabel: 'Energy Storage',
    subtype: 'Material-Crafted Energy Storage · 0G Pure Hardware',
    weight: 3,
    maxEnergy: 135,
    origin: 'crafted',
    subSystemOrigin: 'material_crafted',
    heritageOrMaterial: 'Kyanite',
    maxGemSlots: 0,
    scrapCost: 22,
    gemCost: [{ gemId: 'kyanite', count: 1 }],
    subSystemModifiers: {
      maxEnergy: 135,
      reactorCadencePct: 0.08,
    },
    drawbackDescription: '3 WT Kyanite Stack (22 Scrap + 1 Kyanite · 0G Pure Hardware)',
    linkedActionId: 'mod_torso_reactive_burst',
    description:
      'Material-crafted Energy Storage Sub-System (135 Max Energy · 3 WT · 0G): Accelerates Reactor Cadence frequency by +8% (-8% cycle interval).',
    isPlaceholderAsset: true,
  },
  {
    id: 'rstore_crafted_moonstone_tank',
    name: 'Synthesized Moonstone Buffer',
    slot: 'reactorStorage',
    canonicalSlotLabel: 'Energy Storage',
    subtype: 'Material-Crafted Energy Storage · 0G Pure Hardware',
    weight: 4,
    maxEnergy: 120,
    shieldBonus: 10,
    emergencyReserveBuffer: true,
    origin: 'crafted',
    subSystemOrigin: 'material_crafted',
    heritageOrMaterial: 'Moonstone',
    maxGemSlots: 0,
    scrapCost: 22,
    gemCost: [{ gemId: 'moonstone', count: 1 }],
    subSystemModifiers: {
      maxEnergy: 120,
      shield: 10,
      emergencyReserveBuffer: true,
    },
    drawbackDescription: '4 WT Moonstone Buffer (22 Scrap + 1 Moonstone · 0G Pure Hardware)',
    linkedActionId: 'mod_torso_reactive_burst',
    description:
      'Material-crafted Energy Storage Sub-System (120 Max Energy · 4 WT · 0G): Grants +10 Layer 1 Shield and Emergency Reserve Buffer (20s CD: prevents 0E power trip once by injecting +18 E at 1 E).',
    isPlaceholderAsset: true,
  },
  {
    id: 'rdisch_crafted_rubellite_rail',
    name: 'Synthesized Rubellite Bus',
    slot: 'reactorDischarge',
    canonicalSlotLabel: 'Energy Discharge',
    subtype: 'Material-Crafted Energy Discharge · 0G Pure Hardware',
    weight: 2,
    maxDischargePerSec: 48,
    actionEnergyCostMultDelta: -0.1,
    accuracyMult: 1.1,
    origin: 'crafted',
    subSystemOrigin: 'material_crafted',
    heritageOrMaterial: 'Rubellite',
    maxGemSlots: 0,
    scrapCost: 22,
    gemCost: [{ gemId: 'rubellite', count: 1 }],
    subSystemModifiers: {
      maxDischargePerSec: 48,
      actionEnergyCostMultDelta: -0.1,
      lockAccuracyPct: 0.1,
    },
    drawbackDescription: '2 WT Rubellite Bus (22 Scrap + 1 Rubellite · 0G Pure Hardware)',
    linkedActionId: 'mod_torso_reactive_burst',
    description:
      'Material-crafted Energy Discharge Sub-System (48 E/s Peak Ceiling · 2 WT · 0G): Reduces active burst energy cost on Actions 1–3 by -10% and boosts Caster & Bow projectile velocity by +10%.',
    isPlaceholderAsset: true,
  },
  {
    id: 'rdisch_crafted_demantoid_vent',
    name: 'Synthesized Demantoid Regulator',
    slot: 'reactorDischarge',
    canonicalSlotLabel: 'Energy Discharge',
    subtype: 'Material-Crafted Energy Discharge · 0G Pure Hardware',
    weight: 2,
    maxDischargePerSec: 38,
    upkeepMultDelta: -0.08,
    overflowRoutingMode: 'heat_vent',
    origin: 'crafted',
    subSystemOrigin: 'material_crafted',
    heritageOrMaterial: 'Demantoid',
    maxGemSlots: 0,
    scrapCost: 22,
    gemCost: [{ gemId: 'demantoid', count: 1 }],
    subSystemModifiers: {
      maxDischargePerSec: 38,
      upkeepMultDelta: -0.08,
      overflowRoutingMode: 'heat_vent',
    },
    drawbackDescription: '2 WT Demantoid Regulator (22 Scrap + 1 Demantoid · 0G Pure Hardware)',
    linkedActionId: 'mod_torso_reactive_burst',
    description:
      'Material-crafted Energy Discharge Sub-System (38 E/s Peak Ceiling · 2 WT · 0G): Reduces all constant upkeep by -8% and vents -5 Reactor Heat whenever a cycle completes at 100% Energy.',
    isPlaceholderAsset: true,
  },
  {
    id: 'rload_crafted_hematite_turbine',
    name: 'Synthesized Hematite Impact Turbine',
    legacyNames: ['Synthesized Hematite Bleed-Loader'],
    slot: 'reactorLoader',
    canonicalSlotLabel: 'Active Loading',
    subtype: 'Material-Crafted Active Loading · Heavy Melee Bias · +16E (1.20s ICD) · 0G',
    weight: 3,
    activeLoadingMode: 'hematite_turbine',
    activeLoadEnergyPerEvent: 16,
    origin: 'crafted',
    subSystemOrigin: 'material_crafted',
    heritageOrMaterial: 'Hematite',
    maxGemSlots: 0,
    scrapCost: 22,
    gemCost: [{ gemId: 'hematite', count: 1 }],
    subSystemModifiers: {
      activeLoadingMode: 'hematite_turbine',
      thermalEfficiencyDelta: 0.08,
    },
    drawbackDescription: '3 WT Hematite Impact Turbine (22 Scrap + 1 Hematite · 0G Pure Hardware)',
    linkedActionId: 'mod_torso_reactive_burst',
    description:
      'Heavy Melee Bias impact turbine (3 WT · 0G): Restores +16E on melee combo finishers or heavy slams (1.20s ICD · 13.3 E/s max ceiling) and grants +8% Reactor Thermal Efficiency.',
    isPlaceholderAsset: true,
  },
  {
    id: 'rload_crafted_spinel_flywheel',
    name: 'Synthesized Spinel Tempo Flywheel',
    legacyNames: ['Synthesized Spinel Inertia Flywheel'],
    slot: 'reactorLoader',
    canonicalSlotLabel: 'Active Loading',
    subtype: 'Material-Crafted Active Loading · Ranged Salvo & Dash Bias · +10E (0.90s ICD) · 0G',
    weight: 2,
    activeLoadingMode: 'spinel_flywheel',
    activeLoadEnergyPerEvent: 10,
    maxEnergyDelta: -15,
    origin: 'crafted',
    subSystemOrigin: 'material_crafted',
    heritageOrMaterial: 'Spinel',
    maxGemSlots: 0,
    scrapCost: 22,
    gemCost: [{ gemId: 'spinel', count: 1 }],
    subSystemModifiers: {
      activeLoadingMode: 'spinel_flywheel',
      maxEnergyDelta: -15,
    },
    drawbackDescription: '-15 Max Energy & 2 WT Spinel Flywheel (22 Scrap + 1 Spinel · 0G Pure Hardware)',
    linkedActionId: 'mod_torso_reactive_burst',
    description:
      'Ranged Salvo & Dash Bias tempo flywheel (2 WT · 0G): Restores +10E on [B] Dash activation or ranged Action 3 / Action 5 salvos (0.90s ICD · 11.1 E/s max ceiling) / -15 Max Energy.',
    isPlaceholderAsset: true,
  },
  {
    id: 'legs_crafted_carnelian_outriggers',
    name: 'Synthesized Siege Load-Bearing Striders',
    slot: 'legs',
    canonicalSlotLabel: 'Leg Actuators',
    subtype: 'Material-Crafted Leg Striders · 0G Pure Hardware',
    stabilityBonus: 16,
    moveSpeedMult: 0.95,
    capacityBonus: 32,
    weight: 16,
    origin: 'crafted',
    subSystemOrigin: 'material_crafted',
    heritageOrMaterial: 'Carnelian + Titanite',
    maxGemSlots: 0,
    scrapCost: 35,
    gemCost: [
      { gemId: 'carnelian', count: 2 },
      { gemId: 'titanite', count: 1 },
    ],
    subSystemModifiers: {
      loadCapacity: 32,
      stability: 16,
      strideSpeedPct: -0.05,
    },
    drawbackDescription: '+16 WT Reinforced Strider Pistons & -5% Stride Speed (35 Scrap + 2 Carnelian + 1 Titanite · 0G Pure Hardware)',
    linkedActionId: 'mod_legs_seismic_stomp',
    description:
      'Material-crafted Frame Mod 2 (Leg Actuators): Massive +32 Load Capacity & +16 Grounding Stability, adding +16 WT (-5% Stride Speed).',
    isPlaceholderAsset: true,
  },
  {
    id: 'legs_crafted_charoite_featherstep',
    name: 'Synthesized Phantom Featherstep Striders',
    slot: 'legs',
    canonicalSlotLabel: 'Leg Actuators',
    subtype: 'Material-Crafted Leg Striders · 0G Pure Hardware',
    moveSpeedMult: 1.08,
    stabilityBonus: -4,
    capacityBonus: 12,
    weight: 5,
    origin: 'crafted',
    subSystemOrigin: 'material_crafted',
    heritageOrMaterial: 'Charoite + Rubellite',
    maxGemSlots: 0,
    scrapCost: 30,
    gemCost: [
      { gemId: 'charoite', count: 1 },
      { gemId: 'rubellite', count: 1 },
    ],
    subSystemModifiers: {
      loadCapacity: 12,
      strideSpeedPct: 0.08,
      stability: -4,
    },
    drawbackDescription: 'Low +12 Load Capacity & -4 Stability for Ultralight 5 WT Striders (30 Scrap + 1 Charoite + 1 Rubellite · 0G Pure Hardware)',
    linkedActionId: 'mod_legs_seismic_stomp',
    description:
      'Material-crafted Frame Mod 2 (Leg Actuators): Ultralight 5 WT striders (+8% Stride Speed, +12 Load Cap, -4 Stability) for Light Load (<30%) builds.',
    isPlaceholderAsset: true,
  },
];

/**
 * Unified Hardware Catalog aggregated from dedicated slot modules:
 * - Head: Dome Plate (`slot: 'head'`) + Mod 1 = Optics (`slot: 'optics'`) + Mod 2 = Sensory A + Mod 3 = Sensory B
 * - Arms: Aperture Plate (`slot: 'arms'`) + Mod 1 = Actuators (`slot: 'actuators'`)
 * - Frame: Frame Plating (`slot: 'plating'`) + Mod 1 = Reactor Core (`slot: 'reactor'`) + Parallel 0G Reactor Sub-Systems (`reactorStorage`, `reactorDischarge`, `reactorLoader`) + Mod 2 = Leg Actuators (`slot: 'legs'`)
 */
export const CANONICAL_HARDWARE_CATALOG: CanonicalHardwareItemDefinition[] = [
  ...CANONICAL_FRAME_PLATING,
  ...CANONICAL_REACTORS,
  ...CANONICAL_HEAD_OPTICS,
  ...CANONICAL_SENSORY_ARRAYS,
  ...CANONICAL_ARMS,
  ...CANONICAL_LEGS,
  ...CRAFTED_SUBMODULE_HARDWARE,
];

export { CANONICAL_FRAME_PLATING };

/** Type alias for a canonical chassis hardware or sub-module item definition. */
export type ChassisHardwareItemDefinition = CanonicalHardwareItemDefinition;

/** Master registry of all canonical exterior armor pieces, internal sub-modules, and crafted hardware parts. */
export const CHASSIS_HARDWARE_CATALOG: ChassisHardwareItemDefinition[] = CANONICAL_HARDWARE_CATALOG;

/**
 * Computes default physical weight (`WT`) for any hardware/armor/sub-mod piece if not explicitly set.
 * Scaled by chassis weight class (Light Recon vs. Medium Tactical/Arcane/Sanctum vs. Heavy Siege).
 */
export function getHardwareBaseWeight(item: CanonicalHardwareItemDefinition | undefined): number {
  if (!item) return 0;
  if (typeof item.weight === 'number') return item.weight;
  const text = `${item.id} ${item.name} ${item.subtype || ''}`.toLowerCase();
  const isLightHardware =
    item.baseLoadCapacity === 'light' ||
    text.includes('shadowcraft') ||
    text.includes('veilsight') ||
    text.includes('vx ') ||
    text.includes('_vx_') ||
    text.includes('whisperblade') ||
    text.includes('ghost') ||
    text.includes('phantom') ||
    text.includes('outrider') ||
    text.includes('ablative');
  const isHeavyHardware =
    item.baseLoadCapacity === 'heavy' ||
    item.baseLoadCapacity === 'superheavy' ||
    text.includes('fortress') ||
    text.includes('fire & ice') ||
    text.includes('fire_ice') ||
    text.includes('ironveil') ||
    text.includes('be ') ||
    text.includes('_be_') ||
    text.includes('nds ') ||
    text.includes('_nds_') ||
    text.includes('siegebreaker') ||
    text.includes('outrigger') ||
    text.includes('battleheart') ||
    text.includes('camelot') ||
    text.includes('tarkhan') ||
    text.includes('hardened');

  switch (item.slot) {
    case 'plating':
      if (item.baseLoadCapacity === 'superheavy') return 36;
      if (isHeavyHardware) return 32;
      if (isLightHardware) return 8;
      return text.includes('dawnforge') ? 26 : 16;
    case 'head':
      if (isHeavyHardware) return 12;
      if (isLightHardware) return 3;
      return 6;
    case 'optics':
      if (isHeavyHardware) return 5;
      if (isLightHardware) return 1;
      return 2;
    case 'sensoryA':
    case 'sensoryB':
      if (isHeavyHardware) return 4;
      if (isLightHardware) return 1;
      return 2;
    case 'arms':
      if (isHeavyHardware) return 16;
      if (isLightHardware) return 4;
      return 8;
    case 'actuators':
      if (isHeavyHardware) return 8;
      if (isLightHardware) return 2;
      return 4;
    case 'reactor':
      if (isHeavyHardware) return 14;
      if (isLightHardware) return 4;
      return 8;
    case 'reactorStorage':
      return 3;
    case 'reactorDischarge':
    case 'reactorLoader':
      return 2;
    case 'legs':
      if (isHeavyHardware) return 14;
      if (isLightHardware) return 3;
      return 7;
    default:
      return 6;
  }
}

/**
 * Computes the constant passive energy draw (`upkeepPerSec` in E/s) of a chassis hardware item
 * per Energy System Overhaul Specification v2.1 §2.2:
 * - Exterior Armor (`head`, `arms`, `plating`): `0.0 E/s` on pure mechanical Ablative/Hardened plating;
 *   `0.4 E/s` on Head/Arms Reactive/Layered plating; `1.2 E/s` on Core Frame Reactive/Layered plating with active field coils.
 * - Head Optics (`optics`): `0.8–1.8 E/s`
 * - Sensory Arrays (`sensoryA`, `sensoryB`): `0.5–1.2 E/s`
 * - Arm Actuators (`actuators`): `0.6–1.4 E/s`
 * - Leg Actuators (`legs`): `0.5–1.2 E/s`
 * - Reactor Core & Parallel Reactor Sub-Systems (`reactor`, `reactorStorage`, `reactorDischarge`, `reactorLoader`): `0.0 E/s`
 */
export function getHardwareConstantUpkeep(
  item: CanonicalHardwareItemDefinition | undefined
): number {
  if (!item) return 0;
  if (typeof item.upkeepPerSec === 'number') return item.upkeepPerSec;

  const wt = getHardwareBaseWeight(item);
  switch (item.slot) {
    case 'plating':
      if (item.armorType === 'Reactive' || item.armorType === 'Layered') {
        return 1.2;
      }
      return (item.shieldBonus ?? 0) >= 60 ? 0.8 : 0.0;
    case 'head':
    case 'arms':
      if (item.armorType === 'Reactive' || item.armorType === 'Layered') {
        return 0.4;
      }
      return (item.shieldBonus ?? 0) >= 16 ? 0.3 : 0.0;
    case 'optics':
      if (wt >= 4 || (item.lightBonus ?? 0) >= 1.5) return 1.8;
      if (wt <= 1) return 0.8;
      return 1.2;
    case 'sensoryA':
    case 'sensoryB':
      if (item.enablesInertiaHud || wt >= 4) return 1.2;
      if (wt <= 2) return 0.5;
      return 0.8;
    case 'actuators':
      if (wt >= 7) return 1.4;
      if (wt <= 3) return 0.6;
      return 1.0;
    case 'legs':
      if (wt >= 12) return 1.2;
      if (wt <= 5) return 0.5;
      return 0.8;
    case 'reactor':
    case 'reactorStorage':
    case 'reactorDischarge':
    case 'reactorLoader':
    default:
      return 0.0;
  }
}

/**
 * Computes the Frame Load Capacity bonus granted by Frame sub-mods (`Reactor Core` and `Leg Actuators`).
 */
export function getHardwareCapacityBonus(
  item: CanonicalHardwareItemDefinition | undefined
): number {
  if (!item) return 0;
  if (typeof item.capacityBonus === 'number') return item.capacityBonus;
  const descLower = `${item.name} ${item.subtype} ${item.description}`.toLowerCase();
  if (item.slot === 'reactor') {
    if (descLower.includes('phantom') || descLower.includes('shadow')) {
      return 28;
    }
    if (
      descLower.includes('infinite') ||
      descLower.includes('battleheart') ||
      descLower.includes('furnace')
    ) {
      return 26;
    }
    return 24;
  }
  if (item.slot === 'legs') {
    if (
      descLower.includes('outrigger') ||
      descLower.includes('piledriver') ||
      descLower.includes('stabilizer') ||
      descLower.includes('camelot')
    ) {
      return 26;
    }
    if (descLower.includes('ghost') || descLower.includes('shadow')) {
      return 24;
    }
    return 24;
  }
  return 0;
}

/**
 * Section 4 & Energy v2.1 §8.1 Sub-System Gemstone Tuning Entry for `reactor` (`1G–2G`) and `optics` (`1G`).
 */
export interface SubSystemGemTuningEntry {
  delta: SubSystemStatDelta;
  weightDelta: number;
  summaryText: string;
}

/**
 * Canonical Section 4 & Energy v2.1 §8.1 Sub-System Gemstone Tuning Table (`reactor` & `optics` Only).
 * - `sensoryA`, `sensoryB`, `actuators`, `legs`, `reactorStorage`, `reactorDischarge`, and `reactorLoader` are `0G` pure mechanical/electronic hardware and do not accept gemstones.
 * - Duplicate gemstones in a `2G` Reactor Core apply `[1.0, 0.7]` diminishing returns to both positive stats and drawbacks.
 * - Never grants Exterior Armor stats (`durability`, `rating`, `threshold`).
 */
export const SUBSYSTEM_GEM_TUNING_TABLE: Record<
  'reactor' | 'optics',
  Record<GemId, SubSystemGemTuningEntry>
> = {
  reactor: {
    moonstone: {
      delta: { shield: 14, cooldownPct: -0.03, maxEnergyDelta: 25 },
      weightDelta: 2,
      summaryText: '+25 Max Energy, +14 Shield, -3% Cooldowns / +2 WT',
    },
    spinel: {
      delta: {
        heatVentingPct: 0.06,
        cooldownPct: -0.03,
        activeLoadingPulsePct: 0.1,
        dashEnergyCostMultDelta: -0.12,
      },
      weightDelta: 2,
      summaryText: '+10% Active Loading Yield, -12% Dash E Cost, +6% Venting / +2 WT',
    },
    carnelian: {
      delta: { loadCapacity: 8, heatVentingPct: 0.04 },
      weightDelta: 4,
      summaryText: '+8 Load Cap, +4% Heat Venting / +4 WT',
    },
    titanite: {
      delta: { shield: 10, stability: 4 },
      weightDelta: 3,
      summaryText: '+10 Shield, +4 Stability / +3 WT',
    },
    demantoid: {
      delta: {
        heatVentingPct: 0.08,
        cooldownPct: -0.04,
        thermalEfficiencyDelta: 0.06,
      },
      weightDelta: 2,
      summaryText: '+6% Thermal Eff, +8% Heat Venting, -4% Cooldowns / +2 WT',
    },
    kyanite: {
      delta: {
        cooldownPct: -0.04,
        shield: 8,
        reactorCadencePct: 0.08,
      },
      weightDelta: 2,
      summaryText: '+8% Reactor Cadence, -4% Cooldowns, +8 Shield / +2 WT',
    },
    charoite: {
      delta: { cooldownPct: -0.04, effectiveWeightDelta: -2, shield: -4 },
      weightDelta: -2,
      summaryText: '-4% Cooldowns, -2 WT Ultralight / -4 Shield',
    },
    rubellite: {
      delta: {
        shield: 12,
        cooldownPct: -0.03,
        heatVentingPct: -0.04,
        reactorOutputPct: 0.09,
      },
      weightDelta: 0,
      summaryText: '+9% Reactor Output (E/cycle), +12 Shield / -4% Heat Venting',
    },
    hematite: {
      delta: {
        heatVentingPct: 0.08,
        loadCapacity: 4,
        shield: -4,
        reactorOutputPct: 0.1,
        thermalEfficiencyDelta: -0.05,
      },
      weightDelta: 3,
      summaryText: '+10% Output, +8% Heat Venting / -5% Thermal Eff, -4 Shield, +3 WT',
    },
  },
  optics: {
    moonstone: {
      delta: { shield: 8, lockAccuracyPct: 0.06, heatVentingPct: -0.02 },
      weightDelta: 0,
      summaryText: '+8 Shield, +6% Lock Accuracy / -2% Heat Venting',
    },
    spinel: {
      delta: { lockAccuracyPct: 0.08, staggerDamagePct: 0.04, heatVentingPct: -0.02 },
      weightDelta: 0,
      summaryText: '+8% Lock Accuracy, +4% Stagger Dmg / -2% Heat Venting',
    },
    carnelian: {
      delta: { staggerDamagePct: 0.06, stability: 4, lockAccuracyPct: -0.03 },
      weightDelta: 0,
      summaryText: '+6% Stagger Dmg, +4 Stability / -3% Lock Accuracy',
    },
    titanite: {
      delta: { shield: 6, lockAccuracyPct: 0.07, heatVentingPct: -0.02 },
      weightDelta: 0,
      summaryText: '+6 Shield, +7% Lock Accuracy / -2% Heat Venting',
    },
    demantoid: {
      delta: { cooldownPct: -0.05, lockAccuracyPct: 0.06, staggerDamagePct: -0.03 },
      weightDelta: 0,
      summaryText: '-5% Cooldowns, +6% Lock Accuracy / -3% Stagger Dmg',
    },
    kyanite: {
      delta: { lightRadius: 0.7, lockAccuracyPct: 0.09, stability: -2 },
      weightDelta: 0,
      summaryText: '+0.7 Light, +9% Lock Accuracy / -2 Stability',
    },
    charoite: {
      delta: { lightRadius: 0.7, staggerDamagePct: 0.06, stability: -3 },
      weightDelta: 0,
      summaryText: '+0.7 Light, +6% Stagger Dmg / -3 Stability',
    },
    rubellite: {
      delta: { staggerDamagePct: 0.05, cooldownPct: -0.04, stability: -2 },
      weightDelta: 0,
      summaryText: '+5% Stagger Dmg, -4% Cooldowns / -2 Stability',
    },
    hematite: {
      delta: { lockAccuracyPct: 0.07, heatVentingPct: 0.04, shield: -3 },
      weightDelta: 0,
      summaryText: '+7% Lock Accuracy, +4% Heat Venting / -3 Shield',
    },
  },
};

/**
 * Returns a concise slot-adaptive summary of what socketing a Gemstone into a given hardware slot does.
 * - For Exterior Armor (`'plating' | 'head' | 'arms'`), returns the exact §5 Per-Slot Gemstone Harmonic payload.
 * - For `reactor` (`1G–2G`) and `optics` (`1G`), returns the exact Internal Sub-Systems Spec §4 Gemstone Tuning payload.
 * - For `0G` mechanical/electronic hardware (`sensoryA`, `sensoryB`, `actuators`, `legs`, `reactorStorage`, `reactorDischarge`, `reactorLoader`), returns a clear `0G` notice.
 */
export function getHardwareGemBonusDescription(
  slot: CanonicalHardwareItemDefinition['slot'],
  gem: GemId
): string {
  if (slot === 'plating' || slot === 'head' || slot === 'arms') {
    return getPerSlotGemstoneHarmonicText(slot, gem);
  }
  if (slot === 'reactor' || slot === 'optics') {
    return SUBSYSTEM_GEM_TUNING_TABLE[slot][gem]?.summaryText || 'Sub-System Harmonic Conduit';
  }
  return '0G Pure Mechanical / Electronic Hardware (No Gemstone Sockets)';
}

/**
 * Finds a canonical hardware item by its ID, display name, or Gem-modified composite instance ID
 * (`<baseId>::<gem1>+<gem2>`).
 */
export function findHardwareItemByNameOrId(
  nameOrId: string | undefined | null,
  options?: {
    reactorFamily?: string | null;
    prismaticUniversalAffinity?: boolean;
    priorChassisGemCounts?: Partial<Record<GemId, number>>;
  }
): CanonicalHardwareItemDefinition | undefined {
  if (!nameOrId) return undefined;

  const { baseId, installedGems, slotGems } = parseEquipmentInstanceId(nameOrId);
  const norm = baseId.trim().toLowerCase();
  const baseItem = CANONICAL_HARDWARE_CATALOG.find(
    (item) =>
      item.id.toLowerCase() === norm ||
      item.name.toLowerCase() === norm ||
      item.legacyNames?.some((legacy) => legacy.toLowerCase() === norm)
  );
  if (!baseItem) return undefined;
  if (installedGems.length === 0) return baseItem;

  const baseWeight = getHardwareBaseWeight(baseItem);
  const baseCap = getHardwareCapacityBonus(baseItem);
  const canonicalCompositeId = buildEquipmentInstanceId(
    baseItem.id,
    slotGems.length > 0 ? slotGems : installedGems
  );

  // ─── Exterior Armor 5-Step Socket Calculation Engine (§5 & §6) ──────────────
  if (baseItem.slot === 'plating' || baseItem.slot === 'head' || baseItem.slot === 'arms') {
    const gemSocketsCount: 2 | 3 = baseItem.maxGemSlots === 3 ? 3 : 2;
    const socketArray = slotGems.length > 0 ? slotGems : installedGems;
    const evalResult = evaluateExteriorArmorPieceSockets(
      {
        id: baseItem.id,
        slot: baseItem.slot,
        gemSockets: gemSocketsCount,
      },
      socketArray,
      {
        reactorFamily: options?.reactorFamily,
        prismaticUniversalAffinity: options?.prismaticUniversalAffinity,
        priorChassisGemCounts: options?.priorChassisGemCounts,
      }
    );

    const gemDelta = evalResult.totalGemAndComboDelta;
    const combinedPieceModifiers = sumStatDeltas(baseItem.baseModifiers, gemDelta);

    const extraArmorDurability = gemDelta.armorDurability ?? 0;
    const extraArmorRating = gemDelta.armorRating ?? 0;
    const extraArmorThreshold = gemDelta.armorThreshold ?? 0;
    const extraShield = gemDelta.shieldCapacity ?? 0;
    const extraStability = (gemDelta.stability ?? 0) + (gemDelta.chargeStability ?? 0);
    const extraCapacity = gemDelta.loadCapacity ?? 0;
    const extraWeight = gemDelta.effectiveWeightDelta ?? 0;
    const extraLight = (gemDelta.lightRadiusM ?? 0) + (gemDelta.opticsRangeM ?? 0);

    const moveSpeedMult = (baseItem.moveSpeedMult ?? 1.0) * (1 + (gemDelta.moveSpeedPct ?? 0));
    const heatVentMult =
      (baseItem.heatVentMult ?? 1.0) * (1 + (gemDelta.heatDissipationPct ?? 0));
    const tellDurationMult =
      (baseItem.tellDurationMult ?? 1.0) * Math.max(0.5, 1 - (gemDelta.meleeTempoPct ?? 0));
    const cooldownMult =
      (baseItem.cooldownMult ?? 1.0) *
      Math.max(
        0.5,
        1 -
          ((gemDelta.reloadDrawSpeedPct ?? 0) * 0.5 +
            (gemDelta.heatCostPct ? -gemDelta.heatCostPct * 0.5 : 0))
      );
    const accuracyMult =
      (baseItem.accuracyMult ?? 1.0) *
      (1 +
        (gemDelta.lockOnSpeedPct ?? 0) * 0.5 +
        (gemDelta.projectileTrackingPct ?? 0) * 0.5 +
        (gemDelta.recoilControlPct ?? 0) * 0.5);

    const comboLabel = evalResult.activeCombo ? `[${evalResult.activeCombo.name}]` : null;
    const deltaBadges = formatStatDeltaBadges(gemDelta);

    return {
      ...baseItem,
      id: canonicalCompositeId,
      name: formatModifiedEquipmentName(baseItem.name, installedGems),
      weight: Math.max(1, baseWeight + extraWeight),
      capacityBonus:
        baseCap + extraCapacity !== 0 ? baseCap + extraCapacity : baseItem.capacityBonus,
      baseLoadCapacityNumber: baseItem.baseLoadCapacityNumber,
      baseModifiers: combinedPieceModifiers,
      socketEvalResult: evalResult,
      drawbackDescription: [
        baseItem.drawbackDescription,
        comboLabel,
        deltaBadges.length > 0 ? deltaBadges.join(', ') : null,
      ]
        .filter(Boolean)
        .join(' · '),
      shieldBonus: Math.max(0, (baseItem.shieldBonus ?? 0) + extraShield),
      armorDurability: Math.max(1, (baseItem.armorDurability ?? 0) + extraArmorDurability),
      armorRating: Math.max(0, (baseItem.armorRating ?? 0) + extraArmorRating),
      armorThreshold: Math.max(0, (baseItem.armorThreshold ?? 0) + extraArmorThreshold),
      lightBonus:
        (baseItem.lightBonus ?? 0) + extraLight !== 0
          ? Number(((baseItem.lightBonus ?? 0) + extraLight).toFixed(2))
          : baseItem.lightBonus,
      stabilityBonus:
        (baseItem.stabilityBonus ?? 0) + extraStability !== 0
          ? (baseItem.stabilityBonus ?? 0) + extraStability
          : baseItem.stabilityBonus,
      moveSpeedMult:
        Math.abs(moveSpeedMult - 1.0) > 0.001
          ? Number(moveSpeedMult.toFixed(3))
          : baseItem.moveSpeedMult,
      heatVentMult:
        Math.abs(heatVentMult - 1.0) > 0.001
          ? Number(heatVentMult.toFixed(3))
          : baseItem.heatVentMult,
      cooldownMult:
        Math.abs(cooldownMult - 1.0) > 0.001
          ? Number(cooldownMult.toFixed(3))
          : baseItem.cooldownMult,
      tellDurationMult:
        Math.abs(tellDurationMult - 1.0) > 0.001
          ? Number(tellDurationMult.toFixed(3))
          : baseItem.tellDurationMult,
      accuracyMult:
        Math.abs(accuracyMult - 1.0) > 0.001
          ? Number(accuracyMult.toFixed(3))
          : baseItem.accuracyMult,
    };
  }

  // ─── Internal Chassis Sub-Modules (§4: Only `reactor` 1G-2G & `optics` 1G accept gems) ───
  const maxAllowedSubSystemGems = baseItem.maxGemSlots ?? 0;
  if (
    maxAllowedSubSystemGems === 0 ||
    (baseItem.slot !== 'reactor' && baseItem.slot !== 'optics')
  ) {
    // Hard validation guard (§4): 0G slots never apply gemstone effects
    return baseItem;
  }

  const activeSubSystemGems = installedGems.slice(0, maxAllowedSubSystemGems);
  if (activeSubSystemGems.length === 0) return baseItem;

  const validSlotGems: Array<GemId | null> =
    slotGems.length > 0
      ? slotGems.slice(0, maxAllowedSubSystemGems)
      : activeSubSystemGems;
  const clampedCompositeId = buildEquipmentInstanceId(baseItem.id, validSlotGems);

  let extraShield = 0;
  let extraLight = 0;
  let extraWeight = 0;
  let extraCapacity = 0;
  let extraStability = 0;
  let heatVentPctDelta = 0;
  let cooldownPctDelta = 0;
  let lockAccuracyPctDelta = 0;
  let staggerDamagePctDelta = 0;
  let reactorCadencePctDelta = 0;
  let reactorOutputPctDelta = 0;
  let thermalEfficiencyDelta = 0;
  let maxEnergyDelta = 0;
  let activeLoadingPulsePctDelta = 0;
  let dashEnergyCostMultDelta = 0;
  const drawbackNotes: string[] = [];
  const copyCounts = new Map<GemId, number>();

  for (const gem of activeSubSystemGems) {
    const tuning = SUBSYSTEM_GEM_TUNING_TABLE[baseItem.slot][gem];
    if (!tuning) continue;
    const prevCopies = copyCounts.get(gem) ?? 0;
    // §4: Duplicate Diminishing Returns on 2G Reactors: [1.0, 0.7] scaling
    const scale = prevCopies === 0 ? 1.0 : 0.7;
    copyCounts.set(gem, prevCopies + 1);

    const d = tuning.delta;
    if (d.shield) extraShield += Math.round(d.shield * scale);
    if (d.lightRadius) extraLight += Number((d.lightRadius * scale).toFixed(2));
    if (d.loadCapacity) extraCapacity += Math.round(d.loadCapacity * scale);
    if (d.stability) extraStability += Math.round(d.stability * scale);
    if (d.heatVentingPct) heatVentPctDelta += d.heatVentingPct * scale;
    if (d.cooldownPct) cooldownPctDelta += d.cooldownPct * scale;
    if (d.lockAccuracyPct) lockAccuracyPctDelta += d.lockAccuracyPct * scale;
    if (d.staggerDamagePct) staggerDamagePctDelta += d.staggerDamagePct * scale;
    if (d.reactorCadencePct) reactorCadencePctDelta += d.reactorCadencePct * scale;
    if (d.reactorOutputPct) reactorOutputPctDelta += d.reactorOutputPct * scale;
    if (d.thermalEfficiencyDelta) thermalEfficiencyDelta += d.thermalEfficiencyDelta * scale;
    if (d.maxEnergyDelta) maxEnergyDelta += Math.round(d.maxEnergyDelta * scale);
    if (d.activeLoadingPulsePct) activeLoadingPulsePctDelta += d.activeLoadingPulsePct * scale;
    if (d.dashEnergyCostMultDelta) dashEnergyCostMultDelta += d.dashEnergyCostMultDelta * scale;
    extraWeight += Math.round(tuning.weightDelta * scale);

    const scaleSuffix = scale < 1.0 ? ' (70% Dup)' : '';
    drawbackNotes.push(`${tuning.summaryText}${scaleSuffix}`);
  }

  const heatVentMult = (baseItem.heatVentMult ?? 1.0) * (1 + heatVentPctDelta);
  const cooldownMult = (baseItem.cooldownMult ?? 1.0) * (1 + cooldownPctDelta);
  const accuracyMult = (baseItem.accuracyMult ?? 1.0) * (1 + lockAccuracyPctDelta);
  const staggerDamageMult =
    (baseItem.staggerDamageMult ?? 1.0) * (1 + staggerDamagePctDelta);

  const modifiedEnergyPerCycle =
    baseItem.energyPerCycle !== undefined
      ? Number((baseItem.energyPerCycle * (1 + reactorOutputPctDelta)).toFixed(1))
      : undefined;
  const modifiedCycleIntervalSec =
    baseItem.cycleIntervalSec !== undefined
      ? Number(
          Math.max(0.45, baseItem.cycleIntervalSec * (1 - reactorCadencePctDelta)).toFixed(3)
        )
      : undefined;
  const modifiedThermalEfficiency =
    baseItem.thermalEfficiency !== undefined
      ? Number(
          Math.max(0.5, Math.min(0.98, baseItem.thermalEfficiency + thermalEfficiencyDelta)).toFixed(
            3
          )
        )
      : undefined;

  return {
    ...baseItem,
    id: clampedCompositeId,
    name: formatModifiedEquipmentName(baseItem.name, activeSubSystemGems),
    weight: Math.max(1, baseWeight + extraWeight),
    capacityBonus:
      baseCap + extraCapacity !== 0 ? baseCap + extraCapacity : baseItem.capacityBonus,
    energyPerCycle: modifiedEnergyPerCycle,
    cycleIntervalSec: modifiedCycleIntervalSec,
    thermalEfficiency: modifiedThermalEfficiency,
    maxEnergy:
      maxEnergyDelta !== 0 ? (baseItem.maxEnergy ?? 0) + maxEnergyDelta : baseItem.maxEnergy,
    subSystemModifiers: {
      ...baseItem.subSystemModifiers,
      reactorCadencePct:
        (baseItem.subSystemModifiers?.reactorCadencePct ?? 0) + reactorCadencePctDelta,
      reactorOutputPct:
        (baseItem.subSystemModifiers?.reactorOutputPct ?? 0) + reactorOutputPctDelta,
      thermalEfficiencyDelta:
        (baseItem.subSystemModifiers?.thermalEfficiencyDelta ?? 0) + thermalEfficiencyDelta,
      maxEnergyDelta: (baseItem.subSystemModifiers?.maxEnergyDelta ?? 0) + maxEnergyDelta,
      activeLoadingPulsePct:
        (baseItem.subSystemModifiers?.activeLoadingPulsePct ?? 0) + activeLoadingPulsePctDelta,
      dashEnergyCostMultDelta:
        (baseItem.subSystemModifiers?.dashEnergyCostMultDelta ?? 0) + dashEnergyCostMultDelta,
    },
    drawbackDescription: [baseItem.drawbackDescription, ...drawbackNotes]
      .filter(Boolean)
      .join(' · '),
    shieldBonus:
      (baseItem.shieldBonus || 0) + extraShield !== 0
        ? Math.max(0, (baseItem.shieldBonus || 0) + extraShield)
        : baseItem.shieldBonus,
    // Spec §1 Rule 2 & §4: Internal Chassis Modules MUST always have 0 Armor
    armorDurability: undefined,
    armorRating: undefined,
    armorThreshold: undefined,
    lightBonus:
      (baseItem.lightBonus || 0) + extraLight > 0
        ? Number(((baseItem.lightBonus || 0) + extraLight).toFixed(2))
        : baseItem.lightBonus,
    stabilityBonus:
      (baseItem.stabilityBonus || 0) + extraStability !== 0
        ? (baseItem.stabilityBonus || 0) + extraStability
        : baseItem.stabilityBonus,
    heatVentMult:
      Math.abs(heatVentMult - 1.0) > 0.001
        ? Number(heatVentMult.toFixed(3))
        : baseItem.heatVentMult,
    cooldownMult:
      Math.abs(cooldownMult - 1.0) > 0.001
        ? Number(cooldownMult.toFixed(3))
        : baseItem.cooldownMult,
    accuracyMult:
      Math.abs(accuracyMult - 1.0) > 0.001
        ? Number(accuracyMult.toFixed(3))
        : baseItem.accuracyMult,
    staggerDamageMult:
      Math.abs(staggerDamageMult - 1.0) > 0.001
        ? Number(staggerDamageMult.toFixed(3))
        : baseItem.staggerDamageMult,
  };
}

/**
 * Resolves the pilot's active Frame Plating, Dome Plate + Optics/Sensory, Aperture Plate + Actuators,
 * Reactor Core, Parallel 0G Reactor Sub-Systems (`reactorStorage`, `reactorDischarge`, `reactorLoader`),
 * and Leg Actuators stats dynamically from equipped gear.
 */
export function resolveEquippedHardwareStats(state: OrionState): {
  baseLoadCapacity: FrameLoadCapacity;
  baseLoadCapacityNumber: number;
  armorType: 'Ablative' | 'Reactive' | 'Hardened' | 'Layered';
  armorThreshold: number;
  armorRating: number;
  baseArmorDurability: number;
  baseShieldCapacity: number;
  hardwareShieldBonus: number;
  hardwareArmorBonus: number;
  hardwareLightBonus: number;
  reactorFamily: 'Ichor' | 'Mana' | 'Ether';
  moveSpeedMult: number;
  heatVentMult: number;
  cooldownMult: number;
  tellDurationMult: number;
  accuracyMult: number;
  staggerDamageMult: number;
  stabilityBonus: number;
  attackMassBonus: number;
  chargeMassPct: number;
  chargeStabilityBonus: number;
  heatCapacityBonus: number;
  shieldRechargeRateMult: number;
  shieldRechargeDelayMult: number;
  parryWindowBonusSec: number;
  supportRepairPowerMult: number;
  armorRepairEfficiencyMult: number;
  dashIFrameBonusSec: number;
  guardMitigationBonusPct: number;
  armorHeatCostMult: number;
  energyCapacityPctBonus: number;
  thermalLockoutDurationMult: number;
  parryShieldRestoreBonus: number;
  parryEnergyRestoreBonus: number;
  effectiveWeightDelta: number;
  prismaticUniversalAffinity: boolean;
  enablesInertiaHud: boolean;
  activeArmorCombos: Array<{ slot: 'plating' | 'head' | 'arms'; combo: ArmorGemResonanceCombo }>;
  /** Energy v2.1 resolved reactor & sub-system bus parameters */
  energyPerCycle: number;
  cycleIntervalSec: number;
  thermalEfficiency: number;
  passiveHeatVent: number;
  maxEnergy: number;
  maxDischargePerSec: number;
  hardwareUpkeepPerSec: number;
  upkeepMultDelta: number;
  actionEnergyCostMultDelta: number;
  activeLoadingPulseMult: number;
  dashEnergyCostMult: number;
  emergencyReserveBuffer: boolean;
  overflowRoutingMode:
    | 'beam_overcharge'
    | 'aegis_shunt'
    | 'heat_vent'
    | 'shield_pulse'
    | null;
  allowOvercurrentSurge: boolean;
  overcurrentHeatPerExcessE: number;
  shieldEmergencyShunt: boolean;
  activeLoadingMode:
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
  equippedReactorId: string | null;
} {
  const fallbackProfile = TRAIT_REGISTRY[state.traitLine] || TRAIT_REGISTRY.Warrior;

  const equippedReactorItem = findHardwareItemByNameOrId(state.equipmentSlots?.reactorCore);
  const reactorFamily: 'Ichor' | 'Mana' | 'Ether' =
    equippedReactorItem?.reactorFamily || state.reactor || fallbackProfile.reactor || 'Ichor';

  // Track cumulative gem counts across Plating -> Head -> Arms for the chassis-wide duplicate taper
  const chassisArmorGemCounts: Partial<Record<GemId, number>> = {};
  const recordArmorGemCounts = (item?: CanonicalHardwareItemDefinition) => {
    const details = item?.socketEvalResult?.socketDetails;
    if (!details) return;
    for (const d of details) {
      chassisArmorGemCounts[d.gemId] = (chassisArmorGemCounts[d.gemId] ?? 0) + 1;
    }
  };

  // Evaluate Core Frame first to detect Prismatic Core Triad (`prismaticUniversalAffinity`)
  const equippedTorsoItem = findHardwareItemByNameOrId(state.equipmentSlots?.plating, {
    reactorFamily,
    prismaticUniversalAffinity: false,
    priorChassisGemCounts: { ...chassisArmorGemCounts },
  });
  recordArmorGemCounts(equippedTorsoItem);
  const prismaticUniversalAffinity =
    equippedTorsoItem?.socketEvalResult?.activeCombo?.id === 'prismatic_core';

  const equippedHeadItem = findHardwareItemByNameOrId(state.equipmentSlots?.head, {
    reactorFamily,
    prismaticUniversalAffinity,
    priorChassisGemCounts: { ...chassisArmorGemCounts },
  });
  recordArmorGemCounts(equippedHeadItem);
  const equippedArmsItem = findHardwareItemByNameOrId(state.equipmentSlots?.arms, {
    reactorFamily,
    prismaticUniversalAffinity,
    priorChassisGemCounts: { ...chassisArmorGemCounts },
  });

  const equippedOpticsItem = findHardwareItemByNameOrId(state.equipmentSlots?.headOptics);
  const equippedActuatorsItem = findHardwareItemByNameOrId(state.equipmentSlots?.armActuators);
  const equippedLegsItem = findHardwareItemByNameOrId(state.equipmentSlots?.legs);
  const equippedSensoryA = findHardwareItemByNameOrId(state.equipmentSlots?.sensoryA);
  const equippedSensoryB = findHardwareItemByNameOrId(state.equipmentSlots?.sensoryB);
  const equippedReactorStorage = findHardwareItemByNameOrId(state.equipmentSlots?.reactorStorage);
  const equippedReactorDischarge = findHardwareItemByNameOrId(
    state.equipmentSlots?.reactorDischarge
  );
  const equippedReactorLoader = findHardwareItemByNameOrId(state.equipmentSlots?.reactorLoader);

  const baseLoadCapacity: FrameLoadCapacity =
    equippedTorsoItem?.baseLoadCapacity ||
    (fallbackProfile.weightClass as FrameLoadCapacity) ||
    'medium';

  const defaultLoadCapByClass =
    baseLoadCapacity === 'superheavy'
      ? 140
      : baseLoadCapacity === 'heavy'
        ? 112
        : baseLoadCapacity === 'light'
          ? 84
          : 90;

  const baseLoadCapacityNumber =
    equippedTorsoItem?.baseLoadCapacityNumber ?? defaultLoadCapByClass;

  const armorType: 'Ablative' | 'Reactive' | 'Hardened' | 'Layered' =
    equippedTorsoItem?.armorType || fallbackProfile.baseArmor?.type || 'Reactive';

  // Only exterior plating (Frame Plating, Dome Plate, Aperture Plate) contributes to Armor Threshold & Rating
  const armorThreshold = Math.max(
    0,
    (equippedTorsoItem?.armorThreshold ?? fallbackProfile.baseArmor?.threshold ?? 6) +
      (equippedHeadItem?.armorThreshold ?? 0) +
      (equippedArmsItem?.armorThreshold ?? 0)
  );

  const armorRating = Math.max(
    0,
    (equippedTorsoItem?.armorRating ?? fallbackProfile.baseArmor?.rating ?? 10) +
      (equippedHeadItem?.armorRating ?? 0) +
      (equippedArmsItem?.armorRating ?? 0)
  );

  const baseArmorDurability =
    equippedTorsoItem?.armorDurability ?? fallbackProfile.baseArmor?.durability ?? 130;

  const baseShieldCapacity =
    equippedTorsoItem?.shieldBonus ?? fallbackProfile.baseShield?.capacity ?? 50;

  let hardwareShieldBonus = 0;
  let hardwareArmorBonus = 0;
  let hardwareLightBonus = 0;
  let moveSpeedMult = 1.0;
  let heatVentMult = 1.0;
  let cooldownMult = 1.0;
  let tellDurationMult = 1.0;
  let accuracyMult = 1.0;
  let staggerDamageMult = 1.0;
  let stabilityBonus = 0;
  let attackMassBonus = 0;

  // Exterior Armor Pieces (Head Dome Plate & Arms Aperture Plate) grant Armor Durability
  for (const exteriorArmor of [equippedHeadItem, equippedArmsItem]) {
    if (exteriorArmor?.armorDurability) {
      hardwareArmorBonus += exteriorArmor.armorDurability;
    }
  }

  // All non-torso hardware pieces can contribute Shield, Light, and Mechanical Domain stats
  for (const hw of [
    equippedReactorItem,
    equippedReactorStorage,
    equippedReactorDischarge,
    equippedReactorLoader,
    equippedHeadItem,
    equippedOpticsItem,
    equippedArmsItem,
    equippedActuatorsItem,
    equippedLegsItem,
    equippedSensoryA,
    equippedSensoryB,
  ]) {
    if (!hw) continue;
    if (hw.shieldBonus) hardwareShieldBonus += hw.shieldBonus;
    if (hw.lightBonus) hardwareLightBonus += hw.lightBonus;
    if (hw.moveSpeedMult) moveSpeedMult *= hw.moveSpeedMult;
    if (hw.heatVentMult) heatVentMult *= hw.heatVentMult;
    if (hw.cooldownMult) cooldownMult *= hw.cooldownMult;
    if (hw.tellDurationMult) tellDurationMult *= hw.tellDurationMult;
    if (hw.accuracyMult) accuracyMult *= hw.accuracyMult;
    if (hw.staggerDamageMult) staggerDamageMult *= hw.staggerDamageMult;
    if (hw.stabilityBonus) stabilityBonus += hw.stabilityBonus;
    if (hw.attackMassBonus) attackMassBonus += hw.attackMassBonus;
  }

  if (equippedTorsoItem) {
    if (equippedTorsoItem.lightBonus) hardwareLightBonus += equippedTorsoItem.lightBonus;
    if (equippedTorsoItem.moveSpeedMult) moveSpeedMult *= equippedTorsoItem.moveSpeedMult;
    if (equippedTorsoItem.heatVentMult) heatVentMult *= equippedTorsoItem.heatVentMult;
    if (equippedTorsoItem.cooldownMult) cooldownMult *= equippedTorsoItem.cooldownMult;
    if (equippedTorsoItem.stabilityBonus) stabilityBonus += equippedTorsoItem.stabilityBonus;
  }

  // Only physical/ward shields grant passiveArmorBonus
  for (const wpnSlotId of [
    state.equipmentSlots?.slot1,
    state.equipmentSlots?.slot2,
    state.equipmentSlots?.slot3,
  ]) {
    if (!wpnSlotId) continue;
    const wDef = getWeaponDefinition(wpnSlotId);
    if (wDef?.passiveArmorBonus && wDef.equipmentRole === 'shield') {
      hardwareArmorBonus += wDef.passiveArmorBonus;
    }
  }

  // Aggregate combined Exterior Armor StatDeltas (baseModifiers + socketed gem & combo deltas)
  const combinedExteriorModifiers = sumStatDeltas(
    equippedTorsoItem?.baseModifiers,
    equippedHeadItem?.baseModifiers,
    equippedArmsItem?.baseModifiers
  );

  // §6.1 Step 5: Global Clamps on cumulative tempo, stride speed, cooldown, and hardware stagger stacking
  moveSpeedMult = Math.max(0.7, Math.min(1.3, moveSpeedMult));
  tellDurationMult = Math.max(0.7, Math.min(1.3, tellDurationMult));
  cooldownMult = Math.max(0.78, Math.min(1.3, cooldownMult));
  staggerDamageMult = Math.max(0.85, Math.min(1.22, staggerDamageMult));

  const activeArmorCombos: Array<{
    slot: 'plating' | 'head' | 'arms';
    combo: ArmorGemResonanceCombo;
  }> = [];
  if (equippedTorsoItem?.socketEvalResult?.activeCombo) {
    activeArmorCombos.push({
      slot: 'plating',
      combo: equippedTorsoItem.socketEvalResult.activeCombo,
    });
  }
  if (equippedHeadItem?.socketEvalResult?.activeCombo) {
    activeArmorCombos.push({
      slot: 'head',
      combo: equippedHeadItem.socketEvalResult.activeCombo,
    });
  }
  if (equippedArmsItem?.socketEvalResult?.activeCombo) {
    activeArmorCombos.push({
      slot: 'arms',
      combo: equippedArmsItem.socketEvalResult.activeCombo,
    });
  }

  // Tier 3 Armor Triad Combat Payoffs
  const hasIchorCrucibleTriad = activeArmorCombos.some((c) => c.combo.id === 'ichor_crucible');
  const hasManaSanctuaryTriad = activeArmorCombos.some((c) => c.combo.id === 'mana_sanctuary');
  const hasEtherAstralTriad = activeArmorCombos.some((c) => c.combo.id === 'ether_astral');
  const hasPrismaticCoreTriad = activeArmorCombos.some((c) => c.combo.id === 'prismatic_core');

  const thermalLockoutDurationMult = hasIchorCrucibleTriad ? 0.85 : 1.0;
  const parryShieldRestoreBonus = hasManaSanctuaryTriad ? 10 : 0;
  const parryEnergyRestoreBonus = hasPrismaticCoreTriad ? 4 : 0;

  const enablesInertiaHud = Boolean(
    equippedSensoryB?.enablesInertiaHud ||
      equippedSensoryA?.enablesInertiaHud
  );

  // ─── Energy System Overhaul v2.1 / v2.1.1: Resolve Reactor & 0G Parallel Sub-System Bus ───
  const baseEnergyPerCycle = equippedReactorItem?.energyPerCycle ?? 18;
  const baseCycleIntervalSec = equippedReactorItem?.cycleIntervalSec ?? 1.25;
  const storageCadenceBonus =
    (equippedReactorStorage?.subSystemModifiers?.reactorCadencePct ?? 0) +
    (equippedReactorLoader?.subSystemModifiers?.reactorCadencePct ?? 0);
  const cycleIntervalSec = Number(
    Math.max(0.45, baseCycleIntervalSec * (1 - storageCadenceBonus)).toFixed(3)
  );
  const loaderThermalEffDelta =
    equippedReactorLoader?.subSystemModifiers?.thermalEfficiencyDelta ?? 0;
  const thermalEfficiency = Number(
    Math.max(
      0.5,
      Math.min(
        0.98,
        (equippedReactorItem?.thermalEfficiency ?? 0.78) + loaderThermalEffDelta
      )
    ).toFixed(3)
  );
  const passiveHeatVent = Number(
    ((equippedReactorItem?.passiveHeatVent ?? 8.5) * heatVentMult).toFixed(2)
  );

  const storageMaxEnergy = equippedReactorStorage?.maxEnergy ?? 100;
  const reactorGemEnergyBonus = equippedReactorItem?.maxEnergy ?? 0;
  const loaderEnergyDelta =
    equippedReactorLoader?.maxEnergyDelta ??
    equippedReactorLoader?.subSystemModifiers?.maxEnergyDelta ??
    0;
  const energyCapacityPctBonus = Math.max(
    -0.25,
    Math.min(0.35, combinedExteriorModifiers.energyCapacityPct ?? 0)
  );
  const rawMaxEnergy = storageMaxEnergy + reactorGemEnergyBonus + loaderEnergyDelta;
  const maxEnergy = Math.max(
    40,
    Math.round(rawMaxEnergy * (1 + energyCapacityPctBonus))
  );
  const maxDischargePerSec = equippedReactorDischarge?.maxDischargePerSec ?? 35;

  let hardwareUpkeepPerSec = 0;
  for (const hw of [
    equippedTorsoItem,
    equippedHeadItem,
    equippedArmsItem,
    equippedOpticsItem,
    equippedSensoryA,
    equippedSensoryB,
    equippedActuatorsItem,
    equippedLegsItem,
  ]) {
    hardwareUpkeepPerSec += getHardwareConstantUpkeep(hw);
  }
  hardwareUpkeepPerSec = Number(hardwareUpkeepPerSec.toFixed(2));

  const upkeepMultDelta =
    (equippedReactorStorage?.upkeepMultDelta ?? 0) +
    (equippedReactorDischarge?.upkeepMultDelta ?? 0) +
    (equippedReactorLoader?.upkeepMultDelta ?? 0);
  const actionEnergyCostMultDelta =
    (equippedReactorStorage?.actionEnergyCostMultDelta ?? 0) +
    (equippedReactorDischarge?.actionEnergyCostMultDelta ?? 0) +
    (equippedReactorLoader?.actionEnergyCostMultDelta ?? 0);
  const activeLoadingPulseMult = Number(
    (
      1 + (equippedReactorItem?.subSystemModifiers?.activeLoadingPulsePct ?? 0)
    ).toFixed(3)
  );
  const rawDashEnergyCostMult =
    (1 + (equippedReactorItem?.subSystemModifiers?.dashEnergyCostMultDelta ?? 0)) *
    (hasEtherAstralTriad ? 0.85 : 1.0);
  const dashEnergyCostMult = Number(
    Math.max(0.45, rawDashEnergyCostMult).toFixed(3)
  );
  const dashIFrameBonusSec = Number(
    Math.max(0, Math.min(0.12, combinedExteriorModifiers.dashIFrameSec ?? 0)).toFixed(3)
  );
  const guardMitigationBonusPct = Number(
    Math.max(-0.15, Math.min(0.25, combinedExteriorModifiers.guardMitigationPct ?? 0)).toFixed(3)
  );
  const armorHeatCostMult = Number(
    Math.max(0.75, Math.min(1.25, 1 + (combinedExteriorModifiers.heatCostPct ?? 0))).toFixed(3)
  );

  return {
    baseLoadCapacity,
    baseLoadCapacityNumber,
    armorType,
    armorThreshold,
    armorRating,
    baseArmorDurability,
    baseShieldCapacity,
    hardwareShieldBonus,
    hardwareArmorBonus,
    hardwareLightBonus,
    reactorFamily,
    moveSpeedMult: Number(moveSpeedMult.toFixed(3)),
    heatVentMult: Number(heatVentMult.toFixed(3)),
    cooldownMult: Number(cooldownMult.toFixed(3)),
    tellDurationMult: Number(tellDurationMult.toFixed(3)),
    accuracyMult: Number(accuracyMult.toFixed(3)),
    staggerDamageMult: Number(staggerDamageMult.toFixed(3)),
    stabilityBonus,
    attackMassBonus,
    chargeMassPct: combinedExteriorModifiers.chargeMassPct ?? 0,
    chargeStabilityBonus: combinedExteriorModifiers.chargeStability ?? 0,
    heatCapacityBonus: combinedExteriorModifiers.heatCapacity ?? 0,
    shieldRechargeRateMult: Number(
      (1 + (combinedExteriorModifiers.shieldRechargeRatePct ?? 0)).toFixed(3)
    ),
    shieldRechargeDelayMult: Number(
      Math.max(0.4, 1 + (combinedExteriorModifiers.shieldRechargeDelayPct ?? 0)).toFixed(3)
    ),
    parryWindowBonusSec: Number(
      Math.max(0, Math.min(0.12, combinedExteriorModifiers.parryWindowSec ?? 0)).toFixed(3)
    ),
    supportRepairPowerMult: Number(
      Math.max(0.75, Math.min(1.45, 1 + (combinedExteriorModifiers.supportRepairPowerPct ?? 0))).toFixed(3)
    ),
    armorRepairEfficiencyMult: Number(
      Math.max(0.75, Math.min(1.45, 1 + (combinedExteriorModifiers.armorRepairEfficiencyPct ?? 0))).toFixed(3)
    ),
    dashIFrameBonusSec,
    guardMitigationBonusPct,
    armorHeatCostMult,
    energyCapacityPctBonus,
    thermalLockoutDurationMult,
    parryShieldRestoreBonus,
    parryEnergyRestoreBonus,
    effectiveWeightDelta: combinedExteriorModifiers.effectiveWeightDelta ?? 0,
    prismaticUniversalAffinity,
    enablesInertiaHud,
    activeArmorCombos,
    energyPerCycle: baseEnergyPerCycle,
    cycleIntervalSec,
    thermalEfficiency,
    passiveHeatVent,
    maxEnergy,
    maxDischargePerSec,
    hardwareUpkeepPerSec,
    upkeepMultDelta: Number(upkeepMultDelta.toFixed(3)),
    actionEnergyCostMultDelta: Number(actionEnergyCostMultDelta.toFixed(3)),
    activeLoadingPulseMult,
    dashEnergyCostMult,
    emergencyReserveBuffer: Boolean(equippedReactorStorage?.emergencyReserveBuffer),
    overflowRoutingMode: equippedReactorDischarge?.overflowRoutingMode ?? null,
    allowOvercurrentSurge: Boolean(equippedReactorDischarge?.allowOvercurrentSurge),
    overcurrentHeatPerExcessE: equippedReactorDischarge?.overcurrentHeatPerExcessE ?? (equippedReactorDischarge?.allowOvercurrentSurge ? 1.5 : 0),
    shieldEmergencyShunt: Boolean(
      equippedReactorDischarge?.shieldEmergencyShunt ||
        equippedReactorDischarge?.overflowRoutingMode === 'aegis_shunt'
    ),
    activeLoadingMode: equippedReactorLoader?.activeLoadingMode ?? null,
    equippedReactorId: equippedReactorItem?.id ? equippedReactorItem.id.split('__')[0] : null,
  };
}



