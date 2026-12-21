/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Project Orion — Domain II: Historical Martial Codices (`v2.2.0`, `S-01`..`S-19` & `G-01`..`G-18`).
 *
 * Implements the 18 Tier V Grandmaster Capstones (`G-01`..`G-18`, `3G`, `Rule P-03` Max 2),
 * the canonical `v2.2.0` Tier IV Specialist prerequisite bridge metadata (`S-01`..`S-18`),
 * the 4 expanded Historical Specialist Stances (`S-01 Sword & Buckler`, `S-02 Spear & Buckler`,
 * `S-06 Legionary`, `S-14 Mounted Archer`), and `S-19 Masamune & Muramasa Twin-Soul`
 * (`src/cartridges/orion/docs/EQUIPMENT_AND_FEATS.md` §10).
 *
 * Wiring:
 * - `src/cartridges/orion/database/progression/specialistStances.ts` (merges `V220_SPECIALIST_PAIR_METADATA`, `S-19 Twin-Soul`, and Grandmaster action upgrades)
 * - `src/cartridges/orion/database/progression/canonical_feats.ts` (`CANONICAL_FRAME_FEAT_CATALOG` and `LEGACY_CORE_FEAT_ID_MAP`)
 * - `src/cartridges/orion/systems/combat/martialCodexCombatHooks.ts` (`applyGrandmasterCombatEffects`)
 *
 * Removal:
 * - Delete `src/cartridges/orion/database/progression/grandmasterCodices.ts` and revert the re-export in
 *   `src/cartridges/orion/database/progression/index.ts`, the catalog spread in `canonical_feats.ts`, and
 *   the Grandmaster hook calls in `specialistStances.ts` and `martialCodexCombatHooks.ts`.
 */

import {
  ConstellationUmbrellaId,
  FeatSynergyCategory,
  FrameFeatDefinition,
  GemId,
  OrionState,
  PilotSkillId,
} from '../../types';
import type {
  SpecialistStanceActionOverride,
  SpecialistStanceDefinition,
} from './specialistStances';

/**
 * Canonical Tier IV Specialist prerequisite & node-code alignment entry (`S-01`..`S-18` in `v2.2.0` §3.3).
 */
export interface SpecialistCodexV220Alignment {
  /** Canonical v2.2.0 node code (`'S-01'`..`'S-18'`) */
  nodeCode: string;
  /** Canonical Specialist `featId` */
  featId: string;
  /** Display title of the Codex Pair (e.g. `'Sword & Buckler'`) */
  pairTitle: string;
  /** Historical tradition epithet (e.g. `'I.33 Ward & Bind'`) */
  traditionSubtitle: string;
  /** Canonical Tier IV Specialist feat name */
  specialistFeatName: string;
  /** Required Tier III Expert prerequisite (single feat ID when unambiguous) */
  prerequisiteFeatId?: string;
  /** Alternative Tier III Expert prerequisites (OR gate for `S-04` and `S-12`) */
  anyPrerequisiteFeatIds?: string[];
  /** Human-readable prerequisite label */
  prerequisiteLabel: string;
  /** Paired Tier V Grandmaster Capstone feat ID (`G-01`..`G-18`) */
  grandmasterFeatId: string;
  /** Tier IV `2G` gem sockets */
  gemSockets: Array<{ gemId: GemId; count: number }>;
}

/**
 * Complete Tier V Grandmaster Capstone definition (`G-01`..`G-18`, `3G`, `Rule P-03` Max 2).
 */
export interface GrandmasterCapstoneDefinition {
  /** Canonical node code (`'G-01'`..`'G-18'`) */
  nodeCode: string;
  /** Unique feat ID (e.g. `'gm_i33_walpurgis'`) */
  featId: string;
  /** Display name (e.g. `'I.33 Walpurgis Grandmaster'`) */
  name: string;
  /** Paired Tier IV Specialist feat ID (`S-01`..`S-18`) */
  pairedSpecialistFeatId: string;
  /** Paired Specialist node code (`'S-01'`..`'S-18'`) */
  pairedSpecialistCode: string;
  /** Codex pair display title */
  pairTitle: string;
  /** Macro-hemisphere umbrella */
  umbrella: ConstellationUmbrellaId;
  /** Primary Pilot Skill discipline */
  skillId: PilotSkillId;
  /** Synergy category for Satchel filtering */
  synergyCategory: FeatSynergyCategory;
  /** `3G` Tier V Gem socket requirements (`Rule P-01`) */
  gemSockets: Array<{ gemId: GemId; count: number }>;
  /** Concise player-facing mechanical summary of `A2`/`A4`/`A5` capstone upgrades */
  effectSummary: string;
  /** Explicit min-max trade-off (`Rule P-09`) */
  tradeOff: string;
  /** Structured combat payload modifiers applied on `A2`/`A4`/`A5` execution */
  actionUpgrades: {
    action2DamageMult?: number;
    action2HeatVent?: number;
    action2ArmorDurShredRatio?: number;
    action2BypassGuard?: boolean;
    action2ResetsAction5?: boolean;
    action2PierceAndKnockdown?: boolean;
    action4ParryGrantsThrustTempoMult?: number;
    action4DeflectResetsAction2?: boolean;
    action4DeflectResetsAction5?: boolean;
    action4ReflectsProjectiles?: boolean;
    action4HeatVent?: number;
    action4ShieldRestore?: number;
    action4WhirlingMovingGuard?: boolean;
    action4StakeFieldSlowRatio?: number;
    action4ResetsBoostDash?: boolean;
    action4ReloadMagRatio?: number;
    action4AppliesOpticPaintBonus?: number;
    action4ChainsFreeAction2Daze?: boolean;
    action5DamageMult?: number;
    action5GuardPiercing?: boolean;
    action5DisarmingWave360?: boolean;
    action5DoubleSpreadOrHits?: boolean;
    action5RadiantWaveRadiusPx?: number;
    action5ExtraArmorShredRatio?: number;
    action5GuardBreakStunSec?: number;
    action5ThreeArcVacuum?: boolean;
    action5HyperArmor?: boolean;
    action5PierceAndKnockdown?: boolean;
    action5HomingArrows?: boolean;
    action5LinksCarriers?: boolean;
    action5SingularityPullPx?: number;
  };
}

/**
 * Canonical `v2.2.0` alignment table for all 18 Tier IV Historical Specialist Codices (`S-01`..`S-18`).
 */
