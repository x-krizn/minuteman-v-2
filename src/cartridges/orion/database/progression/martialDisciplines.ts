/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Project Orion — Domain I: Foundational Martial Disciplines (`v2.2.0`, `MD-1.1`..`MD-6.5C`).
 *
 * Implements the 25 progressive 5-Tier Foundational Martial Discipline nodes across Pillars 1–6
 * (`src/cartridges/orion/docs/EQUIPMENT_AND_FEATS.md` §9), `MD-2.4 Single-Arm Gyro-Torque Mastery`
 * 1H 2H-melee eligibility and `Rule P-08` trade-off resolver, and legacy Bucket A (`M-01..M-15`) alias mapping.
 *
 * Wiring:
 * - `src/cartridges/orion/database/progression/canonical_feats.ts` (`CANONICAL_FRAME_FEAT_CATALOG` and `LEGACY_CORE_FEAT_ID_MAP`)
 * - `src/cartridges/orion/database/equipment/weapons/index.ts` (`canBypassTwoHandRestriction`)
 * - `src/cartridges/orion/systems/combat/martialCodexCombatHooks.ts` (live combat modifier resolution)
 *
 * Removal:
 * - Delete `src/cartridges/orion/database/progression/martialDisciplines.ts` and revert the re-export in
 *   `src/cartridges/orion/database/progression/index.ts`, the catalog spread in `canonical_feats.ts`, and
 *   the `MD-2.4` check in `weapons/index.ts`.
 */

import {
  ConstellationUmbrellaId,
  DualWieldRequirementMode,
  FeatChainId,
  FeatSynergyCategory,
  FeatTier,
  FrameFeatDefinition,
  GemId,
  OrionState,
  PilotSkillId,
  WeaponDefinition,
} from '../../types';
import { parseEquipmentInstanceId } from '../equipment/mod_naming';
import {
  getWeaponDefinition,
  isTwoHandWeapon,
  resolveWeaponFunctionalType,
} from '../equipment/weapons';
import { doesLoadoutMeetDualWieldRequirement } from './dualWieldEvaluation';

/**
 * Metadata descriptor for one of the 6 Foundational Martial Discipline Pillars (`MD-1.x`..`MD-6.x`).
 */
export interface MartialDisciplinePillarMeta {
  pillar: 1 | 2 | 3 | 4 | 5 | 6;
  codePrefix: string;
  title: string;
  shortLabel: string;
  summary: string;
  accentColor: string;
}

/**
 * Canonical 6 Foundational Martial Discipline Pillars replacing legacy Bucket A (`v2.2.0` §3.2).
 */
export const MARTIAL_DISCIPLINE_PILLARS: MartialDisciplinePillarMeta[] = [
  {
    pillar: 1,
    codePrefix: 'MD-1',
    title: 'Pillar 1: Shield & Guard Craft',
    shortLabel: 'Shield & Guard',
    summary: 'Directional guard footing, Shield Bash impact charges, and expanded Parry deflection windows.',
    accentColor: '#38bdf8',
  },
  {
    pillar: 2,
    codePrefix: 'MD-2',
    title: 'Pillar 2: Thrust, Reach & Haft Leverage',
    shortLabel: 'Thrust & Reach',
    summary: 'Sweetspot spacing, anti-charge thrust anchors, versatile grip binds, and Single-Arm Gyro-Torque 1H mastery.',
    accentColor: '#60a5fa',
  },
  {
    pillar: 3,
    codePrefix: 'MD-3',
    title: 'Pillar 3: Edge, Cleave & Impact Momentum',
    shortLabel: 'Edge & Cleave',
    summary: 'Post-swing follow-through, point-blank pommel dazes, wide cleave arcs, and guard-hook stability stripping.',
    accentColor: '#f59e0b',
  },
  {
    pillar: 4,
    codePrefix: 'MD-4',
    title: 'Pillar 4: Paired & Off-Hand Coordination',
    shortLabel: 'Paired & Off-Hand',
    summary: 'Rapid weapon cadence, synchronized sidearm twin-links, shielded guarded strikes, and hybrid steel-salvo combos.',
    accentColor: '#34d399',
  },
  {
    pillar: 5,
    codePrefix: 'MD-5',
    title: 'Pillar 5: Draw, Trajectory & Salvo Mechanics',
    shortLabel: 'Draw & Salvo',
    summary: 'Ranged sweetspot control, Cantabrian moving draws, piercing heavy trajectories, carrier cyclic feeds, and beam fulcrums.',
    accentColor: '#fb923c',
  },
  {
    pillar: 6,
    codePrefix: 'MD-6',
    title: 'Pillar 6: Arcane-Martial Synthesis',
    shortLabel: 'Arcane-Martial',
    summary: 'Crescent Radiant Cleaves, empowered barrages, parry counter-waves, carrier battery recharge, and Tier V Apex strikes.',
    accentColor: '#c084fc',
  },
];

/**
 * Canonical 15 torque-limited 2H melee weapon functional types unlocked for 1H Grip (`slot1`) by `MD-2.4 Single-Arm Gyro-Torque Mastery`
 * (`src/cartridges/orion/docs/EQUIPMENT_AND_FEATS.md` §9 Pillar 2).
 * Explicitly excludes all 9 Bows (physically inoperable 1H) and `Balmung` (`strictTwoHandedNoOffhand`).
 */
export const SINGLE_ARM_GYRO_TORQUE_ELIGIBLE_TYPES: readonly string[] = [
  'Lance',
  'Pike',
  'Boar Spear',
  'Broad Spear',
  'Partisan',
  'Spetum',
  'Zweihander',
  'Flamberge',
  'Executioner Sword',
  'Odachi',
  'Dadao',
  'Falx',
  'Mallet',
  'Labrys',
  'Battle Axe',
];

/**
 * `Rule P-08` trade-off constants applied when wielding a torque-limited 2H melee weapon in 1H Grip via `MD-2.4`.
 */
export const GYRO_TORQUE_1H_WINDUP_RECOVERY_MULT = 1.12;
/**
 * `Rule P-08` Melee Impulse multiplier (`-15%`) applied when wielding a torque-limited 2H melee weapon in 1H Grip via `MD-2.4`.
 */
export const GYRO_TORQUE_1H_IMPULSE_MULT = 0.85;

interface MartialDisciplineSeed {
  id: string;
  nodeCode: string;
  pillar: 1 | 2 | 3 | 4 | 5 | 6;
  branchLabel: string;
  name: string;
  tier: FeatTier;
  umbrella: ConstellationUmbrellaId;
  skill: PilotSkillId;
  chainId: FeatChainId;
  chainStep: 1 | 2 | 3 | 4 | 5;
  prerequisiteFeatId?: string;
  prerequisiteFeatIds?: string[];
  anyPrerequisiteFeatIds?: string[];
  prerequisiteLabel: string;
  legacyAliasIds?: string[];
  cat: FeatSynergyCategory;
  reqEq: string;
  dualWieldRequirement?: DualWieldRequirementMode;
  effect: string;
  tradeOff: string;
  gems: GemId[];
  modifiers?: FrameFeatDefinition['modifiers'];
}

