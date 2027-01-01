/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  ActionDefinition,
  DamageFamily,
  DamageType,
  LegendaryWeaponDefinition,
  MagitechArchitectureTier,
  MagitechWeaponDefinition,
  MeleeComboStepSpec,
  ModDomain,
  PuristResonancePassive,
  WeaponCategory,
  WeaponDefinition,
  WeaponTier,
  WeaponWeightClass,
} from '../../../types';
import {
  buildWeaponUniqueComboSequence as buildFunctionalTypeComboSequence,
  RangedBasicShotProfile,
  resolveRangedBasicShotProfile,
  WEAPON_BCU_REFERENCE,
} from './comboChoreography';
import {
  blade_curved_dadao,
  blade_curved_dao,
  blade_curved_falx,
  blade_curved_katana,
  blade_curved_khopesh,
  blade_curved_kilij,
  blade_curved_odachi,
  blade_curved_shotel,
  blade_curved_wakizashi,
  blade_straight_arming,
  blade_straight_bastard,
  blade_straight_cinquedea,
  blade_straight_executioner,
  blade_straight_falchion,
  blade_straight_flamberge,
  blade_straight_messer,
  blade_straight_spatha,
  blade_straight_zweihander,
  bow_composite,
  bow_compound,
  bow_flat,
  bow_great,
  bow_long,
  bow_recurve,
  bow_reflex,
  bow_self,
  bow_short,
  caster_arc,
  caster_beam,
  caster_blast,
  caster_bolt,
  caster_meteoric,
  caster_nova,
  caster_pulse,
  caster_stellar,
  caster_wave,
  impact_axe_battle,
  impact_axe_cudgel,
  impact_axe_hammer,
  impact_axe_labrys,
  impact_axe_mace,
  impact_axe_mallet,
  impact_axe_parashu,
  impact_axe_spike,
  impact_axe_tomahawk,
  launcher_bandolier,
  launcher_battery,
  launcher_kaad,
  launcher_pangao,
  launcher_plumbata,
  launcher_quiver,
  launcher_rack,
  launcher_sheaf,
  launcher_yebira,
  shield_buckler,
  shield_corona,
  shield_disc,
  shield_heater,
  shield_mote,
  shield_norman,
  shield_rhom,
  shield_scutum,
  shield_tower,
  spear_boar,
  spear_broad,
  spear_javelin,
  spear_lance,
  spear_partisan,
  spear_pike,
  spear_short,
  spear_spetum,
  spear_winged,
} from './base_sprites';

/**
 * Executes `getDamageFamily` (get damage family) in `builder.ts`.
 */
export function getDamageFamily(dt: DamageType): DamageFamily {
  return dt === 'Beam' || dt === 'Pulse' || dt === 'Wave' ? 'Energy' : 'Kinetic';
}

/**
 * Canonical 9 functional weapon types within each of the 8 Weapon Classes (`WeaponCategory`).
 * Both Customizable (`weaponTier: 'customizable'`) and Unique Magitech (`weaponTier: 'unique'`) weapons
 * share a functional weapon class within their parent category (e.g., `S-2 Turbine Khopesh` and `Khopesh`
 * are both in `Blades: Curved` ▸ `Khopesh`, with `Magitech` vs `Custom` as their subtype).
 */
export const WEAPON_FUNCTIONAL_TYPES_BY_CATEGORY: Record<WeaponCategory, readonly string[]> = {
  Shields: ['Buckler', 'Heater', 'Tower', 'Norman', 'Scutum', 'Corona', 'Mote', 'Disc', 'Rhom'],
  Bows: [
    'Self Bow',
    'Short Bow',
    'Flat Bow',
    'Recurve Bow',
    'Reflex Bow',
    'Composite Bow',
    'Long Bow',
    'Compound Bow',
    'Great Bow',
  ],
  Casters: [
    'Bolt Caster',
    'Beam Caster',
    'Arc Caster',
    'Pulse Caster',
    'Wave Caster',
    'Blast Caster',
    'Nova Caster',
    'Meteoric Caster',
    'Stellar Caster',
  ],
  Spears: [
    'Short Spear',
    'Winged Spear',
    'Javelin',
    'Spetum',
    'Broad Spear',
    'Partisan',
    'Pike',
    'Boar Spear',
    'Lance',
  ],
  'Impact & Axes': [
    'Cudgel',
    'Mace',
    'Spike',
    'Hammer',
    'Mallet',
    'Tomahawk',
    'Parashu',
    'Labrys',
    'Battle Axe',
  ],
  'Blades: Curved': [
    'Wakizashi',
    'Katana',
    'Khopesh',
    'Shotel',
    'Odachi',
    'Kilij',
    'Falx',
    'Dao',
    'Dadao',
  ],
  'Blades: Straight': [
    'Cinquedea',
    'Spatha',
    'Falchion',
    'Arming Sword',
    'Bastard Sword',
    'Messer',
    'Zweihander',
    'Flamberge',
    'Executioner Sword',
  ],
  'Carriers & Munitions': [
    'Bandolier',
    'Quiver',
    'Yebira',
    'Battery',
    'Sheaf',
    'Rack',
    'Plumbata',
    'Kaad',
    'Pangao',
  ],
};

const EXPLICIT_FUNCTIONAL_TYPE_BY_ID: Record<string, string> = {
  // Shields (Magitech Purist & Legacy Aliases)
  ti110_aegis_buckler: 'Buckler',
  aegis_charge_buckler: 'Buckler',
  buckler_shield: 'Buckler',
  heater_shield: 'Heater',
  bedivere_heater: 'Heater',
  pavise_shield: 'Tower',
  ti400_aegis_scutum: 'Scutum',
  utility_sanctum_font: 'Scutum',
  ti350_radiant_corona: 'Corona',
  cl150_ward_mote: 'Mote',
  vx10_eclipse_disc: 'Disc',
  leg_aegis: 'Scutum',
  aegis: 'Scutum',

  // Bows
  m300_cantabrian_recurve: 'Recurve Bow',
  m300_hasta: 'Recurve Bow',
  m450_arbalest_greatbow: 'Great Bow',
  m450_pilum: 'Great Bow',
  great_bow: 'Great Bow',

  // Casters
  n55_gladius: 'Bolt Caster',
  gladius_boltcaster: 'Bolt Caster',
  sv12_viper: 'Bolt Caster',
  sv18_serpent: 'Bolt Caster',
  sr440_shadowfang: 'Bolt Caster',
  sr910_longshot: 'Bolt Caster',
  b25_brushcutter: 'Bolt Caster',
  rs450_radiant_projector: 'Beam Caster',
  wz650_prism_lance: 'Beam Caster',
  vx700_ghost_rail: 'Beam Caster',
  wz800_arclight_cannon: 'Stellar Caster',
  arc950_starfall: 'Stellar Caster',
  cl500_absolution: 'Wave Caster',
  cl700_sanctifier: 'Beam Caster',
  wz450_sparkstrike: 'Arc Caster',
  arc_conductor: 'Pulse Caster',
  cl350_litany: 'Pulse Caster',
  m350_mauler: 'Blast Caster',
  m520_siege_mortar: 'Meteoric Caster',
  cl850_tempest: 'Meteoric Caster',
  arc900_nova_howitzer: 'Nova Caster',

  // Spears
  s3_viper_partisan: 'Partisan',
  short_spear: 'Short Spear',
  ls900_swordspear: 'Partisan',
  wz200_manacore_staff: 'Spetum',
  hl310_sarissa_pike: 'Pike',
  hl220_lightburst_lance: 'Lance',
  avalon_siege_lance: 'Bastard Sword',

  // Impact & Axes
  cl210_sanctum_mace: 'Mace',
  mace: 'Mace',
  hallowed_scepter: 'Mace',
  hand_axe: 'Tomahawk',
  b55_skjaldborg_axe: 'Battle Axe',
  siegebreaker: 'Battle Axe',

  // Blades: Curved
  s4_whisper_wakizashi: 'Wakizashi',
  s8_ghost_katana: 'Katana',
  leg_yawarakai_te: 'Katana',
  yawarakai_te: 'Katana',
  leg_juuchi_yosamu: 'Katana',
  juuchi_yosamu: 'Katana',
  s2_turbine_khopesh: 'Khopesh',
  khopesh: 'Khopesh',
  leg_lake_of_fire_knife: 'Khopesh',
  knives_of_the_lake_of_fire: 'Khopesh',
  s9_turbine_odachi: 'Odachi',
  b40_ripper_falx: 'Falx',

  // Blades: Straight
  s5_whisper_cinquedea: 'Cinquedea',
  s4_whisper_blade: 'Cinquedea',
  n60_limitanei_spatha: 'Spatha',
  n75_praetorian_spatha: 'Spatha',
  sv22_stiletto_spatha: 'Spatha',
  wz310_aether_spatha: 'Spatha',
  grace_edge: 'Spatha',
  tig_edge: 'Arming Sword',
  long_sword: 'Arming Sword',
  bedivere_sword: 'Arming Sword',
  hl110_dawnblade: 'Bastard Sword',
  leg_excalibur: 'Bastard Sword',
  excalibur: 'Bastard Sword',
  s6_phantom_messer: 'Messer',
  s6_phantom_edge: 'Messer',
  b80_doppelsoldner_greatsword: 'Zweihander',
  leg_balmung: 'Zweihander',
  balmung: 'Zweihander',
  straight_09_executioner: 'Executioner Sword',

  // Carriers & Munitions
  n20_rotary_bandolier: 'Bandolier',
  utility_phantom_shroud: 'Bandolier',
  m10_bodkin_quiver: 'Quiver',
  quiver: 'Quiver',
  vx15_ghost_yebira: 'Yebira',
  aether_catalyst: 'Battery',
  utility_arclight_capacitor: 'Battery',
  utility_aegis_pulse: 'Battery',
  utility_ichor_surge: 'Sheaf',
  utility_siege_brace: 'Sheaf',
  ln1200_avalanche: 'Rack',
  lg950_tomahawk: 'Battery',
  n12_plumbata_pod: 'Plumbata',
};

/**
 * Resolves the canonical functional weapon class within its parent `WeaponCategory`
 * so both Customizable and Unique Magitech weapons share the same functional class
 * (e.g., `S-2 Turbine Khopesh` and `Khopesh` both resolve to `'Khopesh'` under `'Blades: Curved'`).
 */
export function resolveWeaponFunctionalType(
  id: string,
  category: WeaponCategory,
  rawWeaponClass?: string,
  name?: string
): string {
  const cleanId = id.toLowerCase().split('::')[0];
  if (EXPLICIT_FUNCTIONAL_TYPE_BY_ID[cleanId]) {
    return EXPLICIT_FUNCTIONAL_TYPE_BY_ID[cleanId];
  }

  const allowed = WEAPON_FUNCTIONAL_TYPES_BY_CATEGORY[category] || [];
  const rawClsLower = (rawWeaponClass || '').trim().toLowerCase();
  const nameLower = (name || '').trim().toLowerCase();

  for (const ft of allowed) {
    const ftLower = ft.toLowerCase();
    if (rawClsLower === ftLower || nameLower === ftLower) {
      return ft;
    }
  }
  for (const ft of allowed) {
    const ftLower = ft.toLowerCase();
    if (
      nameLower.includes(ftLower) ||
      rawClsLower.includes(ftLower) ||
      (nameLower.length >= 4 && ftLower.includes(nameLower)) ||
      (rawClsLower.length >= 4 && ftLower.includes(rawClsLower))
    ) {
      return ft;
    }
  }

  return allowed[0] || rawWeaponClass || name || category;
}

/**
 * Resolves the canonical 8-category assignment (`WeaponCategory`) for any weapon ID or class (`docs/EQUIPMENT_AND_FEATS.md §1`).
 */