export const SPECIALIST_CODEX_V220_ALIGNMENTS: SpecialistCodexV220Alignment[] = [
  {
    nodeCode: 'S-01',
    featId: 'sword_buckler_specialist',
    pairTitle: '01 · Sword & Buckler',
    traditionSubtitle: 'I.33 Ward & Bind',
    specialistFeatName: 'Sword & Buckler Specialist',
    prerequisiteFeatId: 'md_4_3_shield_wall_sync',
    prerequisiteLabel: 'MD-4.3 Shield-Wall & Line Synchronization',
    grandmasterFeatId: 'gm_i33_walpurgis',
    gemSockets: [
      { gemId: 'spinel', count: 1 },
      { gemId: 'titanite', count: 1 },
    ],
  },
  {
    nodeCode: 'S-02',
    featId: 'spear_buckler_specialist',
    pairTitle: '02 · Spear & Buckler',
    traditionSubtitle: 'Darting Viper',
    specialistFeatName: 'Spear & Buckler Specialist',
    prerequisiteFeatId: 'md_4_3_shield_wall_sync',
    prerequisiteLabel: 'MD-4.3 Shield-Wall & Line Synchronization',
    grandmasterFeatId: 'gm_viper_fang',
    gemSockets: [
      { gemId: 'spinel', count: 1 },
      { gemId: 'titanite', count: 1 },
    ],
  },
  {
    nodeCode: 'S-03',
    featId: 'pistol_cutlass_specialist',
    pairTitle: '03 · Boarder',
    traditionSubtitle: 'Brace & Cutlass',
    specialistFeatName: 'Boarder Specialist',
    prerequisiteFeatId: 'md_4_4_hybrid_steel_salvo',
    prerequisiteLabel: 'MD-4.4 Hybrid Steel & Salvo Synchronization',
    grandmasterFeatId: 'gm_deck_stormer',
    gemSockets: [
      { gemId: 'charoite', count: 1 },
      { gemId: 'spinel', count: 1 },
    ],
  },
  {
    nodeCode: 'S-04',
    featId: 'knightly_bastard_specialist',
    pairTitle: '04 · Knightly Bastard',
    traditionSubtitle: 'Fiore Posta di Donna',
    specialistFeatName: 'Knightly Bastard Specialist',
    anyPrerequisiteFeatIds: ['md_2_3_versatile_grip', 'md_4_3_shield_wall_sync'],
    prerequisiteLabel:
      'MD-2.3 Versatile Grip & Counter-Bind OR MD-4.3 Shield-Wall & Line Synchronization',
    grandmasterFeatId: 'gm_armizare_master',
    gemSockets: [
      { gemId: 'spinel', count: 1 },
      { gemId: 'titanite', count: 1 },
    ],
  },
  {
    nodeCode: 'S-05',
    featId: 'phalanx_specialist',
    pairTitle: '05 · Hoplite Phalanx',
    traditionSubtitle: 'Spear & Shield',
    specialistFeatName: 'Hoplite Phalanx Specialist',
    prerequisiteFeatId: 'md_4_3_shield_wall_sync',
    prerequisiteLabel: 'MD-4.3 Shield-Wall & Line Synchronization',
    grandmasterFeatId: 'gm_phalangite_lockstep',
    gemSockets: [
      { gemId: 'titanite', count: 1 },
      { gemId: 'moonstone', count: 1 },
    ],
  },
  {
    nodeCode: 'S-06',
    featId: 'legionary_specialist',
    pairTitle: '06 · Legionary',
    traditionSubtitle: 'Pilum & Scutum',
    specialistFeatName: 'Legionary Specialist',
    prerequisiteFeatId: 'md_4_3_shield_wall_sync',
    prerequisiteLabel: 'MD-4.3 Shield-Wall & Line Synchronization',
    grandmasterFeatId: 'gm_triarii_testudo',
    gemSockets: [
      { gemId: 'titanite', count: 1 },
      { gemId: 'hematite', count: 1 },
    ],
  },
  {
    nodeCode: 'S-07',
    featId: 'viking_raider_specialist',
    pairTitle: '07 · Viking Raider',
    traditionSubtitle: 'Huscarl Skjaldborg',
    specialistFeatName: 'Viking Raider Specialist',
    prerequisiteFeatId: 'md_4_3_shield_wall_sync',
    prerequisiteLabel: 'MD-4.3 Shield-Wall & Line Synchronization',
    grandmasterFeatId: 'gm_skjaldborg_splitter',
    gemSockets: [
      { gemId: 'carnelian', count: 1 },
      { gemId: 'titanite', count: 1 },
    ],
  },
  {
    nodeCode: 'S-08',
    featId: 'kaad_chuek_specialist',
    pairTitle: '08 · Shield-Breaker',
    traditionSubtitle: 'Thracian Rhomphaia',
    specialistFeatName: 'Shield-Breaker / Kaad Specialist',
    prerequisiteFeatId: 'md_3_3_guard_hook_drawn_edge',
    prerequisiteLabel: 'MD-3.3 Guard-Hook & Drawn-Edge Mastery',
    grandmasterFeatId: 'gm_thracian_rim_shatterer',
    gemSockets: [
      { gemId: 'carnelian', count: 1 },
      { gemId: 'charoite', count: 1 },
    ],
  },
  {
    nodeCode: 'S-09',
    featId: 'daisho_specialist',
    pairTitle: '09 · Daisho',
    traditionSubtitle: 'Niten Ichi-Ryu',
    specialistFeatName: 'Daisho Specialist',
    prerequisiteFeatId: 'md_4_4_hybrid_steel_salvo',
    prerequisiteLabel: 'MD-4.4 Hybrid Steel & Salvo Synchronization',
    grandmasterFeatId: 'gm_two_heavens',
    gemSockets: [
      { gemId: 'spinel', count: 1 },
      { gemId: 'charoite', count: 1 },
    ],
  },
  {
    nodeCode: 'S-10',
    featId: 'odachi_specialist',
    pairTitle: '10 · Odachi',
    traditionSubtitle: 'Nodachi Battojutsu',
    specialistFeatName: 'Odachi Specialist',
    prerequisiteFeatId: 'md_3_3_guard_hook_drawn_edge',
    prerequisiteLabel: 'MD-3.3 Guard-Hook & Drawn-Edge Mastery',
    grandmasterFeatId: 'gm_tsubame_gaeshi',
    gemSockets: [
      { gemId: 'spinel', count: 1 },
      { gemId: 'carnelian', count: 1 },
    ],
  },
  {
    nodeCode: 'S-11',
    featId: 'zweihander_specialist',
    pairTitle: '11 · Zweihander',
    traditionSubtitle: 'Doppelsöldner',
    specialistFeatName: 'Zweihander Specialist',
    prerequisiteFeatId: 'md_2_3_versatile_grip',
    prerequisiteLabel: 'MD-2.3 Versatile Grip & Counter-Bind',
    grandmasterFeatId: 'gm_doppelsoldner_vortex',
    gemSockets: [
      { gemId: 'carnelian', count: 1 },
      { gemId: 'hematite', count: 1 },
    ],
  },
  {
    nodeCode: 'S-12',
    featId: 'cataphract_specialist',
    pairTitle: '12 · Cataphract',
    traditionSubtitle: 'Contus & Sarissa',
    specialistFeatName: 'Cataphract & Phalanx Specialist',
    anyPrerequisiteFeatIds: ['md_2_4_single_arm_gyro_torque', 'md_4_3_shield_wall_sync'],
    prerequisiteLabel:
      'MD-2.4 Single-Arm Gyro-Torque Mastery OR MD-4.3 Shield-Wall & Line Synchronization',
    grandmasterFeatId: 'gm_clibanarii_cataphract',
    gemSockets: [
      { gemId: 'titanite', count: 1 },
      { gemId: 'carnelian', count: 1 },
    ],
  },
  {
    nodeCode: 'S-13',
    featId: 'longbow_specialist',
    pairTitle: '13 · Yeoman Longbow',
    traditionSubtitle: 'Agincourt Stake-Line',
    specialistFeatName: 'Yeoman Longbow Specialist',
    prerequisiteFeatId: 'md_5_3_heavy_draw_trajectory',
    prerequisiteLabel: 'MD-5.3 Heavy Draw & Trajectory Mastery',
    grandmasterFeatId: 'gm_agincourt_storm_bow',
    gemSockets: [
      { gemId: 'charoite', count: 1 },
      { gemId: 'spinel', count: 1 },
    ],
  },
  {
    nodeCode: 'S-14',
    featId: 'mounted_archer_specialist',
    pairTitle: '14 · Mounted Archer',
    traditionSubtitle: 'Parthian Cantabrian',
    specialistFeatName: 'Mounted Archer Specialist',
    prerequisiteFeatId: 'md_5_3_heavy_draw_trajectory',
    prerequisiteLabel: 'MD-5.3 Heavy Draw & Trajectory Mastery',
    grandmasterFeatId: 'gm_parthian_whirlwind',
    gemSockets: [
      { gemId: 'charoite', count: 1 },
      { gemId: 'rubellite', count: 1 },
    ],
  },
  {
    nodeCode: 'S-15',
    featId: 'repeating_arbalest_specialist',
    pairTitle: '15 · Repeating Arbalest',
    traditionSubtitle: 'Chu-Ko-Nu Volley',
    specialistFeatName: 'Repeating Arbalest Specialist',
    prerequisiteFeatId: 'md_5_4_cyclic_feed_salvo',
    prerequisiteLabel: 'MD-5.4 Cyclic Feed & Salvo Synchronization',
    grandmasterFeatId: 'gm_zhuge_repeater',
    gemSockets: [
      { gemId: 'charoite', count: 1 },
      { gemId: 'kyanite', count: 1 },
    ],
  },
  {
    nodeCode: 'S-16',
    featId: 'manacore_staff_specialist',
    pairTitle: '16 · Archmage Staff',
    traditionSubtitle: 'Astral Fulcrum',
    specialistFeatName: 'Archmage Staff Specialist',
    prerequisiteFeatId: 'md_5_5_channeling_fulcrum',
    prerequisiteLabel: 'MD-5.5 Channeling & Fulcrum Reach',
    grandmasterFeatId: 'gm_astral_convergence',
    gemSockets: [
      { gemId: 'kyanite', count: 1 },
      { gemId: 'rubellite', count: 1 },
    ],
  },
  {
    nodeCode: 'S-17',
    featId: 'artillery_battery_specialist',
    pairTitle: '17 · Siege Battery',
    traditionSubtitle: 'Bombardier Fire-Mission',
    specialistFeatName: 'Siege Battery Specialist',
    prerequisiteFeatId: 'md_5_4_cyclic_feed_salvo',
    prerequisiteLabel: 'MD-5.4 Cyclic Feed & Salvo Synchronization',
    grandmasterFeatId: 'gm_sovereign_bombardier',
    gemSockets: [
      { gemId: 'carnelian', count: 1 },
      { gemId: 'hematite', count: 1 },
    ],
  },
  {
    nodeCode: 'S-18',
    featId: 'scepter_orb_specialist',
    pairTitle: '18 · Scepter & Spellblade',
    traditionSubtitle: 'Hierophant & Conduit',
    specialistFeatName: 'Scepter & Spellblade Specialist',
    prerequisiteFeatId: 'md_4_4_hybrid_steel_salvo',
    prerequisiteLabel: 'MD-4.4 Hybrid Steel & Salvo Synchronization',
    grandmasterFeatId: 'gm_hierophant_conduit',
    gemSockets: [
      { gemId: 'demantoid', count: 1 },
      { gemId: 'moonstone', count: 1 },
    ],
  },
];

