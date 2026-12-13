/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// [ORION-ANCHOR: PROG-SPECIALIST-STANCES]
/**
 * Bucket B — Martial Codices & Stances Module (`Project Orion — Master Feats & Martial Codices Reference.md` §4 & §5).
 *
 * Implements the 18 Standalone Historical Martial Codices (`S-01`..`S-18`) distributed across Tiers `II` (`12`) and `III` (`6`)
 * plus the Bespoke Legendary Override (`S-19 Balmung Over-Drive Codex`), along with `Rule P-10` (Action 4 `[Y]` Defensive Mode
 * Exclusivity & Precedence Hierarchy) and `Rule P-12` (Single Active Stance Rule).
 */

import {
  Action4DefensiveMode,
  ActionDefinition,
  ConstellationUmbrellaId,
  DamageFamily,
  DamageType,
  FeatSynergyCategory,
  FeatTier,
  FrameFeatDefinition,
  GemId,
  LoadBracket,
  OrionState,
  PilotSkillId,
  WeaponCategory,
  WeaponDefinition,
} from '../../types';
import { parseEquipmentInstanceId } from '../equipment/mod_naming';
import {
  getWeaponDefinition,
  isTwoHandWeapon,
  resolveWeaponFunctionalType,
} from '../equipment/weapons';
import {
  applyGrandmasterActionUpgrade,
  evaluateActiveGrandmasterCapstone,
  type GrandmasterCapstoneDefinition,
  GRANDMASTER_FEAT_ALIAS_MAP,
  hasMasamuneMuramasaTwinSoulEquipped,
  SPECIALIST_CODEX_V220_ALIGNMENTS,
  SPECIALIST_V220_ALIGNMENT_BY_FEAT_ID,
  TWIN_SOUL_CODEX_STANCE,
  V220_ADDITIONAL_SPECIALIST_STANCES,
} from './grandmasterCodices';

/**
 * Action override specification for a Specialist Stance slot (`action2`, `action4`, or `action5`).
 */
export interface SpecialistStanceActionOverride {
  name: string;
  shortLabel: string;
  description: string;
  damage: number;
  damageType: DamageType;
  damageFamily: DamageFamily;
  heatCost: number;
  cooldownSec: number;
  tellDurationSec: number;
  actionDurationSec: number;
  range: number;
  isBlock?: boolean;
  isChargeable?: boolean;
  maxChargeSec?: number;
  ammoCount?: number;
}

/**
 * Passive combat, armor-layer, inertia, and movement modifiers granted while a Specialist Stance is active.
 */
export interface SpecialistStancePassiveModifiers {
  /** Multiplicative stance damage bonus (`1.0` = neutral) */
  damageMult: number;
  /** Additional Armor Threshold (`THR`) bypass ratio (`0.0` to `0.55`) */
  armorThresholdBypassRatio: number;
  /** Flat extra Armor Durability (`DUR`) shred on hit */
  extraArmorDentOnHit: number;
  /** Fraction of damage that bypasses active Shields directly to Armor/Frame (`0.0` to `0.60`) */
  shieldBypassRatio: number;
  /** Bonus seconds added to the `0.34s` Perfect Block window */
  perfectBlockWindowBonusSec: number;
  /** Flat Inertia Stability (`S`) bonus while in stance */
  stabilityBonusFlat: number;
  /** Multiplier applied to forward momentum fraction (`μ`) for charge/anti-charge physics */
  chargeMuMultiplier: number;
  /** Minimum movement commitment speed floor (`0.0` to `1.0`) while attacking or winding up */
  attackMoveSpeedFloor: number;
  /** Minimum movement commitment speed floor (`0.0` to `1.0`) while holding Block/Guard */
  guardMoveSpeedFloor: number;
  /** Ranged reload duration multiplier (`1.0` = standard, `< 1.0` = faster reload) */
  reloadDurationMult: number;
  /** Flat reactor heat vented when triggering Action 5 */
  heatVentOnAction5: number;
}

/**
 * Complete definition of a Bucket B Martial Codex Stance (`S-01`..`S-19`).
 */
export interface SpecialistStanceDefinition {
  /** Canonical v2.0 Node Code (`'S-01'`..`'S-19'`) */
  nodeCode: string;
  /** Sub-branch cluster label inside Bucket B (`'Blades — Dual & Two-Handed'`, etc.) */
  branchLabel: string;
  /** Feat ID in `CANONICAL_FRAME_FEAT_CATALOG` (e.g. `'daisho_specialist'`) */
  featId: string;
  /** Display name of the Feat (e.g. `'Daisho Reverse-Grip'`) */
  featName: string;
  /** Unique Stance ID (e.g. `'stance_daisho'`) */
  stanceId: string;
  /** Display name of the unlocked Stance (e.g. `'Niten Ichi-Ryu Stance'`) */
  stanceName: string;
  /** Short HUD / Loadout tag (e.g. `'DAISHO [NITEN]'`) */
  shortTag: string;
  /** Macro-hemisphere umbrella (`'Fighter' | 'Scholar' | 'Rogue'`) */
  umbrella: ConstellationUmbrellaId;
  /** Primary Frame Class constellation sector (`Guardian`, `Warrior`, `Rogue`, `Marauder`, `Cleric`, `Wizard`) */
  skillId: PilotSkillId;
  /** Feat Tier ring (`'I'`, `'II'`, `'III'`, `'IV'`, or `'V'`) */
  tier: FeatTier;
  /** Synergy filter category */
  synergyCategory: FeatSynergyCategory;
  /** Gemstone socket requirements (empty for `S-19 Balmung Over-Drive Codex`) */
  gemSockets: Array<{ gemId: GemId; count: number }>;
  /** True for `S-19 Balmung Over-Drive Codex` (bespoke intrinsic Legendary weapon override) */
  isBespokeOverride?: boolean;
  /** Optional explicit weapon base ID required (`'leg_balmung'` for `S-19`) */
  requiredWeaponBaseId?: string;
  /** Human-readable equipment & load requirement summary */
  requiredEquipmentLabel: string;
  /** Concise doctrine summary for Feat and Loadout inspectors */
  doctrineSummary: string;
  /** Allowed Main Hand (`slot1`) functional weapon types (empty = any matching `mainCategories`) */
  mainFunctionalTypes: string[];
  /** Optional allowed Main Hand (`slot1`) broad categories */
  mainCategories?: WeaponCategory[];
  /** Whether Main Hand must be wielded in 2H grip with no off-hand weapon required */
  requiresTwoHandMainOnly?: boolean;
  /** Whether Main Hand can be either 1H or 2H (with optional off-hand) */
  allowsSingleOrTwoHandMain?: boolean;
  /** Allowed Side Hand (`slot2`) or Aux Back (`slot3`) functional weapon types */
  offhandFunctionalTypes: string[];
  /** Optional allowed Side Hand / Aux Back broad categories */
  offhandCategories?: WeaponCategory[];
  /** Whether a qualifying Carrier in `slot3` (`Aux Back`) also satisfies the offhand pairing requirement */
  allowAuxSlot3Match?: boolean;
  /** Allowed Load Brackets (`'light'`, `'medium'`, `'heavy'`) */
  allowedLoadBrackets: LoadBracket[];
  /** Passive combat, armor, inertia, and glide modifiers while stance is active */
  passiveModifiers: SpecialistStancePassiveModifiers;
  /** Action 2 (`weapon_skill_1`) override */
  action2: SpecialistStanceActionOverride;
  /** Action 4 (`weapon_slot2_skill4` / `weapon_skill_3`) override */
  action4: SpecialistStanceActionOverride;
  /** Action 5 (`weapon_slot2_skill5` / `weapon_skill_4`) override */
  action5: SpecialistStanceActionOverride;
}

/**
 * Live evaluation result for the pilot's currently active Specialist Stance.
 */
export interface ActiveSpecialistStanceEvaluation {
  /** True when a socketed Specialist Feat's weapon pairing and load bracket conditions are met AND mode is `'auto'` */
  active: boolean;
  /** True when a socketed Specialist Feat's weapon pairing and load bracket conditions are met (even if toggled to `'base'`) */
  available: boolean;
  /** Current stance override mode (`'auto'` = Active Doctrine, `'base'` = Base Moveset) */
  mode: 'auto' | 'base';
  /** Matched Specialist Stance definition, if any socketed Specialist Feat is equipped */
  stance: SpecialistStanceDefinition | null;
  /** Paired Tier V Grandmaster Capstone (`G-01`..`G-18`) active on top of `stance`, if socketed */
  activeGrandmaster?: GrandmasterCapstoneDefinition | null;
  /** Human-readable status or lock reason */
  statusReason: string;
  /** Resolved passive modifiers (neutral `1.0` / `0` values when inactive) */
  passiveModifiers: SpecialistStancePassiveModifiers;
}

/**
 * Neutral passive modifiers returned when no Specialist Stance is active.
 */
export const NEUTRAL_SPECIALIST_PASSIVE_MODIFIERS: SpecialistStancePassiveModifiers = {
  damageMult: 1.0,
  armorThresholdBypassRatio: 0,
  extraArmorDentOnHit: 0,
  shieldBypassRatio: 0,
  perfectBlockWindowBonusSec: 0,
  stabilityBonusFlat: 0,
  chargeMuMultiplier: 1.0,
  attackMoveSpeedFloor: 0,
  guardMoveSpeedFloor: 0,
  reloadDurationMult: 1.0,
  heatVentOnAction5: 0,
};

/**
 * Raw legacy specialist stance templates before `v2.2.0` 18-pair alignment.
 */