export function resolveWeaponCategory(
  id: string,
  weaponClass?: string,
  equipmentRole?: WeaponDefinition['equipmentRole'],
  explicitCategory?: WeaponCategory
): WeaponCategory {
  if (explicitCategory) return explicitCategory;
  const cleanId = id.toLowerCase();
  const cleanCls = (weaponClass || '').toLowerCase();

  // 1. Shields
  if (
    cleanId.startsWith('shield_') ||
    cleanId === 'ti110_aegis_buckler' ||
    cleanId === 'ti400_aegis_scutum' ||
    cleanId === 'ti350_radiant_corona' ||
    cleanId === 'vx10_eclipse_disc' ||
    cleanId === 'cl150_ward_mote' ||
    cleanId === 'aegis_charge_buckler' ||
    cleanId === 'buckler_shield' ||
    cleanId === 'heater_shield' ||
    cleanId === 'bedivere_heater' ||
    cleanId === 'pavise_shield' ||
    cleanId === 'leg_aegis' ||
    cleanId === 'aegis' ||
    equipmentRole === 'shield'
  ) {
    return 'Shields';
  }

  // 2. Bows (including M-300 Cantabrian Recurve & M-450 Arbalest Greatbow)
  if (
    cleanId.startsWith('bow_') ||
    cleanId === 'great_bow' ||
    cleanId === 'm300_cantabrian_recurve' ||
    cleanId === 'm450_arbalest_greatbow' ||
    cleanId === 'm300_hasta' ||
    cleanId === 'm450_pilum' ||
    cleanCls.includes('bow') ||
    cleanCls.includes('polybolos') ||
    cleanCls.includes('ballista')
  ) {
    return 'Bows';
  }

  // 8. Carriers & Munitions (including N-12 Plumbata Pod, M-10 Bodkin Quiver, N-20 Rotary Bandolier, VX-15 Ghost Yebira, LN-1200 Avalanche, LG-950 Tomahawk)
  if (
    cleanId.startsWith('carrier_') ||
    cleanId === 'quiver' ||
    cleanId === 'aether_catalyst' ||
    cleanId === 'n12_plumbata_pod' ||
    cleanId === 'm10_bodkin_quiver' ||
    cleanId === 'n20_rotary_bandolier' ||
    cleanId === 'vx15_ghost_yebira' ||
    cleanId === 'ln1200_avalanche' ||
    cleanId === 'lg950_tomahawk' ||
    equipmentRole === 'quiver' ||
    equipmentRole === 'catalyst' ||
    cleanCls.includes('rocket') ||
    cleanCls.includes('missile')
  ) {
    return 'Carriers & Munitions';
  }

  // 4. Spears (including S-3 Viper Partisan, LS-900 Swordspear, HL-310 Sarissa Pike, HL-220 Lightburst Lance, WZ-200 Manticore)
  if (
    cleanId.startsWith('spear_') ||
    cleanId === 'short_spear' ||
    cleanId === 's3_viper_partisan' ||
    cleanId === 'ls900_swordspear' ||
    cleanId === 'hl310_sarissa_pike' ||
    cleanId === 'hl220_lightburst_lance' ||
    cleanId === 'wz200_manacore_staff' ||
    cleanCls.includes('polearm') ||
    cleanCls.includes('lance') ||
    cleanCls.includes('spear') ||
    cleanCls.includes('pike') ||
    cleanCls.includes('partisan')
  ) {
    return 'Spears';
  }

  // 5. Impact & Axes (including B-55 Skjaldborg Axe & CL-210 Sanctum Mace)
  if (
    cleanId.startsWith('hafted_') ||
    cleanId === 'mace' ||
    cleanId === 'hand_axe' ||
    cleanId === 'b55_skjaldborg_axe' ||
    cleanId === 'cl210_sanctum_mace' ||
    cleanId === 'siegebreaker' ||
    cleanId === 'hallowed_scepter' ||
    cleanCls.includes('axe') ||
    cleanCls.includes('blunt') ||
    cleanCls.includes('mace') ||
    cleanCls.includes('hybrid staff') ||
    cleanCls.includes('hammer')
  ) {
    return 'Impact & Axes';
  }

  // 6. Blades: Curved (including S-9 Turbine Odachi, S-2 Turbine Khopesh, S-8 Ghost Katana, S-4 Whisper Wakizashi, B-40 Ripper Falx)
  if (
    cleanId.startsWith('curved_') ||
    cleanId === 's9_turbine_odachi' ||
    cleanId === 's2_turbine_khopesh' ||
    cleanId === 's8_ghost_katana' ||
    cleanId === 's4_whisper_wakizashi' ||
    cleanId === 'b40_ripper_falx' ||
    cleanId === 'khopesh' ||
    cleanId === 'leg_yawarakai_te' ||
    cleanId === 'yawarakai_te' ||
    cleanId === 'leg_juuchi_yosamu' ||
    cleanId === 'juuchi_yosamu' ||
    cleanId === 'leg_lake_of_fire_knife' ||
    cleanId === 'knives_of_the_lake_of_fire'
  ) {
    return 'Blades: Curved';
  }

  // 7. Blades: Straight (including N-60 Limitanei Spatha, N-75 Praetorian Spatha, HL-110 Dawnblade, S-6 Phantom Messer, SV-22 Stiletto, S-5 Whisper Cinquedea, B-80 Doppelsöldner Greatsword, WZ-310 Aether Spatha, Excalibur, Balmung)
  if (
    cleanId.startsWith('straight_') ||
    cleanId === 'n60_limitanei_spatha' ||
    cleanId === 'n75_praetorian_spatha' ||
    cleanId === 'hl110_dawnblade' ||
    cleanId === 's6_phantom_messer' ||
    cleanId === 'sv22_stiletto_spatha' ||
    cleanId === 's5_whisper_cinquedea' ||
    cleanId === 'b80_doppelsoldner_greatsword' ||
    cleanId === 'wz310_aether_spatha' ||
    cleanId === 'long_sword' ||
    cleanId === 'bedivere_sword' ||
    cleanId === 'tig_edge' ||
    cleanId === 's4_whisper_blade' ||
    cleanId === 's6_phantom_edge' ||
    cleanId === 'grace_edge' ||
    cleanId === 'leg_excalibur' ||
    cleanId === 'excalibur' ||
    cleanId === 'avalon_siege_lance' ||
    cleanId === 'leg_balmung' ||
    cleanId === 'balmung' ||
    equipmentRole === 'melee'
  ) {
    return 'Blades: Straight';
  }

  // 3. Casters (Bolters, Gatlings, Grenade Cannons, Beam/Pulse/Hybrid Rifles & Projectors)
  return 'Casters';
}

/**
 * Resolves the canonical `16x224` pixel-art vertical sprite strip (`launcher_*`) for each of the 9
 * functional weapon types within `Carriers & Munitions`.
 */
export function getCarrierLauncherStripForFunctionalType(functionalType: string): string {
  switch (functionalType) {
    case 'Bandolier':
      return launcher_bandolier;
    case 'Quiver':
      return launcher_quiver;
    case 'Yebira':
      return launcher_yebira;
    case 'Battery':
      return launcher_battery;
    case 'Sheaf':
      return launcher_sheaf;
    case 'Rack':
      return launcher_rack;
    case 'Plumbata':
      return launcher_plumbata;
    case 'Kaad':
      return launcher_kaad;
    case 'Pangao':
      return launcher_pangao;
    default:
      return launcher_quiver;
  }
}

/**
 * Resolves the dedicated `16x224` 14-row vertical pixel-art sprite strip for any `(category, functionalType)`
 * combination across all 72 canonical weapon archetypes (`8 Weapon Classes × 9 Functional Types`).
 */
export function getWeaponStripForFunctionalType(
  category: WeaponCategory,
  functionalType: string
): string {
  switch (category) {
    case 'Shields':
      switch (functionalType) {
        case 'Buckler':
          return shield_buckler;
        case 'Heater':
          return shield_heater;
        case 'Tower':
          return shield_tower;
        case 'Norman':
          return shield_norman;
        case 'Scutum':
          return shield_scutum;
        case 'Corona':
          return shield_corona;
        case 'Mote':
          return shield_mote;
        case 'Disc':
          return shield_disc;
        case 'Rhom':
          return shield_rhom;
        default:
          return shield_heater;
      }
    case 'Bows':
      switch (functionalType) {
        case 'Self Bow':
          return bow_self;
        case 'Short Bow':
          return bow_short;
        case 'Flat Bow':
          return bow_flat;
        case 'Recurve Bow':
          return bow_recurve;
        case 'Reflex Bow':
          return bow_reflex;
        case 'Composite Bow':
          return bow_composite;
        case 'Long Bow':
          return bow_long;
        case 'Compound Bow':
          return bow_compound;
        case 'Great Bow':
          return bow_great;
        default:
          return bow_great;
      }
    case 'Casters':
      switch (functionalType) {
        case 'Bolt Caster':
          return caster_bolt;
        case 'Beam Caster':
          return caster_beam;
        case 'Arc Caster':
          return caster_arc;
        case 'Pulse Caster':
          return caster_pulse;
        case 'Wave Caster':
          return caster_wave;
        case 'Blast Caster':
          return caster_blast;
        case 'Nova Caster':
          return caster_nova;
        case 'Meteoric Caster':
          return caster_meteoric;
        case 'Stellar Caster':
          return caster_stellar;
        default:
          return caster_bolt;
      }
    case 'Spears':
      switch (functionalType) {
        case 'Short Spear':
          return spear_short;
        case 'Winged Spear':
          return spear_winged;
        case 'Javelin':
          return spear_javelin;
        case 'Spetum':
          return spear_spetum;
        case 'Broad Spear':
          return spear_broad;
        case 'Partisan':
          return spear_partisan;
        case 'Pike':
          return spear_pike;
        case 'Boar Spear':
          return spear_boar;
        case 'Lance':
          return spear_lance;
        default:
          return spear_short;
      }
    case 'Impact & Axes':
      switch (functionalType) {
        case 'Cudgel':
          return impact_axe_cudgel;
        case 'Mace':
          return impact_axe_mace;
        case 'Spike':
          return impact_axe_spike;
        case 'Hammer':
          return impact_axe_hammer;
        case 'Mallet':
          return impact_axe_mallet;
        case 'Tomahawk':
          return impact_axe_tomahawk;
        case 'Parashu':
          return impact_axe_parashu;
        case 'Labrys':
          return impact_axe_labrys;
        case 'Battle Axe':
          return impact_axe_battle;
        default:
          return impact_axe_mace;
      }
    case 'Blades: Curved':
      switch (functionalType) {
        case 'Wakizashi':
          return blade_curved_wakizashi;
        case 'Katana':
          return blade_curved_katana;
        case 'Khopesh':
          return blade_curved_khopesh;
        case 'Shotel':
          return blade_curved_shotel;
        case 'Odachi':
          return blade_curved_odachi;
        case 'Kilij':
          return blade_curved_kilij;
        case 'Falx':
          return blade_curved_falx;
        case 'Dao':
          return blade_curved_dao;
        case 'Dadao':
          return blade_curved_dadao;
        default:
          return blade_curved_shotel;
      }
    case 'Blades: Straight':
      switch (functionalType) {
        case 'Cinquedea':
          return blade_straight_cinquedea;
        case 'Spatha':
          return blade_straight_spatha;
        case 'Falchion':
          return blade_straight_falchion;
        case 'Arming Sword':
          return blade_straight_arming;
        case 'Bastard Sword':
          return blade_straight_bastard;
        case 'Messer':
          return blade_straight_messer;
        case 'Zweihander':
          return blade_straight_zweihander;
        case 'Flamberge':
          return blade_straight_flamberge;
        case 'Executioner':
        case 'Executioner Sword':
          return blade_straight_executioner;
        default:
          return blade_straight_arming;
      }
    case 'Carriers & Munitions':
      return getCarrierLauncherStripForFunctionalType(functionalType);
  }
}

/**
 * Selects the default embedded Base64 `16x224` vertical sprite strip for a given `WeaponCategory`, `WeaponWeightClass`, and `functionalType`.
 */
export function getDefaultPlaceholderStripForCategory(
  category: WeaponCategory,
  _weightClass: WeaponWeightClass,
  id?: string,
  functionalType?: string
): string {
  const resolvedFt = functionalType || resolveWeaponFunctionalType(id || '', category);
  return getWeaponStripForFunctionalType(category, resolvedFt);
}

/**
 * Type contract for `MagitechWeaponSkillSeed` (magitech weapon skill seed) in `builder.ts`.
 */
export interface MagitechWeaponSkillSeed {
  name: string;
  desc: string;
  dmg?: number;
  cd?: number;
  heat?: number;
  dt?: DamageType;
  isBlock?: boolean;
}

/**
 * Type contract for `MagitechWeaponSeed` (magitech weapon seed) in `builder.ts`.
 */
export interface MagitechWeaponSeed {
  id: string;
  name: string;
  code?: string;
  legacyEpithet?: string;
  flavorText?: string;
  explicitEquipWeight?: number;
  gripMode?: '1H' | '2H' | 'VERSATILE' | 'DORSAL_CARRIER';
  allowOneHandGrip?: boolean;
  allowSideSlot?: boolean;
  featArchetype?: string;
  allowNativePairing?: boolean;
  allowedNativePairingTypes?: string[];
  donorArchetypeLabel?: string;
  pairingNote?: string;
  architectureTier?: MagitechArchitectureTier;
  openDomains?: ModDomain[];
  sealedDomains?: Record<ModDomain, string | null>;
  resonanceGemSlots?: 1;
  action1Signature?: string;
  puristResonance?: PuristResonancePassive;
  legendarySpec?: LegendaryWeaponDefinition;
  isLegendary?: boolean;
  category?: WeaponCategory;
  weaponTier?: WeaponTier;
  archetypeNumber?: string;
  weaponClass: string;
  primaryDamageType: DamageType;
  adaptiveDamageTypes?: [DamageType, DamageType];
  supportPulseOnHit?: {
    shieldRestore?: number;
    armorRestore?: number;
    heatVent?: number;
  };
  weightClass: WeaponWeightClass;
  baseAttackWeight?: number;
  baseAttackSpeed?: number;
  projectileWeight?: number;
  skillCount?: number;
  loadoutSlots: string[];
  equipmentRole: 'ranged' | 'melee' | 'shield' | 'catalyst' | 'quiver';
  handing?: '1-hand' | '2-hand' | 'off-hand-only' | 'buff-accessory';
  canBlock?: boolean;
  shieldClass?: 'physical' | 'advanced_energy';
  activeGuardDisruption?: number;
  guardPostureBonus?: number;
  guardConeBonusDeg?: number;
  armorProfile?: {
    durability: number;
    rating: number;
    threshold: number;
  };
  baseEnergyShieldPool?: number;
  energyChargeRatePerSec?: number;
  energyHeatEfficiencyRatio?: number;
  passiveShieldBonus?: number;
  passiveArmorBonus?: number;
  passiveLightBonus?: number;
  bladeTrailColor: string;
  identity: string;
  lore: string;
  shotsPerChain: number;
  damagePerShot: number;
  chainDurationSec: number;
  reloadDurationSec: number;
  range: number;
  customStripBase64?: string;
  isPlaceholderAsset?: boolean;
  futureAssetPlanned?: string;
  skills: [
    { name: string; desc: string },
    { name: string; dmg: number; cd: number; heat: number; dt?: DamageType; desc: string },
    { name: string; dmg: number; cd: number; heat: number; dt?: DamageType; desc: string },
    { name: string; dmg: number; cd: number; heat: number; dt?: DamageType; isBlock?: boolean; desc: string },
    { name: string; dmg: number; cd: number; heat: number; dt?: DamageType; desc: string }
  ];
}