/**
 * Lookup map of `v2.2.0` Tier IV Specialist Codex alignment metadata keyed by Specialist `featId`.
 */
export const SPECIALIST_V220_ALIGNMENT_BY_FEAT_ID: Record<
  string,
  SpecialistCodexV220Alignment
> = Object.fromEntries(
  SPECIALIST_CODEX_V220_ALIGNMENTS.map((entry) => [entry.featId, entry])
);

/**
 * The 4 newly explicit Tier IV Specialist Stance definitions introduced by the `v2.2.0` 18-Pair Codex Table
 * (`S-01 Sword & Buckler`, `S-02 Spear & Buckler`, `S-06 Legionary`, `S-14 Mounted Archer`).
 */
export const V220_ADDITIONAL_SPECIALIST_STANCES: SpecialistStanceDefinition[] = [
  {
    nodeCode: 'S-01',
    branchLabel: 'Historical Martial Codex · Pair 01',
    featId: 'sword_buckler_specialist',
    featName: 'Sword & Buckler Specialist',
    stanceId: 'stance_sword_buckler',
    stanceName: 'I.33 Ward & Bind Stance',
    shortTag: 'S-01 I.33 WARD',
    umbrella: 'Fighter',
    skillId: 'Warrior',
    tier: 'IV',
    synergyCategory: 'Melee & CQC',
    gemSockets: [
      { gemId: 'spinel', count: 1 },
      { gemId: 'titanite', count: 1 },
    ],
    requiredEquipmentLabel:
      'Main: Arming Sword, Spatha, Falchion, Messer, Bastard Sword (1H) · Off-Hand: Buckler, Heater',
    doctrineSummary:
      'I.33 Ward & Bind dueling doctrine coupling buckler hand-protection with sharp over-bind thrusts and ripostes.',
    mainFunctionalTypes: [
      'Arming Sword',
      'Spatha',
      'Falchion',
      'Messer',
      'Bastard Sword',
      'Cinquedea',
    ],
    offhandFunctionalTypes: ['Buckler', 'Heater'],
    allowedLoadBrackets: ['light', 'medium', 'heavy'],
    passiveModifiers: {
      damageMult: 1.06,
      armorThresholdBypassRatio: 0.25,
      extraArmorDentOnHit: 4,
      shieldBypassRatio: 0.15,
      perfectBlockWindowBonusSec: 0.08,
      stabilityBonusFlat: 14,
      chargeMuMultiplier: 1.12,
      attackMoveSpeedFloor: 0.72,
      guardMoveSpeedFloor: 0.85,
      reloadDurationMult: 1.0,
      heatVentOnAction5: 10,
    },
    action2: {
      name: 'Shield-Knock Over-Bind Thrust',
      shortLabel: 'OVER-BIND THRUST',
      description:
        'Steps behind the buckler rim to bind the enemy blade and drive a precision pierce thrust through weak armor seams.',
      damage: 46,
      damageType: 'Pierce',
      damageFamily: 'Kinetic',
      heatCost: 8,
      cooldownSec: 3.0,
      tellDurationSec: 0.12,
      actionDurationSec: 0.24,
      range: 44,
    },
    action4: {
      name: 'I.33 First-Ward Buckler Bind',
      shortLabel: 'FIRST-WARD BIND',
      description:
        'Extends the buckler forward into a tight conical ward (+0.08s Parry window) that deflects incoming steel.',
      damage: 22,
      damageType: 'Impact',
      damageFamily: 'Kinetic',
      heatCost: 4,
      cooldownSec: 0,
      tellDurationSec: 0.05,
      actionDurationSec: 0.34,
      range: 30,
      isBlock: true,
    },
    action5: {
      name: 'Walpurgis Shield-Split Riposte',
      shortLabel: 'WALPURGIS RIPOSTE',
      description:
        'Cracks the opponent’s guard with a buckler rim check followed by a lethal center-line lunge.',
      damage: 66,
      damageType: 'Pierce',
      damageFamily: 'Kinetic',
      heatCost: 14,
      cooldownSec: 4.8,
      tellDurationSec: 0.14,
      actionDurationSec: 0.28,
      range: 52,
    },
  },
  {
    nodeCode: 'S-02',
    branchLabel: 'Historical Martial Codex · Pair 02',
    featId: 'spear_buckler_specialist',
    featName: 'Spear & Buckler Specialist',
    stanceId: 'stance_spear_buckler',
    stanceName: 'Darting Viper Spear-Buckler Stance',
    shortTag: 'S-02 DARTING VIPER',
    umbrella: 'Fighter',
    skillId: 'Guardian',
    tier: 'IV',
    synergyCategory: 'Melee & CQC',
    gemSockets: [
      { gemId: 'spinel', count: 1 },
      { gemId: 'titanite', count: 1 },
    ],
    requiredEquipmentLabel:
      'Main: Short Spear, Winged Spear, Javelin, Partisan · Off-Hand: Buckler, Heater',
    doctrineSummary:
      'Darting Viper skirmish doctrine pairing agile buckler rim-deflections with rapid-fire sweetspot spear lunges.',
    mainFunctionalTypes: ['Short Spear', 'Winged Spear', 'Javelin', 'Partisan', 'Broad Spear'],
    offhandFunctionalTypes: ['Buckler', 'Heater'],
    allowedLoadBrackets: ['light', 'medium', 'heavy'],
    passiveModifiers: {
      damageMult: 1.06,
      armorThresholdBypassRatio: 0.28,
      extraArmorDentOnHit: 3,
      shieldBypassRatio: 0.18,
      perfectBlockWindowBonusSec: 0.07,
      stabilityBonusFlat: 12,
      chargeMuMultiplier: 1.2,
      attackMoveSpeedFloor: 0.74,
      guardMoveSpeedFloor: 0.86,
      reloadDurationMult: 1.0,
      heatVentOnAction5: 8,
    },
    action2: {
      name: 'Darting Viper Double-Lunge',
      shortLabel: 'VIPER LUNGE',
      description:
        'Rapid advancing spear thrust at extended tip sweetspot that pierces 28% Armor Threshold.',
      damage: 48,
      damageType: 'Pierce',
      damageFamily: 'Kinetic',
      heatCost: 9,
      cooldownSec: 3.1,
      tellDurationSec: 0.12,
      actionDurationSec: 0.24,
      range: 58,
    },
    action4: {
      name: 'Buckler Rim-Deflect Guard',
      shortLabel: 'RIM-DEFLECT',
      description:
        'Angles the buckler rim to slide incoming blades wide while holding the spear point on target.',
      damage: 20,
      damageType: 'Impact',
      damageFamily: 'Kinetic',
      heatCost: 4,
      cooldownSec: 0,
      tellDurationSec: 0.05,
      actionDurationSec: 0.34,
      range: 34,
      isBlock: true,
    },
    action5: {
      name: 'Coiling Adder Shaft-Sweep',
      shortLabel: 'ADDER SWEEP',
      description:
        'Snaps the spear haft around the buckler pivot to disrupt enemy footing and deal heavy pierce shock.',
      damage: 64,
      damageType: 'Pierce',
      damageFamily: 'Kinetic',
      heatCost: 14,
      cooldownSec: 5.0,
      tellDurationSec: 0.14,
      actionDurationSec: 0.28,
      range: 62,
    },
  },
  {
    nodeCode: 'S-06',
    branchLabel: 'Historical Martial Codex · Pair 06',
    featId: 'legionary_specialist',
    featName: 'Legionary Specialist',
    stanceId: 'stance_legionary',
    stanceName: 'Pilum & Scutum Testudo Stance',
    shortTag: 'S-06 LEGIONARY',
    umbrella: 'Fighter',
    skillId: 'Guardian',
    tier: 'IV',
    synergyCategory: 'Frame Plating & Defense',
    gemSockets: [
      { gemId: 'titanite', count: 1 },
      { gemId: 'hematite', count: 1 },
    ],
    requiredEquipmentLabel:
      'Main: Spatha, Arming Sword, Javelin, Short Spear · Off-Hand: Scutum, Tower, Norman, Heater, Aegis',
    doctrineSummary:
      'Pilum & Scutum frontline doctrine pairing locked Testudo shields with armor-shredding pilum casts and short-sword thrusts.',
    mainFunctionalTypes: ['Spatha', 'Arming Sword', 'Javelin', 'Short Spear', 'Winged Spear'],
    offhandFunctionalTypes: ['Scutum', 'Tower', 'Norman', 'Heater', 'Aegis'],
    allowedLoadBrackets: ['light', 'medium', 'heavy'],
    passiveModifiers: {
      damageMult: 1.06,
      armorThresholdBypassRatio: 0.25,
      extraArmorDentOnHit: 6,
      shieldBypassRatio: 0.1,
      perfectBlockWindowBonusSec: 0.08,
      stabilityBonusFlat: 24,
      chargeMuMultiplier: 1.18,
      attackMoveSpeedFloor: 0.68,
      guardMoveSpeedFloor: 0.82,
      reloadDurationMult: 1.0,
      heatVentOnAction5: 10,
    },
    action2: {
      name: 'Scutum Boss Slam & Gladius Thrust',
      shortLabel: 'SCUTUM SLAM',
      description:
        'Drives the heavy scutum boss into the enemy line followed immediately by a low-line armor-piercing thrust.',
      damage: 50,
      damageType: 'Impact',
      damageFamily: 'Kinetic',
      heatCost: 10,
      cooldownSec: 3.3,
      tellDurationSec: 0.14,
      actionDurationSec: 0.28,
      range: 46,
    },
    action4: {
      name: 'Testudo Interlocking Wall',
      shortLabel: 'TESTUDO WALL',
      description:
        'Locks the Scutum overhead and forward (+24 Stability), bracing against frontal volleys and charges.',
      damage: 24,
      damageType: 'Impact',
      damageFamily: 'Kinetic',
      heatCost: 4,
      cooldownSec: 0,
      tellDurationSec: 0.05,
      actionDurationSec: 0.36,
      range: 30,
      isBlock: true,
    },
    action5: {
      name: 'Triarii Heavy Pilum Volley',
      shortLabel: 'TRIARII PILUM',
      description:
        'Hurls an armor-shredding heavy pilum salvo that dents enemy Layer 2 Armor Durability and breaks shield walls.',
      damage: 70,
      damageType: 'Pierce',
      damageFamily: 'Kinetic',
      heatCost: 15,
      cooldownSec: 5.2,
      tellDurationSec: 0.16,
      actionDurationSec: 0.3,
      range: 92,
    },
  },
  {
    nodeCode: 'S-14',
    branchLabel: 'Historical Martial Codex · Pair 14',
    featId: 'mounted_archer_specialist',
    featName: 'Mounted Archer Specialist',
    stanceId: 'stance_mounted_archer',
    stanceName: 'Parthian Cantabrian Circle Stance',
    shortTag: 'S-14 PARTHIAN',
    umbrella: 'Rogue',
    skillId: 'Rogue',
    tier: 'IV',
    synergyCategory: 'Ballistics & Ordnance',
    gemSockets: [
      { gemId: 'charoite', count: 1 },
      { gemId: 'rubellite', count: 1 },
    ],
    requiredEquipmentLabel:
      'Main: Recurve Bow, Reflex Bow, Composite Bow, Short Bow, Self Bow · Aux/Side: Quiver, Yebira, Sheaf',
    doctrineSummary:
      'Parthian Cantabrian high-mobility bow doctrine executing zero-slow moving volleys and non-blocking snap-vaults.',
    mainFunctionalTypes: [
      'Recurve Bow',
      'Reflex Bow',
      'Composite Bow',
      'Short Bow',
      'Self Bow',
      'Compound Bow',
    ],
    mainCategories: ['Bows'],
    offhandFunctionalTypes: ['Quiver', 'Yebira', 'Sheaf'],
    allowAuxSlot3Match: true,
    allowsSingleOrTwoHandMain: true,
    allowedLoadBrackets: ['light', 'medium', 'heavy'],
    passiveModifiers: {
      damageMult: 1.07,
      armorThresholdBypassRatio: 0.24,
      extraArmorDentOnHit: 3,
      shieldBypassRatio: 0.2,
      perfectBlockWindowBonusSec: 0,
      stabilityBonusFlat: 8,
      chargeMuMultiplier: 1.15,
      attackMoveSpeedFloor: 0.92,
      guardMoveSpeedFloor: 0.92,
      reloadDurationMult: 0.85,
      heatVentOnAction5: 8,
    },
    action2: {
      name: 'Cantabrian Thumb-Draw Fan',
      shortLabel: 'CANTABRIAN FAN',
      description:
        'Releases a fast 3-arrow moving spread while maintaining full strafing velocity.',
      damage: 48,
      damageType: 'Pierce',
      damageFamily: 'Kinetic',
      heatCost: 9,
      cooldownSec: 3.0,
      tellDurationSec: 0.12,
      actionDurationSec: 0.24,
      range: 136,
    },
    action4: {
      name: 'Parthian Snap-Vault Evasion',
      shortLabel: 'PARTHIAN VAULT',
      description:
        'Non-blocking evasive back-vault that breaks melee pursuit while loosing a parting shot.',
      damage: 34,
      damageType: 'Pierce',
      damageFamily: 'Kinetic',
      heatCost: 8,
      cooldownSec: 4.2,
      tellDurationSec: 0.08,
      actionDurationSec: 0.24,
      range: 120,
      isBlock: false,
    },
    action5: {
      name: 'Steppe Whirlwind Volley',
      shortLabel: 'STEPPE VOLLEY',
      description:
        'Fires a high-velocity tracking arrow storm across locked targets at full sprint speed.',
      damage: 72,
      damageType: 'Pierce',
      damageFamily: 'Kinetic',
      heatCost: 16,
      cooldownSec: 5.4,
      tellDurationSec: 0.15,
      actionDurationSec: 0.3,
      range: 152,
    },
  },
];