const LEGACY_RAW_SPECIALIST_STANCES: SpecialistStanceDefinition[] = [
  // ═══════════════════════════════════════════════════════════════════════════
  // 4.1 BLADES — DUAL & TWO-HANDED (S-01 .. S-05)
  // ═══════════════════════════════════════════════════════════════════════════

  // S-01: Daisho Reverse-Grip (Tier II · Rogue/Warrior)
  {
    nodeCode: 'S-01',
    branchLabel: 'Blades — Dual & Two-Handed',
    featId: 'daisho_specialist',
    featName: 'Daisho Reverse-Grip',
    stanceId: 'stance_daisho',
    stanceName: 'Niten Ichi-Ryu Reverse-Grip Stance',
    shortTag: 'S-01 DAISHO [NITEN]',
    umbrella: 'Rogue',
    skillId: 'Warrior',
    tier: 'II',
    synergyCategory: 'Melee & CQC',
    gemSockets: [{ gemId: 'spinel', count: 1 }],
    requiredEquipmentLabel:
      'Main: Katana, Wakizashi · Off-Hand: Wakizashi, Katana, Cinquedea',
    doctrineSummary:
      '+18% attack tempo, +0.10s Parry window, and +35% flank/backstab damage (-20% melee reach; locks Action 4 to Mode B Parry).',
    mainFunctionalTypes: ['Katana', 'Wakizashi'],
    offhandFunctionalTypes: ['Wakizashi', 'Katana', 'Cinquedea'],
    allowedLoadBrackets: ['light', 'medium', 'heavy'],
    passiveModifiers: {
      damageMult: 1.18,
      armorThresholdBypassRatio: 0.35,
      extraArmorDentOnHit: 3,
      shieldBypassRatio: 0.25,
      perfectBlockWindowBonusSec: 0.1,
      stabilityBonusFlat: 8,
      chargeMuMultiplier: 1.16,
      attackMoveSpeedFloor: 0.68,
      guardMoveSpeedFloor: 0.9,
      reloadDurationMult: 1.0,
      heatVentOnAction5: 10,
    },
    action2: {
      name: 'Twin-Stream Scissor Cut',
      shortLabel: 'TWIN SCISSOR',
      description:
        'Synchronized Katana + Wakizashi cross-slash that hits twice and shreds 35% of Armor Threshold.',
      damage: 44,
      damageType: 'Pierce',
      damageFamily: 'Kinetic',
      heatCost: 9,
      cooldownSec: 3.1,
      tellDurationSec: 0.13,
      actionDurationSec: 0.26,
      range: 42,
    },
    action4: {
      name: 'Juji-Dome Cross-Bind Parry',
      shortLabel: 'JUJI-DOME PARRY',
      description:
        'Traps incoming strikes in the crossed V-bind of both blades (+0.10s Parry window), venting 10 Heat and staggering the attacker.',
      damage: 20,
      damageType: 'Pierce',
      damageFamily: 'Kinetic',
      heatCost: 4,
      cooldownSec: 0,
      tellDurationSec: 0.05,
      actionDurationSec: 0.34,
      range: 24,
      isBlock: true,
    },
    action5: {
      name: 'Iai Flowing Flash Decapitation',
      shortLabel: 'IAI FLASH',
      description:
        'Blinding draw-step dash through the target with both blades while venting 10 Reactor Heat.',
      damage: 58,
      damageType: 'Pierce',
      damageFamily: 'Kinetic',
      heatCost: 13,
      cooldownSec: 5.0,
      tellDurationSec: 0.14,
      actionDurationSec: 0.28,
      range: 52,
    },
  },

  // S-02: Zweihander Half-Swording (Tier II · Fighter/Warrior)
  {
    nodeCode: 'S-02',
    branchLabel: 'Blades — Dual & Two-Handed',
    featId: 'zweihander_specialist',
    featName: 'Zweihander Half-Swording',
    stanceId: 'stance_zweihander_montante',
    stanceName: 'Half-Swording & Mordhau Stance',
    shortTag: 'S-02 HALF-SWORD',
    umbrella: 'Fighter',
    skillId: 'Warrior',
    tier: 'II',
    synergyCategory: 'Melee & CQC',
    gemSockets: [{ gemId: 'titanite', count: 1 }],
    requiredEquipmentLabel:
      '2H Main: Zweihander, Flamberge, Executioner Sword, Bastard Sword',
    doctrineSummary:
      'Unlocks Mordhau / Half-Swording: converts Action 2 to an Armor-Piercing Pommel/Point Thrust (+35% THR pierce, -25% cleave arc).',
    mainFunctionalTypes: ['Zweihander', 'Flamberge', 'Executioner Sword', 'Bastard Sword'],
    requiresTwoHandMainOnly: true,
    offhandFunctionalTypes: [],
    allowedLoadBrackets: ['light', 'medium', 'heavy'],
    passiveModifiers: {
      damageMult: 1.22,
      armorThresholdBypassRatio: 0.35,
      extraArmorDentOnHit: 7,
      shieldBypassRatio: 0.18,
      perfectBlockWindowBonusSec: 0.06,
      stabilityBonusFlat: 24,
      chargeMuMultiplier: 1.22,
      attackMoveSpeedFloor: 0.56,
      guardMoveSpeedFloor: 0.78,
      reloadDurationMult: 1.0,
      heatVentOnAction5: 10,
    },
    action2: {
      name: 'Mordhau Armor-Piercing Point Thrust',
      shortLabel: 'MORDHAU THRUST',
      description:
        'Grips the ricasso in half-sword posture to drive an armor-piercing point/pommel strike (+35% THR bypass).',
      damage: 54,
      damageType: 'Pierce',
      damageFamily: 'Kinetic',
      heatCost: 11,
      cooldownSec: 3.4,
      tellDurationSec: 0.16,
      actionDurationSec: 0.3,
      range: 56,
    },
    action4: {
      name: 'Parierhaken Cross-Lug Deflection',
      shortLabel: 'LUG PARRY',
      description:
        'Catches incoming blades on the secondary parrying lugs (+0.06s window) and binds the opponent.',
      damage: 24,
      damageType: 'Impact',
      damageFamily: 'Kinetic',
      heatCost: 6,
      cooldownSec: 0,
      tellDurationSec: 0.07,
      actionDurationSec: 0.36,
      range: 32,
      isBlock: true,
    },
    action5: {
      name: 'Gassenhauer Alley-Clearing Cyclone',
      shortLabel: 'GASSENHAUER',
      description:
        'Unstoppable hyper-armor figure-eight greatsword cyclone that shatters surrounding shields and pike shafts.',
      damage: 68,
      damageType: 'Pierce',
      damageFamily: 'Kinetic',
      heatCost: 16,
      cooldownSec: 5.6,
      tellDurationSec: 0.2,
      actionDurationSec: 0.36,
      range: 62,
    },
  },

  // S-03: Odachi Draw-Cut (Tier III · Fighter/Warrior)
  {
    nodeCode: 'S-03',
    branchLabel: 'Blades — Dual & Two-Handed',
    featId: 'odachi_specialist',
    featName: 'Odachi Draw-Cut',
    stanceId: 'stance_odachi',
    stanceName: 'Battojutsu Great-Blade Stance',
    shortTag: 'S-03 ODACHI [BATTO]',
    umbrella: 'Fighter',
    skillId: 'Warrior',
    tier: 'III',
    synergyCategory: 'Melee & CQC',
    gemSockets: [
      { gemId: 'spinel', count: 1 },
      { gemId: 'titanite', count: 1 },
    ],
    requiredEquipmentLabel: '2H Main: Odachi, Dadao, Falx, Katana',
    doctrineSummary:
      'Step 1 & Charge Slash gain +35% lunge reach and +40% BCU if executed after 0.6s without attacking (+20% recovery on whiff).',
    mainFunctionalTypes: ['Odachi', 'Dadao', 'Falx', 'Katana'],
    requiresTwoHandMainOnly: true,
    offhandFunctionalTypes: [],
    allowedLoadBrackets: ['light', 'medium', 'heavy'],
    passiveModifiers: {
      damageMult: 1.24,
      armorThresholdBypassRatio: 0.38,
      extraArmorDentOnHit: 5,
      shieldBypassRatio: 0.28,
      perfectBlockWindowBonusSec: 0.06,
      stabilityBonusFlat: 16,
      chargeMuMultiplier: 1.35,
      attackMoveSpeedFloor: 0.62,
      guardMoveSpeedFloor: 0.82,
      reloadDurationMult: 1.0,
      heatVentOnAction5: 10,
    },
    action2: {
      name: 'Kesagiri Great Diagonal Draw-Cut',
      shortLabel: 'KESAGIRI DRAW',
      description:
        'Sweeping 2H Odachi draw-cut (+35% lunge reach, +40% BCU after 0.6s sheath poise) that cleaves targets across a 64px arc.',
      damage: 54,
      damageType: 'Pierce',
      damageFamily: 'Kinetic',
      heatCost: 11,
      cooldownSec: 3.5,
      tellDurationSec: 0.16,
      actionDurationSec: 0.28,
      range: 64,
    },
    action4: {
      name: 'Mune-Uchi Ridge Deflection',
      shortLabel: 'RIDGE PARRY',
      description:
        'Redirects heavy strikes off the thick spine of the Odachi (+0.06s Parry window) and steps into draw distance.',
      damage: 20,
      damageType: 'Impact',
      damageFamily: 'Kinetic',
      heatCost: 5,
      cooldownSec: 0,
      tellDurationSec: 0.06,
      actionDurationSec: 0.34,
      range: 30,
      isBlock: true,
    },
    action5: {
      name: 'Tsubame-Gaeshi Swallow Reversal',
      shortLabel: 'SWALLOW CUT',
      description:
        'Descending overhead cleave followed by an instantaneous upward tailwind snap-cut that ignores 38% Armor Threshold.',
      damage: 68,
      damageType: 'Pierce',
      damageFamily: 'Kinetic',
      heatCost: 16,
      cooldownSec: 5.5,
      tellDurationSec: 0.18,
      actionDurationSec: 0.34,
      range: 66,
    },
  },

  // S-04: Landsknecht Doppelsöldner (Tier III · Fighter/Marauder)
  {
    nodeCode: 'S-04',
    branchLabel: 'Blades — Dual & Two-Handed',
    featId: 'landsknecht_doppelsoldner_specialist',
    featName: 'Landsknecht Doppelsöldner',
    stanceId: 'stance_landsknecht_doppelsoldner',
    stanceName: 'Doppelsöldner Sweeping Montante Stance',
    shortTag: 'S-04 DOPPELSÖLDNER',
    umbrella: 'Fighter',
    skillId: 'Marauder',
    tier: 'III',
    synergyCategory: 'Melee & CQC',
    gemSockets: [
      { gemId: 'carnelian', count: 1 },
      { gemId: 'titanite', count: 1 },
    ],
    requiredEquipmentLabel:
      '2H Main: Zweihander, Flamberge, Executioner Sword, Bastard Sword',
    doctrineSummary:
      'Continuous figure-eight swings grant Hyper-Armor during active frames and +30% cleave width (+3 Heat per swing).',
    mainFunctionalTypes: ['Zweihander', 'Flamberge', 'Executioner Sword', 'Bastard Sword'],
    requiresTwoHandMainOnly: true,
    offhandFunctionalTypes: [],
    allowedLoadBrackets: ['light', 'medium', 'heavy'],
    passiveModifiers: {
      damageMult: 1.24,
      armorThresholdBypassRatio: 0.25,
      extraArmorDentOnHit: 8,
      shieldBypassRatio: 0.2,
      perfectBlockWindowBonusSec: 0.06,
      stabilityBonusFlat: 28,
      chargeMuMultiplier: 1.25,
      attackMoveSpeedFloor: 0.58,
      guardMoveSpeedFloor: 0.8,
      reloadDurationMult: 1.0,
      heatVentOnAction5: 8,
    },
    action2: {
      name: 'Montante Figure-Eight Pike-Clear',
      shortLabel: 'PIKE-CLEAR',
      description:
        'Continuous figure-eight greatsword sweep with active Hyper-Armor and +30% cleave width (+3 Heat).',
      damage: 56,
      damageType: 'Pierce',
      damageFamily: 'Kinetic',
      heatCost: 14,
      cooldownSec: 3.5,
      tellDurationSec: 0.16,
      actionDurationSec: 0.32,
      range: 62,
    },
    action4: {
      name: 'Ricasso Half-Sword Ward',
      shortLabel: 'RICASSO WARD',
      description:
        'Braces the greatsword ricasso with Hyper-Armor poise to absorb frontal charges and counter-shove.',
      damage: 24,
      damageType: 'Impact',
      damageFamily: 'Kinetic',
      heatCost: 6,
      cooldownSec: 0,
      tellDurationSec: 0.06,
      actionDurationSec: 0.36,
      range: 34,
      isBlock: true,
    },
    action5: {
      name: 'Verlorene Haufen Breach Whirlwind',
      shortLabel: 'BREACH WHIRL',
      description:
        'Full-momentum Doppelsöldner breach rotation that cleaves through pike walls with unbreakable Hyper-Armor.',
      damage: 72,
      damageType: 'Pierce',
      damageFamily: 'Kinetic',
      heatCost: 18,
      cooldownSec: 5.6,
      tellDurationSec: 0.2,
      actionDurationSec: 0.36,
      range: 66,
    },
  },

  // S-05: Knightly Bastard-Sword (Tier II · Fighter/Guardian)
  {
    nodeCode: 'S-05',
    branchLabel: 'Blades — Dual & Two-Handed',
    featId: 'knightly_bastard_specialist',
    featName: 'Knightly Bastard-Sword',
    stanceId: 'stance_knightly_bastard',
    stanceName: 'Chivalric Armizare Stance',
    shortTag: 'S-05 ARMIZARE [KNIGHT]',
    umbrella: 'Fighter',
    skillId: 'Guardian',
    tier: 'II',
    synergyCategory: 'Melee & CQC',
    gemSockets: [{ gemId: 'titanite', count: 1 }],
    requiredEquipmentLabel:
      'Main (1H/2H): Bastard Sword, Arming Sword, Spatha, Zweihander, Flamberge · Off-Hand (if 1H): Heater, Norman, Scutum, Tower, Buckler',
    doctrineSummary:
      'Versatile Mastery: 1H+Shield grants +15% Guard Mitigation; 2H Grip grants +20% Finisher BCU & Pommel Strike Stagger (-10% swap speed).',
    mainFunctionalTypes: ['Bastard Sword', 'Arming Sword', 'Spatha', 'Zweihander', 'Flamberge'],
    allowsSingleOrTwoHandMain: true,
    offhandFunctionalTypes: ['Heater', 'Norman', 'Scutum', 'Tower', 'Buckler'],
    allowedLoadBrackets: ['light', 'medium', 'heavy'],
    passiveModifiers: {
      damageMult: 1.2,
      armorThresholdBypassRatio: 0.32,
      extraArmorDentOnHit: 5,
      shieldBypassRatio: 0.15,
      perfectBlockWindowBonusSec: 0.07,
      stabilityBonusFlat: 18,
      chargeMuMultiplier: 1.2,
      attackMoveSpeedFloor: 0.56,
      guardMoveSpeedFloor: 0.85,
      reloadDurationMult: 1.0,
      heatVentOnAction5: 8,
    },
    action2: {
      name: 'Posta di Donna Pommel-Crush & Cut',
      shortLabel: 'POMMEL & CUT',
      description:
        'High-guard longsword cleave followed by an armored pommel bash that staggers and dents 5 Armor DUR.',
      damage: 46,
      damageType: 'Pierce',
      damageFamily: 'Kinetic',
      heatCost: 10,
      cooldownSec: 3.3,
      tellDurationSec: 0.15,
      actionDurationSec: 0.28,
      range: 46,
    },
    action4: {
      name: 'Half-Sword Ricasso Leverage Bind',
      shortLabel: 'HALF-SWORD BIND',
      description:
        'Grips the mid-blade in gauntleted half-sword posture (+0.07s Perfect Block window; +15% Guard Mitigation with Shield) to lever aside heavy strikes.',
      damage: 22,
      damageType: 'Impact',
      damageFamily: 'Kinetic',
      heatCost: 6,
      cooldownSec: 0,
      tellDurationSec: 0.06,
      actionDurationSec: 0.36,
      range: 26,
      isBlock: true,
    },
    action5: {
      name: 'Mordhau Murder-Stroke Execution',
      shortLabel: 'MORDHAU CRUSH',
      description:
        'Inverts the bastard sword to drive the crossguard like a warhammer into plate seams (+20% Finisher BCU & Pommel Stagger).',
      damage: 62,
      damageType: 'Impact',
      damageFamily: 'Kinetic',
      heatCost: 15,
      cooldownSec: 5.4,
      tellDurationSec: 0.18,
      actionDurationSec: 0.32,
      range: 48,
    },
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 4.2 POLEARMS, AXES & BLUNT (S-06 .. S-10)
  // ═══════════════════════════════════════════════════════════════════════════

  // S-06: Hoplite Phalanx (Tier II · Fighter/Guardian)
  {
    nodeCode: 'S-06',
    branchLabel: 'Polearms, Axes & Blunt',
    featId: 'phalanx_specialist',
    featName: 'Hoplite Phalanx',
    stanceId: 'stance_phalanx',
    stanceName: 'Hoplite Phalanx Lock-Step Stance',
    shortTag: 'S-06 HOPLITE [PHALANX]',
    umbrella: 'Fighter',
    skillId: 'Guardian',
    tier: 'II',
    synergyCategory: 'Frame Plating & Defense',
    gemSockets: [{ gemId: 'demantoid', count: 1 }],
    requiredEquipmentLabel:
      'Main: Short Spear, Winged Spear, Broad Spear, Partisan, Spetum, Pike, Boar Spear, Lance · Off-Hand (Slot 2): Buckler, Heater, Norman, Scutum, Tower, Aegis',
    doctrineSummary:
      'Allows Action 1 Spear Thrusts while holding Block (Mode A) at 60% movement speed (+25% Heat generation while guarded).',
    mainFunctionalTypes: [
      'Short Spear',
      'Winged Spear',
      'Broad Spear',
      'Partisan',
      'Spetum',
      'Pike',
      'Boar Spear',
      'Lance',
    ],
    allowsSingleOrTwoHandMain: true,
    offhandFunctionalTypes: ['Buckler', 'Heater', 'Norman', 'Scutum', 'Tower', 'Aegis'],
    allowedLoadBrackets: ['light', 'medium', 'heavy'],
    passiveModifiers: {
      damageMult: 1.22,
      armorThresholdBypassRatio: 0.35,
      extraArmorDentOnHit: 6,
      shieldBypassRatio: 0.18,
      perfectBlockWindowBonusSec: 0.09,
      stabilityBonusFlat: 26,
      chargeMuMultiplier: 1.45,
      attackMoveSpeedFloor: 0.6,
      guardMoveSpeedFloor: 0.78,
      reloadDurationMult: 1.0,
      heatVentOnAction5: 10,
    },
    action2: {
      name: 'Dory Overhand Phalanx Thrust',
      shortLabel: 'PHALANX THRUST',
      description:
        'Locked-shield spear thrust executable while holding Mode A Block at 60% stride speed (+35% THR bypass).',
      damage: 50,
      damageType: 'Pierce',
      damageFamily: 'Kinetic',
      heatCost: 11,
      cooldownSec: 3.4,
      tellDurationSec: 0.16,
      actionDurationSec: 0.28,
      range: 64,
    },
    action4: {
      name: 'Othismos Shield-Wall Brace',
      shortLabel: 'OTHISMOS WALL',
      description:
        'Interlocks the shield rim (+0.09s Perfect Block window, +26 Stability) to repel enemy charges while thrusting.',
      damage: 24,
      damageType: 'Impact',
      damageFamily: 'Kinetic',
      heatCost: 6,
      cooldownSec: 0,
      tellDurationSec: 0.06,
      actionDurationSec: 0.4,
      range: 34,
      isBlock: true,
    },
    action5: {
      name: 'Sarissa Counter-Charge Impale',
      shortLabel: 'COUNTER IMPALE',
      description:
        'Grounds the butt-spike to convert incoming enemy velocity into 1.45x counter-charge Pierce trauma.',
      damage: 66,
      damageType: 'Pierce',
      damageFamily: 'Kinetic',
      heatCost: 15,
      cooldownSec: 5.5,
      tellDurationSec: 0.18,
      actionDurationSec: 0.32,
      range: 68,
    },
  },

  // S-07: Halberdier / Naginata Hook-Sweep (Tier III · Fighter/Warrior)
  {
    nodeCode: 'S-07',
    branchLabel: 'Polearms, Axes & Blunt',
    featId: 'halberdier_naginata_specialist',
    featName: 'Halberdier / Naginata Hook-Sweep',
    stanceId: 'stance_halberdier_naginata',
    stanceName: 'Pollaxe & Naginata Hook-Sweep Stance',
    shortTag: 'S-07 HOOK-SWEEP',
    umbrella: 'Fighter',
    skillId: 'Warrior',
    tier: 'III',
    synergyCategory: 'Melee & CQC',
    gemSockets: [
      { gemId: 'titanite', count: 1 },
      { gemId: 'hematite', count: 1 },
    ],
    requiredEquipmentLabel:
      '2H Main: Partisan, Spetum, Pike, Broad Spear, Winged Spear, Boar Spear, Falx, Dadao, Labrys',
    doctrineSummary:
      'Finisher pulls target 1.5m inward, strips 100% directional momentum (μ = 0), and deals +25% DUR Shred (-10% thrust speed).',
    mainFunctionalTypes: [
      'Partisan',
      'Spetum',
      'Pike',
      'Broad Spear',
      'Winged Spear',
      'Boar Spear',
      'Falx',
      'Dadao',
      'Labrys',
    ],
    requiresTwoHandMainOnly: true,
    offhandFunctionalTypes: [],
    allowedLoadBrackets: ['light', 'medium', 'heavy'],
    passiveModifiers: {
      damageMult: 1.22,
      armorThresholdBypassRatio: 0.32,
      extraArmorDentOnHit: 8,
      shieldBypassRatio: 0.2,
      perfectBlockWindowBonusSec: 0.07,
      stabilityBonusFlat: 22,
      chargeMuMultiplier: 1.3,
      attackMoveSpeedFloor: 0.56,
      guardMoveSpeedFloor: 0.78,
      reloadDurationMult: 1.0,
      heatVentOnAction5: 10,
    },
    action2: {
      name: 'Naginata Revolving Wheel Sweep',
      shortLabel: 'WHEEL SWEEP',
      description:
        'Wide pole-blade arc that catches flanking targets and shreds +25% Armor Durability.',
      damage: 50,
      damageType: 'Pierce',
      damageFamily: 'Kinetic',
      heatCost: 11,
      cooldownSec: 3.4,
      tellDurationSec: 0.16,
      actionDurationSec: 0.28,
      range: 60,
    },
    action4: {
      name: 'Langet Shaft-Bind Deflection',
      shortLabel: 'SHAFT BIND',
      description:
        'Reinforced steel langets catch and ground incoming blows (+0.07s window) while setting up the beak hook.',
      damage: 22,
      damageType: 'Impact',
      damageFamily: 'Kinetic',
      heatCost: 6,
      cooldownSec: 0,
      tellDurationSec: 0.06,
      actionDurationSec: 0.36,
      range: 32,
      isBlock: true,
    },
    action5: {
      name: 'Halberd Beak Hook-Pull & Spike Crush',
      shortLabel: 'BEAK HOOK-PULL',
      description:
        'Hooks the target 1.5m inward, strips 100% directional momentum (μ = 0), and drives the top spike for +25% DUR Shred.',
      damage: 66,
      damageType: 'Pierce',
      damageFamily: 'Kinetic',
      heatCost: 16,
      cooldownSec: 5.5,
      tellDurationSec: 0.18,
      actionDurationSec: 0.32,
      range: 62,
    },
  },

  // S-08: Kaad Chuek Grapple-Striker (Tier II · Fighter/Marauder)
  {
    nodeCode: 'S-08',
    branchLabel: 'Polearms, Axes & Blunt',
    featId: 'kaad_chuek_specialist',
    featName: 'Kaad Chuek Grapple-Striker',
    stanceId: 'stance_kaad_chuek',
    stanceName: 'Muay Boran Hemp-Bound Clinch Stance',
    shortTag: 'S-08 KAAD CHUEK',
    umbrella: 'Fighter',
    skillId: 'Marauder',
    tier: 'II',
    synergyCategory: 'Melee & CQC',
    gemSockets: [{ gemId: 'carnelian', count: 1 }],
    requiredEquipmentLabel:
      'Main: Kaad, Pangao · Off-Hand (Slot 2 optional): Kaad, Pangao, Buckler · Aux (Slot 3 optional): Mote',
    doctrineSummary:
      'Priority 2 Action 4 Override: replaces Block with Iron-Bind Clinch (grapple pull + 1.2s root) or Sanctified Palm (concussive wave + +18 Shield); cannot sustain directional Block.',
    mainFunctionalTypes: ['Kaad', 'Pangao'],
    allowsSingleOrTwoHandMain: true,
    offhandFunctionalTypes: ['Kaad', 'Pangao', 'Buckler', 'Mote'],
    allowAuxSlot3Match: true,
    allowedLoadBrackets: ['light', 'medium', 'heavy'],
    passiveModifiers: {
      damageMult: 1.2,
      armorThresholdBypassRatio: 0.3,
      extraArmorDentOnHit: 6,
      shieldBypassRatio: 0.22,
      perfectBlockWindowBonusSec: 0.08,
      stabilityBonusFlat: 16,
      chargeMuMultiplier: 1.25,
      attackMoveSpeedFloor: 0.72,
      guardMoveSpeedFloor: 0.9,
      reloadDurationMult: 1.0,
      heatVentOnAction5: 12,
    },
    action2: {
      name: 'Sok Ti Spinning Elbow & Knee Clinch',
      shortLabel: 'CLINCH ELBOW',
      description:
        'Rapid hemp-wrapped gauntlet combination that fractures faceplate sensors and dents 6 Armor DUR.',
      damage: 44,
      damageType: 'Impact',
      damageFamily: 'Kinetic',
      heatCost: 8,
      cooldownSec: 2.8,
      tellDurationSec: 0.11,
      actionDurationSec: 0.22,
      range: 34,
    },
    action4: {
      name: 'Iron-Bind Clinch / Sanctified Palm Override',
      shortLabel: 'P2 CLINCH/PALM',
      description:
        'Priority 2 Override: executes a close-range grapple pull + 1.2s root (or Sanctified Palm concussive wave + +18 Shield).',
      damage: 28,
      damageType: 'Impact',
      damageFamily: 'Kinetic',
      heatCost: 6,
      cooldownSec: 0,
      tellDurationSec: 0.05,
      actionDurationSec: 0.32,
      range: 32,
      isBlock: true,
    },
    action5: {
      name: 'flying Knee Reactor-Breaker',
      shortLabel: 'KHAO LOI KNEE',
      description:
        'Leaping knee impact that transfers full forward inertia directly into the target core while venting 12 Heat.',
      damage: 60,
      damageType: 'Impact',
      damageFamily: 'Kinetic',
      heatCost: 13,
      cooldownSec: 4.8,
      tellDurationSec: 0.14,
      actionDurationSec: 0.28,
      range: 42,
    },
  },

  // S-09: Huscarl Shield-Breaker (Tier II · Fighter/Marauder)
  {
    nodeCode: 'S-09',
    branchLabel: 'Polearms, Axes & Blunt',
    featId: 'viking_raider_specialist',
    featName: 'Huscarl Shield-Breaker',
    stanceId: 'stance_viking_raider',
    stanceName: 'Huscarl Skjaldborg & Dane-Axe Stance',
    shortTag: 'S-09 HUSCARL [AXE]',
    umbrella: 'Fighter',
    skillId: 'Marauder',
    tier: 'II',
    synergyCategory: 'Melee & CQC',
    gemSockets: [{ gemId: 'carnelian', count: 1 }],
    requiredEquipmentLabel:
      'Main (1H/2H): Battle Axe, Labrys, Parashu, Tomahawk, Spike · Off-Hand (if 1H): Norman, Heater, Scutum, Buckler, Tomahawk',
    doctrineSummary:
      'Bearded Hook: hitting a blocking target strips their guard for 1.5s and deals +45% Shield & DUR damage (+12% swing recovery).',
    mainFunctionalTypes: ['Battle Axe', 'Labrys', 'Parashu', 'Tomahawk', 'Spike'],
    allowsSingleOrTwoHandMain: true,
    offhandFunctionalTypes: ['Norman', 'Heater', 'Scutum', 'Buckler', 'Tomahawk'],
    allowedLoadBrackets: ['light', 'medium', 'heavy'],
    passiveModifiers: {
      damageMult: 1.2,
      armorThresholdBypassRatio: 0.3,
      extraArmorDentOnHit: 7,
      shieldBypassRatio: 0.28,
      perfectBlockWindowBonusSec: 0.06,
      stabilityBonusFlat: 18,
      chargeMuMultiplier: 1.24,
      attackMoveSpeedFloor: 0.56,
      guardMoveSpeedFloor: 0.82,
      reloadDurationMult: 1.0,
      heatVentOnAction5: 8,
    },
    action2: {
      name: 'Bearded Axe Rim-Hook & Pull',
      shortLabel: 'BEARD HOOK',
      description:
        'Hooks the bearded axe behind the enemy shield rim, stripping guard for 1.5s and tearing +45% Shield & 7 Armor DUR.',
      damage: 46,
      damageType: 'Pierce',
      damageFamily: 'Kinetic',
      heatCost: 10,
      cooldownSec: 3.3,
      tellDurationSec: 0.15,
      actionDurationSec: 0.28,
      range: 44,
    },
    action4: {
      name: 'Iron-Boss Punch & Rim Bind',
      shortLabel: 'BOSS PUNCH',
      description:
        'Drives the center shield boss or axe shaft into the attacker (+0.06s Perfect Block window) to break their balance.',
      damage: 20,
      damageType: 'Impact',
      damageFamily: 'Kinetic',
      heatCost: 5,
      cooldownSec: 0,
      tellDurationSec: 0.06,
      actionDurationSec: 0.34,
      range: 24,
      isBlock: true,
    },
    action5: {
      name: 'Huscarl Overhead Skull-Cleaver',
      shortLabel: 'HUSCARL CLEAVE',
      description:
        'Full-commitment overhead axe drop that deals +45% bonus damage to shields and exposed armor frames.',
      damage: 64,
      damageType: 'Pierce',
      damageFamily: 'Kinetic',
      heatCost: 15,
      cooldownSec: 5.3,
      tellDurationSec: 0.18,
      actionDurationSec: 0.32,
      range: 48,
    },
  },

  // S-10: Warhammer / Mallet Armor-Crusher (Tier III · Fighter/Guardian)
  {
    nodeCode: 'S-10',
    branchLabel: 'Polearms, Axes & Blunt',
    featId: 'cataphract_specialist',
    featName: 'Warhammer / Mallet Armor-Crusher',
    stanceId: 'stance_warhammer_crusher',
    stanceName: 'Bec-de-Corbin & Great Mallet Crusher Stance',
    shortTag: 'S-10 ARMOR-CRUSHER',
    umbrella: 'Fighter',
    skillId: 'Guardian',
    tier: 'III',
    synergyCategory: 'Melee & CQC',
    gemSockets: [
      { gemId: 'titanite', count: 1 },
      { gemId: 'demantoid', count: 1 },
    ],
    requiredEquipmentLabel:
      'Main (1H/2H): Hammer, Mallet, Mace, Spike, Cudgel, Lance · Off-Hand (if 1H): Heater, Norman, Scutum, Tower, Buckler',
    doctrineSummary:
      'Ignores 45% of Armor Threshold (`THR`) and deals 2.0x Armor Durability (`DUR`) Shred vs Heavy/Super-Heavy targets (-15% attack tempo).',
    mainFunctionalTypes: ['Hammer', 'Mallet', 'Mace', 'Spike', 'Cudgel', 'Lance'],
    allowsSingleOrTwoHandMain: true,
    offhandFunctionalTypes: ['Heater', 'Norman', 'Scutum', 'Tower', 'Buckler'],
    allowedLoadBrackets: ['light', 'medium', 'heavy'],
    passiveModifiers: {
      damageMult: 1.24,
      armorThresholdBypassRatio: 0.45,
      extraArmorDentOnHit: 10,
      shieldBypassRatio: 0.25,
      perfectBlockWindowBonusSec: 0.06,
      stabilityBonusFlat: 26,
      chargeMuMultiplier: 1.4,
      attackMoveSpeedFloor: 0.56,
      guardMoveSpeedFloor: 0.78,
      reloadDurationMult: 1.0,
      heatVentOnAction5: 10,
    },
    action2: {
      name: 'Bec-de-Corbin Plate-Seam Spike',
      shortLabel: 'CROW-BEAK SPIKE',
      description:
        'Punches the hardened crow-beak pick through thick carapace seams (ignores 45% THR and shreds 10 Armor DUR).',
      damage: 52,
      damageType: 'Impact',
      damageFamily: 'Kinetic',
      heatCost: 11,
      cooldownSec: 3.5,
      tellDurationSec: 0.16,
      actionDurationSec: 0.3,
      range: 46,
    },
    action4: {
      name: 'Reinforced Haft Counter-Brace',
      shortLabel: 'HAFT BRACE',
      description:
        'Absorbs heavy impacts against the steel-shod hammer haft (+0.06s window, +26 Stability) and jars the attacker.',
      damage: 22,
      damageType: 'Impact',
      damageFamily: 'Kinetic',
      heatCost: 6,
      cooldownSec: 0,
      tellDurationSec: 0.06,
      actionDurationSec: 0.36,
      range: 28,
      isBlock: true,
    },
    action5: {
      name: 'Seismic Anvil Armor-Shatter',
      shortLabel: 'ANVIL SHATTER',
      description:
        'Two-handed overhead mallet slam that deals 2.0x Armor Durability shred and sends a concussive shockwave.',
      damage: 70,
      damageType: 'Impact',
      damageFamily: 'Kinetic',
      heatCost: 17,
      cooldownSec: 5.6,
      tellDurationSec: 0.2,
      actionDurationSec: 0.34,
      range: 52,
    },
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // 4.3 HYBRID, RANGED & MAGITECH CASTER CODICES (S-11 .. S-18)
  // ═══════════════════════════════════════════════════════════════════════════

  // S-11: Corsair Boarder (Tier II · Rogue/Marauder)
  {
    nodeCode: 'S-11',
    branchLabel: 'Hybrid, Ranged & Magitech Caster Codices',
    featId: 'pistol_cutlass_specialist',
    featName: 'Corsair Boarder',
    stanceId: 'stance_boarder_cutlass',
    stanceName: 'Corsair Point-Blank Boarder Stance',
    shortTag: 'S-11 CORSAIR [BOARDER]',
    umbrella: 'Rogue',
    skillId: 'Marauder',
    tier: 'II',
    synergyCategory: 'Ballistics & Ordnance',
    gemSockets: [{ gemId: 'carnelian', count: 1 }],
    requiredEquipmentLabel:
      'Main: Falchion, Messer, Khopesh, Shotel, Kilij, Dao, Tomahawk · Off-Hand / Aux: Bolt Caster, Pulse Caster, Arc Caster, Blast Caster, Wave Caster, Bandolier, Plumbata',
    doctrineSummary:
      'Point-Blank Follow-Up: Melee Finisher immediately reloads 1 round in off-hand sidearm and grants +30% point-blank shot BCU (-20% sidearm max range).',
    mainFunctionalTypes: [
      'Falchion',
      'Messer',
      'Khopesh',
      'Shotel',
      'Kilij',
      'Dao',
      'Tomahawk',
    ],
    offhandFunctionalTypes: [
      'Bolt Caster',
      'Pulse Caster',
      'Arc Caster',
      'Blast Caster',
      'Wave Caster',
      'Beam Caster',
      'Bandolier',
      'Plumbata',
    ],
    offhandCategories: ['Bows', 'Casters', 'Carriers & Munitions'],
    allowAuxSlot3Match: true,
    allowedLoadBrackets: ['light', 'medium', 'heavy'],
    passiveModifiers: {
      damageMult: 1.18,
      armorThresholdBypassRatio: 0.24,
      extraArmorDentOnHit: 4,
      shieldBypassRatio: 0.22,
      perfectBlockWindowBonusSec: 0.06,
      stabilityBonusFlat: 10,
      chargeMuMultiplier: 1.16,
      attackMoveSpeedFloor: 0.68,
      guardMoveSpeedFloor: 0.88,
      reloadDurationMult: 0.72,
      heatVentOnAction5: 10,
    },
    action2: {
      name: 'Cutlass Hook & Point-Blank Discharge',
      shortLabel: 'HOOK & SHOT',
      description:
        'Cleaves with the heavy basket-hilt cutlass, reloads 1 sidearm round, and fires a +30% BCU point-blank shot into the seam.',
      damage: 44,
      damageType: 'Pierce',
      damageFamily: 'Kinetic',
      heatCost: 9,
      cooldownSec: 3.1,
      tellDurationSec: 0.13,
      actionDurationSec: 0.26,
      range: 46,
    },
    action4: {
      name: 'Brass Basket-Hilt Guard & Back-Blast',
      shortLabel: 'BASKET PARRY',
      description:
        'Catches incoming blades on the reinforced brass basket-hilt while discharging a flash-bang sidearm blast.',
      damage: 20,
      damageType: 'Impact',
      damageFamily: 'Kinetic',
      heatCost: 6,
      cooldownSec: 0,
      tellDurationSec: 0.06,
      actionDurationSec: 0.34,
      range: 26,
      isBlock: true,
    },
    action5: {
      name: 'Broadside Grapnel & Volley Finisher',
      shortLabel: 'BOARDER VOLLEY',
      description:
        'Rakes the target with a sweeping deck-cleave and unloads a rapid 3-round sidearm burst while venting 10 Heat.',
      damage: 58,
      damageType: 'Pierce',
      damageFamily: 'Kinetic',
      heatCost: 13,
      cooldownSec: 5.0,
      tellDurationSec: 0.15,
      actionDurationSec: 0.3,
      range: 75,
      ammoCount: 3,
    },
  },

  // S-12: Rapier & Main-Gauche Duelist (Tier II · Rogue/Rogue)
  {
    nodeCode: 'S-12',
    branchLabel: 'Hybrid, Ranged & Magitech Caster Codices',
    featId: 'rapier_dagger_specialist',
    featName: 'Rapier & Main-Gauche Duelist',
    stanceId: 'stance_rapier_dagger',
    stanceName: 'Destreza Rapier & Main-Gauche Stance',
    shortTag: 'S-12 DUELIST [RAPIER]',
    umbrella: 'Rogue',
    skillId: 'Rogue',
    tier: 'II',
    synergyCategory: 'Melee & CQC',
    gemSockets: [{ gemId: 'spinel', count: 1 }],
    requiredEquipmentLabel:
      'Main: Spatha, Arming Sword, Cinquedea, Falchion · Off-Hand: Cinquedea, Wakizashi, Buckler, Plumbata',
    doctrineSummary:
      'Bind & Riposte: Successful Parry (Mode B) guarantees an instant-crit Pierce Riposte that ignores 50% THR (-25% cleave damage vs multiple enemies).',
    mainFunctionalTypes: ['Spatha', 'Arming Sword', 'Cinquedea', 'Falchion'],
    offhandFunctionalTypes: ['Cinquedea', 'Wakizashi', 'Buckler', 'Plumbata'],
    allowedLoadBrackets: ['light', 'medium', 'heavy'],
    passiveModifiers: {
      damageMult: 1.18,
      armorThresholdBypassRatio: 0.5,
      extraArmorDentOnHit: 3,
      shieldBypassRatio: 0.3,
      perfectBlockWindowBonusSec: 0.09,
      stabilityBonusFlat: 8,
      chargeMuMultiplier: 1.18,
      attackMoveSpeedFloor: 0.72,
      guardMoveSpeedFloor: 0.92,
      reloadDurationMult: 1.0,
      heatVentOnAction5: 9,
    },
    action2: {
      name: 'Estocada Seam-Needle Lunge',
      shortLabel: 'SEAM LUNGE',
      description:
        'Razored thrusting lunge down the center line that ignores 50% of Armor Threshold and 30% of Shields.',
      damage: 42,
      damageType: 'Pierce',
      damageFamily: 'Kinetic',
      heatCost: 8,
      cooldownSec: 2.9,
      tellDurationSec: 0.11,
      actionDurationSec: 0.24,
      range: 52,
    },
    action4: {
      name: 'Main-Gauche Quillions Blade-Trap',
      shortLabel: 'QUILLION TRAP',
      description:
        'Catches and twists the enemy weapon in the parrying dagger quillions (+0.09s Parry window) to trigger an automatic instant-crit Riposte.',
      damage: 22,
      damageType: 'Pierce',
      damageFamily: 'Kinetic',
      heatCost: 4,
      cooldownSec: 0,
      tellDurationSec: 0.05,
      actionDurationSec: 0.35,
      range: 24,
      isBlock: true,
    },
    action5: {
      name: 'Inquartata Sidestep & Heart-Skewer',
      shortLabel: 'INQUARTATA',
      description:
        'Pivots off the attack line while driving both rapier and main-gauche into the exposed reactor core.',
      damage: 56,
      damageType: 'Pierce',
      damageFamily: 'Kinetic',
      heatCost: 12,
      cooldownSec: 4.8,
      tellDurationSec: 0.13,
      actionDurationSec: 0.26,
      range: 54,
    },
  },

  // S-13: Kyujutsu Yumi (Tier II · Rogue/Rogue)
  {
    nodeCode: 'S-13',
    branchLabel: 'Hybrid, Ranged & Magitech Caster Codices',
    featId: 'longbow_specialist',
    featName: 'Kyujutsu Yumi',
    stanceId: 'stance_kyujutsu_yumi',
    stanceName: 'Kyujutsu Yumi Full-Draw Stance',
    shortTag: 'S-13 KYUJUTSU [YUMI]',
    umbrella: 'Rogue',
    skillId: 'Rogue',
    tier: 'II',
    synergyCategory: 'Ballistics & Ordnance',
    gemSockets: [{ gemId: 'charoite', count: 1 }],
    requiredEquipmentLabel:
      'Main: Long Bow, Great Bow, Compound Bow, Composite Bow, Recurve Bow · Off-Hand / Aux (optional): Quiver, Yebira, Sheaf, Cinquedea',
    doctrineSummary:
      'Full-Draw Release within 0.25s of peak charge deals +35% BCU, pierces 1 additional target, and vents 8 Heat (-25% movement speed while drawing).',
    mainFunctionalTypes: ['Long Bow', 'Great Bow', 'Compound Bow', 'Composite Bow', 'Recurve Bow'],
    requiresTwoHandMainOnly: false,
    allowsSingleOrTwoHandMain: true,
    offhandFunctionalTypes: ['Quiver', 'Yebira', 'Sheaf', 'Cinquedea'],
    allowAuxSlot3Match: true,
    allowedLoadBrackets: ['light', 'medium', 'heavy'],
    passiveModifiers: {
      damageMult: 1.25,
      armorThresholdBypassRatio: 0.4,
      extraArmorDentOnHit: 5,
      shieldBypassRatio: 0.2,
      perfectBlockWindowBonusSec: 0.04,
      stabilityBonusFlat: 10,
      chargeMuMultiplier: 1.0,
      attackMoveSpeedFloor: 0.55,
      guardMoveSpeedFloor: 0.8,
      reloadDurationMult: 0.82,
      heatVentOnAction5: 8,
    },
    action2: {
      name: 'Kai Peak-Draw Bodkin Release',
      shortLabel: 'KAI RELEASE',
      description:
        'Full-draw asymmetric yumi release (+35% BCU at peak charge) that pierces 1 additional target and vents 8 Heat.',
      damage: 54,
      damageType: 'Pierce',
      damageFamily: 'Kinetic',
      heatCost: 8,
      cooldownSec: 3.2,
      tellDurationSec: 0.16,
      actionDurationSec: 0.28,
      range: 170,
      isChargeable: true,
      maxChargeSec: 0.9,
      ammoCount: 1,
    },
    action4: {
      name: 'Yugaeri Backstep Snap-Release',
      shortLabel: 'YUGAERI STEP',
      description:
        'Pivots backward out of melee reach while loosing a rapid yumi counter-arrow into pursuing targets.',
      damage: 32,
      damageType: 'Pierce',
      damageFamily: 'Kinetic',
      heatCost: 5,
      cooldownSec: 4.2,
      tellDurationSec: 0.08,
      actionDurationSec: 0.26,
      range: 115,
      ammoCount: 1,
      isBlock: false,
    },
    action5: {
      name: 'Heki-Ryu Armor-Piercing Sky Volley',
      shortLabel: 'HEKI VOLLEY',
      description:
        'Lofts a 3-arrow armor-piercing volley that rains down on locked targets, bypassing 40% THR and venting 8 Heat.',
      damage: 66,
      damageType: 'Pierce',
      damageFamily: 'Kinetic',
      heatCost: 14,
      cooldownSec: 5.4,
      tellDurationSec: 0.18,
      actionDurationSec: 0.32,
      range: 180,
      ammoCount: 3,
    },
  },

  // S-14: Outlaw Snap-Volley (Tier II · Rogue/Marauder)
  {
    nodeCode: 'S-14',
    branchLabel: 'Hybrid, Ranged & Magitech Caster Codices',
    featId: 'repeating_arbalest_specialist',
    featName: 'Outlaw Snap-Volley',
    stanceId: 'stance_outlaw_snap_volley',
    stanceName: 'Outlaw Snap-Volley Skirmish Stance',
    shortTag: 'S-14 SNAP-VOLLEY',
    umbrella: 'Rogue',
    skillId: 'Marauder',
    tier: 'II',
    synergyCategory: 'Ballistics & Ordnance',
    gemSockets: [{ gemId: 'hematite', count: 1 }],
    requiredEquipmentLabel:
      'Main: Self Bow, Short Bow, Flat Bow, Recurve Bow, Reflex Bow, Composite Bow, Bolt Caster · Off-Hand (Slot 2 optional): Quiver, Yebira, Bandolier, Plumbata, Buckler · Aux (Slot 3 optional): Quiver, Yebira, Bandolier, Disc',
    doctrineSummary:
      'Firing within 0.8s of a Dash (`[B]`) fires a free bonus projectile at 50% BCU with zero extra heat (-15% max effective range).',
    mainFunctionalTypes: [
      'Self Bow',
      'Short Bow',
      'Flat Bow',
      'Recurve Bow',
      'Reflex Bow',
      'Composite Bow',
      'Bolt Caster',
    ],
    allowsSingleOrTwoHandMain: true,
    offhandFunctionalTypes: [
      'Quiver',
      'Yebira',
      'Bandolier',
      'Plumbata',
      'Buckler',
      'Disc',
    ],
    allowAuxSlot3Match: true,
    allowedLoadBrackets: ['light', 'medium', 'heavy'],
    passiveModifiers: {
      damageMult: 1.2,
      armorThresholdBypassRatio: 0.25,
      extraArmorDentOnHit: 4,
      shieldBypassRatio: 0.22,
      perfectBlockWindowBonusSec: 0.05,
      stabilityBonusFlat: 10,
      chargeMuMultiplier: 1.15,
      attackMoveSpeedFloor: 0.8,
      guardMoveSpeedFloor: 0.88,
      reloadDurationMult: 0.7,
      heatVentOnAction5: 10,
    },
    action2: {
      name: 'Post-Dash Twin Snap-Shot',
      shortLabel: 'SNAP-SHOT',
      description:
        'Instant snap-shot that fires an automatic +50% BCU bonus bolt with zero extra heat when triggered after a Dash.',
      damage: 46,
      damageType: 'Pierce',
      damageFamily: 'Kinetic',
      heatCost: 8,
      cooldownSec: 2.9,
      tellDurationSec: 0.11,
      actionDurationSec: 0.24,
      range: 130,
      ammoCount: 2,
    },
    action4: {
      name: 'Skirmisher Pinning Crank-Shot',
      shortLabel: 'PINNING BOLT',
      description:
        'Cycles the magazine lever on the move to fire a high-impulse pinning bolt that staggers advancing rushers.',
      damage: 34,
      damageType: 'Pierce',
      damageFamily: 'Kinetic',
      heatCost: 5,
      cooldownSec: 4.0,
      tellDurationSec: 0.08,
      actionDurationSec: 0.24,
      range: 110,
      ammoCount: 1,
      isBlock: false,
    },
    action5: {
      name: 'Hopper-Dump Saturation Burst',
      shortLabel: 'HOPPER DUMP',
      description:
        'Slams the repeating lever through a full 5-bolt suppression fan while maintaining 80% skirmish glide speed.',
      damage: 62,
      damageType: 'Pierce',
      damageFamily: 'Kinetic',
      heatCost: 14,
      cooldownSec: 5.0,
      tellDurationSec: 0.14,
      actionDurationSec: 0.3,
      range: 135,
      ammoCount: 5,
    },
  },

  // S-15: Siege Battery (Tier III · Fighter/Guardian)
  {
    nodeCode: 'S-15',
    branchLabel: 'Hybrid, Ranged & Magitech Caster Codices',
    featId: 'artillery_battery_specialist',
    featName: 'Siege Battery',
    stanceId: 'stance_siege_battery',
    stanceName: 'Bombardier Siege Battery Stance',
    shortTag: 'S-15 SIEGE [BATTERY]',
    umbrella: 'Fighter',
    skillId: 'Guardian',
    tier: 'III',
    synergyCategory: 'Ballistics & Ordnance',
    gemSockets: [
      { gemId: 'titanite', count: 1 },
      { gemId: 'hematite', count: 1 },
    ],
    requiredEquipmentLabel:
      'Main: Great Bow, Compound Bow, Long Bow, Blast Caster, Meteoric Caster, Nova Caster, Stellar Caster, Beam Caster, Wave Caster · Off-Hand (Slot 2): Tower, Scutum · Aux (Slot 3): Rack, Battery, Bandolier, Sheaf, Quiver, Corona',
    doctrineSummary:
      'While stationary (`μ = 0`), eliminates recoil, grants +30% Projectile Impulse, and auto-feeds Dorsal Carrier ammo (-35% weapon swap speed).',
    mainFunctionalTypes: [
      'Great Bow',
      'Compound Bow',
      'Long Bow',
      'Blast Caster',
      'Meteoric Caster',
      'Nova Caster',
      'Stellar Caster',
      'Beam Caster',
      'Wave Caster',
    ],
    mainCategories: ['Bows', 'Casters', 'Carriers & Munitions'],
    allowsSingleOrTwoHandMain: true,
    offhandFunctionalTypes: [
      'Rack',
      'Battery',
      'Bandolier',
      'Sheaf',
      'Quiver',
      'Tower',
      'Scutum',
      'Corona',
    ],
    offhandCategories: ['Carriers & Munitions', 'Shields'],
    allowAuxSlot3Match: true,
    allowedLoadBrackets: ['light', 'medium', 'heavy'],
    passiveModifiers: {
      damageMult: 1.24,
      armorThresholdBypassRatio: 0.35,
      extraArmorDentOnHit: 8,
      shieldBypassRatio: 0.25,
      perfectBlockWindowBonusSec: 0.06,
      stabilityBonusFlat: 26,
      chargeMuMultiplier: 1.15,
      attackMoveSpeedFloor: 0.5,
      guardMoveSpeedFloor: 0.78,
      reloadDurationMult: 0.68,
      heatVentOnAction5: 12,
    },
    action2: {
      name: 'Anchored Cranequin Siege Bolt',
      shortLabel: 'SIEGE BOLT',
      description:
        'Zero-recoil anchored siege discharge (+30% Projectile Impulse) that punches through heavy plating and auto-feeds from Dorsal Carrier.',
      damage: 56,
      damageType: 'Pierce',
      damageFamily: 'Kinetic',
      heatCost: 11,
      cooldownSec: 3.4,
      tellDurationSec: 0.16,
      actionDurationSec: 0.28,
      range: 165,
      ammoCount: 1,
    },
    action4: {
      name: 'Braced Flechette Canister Blast',
      shortLabel: 'CANISTER BLAST',
      description:
        'Fires a wide close-quarters flechette canister that shoves back encroaching hostiles and dents armor (+26 Stability).',
      damage: 42,
      damageType: 'Blast',
      damageFamily: 'Kinetic',
      heatCost: 7,
      cooldownSec: 4.5,
      tellDurationSec: 0.1,
      actionDurationSec: 0.28,
      range: 84,
      ammoCount: 2,
      isBlock: false,
    },
    action5: {
      name: 'Synchronized Dorsal Salvo Barrage',
      shortLabel: 'DORSAL SALVO',
      description:
        'Fires main-hand Siege Bow/Arbalest and Dorsal Carrier simultaneously in a saturation barrage while venting 12 Heat.',
      damage: 70,
      damageType: 'Blast',
      damageFamily: 'Kinetic',
      heatCost: 15,
      cooldownSec: 5.6,
      tellDurationSec: 0.18,
      actionDurationSec: 0.32,
      range: 170,
      ammoCount: 4,
    },
  },

  // S-16: Spellblade Conduit-Strike (Tier II · Scholar/Wizard)
  {
    nodeCode: 'S-16',
    branchLabel: 'Hybrid, Ranged & Magitech Caster Codices',
    featId: 'battlemage_specialist',
    featName: 'Spellblade Conduit-Strike',
    stanceId: 'stance_spellblade',
    stanceName: 'Aether-Conduit Spellblade Stance',
    shortTag: 'S-16 SPELLBLADE',
    umbrella: 'Scholar',
    skillId: 'Wizard',
    tier: 'II',
    synergyCategory: 'Reactor & Thermal',
    gemSockets: [{ gemId: 'kyanite', count: 1 }],
    requiredEquipmentLabel:
      'Main: Arming Sword, Spatha, Bastard Sword, Katana, Falchion, Messer, Khopesh · Off-Hand (Slot 2): Bolt Caster, Beam Caster, Arc Caster, Pulse Caster, Wave Caster · Aux (Slot 3): Mote, Disc, Corona, Rhom, Battery',
    doctrineSummary:
      'Melee hits build Flux Charges (up to 3); next Caster shot consumes all charges for +20% BCU per charge and -25% Heat cost (-15% physical Armor Rating).',
    mainFunctionalTypes: [
      'Arming Sword',
      'Spatha',
      'Bastard Sword',
      'Katana',
      'Falchion',
      'Messer',
      'Khopesh',
    ],
    offhandFunctionalTypes: [
      'Bolt Caster',
      'Beam Caster',
      'Arc Caster',
      'Pulse Caster',
      'Wave Caster',
      'Mote',
      'Disc',
      'Corona',
      'Rhom',
      'Battery',
    ],
    offhandCategories: ['Casters', 'Carriers & Munitions'],
    allowAuxSlot3Match: true,
    allowedLoadBrackets: ['light', 'medium', 'heavy'],
    passiveModifiers: {
      damageMult: 1.2,
      armorThresholdBypassRatio: 0.28,
      extraArmorDentOnHit: 4,
      shieldBypassRatio: 0.32,
      perfectBlockWindowBonusSec: 0.07,
      stabilityBonusFlat: 10,
      chargeMuMultiplier: 1.14,
      attackMoveSpeedFloor: 0.68,
      guardMoveSpeedFloor: 0.85,
      reloadDurationMult: 0.78,
      heatVentOnAction5: 14,
    },
    action2: {
      name: 'Flux-Imbued Arc-Edge Lunge',
      shortLabel: 'FLUX LUNGE',
      description:
        'Channels off-hand caster energy along the blade edge to build Flux Charges and bypass 32% of Shields.',
      damage: 46,
      damageType: 'Beam',
      damageFamily: 'Energy',
      heatCost: 8,
      cooldownSec: 3.0,
      tellDurationSec: 0.13,
      actionDurationSec: 0.25,
      range: 48,
    },
    action4: {
      name: 'Refractive Mote Repulsion Pulse',
      shortLabel: 'FLUX PULSE',
      description:
        'Detonates an off-hand kyanite mote pulse that shocks nearby enemies, strips shields, and builds 1 Flux Charge.',
      damage: 36,
      damageType: 'Pulse',
      damageFamily: 'Energy',
      heatCost: 6,
      cooldownSec: 4.2,
      tellDurationSec: 0.08,
      actionDurationSec: 0.26,
      range: 78,
      ammoCount: 1,
      isBlock: false,
    },
    action5: {
      name: 'Triple-Flux Conduit Discharge',
      shortLabel: 'CONDUIT BLAST',
      description:
        'Consumes 3 Flux Charges (+60% BCU, -25% Heat cost) to fire a point-blank arclight beam while venting 14 Heat.',
      damage: 64,
      damageType: 'Beam',
      damageFamily: 'Energy',
      heatCost: 8,
      cooldownSec: 5.0,
      tellDurationSec: 0.15,
      actionDurationSec: 0.28,
      range: 110,
      ammoCount: 1,
    },
  },

  // S-17: Archmage Focal-Beam (Tier III · Scholar/Wizard)
  {
    nodeCode: 'S-17',
    branchLabel: 'Hybrid, Ranged & Magitech Caster Codices',
    featId: 'manacore_staff_specialist',
    featName: 'Archmage Focal-Beam',
    stanceId: 'stance_archmage_staff',
    stanceName: 'Astral Fulcrum Focal-Beam Stance',
    shortTag: 'S-17 ARCHMAGE [BEAM]',
    umbrella: 'Scholar',
    skillId: 'Wizard',
    tier: 'III',
    synergyCategory: 'Reactor & Thermal',
    gemSockets: [
      { gemId: 'kyanite', count: 1 },
      { gemId: 'charoite', count: 1 },
    ],
    requiredEquipmentLabel:
      'Main: Beam Caster, Wave Caster, Arc Caster, Pulse Caster, Blast Caster, Nova Caster, Meteoric Caster, Stellar Caster, Partisan, Spetum · Off-Hand (Slot 2 optional): Kaad, Pangao · Aux (Slot 3 optional): Mote, Corona, Disc, Rhom, Battery',
    doctrineSummary:
      'Sustained Beam/Wave channeling ramps damage by +12% per 0.5s (up to +48%) and pierces all targets in line (-40% movement speed while channeling).',
    mainFunctionalTypes: [
      'Beam Caster',
      'Wave Caster',
      'Arc Caster',
      'Pulse Caster',
      'Blast Caster',
      'Nova Caster',
      'Meteoric Caster',
      'Stellar Caster',
      'Partisan',
      'Spetum',
    ],
    mainCategories: ['Casters', 'Spears'],
    allowsSingleOrTwoHandMain: true,
    offhandFunctionalTypes: ['Mote', 'Corona', 'Disc', 'Rhom', 'Battery', 'Kaad', 'Pangao'],
    allowAuxSlot3Match: true,
    allowedLoadBrackets: ['light', 'medium', 'heavy'],
    passiveModifiers: {
      damageMult: 1.26,
      armorThresholdBypassRatio: 0.35,
      extraArmorDentOnHit: 5,
      shieldBypassRatio: 0.28,
      perfectBlockWindowBonusSec: 0.07,
      stabilityBonusFlat: 14,
      chargeMuMultiplier: 1.05,
      attackMoveSpeedFloor: 0.55,
      guardMoveSpeedFloor: 0.78,
      reloadDurationMult: 0.72,
      heatVentOnAction5: 18,
    },
    action2: {
      name: 'Collimated Focal-Beam Lance',
      shortLabel: 'FOCAL BEAM',
      description:
        'Continuous focal beam that ramps up to +48% damage and pierces all targets in line.',
      damage: 52,
      damageType: 'Beam',
      damageFamily: 'Energy',
      heatCost: 9,
      cooldownSec: 3.2,
      tellDurationSec: 0.14,
      actionDurationSec: 0.28,
      range: 155,
      ammoCount: 1,
    },
    action4: {
      name: 'Harmonic Aether Shock-Wave',
      shortLabel: 'AETHER WAVE',
      description:
        'Pulses the staff resonator to unleash a refractive wave arc that repels encroaching targets and marks their optics.',
      damage: 38,
      damageType: 'Wave',
      damageFamily: 'Energy',
      heatCost: 6,
      cooldownSec: 4.4,
      tellDurationSec: 0.08,
      actionDurationSec: 0.28,
      range: 96,
      ammoCount: 1,
      isBlock: false,
    },
    action5: {
      name: 'Singularity Convergence Purge',
      shortLabel: 'CONVERGENCE',
      description:
        'Dumps 18 Reactor Heat through the focal staff to unleash a line-piercing Beam/Wave convergence discharge.',
      damage: 68,
      damageType: 'Wave',
      damageFamily: 'Energy',
      heatCost: -18,
      cooldownSec: 5.4,
      tellDurationSec: 0.16,
      actionDurationSec: 0.3,
      range: 165,
      ammoCount: 2,
    },
  },

  // S-18: Hierophant Ward-Scepter (Tier II · Scholar/Cleric)
  {
    nodeCode: 'S-18',
    branchLabel: 'Hybrid, Ranged & Magitech Caster Codices',
    featId: 'scepter_orb_specialist',
    featName: 'Hierophant Ward-Scepter',
    stanceId: 'stance_scepter_ward',
    stanceName: 'Hierophant Sanctum-Scepter Stance',
    shortTag: 'S-18 HIEROPHANT [WARD]',
    umbrella: 'Scholar',
    skillId: 'Cleric',
    tier: 'II',
    synergyCategory: 'Optics & Support',
    gemSockets: [{ gemId: 'moonstone', count: 1 }],
    requiredEquipmentLabel:
      'Main: Mace, Hammer, Cudgel, Mallet, Arming Sword, Spatha, Bastard Sword, Katana, Falchion, Messer, Pulse Caster, Wave Caster, Beam Caster · Off-Hand (Slot 2): Heater, Norman, Scutum, Buckler, Pulse Caster, Arc Caster, Beam Caster, Wave Caster · Aux (Slot 3 optional): Mote, Disc, Corona, Rhom, Battery',
    doctrineSummary:
      'Melee Finisher and Perfect Blocks emit a 4m Sanctum Pulse restoring +22 Shield Capacity and venting 8 Heat (-12% direct attack BCU).',
    mainFunctionalTypes: [
      'Mace',
      'Hammer',
      'Cudgel',
      'Mallet',
      'Arming Sword',
      'Spatha',
      'Bastard Sword',
      'Katana',
      'Falchion',
      'Messer',
      'Pulse Caster',
      'Wave Caster',
      'Beam Caster',
    ],
    offhandFunctionalTypes: [
      'Mote',
      'Disc',
      'Corona',
      'Rhom',
      'Heater',
      'Norman',
      'Scutum',
      'Buckler',
      'Pulse Caster',
      'Arc Caster',
      'Beam Caster',
      'Wave Caster',
      'Battery',
    ],
    allowAuxSlot3Match: true,
    allowedLoadBrackets: ['light', 'medium', 'heavy'],
    passiveModifiers: {
      damageMult: 1.14,
      armorThresholdBypassRatio: 0.25,
      extraArmorDentOnHit: 6,
      shieldBypassRatio: 0.15,
      perfectBlockWindowBonusSec: 0.09,
      stabilityBonusFlat: 18,
      chargeMuMultiplier: 1.12,
      attackMoveSpeedFloor: 0.62,
      guardMoveSpeedFloor: 0.88,
      reloadDurationMult: 0.85,
      heatVentOnAction5: 14,
    },
    action2: {
      name: 'Consecrated Scepter Smite & Pulse',
      shortLabel: 'SANCTUM SMITE',
      description:
        'Crushing scepter strike that dents 6 Armor DUR and emits a 4m Sanctum Pulse (+22 Shield, -8 Heat).',
      damage: 42,
      damageType: 'Impact',
      damageFamily: 'Kinetic',
      heatCost: 8,
      cooldownSec: 3.1,
      tellDurationSec: 0.14,
      actionDurationSec: 0.26,
      range: 42,
    },
    action4: {
      name: 'Aegis Reliquary Sanctuary Ward',
      shortLabel: 'SANCTUM WARD',
      description:
        'Raises the warded shield/orb (+0.09s Perfect Block window) to trigger a 4m Sanctum Pulse (+22 Shield & -8 Heat on Perfect Block).',
      damage: 20,
      damageType: 'Pulse',
      damageFamily: 'Energy',
      heatCost: 4,
      cooldownSec: 0,
      tellDurationSec: 0.05,
      actionDurationSec: 0.36,
      range: 28,
      isBlock: true,
    },
    action5: {
      name: 'Hierophant Benediction Shockwave',
      shortLabel: 'BENEDICTION',
      description:
        'Grounds the scepter to discharge a 360-degree radiant wave that restores +22 Shield Capacity and vents 14 Heat.',
      damage: 54,
      damageType: 'Wave',
      damageFamily: 'Energy',
      heatCost: -14,
      cooldownSec: 5.2,
      tellDurationSec: 0.16,
      actionDurationSec: 0.3,
      range: 84,
    },
  },
];

/**
 * S-19: Balmung Over-Drive Codex (§5 — Bespoke Legendary Weapon Codex).
 * Intrinsic to the `PNSY Balmung Greatsword` (`leg_balmung`); does not consume a normal feat unlock point
 * (`0` Gems) and automatically overrides Action 4 (`[Y]`) at Priority 1 (`Rule P-10`) when equipped.
 */
export const BALMUNG_OVERDRIVE_CODEX_STANCE: SpecialistStanceDefinition = {
  nodeCode: 'S-19B',
  branchLabel: 'Bespoke Legendary Weapon Codex · Balmung',
  featId: 'balmung_overdrive_codex',
  featName: 'Balmung Over-Drive Codex',
  stanceId: 'stance_balmung_overdrive',
  stanceName: 'Balmung Gram Counter-Slash Codex',
  shortTag: 'S-19B BALMUNG [P1 GRAM]',
  umbrella: 'Fighter',
  skillId: 'Warrior',
  tier: 'V',
  synergyCategory: 'Melee & CQC',
  gemSockets: [],
  isBespokeOverride: true,
  requiredWeaponBaseId: 'leg_balmung',
  requiredEquipmentLabel: 'PNSY Balmung Greatsword (2H Legendary Zweihander)',
  doctrineSummary:
    'Priority 1 Action 4 (`[Y]`) Override — Gram Counter-Slash: 0.34s Perfect Block window negates 100% of melee damage and auto-triggers a 180 BCU counter-slash with 1.5x Stagger (cannot be manually overridden; strict 2H grip).',
  mainFunctionalTypes: ['Zweihander', 'Flamberge', 'Executioner Sword', 'Bastard Sword'],
  requiresTwoHandMainOnly: true,
  offhandFunctionalTypes: [],
  allowedLoadBrackets: ['light', 'medium', 'heavy'],
  passiveModifiers: {
    damageMult: 1.3,
    armorThresholdBypassRatio: 0.45,
    extraArmorDentOnHit: 9,
    shieldBypassRatio: 0.35,
    perfectBlockWindowBonusSec: 0.1,
    stabilityBonusFlat: 30,
    chargeMuMultiplier: 1.35,
    attackMoveSpeedFloor: 0.65,
    guardMoveSpeedFloor: 0.85,
    reloadDurationMult: 1.0,
    heatVentOnAction5: 16,
  },
  action2: {
    name: 'Dragon-Slayer Solar Arc Cleave',
    shortLabel: 'SOLAR CLEAVE',
    description:
      'Over-drive thermal greatsword cleave that bypasses 45% Armor Threshold and sears targets along an arclight wave.',
    damage: 64,
    damageType: 'Pierce',
    damageFamily: 'Kinetic',
    heatCost: 12,
    cooldownSec: 3.2,
    tellDurationSec: 0.14,
    actionDurationSec: 0.28,
    range: 64,
  },
  action4: {
    name: 'Gram Counter-Slash (Priority 1 Override)',
    shortLabel: 'P1 GRAM COUNTER',
    description:
      '0.34s Perfect Block window negates 100% of incoming melee damage and automatically triggers a 180 BCU counter-slash with 1.5x Stagger.',
    damage: 180,
    damageType: 'Pierce',
    damageFamily: 'Kinetic',
    heatCost: 0,
    cooldownSec: 0,
    tellDurationSec: 0.04,
    actionDurationSec: 0.34,
    range: 58,
    isBlock: true,
  },
  action5: {
    name: 'Fafnir Ruin Over-Drive Finale',
    shortLabel: 'FAFNIR RUIN',
    description:
      'Unleashes Balmung’s full reactor reservoir in a devastating forward wave while venting 16 Heat.',
    damage: 88,
    damageType: 'Wave',
    damageFamily: 'Energy',
    heatCost: -16,
    cooldownSec: 5.5,
    tellDurationSec: 0.18,
    actionDurationSec: 0.34,
    range: 84,
  },
};

/**
 * Canonical catalog of the 18 `v2.2.0` Tier IV Historical Specialist Martial Codices (`S-01`..`S-18`, `2G` each),
 * ordered 1-to-1 with `SPECIALIST_CODEX_V220_ALIGNMENTS` (`docs/Equipment and Martial Codices System Update.md` §3.3).
 */
export const SPECIALIST_STANCE_LIST: SpecialistStanceDefinition[] = (() => {
  const pool = new Map<string, SpecialistStanceDefinition>();
  for (const s of LEGACY_RAW_SPECIALIST_STANCES) {
    pool.set(s.featId, s);
  }
  for (const s of V220_ADDITIONAL_SPECIALIST_STANCES) {
    pool.set(s.featId, s);
  }
  return SPECIALIST_CODEX_V220_ALIGNMENTS.map((align) => {
    const base = pool.get(align.featId);
    if (!base) {
      throw new Error(`Missing specialist stance template for ${align.featId}`);
    }
    return {
      ...base,
      nodeCode: align.nodeCode,
      branchLabel: `Historical Martial Codex · ${align.pairTitle}`,
      featName: align.specialistFeatName,
      shortTag: `${align.nodeCode} ${align.traditionSubtitle.toUpperCase()}`,
      tier: 'IV' as const,
      gemSockets: align.gemSockets,
    };
  });
})();

/**
 * Combined list of all 18 Tier IV Historical Specialist Codices (`S-01`..`S-18`) plus intrinsic Legendary codices
 * (`S-19 Masamune & Muramasa Twin-Soul` and `S-19B Balmung Over-Drive Codex`).
 */
export const ALL_MARTIAL_CODEX_STANCES: SpecialistStanceDefinition[] = [
  ...SPECIALIST_STANCE_LIST,
  TWIN_SOUL_CODEX_STANCE,
  BALMUNG_OVERDRIVE_CODEX_STANCE,
];

/**
 * Canonical v2.3 `doc_*` slug for each of the Bucket B Martial Codices (`S-01`..`S-19`).
 */
export const SPECIALIST_V23_ID_BY_FEAT_ID: Record<string, string> = {
  daisho_specialist: 'doc_daisho_niten',
  zweihander_specialist: 'doc_half_sword_mordhau',
  odachi_specialist: 'doc_nodachi_battojutsu',
  landsknecht_doppelsoldner_specialist: 'doc_landsknecht_montante',
  knightly_bastard_specialist: 'doc_chivalric_armizare',
  phalanx_specialist: 'doc_hoplite_phalanx',
  halberdier_naginata_specialist: 'doc_halberd_naginata_hook',
  kaad_chuek_specialist: 'doc_kaad_chuek_clinch',
  viking_raider_specialist: 'doc_huscarl_axe',
  cataphract_specialist: 'doc_warhammer_crusher',
  pistol_cutlass_specialist: 'doc_boarder_cqc',
  rapier_dagger_specialist: 'doc_rapier_main_gauche',
  longbow_specialist: 'doc_kyujutsu_yumi',
  repeating_arbalest_specialist: 'doc_outlaw_snap_volley',
  artillery_battery_specialist: 'doc_bombardier_battery',
  battlemage_specialist: 'doc_spellblade_conduit',
  manacore_staff_specialist: 'doc_astral_fulcrum',
  scepter_orb_specialist: 'doc_hierophant_ward',
  balmung_overdrive_codex: 'doc_balmung_overdrive',
};

/**
 * Canonical `Rule P-09` physical/thermal/tactical min-max trade-off for each of the Bucket B Martial Codices (`S-01`..`S-19`).
 */
export const SPECIALIST_TRADEOFF_BY_FEAT_ID: Record<string, string> = {
  daisho_specialist: '-20% melee reach; locks Action 4 to Mode B (Parry)',
  zweihander_specialist: '-25% cleave arc on Action 2; requires 2H grip',
  odachi_specialist: '+20% recovery time on whiff; requires 2H grip',
  landsknecht_doppelsoldner_specialist: '+3 Heat per swing; requires 2H grip',
  knightly_bastard_specialist: '-10% weapon swap speed',
  phalanx_specialist: '+25% Heat generation while guarded',
  halberdier_naginata_specialist: '-10% thrust speed; requires 2H grip',
  kaad_chuek_specialist: 'Cannot sustain directional Block (Action 4 locked to Priority 2 override)',
  viking_raider_specialist: '+12% swing recovery',
  cataphract_specialist: '-15% attack tempo',
  pistol_cutlass_specialist: '-20% sidearm max range',
  rapier_dagger_specialist: '-25% cleave damage vs multiple enemies; locks Action 4 to Mode B (Parry)',
  longbow_specialist: '-25% movement speed while drawing',
  repeating_arbalest_specialist: '-15% max effective range',
  artillery_battery_specialist: '-35% weapon swap speed; requires stationary brace (μ = 0)',
  battlemage_specialist: '-15% physical Armor Rating',
  manacore_staff_specialist: '-40% movement speed while channeling',
  scepter_orb_specialist: '-12% direct attack BCU',
  balmung_overdrive_codex: 'Cannot be manually overridden; enforces strict 2H grip (no Side Hand weapon)',
};

/**
 * Legacy, node-code (`S-01`..`S-19`), and v2.3 `doc_*` display-slug alias map so any save, weapon resonance,
 * or node-code lookup resolves cleanly to its canonical Bucket B Martial Codex `featId`.
 */
export const LEGACY_SPECIALIST_FEAT_ID_MAP: Record<string, string> = {
  // Canonical v2.2.0 S-01..S-19 Node Codes
  'S-01': 'sword_buckler_specialist',
  'S-02': 'spear_buckler_specialist',
  'S-03': 'pistol_cutlass_specialist',
  'S-04': 'knightly_bastard_specialist',
  'S-05': 'phalanx_specialist',
  'S-06': 'legionary_specialist',
  'S-07': 'viking_raider_specialist',
  'S-08': 'kaad_chuek_specialist',
  'S-09': 'daisho_specialist',
  'S-10': 'odachi_specialist',
  'S-11': 'zweihander_specialist',
  'S-12': 'cataphract_specialist',
  'S-13': 'longbow_specialist',
  'S-14': 'mounted_archer_specialist',
  'S-15': 'repeating_arbalest_specialist',
  'S-16': 'manacore_staff_specialist',
  'S-17': 'artillery_battery_specialist',
  'S-18': 'scepter_orb_specialist',
  'S-19': 'twin_soul_codex',
  'S-19B': 'balmung_overdrive_codex',
  ...GRANDMASTER_FEAT_ALIAS_MAP,
  // Consolidated pre-v2.2.0 stance slugs -> canonical v2.2.0 18 Historical Martial Codices
  rapier_dagger_specialist: 'sword_buckler_specialist',
  landsknecht_doppelsoldner_specialist: 'zweihander_specialist',
  halberdier_naginata_specialist: 'kaad_chuek_specialist',
  battlemage_specialist: 'scepter_orb_specialist',
  limitanei_specialist: 'legionary_specialist',
  spear_shield_specialist: 'phalanx_specialist',
  hoplite_specialist: 'phalanx_specialist',
  shield_breaker_specialist: 'kaad_chuek_specialist',
  boarder_specialist: 'pistol_cutlass_specialist',
  yeoman_longbow_specialist: 'longbow_specialist',
  spellblade_specialist: 'scepter_orb_specialist',
  scepter_ward_specialist: 'scepter_orb_specialist',
  siege_battery_specialist: 'artillery_battery_specialist',
  archmage_staff_specialist: 'manacore_staff_specialist',
  sword_shield_specialist: 'sword_buckler_specialist',
  pike_specialist: 'phalanx_specialist',
  archer_quiver_specialist: 'mounted_archer_specialist',
  skirmisher_specialist: 'spear_buckler_specialist',
  axe_shield_specialist: 'viking_raider_specialist',
  great_axe_specialist: 'viking_raider_specialist',
  mace_shield_specialist: 'scepter_orb_specialist',
  bludgeon_trauma_specialist: 'cataphract_specialist',
  warhammer_mallet_specialist: 'cataphract_specialist',
  tomahawk_specialist: 'pistol_cutlass_specialist',
  falx_specialist: 'kaad_chuek_specialist',
  shotel_specialist: 'kaad_chuek_specialist',
  khopesh_specialist: 'pistol_cutlass_specialist',
  eastern_saber_specialist: 'daisho_specialist',
  great_blade_specialist: 'zweihander_specialist',
  battery_conduit_specialist: 'manacore_staff_specialist',
  ordnance_munitions_specialist: 'artillery_battery_specialist',
  doc_spear_buckler: 'spear_buckler_specialist',
  doc_sword_buckler: 'sword_buckler_specialist',
  doc_boarder_cqc: 'pistol_cutlass_specialist',
  doc_limitanei_dart: 'legionary_specialist',
  doc_yeoman_warbow: 'longbow_specialist',
  doc_kyujutsu_yumi: 'longbow_specialist',
  doc_repeating_arbalest: 'repeating_arbalest_specialist',
  doc_outlaw_snap_volley: 'repeating_arbalest_specialist',
  doc_daisho_niten: 'daisho_specialist',
  doc_rapier_main_gauche: 'sword_buckler_specialist',
  doc_parthian_archer: 'mounted_archer_specialist',
  doc_legionary_scutum: 'legionary_specialist',
  doc_hoplite_aspis: 'phalanx_specialist',
  doc_hoplite_phalanx: 'phalanx_specialist',
  doc_chivalric_armizare: 'knightly_bastard_specialist',
  doc_rhomphaia_hook: 'kaad_chuek_specialist',
  doc_halberd_naginata_hook: 'kaad_chuek_specialist',
  doc_kaad_chuek_clinch: 'kaad_chuek_specialist',
  doc_huscarl_axe: 'viking_raider_specialist',
  doc_spellblade_conduit: 'scepter_orb_specialist',
  doc_hierophant_ward: 'scepter_orb_specialist',
  doc_nodachi_battojutsu: 'odachi_specialist',
  doc_syntagma_phalanx: 'phalanx_specialist',
  doc_cataphract_contus: 'cataphract_specialist',
  doc_warhammer_crusher: 'cataphract_specialist',
  doc_half_sword_mordhau: 'zweihander_specialist',
  doc_landsknecht_montante: 'zweihander_specialist',
  doc_bombardier_battery: 'artillery_battery_specialist',
  doc_astral_fulcrum: 'manacore_staff_specialist',
  doc_balmung_overdrive: 'balmung_overdrive_codex',
};

/**
 * Keyed lookup dictionary of all Bucket B Martial Codex definitions (`S-01`..`S-19`) by `featId` (including legacy aliases).
 */
export const SPECIALIST_STANCE_BY_FEAT_ID: Record<string, SpecialistStanceDefinition> = (() => {
  const map: Record<string, SpecialistStanceDefinition> = Object.fromEntries(
    ALL_MARTIAL_CODEX_STANCES.map((def) => [def.featId, def])
  );
  for (const [legacyId, canonicalId] of Object.entries(LEGACY_SPECIALIST_FEAT_ID_MAP)) {
    if (map[canonicalId] && !map[legacyId]) {
      map[legacyId] = map[canonicalId];
    }
  }
  return map;
})();

/**
 * Keyed lookup dictionary of all Bucket B Martial Codex definitions (`S-01`..`S-19`) by `stanceId`.
 */
export const SPECIALIST_STANCE_CATALOG: Record<string, SpecialistStanceDefinition> =
  Object.fromEntries(ALL_MARTIAL_CODEX_STANCES.map((def) => [def.stanceId, def]));

/**
 * Converts a `SpecialistStanceDefinition` into a `FrameFeatDefinition` entry for the Feat catalog.
 */
function buildFrameFeatFromStance(s: SpecialistStanceDefinition): FrameFeatDefinition {
  const align = SPECIALIST_V220_ALIGNMENT_BY_FEAT_ID[s.featId];
  const ruleP01GemSockets = s.isBespokeOverride
    ? []
    : align
      ? align.gemSockets
      : s.tier === 'I' || s.tier === 'II'
        ? [{ gemId: s.gemSockets[0].gemId, count: 1 }]
        : s.gemSockets.map((g) => ({ gemId: g.gemId, count: 1 }));
  const tradeOff =
    SPECIALIST_TRADEOFF_BY_FEAT_ID[s.featId] ||
    'Requires matching historical weapon pairing (Rule P-09; zero weight gates)';
  const prereqLabel = s.isBespokeOverride
    ? s.featId === 'twin_soul_codex'
      ? 'Intrinsic (Yawarakai-Te + Juuchi Yosamu)'
      : 'Intrinsic to PNSY Balmung Greatsword'
    : align?.prerequisiteLabel || 'Tier III Expert Martial Discipline';
  return {
    id: s.featId,
    nodeCode: s.nodeCode,
    catalogGroup: 'martial_codices',
    branchLabel: s.branchLabel,
    v23Id: SPECIALIST_V23_ID_BY_FEAT_ID[s.featId] || `doc_${s.featId}`,
    name: s.featName,
    tier: s.isBespokeOverride ? s.tier : 'IV',
    kind: 'interface',
    rootDomain: 'interface',
    subBranch: '1A_combat_records',
    requiredSkillId: s.skillId,
    requiredSkillLevel: 1,
    umbrella: s.umbrella,
    isSpecialistStance: true,
    isBespokeOverride: s.isBespokeOverride,
    prerequisiteFeatId: s.isBespokeOverride ? undefined : align?.prerequisiteFeatId,
    anyPrerequisiteFeatIds: s.isBespokeOverride ? undefined : align?.anyPrerequisiteFeatIds,
    prerequisiteLabel: prereqLabel,
    synergyCategory: s.synergyCategory,
    requiredEquipment: s.requiredEquipmentLabel,
    dualWieldRequirement:
      s.featId === 'twin_soul_codex'
        ? 'paired'
        : s.featId === 'daisho_specialist'
          ? 'both'
          : undefined,
    gainDescription: `${s.doctrineSummary} [Unlocks ${s.stanceName}]`,
    costDescription: s.isBespokeOverride
      ? `Bespoke Legendary Weapon Codex: ${s.requiredEquipmentLabel} · Trade-Off: ${tradeOff}`
      : `[${s.nodeCode}] Tier IV Specialist Codex (2G · Rule P-04 Prereq: ${prereqLabel} · Rule P-11 Single Active Codex) · ${s.requiredEquipmentLabel} · Trade-Off: ${tradeOff}`,
    tradeOffDescription: tradeOff,
    gemSockets: ruleP01GemSockets,
    unlocksDescription: `Requires: ${s.requiredEquipmentLabel}`,
    modifiers: {
      damageMult: s.passiveModifiers.damageMult,
      armorDurabilityDelta: s.passiveModifiers.stabilityBonusFlat,
      cooldownMult: 0.94,
    },
  };
}

/**
 * Converts the 18 unlockable Tier IV Historical Specialist Martial Codices (`S-01`..`S-18`, `2G` each)
 * into `FrameFeatDefinition` entries gated by their required Tier III `Expert` `MD-*` bridge (`Rule P-04`).
 */
export const SPECIALIST_FRAME_FEATS: FrameFeatDefinition[] = SPECIALIST_STANCE_LIST.map((s) =>
  buildFrameFeatFromStance(s)
);

/**
 * Bespoke `FrameFeatDefinition` entry for `S-19 Masamune & Muramasa Twin-Soul` (`0` Gems; intrinsic to paired Legendary katanas).
 */
export const TWIN_SOUL_CODEX_FEAT: FrameFeatDefinition = buildFrameFeatFromStance(
  TWIN_SOUL_CODEX_STANCE
);

/**
 * Bespoke `FrameFeatDefinition` entry for `S-19B Balmung Over-Drive Codex` (`0` Gems; intrinsic to `leg_balmung`).
 */
export const BALMUNG_OVERDRIVE_CODEX_FEAT: FrameFeatDefinition = buildFrameFeatFromStance(
  BALMUNG_OVERDRIVE_CODEX_STANCE
);

/**
 * Resolves the canonical functional weapon type and broad category for a weapon ID or definition.
 */
function resolveSlotWeaponProfile(weaponIdOrNull: string | null | undefined): {
  def: WeaponDefinition;
  baseId: string;
  category: WeaponCategory;
  functionalType: string;
} | null {
  if (!weaponIdOrNull) return null;
  const def = getWeaponDefinition(weaponIdOrNull);
  if (!def) return null;
  const { baseId } = parseEquipmentInstanceId(def.id);
  const category: WeaponCategory = def.category || 'Blades: Straight';
  const functionalType = resolveWeaponFunctionalType(
    baseId,
    category,
    def.weaponClass,
    def.name
  );
  return { def, baseId, category, functionalType };
}

/**
 * Checks whether a resolved weapon profile matches a Specialist Stance's functional type or category list.
 */
function matchesWeaponRequirement(
  profile: {
    def: WeaponDefinition;
    baseId: string;
    category: WeaponCategory;
    functionalType: string;
  } | null,
  allowedFunctionalTypes: string[],
  allowedCategories?: WeaponCategory[]
): boolean {
  if (!profile) return false;
  if (
    allowedFunctionalTypes.length > 0 &&
    allowedFunctionalTypes.some(
      (ft) => ft.trim().toLowerCase() === profile.functionalType.trim().toLowerCase()
    )
  ) {
    return true;
  }
  if (allowedCategories && allowedCategories.includes(profile.category)) {
    return true;
  }
  return false;
}

/**
 * Evaluates whether the pilot's currently equipped weapons (`slot1`, `slot2`, `slot3`)
 * satisfy a specific Specialist Stance definition by canonical functional weapon name.
 * Does not mutate `state: OrionState`.
 */
export function doesLoadoutMatchSpecialistStance(
  state: OrionState,
  stance: SpecialistStanceDefinition
): { matched: boolean; reason: string } {
  const eq = state.equipmentSlots;
  const slot1Id = eq?.slot1 || state.equippedWeapons?.[0] || null;
  const slot2Id = eq?.slot2 || null;
  const slot3Id = eq?.slot3 || null;

  const mainProfile = resolveSlotWeaponProfile(slot1Id);
  const sideProfile = resolveSlotWeaponProfile(slot2Id);

  if (stance.featId === 'twin_soul_codex') {
    const hasTwinSoul = hasMasamuneMuramasaTwinSoulEquipped(state);
    if (!hasTwinSoul) {
      return {
        matched: false,
        reason: `Requires ${stance.requiredEquipmentLabel}`,
      };
    }
    return {
      matched: true,
      reason: `${stance.stanceName} Active (Intrinsic Twin-Soul Codex)`,
    };
  }

  if (stance.requiredWeaponBaseId) {
    const hasRequiredBaseWeapon =
      mainProfile?.baseId === stance.requiredWeaponBaseId ||
      sideProfile?.baseId === stance.requiredWeaponBaseId;
    if (!hasRequiredBaseWeapon) {
      return {
        matched: false,
        reason: `Requires ${stance.requiredEquipmentLabel} equipped`,
      };
    }
    return {
      matched: true,
      reason: `${stance.stanceName} Active (Intrinsic Legendary Codex)`,
    };
  }

  if (
    !matchesWeaponRequirement(mainProfile, stance.mainFunctionalTypes, stance.mainCategories)
  ) {
    return {
      matched: false,
      reason: `Main Hand requires ${stance.requiredEquipmentLabel}`,
    };
  }

  // Check 2H-only vs Off-Hand pairing rules
  if (stance.requiresTwoHandMainOnly) {
    const is2HGrip =
      eq?.mainGrip === '2h' ||
      !slot2Id ||
      Boolean(mainProfile && isTwoHandWeapon(mainProfile.def));
    if (!is2HGrip) {
      return {
        matched: false,
        reason: `${stance.stanceName} requires Two-Handed (2H) grip on Main Hand.`,
      };
    }
  } else {
    const classIIAuxShieldTypes = new Set(['corona', 'mote', 'disc', 'rhom']);
    const slot2AllowedFunctionalTypes = stance.offhandFunctionalTypes.filter(
      (ft) => !classIIAuxShieldTypes.has(ft.trim().toLowerCase())
    );
    const auxProfile = stance.allowAuxSlot3Match ? resolveSlotWeaponProfile(slot3Id) : null;
    const sideIsClassIIAuxOnly = Boolean(
      sideProfile &&
        classIIAuxShieldTypes.has(sideProfile.functionalType.trim().toLowerCase())
    );
    const sideMatches =
      !sideIsClassIIAuxOnly &&
      matchesWeaponRequirement(
        sideProfile,
        slot2AllowedFunctionalTypes,
        stance.offhandCategories
      );
    const auxMatches = Boolean(
      auxProfile &&
        matchesWeaponRequirement(
          auxProfile,
          stance.offhandFunctionalTypes,
          stance.offhandCategories
        )
    );
    const fusedTwinBladeMatchesOffhand = Boolean(
      mainProfile?.baseId === 'leg_yawarakai_te' &&
        (eq?.installedLoreBoundRelics?.[slot1Id || ''] === 'leg_juuchi_yosamu' ||
          eq?.installedLoreBoundRelics?.leg_yawarakai_te === 'leg_juuchi_yosamu') &&
        stance.offhandFunctionalTypes.some(
          (ft) => ft.trim().toLowerCase() === 'katana'
        )
    );
    const singleOr2HOk = Boolean(
      (stance.allowsSingleOrTwoHandMain && !slot2Id) || fusedTwinBladeMatchesOffhand
    );

    if (!sideMatches && !auxMatches && !singleOr2HOk) {
      return {
        matched: false,
        reason: `Off-Hand / Aux requires ${stance.offhandFunctionalTypes.join(' / ')}`,
      };
    }
  }

  return {
    matched: true,
    reason: `${stance.stanceName} Active`,
  };
}

/**
 * Evaluates whether the pilot's currently equipped loadout satisfies a Specialist Feat's hardware requirement
 * for `doesPilotMeetFeatEquipmentRequirement` in `database/progression/index.ts`.
 * Does not mutate `state: OrionState`.
 */
export function doesPilotMeetSpecialistFeatRequirement(
  state: OrionState,
  featId: string
): { isSpecialistFeat: boolean; met: boolean; reason: string } {
  const stance = SPECIALIST_STANCE_BY_FEAT_ID[featId];
  if (!stance) {
    return { isSpecialistFeat: false, met: false, reason: '' };
  }
  const check = doesLoadoutMatchSpecialistStance(state, stance);
  return {
    isSpecialistFeat: true,
    met: check.matched,
    reason: check.matched ? stance.requiredEquipmentLabel : `Hardware Synergy: ${check.reason}`,
  };
}

/**
 * Returns all Specialist Stances whose feat is currently socketed by the pilot (or intrinsically active via `S-19 Balmung`)
 * AND whose weapon/loadout requirements are currently satisfied.
 * Does not mutate `state: OrionState`.
 */
export function getEligibleSpecialistStances(
  state: OrionState | undefined
): SpecialistStanceDefinition[] {
  if (!state) return [];
  const equippedFeats = state.equippedFeats || [];
  const seen = new Set<string>();
  const eligible: SpecialistStanceDefinition[] = [];

  // Check S-19B Balmung Over-Drive Codex & S-19 Masamune & Muramasa Twin-Soul intrinsic activation first
  const balmungCheck = doesLoadoutMatchSpecialistStance(state, BALMUNG_OVERDRIVE_CODEX_STANCE);
  if (balmungCheck.matched) {
    seen.add(BALMUNG_OVERDRIVE_CODEX_STANCE.featId);
    eligible.push(BALMUNG_OVERDRIVE_CODEX_STANCE);
  }
  const twinSoulCheck = doesLoadoutMatchSpecialistStance(state, TWIN_SOUL_CODEX_STANCE);
  if (twinSoulCheck.matched) {
    seen.add(TWIN_SOUL_CODEX_STANCE.featId);
    eligible.push(TWIN_SOUL_CODEX_STANCE);
  }

  for (const rawFeatId of equippedFeats) {
    const normId = LEGACY_SPECIALIST_FEAT_ID_MAP[rawFeatId] || rawFeatId;
    const stance = SPECIALIST_STANCE_BY_FEAT_ID[normId] || SPECIALIST_STANCE_BY_FEAT_ID[rawFeatId];
    if (!stance || seen.has(stance.featId)) continue;
    const check = doesLoadoutMatchSpecialistStance(state, stance);
    if (check.matched) {
      seen.add(stance.featId);
      eligible.push(stance);
    }
  }
  return eligible;
}

/**
 * Evaluates the pilot's socketed Feats and equipped loadout to determine if a Specialist Stance
 * is currently available and active. Automatically overlays any paired Tier V Grandmaster Capstone (`G-01`..`G-18`)
 * onto `stance.action2`/`action4`/`action5` when active.
 * Does not mutate `state: OrionState`.
 */
export function evaluateActiveSpecialistStance(
  state: OrionState | undefined
): ActiveSpecialistStanceEvaluation {
  if (!state) {
    return {
      active: false,
      available: false,
      mode: 'auto',
      stance: null,
      activeGrandmaster: null,
      statusReason: 'No active state',
      passiveModifiers: NEUTRAL_SPECIALIST_PASSIVE_MODIFIERS,
    };
  }

  const mode: 'auto' | 'base' =
    state.equipmentSlots?.stanceOverrideMode === 'base' ? 'base' : 'auto';
  const equippedFeats = state.equippedFeats || [];
  const eligible = getEligibleSpecialistStances(state);

  if (eligible.length > 0) {
    const preferredId = state.equipmentSlots?.selectedSpecialistStanceId;
    const chosenBase =
      (preferredId
        ? eligible.find(
            (s) => s.featId === preferredId || s.stanceId === preferredId
          )
        : undefined) || eligible[0];
    // Intrinsic Legendary overrides cannot be manually disabled
    const isActive = chosenBase.isBespokeOverride ? true : mode === 'auto';
    const activeGrandmaster = isActive
      ? evaluateActiveGrandmasterCapstone(state, chosenBase.featId)
      : null;
    const chosenStance: SpecialistStanceDefinition = activeGrandmaster
      ? {
          ...chosenBase,
          shortTag: `${chosenBase.nodeCode} + ${activeGrandmaster.nodeCode}`,
          action2: applyGrandmasterActionUpgrade(2, chosenBase.action2, activeGrandmaster),
          action4: applyGrandmasterActionUpgrade(4, chosenBase.action4, activeGrandmaster),
          action5: applyGrandmasterActionUpgrade(5, chosenBase.action5, activeGrandmaster),
        }
      : chosenBase;
    return {
      active: isActive,
      available: true,
      mode: chosenBase.isBespokeOverride ? 'auto' : mode,
      stance: chosenStance,
      activeGrandmaster,
      statusReason: isActive
        ? activeGrandmaster
          ? `${chosenStance.stanceName} + ${activeGrandmaster.name} (${activeGrandmaster.nodeCode})`
          : `${chosenStance.stanceName} (${chosenStance.shortTag})`
        : `${chosenStance.stanceName} Standby (Base Moveset Mode)`,
      passiveModifiers: isActive
        ? chosenStance.passiveModifiers
        : NEUTRAL_SPECIALIST_PASSIVE_MODIFIERS,
    };
  }

  let firstSocketedSpecialist: SpecialistStanceDefinition | null = null;
  let firstUnmetReason = '';

  for (const rawFeatId of equippedFeats) {
    const normId = LEGACY_SPECIALIST_FEAT_ID_MAP[rawFeatId] || rawFeatId;
    const stance = SPECIALIST_STANCE_BY_FEAT_ID[normId] || SPECIALIST_STANCE_BY_FEAT_ID[rawFeatId];
    if (!stance) continue;
    if (!firstSocketedSpecialist) {
      firstSocketedSpecialist = stance;
    }
    const check = doesLoadoutMatchSpecialistStance(state, stance);
    if (!check.matched && !firstUnmetReason) {
      firstUnmetReason = check.reason;
    }
  }

  return {
    active: false,
    available: false,
    mode,
    stance: firstSocketedSpecialist,
    statusReason: firstSocketedSpecialist
      ? `DORMANT (Rule P-09): ${firstUnmetReason}`
      : 'No Martial Codex Stance socketed',
    passiveModifiers: NEUTRAL_SPECIALIST_PASSIVE_MODIFIERS,
  };
}

/**
 * Sets the active combat stance from a drop-down selection (`'base'` for Base Weapon Moveset,
 * or a specific eligible Specialist Stance `featId` / `stanceId`).
 * Mutates `state: OrionState` (`state.equipmentSlots.stanceOverrideMode` and `selectedSpecialistStanceId`).
 */
export function setActiveSpecialistStance(
  state: OrionState,
  targetFeatOrBase: 'base' | string,
  ctx?: { say: (text: string) => void }
): 'auto' | 'base' {
  if (!state.equipmentSlots) return 'auto';
  if (!targetFeatOrBase || targetFeatOrBase === 'base') {
    state.equipmentSlots.stanceOverrideMode = 'base';
    state.equipmentSlots.selectedSpecialistStanceId = null;
    if (ctx) {
      ctx.say('STANCE OVERRIDE: BASE WEAPON MOVESET ACTIVE');
    }
    return 'base';
  }

  const eligible = getEligibleSpecialistStances(state);
  const matched = eligible.find(
    (s) => s.featId === targetFeatOrBase || s.stanceId === targetFeatOrBase
  );
  state.equipmentSlots.stanceOverrideMode = 'auto';
  state.equipmentSlots.selectedSpecialistStanceId = matched
    ? matched.featId
    : targetFeatOrBase;

  const evalRes = evaluateActiveSpecialistStance(state);
  if (ctx) {
    if (evalRes.active && evalRes.stance) {
      ctx.say(`STANCE DOCTRINE ENGAGED: ${evalRes.stance.stanceName.toUpperCase()}`);
    } else {
      ctx.say('STANCE OVERRIDE: BASE WEAPON MOVESET ACTIVE');
    }
  }
  return 'auto';
}

/**
 * Converts a `SpecialistStanceActionOverride` into a standard `ActionDefinition` entry
 * for seamless resolution in `getResolvedActionDescriptor` and `getResolvedCombatSkills`.
 */
export function buildActionDefinitionFromStanceOverride(
  actionNumber: 2 | 4 | 5,
  override: SpecialistStanceActionOverride
): ActionDefinition {
  const slot: 1 | 2 | 3 | 4 = actionNumber === 2 ? 1 : actionNumber === 4 ? 3 : 4;
  return {
    slot,
    name: override.name,
    description: override.description,
    tellDurationSec: override.tellDurationSec,
    actionDurationSec: override.actionDurationSec,
    cooldownSec: override.cooldownSec,
    heatCost: override.heatCost,
    damage: override.damage,
    damageType: override.damageType,
    damageFamily: override.damageFamily,
    range: override.range,
    isBlock: override.isBlock,
    isChargeable: override.isChargeable,
    maxChargeSec: override.maxChargeSec,
    ammoCount: override.ammoCount,
    noReload: true,
  };
}

/**
 * Toggles the pilot's `equipmentSlots.stanceOverrideMode` between `'auto'` (Active Specialist Doctrine)
 * and `'base'` (Base Weapon Moveset).
 * Mutates `state: OrionState` (`state.equipmentSlots.stanceOverrideMode`).
 */
export function toggleSpecialistStanceMode(
  state: OrionState,
  ctx?: { say: (text: string) => void }
): 'auto' | 'base' {
  if (!state.equipmentSlots) return 'auto';
  const current = state.equipmentSlots.stanceOverrideMode === 'base' ? 'base' : 'auto';
  if (current === 'auto') {
    return setActiveSpecialistStance(state, 'base', ctx);
  }
  const eligible = getEligibleSpecialistStances(state);
  return setActiveSpecialistStance(
    state,
    eligible[0]?.featId || state.equipmentSlots.selectedSpecialistStanceId || 'auto',
    ctx
  );
}

/**
 * Resolved `Rule P-10` Action 4 (`[Y]`) Defensive Mode and Precedence Hierarchy profile.
 */
export interface ResolvedAction4DefensiveProfile {
  /** Effective Action 4 defensive mode (`'block'` = Mode A Sustained Guard, `'parry'` = Mode B Active Timing Deflection) */
  mode: Action4DefensiveMode;
  /** True when the pilot's active loadout and feats actually provide a Guard, Parry, or P1/P2 defensive override on Action 4 (`[Y]`) */
  available: boolean;
  /** True only when the pilot's socketed defensive mastery feats + compatible loadout unlock manual switching between Guard (`Block`) and `Parry` */
  canManualSelect: boolean;
  /** Precedence priority tier (`1` = Legendary Balmung override, `2` = Single-Weapon Kaad Mastery replacement, `3` = Loadout/Feat Guard vs. Parry) */
  priorityTier: 1 | 2 | 3;
  /** Specific override identifier when Priority 1 (`'balmung_gram_counter'`), Priority 2 (`'kaad_iron_bind' | 'kaad_sanctified_palm'`), or Reverse-Grip Katana lock (`'reverse_grip_parry'`) is active */
  overrideKind:
    | 'none'
    | 'balmung_gram_counter'
    | 'kaad_iron_bind'
    | 'kaad_sanctified_palm'
    | 'reverse_grip_parry'
    | 'daisho_niten_parry';
  /** True when the LOADOUT Block/Parry mode toggle is locked by automatic loadout/feat resolution, Priority 1/2 override, or lack of a Guard/Parry weapon */
  isModeLocked: boolean;
  /** Short UI badge label for the LOADOUT Guard/Parry row */
  badgeLabel: string;
  /** Concise explanation of why Guard/Parry is auto-selected, manually unlocked, or unavailable */
  statusReason: string;
  /** Detailed mechanical summary for the LOADOUT inspector */
  summary: string;
  /** True when Reverse-Grip Dual Katana mastery can be toggled on the current loadout */
  canToggleReverseGripKatana: boolean;
  /** True when Reverse-Grip Dual Katana mode is currently active */
  reverseGripKatanaActive: boolean;
}

/**
 * Resolves the pilot's active `Action 4` (`[Y]`) defensive behavior under `Rule P-10`:
 * - **Priority 1 — Legendary Weapon Overrides (`S-19 Balmung Over-Drive Codex`)**: locks Action 4 (`[Y]`) to Gram Counter-Slash.
 * - **Priority 2 — Single-Weapon Mastery Overrides (`S-08 Kaad Chuek Grapple-Striker`)**: locks Action 4 (`[Y]`) to Iron-Bind Clinch or Sanctified Palm.
 * - **Priority 3 — Loadout & Feat Guard vs. Parry**: automatic swapping based on equipped items and active codex/feats, with manual selection gated by versatile defensive techniques (`M-03 Off-Hand Deflection`, `M-04 Attrition Riposte`, `M-05 Cleave Counter`, `S-05 Knightly Bastard-Sword`, `S-09 Huscarl Shield-Breaker`).
 * Does not mutate `state: OrionState`.
 */
export function resolveActiveAction4DefensiveMode(
  state: OrionState | undefined
): ResolvedAction4DefensiveProfile {
  if (!state) {
    return {
      mode: 'block',
      available: true,
      canManualSelect: false,
      priorityTier: 3,
      overrideKind: 'none',
      isModeLocked: true,
      badgeLabel: 'AUTO: GUARD [BLOCK]',
      statusReason: 'Auto-selected by default Shield/Melee loadout',
      summary:
        'Sustained Directional Guard (65%–85% mitigation while [Y] is held; 0.34s Perfect Block window).',
      canToggleReverseGripKatana: false,
      reverseGripKatanaActive: false,
    };
  }

  const eq = state.equipmentSlots;
  const slot1Id = eq?.slot1 || state.equippedWeapons?.[0] || null;
  const slot2Id = eq?.slot2 || null;
  const slot3Id = eq?.slot3 || null;
  const mainProfile = resolveSlotWeaponProfile(slot1Id);
  const sideProfile = resolveSlotWeaponProfile(slot2Id);
  const isAuxActive = Boolean(eq?.auxActive && slot3Id);
  const equippedFeats = state.equippedFeats || [];

  // Check Reverse-Grip Dual Katana eligibility (paired Katanas/Wakizashi + S-01 Daisho / M-09 Backstab Mastery)
  const hasReverseGripFeat =
    equippedFeats.includes('daisho_specialist') ||
    equippedFeats.includes('backstab_mastery') ||
    equippedFeats.includes('mast_reverse_grip_dual_katana');
  const isPairedKatanaLoadout = Boolean(
    mainProfile &&
      (mainProfile.functionalType === 'Katana' || mainProfile.functionalType === 'Wakizashi') &&
      ((sideProfile &&
        (sideProfile.functionalType === 'Katana' ||
          sideProfile.functionalType === 'Wakizashi')) ||
        (mainProfile.baseId === 'leg_yawarakai_te' &&
          (eq?.installedLoreBoundRelics?.[slot1Id || ''] === 'leg_juuchi_yosamu' ||
            eq?.installedLoreBoundRelics?.leg_yawarakai_te === 'leg_juuchi_yosamu')))
  );
  const canToggleReverseGripKatana = Boolean(hasReverseGripFeat && isPairedKatanaLoadout);
  const reverseGripKatanaActive = Boolean(
    canToggleReverseGripKatana && eq?.reverseGripKatana
  );

  // If Back Auxiliary Launcher is currently swapped into active Skill 4/5 ownership, Guard/Parry is temporarily suspended
  if (isAuxActive) {
    return {
      mode: 'block',
      available: false,
      canManualSelect: false,
      priorityTier: 3,
      overrideKind: 'none',
      isModeLocked: true,
      badgeLabel: 'UNAVAILABLE [AUX ACTIVE]',
      statusReason: 'Back Auxiliary Launcher owns Y [I] Hold (swap back via L [Q] Hold for Guard/Parry)',
      summary:
        'Auxiliary Dorsal Launcher is active and owns Action 4 [Y] Hold. Swap back to Main/Side weapons to engage Guard or Parry.',
      canToggleReverseGripKatana,
      reverseGripKatanaActive,
    };
  }

  // Priority 1 — Legendary Weapon Override (S-19 Balmung Over-Drive Codex)
  if (mainProfile?.baseId === 'leg_balmung' || sideProfile?.baseId === 'leg_balmung') {
    return {
      mode: 'parry',
      available: true,
      canManualSelect: false,
      priorityTier: 1,
      overrideKind: 'balmung_gram_counter',
      isModeLocked: true,
      badgeLabel: 'P1: GRAM COUNTER-SLASH [S-19]',
      statusReason: 'Auto-locked by S-19 Balmung Over-Drive Codex (Priority 1 Override)',
      summary:
        'Priority 1 Legendary Override (S-19 Balmung Over-Drive Codex): Action 4 [Y] is locked to Gram Counter-Slash (0.34s Perfect Block window negates 100% melee damage and auto-triggers a 180 BCU counter-slash with 1.5× Stagger).',
      canToggleReverseGripKatana: false,
      reverseGripKatanaActive: false,
    };
  }

  // Priority 2 — Single-Weapon Mastery Override (S-08 Kaad Chuek Grapple-Striker)
  const isSoloKaad =
    (mainProfile?.functionalType === 'Kaad' && !sideProfile) ||
    (!mainProfile && sideProfile?.functionalType === 'Kaad') ||
    (mainProfile?.functionalType === 'Kaad' && sideProfile?.functionalType === 'Kaad');
  if (isSoloKaad) {
    const hasKaadChuek =
      equippedFeats.includes('kaad_chuek_specialist') ||
      equippedFeats.includes('S-08');
    const hasSanctifiedPalm =
      equippedFeats.includes('mercy_strike') ||
      equippedFeats.includes('mast_kaad_sanctified_palm');
    const hasIronBind =
      hasKaadChuek ||
      equippedFeats.includes('arcane_ambush') ||
      equippedFeats.includes('mast_kaad_iron_bind');
    if (hasSanctifiedPalm) {
      return {
        mode: 'parry',
        available: true,
        canManualSelect: false,
        priorityTier: 2,
        overrideKind: 'kaad_sanctified_palm',
        isModeLocked: true,
        badgeLabel: 'P2: SANCTIFIED PALM [S-08]',
        statusReason: 'Auto-locked by Solo Kaad + S-08 Kaad Chuek Sanctified Palm (Priority 2)',
        summary:
          'Priority 2 Single-Weapon Mastery (S-08 Kaad Chuek: Sanctified Palm): Action 4 [Y] emits a harmonic concussive wave that cleanses 1 debuff and restores +18 Shield (disables sustained Block).',
        canToggleReverseGripKatana: false,
        reverseGripKatanaActive: false,
      };
    }
    if (hasIronBind) {
      return {
        mode: 'parry',
        available: true,
        canManualSelect: false,
        priorityTier: 2,
        overrideKind: 'kaad_iron_bind',
        isModeLocked: true,
        badgeLabel: 'P2: IRON-BIND CLINCH [S-08]',
        statusReason: 'Auto-locked by Solo Kaad + S-08 Kaad Chuek Grapple-Striker (Priority 2)',
        summary:
          'Priority 2 Single-Weapon Mastery (S-08 Kaad Chuek: Iron-Bind Clinch): Action 4 [Y] executes a close-range grapple pull + 1.2s root (disables sustained Block).',
        canToggleReverseGripKatana: false,
        reverseGripKatanaActive: false,
      };
    }
  }

  // Priority 3A — Strict Feat / Doctrine Locks (S-01 Daisho Reverse-Grip, S-12 Rapier & Main-Gauche, S-06 Hoplite Phalanx, Legendary Aegis)
  if (reverseGripKatanaActive) {
    return {
      mode: 'parry',
      available: true,
      canManualSelect: false,
      priorityTier: 3,
      overrideKind: 'reverse_grip_parry',
      isModeLocked: true,
      badgeLabel: 'AUTO: PARRY [S-01 REV-GRIP]',
      statusReason: 'Auto-locked to Parry by S-01 Daisho Reverse-Grip Mastery',
      summary:
        'S-01 Daisho Reverse-Grip Active: +18% attack tempo, +0.10s Parry window, +35% flank damage (-20% melee reach; sustained Block disabled).',
      canToggleReverseGripKatana,
      reverseGripKatanaActive: true,
    };
  }

  const activeStance = evaluateActiveSpecialistStance(state);
  const activeStanceFeatId = activeStance.active ? activeStance.stance?.featId : undefined;

  if (
    activeStanceFeatId === 'daisho_specialist' ||
    activeStanceFeatId === 'rapier_dagger_specialist'
  ) {
    const isDaisho = activeStanceFeatId === 'daisho_specialist';
    return {
      mode: 'parry',
      available: true,
      canManualSelect: false,
      priorityTier: 3,
      overrideKind: 'daisho_niten_parry',
      isModeLocked: true,
      badgeLabel: isDaisho ? 'AUTO: PARRY [S-01 DAISHO]' : 'AUTO: PARRY [S-12 MAIN-GAUCHE]',
      statusReason: `Auto-locked to Parry by ${activeStance.stance?.stanceName || 'Dual-Blade Codex'}`,
      summary: isDaisho
        ? 'S-01 Daisho Reverse-Grip Active: Action 4 [Y] uses Cross-Bind Parry (Juji-Dome, +0.10s window, +35% flank damage; sustained Block disabled).'
        : 'S-12 Rapier & Main-Gauche Duelist Active: Action 4 [Y] uses parrying dagger deflection (+0.09s Parry window & instant-crit Pierce Riposte; sustained Block disabled).',
      canToggleReverseGripKatana,
      reverseGripKatanaActive,
    };
  }

  // If the active Specialist Stance overrides Action 4 with a non-blocking ranged or caster tactical skill (S-13..S-17),
  // [Y] Hold executes that stance's ranged/tactical Skill 4 rather than forcing Guard or Parry.
  if (
    activeStance.active &&
    activeStance.stance &&
    activeStance.stance.action4.isBlock === false
  ) {
    const s = activeStance.stance;
    return {
      mode: 'block',
      available: false,
      canManualSelect: false,
      priorityTier: 3,
      overrideKind: 'none',
      isModeLocked: true,
      badgeLabel: `STANCE SKILL 4 [${s.action4.shortLabel}]`,
      statusReason: `${s.stanceName} binds Action 4 [Y] to ${s.action4.name}`,
      summary: `${s.shortTag} Active: Action 4 [Y] Hold executes ${s.action4.name} (${s.action4.description}) instead of blocking.`,
      canToggleReverseGripKatana,
      reverseGripKatanaActive,
    };
  }

  const hasAegisShield =
    mainProfile?.baseId === 'leg_aegis' || sideProfile?.baseId === 'leg_aegis';
  if (
    hasAegisShield ||
    activeStanceFeatId === 'phalanx_specialist'
  ) {
    const lockSource = hasAegisShield
      ? 'Legendary Aegis of the Gorgon'
      : activeStance.stance?.stanceName || 'S-06 Hoplite Phalanx Codex';
    return {
      mode: 'block',
      available: true,
      canManualSelect: false,
      priorityTier: 3,
      overrideKind: 'none',
      isModeLocked: true,
      badgeLabel: hasAegisShield ? 'AUTO: GUARD [AEGIS]' : 'AUTO: GUARD [S-06 PHALANX]',
      statusReason: `Auto-locked to Guard by ${lockSource}`,
      summary:
        'Mode A — Block (Sustained Directional Guard): Continuous frontal mitigation (75%–88%) while [Y] is held with initial 0.34s Perfect Block window.',
      canToggleReverseGripKatana,
      reverseGripKatanaActive,
    };
  }

  // Evaluate equipped weapon defensive capabilities
  const mainDef = slot1Id ? getWeaponDefinition(slot1Id) : undefined;
  const sideDef = slot2Id ? getWeaponDefinition(slot2Id) : undefined;
  const is2HGrip =
    eq?.mainGrip === '2h' || !slot2Id || Boolean(mainDef && isTwoHandWeapon(mainDef));
  const activeSideProfile = !is2HGrip ? sideProfile : null;
  const activeSideDef = !is2HGrip ? sideDef : undefined;

  const hasShieldEquipped = Boolean(
    mainProfile?.category === 'Shields' || activeSideProfile?.category === 'Shields'
  );
  const isMeleeCategory = (cat?: WeaponCategory) =>
    cat === 'Spears' ||
    cat === 'Impact & Axes' ||
    cat === 'Blades: Curved' ||
    cat === 'Blades: Straight';
  const hasMeleeParryWeapon = Boolean(
    (mainProfile && (isMeleeCategory(mainProfile.category) || mainDef?.canBlock)) ||
      (activeSideProfile &&
        (isMeleeCategory(activeSideProfile.category) || activeSideDef?.canBlock))
  );
  const hasOffHandDeflectionFeat = equippedFeats.some((f) =>
    ['off_hand_deflection', 'M-03', 'md_4_2_sidearm_twin_link', 'MD-4.2'].includes(f)
  );

  // Restrictive Availability Check: Pure ranged loadouts without a shield, melee weapon, or MD-4.2 / M-03 have neither Guard nor Parry
  if (!hasShieldEquipped && !hasMeleeParryWeapon && !hasOffHandDeflectionFeat) {
    const hasHeavyDrawEvasion = equippedFeats.some((f) =>
      ['md_5_3_heavy_draw_trajectory', 'MD-5.3'].includes(f)
    );
    return {
      mode: 'block',
      available: false,
      canManualSelect: false,
      priorityTier: 3,
      overrideKind: 'none',
      isModeLocked: true,
      badgeLabel: hasHeavyDrawEvasion
        ? 'EVASIVE STEP [MD-5.3]'
        : 'UNAVAILABLE [RANGED LOADOUT]',
      statusReason: hasHeavyDrawEvasion
        ? 'MD-5.3 unlocks Action 4 non-blocking evasive counter-step (isBlock: false)'
        : 'Requires an equipped Shield, Melee weapon, or MD-4.2 Sidearm Twin-Link feat',
      summary: hasHeavyDrawEvasion
        ? 'MD-5.3 Heavy Draw & Trajectory Mastery active: Action 4 [Y] executes a non-blocking evasive counter-step.'
        : 'Guard & Parry are restrictively unavailable on pure ranged loadouts without a Shield, Melee weapon, or MD-4.2 feat (Y [I] Hold executes Ranged Skill 4).',
      canToggleReverseGripKatana,
      reverseGripKatanaActive,
    };
  }

  // Check if socketed feats unlock manual selection between Guard (Block) and Parry
  const MANUAL_GUARD_PARRY_FEAT_NAMES: Record<string, string> = {
    md_1_2_shield_bash: 'MD-1.2 Shield Bash & Deflection',
    'MD-1.2': 'MD-1.2 Shield Bash & Deflection',
    md_2_3_versatile_grip: 'MD-2.3 Versatile Grip & Counter-Bind',
    'MD-2.3': 'MD-2.3 Versatile Grip & Counter-Bind',
    md_4_2_sidearm_twin_link: 'MD-4.2 Sidearm Twin-Link',
    'MD-4.2': 'MD-4.2 Sidearm Twin-Link',
    md_4_4_hybrid_steel_salvo: 'MD-4.4 Hybrid Steel & Salvo Synchronization',
    'MD-4.4': 'MD-4.4 Hybrid Steel & Salvo Synchronization',
    md_6_4a_cleave_counter_suppression: 'MD-6.4A Cleave Counter & Suppression',
    'MD-6.4A': 'MD-6.4A Cleave Counter & Suppression',
    off_hand_deflection: 'MD-4.2 Sidearm Twin-Link',
    'M-03': 'MD-4.2 Sidearm Twin-Link',
    attrition_riposte: 'MD-5.4 Cyclic Feed & Salvo Synchronization',
    'M-04': 'MD-5.4 Cyclic Feed & Salvo Synchronization',
    cleave_counter: 'MD-6.5A Salvo Link',
    'M-05': 'MD-6.5A Salvo Link',
    sword_buckler_specialist: 'S-01 Sword & Buckler Specialist',
    knightly_bastard_specialist: 'S-04 Knightly Bastard Specialist',
    viking_raider_specialist: 'S-07 Viking Raider Specialist',
  };
  const unlockingManualFeatId = equippedFeats.find(
    (f) => MANUAL_GUARD_PARRY_FEAT_NAMES[f] !== undefined
  );
  const canManualSelect = Boolean(unlockingManualFeatId);

  // Default automatic posture determined by equipped loadout:
  // - Equipped Shield -> Guard (Mode A: Block)
  // - Melee Weapon / Off-Hand Deflection without Shield -> Parry (Mode B: Parry)
  const autoDefaultMode: Action4DefensiveMode = hasShieldEquipped ? 'block' : 'parry';
  const effectiveMode: Action4DefensiveMode = canManualSelect
    ? eq?.action4Mode === 'block' || eq?.action4Mode === 'parry'
      ? eq.action4Mode
      : autoDefaultMode
    : autoDefaultMode;

  const unlockingFeatName = unlockingManualFeatId
    ? MANUAL_GUARD_PARRY_FEAT_NAMES[unlockingManualFeatId] || 'Defensive Mastery Feat'
    : null;

  if (effectiveMode === 'parry') {
    return {
      mode: 'parry',
      available: true,
      canManualSelect,
      priorityTier: 3,
      overrideKind: 'none',
      isModeLocked: !canManualSelect,
      badgeLabel: canManualSelect ? 'MANUAL: PARRY [0.34s]' : 'AUTO: PARRY [0.34s]',
      statusReason: canManualSelect
        ? `Manual Guard/Parry unlocked by ${unlockingFeatName}`
        : 'Auto-selected by Melee loadout (equip a Shield for Guard or socket M-03..M-05 / S-05 / S-09 for manual selection)',
      summary:
        'Mode B — Parry (Active Timing Deflection): Discrete 0.34s deflection window (cannot be held for continuous guard). Deflects 100% frontal damage, interrupts melee swings, and vents -12 Heat (0.28s whiff recovery).',
      canToggleReverseGripKatana,
      reverseGripKatanaActive,
    };
  }

  return {
    mode: 'block',
    available: true,
    canManualSelect,
    priorityTier: 3,
    overrideKind: 'none',
    isModeLocked: !canManualSelect,
    badgeLabel: canManualSelect ? 'MANUAL: GUARD [HOLD]' : 'AUTO: GUARD [HOLD]',
    statusReason: canManualSelect
      ? `Manual Guard/Parry unlocked by ${unlockingFeatName}`
      : 'Auto-selected by equipped Shield (swap to Melee without Shield for Parry or socket M-03..M-05 / S-05 / S-09 for manual selection)',
    summary:
      'Mode A — Block (Sustained Directional Guard): Continuous frontal mitigation (65%–85%) while [Y] is held (+4–7 Heat/sec drain, 68%–100% glide speed floor, initial 0.34s Perfect Block window).',
    canToggleReverseGripKatana,
    reverseGripKatanaActive,
  };
}

/**
 * Explicitly sets or toggles the pilot's `Action 4` (`[Y]`) defensive mode between `'block'` (Mode A)
 * and `'parry'` (Mode B) on the `LOADOUT` screen (`Rule P-10`) when unlocked by feats (`canManualSelect`).
 * Mutates `state: OrionState` (`state.equipmentSlots.action4Mode`).
 */
export function toggleLoadoutAction4Mode(
  state: OrionState,
  explicitMode?: Action4DefensiveMode,
  ctx?: { say: (text: string) => void }
): Action4DefensiveMode {
  if (!state.equipmentSlots) return 'block';
  const profile = resolveActiveAction4DefensiveMode(state);
  if (!profile.available) {
    ctx?.say(`GUARD / PARRY UNAVAILABLE: ${profile.statusReason.toUpperCase()}`);
    return profile.mode;
  }
  if (!profile.canManualSelect || profile.isModeLocked) {
    ctx?.say(`${profile.badgeLabel}: ${profile.statusReason.toUpperCase()}`);
    return profile.mode;
  }
  const nextMode: Action4DefensiveMode =
    explicitMode || (profile.mode === 'block' ? 'parry' : 'block');
  state.equipmentSlots.action4Mode = nextMode;
  ctx?.say(
    nextMode === 'parry'
      ? 'GUARD / PARRY [Y] SET TO PARRY (0.34s ACTIVE DEFLECTION · SUSTAINED GUARD DISABLED)'
      : 'GUARD / PARRY [Y] SET TO GUARD (SUSTAINED DIRECTIONAL BLOCK)'
  );
  return nextMode;
}

/**
 * Toggles Reverse-Grip Dual Katana mode (`state.equipmentSlots.reverseGripKatana`) when paired Katanas/Wakizashi
 * are equipped alongside `daisho_specialist` (`S-01`) or `backstab_mastery` (`M-09`).
 * Mutates `state: OrionState` (`state.equipmentSlots.reverseGripKatana` and `action4Mode`).
 */
export function toggleReverseGripKatanaMode(
  state: OrionState,
  ctx?: { say: (text: string) => void }
): boolean {
  if (!state.equipmentSlots) return false;
  const profile = resolveActiveAction4DefensiveMode(state);
  if (!profile.canToggleReverseGripKatana) {
    ctx?.say(
      'REVERSE-GRIP DUAL KATANA REQUIRES PAIRED KATANAS/WAKIZASHI + S-01 DAISHO OR M-09 BACKSTAB MASTERY'
    );
    return false;
  }
  const next = !state.equipmentSlots.reverseGripKatana;
  state.equipmentSlots.reverseGripKatana = next;
  if (next) {
    state.equipmentSlots.action4Mode = 'parry';
  }
  ctx?.say(
    next
      ? 'S-01 DAISHO REVERSE-GRIP ENGAGED (+18% TEMPO, +0.10s PARRY, -20% REACH, PARRY ONLY)'
      : 'STANDARD GRIP DUAL KATANA RESTORED'
  );
  return next;
}