/**
 * Runtime validation ensuring a physical component can only be installed into
 * an explicitly exposed domain on a Magitech Purist weapon (`Project Orion — Magitech Purist Weapon Overhaul.md` §5).
 */
export function canInstallComponentOnMagitech(
  weapon: Pick<
    MagitechWeaponDefinition,
    'weaponClass' | 'openDomains' | 'sealedDomains'
  >,
  componentWeaponClass: WeaponCategory,
  componentDomain: ModDomain,
  installedDomains: ReadonlySet<ModDomain>
): { ok: boolean; reason?: string } {
  if (componentWeaponClass !== weapon.weaponClass) {
    return { ok: false, reason: `Requires ${weapon.weaponClass} hardware.` };
  }
  if (!weapon.openDomains.includes(componentDomain)) {
    const sealedLabel =
      weapon.sealedDomains[componentDomain] ?? 'Factory-Sealed Assembly';
    return {
      ok: false,
      reason: `${componentDomain} is sealed (${sealedLabel}).`,
    };
  }
  if (installedDomains.has(componentDomain)) {
    return {
      ok: false,
      reason: `${componentDomain} mount is already occupied.`,
    };
  }
  return { ok: true };
}

/**
 * Executes `buildMagitechWeapon` (build magitech weapon) in `builder.ts`.
 */
export function buildMagitechWeapon(seed: MagitechWeaponSeed): WeaponDefinition {
  const resolvedCategory = resolveWeaponCategory(
    seed.id,
    seed.weaponClass,
    seed.equipmentRole,
    seed.category
  );
  const resolvedTier: WeaponTier = seed.weaponTier || 'unique';
  const resolvedFunctionalType = resolveWeaponFunctionalType(
    seed.id,
    resolvedCategory,
    seed.weaponClass,
    seed.name
  );
  const subtypeLabel =
    resolvedTier === 'legendary'
      ? 'Legendary'
      : resolvedTier === 'unique'
        ? 'Magitech'
        : 'Custom';
  const strip =
    seed.customStripBase64 ||
    getDefaultPlaceholderStripForCategory(
      resolvedCategory,
      seed.weightClass,
      seed.id,
      resolvedFunctionalType
    );

  const dt0 = seed.primaryDamageType;
  const dt1 = seed.skills[1].dt || dt0;
  const dt2 = seed.skills[2].dt || dt0;
  const dt3 = seed.skills[3].dt || (seed.canBlock ? 'Impact' : dt0);
  const dt4 = seed.skills[4].dt || dt0;

  const isPlch = seed.isPlaceholderAsset !== undefined ? seed.isPlaceholderAsset : false;
  const futurePlanned = isPlch
    ? seed.futureAssetPlanned ||
      `Dedicated custom ${resolvedCategory} (${seed.name}) sprite strip & hardpoint render planned. Currently using placeholder ${resolvedCategory.toLowerCase()} asset.`
    : undefined;
  const defaultStripRow = seed.customStripBase64
    ? 0
    : resolvedTier === 'legendary'
      ? 13
      : resolvedTier === 'unique'
        ? 12
        : 0;

  const defaultAttackWeight =
    seed.baseAttackWeight ??
    (seed.weightClass === 'heavy' ? 28 : seed.weightClass === 'medium' ? 16 : 9);
  const defaultAttackSpeed =
    seed.baseAttackSpeed ??
    (seed.weightClass === 'heavy' ? 0.85 : seed.weightClass === 'medium' ? 1.05 : 1.3);
  const defaultProjectileWeight =
    seed.projectileWeight ??
    (seed.equipmentRole === 'ranged' || seed.equipmentRole === 'quiver'
      ? seed.weightClass === 'heavy'
        ? 14
        : seed.weightClass === 'medium'
          ? 8
          : 4
      : undefined);

  const resolvedOpenDomains: ModDomain[] =
    resolvedTier === 'legendary'
      ? []
      : seed.openDomains ??
        (resolvedTier === 'unique' ? [] : ['CONTACT', 'DELIVERY', 'REGULATION']);
  const resolvedArchitectureTier: MagitechArchitectureTier | undefined =
    seed.architectureTier ??
    (resolvedTier === 'unique'
      ? resolvedOpenDomains.length === 0
        ? 'SEALED_MONOLITH'
        : resolvedOpenDomains.length === 1
          ? 'SEMI_SEALED_ASSEMBLY'
          : resolvedOpenDomains.length === 2
            ? 'MODULAR_FRAME_RELIC'
            : 'REFERENCE_PLATFORM'
      : undefined);

  const rawWeapon: WeaponDefinition = {
    id: seed.id,
    name: seed.name,
    code: seed.code,
    legacyEpithet: seed.legacyEpithet,
    flavorText: seed.flavorText,
    explicitEquipWeight: seed.explicitEquipWeight,
    gripMode: seed.gripMode,
    allowOneHandGrip:
      seed.allowOneHandGrip ??
      (seed.gripMode === 'VERSATILE' ? true : undefined),
    allowSideSlot: seed.allowSideSlot,
    featArchetype: seed.featArchetype,
    allowNativePairing: seed.allowNativePairing,
    allowedNativePairingTypes: seed.allowedNativePairingTypes,
    donorArchetypeLabel: seed.donorArchetypeLabel,
    pairingNote: seed.pairingNote,
    isLegendary: seed.isLegendary ?? (resolvedTier === 'legendary' ? true : undefined),
    legendarySpec: seed.legendarySpec,
    architectureTier: resolvedArchitectureTier,
    openDomains: resolvedOpenDomains,
    sealedDomains: seed.sealedDomains,
    resonanceGemSlots: resolvedTier === 'unique' ? 1 : undefined,
    action1Signature: seed.action1Signature || seed.skills[0].desc,
    puristResonance: seed.puristResonance,
    category: resolvedCategory,
    weaponTier: resolvedTier,
    archetypeNumber: seed.archetypeNumber,
    class: `${resolvedCategory} · ${resolvedFunctionalType} (${subtypeLabel}${
      seed.donorArchetypeLabel ? ` · ${seed.donorArchetypeLabel}` : ''
    })`,
    weaponClass: resolvedFunctionalType,
    skillCount: seed.skillCount,
    loadoutSlots: seed.loadoutSlots,
    adaptiveDamageTypes: seed.adaptiveDamageTypes,
    supportPulseOnHit: seed.supportPulseOnHit,
    equipmentRole: seed.equipmentRole,
    handing:
      seed.handing ||
      (seed.equipmentRole === 'shield' || seed.equipmentRole === 'catalyst'
        ? 'off-hand-only'
        : resolvedCategory === 'Bows' || seed.weightClass === 'heavy'
          ? '2-hand'
          : '1-hand'),
    weightClass: seed.weightClass,
    baseAttackWeight: defaultAttackWeight,
    baseAttackSpeed: defaultAttackSpeed,
    projectileWeight: defaultProjectileWeight,
    canBlock:
      seed.shieldClass === 'advanced_energy'
        ? false
        : Boolean(seed.canBlock || seed.equipmentRole === 'melee' || seed.equipmentRole === 'shield'),
    shieldClass: seed.shieldClass,
    activeGuardDisruption: seed.activeGuardDisruption,
    guardPostureBonus: seed.guardPostureBonus,
    guardConeBonusDeg: seed.guardConeBonusDeg,
    armorProfile: seed.armorProfile,
    baseEnergyShieldPool: seed.baseEnergyShieldPool,
    energyChargeRatePerSec: seed.energyChargeRatePerSec,
    energyHeatEfficiencyRatio: seed.energyHeatEfficiencyRatio,
    passiveShieldBonus: seed.passiveShieldBonus,
    passiveArmorBonus: seed.passiveArmorBonus,
    passiveLightBonus: seed.passiveLightBonus,
    bladeTrailColor: seed.bladeTrailColor,
    description: `${seed.identity} (${resolvedCategory} · ${resolvedFunctionalType} · Subtype: ${subtypeLabel}${
      seed.donorArchetypeLabel ? ` · Archetype: ${seed.donorArchetypeLabel}` : ''
    } · ${seed.explicitEquipWeight ? `${seed.explicitEquipWeight} WT · ` : ''}${seed.weightClass.toUpperCase()} load).`,
    lore: seed.lore,
    shotsPerChain: seed.shotsPerChain,
    damagePerShot: seed.damagePerShot,
    chainDurationSec: seed.chainDurationSec,
    reloadDurationSec: seed.reloadDurationSec,
    primaryDamageType: seed.primaryDamageType,
    variantStripBase64: strip,
    hardpointSprite: {
      base64: strip,
      cellWidth: 16,
      cellHeight: 16,
      col: 0,
      row: defaultStripRow,
      renderWidth: 14,
      renderHeight: 14,
      anchor: 'center',
      orientFromEast: true,
    },
    iconSprite: {
      base64: strip,
      cellWidth: 16,
      cellHeight: 16,
      col: 0,
      row: defaultStripRow,
      anchor: 'center',
    },
    isPlaceholderAsset: isPlch,
    futureAssetPlanned: futurePlanned,
    moveset: [
      {
        slot: 0,
        name: seed.skills[0].name,
        damageType: dt0,
        damageFamily: getDamageFamily(dt0),
        damage: seed.damagePerShot,
        tellDurationSec: seed.equipmentRole === 'melee' ? 0.14 : 0.12,
        actionDurationSec: seed.chainDurationSec,
        cooldownSec: 0,
        isChain: true,
        reloadDurationSec: seed.reloadDurationSec,
        heatCost: seed.weightClass === 'heavy' ? 10 : seed.weightClass === 'medium' ? 7 : 5,
        range: seed.range,
        description: seed.skills[0].desc,
      },
      {
        slot: 1,
        name: seed.skills[1].name,
        damageType: dt1,
        damageFamily: getDamageFamily(dt1),
        damage: seed.skills[1].dmg,
        tellDurationSec: 0.22,
        actionDurationSec: 0.35,
        cooldownSec: seed.skills[1].cd,
        heatCost: seed.skills[1].heat,
        range: Math.round(seed.range * 1.15),
        description: seed.skills[1].desc,
      },
      {
        slot: 2,
        name: seed.skills[2].name,
        damageType: dt2,
        damageFamily: getDamageFamily(dt2),
        damage: seed.skills[2].dmg,
        tellDurationSec: 0.28,
        actionDurationSec: 0.4,
        cooldownSec: seed.skills[2].cd,
        heatCost: seed.skills[2].heat,
        range: seed.range,
        description: seed.skills[2].desc,
      },
      {
        slot: 3,
        name: seed.skills[3].name,
        damageType: dt3,
        damageFamily: getDamageFamily(dt3),
        damage: seed.skills[3].dmg,
        tellDurationSec: seed.skills[3].isBlock ? 0.04 : 0.2,
        actionDurationSec: seed.skills[3].isBlock ? 0.2 : 0.38,
        cooldownSec: seed.skills[3].isBlock ? 0 : seed.skills[3].cd,
        isBlock: Boolean(seed.skills[3].isBlock),
        heatCost: seed.skills[3].heat,
        range: seed.skills[3].isBlock ? 24 : Math.round(seed.range * 0.9),
        description: seed.skills[3].desc,
      },
      {
        slot: 4,
        name: seed.skills[4].name,
        damageType: dt4,
        damageFamily: getDamageFamily(dt4),
        damage: seed.skills[4].dmg,
        tellDurationSec: 0.38,
        actionDurationSec: 0.65,
        cooldownSec: seed.skills[4].cd,
        heatCost: seed.skills[4].heat,
        range: Math.round(seed.range * 1.1),
        description: seed.skills[4].desc,
      },
    ],
  };

  return normalizeWeaponCombatFunctions(rawWeapon);
}

/**
 * Canonical Combat Tempo Constants anchored to a **Medium (`1.00×`)** deliberate tactical baseline
 * (`40–50%` slower than arcade pace) with a **Moderate `±30%` spread**
 * (`Light = +30%` faster rate / `0.77×` cycle duration; `Heavy = -30%` slower rate / `1.30×` cycle duration)
 * and **`[0.70×, 1.30×]`** stacked multiplier caps.
 */