/**
 * `S-19`: Masamune & Muramasa Twin-Soul (`v2.2.0` §3.3 — Intrinsic Bespoke Legendary Codex).
 * Activates automatically (0 Gems, 0 Feat Slots) when `leg_yawarakai_te` (*Yawarakai-Te*) and
 * `leg_juuchi_yosamu` (*Juuchi Yosamu*) are paired across `slot1`/`slot2` or fused via Lore-Bound Relic.
 * Inherits `TWIN_BLADE_DUAL_EXECUTION` (`2×` strike execution & `100%` all-phase `20%` DR).
 */
export const TWIN_SOUL_CODEX_STANCE: SpecialistStanceDefinition = {
  nodeCode: 'S-19',
  branchLabel: 'Bespoke Legendary Weapon Codex · Twin-Soul',
  featId: 'twin_soul_codex',
  featName: 'Masamune & Muramasa Twin-Soul',
  stanceId: 'stance_twin_soul',
  stanceName: 'Masamune & Muramasa Twin-Soul Stance',
  shortTag: 'S-19 TWIN-SOUL [LEGENDARY]',
  umbrella: 'Rogue',
  skillId: 'Warrior',
  tier: 'V',
  synergyCategory: 'Melee & CQC',
  gemSockets: [],
  isBespokeOverride: true,
  requiredWeaponBaseId: 'leg_yawarakai_te',
  requiredEquipmentLabel:
    'Intrinsic Legendary Pairing: Yawarakai-Te (Masamune) + Juuchi Yosamu (Muramasa)',
  doctrineSummary:
    'Intrinsic Legendary Twin-Soul Codex (0 Gems): Inherits TWIN_BLADE_DUAL_EXECUTION (2x dual-blade strike execution) and continuous 100% all-phase 20% Damage Reduction across both active and recovery frames.',
  mainFunctionalTypes: ['Katana'],
  offhandFunctionalTypes: ['Katana'],
  allowsSingleOrTwoHandMain: true,
  allowedLoadBrackets: ['light', 'medium', 'heavy'],
  passiveModifiers: {
    damageMult: 1.1,
    armorThresholdBypassRatio: 0.4,
    extraArmorDentOnHit: 6,
    shieldBypassRatio: 0.3,
    perfectBlockWindowBonusSec: 0.12,
    stabilityBonusFlat: 20,
    chargeMuMultiplier: 1.22,
    attackMoveSpeedFloor: 0.78,
    guardMoveSpeedFloor: 0.9,
    reloadDurationMult: 1.0,
    heatVentOnAction5: 14,
  },
  action2: {
    name: 'Twin-Soul Harmonized Cross-Draw',
    shortLabel: 'TWIN CROSS-DRAW',
    description:
      'Executes simultaneous Masamune & Muramasa arcs (`TWIN_BLADE_DUAL_EXECUTION`), slicing twice in one tempo beat.',
    damage: 58,
    damageType: 'Pierce',
    damageFamily: 'Kinetic',
    heatCost: 10,
    cooldownSec: 3.0,
    tellDurationSec: 0.12,
    actionDurationSec: 0.24,
    range: 48,
  },
  action4: {
    name: 'Serene-Fury Dual Deflection',
    shortLabel: 'TWIN-SOUL PARRY',
    description:
      'Deflects incoming melee and projectiles while preserving 20% all-phase damage reduction.',
    damage: 28,
    damageType: 'Pierce',
    damageFamily: 'Kinetic',
    heatCost: 2,
    cooldownSec: 0,
    tellDurationSec: 0.04,
    actionDurationSec: 0.34,
    range: 36,
    isBlock: true,
  },
  action5: {
    name: 'Yawarakai-Yosamu Twin Tempest',
    shortLabel: 'TWIN TEMPEST',
    description:
      'Unleashes a double-execution twin-katana convergence slash that vents 14 Heat and cleaves both shield and armor.',
    damage: 86,
    damageType: 'Wave',
    damageFamily: 'Energy',
    heatCost: -14,
    cooldownSec: 5.0,
    tellDurationSec: 0.14,
    actionDurationSec: 0.3,
    range: 72,
  },
};