function buildMartialDisciplineFeat(s: MartialDisciplineSeed): FrameFeatDefinition {
  const gemSockets: Array<{ gemId: GemId; count: number }> =
    s.tier === 'I' || s.tier === 'II'
      ? [{ gemId: s.gems[0], count: 1 }]
      : s.tier === 'III' || s.tier === 'IV'
        ? [
            { gemId: s.gems[0], count: 1 },
            { gemId: s.gems[1] || s.gems[0], count: 1 },
          ]
        : s.gems.length >= 3 &&
            s.gems[0] !== s.gems[1] &&
            s.gems[1] !== s.gems[2] &&
            s.gems[0] !== s.gems[2]
          ? [
              { gemId: s.gems[0], count: 1 },
              { gemId: s.gems[1], count: 1 },
              { gemId: s.gems[2], count: 1 },
            ]
          : [
              { gemId: s.gems[0], count: 2 },
              { gemId: s.gems[1] || s.gems[0], count: 1 },
            ];

  const prereqText =
    s.prerequisiteLabel && s.prerequisiteLabel !== 'None'
      ? `Pre-req: ${s.prerequisiteLabel}`
      : 'Tier I Initiate (0 Prerequisite Feats)';

  return {
    id: s.id,
    nodeCode: s.nodeCode,
    catalogGroup: 'martial_techniques',
    branchLabel: s.branchLabel,
    martialPillar: s.pillar,
    legacyAliasIds: s.legacyAliasIds,
    v23Id: `md_${s.id}`,
    name: s.name,
    tier: s.tier,
    kind: 'interface',
    rootDomain: 'interface',
    subBranch: '1A_combat_records',
    requiredSkillId: s.skill,
    requiredSkillLevel: 1,
    umbrella: s.umbrella,
    chainId: s.chainId,
    chainName: s.branchLabel,
    chainStep: s.chainStep,
    prerequisiteFeatId: s.prerequisiteFeatId,
    prerequisiteFeatIds: s.prerequisiteFeatIds,
    anyPrerequisiteFeatIds: s.anyPrerequisiteFeatIds,
    prerequisiteLabel: s.prerequisiteLabel,
    synergyCategory: s.cat,
    requiredEquipment: s.reqEq,
    dualWieldRequirement: s.dualWieldRequirement,
    gainDescription: s.effect,
    costDescription: `[${s.nodeCode}] ${prereqText} · Gear: ${s.reqEq} · Trade-Off: ${s.tradeOff}`,
    tradeOffDescription: s.tradeOff,
    gemSockets,
    unlocksDescription: `Pillar ${s.pillar} · ${s.reqEq}`,
    modifiers: s.modifiers || {},
  };
}