export const COMBAT_TEMPO_CONSTANTS = {
  /** Hard lower bound on stacked speed/cooldown/tell multipliers (`-30%` from baseline) */
  MULTIPLIER_MIN: 0.7,
  /** Hard upper bound on stacked speed/cooldown/tell multipliers (`+30%` from baseline) */
  MULTIPLIER_MAX: 1.3,
  /** Cycle duration multiplier by weight class around Medium (`1.00×`) baseline */
  WEIGHT_CYCLE_SCALE: {
    light: 0.77, // +30% faster tempo (1 / 1.30)
    medium: 1.0, // 1.00x baseline
    heavy: 1.3, // -30% slower tempo
  } as const,
  /** Melee class cycle multiplier separating agile Curved Blades from deliberate Spears and heavy Impact & Axes */
  CATEGORY_MELEE_TEMPO_SCALE: {
    'Blades: Curved': 0.82,
    'Blades: Straight': 0.96,
    Spears: 1.12,
    Shields: 1.15,
    'Impact & Axes': 1.32,
  } as const,
  /** Ranged Basic Attack (`Slot 0`) per-shot cycle time in seconds (Medium = `0.34s` baseline, widened by subtype) */
  RANGED_BASIC_SHOT_SEC: {
    light: 0.26,
    medium: 0.34,
    heavy: 0.44,
    minFloor: 0.2,
    maxCap: 0.95,
  } as const,
  /** Melee Fluid Combo (`Slot 0`) per-strike cycle time in seconds (Medium = `0.45s` baseline, widened by weapon class) */
  MELEE_COMBO_STEP_SEC: {
    light: 0.35,
    medium: 0.45,
    heavy: 0.59,
    minFloor: 0.22,
    maxCap: 0.96,
  } as const,
  /** Bow Single-Shot Hold-to-Charge (`Slot 0`) full draw duration in seconds */
  BOW_FULL_DRAW_SEC: {
    light: 0.85,
    medium: 1.18,
    heavy: 1.6,
    minFloor: 0.7,
    maxCap: 1.9,
  } as const,
  /** Bow Single-Shot nock/reload duration in seconds */
  BOW_NOCK_RELOAD_SEC: {
    light: 0.7,
    medium: 0.95,
    heavy: 1.28,
  } as const,
  /** Tactical Skill (`Slots 1–4`) tell & action duration baselines by weight class */
  SKILL_TELL_SEC: {
    light: 0.24,
    medium: 0.32,
    heavy: 0.44,
    minFloor: 0.16,
    maxCap: 0.68,
  } as const,
  SKILL_ACTION_SEC: {
    light: 0.34,
    medium: 0.46,
    heavy: 0.62,
    minFloor: 0.24,
    maxCap: 0.88,
  } as const,
} as const;

/**
 * Resolves the weapon-class & functional-type melee cycle duration multiplier so Curved Blades,
 * Straight Blades, Spears, Shields, and Impact & Axes exhibit distinct combat rhythms.
 */
export function resolveCategoryMeleeTempoScale(
  category: WeaponCategory,
  functionalType: string
): number {
  const baseScale =
    COMBAT_TEMPO_CONSTANTS.CATEGORY_MELEE_TEMPO_SCALE[
      category as keyof typeof COMBAT_TEMPO_CONSTANTS.CATEGORY_MELEE_TEMPO_SCALE
    ] ?? 1.0;
  const ft = (functionalType || '').toLowerCase();
  if (
    ft.includes('dagger') ||
    ft.includes('kukri') ||
    ft.includes('shotel') ||
    ft.includes('sabre') ||
    ft.includes('short sword') ||
    ft.includes('buckler')
  ) {
    return Number((baseScale * 0.93).toFixed(3));
  }
  if (
    ft.includes('greatsword') ||
    ft.includes('great hammer') ||
    ft.includes('maul') ||
    ft.includes('halberd') ||
    ft.includes('poleaxe') ||
    ft.includes('lance') ||
    ft.includes('tower')
  ) {
    return Number((baseScale * 1.09).toFixed(3));
  }
  return baseScale;
}

/**
 * Resolves the ranged weapon subtype cadence multiplier separating rapid Bolt/Pulse/Plumbata weapons (`0.82x`),
 * mid-tempo Arc/Wave/Rack weapons (`1.14x`), and heavy Beam/Blast/Nova/Meteoric/Stellar artillery (`1.52x`).
 */
export function resolveRangedSubtypeTempoScale(
  category: WeaponCategory,
  functionalType: string
): number {
  const ft = (functionalType || '').toLowerCase();
  if (
    ft.includes('beam') ||
    ft.includes('blast') ||
    ft.includes('nova') ||
    ft.includes('meteoric') ||
    ft.includes('stellar') ||
    ft.includes('orbital') ||
    ft.includes('cannon') ||
    ft.includes('mortar')
  ) {
    return 1.52;
  }
  if (
    ft.includes('wave') ||
    ft.includes('arc') ||
    ft.includes('rack') ||
    ft.includes('battery') ||
    ft.includes('catalyst') ||
    ft.includes('bandolier')
  ) {
    return 1.14;
  }
  if (
    ft.includes('bolt') ||
    ft.includes('pulse') ||
    ft.includes('plumbata') ||
    ft.includes('kaad') ||
    ft.includes('dart') ||
    ft.includes('quiver') ||
    category === 'Carriers & Munitions'
  ) {
    return 0.82;
  }
  return 1.0;
}

/**
 * Clamps any cumulative speed, cooldown, tell, or passive mobility multiplier
 * into the canonical `[0.70, 1.30]` (`±30%`) band around the `1.00×` Medium baseline.
 */
export function clampTempoMultiplier(
  mult: number,
  min: number = COMBAT_TEMPO_CONSTANTS.MULTIPLIER_MIN,
  max: number = COMBAT_TEMPO_CONSTANTS.MULTIPLIER_MAX
): number {
  if (!Number.isFinite(mult)) return 1.0;
  return Math.max(min, Math.min(max, mult));
}

/**
 * Unified combat archetype descriptor derived from a weapon's canonical `WeaponCategory` (8 classes)
 * and `weaponClass` (9 functional types per class), eliminating hardcoded legacy weapon ID branches.
 */
export interface WeaponCombatArchetype {
  category: WeaponCategory;
  functionalType: string;
  weightClass: WeaponWeightClass;
  isShield: boolean;
  isTowerOrHeavyShield: boolean;
  isBucklerOrDiscShield: boolean;
  isBow: boolean;
  isSpearOrPolearm: boolean;
  isLanceOrPike: boolean;
  isImpactOrAxe: boolean;
  isAxe: boolean;
  isBluntOrStaff: boolean;
  isCurvedBlade: boolean;
  isHookBlade: boolean;
  isStraightBlade: boolean;
  isDaggerOrShortBlade: boolean;
  isGreatsword: boolean;
  isBlade: boolean;
  isMelee: boolean;
  isMeleeOrShield: boolean;
  isCarrierOrMunition: boolean;
  isQuiverOrBandolier: boolean;
  isCatalystOrBattery: boolean;
  isExplosiveOrdnance: boolean;
  isRapidCaster: boolean;
  isBeamOrStellarCaster: boolean;
  isHybridLanceOrStaff: boolean;
  hasShieldBypassEdge: boolean;
}

/**
 * Classifies any weapon definition (across all 72 Customizable and 29 Magitech weapons)
 * into its unified combat archetype using the 8 Weapon Classes and 9 Functional Types.
 */
export function classifyWeaponCombatArchetype(
  weapon?: Partial<WeaponDefinition> | null,
  fallbackId?: string
): WeaponCombatArchetype {
  const id = (weapon?.id || fallbackId || '').toLowerCase().split('::')[0];
  const category = resolveWeaponCategory(
    id,
    weapon?.weaponClass,
    weapon?.equipmentRole,
    weapon?.category
  );
  const functionalType = resolveWeaponFunctionalType(
    id,
    category,
    weapon?.weaponClass,
    weapon?.name
  );
  const weightClass: WeaponWeightClass = weapon?.weightClass || 'medium';

  const isShield = category === 'Shields' || weapon?.equipmentRole === 'shield';
  const isTowerOrHeavyShield =
    isShield &&
    (functionalType === 'Tower' ||
      functionalType === 'Scutum' ||
      functionalType === 'Norman' ||
      weightClass === 'heavy');
  const isBucklerOrDiscShield =
    isShield &&
    (functionalType === 'Buckler' ||
      functionalType === 'Disc' ||
      functionalType === 'Mote' ||
      functionalType === 'Corona' ||
      functionalType === 'Rhom');
  const isBow = category === 'Bows' || Boolean(weapon?.moveset?.[0]?.isChargeable);
  const isSpearOrPolearm = category === 'Spears';
  const isLanceOrPike =
    isSpearOrPolearm &&
    (functionalType === 'Lance' ||
      functionalType === 'Pike' ||
      functionalType === 'Boar Spear');
  const isImpactOrAxe = category === 'Impact & Axes';
  const isAxe =
    isImpactOrAxe &&
    (functionalType === 'Tomahawk' ||
      functionalType === 'Parashu' ||
      functionalType === 'Labrys' ||
      functionalType === 'Battle Axe');
  const isBluntOrStaff =
    (isImpactOrAxe && !isAxe) ||
    (isSpearOrPolearm &&
      (functionalType === 'Partisan' || functionalType === 'Spetum') &&
      weapon?.primaryDamageType === 'Wave');
  const isCurvedBlade = category === 'Blades: Curved';
  const isHookBlade =
    isCurvedBlade &&
    (functionalType === 'Khopesh' ||
      functionalType === 'Shotel' ||
      functionalType === 'Falx');
  const isStraightBlade = category === 'Blades: Straight';
  const isDaggerOrShortBlade =
    (isStraightBlade &&
      (functionalType === 'Cinquedea' || functionalType === 'Spatha')) ||
    (isCurvedBlade && functionalType === 'Wakizashi');
  const isGreatsword =
    (isStraightBlade &&
      (functionalType === 'Zweihander' ||
        functionalType === 'Flamberge' ||
        functionalType === 'Executioner Sword')) ||
    (isCurvedBlade && (functionalType === 'Odachi' || functionalType === 'Dadao'));
  const isBlade = isCurvedBlade || isStraightBlade;
  const isMelee =
    isSpearOrPolearm ||
    isImpactOrAxe ||
    isBlade ||
    weapon?.equipmentRole === 'melee';
  const isMeleeOrShield =
    !isBow && (isMelee || isShield || Boolean(weapon?.moveset?.[0]?.noReload));
  const isCarrierOrMunition = category === 'Carriers & Munitions';
  const isQuiverOrBandolier =
    isCarrierOrMunition &&
    (functionalType === 'Quiver' ||
      functionalType === 'Bandolier' ||
      functionalType === 'Yebira' ||
      functionalType === 'Sheaf' ||
      functionalType === 'Plumbata' ||
      functionalType === 'Kaad' ||
      weapon?.equipmentRole === 'quiver');
  const isCatalystOrBattery =
    isCarrierOrMunition &&
    (functionalType === 'Battery' ||
      functionalType === 'Pangao' ||
      weapon?.equipmentRole === 'catalyst');
  const isExplosiveOrdnance =
    (isCarrierOrMunition && functionalType === 'Rack') ||
    (category === 'Casters' &&
      (functionalType === 'Blast Caster' ||
        functionalType === 'Meteoric Caster' ||
        functionalType === 'Nova Caster')) ||
    weapon?.primaryDamageType === 'Blast';
  const isRapidCaster =
    category === 'Casters' &&
    (functionalType === 'Bolt Caster' ||
      functionalType === 'Arc Caster' ||
      functionalType === 'Pulse Caster');
  const isBeamOrStellarCaster =
    category === 'Casters' &&
    (functionalType === 'Beam Caster' ||
      functionalType === 'Wave Caster' ||
      functionalType === 'Stellar Caster');
  const isHybridLanceOrStaff =
    isLanceOrPike ||
    (isMelee &&
      (weapon?.primaryDamageType === 'Beam' || weapon?.primaryDamageType === 'Wave'));
  const hasShieldBypassEdge = isHookBlade || isDaggerOrShortBlade;

  return {
    category,
    functionalType,
    weightClass,
    isShield,
    isTowerOrHeavyShield,
    isBucklerOrDiscShield,
    isBow,
    isSpearOrPolearm,
    isLanceOrPike,
    isImpactOrAxe,
    isAxe,
    isBluntOrStaff,
    isCurvedBlade,
    isHookBlade,
    isStraightBlade,
    isDaggerOrShortBlade,
    isGreatsword,
    isBlade,
    isMelee,
    isMeleeOrShield,
    isCarrierOrMunition,
    isQuiverOrBandolier,
    isCatalystOrBattery,
    isExplosiveOrdnance,
    isRapidCaster,
    isBeamOrStellarCaster,
    isHybridLanceOrStaff,
    hasShieldBypassEdge,
  };
}

/**
 * Re-exported ranged basic shot profile resolver and BCU reference table.
 */
export { resolveRangedBasicShotProfile, WEAPON_BCU_REFERENCE };

/**
 * Re-exported RangedBasicShotProfile type contract.
 */
export type { RangedBasicShotProfile };