/**
 * Returns true if the pilot has both Legendary katanas (`leg_yawarakai_te` + `leg_juuchi_yosamu`)
 * equipped across `slot1`/`slot2` or fused via `installedLoreBoundRelics`.
 * Does not mutate `state: OrionState`.
 */
export function hasMasamuneMuramasaTwinSoulEquipped(state?: OrionState): boolean {
  if (!state) return false;
  const eq = state.equipmentSlots;
  const s1 = (eq?.slot1 || state.equippedWeapons?.[0] || '').split('::')[0];
  const s2 = (eq?.slot2 || '').split('::')[0];
  const pairedHands =
    (s1 === 'leg_yawarakai_te' && s2 === 'leg_juuchi_yosamu') ||
    (s1 === 'leg_juuchi_yosamu' && s2 === 'leg_yawarakai_te');
  const fusedRelic = Boolean(
    (s1 === 'leg_yawarakai_te' || s2 === 'leg_yawarakai_te') &&
      (eq?.installedLoreBoundRelics?.[eq.slot1 || ''] === 'leg_juuchi_yosamu' ||
        eq?.installedLoreBoundRelics?.[eq.slot2 || ''] === 'leg_juuchi_yosamu' ||
        eq?.installedLoreBoundRelics?.leg_yawarakai_te === 'leg_juuchi_yosamu')
  );
  return pairedHands || fusedRelic;
}

/**
 * Canonical catalog of all 18 Tier V Grandmaster Capstones (`G-01`..`G-18`, `3G`, `Rule P-03` Max 2).
 */