const MARTIAL_DISCIPLINE_SEEDS: MartialDisciplineSeed[] = [
  // ─── PILLAR 1: SHIELD & GUARD CRAFT (MD-1.x) ────────────────────────────────
  {
    id: 'md_1_1_vanguard_guard',
    nodeCode: 'MD-1.1',
    pillar: 1,
    branchLabel: 'Pillar 1: Shield & Guard Craft',
    name: 'Vanguard Guard & Footing',
    tier: 'I',
    umbrella: 'Fighter',
    skill: 'Guardian',
    chainId: 'C-12',
    chainStep: 1,
    prerequisiteLabel: 'None',
    cat: 'Frame Plating & Defense',
    reqEq: 'Physical Shield or Melee Guard Weapon',
    effect:
      'Grants +12 Stability (S) while holding Action 4 directional guard (Mode A) and increases guarded glide speed by +10%.',
    tradeOff: '+3 Reactor Heat when absorbing heavy hits on guard.',
    gems: ['titanite'],
    modifiers: { armorDurabilityDelta: 12 },
  },
  {
    id: 'md_1_2_shield_bash',
    nodeCode: 'MD-1.2',
    pillar: 1,
    branchLabel: 'Pillar 1: Shield & Guard Craft',
    name: 'Shield Bash & Deflection',
    tier: 'II',
    umbrella: 'Fighter',
    skill: 'Guardian',
    chainId: 'C-12',
    chainStep: 2,
    prerequisiteFeatId: 'md_1_1_vanguard_guard',
    prerequisiteLabel: 'MD-1.1 Vanguard Guard & Footing',
    legacyAliasIds: ['M-01', 'shield_charge', 'if_shield_charge'],
    cat: 'Frame Plating & Defense',
    reqEq: 'Physical Shield (Buckler, Heater, Norman, Scutum, Tower, Aegis) or Melee Parry Weapon',
    effect:
      'Unlocks Shield Charge on Action 3 (+25% Impact impulse J, 1.2s stun) and widens Mode B Timed Parry deflection window by +0.05s.',
    tradeOff: '+6 Reactor Heat on Shield Charge.',
    gems: ['titanite'],
    modifiers: { armorDurabilityDelta: 10 },
  },

  // ─── PILLAR 2: THRUST, REACH & HAFT LEVERAGE (MD-2.x) ───────────────────────
  {
    id: 'md_2_1_measured_reach',
    nodeCode: 'MD-2.1',
    pillar: 2,
    branchLabel: 'Pillar 2: Thrust, Reach & Haft Leverage',
    name: 'Measured Reach & Sweetspot',
    tier: 'I',
    umbrella: 'Fighter',
    skill: 'Warrior',
    chainId: 'C-18',
    chainStep: 1,
    prerequisiteLabel: 'None',
    cat: 'Melee & CQC',
    reqEq: 'Spears, Polearms, or Straight/Curved Blades',
    effect:
      'Widens tip/edge sweetspot spacing (1.25x BCU) by +15%, stabilizes chassis gyro-torque during long-lever windups (+6 Stability S mid-swing), and preserves Directional Charge (μ) during forward thrust steps.',
    tradeOff: '-10% point-blank sour-spot damage (< 18px).',
    gems: ['spinel'],
    modifiers: { accuracyMult: 1.06 },
  },
  {
    id: 'md_2_2_half_shaft_anchor',
    nodeCode: 'MD-2.2',
    pillar: 2,
    branchLabel: 'Pillar 2: Thrust, Reach & Haft Leverage',
    name: 'Half-Shaft & Line-Anchor',
    tier: 'II',
    umbrella: 'Fighter',
    skill: 'Warrior',
    chainId: 'C-18',
    chainStep: 2,
    prerequisiteFeatId: 'md_2_1_measured_reach',
    prerequisiteLabel: 'MD-2.1 Measured Reach & Sweetspot',
    legacyAliasIds: ['M-12', 'vital_strike', 'if_vital_strike'],
    cat: 'Melee & CQC',
    reqEq: 'Spears, Polearms, or Thrusting Blades',
    effect:
      'Thrusts and Action 3 strikes ignore +5 Layer 2 Armor THR and deal +25% Melee Impulse (J) against charging foes (μ > 0).',
    tradeOff: '-10% horizontal sweep arc width.',
    gems: ['spinel'],
    modifiers: { accuracyMult: 1.08, damageMult: 1.03 },
  },
  {
    id: 'md_2_3_versatile_grip',
    nodeCode: 'MD-2.3',
    pillar: 2,
    branchLabel: 'Pillar 2: Thrust, Reach & Haft Leverage',
    name: 'Versatile Grip & Counter-Bind',
    tier: 'III',
    umbrella: 'Fighter',
    skill: 'Warrior',
    chainId: 'C-18',
    chainStep: 3,
    prerequisiteFeatIds: ['md_2_2_half_shaft_anchor', 'md_3_2_pommel_hook_arc'],
    prerequisiteLabel: 'MD-2.2 Half-Shaft & Line-Anchor AND MD-3.2 Pommel, Hook & Heavy Arc',
    cat: 'Melee & CQC',
    reqEq: 'Versatile or 2H Blades & Polearms (Bastard Sword, Zweihander, Flamberge, Spears)',
    effect:
      'Allows instant mid-combo switching between 1H guard and 2H power on versatile/2H blades and polearms, granting +15% guard-break impulse on Action 3 and deflecting enemy pikes/spears on Action 4.',
    tradeOff: '+5 Reactor Heat on Action 3 heavy binds.',
    gems: ['spinel', 'titanite'],
    modifiers: { swapTimeMult: 0.85 },
  },
  {
    id: 'md_2_4_single_arm_gyro_torque',
    nodeCode: 'MD-2.4',
    pillar: 2,
    branchLabel: 'Pillar 2: Thrust, Reach & Haft Leverage',
    name: 'Single-Arm Gyro-Torque Mastery',
    tier: 'III',
    umbrella: 'Fighter',
    skill: 'Marauder',
    chainId: 'C-18',
    chainStep: 3,
    anyPrerequisiteFeatIds: ['md_2_2_half_shaft_anchor', 'md_3_2_pommel_hook_arc'],
    prerequisiteLabel: 'MD-2.2 Half-Shaft & Line-Anchor OR MD-3.2 Pommel, Hook & Heavy Arc',
    cat: 'Melee & CQC',
    reqEq:
      'Torque-limited 2H Melee (Lance, Pike, Boar/Broad Spear, Partisan, Spetum, Zweihander, Flamberge, Executioner, Odachi, Dadao, Falx, Mallet, Labrys, Battle Axe) — excludes Bows & Balmung',
    effect:
      'Leverages mech forearm actuator servos and gyro-stabilizers to unlock 1H Grip (slot1) for torque-limited 2H melee weapons, freeing slot2 for a Physical Shield or 1H sidearm. Excludes Bows and Balmung (strictTwoHandedNoOffhand).',
    tradeOff:
      'While toggled to 1H Grip: +12% swing windup/recovery time and -15% Melee Impulse (J) compared to 2H Grip (Rule P-08 compliant).',
    gems: ['carnelian', 'hematite'],
    modifiers: {},
  },

  // ─── PILLAR 3: EDGE, CLEAVE & IMPACT MOMENTUM (MD-3.x) ──────────────────────
  {
    id: 'md_3_1_edge_alignment',
    nodeCode: 'MD-3.1',
    pillar: 3,
    branchLabel: 'Pillar 3: Edge, Cleave & Impact Momentum',
    name: 'Edge Alignment & Follow-Through',
    tier: 'I',
    umbrella: 'Rogue',
    skill: 'Marauder',
    chainId: 'C-18',
    chainStep: 1,
    prerequisiteLabel: 'None',
    cat: 'Melee & CQC',
    reqEq: 'Any Melee Weapon (Blades, Impact & Axes, Spears)',
    effect:
      'Reduces post-swing recovery delay on melee combo steps by -10% and adds +12% Layer 2 Armor DUR shred on clean edge/impact hits.',
    tradeOff: '+2 Reactor Heat per completed combo chain.',
    gems: ['carnelian'],
    modifiers: { cooldownMult: 0.96 },
  },
  {
    id: 'md_3_2_pommel_hook_arc',
    nodeCode: 'MD-3.2',
    pillar: 3,
    branchLabel: 'Pillar 3: Edge, Cleave & Impact Momentum',
    name: 'Pommel, Hook & Heavy Arc',
    tier: 'II',
    umbrella: 'Rogue',
    skill: 'Marauder',
    chainId: 'C-18',
    chainStep: 2,
    prerequisiteFeatId: 'md_3_1_edge_alignment',
    prerequisiteLabel: 'MD-3.1 Edge Alignment & Follow-Through',
    legacyAliasIds: ['M-13', 'dimensional_strike', 'if_dimensional_strike'],
    cat: 'Melee & CQC',
    reqEq: 'Blades, Impact & Axes, or Polearms',
    effect:
      'Point-blank strikes (< 24px) inflict a 0.8s daze through guard, while wide finishers gain +20% Melee Impulse (J) and +15% cleave arc.',
    tradeOff: '-6% swing windup tempo on heavy finishers.',
    gems: ['carnelian'],
    modifiers: { heatVentMult: 1.08, damageMult: 1.03 },
  },
  {
    id: 'md_3_3_guard_hook_drawn_edge',
    nodeCode: 'MD-3.3',
    pillar: 3,
    branchLabel: 'Pillar 3: Edge, Cleave & Impact Momentum',
    name: 'Guard-Hook & Drawn-Edge Mastery',
    tier: 'III',
    umbrella: 'Rogue',
    skill: 'Marauder',
    chainId: 'C-18',
    chainStep: 3,
    prerequisiteFeatId: 'md_3_2_pommel_hook_arc',
    prerequisiteLabel: 'MD-3.2 Pommel, Hook & Heavy Arc',
    cat: 'Melee & CQC',
    reqEq: 'Curved/Hooked Blades, Axes, Kaad, or Drawn 2H Blades (Odachi, Dadao, Falx)',
    effect:
      'Curved/hooked blades strip -25% enemy guard stability on Action 2/Action 3, while drawn two-handed blades (Odachi, Dadao, Falx) gain +20% step-lunge distance on Step 1.',
    tradeOff: '-8% sustained directional block mitigation (Mode A).',
    gems: ['carnelian', 'charoite'],
    modifiers: { cooldownMult: 0.94, damageMult: 1.04 },
  },

  // ─── PILLAR 4: PAIRED & OFF-HAND COORDINATION (MD-4.x) ──────────────────────
  {
    id: 'md_4_1_ambidextrous_balance',
    nodeCode: 'MD-4.1',
    pillar: 4,
    branchLabel: 'Pillar 4: Paired & Off-Hand Coordination',
    name: 'Ambidextrous Balance & Cadence',
    tier: 'I',
    umbrella: 'Rogue',
    skill: 'Rogue',
    chainId: 'C-12',
    chainStep: 1,
    prerequisiteLabel: 'None',
    cat: 'Melee & CQC',
    reqEq: 'Dual-Wield — Paired or Unpaired (Slot 1 + Slot 2 Hand Weapons)',
    dualWieldRequirement: 'both',
    effect:
      'Reduces [L] Weapon Swap / Dorsal Toggle time by -30% and grants +10% off-hand/follow-up strike tempo for 1.2s after any primary action.',
    tradeOff: '-4 Stability (S) when dual-wielding without a shield.',
    gems: ['charoite'],
    modifiers: { swapTimeMult: 0.7 },
  },
  {
    id: 'md_4_2_sidearm_twin_link',
    nodeCode: 'MD-4.2',
    pillar: 4,
    branchLabel: 'Pillar 4: Paired & Off-Hand Coordination',
    name: 'Sidearm Twin-Link',
    tier: 'II',
    umbrella: 'Rogue',
    skill: 'Rogue',
    chainId: 'C-12',
    chainStep: 2,
    prerequisiteFeatId: 'md_4_1_ambidextrous_balance',
    prerequisiteLabel: 'MD-4.1 Ambidextrous Balance & Cadence',
    legacyAliasIds: ['M-03', 'off_hand_deflection', 'if_off_hand_deflection'],
    cat: 'Melee & CQC',
    reqEq: 'Dual-Wield — Paired or Unpaired (Slot 1 + Slot 2 Hand Weapons)',
    dualWieldRequirement: 'both',
    effect:
      'Action 1 combo finishers and Action 2 strikes trigger a synchronized off-hand follow-up hit (0.45x BCU), and unlocks manual Mode A/Mode B Guard/Parry selection.',
    tradeOff: '+5 Reactor Heat per twin-link proc.',
    gems: ['spinel'],
    modifiers: { cooldownMult: 0.95 },
  },
  {
    id: 'md_4_3_shield_wall_sync',
    nodeCode: 'MD-4.3',
    pillar: 4,
    branchLabel: 'Pillar 4: Paired & Off-Hand Coordination',
    name: 'Shield-Wall & Line Synchronization',
    tier: 'III',
    umbrella: 'Fighter',
    skill: 'Guardian',
    chainId: 'C-12',
    chainStep: 3,
    prerequisiteFeatIds: ['md_1_2_shield_bash'],
    anyPrerequisiteFeatIds: ['md_2_2_half_shaft_anchor', 'md_3_2_pommel_hook_arc'],
    prerequisiteLabel:
      'MD-1.2 Shield Bash & Deflection AND (MD-2.2 Half-Shaft & Line-Anchor OR MD-3.2 Pommel, Hook & Heavy Arc)',
    legacyAliasIds: ['M-02', 'guarded_fire', 'if_guarded_fire'],
    cat: 'Frame Plating & Defense',
    reqEq: '1H Spear, Blade, or Axe + Physical Shield (Buckler, Heater, Norman, Scutum, Tower, Aegis)',
    effect:
      'Enables Guarded Strikes—execute Action 1 and Action 2 attacks with a 1H Spear, Blade, or Axe while maintaining 50% frontal directional guard mitigation from an equipped Physical Shield.',
    tradeOff: '-10% glide speed while attacking behind guard.',
    gems: ['titanite', 'spinel'],
    modifiers: { armorDurabilityDelta: 16 },
  },
  {
    id: 'md_4_4_hybrid_steel_salvo',
    nodeCode: 'MD-4.4',
    pillar: 4,
    branchLabel: 'Pillar 4: Paired & Off-Hand Coordination',
    name: 'Hybrid Steel & Salvo Synchronization',
    tier: 'III',
    umbrella: 'Rogue',
    skill: 'Rogue',
    chainId: 'C-12',
    chainStep: 3,
    prerequisiteFeatIds: ['md_4_2_sidearm_twin_link'],
    anyPrerequisiteFeatIds: ['md_3_2_pommel_hook_arc', 'md_5_2_cantabrian_glide'],
    prerequisiteLabel:
      'MD-4.2 Sidearm Twin-Link AND (MD-3.2 Pommel, Hook & Heavy Arc OR MD-5.2 Cantabrian Glide & Rapid Cycle)',
    cat: 'Melee & CQC',
    reqEq: 'Unpaired Dual-Wield (Slot 1 Weapon + Different Off-Hand Hand Weapon in Slot 2)',
    dualWieldRequirement: 'unpaired',
    effect:
      'Links unpaired Slot 1 + Slot 2 hand weapons so landing a melee finisher empowers your next off-hand caster/blade follow-up (+20% BCU, -40% heat), and dual-blade Action 4 parries deflect with both blades simultaneously.',
    tradeOff: '+8 Reactor Heat on linked discharge.',
    gems: ['charoite', 'spinel'],
    modifiers: { swapTimeMult: 0.88, damageMult: 1.04 },
  },

  // ─── PILLAR 5: DRAW, TRAJECTORY & SALVO MECHANICS (MD-5.x) ──────────────────
  {
    id: 'md_5_1_sightline_nock',
    nodeCode: 'MD-5.1',
    pillar: 5,
    branchLabel: 'Pillar 5: Draw, Trajectory & Salvo Mechanics',
    name: 'Sightline & Nock Discipline',
    tier: 'I',
    umbrella: 'Scholar',
    skill: 'Wizard',
    chainId: 'C-13',
    chainStep: 1,
    prerequisiteLabel: 'None',
    cat: 'Ballistics & Ordnance',
    reqEq: 'Bows, Casters, or Launchers (Carriers & Munitions)',
    effect:
      'Widens optimal ranged sweetspot window (1.20x BCU) by +15% and reduces ranged recoil impulse by -20%.',
    tradeOff: '-10% hip-fire accuracy while boosting ([B]).',
    gems: ['kyanite'],
    modifiers: { accuracyMult: 1.08 },
  },
  {
    id: 'md_5_2_cantabrian_glide',
    nodeCode: 'MD-5.2',
    pillar: 5,
    branchLabel: 'Pillar 5: Draw, Trajectory & Salvo Mechanics',
    name: 'Cantabrian Glide & Rapid Cycle',
    tier: 'II',
    umbrella: 'Rogue',
    skill: 'Rogue',
    chainId: 'C-13',
    chainStep: 2,
    prerequisiteFeatId: 'md_5_1_sightline_nock',
    prerequisiteLabel: 'MD-5.1 Sightline & Nock Discipline',
    legacyAliasIds: ['M-15', 'phantom_sniper', 'apex_phantom_sniper'],
    cat: 'Ballistics & Ordnance',
    reqEq: 'Bows or Casters',
    effect:
      'Cuts movement speed penalty while drawing a Bow or channeling a Caster by -50% and speeds tactical reload/vent ([X] double-tap) by +15%.',
    tradeOff: '+3 Reactor Heat per moving salvo.',
    gems: ['charoite'],
    modifiers: { moveSpeedMult: 1.05 },
  },
  {
    id: 'md_5_3_heavy_draw_trajectory',
    nodeCode: 'MD-5.3',
    pillar: 5,
    branchLabel: 'Pillar 5: Draw, Trajectory & Salvo Mechanics',
    name: 'Heavy Draw & Trajectory Mastery',
    tier: 'III',
    umbrella: 'Rogue',
    skill: 'Rogue',
    chainId: 'C-13',
    chainStep: 3,
    prerequisiteFeatId: 'md_5_2_cantabrian_glide',
    prerequisiteLabel: 'MD-5.2 Cantabrian Glide & Rapid Cycle',
    cat: 'Ballistics & Ordnance',
    reqEq: 'All 9 Bows or Direct-Fire Casters',
    effect:
      'Full-draw arrows and ranged shots ignore +5 Armor THR and gain +20% projectile velocity; unlocks Action 4 non-blocking evasive counter-step (isBlock: false).',
    tradeOff: '+10% stamina/energy draw during full-draw hold.',
    gems: ['charoite', 'rubellite'],
    modifiers: { accuracyMult: 1.1 },
  },
  {
    id: 'md_5_4_cyclic_feed_salvo',
    nodeCode: 'MD-5.4',
    pillar: 5,
    branchLabel: 'Pillar 5: Draw, Trajectory & Salvo Mechanics',
    name: 'Cyclic Feed & Salvo Synchronization',
    tier: 'III',
    umbrella: 'Fighter',
    skill: 'Marauder',
    chainId: 'C-13',
    chainStep: 3,
    prerequisiteFeatIds: ['md_5_2_cantabrian_glide'],
    anyPrerequisiteFeatIds: ['md_4_2_sidearm_twin_link', 'md_5_1_sightline_nock'],
    prerequisiteLabel:
      'MD-5.2 Cantabrian Glide & Rapid Cycle AND (MD-4.2 Sidearm Twin-Link OR MD-5.1 Sightline & Nock Discipline)',
    legacyAliasIds: ['M-04', 'attrition_riposte', 'if_attrition_riposte'],
    cat: 'Ballistics & Ordnance',
    reqEq: 'Primary Casters + Dorsal Carriers (Rack, Plumbata Pod, Battery, Bandolier, Pangao)',
    effect:
      'Links Action 3 and Action 5 across primary casters and dorsal carriers (Rack, Pod, Battery, Bandolier, Pangao), reducing carrier cooldowns by -0.5s on ranged hits and adding +15% blast/wave stagger impulse.',
    tradeOff: '+10 Reactor Heat on synchronized salvo.',
    gems: ['carnelian', 'kyanite'],
    modifiers: { cooldownMult: 0.94 },
  },
  {
    id: 'md_5_5_channeling_fulcrum',
    nodeCode: 'MD-5.5',
    pillar: 5,
    branchLabel: 'Pillar 5: Draw, Trajectory & Salvo Mechanics',
    name: 'Channeling & Fulcrum Reach',
    tier: 'III',
    umbrella: 'Scholar',
    skill: 'Wizard',
    chainId: 'C-13',
    chainStep: 3,
    prerequisiteFeatIds: ['md_5_2_cantabrian_glide', 'md_2_1_measured_reach'],
    prerequisiteLabel:
      'MD-5.2 Cantabrian Glide & Rapid Cycle AND MD-2.1 Measured Reach & Sweetspot',
    cat: 'Optics & Support',
    reqEq: 'Beam, Wave, Stellar, or Nova Casters / Staves',
    effect:
      'Sustained beams and wave projections expand in width (+20%) over continuous fire and gain +15% knockback/repulsion control at close range.',
    tradeOff: '-8% stride speed while channeling beams.',
    gems: ['kyanite', 'rubellite'],
    modifiers: { heatVentMult: 1.08, lightDelta: 0.5 },
  },

  // ─── PILLAR 6: ARCANE-MARTIAL SYNTHESIS (MD-6.x) ────────────────────────────
  {
    id: 'md_6_3a_radiant_cleave',
    nodeCode: 'MD-6.3A',
    pillar: 6,
    branchLabel: 'Pillar 6: Arcane-Martial Synthesis',
    name: 'Radiant Cleave',
    tier: 'III',
    umbrella: 'Fighter',
    skill: 'Warrior',
    chainId: 'C-18',
    chainStep: 3,
    anyPrerequisiteFeatIds: ['md_3_2_pommel_hook_arc', 'md_2_2_half_shaft_anchor'],
    prerequisiteLabel: 'MD-3.2 Pommel, Hook & Heavy Arc OR MD-2.2 Half-Shaft & Line-Anchor',
    legacyAliasIds: ['M-06', 'radiant_cleave', 'if_radiant_cleave'],
    cat: 'Melee & CQC',
    reqEq: 'Any Melee Weapon (Blades, Spears, Impact & Axes)',
    effect:
      'Melee combo finishers and Action 5 project a 180° crescent energy wave (52px reach, 0.55x BCU Wave).',
    tradeOff: '+7 Energy/Heat per wave.',
    gems: ['carnelian', 'moonstone'],
    modifiers: { damageMult: 1.05, cooldownMult: 0.94, lightDelta: 0.5 },
  },
  {
    id: 'md_6_3b_radiant_barrage',
    nodeCode: 'MD-6.3B',
    pillar: 6,
    branchLabel: 'Pillar 6: Arcane-Martial Synthesis',
    name: 'Radiant Barrage',
    tier: 'III',
    umbrella: 'Scholar',
    skill: 'Wizard',
    chainId: 'C-13',
    chainStep: 3,
    anyPrerequisiteFeatIds: ['md_4_2_sidearm_twin_link', 'md_5_2_cantabrian_glide'],
    prerequisiteLabel: 'MD-4.2 Sidearm Twin-Link OR MD-5.2 Cantabrian Glide & Rapid Cycle',
    legacyAliasIds: ['M-09', 'backstab_mastery', 'if_backstab_mastery'],
    cat: 'Ballistics & Ordnance',
    reqEq: 'Melee Weapon + Ranged / Dorsal Carrier',
    effect:
      'Landing a melee combo finisher empowers your next ranged or dorsal salvo within 4.0s (+25% BCU, -50% heat).',
    tradeOff: '+4 Reactor Heat on empower proc.',
    gems: ['kyanite', 'spinel'],
    modifiers: { accuracyMult: 1.1, damageMult: 1.04 },
  },
  {
    id: 'md_6_4a_cleave_counter_suppression',
    nodeCode: 'MD-6.4A',
    pillar: 6,
    branchLabel: 'Pillar 6: Arcane-Martial Synthesis',
    name: 'Cleave Counter & Suppression',
    tier: 'IV',
    umbrella: 'Fighter',
    skill: 'Guardian',
    chainId: 'C-18',
    chainStep: 4,
    prerequisiteFeatId: 'md_6_3a_radiant_cleave',
    prerequisiteLabel: 'MD-6.3A Radiant Cleave',
    legacyAliasIds: [
      'M-07',
      'M-08',
      'overload_cleave',
      'cleave_suppression',
      'if_overload_cleave',
      'if_cleave_suppression',
    ],
    cat: 'Melee & CQC',
    reqEq: 'Any Melee Weapon or Physical Shield',
    effect:
      'Timed Parries / Perfect Blocks retaliate with a free Radiant Cleave wave, and Radiant Cleave waves inflict 2 stacks of Suppression (-8% tempo) + -12 Shield.',
    tradeOff: '+5 Heat on counter wave.',
    gems: ['titanite', 'moonstone'],
    modifiers: { armorDurabilityDelta: 14, shieldCapDelta: 12 },
  },
  {
    id: 'md_6_4b_judgment_battery',
    nodeCode: 'MD-6.4B',
    pillar: 6,
    branchLabel: 'Pillar 6: Arcane-Martial Synthesis',
    name: 'Judgment Battery',
    tier: 'IV',
    umbrella: 'Scholar',
    skill: 'Cleric',
    chainId: 'C-13',
    chainStep: 4,
    prerequisiteFeatId: 'md_6_3b_radiant_barrage',
    prerequisiteLabel: 'MD-6.3B Radiant Barrage',
    legacyAliasIds: ['M-10', 'assassinate', 'if_assassinate'],
    cat: 'Reactor & Thermal',
    reqEq: 'Melee Weapon + Dorsal Carrier (Slot 2 / Slot 3)',
    effect:
      'Melee hits recharge dorsal carrier cooldowns by -0.5s per hit and restore +6 Reactor Energy.',
    tradeOff: '-10% passive out-of-combat energy regen.',
    gems: ['demantoid', 'moonstone'],
    modifiers: { cooldownMult: 0.94 },
  },
  {
    id: 'md_6_5a_salvo_link',
    nodeCode: 'MD-6.5A',
    pillar: 6,
    branchLabel: 'Pillar 6: Arcane-Martial Synthesis',
    name: 'Salvo Link',
    tier: 'V',
    umbrella: 'Fighter',
    skill: 'Marauder',
    chainId: 'C-13',
    chainStep: 5,
    prerequisiteFeatId: 'md_5_4_cyclic_feed_salvo',
    prerequisiteLabel: 'MD-5.4 Cyclic Feed & Salvo Synchronization',
    legacyAliasIds: ['M-05', 'cleave_counter', 'if_cleave_counter'],
    cat: 'Ballistics & Ordnance',
    reqEq: 'Any Weapon + Dorsal Carrier (Carriers & Munitions)',
    effect:
      'Action 5 Finisher triggers an automatic dorsal carrier bombardment (3 munitions at 0.45x BCU each) on locked targets (Rule P-03 Max 2).',
    tradeOff: '+20 Reactor Heat.',
    gems: ['carnelian', 'kyanite', 'hematite'],
    modifiers: { damageMult: 1.06, cooldownMult: 0.92 },
  },
  {
    id: 'md_6_5b_lightstorm_convergence',
    nodeCode: 'MD-6.5B',
    pillar: 6,
    branchLabel: 'Pillar 6: Arcane-Martial Synthesis',
    name: 'Lightstorm Convergence',
    tier: 'V',
    umbrella: 'Scholar',
    skill: 'Wizard',
    chainId: 'C-13',
    chainStep: 5,
    prerequisiteFeatId: 'md_6_4b_judgment_battery',
    prerequisiteLabel: 'MD-6.4B Judgment Battery',
    legacyAliasIds: ['M-11', 'perfect_ambush', 'if_perfect_ambush'],
    cat: 'Ballistics & Ordnance',
    reqEq: 'Dorsal Carrier or Caster/Melee Action 5 Finisher',
    effect:
      'Dorsal salvos and Action 5 finishers detonate a 48px Radiant Shockwave (0.75x BCU Wave + 2 Suppression stacks) (Rule P-03 Max 2).',
    tradeOff: '+18 Reactor Heat.',
    gems: ['kyanite', 'moonstone', 'rubellite'],
    modifiers: { damageMult: 1.06, heatVentMult: 1.1, lightDelta: 0.8 },
  },
  {
    id: 'md_6_5c_quantum_assassin',
    nodeCode: 'MD-6.5C',
    pillar: 6,
    branchLabel: 'Pillar 6: Arcane-Martial Synthesis',
    name: 'Quantum Assassin',
    tier: 'V',
    umbrella: 'Rogue',
    skill: 'Rogue',
    chainId: 'C-03',
    chainStep: 5,
    prerequisiteFeatId: 'md_4_4_hybrid_steel_salvo',
    prerequisiteLabel: 'MD-4.4 Hybrid Steel & Salvo Synchronization',
    legacyAliasIds: ['M-14', 'quantum_assassin', 'apex_quantum_assassin'],
    cat: 'Mobility & Stealth',
    reqEq: 'Any Melee Weapon (Blades, Spears, Impact & Axes, Kaad, Pangao)',
    effect:
      'Action 5 phase-blinks across up to 3 targets within 84px (0.75x BCU per jump) and engages explicit Stealth for 2.0s (16s ICD) (Rule P-03 Max 2).',
    tradeOff: '+20 Reactor Heat.',
    gems: ['charoite', 'kyanite', 'spinel'],
    modifiers: { damageMult: 1.06, moveSpeedMult: 1.08, swapTimeMult: 0.9 },
  },
];