/**
 * Generates a weapon-unique, fluid, reload-free melee combo sequence (`2–5` steps)
 * anchored to the **Medium (`0.45s/strike`)** deliberate tempo baseline with a **Moderate `±30%` band**
 * (`Light = 0.35s/strike`, `Heavy = 0.59s/strike`).
 */
export function buildWeaponUniqueComboSequence(
  weaponId: string,
  category: WeaponCategory,
  functionalType: string,
  weightClass: WeaponWeightClass,
  baseRange: number
): MeleeComboStepSpec[] {
  const classTempoScale = resolveCategoryMeleeTempoScale(category, functionalType);
  const stepBaseSec = Number(
    (COMBAT_TEMPO_CONSTANTS.MELEE_COMBO_STEP_SEC[weightClass] * classTempoScale).toFixed(3)
  );
  return buildFunctionalTypeComboSequence(
    weaponId,
    category,
    functionalType,
    weightClass,
    baseRange,
    stepBaseSec,
    COMBAT_TEMPO_CONSTANTS.MELEE_COMBO_STEP_SEC.minFloor,
    COMBAT_TEMPO_CONSTANTS.MELEE_COMBO_STEP_SEC.maxCap
  );
}

/**
 * Resolves the appropriate multi-round salvo `ammoCount` and optional `internalCharges`
 * for any ranged skill (`Slots 1..4` / Actions 2–5).
 */
export function resolveSkillAmmoAndCharges(
  category: WeaponCategory,
  functionalType: string,
  slot: 1 | 2 | 3 | 4,
  skillName: string,
  skillDesc: string,
  isBlock?: boolean
): { ammoCount: number; internalCharges?: number; internalCycleSec?: number } {
  if (isBlock) return { ammoCount: 0 };
  const text = `${skillName} ${skillDesc} ${functionalType}`.toLowerCase();

  let ammoCount = slot === 4 ? 6 : slot === 2 ? 3 : slot === 1 ? 2 : 2;
  if (text.includes('nine') || text.includes('9-') || text.includes('rotary') || text.includes('melting point')) {
    ammoCount = 9;
  } else if (text.includes('seven') || text.includes('7-') || text.includes('storm') || text.includes('carpet')) {
    ammoCount = 7;
  } else if (
    text.includes('six') ||
    text.includes('6-') ||
    text.includes('swarm') ||
    text.includes('barrage') ||
    text.includes('avalanche') ||
    text.includes('saturation') ||
    text.includes('drum') ||
    text.includes('unload')
  ) {
    ammoCount = 6;
  } else if (text.includes('five') || text.includes('5-') || text.includes('volley') || text.includes('fan')) {
    ammoCount = 5;
  } else if (text.includes('four') || text.includes('4-') || text.includes('quad') || text.includes('salvo')) {
    ammoCount = 4;
  } else if (text.includes('three') || text.includes('3-') || text.includes('triple') || text.includes('burst')) {
    ammoCount = 3;
  } else if (text.includes('two') || text.includes('2-') || text.includes('double') || text.includes('twin')) {
    ammoCount = 2;
  } else if (
    text.includes('slug') ||
    text.includes('spike') ||
    text.includes('bodkin') ||
    text.includes('lance') ||
    text.includes('bore') ||
    text.includes('impale') ||
    text.includes('skewer') ||
    text.includes('snipe')
  ) {
    ammoCount = 1;
  }

  let internalCharges: number | undefined;
  let internalCycleSec: number | undefined;
  if (slot === 1 || (slot === 2 && ammoCount <= 2)) {
    internalCharges = category === 'Bows' ? 2 : ammoCount === 1 ? 3 : 2;
    internalCycleSec = category === 'Bows' ? 0.8 : 0.65;
  }

  return { ammoCount, internalCharges, internalCycleSec };
}

/**
 * Normalizes tactical skill damage, cooldowns, and heat costs (`Slots 1..4` / Actions 2–5)
 * against the canonical **Base Combat Unit (`1× BCU = 54`)** budget with weight-class and reach scaling.
 */
/**
 * Locked `BCU = 54` melee chain totals (`Action 1`) by weight class.
 */
export const MELEE_CHAIN_BCU_BY_WEIGHT: Record<WeaponWeightClass, number> = {
  light: 56,
  medium: 62,
  heavy: 70,
};

/**
 * Locked `BCU = 54` tactical skill damage budgets (`Actions 2–5`) for all 4 melee weapon classes.
 * Light (`0.92×`): `29 / 39 / 48 / 61`
 * Medium (`1.00×`): `31 / 42 / 52 / 66`
 * Heavy (`1.12×`): `35 / 47 / 58 / 74`
 */
export const MELEE_SKILL_BUDGET_BY_WEIGHT: Record<
  WeaponWeightClass,
  readonly [number, number, number, number]
> = {
  light: [29, 39, 48, 61],
  medium: [31, 42, 52, 66],
  heavy: [35, 47, 58, 74],
};

/**
 * Hard melee reach floor for all 9 `Spears` functional types (`> 36px` max non-spear melee range
 * for `Zweihander`, `Odachi`, and `Mallet`) and point-blank softening threshold (`< 18px`).
 */
export const SPEAR_HARD_REACH_FLOOR = 40;
export const SPEAR_POINT_BLANK_RADIUS_PX = 18;
export const SPEAR_POINT_BLANK_DAMAGE_MULT = 0.72;

const SPEC_SKILL_BUDGET_CATEGORIES = new Set<WeaponCategory>([
  'Blades: Curved',
  'Blades: Straight',
  'Spears',
  'Impact & Axes',
  'Bows',
  'Carriers & Munitions',
  'Casters',
]);

/**
 * Per-bow canonical full draw times (`maxChargeSec`) matching the Ranged & Magitech spec.
 */
const BOW_DRAW_SEC_BY_TYPE: Record<string, number> = {
  'Self Bow': 0.85,
  'Short Bow': 0.8,
  'Flat Bow': 0.9,
  'Recurve Bow': 1.1,
  'Reflex Bow': 1.05,
  'Composite Bow': 1.15,
  'Long Bow': 1.45,
  'Compound Bow': 1.35,
  'Great Bow': 1.6,
};

/**
 * Canonical doubled basic magazine sizes (`shotsPerChain`) for the 18 non-Bow ranged functional types.
 */
const RANGED_MAGAZINE_BY_TYPE: Record<string, number> = {
  // Carriers & Munitions (9)
  Bandolier: 16,
  Quiver: 12,
  Yebira: 12,
  Battery: 14,
  Sheaf: 10,
  Rack: 12,
  Plumbata: 16,
  Kaad: 16,
  Pangao: 8,
  // Casters (9)
  'Bolt Caster': 20,
  'Beam Caster': 12,
  'Arc Caster': 14,
  'Pulse Caster': 16,
  'Wave Caster': 12,
  'Blast Caster': 10,
  'Nova Caster': 10,
  'Meteoric Caster': 8,
  'Stellar Caster': 8,
};

function normalizeSkillBcuParameters(
  slotIdx: 1 | 2 | 3 | 4,
  weightClass: WeaponWeightClass,
  rawSkill: ActionDefinition,
  normalizedBaseRange: number,
  category: WeaponCategory = 'Blades: Straight'
): { damage: number; cooldownSec: number; heatCost: number; range: number } {
  const wScale = weightClass === 'heavy' ? 1.12 : weightClass === 'light' ? 0.92 : 1.0;
  const isMeleeSpecClass = SPEC_SKILL_BUDGET_CATEGORIES.has(category);

  if (slotIdx === 3 && rawSkill.isBlock) {
    const riposteDmg = isMeleeSpecClass
      ? MELEE_SKILL_BUDGET_BY_WEIGHT[weightClass][2]
      : Math.round(WEAPON_BCU_REFERENCE * 0.45 * wScale);
    return {
      damage: riposteDmg,
      cooldownSec: 0,
      heatCost: weightClass === 'heavy' ? 5 : 4,
      range: category === 'Spears' ? SPEAR_HARD_REACH_FLOOR : 24,
    };
  }

  // Class identity modifiers: differentiate role payoffs instead of identical Action 5 nukes
  const classDmgMult =
    category === 'Impact & Axes'
      ? 1.1
      : category === 'Blades: Curved'
        ? 0.92
        : category === 'Shields'
          ? 0.88
          : category === 'Carriers & Munitions'
            ? 0.94
            : 1.0;
  const classCdMult =
    category === 'Blades: Curved'
      ? 0.88
      : category === 'Shields'
        ? 0.85
        : category === 'Carriers & Munitions'
          ? 0.9
          : category === 'Impact & Axes'
            ? 1.1
            : 1.0;
  const classHeatDelta =
    category === 'Impact & Axes'
      ? 3
      : category === 'Casters'
        ? 2
        : category === 'Blades: Curved' || category === 'Shields'
          ? -2
          : 0;
  const classRangeMult =
    category === 'Spears' ? 1.1 : category === 'Bows' ? 1.06 : 1.0;

  let damage: number;
  if (isMeleeSpecClass) {
    damage = MELEE_SKILL_BUDGET_BY_WEIGHT[weightClass][slotIdx - 1];
  } else {
    const targetBcuMult =
      slotIdx === 1 ? 0.54 : slotIdx === 2 ? 0.68 : slotIdx === 3 ? 0.46 : 0.78;
    const bcuTargetDmg = Math.round(
      WEAPON_BCU_REFERENCE * targetBcuMult * wScale * classDmgMult
    );
    const blendedDmg = Math.round(bcuTargetDmg * 0.8 + rawSkill.damage * 0.2);
    const minDmg = Math.round(bcuTargetDmg * 0.9);
    const maxDmg = Math.round(bcuTargetDmg * 1.1);
    damage = Math.max(minDmg, Math.min(maxDmg, blendedDmg));
  }

  const cdBounds: Record<1 | 2 | 3 | 4, [number, number]> = {
    1: [3.8, 6.4],
    2: [6.8, 10.8],
    3: [4.8, 7.0],
    4: [11.5, 16.5],
  };
  const [cdMin, cdMax] = cdBounds[slotIdx];
  const scaledCd = Number((rawSkill.cooldownSec * 1.25 * classCdMult).toFixed(2));
  const cooldownSec = Math.max(cdMin, Math.min(cdMax, scaledCd));

  const heatBounds: Record<1 | 2 | 3 | 4, [number, number]> = {
    1: [9, 17],
    2: [15, 25],
    3: [9, 15],
    4: [22, 32],
  };
  const [heatMin, heatMax] = heatBounds[slotIdx];
  const heatCost = Math.max(
    heatMin,
    Math.min(heatMax, Math.round(rawSkill.heatCost + classHeatDelta))
  );

  const rangeScale =
    (slotIdx === 1 ? 1.12 : slotIdx === 2 ? 1.2 : slotIdx === 3 ? 0.9 : 1.28) *
    classRangeMult;
  const range = Math.max(20, Math.round(normalizedBaseRange * rangeScale));

  return { damage, cooldownSec, heatCost, range };
}

/**
 * Normalizes any `WeaponDefinition` to enforce the canonical combat overhaul, deliberate tempo rules,
 * and strict **Base Combat Unit (`1× BCU = 54`)** parity across all 101 weapons:
 * 1. `Bows`: Single-shot hold-to-charge weapons (`shotsPerChain = 1`, `isChargeable = true` on Slot 0, Medium draw = `1.15s` with `±30%` spread, Full Draw = `1.85×` base damage).
 * 2. `Melee & Shields`: Never reload (`noReload = true`, `reloadDurationSec = 0`), fluid functional-type combo sequence anchored to Medium (`0.45s/strike`) with `±30%` spread, full chain normalized to BCU budget.
 * 3. `Ranged Weapons`: 100% increase (`2×`) on Basic Attack (`Slot 0`) ammo (`shotsPerChain`), per-shot cadence decoupled from magazine size and anchored to Medium (`0.34s/shot` with `±30%` spread), reference salvo normalized to BCU budget, reload strictly on Slot 0 (`noReload = true` on Slots 1–4).
 */
export interface V21ShieldCatalogOverride {
  shieldClass: 'physical' | 'advanced_energy';
  explicitEquipWeight: number;
  weightClass: WeaponWeightClass;
  upkeepPerSec: number;
  actionEnergyCost: number;
  armorProfile?: { durability: number; rating: number; threshold: number };
  activeGuardDisruption?: number;
  guardPostureBonus?: number;
  guardConeBonusDeg?: number;
  baseEnergyShieldPool?: number;
  shieldAbsorptionRatio?: number;
  shieldBreakCooldownSec?: number;
  energyChargeRatePerSec?: number;
  energyHeatEfficiencyRatio?: number;
}

/**
 * Canonical Class II Energy Shield Redux & Class III Physical Shield catalog specification.
 * Class II (`slot3` `Aux` only, `0` actions) routes Layer 1 absorption directly to Reactor Energy via `shieldAbsorptionRatio`
 * with per-model Break Cooldowns (`Mote 2.5s`, `Disc 2.0s`, `Corona 3.0s`, `Rhom 4.0s`) and zero separate Shield HP pool.
 */