export const GRANDMASTER_CAPSTONE_LIST: GrandmasterCapstoneDefinition[] = [
  {
    nodeCode: 'G-01',
    featId: 'gm_i33_walpurgis',
    name: 'I.33 Walpurgis Grandmaster',
    pairedSpecialistFeatId: 'sword_buckler_specialist',
    pairedSpecialistCode: 'S-01',
    pairTitle: '01 · Sword & Buckler',
    umbrella: 'Fighter',
    skillId: 'Warrior',
    synergyCategory: 'Melee & CQC',
    gemSockets: [
      { gemId: 'spinel', count: 1 },
      { gemId: 'titanite', count: 1 },
      { gemId: 'hematite', count: 1 },
    ],
    effectSummary:
      'A4 parry grants +25% thrust tempo & 100% guard-piercing A5 riposte.',
    tradeOff: '+12 Reactor Heat on guard-piercing A5 riposte; counts toward Rule P-03 Max 2 Tier V cap.',
    actionUpgrades: {
      action4ParryGrantsThrustTempoMult: 1.25,
      action5DamageMult: 1.2,
      action5GuardPiercing: true,
    },
  },
  {
    nodeCode: 'G-02',
    featId: 'gm_viper_fang',
    name: 'Viper Fang Grandmaster',
    pairedSpecialistFeatId: 'spear_buckler_specialist',
    pairedSpecialistCode: 'S-02',
    pairTitle: '02 · Spear & Buckler',
    umbrella: 'Fighter',
    skillId: 'Guardian',
    synergyCategory: 'Melee & CQC',
    gemSockets: [
      { gemId: 'spinel', count: 1 },
      { gemId: 'titanite', count: 1 },
      { gemId: 'charoite', count: 1 },
    ],
    effectSummary:
      'A4 rim-deflect resets A2 lunge & turns A5 into a 360° disarming wave.',
    tradeOff: '+10 Reactor Heat on 360° disarming wave; counts toward Rule P-03 Max 2 Tier V cap.',
    actionUpgrades: {
      action4DeflectResetsAction2: true,
      action5DamageMult: 1.18,
      action5DisarmingWave360: true,
    },
  },
  {
    nodeCode: 'G-03',
    featId: 'gm_deck_stormer',
    name: 'Deck-Stormer Grandmaster',
    pairedSpecialistFeatId: 'pistol_cutlass_specialist',
    pairedSpecialistCode: 'S-03',
    pairTitle: '03 · Boarder',
    umbrella: 'Rogue',
    skillId: 'Rogue',
    synergyCategory: 'Ballistics & Ordnance',
    gemSockets: [
      { gemId: 'charoite', count: 1 },
      { gemId: 'spinel', count: 1 },
      { gemId: 'carnelian', count: 1 },
    ],
    effectSummary:
      'A2 point-blank shot vents -10 Heat & doubles A5 Gunwale Salvo spread.',
    tradeOff: '+14 Reactor Heat on doubled A5 salvo; counts toward Rule P-03 Max 2 Tier V cap.',
    actionUpgrades: {
      action2HeatVent: 10,
      action5DamageMult: 1.22,
      action5DoubleSpreadOrHits: true,
    },
  },
  {
    nodeCode: 'G-04',
    featId: 'gm_armizare_master',
    name: 'Armizare Master of Defense',
    pairedSpecialistFeatId: 'knightly_bastard_specialist',
    pairedSpecialistCode: 'S-04',
    pairTitle: '04 · Knightly Bastard',
    umbrella: 'Fighter',
    skillId: 'Warrior',
    synergyCategory: 'Melee & CQC',
    gemSockets: [
      { gemId: 'spinel', count: 1 },
      { gemId: 'titanite', count: 1 },
      { gemId: 'moonstone', count: 1 },
    ],
    effectSummary:
      'A4 master-parry chains free A2 pommel daze & radiant A5 Zornhau.',
    tradeOff: '+12 Reactor Heat on radiant A5 Zornhau; counts toward Rule P-03 Max 2 Tier V cap.',
    actionUpgrades: {
      action4ChainsFreeAction2Daze: true,
      action5DamageMult: 1.22,
      action5RadiantWaveRadiusPx: 52,
    },
  },
  {
    nodeCode: 'G-05',
    featId: 'gm_phalangite_lockstep',
    name: 'Phalangite Lockstep Grandmaster',
    pairedSpecialistFeatId: 'phalanx_specialist',
    pairedSpecialistCode: 'S-05',
    pairTitle: '05 · Hoplite Phalanx',
    umbrella: 'Fighter',
    skillId: 'Guardian',
    synergyCategory: 'Frame Plating & Defense',
    gemSockets: [
      { gemId: 'titanite', count: 1 },
      { gemId: 'moonstone', count: 1 },
      { gemId: 'hematite', count: 1 },
    ],
    effectSummary:
      'A4 Othismos block resets A5 Ground-Pin & empowers A2 1.35x shockwave.',
    tradeOff: '+10 Reactor Heat on empowered shockwave; counts toward Rule P-03 Max 2 Tier V cap.',
    actionUpgrades: {
      action2DamageMult: 1.35,
      action4DeflectResetsAction5: true,
      action5DamageMult: 1.15,
    },
  },
  {
    nodeCode: 'G-06',
    featId: 'gm_triarii_testudo',
    name: 'Triarii Testudo Grandmaster',
    pairedSpecialistFeatId: 'legionary_specialist',
    pairedSpecialistCode: 'S-06',
    pairTitle: '06 · Legionary',
    umbrella: 'Fighter',
    skillId: 'Guardian',
    synergyCategory: 'Frame Plating & Defense',
    gemSockets: [
      { gemId: 'titanite', count: 1 },
      { gemId: 'hematite', count: 1 },
      { gemId: 'spinel', count: 1 },
    ],
    effectSummary:
      'A4 Testudo deflects projectiles & adds +15% A5 armor shred.',
    tradeOff: '+8 Reactor Heat on projectile deflection; counts toward Rule P-03 Max 2 Tier V cap.',
    actionUpgrades: {
      action4ReflectsProjectiles: true,
      action5DamageMult: 1.16,
      action5ExtraArmorShredRatio: 0.15,
    },
  },
  {
    nodeCode: 'G-07',
    featId: 'gm_skjaldborg_splitter',
    name: 'Skjaldborg Shield-Splitter',
    pairedSpecialistFeatId: 'viking_raider_specialist',
    pairedSpecialistCode: 'S-07',
    pairTitle: '07 · Viking Raider',
    umbrella: 'Rogue',
    skillId: 'Marauder',
    synergyCategory: 'Melee & CQC',
    gemSockets: [
      { gemId: 'carnelian', count: 1 },
      { gemId: 'titanite', count: 1 },
      { gemId: 'hematite', count: 1 },
    ],
    effectSummary:
      'A2 hook strips -40% Armor DUR & resets A5 Blood-Eagle Split.',
    tradeOff: '+12 Reactor Heat on reset A5 Split; counts toward Rule P-03 Max 2 Tier V cap.',
    actionUpgrades: {
      action2ArmorDurShredRatio: 0.4,
      action2ResetsAction5: true,
      action5DamageMult: 1.2,
    },
  },
  {
    nodeCode: 'G-08',
    featId: 'gm_thracian_rim_shatterer',
    name: 'Thracian Rim-Shatterer',
    pairedSpecialistFeatId: 'kaad_chuek_specialist',
    pairedSpecialistCode: 'S-08',
    pairTitle: '08 · Shield-Breaker',
    umbrella: 'Rogue',
    skillId: 'Marauder',
    synergyCategory: 'Melee & CQC',
    gemSockets: [
      { gemId: 'carnelian', count: 1 },
      { gemId: 'charoite', count: 1 },
      { gemId: 'hematite', count: 1 },
    ],
    effectSummary:
      'A2 hook bypasses guard & primes A5 Rim-Shatter instant guard-break stun.',
    tradeOff: '+12 Reactor Heat on Rim-Shatter stun; counts toward Rule P-03 Max 2 Tier V cap.',
    actionUpgrades: {
      action2BypassGuard: true,
      action5DamageMult: 1.2,
      action5GuardPiercing: true,
      action5GuardBreakStunSec: 1.4,
    },
  },
  {
    nodeCode: 'G-09',
    featId: 'gm_two_heavens',
    name: 'Two-Heavens Grandmaster',
    pairedSpecialistFeatId: 'daisho_specialist',
    pairedSpecialistCode: 'S-09',
    pairTitle: '09 · Daisho',
    umbrella: 'Rogue',
    skillId: 'Warrior',
    synergyCategory: 'Melee & CQC',
    gemSockets: [
      { gemId: 'spinel', count: 1 },
      { gemId: 'charoite', count: 1 },
      { gemId: 'rubellite', count: 1 },
    ],
    effectSummary:
      'A4 Juji-Dome reflects projectiles & doubles A5 Niten Double-Cut hits.',
    tradeOff: '+14 Reactor Heat on doubled Niten Double-Cut; counts toward Rule P-03 Max 2 Tier V cap.',
    actionUpgrades: {
      action4ReflectsProjectiles: true,
      action5DamageMult: 1.25,
      action5DoubleSpreadOrHits: true,
    },
  },
  {
    nodeCode: 'G-10',
    featId: 'gm_tsubame_gaeshi',
    name: 'Tsubame Gaeshi Grandmaster',
    pairedSpecialistFeatId: 'odachi_specialist',
    pairedSpecialistCode: 'S-10',
    pairTitle: '10 · Odachi',
    umbrella: 'Fighter',
    skillId: 'Warrior',
    synergyCategory: 'Melee & CQC',
    gemSockets: [
      { gemId: 'spinel', count: 1 },
      { gemId: 'carnelian', count: 1 },
      { gemId: 'rubellite', count: 1 },
    ],
    effectSummary:
      'A4 Mizu-Nagare vents -14 Heat & turns A5 into a 3-arc vacuum slash.',
    tradeOff: '+16 Reactor Heat on 3-arc vacuum slash; counts toward Rule P-03 Max 2 Tier V cap.',
    actionUpgrades: {
      action4HeatVent: 14,
      action5DamageMult: 1.24,
      action5ThreeArcVacuum: true,
    },
  },
  {
    nodeCode: 'G-11',
    featId: 'gm_doppelsoldner_vortex',
    name: 'Doppelsöldner Vortex Grandmaster',
    pairedSpecialistFeatId: 'zweihander_specialist',
    pairedSpecialistCode: 'S-11',
    pairTitle: '11 · Zweihander',
    umbrella: 'Fighter',
    skillId: 'Marauder',
    synergyCategory: 'Melee & CQC',
    gemSockets: [
      { gemId: 'carnelian', count: 1 },
      { gemId: 'hematite', count: 1 },
      { gemId: 'titanite', count: 1 },
    ],
    effectSummary:
      'A4 whirling guard deflects while moving & grants A5 hyper-armor.',
    tradeOff: '+12 Reactor Heat during whirling vortex; counts toward Rule P-03 Max 2 Tier V cap.',
    actionUpgrades: {
      action4WhirlingMovingGuard: true,
      action5DamageMult: 1.22,
      action5HyperArmor: true,
    },
  },
  {
    nodeCode: 'G-12',
    featId: 'gm_clibanarii_cataphract',
    name: 'Clibanarii Cataphract Grandmaster',
    pairedSpecialistFeatId: 'cataphract_specialist',
    pairedSpecialistCode: 'S-12',
    pairTitle: '12 · Cataphract',
    umbrella: 'Fighter',
    skillId: 'Marauder',
    synergyCategory: 'Melee & CQC',
    gemSockets: [
      { gemId: 'titanite', count: 1 },
      { gemId: 'carnelian', count: 1 },
      { gemId: 'hematite', count: 1 },
    ],
    effectSummary:
      'Max charge μ A2 & A5 pierce lines & trigger grounded knockdowns.',
    tradeOff: '+14 Reactor Heat on full-charge overrun; counts toward Rule P-03 Max 2 Tier V cap.',
    actionUpgrades: {
      action2DamageMult: 1.2,
      action2PierceAndKnockdown: true,
      action5DamageMult: 1.24,
      action5PierceAndKnockdown: true,
    },
  },
  {
    nodeCode: 'G-13',
    featId: 'gm_agincourt_storm_bow',
    name: 'Agincourt Storm-Bow Grandmaster',
    pairedSpecialistFeatId: 'longbow_specialist',
    pairedSpecialistCode: 'S-13',
    pairTitle: '13 · Yeoman Longbow',
    umbrella: 'Rogue',
    skillId: 'Rogue',
    synergyCategory: 'Ballistics & Ordnance',
    gemSockets: [
      { gemId: 'charoite', count: 1 },
      { gemId: 'spinel', count: 1 },
      { gemId: 'rubellite', count: 1 },
    ],
    effectSummary:
      'A4 non-blocking backstep plants -40% slow stake-field & charges A5 1.35x.',
    tradeOff: '+12 Reactor Heat on charged A5 storm volley; counts toward Rule P-03 Max 2 Tier V cap.',
    actionUpgrades: {
      action4StakeFieldSlowRatio: 0.4,
      action5DamageMult: 1.35,
    },
  },
  {
    nodeCode: 'G-14',
    featId: 'gm_parthian_whirlwind',
    name: 'Parthian Whirlwind Grandmaster',
    pairedSpecialistFeatId: 'mounted_archer_specialist',
    pairedSpecialistCode: 'S-14',
    pairTitle: '14 · Mounted Archer',
    umbrella: 'Rogue',
    skillId: 'Rogue',
    synergyCategory: 'Ballistics & Ordnance',
    gemSockets: [
      { gemId: 'charoite', count: 1 },
      { gemId: 'rubellite', count: 1 },
      { gemId: 'kyanite', count: 1 },
    ],
    effectSummary:
      'A4 non-blocking snap-vault resets [B] dash & adds homing A5 arrows.',
    tradeOff: '+12 Reactor Heat on homing volley; counts toward Rule P-03 Max 2 Tier V cap.',
    actionUpgrades: {
      action4ResetsBoostDash: true,
      action5DamageMult: 1.2,
      action5HomingArrows: true,
    },
  },
  {
    nodeCode: 'G-15',
    featId: 'gm_zhuge_repeater',
    name: 'Zhuge Repeater Grandmaster',
    pairedSpecialistFeatId: 'repeating_arbalest_specialist',
    pairedSpecialistCode: 'S-15',
    pairTitle: '15 · Repeating Arbalest',
    umbrella: 'Rogue',
    skillId: 'Rogue',
    synergyCategory: 'Ballistics & Ordnance',
    gemSockets: [
      { gemId: 'charoite', count: 1 },
      { gemId: 'kyanite', count: 1 },
      { gemId: 'spinel', count: 1 },
    ],
    effectSummary:
      'A4 non-blocking backstep reloads +50% mag & links carriers into A5.',
    tradeOff: '+14 Reactor Heat on carrier-linked A5 burst; counts toward Rule P-03 Max 2 Tier V cap.',
    actionUpgrades: {
      action4ReloadMagRatio: 0.5,
      action5DamageMult: 1.2,
      action5LinksCarriers: true,
    },
  },
  {
    nodeCode: 'G-16',
    featId: 'gm_astral_convergence',
    name: 'Astral Convergence Grandmaster',
    pairedSpecialistFeatId: 'manacore_staff_specialist',
    pairedSpecialistCode: 'S-16',
    pairTitle: '16 · Archmage Staff',
    umbrella: 'Scholar',
    skillId: 'Wizard',
    synergyCategory: 'Optics & Support',
    gemSockets: [
      { gemId: 'kyanite', count: 1 },
      { gemId: 'rubellite', count: 1 },
      { gemId: 'moonstone', count: 1 },
    ],
    effectSummary:
      'A4 non-blocking repulsion vents -16 Heat & A5 singularity pulls foes inward.',
    tradeOff: '+16 Reactor Heat on singularity discharge; counts toward Rule P-03 Max 2 Tier V cap.',
    actionUpgrades: {
      action4HeatVent: 16,
      action5DamageMult: 1.25,
      action5SingularityPullPx: 54,
    },
  },
  {
    nodeCode: 'G-17',
    featId: 'gm_sovereign_bombardier',
    name: 'Sovereign Bombardier Grandmaster',
    pairedSpecialistFeatId: 'artillery_battery_specialist',
    pairedSpecialistCode: 'S-17',
    pairTitle: '17 · Siege Battery',
    umbrella: 'Rogue',
    skillId: 'Marauder',
    synergyCategory: 'Ballistics & Ordnance',
    gemSockets: [
      { gemId: 'carnelian', count: 1 },
      { gemId: 'hematite', count: 1 },
      { gemId: 'kyanite', count: 1 },
    ],
    effectSummary:
      'A4 non-blocking blast-backstep applies +25% Optic Paint for A5 barrage.',
    tradeOff: '+16 Reactor Heat on painted A5 fire-mission; counts toward Rule P-03 Max 2 Tier V cap.',
    actionUpgrades: {
      action4AppliesOpticPaintBonus: 0.25,
      action5DamageMult: 1.25,
      action5LinksCarriers: true,
    },
  },
  {
    nodeCode: 'G-18',
    featId: 'gm_hierophant_conduit',
    name: 'Hierophant Conduit Grandmaster',
    pairedSpecialistFeatId: 'scepter_orb_specialist',
    pairedSpecialistCode: 'S-18',
    pairTitle: '18 · Scepter & Spellblade',
    umbrella: 'Scholar',
    skillId: 'Cleric',
    synergyCategory: 'Optics & Support',
    gemSockets: [
      { gemId: 'demantoid', count: 1 },
      { gemId: 'moonstone', count: 1 },
      { gemId: 'kyanite', count: 1 },
    ],
    effectSummary:
      'A4 deflection restores +20 Shield & empowers A5 with a 48px wave.',
    tradeOff: '+12 Reactor Heat on empowered A5 wave; counts toward Rule P-03 Max 2 Tier V cap.',
    actionUpgrades: {
      action4ShieldRestore: 20,
      action5DamageMult: 1.22,
      action5RadiantWaveRadiusPx: 48,
    },
  },
];