/**
 * Canonical 25 Foundational Martial Discipline `FrameFeatDefinition` entries (`MD-1.1`..`MD-6.5C`).
 */
export const FOUNDATIONAL_MARTIAL_DISCIPLINE_FEATS: FrameFeatDefinition[] =
  MARTIAL_DISCIPLINE_SEEDS.map(buildMartialDisciplineFeat);

/**
 * Lookup map of Foundational Martial Disciplines by canonical feat ID (`md_1_1_vanguard_guard`, etc.).
 */
export const MARTIAL_DISCIPLINE_BY_ID: Record<string, FrameFeatDefinition> = Object.fromEntries(
  FOUNDATIONAL_MARTIAL_DISCIPLINE_FEATS.map((f) => [f.id, f])
);

/**
 * Alias map mapping `MD-*` node codes and retired legacy Bucket A (`M-01..M-15`) IDs onto canonical `v2.2.0` `MD-*` feat IDs.
 */
export const LEGACY_MARTIAL_DISCIPLINE_ALIAS_MAP: Record<string, string> = (() => {
  const map: Record<string, string> = {};
  for (const feat of FOUNDATIONAL_MARTIAL_DISCIPLINE_FEATS) {
    if (feat.nodeCode) {
      map[feat.nodeCode] = feat.id;
    }
    if (feat.v23Id) {
      map[feat.v23Id] = feat.id;
    }
    for (const alias of feat.legacyAliasIds || []) {
      map[alias] = feat.id;
    }
  }
  return map;
})();