export const V21_SHIELD_CATALOG_OVERRIDES: Record<string, V21ShieldCatalogOverride> = {
  // Class II: Advanced Energy Shields (7 items, slot3 Aux only, 0 active skills, 2.5-4.5 E/s upkeep)
  shield_07_mote: {
    shieldClass: 'advanced_energy',
    explicitEquipWeight: 6,
    weightClass: 'light',
    upkeepPerSec: 2.5,
    actionEnergyCost: 0,
    shieldAbsorptionRatio: 0.95,
    shieldBreakCooldownSec: 2.5,
  },
  cl150_ward_mote: {
    shieldClass: 'advanced_energy',
    explicitEquipWeight: 6,
    weightClass: 'light',
    upkeepPerSec: 3.0,
    actionEnergyCost: 0,
    shieldAbsorptionRatio: 0.95,
    shieldBreakCooldownSec: 2.5,
  },
  shield_08_disc: {
    shieldClass: 'advanced_energy',
    explicitEquipWeight: 7,
    weightClass: 'light',
    upkeepPerSec: 3.0,
    actionEnergyCost: 0,
    shieldAbsorptionRatio: 0.85,
    shieldBreakCooldownSec: 2.0,
  },
  vx10_eclipse_disc: {
    shieldClass: 'advanced_energy',
    explicitEquipWeight: 6,
    weightClass: 'light',
    upkeepPerSec: 3.0,
    actionEnergyCost: 0,
    shieldAbsorptionRatio: 0.85,
    shieldBreakCooldownSec: 2.0,
  },
  shield_06_corona: {
    shieldClass: 'advanced_energy',
    explicitEquipWeight: 11,
    weightClass: 'medium',
    upkeepPerSec: 3.6,
    actionEnergyCost: 0,
    shieldAbsorptionRatio: 0.72,
    shieldBreakCooldownSec: 3.0,
  },
  ti350_radiant_corona: {
    shieldClass: 'advanced_energy',
    explicitEquipWeight: 11,
    weightClass: 'medium',
    upkeepPerSec: 3.6,
    actionEnergyCost: 0,
    shieldAbsorptionRatio: 0.72,
    shieldBreakCooldownSec: 3.0,
  },
  shield_09_rhom: {
    shieldClass: 'advanced_energy',
    explicitEquipWeight: 18,
    weightClass: 'heavy',
    upkeepPerSec: 4.5,
    actionEnergyCost: 0,
    shieldAbsorptionRatio: 0.62,
    shieldBreakCooldownSec: 4.0,
  },

  // Class III: Physical Shields (8 canonical items + 2 starting aliases, 1H slot1/slot2, 5 active skills, 0.5-1.0 E/s upkeep)
  shield_01_buckler: {
    shieldClass: 'physical',
    explicitEquipWeight: 5,
    weightClass: 'light',
    upkeepPerSec: 0.5,
    actionEnergyCost: 4,
    armorProfile: { durability: 35, rating: 2, threshold: 1 },
    activeGuardDisruption: 8,
    guardPostureBonus: 10,
  },
  ti110_aegis_buckler: {
    shieldClass: 'physical',
    explicitEquipWeight: 5,
    weightClass: 'light',
    upkeepPerSec: 0.5,
    actionEnergyCost: 4,
    armorProfile: { durability: 42, rating: 3, threshold: 2 },
    activeGuardDisruption: 10,
    guardPostureBonus: 15,
  },
  shield_02_heater: {
    shieldClass: 'physical',
    explicitEquipWeight: 10,
    weightClass: 'medium',
    upkeepPerSec: 0.7,
    actionEnergyCost: 4,
    armorProfile: { durability: 65, rating: 4, threshold: 3 },
    activeGuardDisruption: 11,
    guardPostureBonus: 22,
  },
  heater_shield: {
    shieldClass: 'physical',
    explicitEquipWeight: 10,
    weightClass: 'medium',
    upkeepPerSec: 0.7,
    actionEnergyCost: 4,
    armorProfile: { durability: 65, rating: 4, threshold: 3 },
    activeGuardDisruption: 11,
    guardPostureBonus: 22,
  },
  shield_04_norman: {
    shieldClass: 'physical',
    explicitEquipWeight: 13,
    weightClass: 'medium',
    upkeepPerSec: 0.7,
    actionEnergyCost: 4,
    armorProfile: { durability: 80, rating: 5, threshold: 3 },
    activeGuardDisruption: 12,
    guardPostureBonus: 28,
    guardConeBonusDeg: 15,
  },
  shield_05_scutum: {
    shieldClass: 'physical',
    explicitEquipWeight: 19,
    weightClass: 'heavy',
    upkeepPerSec: 1.0,
    actionEnergyCost: 4,
    armorProfile: { durability: 115, rating: 7, threshold: 5 },
    activeGuardDisruption: 15,
    guardPostureBonus: 40,
  },
  ti400_aegis_scutum: {
    shieldClass: 'physical',
    explicitEquipWeight: 18,
    weightClass: 'heavy',
    upkeepPerSec: 1.0,
    actionEnergyCost: 4,
    armorProfile: { durability: 130, rating: 8, threshold: 6 },
    activeGuardDisruption: 16,
    guardPostureBonus: 48,
  },
  shield_03_tower: {
    shieldClass: 'physical',
    explicitEquipWeight: 22,
    weightClass: 'heavy',
    upkeepPerSec: 1.0,
    actionEnergyCost: 4,
    armorProfile: { durability: 145, rating: 9, threshold: 6 },
    activeGuardDisruption: 18,
    guardPostureBonus: 55,
  },
  pavise_shield: {
    shieldClass: 'physical',
    explicitEquipWeight: 22,
    weightClass: 'heavy',
    upkeepPerSec: 1.0,
    actionEnergyCost: 4,
    armorProfile: { durability: 145, rating: 9, threshold: 6 },
    activeGuardDisruption: 18,
    guardPostureBonus: 55,
  },
  leg_aegis: {
    shieldClass: 'physical',
    explicitEquipWeight: 14,
    weightClass: 'heavy',
    upkeepPerSec: 1.0,
    actionEnergyCost: 0,
    armorProfile: { durability: 165, rating: 14, threshold: 10 },
    activeGuardDisruption: 16,
    guardPostureBonus: 9999,
  },
};

/**
 * Resolves the canonical Energy System v2.1 §2.1 constant upkeep (`upkeepPerSec`) and
 * baseline Action 1 burst energy cost (`actionEnergyCost`) for any weapon archetype.
 */
export function resolveWeaponEnergyProfile(
  weapon: Pick<
    WeaponDefinition,
    'id' | 'category' | 'weaponClass' | 'weightClass' | 'shieldClass' | 'equipmentRole'
  >
): {
  upkeepPerSec: number;
  action1EnergyCost: number;
  channelEnergyPerSec?: number;
  skillEnergyCosts: [number, number, number, number];
} {
  const cleanId = (weapon.id || '').toLowerCase().split('::')[0];
  const shieldSpec = V21_SHIELD_CATALOG_OVERRIDES[cleanId];
  if (shieldSpec) {
    if (shieldSpec.shieldClass === 'advanced_energy') {
      return {
        upkeepPerSec: shieldSpec.upkeepPerSec,
        action1EnergyCost: 0,
        skillEnergyCosts: [0, 0, 0, 0],
      };
    }
    const blockCost =
      cleanId === 'leg_aegis'
        ? 0
        : shieldSpec.weightClass === 'light'
          ? 2
          : shieldSpec.weightClass === 'medium'
            ? 3
            : 5;
    return {
      upkeepPerSec: shieldSpec.upkeepPerSec,
      action1EnergyCost: shieldSpec.actionEnergyCost,
      skillEnergyCosts: [4, 5, blockCost, 6],
    };
  }

  const category = resolveWeaponCategory(
    cleanId,
    weapon.weaponClass,
    weapon.equipmentRole,
    weapon.category
  );
  const functionalType = resolveWeaponFunctionalType(
    cleanId,
    category,
    weapon.weaponClass
  );
  const wClass = weapon.weightClass || 'medium';

  switch (category) {
    case 'Blades: Straight': {
      const upkeepPerSec = wClass === 'light' ? 1.2 : wClass === 'heavy' ? 2.2 : 1.6;
      const skillBase = wClass === 'light' ? 3 : wClass === 'heavy' ? 5 : 4;
      return {
        upkeepPerSec,
        action1EnergyCost: 0,
        skillEnergyCosts: [skillBase, skillBase + 1, 2, skillBase + 1],
      };
    }
    case 'Blades: Curved': {
      const upkeepPerSec =
        cleanId === 's8_ghost_katana'
          ? 1.6
          : wClass === 'light'
            ? 1.4
            : wClass === 'heavy'
              ? 2.4
              : 1.8;
      const skillBase = wClass === 'light' ? 3 : wClass === 'heavy' ? 5 : 4;
      return {
        upkeepPerSec,
        action1EnergyCost: 0,
        skillEnergyCosts: [skillBase, skillBase + 1, 2, skillBase + 2],
      };
    }
    case 'Impact & Axes': {
      const upkeepPerSec = wClass === 'light' ? 1.0 : wClass === 'heavy' ? 2.0 : 1.5;
      const action1EnergyCost = wClass === 'heavy' ? 1 : 0;
      const skillBase = wClass === 'light' ? 4 : wClass === 'heavy' ? 6 : 5;
      return {
        upkeepPerSec,
        action1EnergyCost,
        skillEnergyCosts: [skillBase, skillBase + 1, 3, skillBase + 2],
      };
    }
    case 'Spears': {
      const upkeepPerSec = wClass === 'light' ? 0.8 : wClass === 'heavy' ? 1.6 : 1.2;
      const action1EnergyCost = wClass === 'heavy' ? 2 : 1;
      const skillBase = wClass === 'light' ? 3 : wClass === 'heavy' ? 5 : 4;
      return {
        upkeepPerSec,
        action1EnergyCost,
        skillEnergyCosts: [skillBase, skillBase + 1, 2, skillBase + 1],
      };
    }
    case 'Bows': {
      const upkeepPerSec = wClass === 'light' ? 0.4 : wClass === 'heavy' ? 0.8 : 0.6;
      const action1EnergyCost = wClass === 'light' ? 3 : wClass === 'heavy' ? 7 : 5;
      const skillBase = wClass === 'light' ? 4 : wClass === 'heavy' ? 8 : 6;
      return {
        upkeepPerSec,
        action1EnergyCost,
        channelEnergyPerSec: 1.5,
        skillEnergyCosts: [skillBase, skillBase + 2, 4, skillBase + 4],
      };
    }
    case 'Casters': {
      const isStellarOrMeteoric =
        functionalType === 'Stellar Caster' || functionalType === 'Meteoric Caster';
      const isBeamCaster = functionalType === 'Beam Caster';
      const upkeepPerSec =
        cleanId === 'sv12_viper' ? 0.2 : isStellarOrMeteoric ? 0.3 : 0.0;
      const action1EnergyCost =
        cleanId === 'sv12_viper'
          ? 7
          : wClass === 'light'
            ? 6
            : wClass === 'heavy'
              ? 16
              : 10;
      const skillBase = wClass === 'light' ? 8 : wClass === 'heavy' ? 14 : 11;
      return {
        upkeepPerSec,
        action1EnergyCost,
        channelEnergyPerSec: isBeamCaster ? 8 : undefined,
        skillEnergyCosts: [skillBase, skillBase + 2, 6, Math.min(18, skillBase + 4)],
      };
    }
    case 'Carriers & Munitions': {
      const upkeepPerSec = wClass === 'light' ? 0.3 : wClass === 'heavy' ? 0.8 : 0.5;
      const action1EnergyCost = wClass === 'light' ? 4 : wClass === 'heavy' ? 10 : 6;
      const skillBase = wClass === 'light' ? 5 : wClass === 'heavy' ? 10 : 7;
      return {
        upkeepPerSec,
        action1EnergyCost,
        skillEnergyCosts: [skillBase, skillBase + 2, 4, skillBase + 3],
      };
    }
    case 'Shields':
    default: {
      const upkeepPerSec = wClass === 'light' ? 0.5 : wClass === 'heavy' ? 1.0 : 0.7;
      return {
        upkeepPerSec,
        action1EnergyCost: 4,
        skillEnergyCosts: [4, 5, 3, 6],
      };
    }
  }
}

/**
 * Applies `v2.1` Class II Advanced Energy Shield (`slot3` Aux, `0` actions) or Class III Physical Shield (`slot1`/`slot2`, `5` actions) overrides to a weapon definition when its canonical ID matches `V21_SHIELD_CATALOG_OVERRIDES`.
 */
/**
 * Applies `v2.1` Class II Advanced Energy Shield (`slot3` Aux, `0` actions) or Class III Physical Shield (`slot1`/`slot2`, `5` actions) overrides to a weapon definition when its canonical ID matches `V21_SHIELD_CATALOG_OVERRIDES`.
 */