/**
 * Lookup dictionary of Grandmaster Capstones (`G-01`..`G-18`) keyed by Grandmaster `featId` and node code (`'G-01'`..`'G-18'`).
 */
export const GRANDMASTER_CAPSTONE_BY_ID: Record<string, GrandmasterCapstoneDefinition> = (() => {
  const map: Record<string, GrandmasterCapstoneDefinition> = {};
  for (const gm of GRANDMASTER_CAPSTONE_LIST) {
    map[gm.featId] = gm;
    map[gm.nodeCode] = gm;
  }
  return map;
})();

/**
 * Lookup dictionary of Grandmaster Capstones keyed by their paired Tier IV Specialist `featId`.
 */
export const GRANDMASTER_BY_SPECIALIST_FEAT_ID: Record<
  string,
  GrandmasterCapstoneDefinition
> = Object.fromEntries(
  GRANDMASTER_CAPSTONE_LIST.map((gm) => [gm.pairedSpecialistFeatId, gm])
);

/**
 * Node-code alias map (`'G-01'`..`'G-18'`, `'S-19'` -> `'twin_soul_codex'`) for `normalizeCanonicalFeatId`.
 */
export const GRANDMASTER_FEAT_ALIAS_MAP: Record<string, string> = (() => {
  const map: Record<string, string> = {
    'S-19': 'twin_soul_codex',
    masamune_muramasa_twin_soul: 'twin_soul_codex',
  };
  for (const gm of GRANDMASTER_CAPSTONE_LIST) {
    map[gm.nodeCode] = gm.featId;
  }
  return map;
})();