/**
 * Set of all legacy Bucket A (`M-01..M-15`) feat IDs and node codes superseded by `v2.2.0` Foundational Martial Disciplines.
 */
export const LEGACY_BUCKET_A_FEAT_IDS: ReadonlySet<string> = new Set([
  'shield_charge',
  'guarded_fire',
  'off_hand_deflection',
  'attrition_riposte',
  'cleave_counter',
  'radiant_cleave',
  'overload_cleave',
  'cleave_suppression',
  'backstab_mastery',
  'assassinate',
  'perfect_ambush',
  'vital_strike',
  'dimensional_strike',
  'quantum_assassin',
  'phantom_sniper',
  'M-01',
  'M-02',
  'M-03',
  'M-04',
  'M-05',
  'M-06',
  'M-07',
  'M-08',
  'M-09',
  'M-10',
  'M-11',
  'M-12',
  'M-13',
  'M-14',
  'M-15',
]);

/**
 * Returns true if the given weapon qualifies for 1H Grip (`slot1`) under `MD-2.4 Single-Arm Gyro-Torque Mastery`.
 * Excludes all 9 Bows and `Balmung` (`strictTwoHandedNoOffhand`).
 * Does not mutate `state: OrionState`.
 */
export function isWeaponEligibleForSingleArmGyroTorque(
  weaponOrId?: WeaponDefinition | string | null
): boolean {
  if (!weaponOrId) return false;
  const def = typeof weaponOrId === 'string' ? getWeaponDefinition(weaponOrId) : weaponOrId;
  if (!def) return false;
  const { baseId } = parseEquipmentInstanceId(def.id);
  if (def.category === 'Bows' || baseId === 'great_bow' || baseId.startsWith('bow_')) {
    return false;
  }
  if (def.legendarySpec?.strictTwoHandedNoOffhand || baseId === 'leg_balmung') {
    return false;
  }
  const fnType = resolveWeaponFunctionalType(
    def.id,
    def.category || 'Blades: Straight',
    def.weaponClass,
    def.name
  );
  return SINGLE_ARM_GYRO_TORQUE_ELIGIBLE_TYPES.some(
    (t) => t.toLowerCase() === fnType.toLowerCase()
  );
}