export function applyV21ShieldCatalogOverride(weapon: WeaponDefinition): WeaponDefinition {
  const cleanId = (weapon.id || '').toLowerCase().split('::')[0];
  const spec = V21_SHIELD_CATALOG_OVERRIDES[cleanId];
  if (!spec) return weapon;

  if (spec.shieldClass === 'advanced_energy') {
    const ratio = spec.shieldAbsorptionRatio ?? 0.95;
    const breakCdSec = spec.shieldBreakCooldownSec ?? 2.5;
    const summaryBadge = `[Class II Energy Shield · Aux [Slot 3] Only · 0 Actions · ${spec.explicitEquipWeight} WT · ${spec.upkeepPerSec.toFixed(1)} E/s Upkeep · ${ratio.toFixed(2)}× Reactor Drain Ratio · ${breakCdSec.toFixed(1)}s Break CD → 15% Reboot]`;
    return {
      ...weapon,
      category: 'Shields',
      equipmentRole: 'shield',
      shieldClass: 'advanced_energy',
      gripMode: 'DORSAL_CARRIER',
      handing: 'buff-accessory',
      loadoutSlots: ['Aux 1'],
      skillCount: 0,
      canBlock: false,
      explicitEquipWeight: spec.explicitEquipWeight,
      weightClass: spec.weightClass,
      upkeepPerSec: spec.upkeepPerSec,
      actionEnergyCost: 0,
      shieldAbsorptionRatio: ratio,
      shieldBreakCooldownSec: breakCdSec,
      baseEnergyShieldPool: undefined,
      energyChargeRatePerSec: undefined,
      energyHeatEfficiencyRatio: undefined,
      passiveShieldBonus: undefined,
      passiveArmorBonus: undefined,
      armorProfile: undefined,
      activeGuardDisruption: undefined,
      guardPostureBonus: undefined,
      description: weapon.description.includes('Class II Energy Shield')
        ? weapon.description
        : `${weapon.description} ${summaryBadge}`,
    };
  }

  const ap = spec.armorProfile ?? { durability: 65, rating: 4, threshold: 3 };
  const postureLabel =
    (spec.guardPostureBonus || 0) >= 1000 ? 'Infinite Posture' : `+${spec.guardPostureBonus} Posture`;
  const coneLabel = spec.guardConeBonusDeg ? ` · +${spec.guardConeBonusDeg}° Guard Cone` : '';
  const summaryBadge = `[Class III Physical Shield · 1H [Main/Side] · 5 Actions · ${spec.explicitEquipWeight} WT · ${spec.upkeepPerSec.toFixed(1)} E/s Upkeep · ${ap.durability} DUR / ${ap.rating} RTG / ${ap.threshold} THR Layer 2 Armor · +${spec.activeGuardDisruption} Active Guard Disruption · ${postureLabel}${coneLabel}]`;
  return {
    ...weapon,
    category: 'Shields',
    equipmentRole: 'shield',
    shieldClass: 'physical',
    gripMode: '1H',
    handing: '1-hand',
    loadoutSlots: ['Weapon 1', 'Weapon 2'],
    skillCount: 5,
    canBlock: true,
    explicitEquipWeight: spec.explicitEquipWeight,
    weightClass: spec.weightClass,
    upkeepPerSec: spec.upkeepPerSec,
    actionEnergyCost: spec.actionEnergyCost,
    armorProfile: spec.armorProfile,
    activeGuardDisruption: spec.activeGuardDisruption,
    guardPostureBonus: spec.guardPostureBonus,
    guardConeBonusDeg: spec.guardConeBonusDeg,
    passiveShieldBonus: undefined,
    passiveArmorBonus: spec.armorProfile?.durability,
    baseEnergyShieldPool: undefined,
    energyChargeRatePerSec: undefined,
    energyHeatEfficiencyRatio: undefined,
    description: weapon.description.includes('Class III Physical Shield')
      ? weapon.description
      : `${weapon.description} ${summaryBadge}`,
  };
}

/**
 * Normalizes a `WeaponDefinition` with `v2.1` shield catalog overrides, weapon-class energy profiles, bow draw/melee combo cadence, and tempo-scaled windup tells.
 */
/**
 * Normalizes a `WeaponDefinition` with `v2.1` shield catalog overrides, weapon-class energy profiles, bow draw/melee combo cadence, and tempo-scaled windup tells.
 */
export function normalizeWeaponCombatFunctions(rawWeaponInput: WeaponDefinition): WeaponDefinition {
  const weapon = applyV21ShieldCatalogOverride(rawWeaponInput);
  if (
    weapon.moveset[0]?.isChargeable ||
    weapon.moveset[0]?.comboSequence ||
    weapon.moveset[1]?.noReload !== undefined
  ) {
    return weapon;
  }

  const arch = classifyWeaponCombatArchetype(weapon);
  const { category, functionalType, weightClass, isBow, isMeleeOrShield, isShield } = arch;
  const energyProfile = resolveWeaponEnergyProfile({
    id: weapon.id,
    category,
    weaponClass: functionalType,
    weightClass,
    shieldClass: weapon.shieldClass,
    equipmentRole: weapon.equipmentRole,
  });
  const skillTellBase = COMBAT_TEMPO_CONSTANTS.SKILL_TELL_SEC[weightClass];
  const skillActionBase = COMBAT_TEMPO_CONSTANTS.SKILL_ACTION_SEC[weightClass];
  const baseRange = weapon.moveset[0]?.range || 28;

  // 1. BOWS: Single-shot hold-to-charge weapon (per-bow draw time 0.80s–1.60s; locked BCU=54 calibration)
  //    Strict BCU calibration: Uncharged quick release = 28 (Light) / 31 (Medium) / 36 (Heavy),
  //    Full Draw (1.85×) = 52 (Light) / 57 (Medium) / 66 (Heavy)
  if (isBow) {
    const maxChargeSec =
      BOW_DRAW_SEC_BY_TYPE[functionalType] ?? COMBAT_TEMPO_CONSTANTS.BOW_FULL_DRAW_SEC[weightClass];
    const singleShotBaseDmg =
      weightClass === 'light' ? 28 : weightClass === 'heavy' ? 36 : 31;
    const singleArrowNockSec = COMBAT_TEMPO_CONSTANTS.BOW_NOCK_RELOAD_SEC[weightClass];
    const bowRange = Math.max(
      weightClass === 'light' ? 98 : weightClass === 'heavy' ? 132 : 114,
      Math.min(148, baseRange)
    );

    const updatedMoveset: ActionDefinition[] = weapon.moveset.map((m, idx) => {
      if (idx === 0) {
        return {
          ...m,
          damage: singleShotBaseDmg,
          range: bowRange,
          heatCost: weightClass === 'heavy' ? 9 : weightClass === 'medium' ? 7 : 6,
          actionEnergyCost: energyProfile.action1EnergyCost,
          channelEnergyPerSec: energyProfile.channelEnergyPerSec,
          tellDurationSec: 0.06,
          actionDurationSec: 0.32,
          isChain: true,
          noReload: false,
          isChargeable: true,
          maxChargeSec,
          ammoCount: 1,
          reloadDurationSec: singleArrowNockSec,
          description: `${m.description} [Single-Shot Charge: Hold [X] up to ${maxChargeSec.toFixed(2)}s for 1.85× DMG & 1.45× Velocity at ${energyProfile.action1EnergyCost} E + 1.5 E/s Peak Hold]`,
        };
      }
      const slotIdx = idx as 1 | 2 | 3 | 4;
      // Rule P-12: Pure Bows never block on Action 4 [Y].
      const enforceNonBlock = slotIdx === 3 ? false : Boolean(m.isBlock);
      const { ammoCount, internalCharges, internalCycleSec } = resolveSkillAmmoAndCharges(
        category,
        functionalType,
        slotIdx,
        m.name,
        m.description,
        enforceNonBlock
      );
      const bcuSkill = normalizeSkillBcuParameters(
        slotIdx,
        weightClass,
        { ...m, isBlock: enforceNonBlock },
        bowRange,
        category
      );
      return {
        ...m,
        isBlock: enforceNonBlock,
        damage: bcuSkill.damage,
        range: bcuSkill.range,
        heatCost: bcuSkill.heatCost,
        actionEnergyCost: energyProfile.skillEnergyCosts[slotIdx - 1],
        tellDurationSec: enforceNonBlock ? 0.04 : Number((skillTellBase * (idx === 4 ? 1.25 : 1.0)).toFixed(2)),
        actionDurationSec: enforceNonBlock ? 0.24 : Number((skillActionBase * (idx === 4 ? 1.25 : 1.0)).toFixed(2)),
        cooldownSec: bcuSkill.cooldownSec,
        isChain: false,
        noReload: true,
        reloadDurationSec: undefined,
        ammoCount,
        internalCharges,
        internalCycleSec,
      };
    });

    const bowSpeedRating = Number(
      Math.max(
        0.58,
        Math.min(1.4, (1.15 / maxChargeSec) * (weightClass === 'light' ? 1.05 : weightClass === 'heavy' ? 0.92 : 1.0))
      ).toFixed(2)
    );

    return {
      ...weapon,
      category,
      weaponClass: functionalType,
      baseAttackSpeed: bowSpeedRating,
      upkeepPerSec: energyProfile.upkeepPerSec,
      actionEnergyCost: energyProfile.action1EnergyCost,
      shotsPerChain: 1,
      damagePerShot: singleShotBaseDmg,
      chainDurationSec: 0.38,
      reloadDurationSec: singleArrowNockSec,
      moveset: updatedMoveset,
    };
  }

  // 2. MELEE & SHIELDS: Fluid weapon-unique movesets, zero reload, internal combo reset window, strict BCU chain parity
  if (isMeleeOrShield) {
    const meleeRange = isShield
      ? Math.max(22, Math.min(26, baseRange))
      : category === 'Spears'
        ? Math.max(SPEAR_HARD_REACH_FLOOR, Math.min(50, baseRange))
        : Math.max(22, Math.min(36, baseRange));

    // Yawarakai-Te and Juuchi Yosamu share the exact same base Katana choreography
    // with asymmetric solo windup/active hit frame splits (+20%/-20% vs -20%/+20%) and ~0.80× solo Katana BCU.
    const isYawarakaiTe = weapon.id === 'leg_yawarakai_te';
    const isJuuchiYosamu = weapon.id === 'leg_juuchi_yosamu';
    const choreographySeedId =
      isYawarakaiTe || isJuuchiYosamu ? 'leg_yawarakai_te' : weapon.id;

    const rawComboSequence = buildWeaponUniqueComboSequence(
      choreographySeedId,
      category,
      functionalType,
      weightClass,
      meleeRange
    );
    const tellScale = isYawarakaiTe ? 1.2 : isJuuchiYosamu ? 0.8 : 1.0;
    const actionScale = isYawarakaiTe ? 0.8 : isJuuchiYosamu ? 1.2 : 1.0;
    const comboSequence: MeleeComboStepSpec[] = rawComboSequence.map((step) => ({
      ...step,
      tellDurationSec: Number((step.tellDurationSec * tellScale).toFixed(2)),
      actionDurationSec: Number((step.actionDurationSec * actionScale).toFixed(2)),
    }));
    const totalComboDuration = Number(
      comboSequence
        .reduce((acc, s) => acc + s.tellDurationSec + s.actionDurationSec, 0)
        .toFixed(2)
    );

    // Full combo chain BCU budget:
    // Shields: 45 (Light) / 48 (Medium) / 52 (Heavy)
    // Melee (Locked BCU=54 spec): 56 (Light) / 62 (Medium) / 70 (Heavy)
    const baseChainBcu = isShield
      ? weightClass === 'light'
        ? 45
        : weightClass === 'heavy'
          ? 52
          : 48
      : MELEE_CHAIN_BCU_BY_WEIGHT[weightClass];
    const targetChainBcu =
      isYawarakaiTe || isJuuchiYosamu ? Math.round(baseChainBcu * 0.8) : baseChainBcu;
    const perStepDamage = Math.max(
      8,
      Math.round(targetChainBcu / Math.max(1, comboSequence.length))
    );

    const updatedMoveset: ActionDefinition[] = weapon.moveset.map((m, idx) => {
      if (idx === 0) {
        return {
          ...m,
          damage: perStepDamage,
          range: meleeRange,
          heatCost: weightClass === 'heavy' ? 8 : weightClass === 'medium' ? 6 : 5,
          actionEnergyCost: energyProfile.action1EnergyCost,
          tellDurationSec: comboSequence[0].tellDurationSec,
          actionDurationSec: comboSequence[0].actionDurationSec,
          isChain: false,
          noReload: true,
          reloadDurationSec: undefined,
          comboSequence,
          comboResetWindowSec: 1.45,
          description: `${m.description} [${comboSequence.length}-Step Fluid Combo (${comboSequence.map((s) => s.label).join(' → ')}) · ${energyProfile.upkeepPerSec.toFixed(1)} E/s Upkeep · ${energyProfile.action1EnergyCost} E/Swing]`,
        };
      }
      const slotIdx = idx as 1 | 2 | 3 | 4;
      const meleeTempoScale = resolveCategoryMeleeTempoScale(category, functionalType);
      const meleeSkillPace = Math.max(0.84, Math.min(1.26, meleeTempoScale));
      const bcuSkill = normalizeSkillBcuParameters(
        slotIdx,
        weightClass,
        m,
        meleeRange,
        category
      );
      return {
        ...m,
        damage: bcuSkill.damage,
        range: bcuSkill.range,
        heatCost: bcuSkill.heatCost,
        actionEnergyCost: energyProfile.skillEnergyCosts[slotIdx - 1],
        tellDurationSec: m.isBlock
          ? 0.04
          : Number((skillTellBase * meleeSkillPace * (idx === 4 ? 1.25 : 1.0)).toFixed(2)),
        actionDurationSec: m.isBlock
          ? 0.24
          : Number((skillActionBase * meleeSkillPace * (idx === 4 ? 1.25 : 1.0)).toFixed(2)),
        cooldownSec: bcuSkill.cooldownSec,
        isChain: false,
        noReload: true,
        reloadDurationSec: undefined,
      };
    });

    const meleeTempoScale = resolveCategoryMeleeTempoScale(category, functionalType);
    const meleeAttackSpeed = Number(
      Math.max(
        0.58,
        Math.min(
          1.55,
          (1.05 / meleeTempoScale) *
            (weightClass === 'light' ? 1.2 : weightClass === 'heavy' ? 0.82 : 1.0)
        )
      ).toFixed(2)
    );

    return {
      ...weapon,
      category,
      weaponClass: functionalType,
      baseAttackSpeed: meleeAttackSpeed,
      upkeepPerSec: energyProfile.upkeepPerSec,
      actionEnergyCost: energyProfile.action1EnergyCost,
      shotsPerChain: comboSequence.length,
      damagePerShot: perStepDamage,
      chainDurationSec: totalComboDuration,
      reloadDurationSec: 0,
      moveset: updatedMoveset,
    };
  }

  // 3. RANGED WEAPONS (Casters, Carriers & Munitions):
  const rangedTempoScale = resolveRangedSubtypeTempoScale(category, functionalType);
  const baseShots = Math.max(2, weapon.shotsPerChain);
  const isMagitechSniperCap =
    weapon.id === 'sr910_longshot' || weapon.id === 'vx700_ghost_rail';
  const doubledAmmo = isMagitechSniperCap
    ? 6
    : RANGED_MAGAZINE_BY_TYPE[functionalType] ?? baseShots * 2;
  const targetSalvoBcu =
    weightClass === 'light' ? WEAPON_BCU_REFERENCE : weightClass === 'heavy' ? 64 : 58;
  const normalizedShotDmg = isMagitechSniperCap
    ? Math.max(11, Math.round(targetSalvoBcu / 3.2))
    : Math.max(
        5,
        Math.round((targetSalvoBcu / baseShots) * Math.pow(rangedTempoScale, 0.55))
      );
  const rangedRange = Math.max(72, Math.min(156, baseRange));

  const perShotSec = Number(
    Math.max(
      COMBAT_TEMPO_CONSTANTS.RANGED_BASIC_SHOT_SEC.minFloor,
      Math.min(
        COMBAT_TEMPO_CONSTANTS.RANGED_BASIC_SHOT_SEC.maxCap,
        COMBAT_TEMPO_CONSTANTS.RANGED_BASIC_SHOT_SEC[weightClass] * rangedTempoScale
      )
    ).toFixed(3)
  );
  const basicTellSec = Number((perShotSec * 0.34).toFixed(2));
  const basicActionSec = Number((perShotSec - basicTellSec).toFixed(2));
  const scaledChainDuration = Number((doubledAmmo * perShotSec).toFixed(2));
  const scaledReloadSec = Number(
    Math.max(2.1, Math.min(4.2, weapon.reloadDurationSec * 1.25)).toFixed(2)
  );
  const rangedSkillPace = Math.max(0.84, Math.min(1.26, rangedTempoScale));
  const isPureCaster = category === 'Casters';

  const updatedMoveset: ActionDefinition[] = weapon.moveset.map((m, idx) => {
    if (idx === 0) {
      return {
        ...m,
        damage: normalizedShotDmg,
        range: rangedRange,
        heatCost: Math.max(
          4,
          Math.round((weightClass === 'heavy' ? 9 : weightClass === 'medium' ? 6 : 5) * Math.pow(rangedTempoScale, 0.45))
        ),
        actionEnergyCost: energyProfile.action1EnergyCost,
        channelEnergyPerSec: energyProfile.channelEnergyPerSec,
        tellDurationSec: basicTellSec,
        actionDurationSec: basicActionSec,
        isChain: true,
        noReload: false,
        ammoCount: doubledAmmo,
        reloadDurationSec: scaledReloadSec,
      };
    }
    const slotIdx = idx as 1 | 2 | 3 | 4;
    // Rule P-12: Pure Casters never block on Action 4 [Y].
    const enforceNonBlock = isPureCaster && slotIdx === 3 ? false : Boolean(m.isBlock);
    const { ammoCount, internalCharges, internalCycleSec } = resolveSkillAmmoAndCharges(
      category,
      functionalType,
      slotIdx,
      m.name,
      m.description,
      enforceNonBlock
    );
    const bcuSkill = normalizeSkillBcuParameters(
      slotIdx,
      weightClass,
      { ...m, isBlock: enforceNonBlock },
      rangedRange,
      category
    );
    return {
      ...m,
      isBlock: enforceNonBlock,
      damage: bcuSkill.damage,
      range: bcuSkill.range,
      heatCost: bcuSkill.heatCost,
      actionEnergyCost: energyProfile.skillEnergyCosts[slotIdx - 1],
      tellDurationSec: enforceNonBlock
        ? 0.04
        : Number((skillTellBase * rangedSkillPace * (idx === 4 ? 1.25 : 1.0)).toFixed(2)),
      actionDurationSec: enforceNonBlock
        ? 0.24
        : Number((skillActionBase * rangedSkillPace * (idx === 4 ? 1.25 : 1.0)).toFixed(2)),
      cooldownSec: bcuSkill.cooldownSec,
      isChain: false,
      noReload: true,
      reloadDurationSec: undefined,
      ammoCount,
      internalCharges,
      internalCycleSec,
    };
  });

  const rangedAttackSpeed = Number(
    Math.max(
      0.56,
      Math.min(
        1.55,
        (1.05 / rangedTempoScale) *
          (weightClass === 'light' ? 1.18 : weightClass === 'heavy' ? 0.82 : 1.0)
      )
    ).toFixed(2)
  );

  return {
    ...weapon,
    category,
    weaponClass: functionalType,
    baseAttackSpeed: rangedAttackSpeed,
    upkeepPerSec: energyProfile.upkeepPerSec,
    actionEnergyCost: energyProfile.action1EnergyCost,
    shotsPerChain: doubledAmmo,
    damagePerShot: normalizedShotDmg,
    chainDurationSec: scaledChainDuration,
    reloadDurationSec: scaledReloadSec,
    moveset: updatedMoveset,
  };
}