/**
 * Converts all 18 Grandmaster Capstones (`G-01`..`G-18`) into `FrameFeatDefinition` entries for `CANONICAL_FRAME_FEAT_CATALOG`.
 */
export const GRANDMASTER_FRAME_FEATS: FrameFeatDefinition[] = GRANDMASTER_CAPSTONE_LIST.map(
  (gm) => {
    const specMeta = SPECIALIST_V220_ALIGNMENT_BY_FEAT_ID[gm.pairedSpecialistFeatId];
    return {
      id: gm.featId,
      nodeCode: gm.nodeCode,
      catalogGroup: 'martial_codices',
      branchLabel: `Historical Martial Codex · ${gm.pairTitle}`,
      v23Id: `gm_${gm.featId}`,
      name: gm.name,
      tier: 'V',
      kind: 'interface',
      rootDomain: 'interface',
      subBranch: '1A_combat_records',
      requiredSkillId: gm.skillId,
      requiredSkillLevel: 1,
      umbrella: gm.umbrella,
      isSpecialistStance: false,
      isGrandmasterCodex: true,
      pairedSpecialistFeatId: gm.pairedSpecialistFeatId,
      prerequisiteFeatId: gm.pairedSpecialistFeatId,
      prerequisiteLabel: `${gm.pairedSpecialistCode} ${specMeta?.specialistFeatName || gm.pairedSpecialistFeatId}`,
      synergyCategory: gm.synergyCategory,
      requiredEquipment: `Requires Active ${gm.pairedSpecialistCode} ${specMeta?.specialistFeatName || 'Specialist Codex'}`,
      gainDescription: gm.effectSummary,
      costDescription: `[${gm.nodeCode}] Tier V Grandmaster Capstone (3G · Rule P-03 Max 2) · Upgrades ${gm.pairedSpecialistCode} Actions A2/A4/A5 · Trade-Off: ${gm.tradeOff}`,
      tradeOffDescription: gm.tradeOff,
      gemSockets: gm.gemSockets,
      unlocksDescription: `Upgrades ${gm.pairedSpecialistCode} (${gm.pairTitle})`,
      modifiers: {
        heatVentMult: 1.08,
        cooldownMult: 0.94,
      },
    };
  }
);

/**
 * Returns the active Tier V Grandmaster Capstone definition (`G-01`..`G-18`) if the pilot currently
 * has an active Tier IV Specialist Codex AND its paired Grandmaster Capstone socketed.
 * Does not mutate `state: OrionState`.
 */
export function evaluateActiveGrandmasterCapstone(
  state: OrionState | undefined,
  activeSpecialistFeatId: string | null | undefined
): GrandmasterCapstoneDefinition | null {
  if (!state || !activeSpecialistFeatId) return null;
  const gm = GRANDMASTER_BY_SPECIALIST_FEAT_ID[activeSpecialistFeatId];
  if (!gm) return null;
  const equipped = state.equippedFeats || [];
  const hasGm = equipped.includes(gm.featId) || equipped.includes(gm.nodeCode);
  return hasGm ? gm : null;
}

/**
 * Returns an upgraded `SpecialistStanceActionOverride` when a paired Tier V Grandmaster Capstone (`G-01`..`G-18`)
 * is active on top of the current Specialist Stance (`S-01`..`S-18`).
 * Pure function; does not mutate `baseOverride`.
 */
export function applyGrandmasterActionUpgrade(
  actionNumber: 2 | 4 | 5,
  baseOverride: SpecialistStanceActionOverride,
  grandmaster: GrandmasterCapstoneDefinition | null
): SpecialistStanceActionOverride {
  if (!grandmaster) return baseOverride;
  const up = grandmaster.actionUpgrades;

  if (actionNumber === 2) {
    const mult = up.action2DamageMult ?? 1.0;
    const heatCost = up.action2HeatVent
      ? Math.min(baseOverride.heatCost, -up.action2HeatVent)
      : baseOverride.heatCost;
    return {
      ...baseOverride,
      name: `${baseOverride.name} [${grandmaster.nodeCode}]`,
      damage: Math.round(baseOverride.damage * mult),
      heatCost,
      description: `${baseOverride.description} (${grandmaster.nodeCode}: ${grandmaster.effectSummary})`,
    };
  }

  if (actionNumber === 4) {
    const heatCost = up.action4HeatVent
      ? Math.min(baseOverride.heatCost, -up.action4HeatVent)
      : baseOverride.heatCost;
    return {
      ...baseOverride,
      name: `${baseOverride.name} [${grandmaster.nodeCode}]`,
      heatCost,
      description: `${baseOverride.description} (${grandmaster.nodeCode}: ${grandmaster.effectSummary})`,
    };
  }

  // Action 5
  const mult = up.action5DamageMult ?? 1.0;
  const rangeBonus = up.action5RadiantWaveRadiusPx ? Math.max(baseOverride.range, up.action5RadiantWaveRadiusPx) : baseOverride.range;
  return {
    ...baseOverride,
    name: `${baseOverride.name} [${grandmaster.nodeCode}]`,
    damage: Math.round(baseOverride.damage * mult),
    range: rangeBonus,
    description: `${baseOverride.description} (${grandmaster.nodeCode}: ${grandmaster.effectSummary})`,
  };
}