/**
 * Returns true when the pilot has `MD-2.4 Single-Arm Gyro-Torque Mastery` socketed.
 * Does not mutate `state: OrionState`.
 */
export function hasSingleArmGyroTorqueMastery(state?: OrionState): boolean {
  if (!state?.equippedFeats?.length) return false;
  return state.equippedFeats.some(
    (id) => id === 'md_2_4_single_arm_gyro_torque' || id === 'MD-2.4'
  );
}

/**
 * Resolved `MD-2.4` 1H Gyro-Torque state for the pilot's currently equipped Main Hand (`slot1`).
 */
export interface SingleArmGyroTorqueStatus {
  /** True when `MD-2.4` is actively enabling 1H Grip on a torque-limited 2H melee weapon in `slot1` */
  activeIn1HGrip: boolean;
  /** True when `slot1` holds a torque-limited 2H melee weapon eligible for `MD-2.4` */
  slot1EligibleWeapon: boolean;
  /** True when `MD-2.4` feat is socketed */
  hasFeat: boolean;
  /** Effective swing windup & recovery multiplier (`1.12` when active in 1H, `1.0` otherwise) */
  windupRecoveryMult: number;
  /** Effective Melee Impulse (`J`) multiplier (`0.85` when active in 1H, `1.0` otherwise) */
  meleeImpulseMult: number;
  /** Short UI status label */
  badgeLabel: string;
}