/**
 * Action descriptor seed for one of the 72 Customizable Weapons (`docs/EQUIPMENT_AND_FEATS.md §1`).
 */
export interface CustomizableWeaponActionSeed {
  slot: 1 | 2 | 3 | 4 | 5;
  name: string;
  description: string;
  damageMultiplier: number;
  rangeMultiplier: number;
  cooldown: number;
  energyCost: number;
}

/**
 * Seed contract for building one of the 72 Customizable Standard Weapons (`9` functional types across each of the `8` categories).
 */
export interface CustomizableWeaponSeed {
  id: string;
  name: string;
  category: WeaponCategory;
  archetypeNumber: string;
  description: string;
  equipmentRole: 'ranged' | 'melee' | 'shield' | 'catalyst' | 'quiver';
  handing: '1-hand' | '2-hand' | 'off-hand-only' | 'buff-accessory';
  weightClass: 'Light' | 'Medium' | 'Heavy' | WeaponWeightClass;
  primaryDamageType: DamageType;
  range: number;
  shotsPerChain: number;
  damagePerShot: number;
  chainDuration: number;
  reloadDuration: number;
  explicitEquipWeight?: number;
  shieldClass?: 'physical' | 'advanced_energy';
  activeGuardDisruption?: number;
  guardPostureBonus?: number;
  guardConeBonusDeg?: number;
  armorProfile?: {
    durability: number;
    rating: number;
    threshold: number;
  };
  baseEnergyShieldPool?: number;
  energyChargeRatePerSec?: number;
  energyHeatEfficiencyRatio?: number;
  canBlock?: boolean;
  passiveArmorBonus?: number;
  passiveShieldBonus?: number;
  passiveLightBonus?: number;
  spriteStripBase64?: string;
  isPlaceholderAsset?: boolean;
  actions: [
    CustomizableWeaponActionSeed,
    CustomizableWeaponActionSeed,
    CustomizableWeaponActionSeed,
    CustomizableWeaponActionSeed,
    CustomizableWeaponActionSeed,
  ];
}

/**
 * Builds one of the 72 Customizable Standard Weapons (`docs/EQUIPMENT_AND_FEATS.md §1`, `weaponTier: 'customizable'`, `3` Armory slots).
 */
export function buildCustomizableWeapon(seed: CustomizableWeaponSeed): WeaponDefinition {
  const normalizedWeight: WeaponWeightClass =
    seed.weightClass.toLowerCase() as WeaponWeightClass;
  const isEnergyShield = seed.shieldClass === 'advanced_energy';
  // Rule P-12: Pure Bows and Casters never block on Action 4 [Y].
  const isNonBlockingRanged = seed.category === 'Bows' || seed.category === 'Casters';
  const isBlockSlot4 = isEnergyShield || isNonBlockingRanged
    ? false
    : Boolean(seed.canBlock || seed.equipmentRole === 'melee' || seed.equipmentRole === 'shield');
  const loadoutSlots =
    isEnergyShield ||
    seed.category === 'Carriers & Munitions' ||
    seed.equipmentRole === 'quiver' ||
    seed.equipmentRole === 'catalyst'
      ? ['Aux 1']
      : seed.handing === '2-hand' || seed.category === 'Bows'
        ? ['Weapon 1']
        : ['Weapon 1', 'Weapon 2'];

  const trailByDamage: Record<DamageType, string> = {
    Impact: '#f8fafc',
    Pierce: '#e2e8f0',
    Blast: '#fb923c',
    Beam: '#fde047',
    Pulse: '#38bdf8',
    Wave: '#c084fc',
  };

  return buildMagitechWeapon({
    id: seed.id,
    name: seed.name,
    category: seed.category,
    weaponTier: 'customizable',
    archetypeNumber: seed.archetypeNumber,
    weaponClass: seed.name,
    primaryDamageType: seed.primaryDamageType,
    weightClass: normalizedWeight,
    explicitEquipWeight: seed.explicitEquipWeight,
    loadoutSlots,
    equipmentRole: seed.equipmentRole,
    handing: seed.handing,
    canBlock: isBlockSlot4,
    shieldClass: seed.shieldClass,
    activeGuardDisruption: seed.activeGuardDisruption,
    guardPostureBonus: seed.guardPostureBonus,
    guardConeBonusDeg: seed.guardConeBonusDeg,
    armorProfile: seed.armorProfile,
    baseEnergyShieldPool: seed.baseEnergyShieldPool,
    energyChargeRatePerSec: seed.energyChargeRatePerSec,
    energyHeatEfficiencyRatio: seed.energyHeatEfficiencyRatio,
    passiveShieldBonus: seed.passiveShieldBonus,
    passiveArmorBonus: seed.passiveArmorBonus,
    passiveLightBonus: seed.passiveLightBonus,
    bladeTrailColor: trailByDamage[seed.primaryDamageType] || '#f8fafc',
    identity: seed.description,
    lore: seed.description,
    shotsPerChain: seed.shotsPerChain,
    damagePerShot: seed.damagePerShot,
    chainDurationSec: seed.chainDuration,
    reloadDurationSec: seed.reloadDuration,
    range: seed.range,
    customStripBase64: seed.spriteStripBase64,
    isPlaceholderAsset: seed.isPlaceholderAsset ?? false,
    skills: [
      {
        name: seed.actions[0].name,
        desc: seed.actions[0].description,
      },
      {
        name: seed.actions[1].name,
        dmg: Math.max(8, Math.round(seed.damagePerShot * seed.actions[1].damageMultiplier)),
        cd: seed.actions[1].cooldown,
        heat: seed.actions[1].energyCost,
        desc: seed.actions[1].description,
      },
      {
        name: seed.actions[2].name,
        dmg: Math.max(10, Math.round(seed.damagePerShot * seed.actions[2].damageMultiplier)),
        cd: seed.actions[2].cooldown,
        heat: seed.actions[2].energyCost,
        desc: seed.actions[2].description,
      },
      {
        name: isBlockSlot4 ? 'Block' : seed.actions[3].name,
        dmg: Math.max(8, Math.round(seed.damagePerShot * Math.max(0.8, seed.actions[3].damageMultiplier))),
        cd: isBlockSlot4 ? 0 : seed.actions[3].cooldown,
        heat: isBlockSlot4 ? 3 : seed.actions[3].energyCost,
        isBlock: isBlockSlot4,
        desc: isBlockSlot4
          ? `${seed.actions[3].description} (0.34s Perfect Block window).`
          : seed.actions[3].description,
      },
      {
        name: seed.actions[4].name,
        dmg: Math.max(16, Math.round(seed.damagePerShot * seed.actions[4].damageMultiplier)),
        cd: seed.actions[4].cooldown,
        heat: seed.actions[4].energyCost,
        desc: seed.actions[4].description,
      },
    ],
  });
}