/**
 * Evaluates whether `MD-2.4 Single-Arm Gyro-Torque Mastery` is actively applying its 1H grip trade-offs
 * (`+12%` windup/recovery, `-15%` Melee Impulse) to the pilot's `slot1` weapon.
 * Does not mutate `state: OrionState`.
 */
export function evaluateSingleArmGyroTorqueStatus(
  state?: OrionState
): SingleArmGyroTorqueStatus {
  const hasFeat = hasSingleArmGyroTorqueMastery(state);
  const slot1Id = state?.equipmentSlots?.slot1 || state?.equippedWeapons?.[0] || null;
  const def = slot1Id ? getWeaponDefinition(slot1Id) : undefined;
  const isTorque2H = Boolean(
    def &&
      isTwoHandWeapon(def) &&
      def.gripMode !== 'VERSATILE' &&
      !def.allowOneHandGrip &&
      isWeaponEligibleForSingleArmGyroTorque(def)
  );
  const in1H = state?.equipmentSlots?.mainGrip === '1h';
  const activeIn1HGrip = Boolean(hasFeat && isTorque2H && in1H);

  return {
    activeIn1HGrip,
    slot1EligibleWeapon: isTorque2H,
    hasFeat,
    windupRecoveryMult: activeIn1HGrip ? GYRO_TORQUE_1H_WINDUP_RECOVERY_MULT : 1.0,
    meleeImpulseMult: activeIn1HGrip ? GYRO_TORQUE_1H_IMPULSE_MULT : 1.0,
    badgeLabel: activeIn1HGrip
      ? 'MD-2.4 1H GYRO-TORQUE (+12% WINDUP · -15% J)'
      : hasFeat && isTorque2H
        ? 'MD-2.4 READY (TOGGLE 1H GRIP)'
        : '',
  };
}

/**
 * Aggregated passive and active trigger flags computed from all socketed Foundational Martial Disciplines (`MD-1.1..MD-6.5C`).
 */
export interface ResolvedMartialDisciplineProfile {
  /** Set of canonical active `MD-*` feat IDs currently socketed */
  activeIds: Set<string>;
  /** Flat stability bonus while holding Mode A directional guard (`MD-1.1`) */
  guardStabilityBonus: number;
  /** Multiplicative glide speed bonus while holding Mode A directional guard (`MD-1.1`) */
  guardGlideSpeedMult: number;
  /** Extra heat absorbed on heavy guard hits (`MD-1.1`) */
  heavyGuardHeatCost: number;
  /** Bonus Parry deflection window in seconds (`MD-1.2`: `+0.05s`) */
  parryWindowBonusSec: number;
  /** Shield Charge Action 3 impulse multiplier (`MD-1.2`: `1.25`) */
  shieldChargeImpulseMult: number;
  /** Sweetspot arc/reach bonus multiplier (`MD-2.1`: `1.15`) */
  meleeSweetspotReachMult: number;
  /** Stability bonus during melee windups (`MD-2.1`: `+6`) */
  meleeWindupStabilityBonus: number;
  /** Point-blank sour-spot multiplier `< 18px` (`MD-2.1`: `0.90`) */
  pointBlankSourSpotMult: number;
  /** Flat Layer 2 Armor THR ignore on thrusts/Action 3 (`MD-2.2`: `+5`) */
  thrustArmorThrIgnore: number;
  /** Anti-charge impulse multiplier vs `μ > 0` (`MD-2.2`: `1.25`) */
  antiChargeImpulseMult: number;
  /** Action 3 guard-break impulse multiplier (`MD-2.3`: `1.15`) */
  guardBreakImpulseMult: number;
  /** Melee recovery delay multiplier (`MD-3.1`: `0.90`) */
  meleeRecoveryMult: number;
  /** Extra Layer 2 Armor DUR shred multiplier (`MD-3.1`: `1.12`) */
  armorDurShredMult: number;
  /** Wide finisher impulse multiplier (`MD-3.2`: `1.20`) */
  finisherImpulseMult: number;
  /** Wide finisher cleave arc multiplier (`MD-3.2`: `1.15`) */
  finisherArcMult: number;
  /** Point-blank `< 24px` daze duration in seconds (`MD-3.2`: `0.8`) */
  pointBlankDazeSec: number;
  /** Guard stability strip ratio on Action 2/3 (`MD-3.3`: `0.25`) */
  guardStabilityStripRatio: number;
  /** Drawn 2H blade Step 1 lunge distance multiplier (`MD-3.3`: `1.20`) */
  drawnBladeLungeMult: number;
  /** Weapon swap / dorsal toggle speed multiplier (`MD-4.1`: `0.70`) */
  swapCooldownMult: number;
  /** Off-hand follow-up hit BCU multiplier (`MD-4.2`: `0.45`, `0` if unsocketed) */
  sidearmTwinLinkBcuMult: number;
  /** Guarded Strikes active flag (`MD-4.3`: `50%` frontal guard mitigation during A1/A2) */
  guardedStrikesEnabled: boolean;
  /** Hybrid Steel & Salvo empower flag (`MD-4.4`: `+20%` BCU, `-40%` heat on next shot) */
  hybridSteelSalvoEnabled: boolean;
  /** Ranged sweetspot multiplier (`MD-5.1`: `1.15`) */
  rangedSweetspotMult: number;
  /** Ranged recoil impulse multiplier (`MD-5.1`: `0.80`) */
  rangedRecoilMult: number;
  /** Moving draw/channel speed penalty cut (`MD-5.2`: `0.50`) */
  movingDrawPenaltyCut: number;
  /** Tactical reload/vent duration multiplier (`MD-5.2`: `0.85`) */
  tacticalReloadDurationMult: number;
  /** Full-draw / ranged Armor THR ignore (`MD-5.3`: `+5`) */
  rangedArmorThrIgnore: number;
  /** Ranged projectile velocity multiplier (`MD-5.3`: `1.20`) */
  rangedProjectileSpeedMult: number;
  /** Non-blocking evasive Action 4 counter-step unlocked (`MD-5.3`) */
  rangedEvasiveCounterStep: boolean;
  /** Carrier cooldown refund per ranged hit in seconds (`MD-5.4`: `0.5`) */
  carrierCooldownRefundOnRangedHitSec: number;
  /** Blast/wave stagger impulse multiplier (`MD-5.4`: `1.15`) */
  blastWaveStaggerMult: number;
  /** Beam/wave width multiplier (`MD-5.5`: `1.20`) */
  beamWidthMult: number;
  /** Radiant Cleave wave enabled on melee finisher/Action 5 (`MD-6.3A`) */
  radiantCleaveEnabled: boolean;
  /** Radiant Barrage empower enabled on melee finisher (`MD-6.3B`) */
  radiantBarrageEnabled: boolean;
  /** Parry/Perfect Block free Radiant Cleave + Suppression enabled (`MD-6.4A`) */
  cleaveCounterSuppressionEnabled: boolean;
  /** Melee hits refund carrier CD `-0.5s` & restore `+6` Energy (`MD-6.4B`) */
  judgmentBatteryEnabled: boolean;
  /** Action 5 dorsal bombardment (`3` munitions at `0.45x BCU`) (`MD-6.5A`) */
  salvoLinkApexEnabled: boolean;
  /** Dorsal salvos & Action 5 detonate `48px` Radiant Shockwave (`MD-6.5B`) */
  lightstormConvergenceEnabled: boolean;
  /** Action 5 phase-blink across up to 3 targets + 2.0s Stealth (`MD-6.5C`) */
  quantumAssassinEnabled: boolean;
  /** Resolved `MD-2.4` 1H Gyro-Torque status */
  gyroTorque1H: SingleArmGyroTorqueStatus;
}

/**
 * Pure resolver computing the active `v2.2.0` Foundational Martial Discipline modifier profile from `state.equippedFeats`.
 * Does not mutate `state: OrionState`.
 */
export function resolveActiveMartialDisciplineModifiers(
  state?: OrionState
): ResolvedMartialDisciplineProfile {
  const activeIds = new Set<string>();
  for (const rawId of state?.equippedFeats || []) {
    const mapped = LEGACY_MARTIAL_DISCIPLINE_ALIAS_MAP[rawId] || rawId;
    if (MARTIAL_DISCIPLINE_BY_ID[mapped]) {
      activeIds.add(mapped);
    }
  }

  const has = (id: string) => activeIds.has(id);
  const gyroTorque1H = evaluateSingleArmGyroTorqueStatus(state);
  const meetsDualWieldBoth = doesLoadoutMeetDualWieldRequirement(state, 'both').met;
  const meetsDualWieldUnpaired = doesLoadoutMeetDualWieldRequirement(state, 'unpaired').met;

  return {
    activeIds,
    guardStabilityBonus: has('md_1_1_vanguard_guard') ? 12 : 0,
    guardGlideSpeedMult: has('md_1_1_vanguard_guard') ? 1.1 : 1.0,
    heavyGuardHeatCost: has('md_1_1_vanguard_guard') ? 3 : 0,
    parryWindowBonusSec: has('md_1_2_shield_bash') ? 0.05 : 0,
    shieldChargeImpulseMult: has('md_1_2_shield_bash') ? 1.25 : 1.0,
    meleeSweetspotReachMult: has('md_2_1_measured_reach') ? 1.15 : 1.0,
    meleeWindupStabilityBonus: has('md_2_1_measured_reach') ? 6 : 0,
    pointBlankSourSpotMult: has('md_2_1_measured_reach') ? 0.9 : 1.0,
    thrustArmorThrIgnore: has('md_2_2_half_shaft_anchor') ? 5 : 0,
    antiChargeImpulseMult: has('md_2_2_half_shaft_anchor') ? 1.25 : 1.0,
    guardBreakImpulseMult: has('md_2_3_versatile_grip') ? 1.15 : 1.0,
    meleeRecoveryMult: has('md_3_1_edge_alignment') ? 0.9 : 1.0,
    armorDurShredMult: has('md_3_1_edge_alignment') ? 1.12 : 1.0,
    finisherImpulseMult: has('md_3_2_pommel_hook_arc') ? 1.2 : 1.0,
    finisherArcMult: has('md_3_2_pommel_hook_arc') ? 1.15 : 1.0,
    pointBlankDazeSec: has('md_3_2_pommel_hook_arc') ? 0.8 : 0,
    guardStabilityStripRatio: has('md_3_3_guard_hook_drawn_edge') ? 0.25 : 0,
    drawnBladeLungeMult: has('md_3_3_guard_hook_drawn_edge') ? 1.2 : 1.0,
    swapCooldownMult: has('md_4_1_ambidextrous_balance') && meetsDualWieldBoth ? 0.7 : 1.0,
    sidearmTwinLinkBcuMult: has('md_4_2_sidearm_twin_link') && meetsDualWieldBoth ? 0.45 : 0,
    guardedStrikesEnabled: has('md_4_3_shield_wall_sync'),
    hybridSteelSalvoEnabled: has('md_4_4_hybrid_steel_salvo') && meetsDualWieldUnpaired,
    rangedSweetspotMult: has('md_5_1_sightline_nock') ? 1.15 : 1.0,
    rangedRecoilMult: has('md_5_1_sightline_nock') ? 0.8 : 1.0,
    movingDrawPenaltyCut: has('md_5_2_cantabrian_glide') ? 0.5 : 0,
    tacticalReloadDurationMult: has('md_5_2_cantabrian_glide') ? 0.85 : 1.0,
    rangedArmorThrIgnore: has('md_5_3_heavy_draw_trajectory') ? 5 : 0,
    rangedProjectileSpeedMult: has('md_5_3_heavy_draw_trajectory') ? 1.2 : 1.0,
    rangedEvasiveCounterStep: has('md_5_3_heavy_draw_trajectory'),
    carrierCooldownRefundOnRangedHitSec: has('md_5_4_cyclic_feed_salvo') ? 0.5 : 0,
    blastWaveStaggerMult: has('md_5_4_cyclic_feed_salvo') ? 1.15 : 1.0,
    beamWidthMult: has('md_5_5_channeling_fulcrum') ? 1.2 : 1.0,
    radiantCleaveEnabled: has('md_6_3a_radiant_cleave'),
    radiantBarrageEnabled: has('md_6_3b_radiant_barrage'),
    cleaveCounterSuppressionEnabled: has('md_6_4a_cleave_counter_suppression'),
    judgmentBatteryEnabled: has('md_6_4b_judgment_battery'),
    salvoLinkApexEnabled: has('md_6_5a_salvo_link'),
    lightstormConvergenceEnabled: has('md_6_5b_lightstorm_convergence'),
    quantumAssassinEnabled: has('md_6_5c_quantum_assassin'),
    gyroTorque1H,
  };
}
