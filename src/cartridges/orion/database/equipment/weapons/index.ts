/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { OrionActionTemplate, OrionState, WeaponDefinition } from '../../../types';
import {
  formatModifiedEquipmentName,
  parseEquipmentInstanceId,
} from '../mod_naming';
import {
  normalizeWeaponCombatFunctions,
  resolveWeaponCategory,
  resolveWeaponFunctionalType,
} from './builder';

export * from './base_sprites';
export * from './builder';
export * from './warrior_weapons';
export * from './marauder_weapons';
export * from './guardian_weapons';
export * from './rogue_weapons';
export * from './wizard_weapons';
export * from './cleric_weapons';
export * from './custom_shields_and_bows';
export * from './custom_casters_and_carriers';
export * from './custom_spears_and_hafted';
export * from './custom_blades';
export * from './legendary_weapons';
import { canEquipOffhandWithLegendary } from './legendary_weapons';

// Auto-discover all weapon entity modules in this directory (including subfolders) via Vite import.meta.glob
const modules = import.meta.glob<Record<string, unknown>>('./**/*.ts', { eager: true });

/**
 * Canonical mapping from legacy weapon IDs and shorthand slugs to their active `v0.8` weapon definition IDs.
 */
export const LEGACY_WEAPON_ID_ALIASES: Record<string, string> = {
  gladius_boltcaster: 'n55_gladius',
  khopesh: 's2_turbine_khopesh',
  avalon_siege_lance: 'leg_excalibur',
  excalibur: 'leg_excalibur',
  yawarakai_te: 'leg_yawarakai_te',
  juuchi_yosamu: 'leg_juuchi_yosamu',
  aegis: 'leg_aegis',
  knives_of_the_lake_of_fire: 'leg_lake_of_fire_knife',
  balmung: 'leg_balmung',
  buckler_shield: 'ti110_aegis_buckler',
  aegis_charge_buckler: 'ti110_aegis_buckler',
  tig_edge: 's3_viper_partisan',
  m450_pilum: 'm450_arbalest_greatbow',
  m300_hasta: 'm300_cantabrian_recurve',
  sv18_serpent: 'sv22_stiletto_spatha',
  s4_whisper_blade: 's4_whisper_wakizashi',
  s6_phantom_edge: 's6_phantom_messer',
  siegebreaker: 'b55_skjaldborg_axe',
  hallowed_scepter: 'cl210_sanctum_mace',
  grace_edge: 'cl500_absolution',
  cl700_sanctifier: 'cl500_absolution',
  cl350_litany: 'cl210_sanctum_mace',
  utility_ichor_surge: 'n20_rotary_bandolier',
  aux3_pnsy_rockweiler_buckler: 'n20_rotary_bandolier',
  aux4_pnsy_rough_rider_booster: 'n12_plumbata_pod',
  utility_aegis_pulse: 'ti350_radiant_corona',
  aux3_ti_aegis_hardlight: 'ti400_aegis_scutum',
  aux4_ti_radiant_sphere: 'ti350_radiant_corona',
  utility_phantom_shroud: 'vx15_ghost_yebira',
  aux3_vx_eclipse_cloak: 'vx10_eclipse_disc',
  aux4_vx_phase_shift: 'vx10_eclipse_disc',
  utility_siege_brace: 'ln1200_avalanche',
  aux3_rad_kinetic_recycling: 'ln1200_avalanche',
  aux4_rad_ether_vapor: 'lg950_tomahawk',
  utility_arclight_capacitor: 'arc_conductor',
  aux3_arc_prismatic_barrier: 'wz650_prism_lance',
  aux4_arc_feedback_capacitor: 'wz450_sparkstrike',
  utility_sanctum_font: 'cl150_ward_mote',
  aux3_sanc_restoration_field: 'cl150_ward_mote',
  aux4_sanc_martyrdom_plating: 'cl150_ward_mote',
  carrier_01_quiver: 'carrier_02_quiver',
  carrier_02_rack: 'carrier_06_rack',
  carrier_03_sheaf: 'carrier_05_sheaf',
  carrier_05_gorget: 'carrier_09_pangao',
  carrier_06_bandolier: 'carrier_01_bandolier',
  carrier_08_yebira: 'carrier_03_yebira',
  carrier_09_kaad: 'carrier_08_kaad',
};

/**
 * Exported const `WEAPON_REGISTRY` (weapon registry) in `index.ts`.
 */
export const WEAPON_REGISTRY: Record<string, WeaponDefinition> = {};

function isWeaponDefinition(val: unknown): val is WeaponDefinition {
  return (
    typeof val === 'object' &&
    val !== null &&
    'id' in val &&
    'moveset' in val &&
    'shotsPerChain' in val
  );
}

for (const [path, mod] of Object.entries(modules)) {
  if (path === './index.ts') continue;
  for (const exportedValue of Object.values(mod)) {
    if (isWeaponDefinition(exportedValue)) {
      // Skip duplicate backward-compatible alias exports so they do not appear twice in UI lists
      if (exportedValue.id in LEGACY_WEAPON_ID_ALIASES) {
        continue;
      }
      const category = resolveWeaponCategory(
        exportedValue.id,
        exportedValue.weaponClass,
        exportedValue.equipmentRole,
        exportedValue.category
      );
      const functionalType = resolveWeaponFunctionalType(
        exportedValue.id,
        category,
        exportedValue.weaponClass,
        exportedValue.name
      );
      const tier = exportedValue.weaponTier || 'customizable';
      const subtypeLabel =
        tier === 'legendary' ? 'Legendary' : tier === 'unique' ? 'Magitech' : 'Custom';
      WEAPON_REGISTRY[exportedValue.id] = normalizeWeaponCombatFunctions({
        ...exportedValue,
        category,
        weaponTier: tier,
        weaponClass: functionalType,
        class: `${category} · ${functionalType} (${subtypeLabel})`,
      });
    }
  }
}

const MODIFIED_WEAPON_CACHE: Record<string, WeaponDefinition> = {};

/**
 * Resolves a weapon or auxiliary definition by ID, supporting both canonical base IDs
 * (`long_sword`) and Gem-modified composite instance IDs (`long_sword::titanite+hematite`).
 */
export function getWeaponDefinition(id: string): WeaponDefinition | undefined {
  if (!id) return undefined;
  const aliasedDirect = LEGACY_WEAPON_ID_ALIASES[id] || id;
  const direct = WEAPON_REGISTRY[aliasedDirect];
  if (direct) return direct;

  if (MODIFIED_WEAPON_CACHE[id]) {
    return MODIFIED_WEAPON_CACHE[id];
  }

  const {
    baseId: rawBaseId,
    installedGems,
    slotTokens,
    populatedSlotCount,
  } = parseEquipmentInstanceId(id);
  const baseId = LEGACY_WEAPON_ID_ALIASES[rawBaseId] || rawBaseId;
  const baseDef = WEAPON_REGISTRY[baseId];
  if (!baseDef) return undefined;
  if (populatedSlotCount === 0 && installedGems.length === 0) return baseDef;

  const isEnergyProjector = baseDef.shieldClass === 'advanced_energy';
  const isPhysicalShield =
    baseDef.shieldClass === 'physical' ||
    (baseDef.equipmentRole === 'shield' && !isEnergyProjector);
  let extraShield = 0;
  let extraArmor = 0;
  let extraArmorRating = 0;
  let extraActiveGuard = 0;
  let extraGuardPosture = 0;
  let extraLight = 0;
  for (const gem of installedGems) {
    if (isEnergyProjector) {
      if (gem === 'moonstone') extraShield += 14;
      if (gem === 'titanite') extraShield += 16;
      if (gem === 'kyanite') extraShield += 18;
    } else if (isPhysicalShield) {
      if (gem === 'moonstone') extraGuardPosture += 15;
      if (gem === 'titanite') extraActiveGuard += 2;
      if (gem === 'hematite') {
        extraArmor += 12;
        extraArmorRating += 1;
      }
      if (gem === 'carnelian') extraArmor += 6;
    } else {
      if (gem === 'titanite') extraShield += 15;
      if (gem === 'moonstone') extraShield += 8;
    }
    if (gem === 'kyanite' || gem === 'charoite') extraLight += 0.25;
  }

  const derivedArmorProfile =
    isPhysicalShield && baseDef.armorProfile
      ? {
          durability: baseDef.armorProfile.durability + extraArmor,
          rating: baseDef.armorProfile.rating + extraArmorRating,
          threshold: baseDef.armorProfile.threshold,
        }
      : baseDef.armorProfile;

  const derived: WeaponDefinition = {
    ...baseDef,
    id,
    name: formatModifiedEquipmentName(baseDef.name, slotTokens, populatedSlotCount),
    armorProfile: derivedArmorProfile,
    activeGuardDisruption:
      baseDef.activeGuardDisruption !== undefined
        ? baseDef.activeGuardDisruption + extraActiveGuard
        : undefined,
    guardPostureBonus:
      baseDef.guardPostureBonus !== undefined
        ? baseDef.guardPostureBonus + extraGuardPosture
        : undefined,
    baseEnergyShieldPool:
      baseDef.baseEnergyShieldPool !== undefined
        ? baseDef.baseEnergyShieldPool + extraShield
        : undefined,
    passiveShieldBonus:
      !isPhysicalShield && (baseDef.passiveShieldBonus || 0) + extraShield > 0
        ? (baseDef.passiveShieldBonus || 0) + extraShield
        : undefined,
    passiveArmorBonus:
      isPhysicalShield && (baseDef.passiveArmorBonus || 0) + extraArmor > 0
        ? (baseDef.passiveArmorBonus || 0) + extraArmor
        : undefined,
    passiveLightBonus:
      (baseDef.passiveLightBonus || 0) + extraLight > 0
        ? Number(((baseDef.passiveLightBonus || 0) + extraLight).toFixed(2))
        : undefined,
  };
  MODIFIED_WEAPON_CACHE[id] = derived;
  return derived;
}

/**
 * Class II Advanced Energy Shields (`Mote`, `CL-150 Ward Mote`, `Disc`, `VX-10 Eclipse Disc`, `Corona`, `TI-350 Radiant Corona`, `Rhom`).
 * Strictly equipped in `slot3` (`Aux [BACK]`), provide a `1:1` Layer 1 Energy Shield Pool, and own `0` active skills (`docs/Shield System Overhaul Specification (v2.1).md` §3).
 */
export function isAdvancedEnergyShieldEquipment(
  weaponOrId?: WeaponDefinition | string | null
): boolean {
  if (!weaponOrId) return false;
  const def = typeof weaponOrId === 'string' ? getWeaponDefinition(weaponOrId) : weaponOrId;
  if (!def) return false;
  if (def.shieldClass === 'advanced_energy') return true;
  const baseId = parseEquipmentInstanceId(def.id).baseId;
  return (
    baseId === 'shield_07_mote' ||
    baseId === 'cl150_ward_mote' ||
    baseId === 'shield_08_disc' ||
    baseId === 'vx10_eclipse_disc' ||
    baseId === 'shield_06_corona' ||
    baseId === 'ti350_radiant_corona' ||
    baseId === 'shield_09_rhom'
  );
}

/**
 * Class III Physical Shields (`Buckler`, `TI-110 Aegis Buckler`, `Heater`, `Norman`, `Scutum`, `TI-400 Aegis Scutum`, `Tower`, `Aegis`).
 * 1H Hand Weapons equipped in `slot2` (`Side`) or `slot1` (`Main`) with full `Actions 1–5`, Layer 2 Armor contribution, and Active Guard Posture (`docs/Shield System Overhaul Specification (v2.1).md` §4).
 */
export function isPhysicalShieldEquipment(
  weaponOrId?: WeaponDefinition | string | null
): boolean {
  if (!weaponOrId) return false;
  const def = typeof weaponOrId === 'string' ? getWeaponDefinition(weaponOrId) : weaponOrId;
  if (!def) return false;
  if (isAdvancedEnergyShieldEquipment(def)) return false;
  return (
    def.shieldClass === 'physical' ||
    def.equipmentRole === 'shield' ||
    def.category === 'Shields'
  );
}

/**
 * Launchers, Carriers, Quivers, and Dorsal Catalyst Arrays are universally mountable dorsal auxiliaries (`slot1`, `slot2`, or `slot3`).
 * Note: Advanced Energy Shields (`isAdvancedEnergyShieldEquipment`) also mount in `slot3` (`Aux`), but have `0` active skills and remain `slot3`-only.
 */
export function isLauncherEquipment(weaponOrId?: WeaponDefinition | string | null): boolean {
  if (!weaponOrId) return false;
  const def = typeof weaponOrId === 'string' ? getWeaponDefinition(weaponOrId) : weaponOrId;
  if (!def) return false;
  if (isAdvancedEnergyShieldEquipment(def)) return false;
  const baseId = parseEquipmentInstanceId(def.id).baseId;
  return (
    def.gripMode === 'DORSAL_CARRIER' ||
    def.category === 'Carriers & Munitions' ||
    def.equipmentRole === 'quiver' ||
    def.equipmentRole === 'catalyst' ||
    baseId === 'ln1200_avalanche' ||
    baseId === 'lg950_tomahawk' ||
    baseId.startsWith('carrier_')
  );
}

/**
 * Shields, Launchers, Quivers, and Catalysts are designated Auxiliaries.
 * - Physical Shields are 1H hand weapons (`slot1`/`slot2`) with full Actions 1–5.
 * - Launchers/Carriers equip universally in `slot1` (`Main`), `slot2` (`Side`), or `slot3` (`Aux`) and mount dorsally on the chassis.
 * - Advanced Energy Shields equip strictly in `slot3` (`Aux`) with `0` active skills.
 */
export function isAuxiliaryEquipment(weaponOrId?: WeaponDefinition | string | null): boolean {
  if (!weaponOrId) return false;
  const def = typeof weaponOrId === 'string' ? getWeaponDefinition(weaponOrId) : weaponOrId;
  if (!def) return false;
  return (
    isLauncherEquipment(def) ||
    isAdvancedEnergyShieldEquipment(def) ||
    isPhysicalShieldEquipment(def)
  );
}

/**
 * True WEAPONs (occupy Main Hand or Side Hand weapon slots; distinct from Auxiliaries).
 */
export function isTrueWeaponEquipment(weaponOrId?: WeaponDefinition | string | null): boolean {
  if (!weaponOrId) return false;
  const def = typeof weaponOrId === 'string' ? getWeaponDefinition(weaponOrId) : weaponOrId;
  if (!def) return false;
  return !isAuxiliaryEquipment(def);
}

/**
 * 1-Handed weapons and Physical Shields can be equipped in either Main Hand (`slot1`) or Side Hand (`slot2`).
 * Advanced Energy Shields and Launchers are not 1H hand weapons.
 */
export function isOneHandWeapon(weaponOrId?: WeaponDefinition | string | null): boolean {
  if (!weaponOrId) return false;
  const def = typeof weaponOrId === 'string' ? getWeaponDefinition(weaponOrId) : weaponOrId;
  if (!def || isLauncherEquipment(def) || isAdvancedEnergyShieldEquipment(def)) return false;
  return (
    def.handing === '1-hand' ||
    isPhysicalShieldEquipment(def)
  );
}

/**
 * 2-Handed weapons (`handing === '2-hand'` or `category === 'Bows'`).
 * By default these are Main Slot (`slot1`) only in 2H grip unless overridden by a Feat, Unique, Legendary, or weapon variable.
 */
export function isTwoHandWeapon(weaponOrId?: WeaponDefinition | string | null): boolean {
  if (!weaponOrId) return false;
  const def = typeof weaponOrId === 'string' ? getWeaponDefinition(weaponOrId) : weaponOrId;
  if (!def || isLauncherEquipment(def) || isAdvancedEnergyShieldEquipment(def)) return false;
  const baseId = parseEquipmentInstanceId(def.id).baseId;
  return (
    def.handing === '2-hand' ||
    def.category === 'Bows' ||
    baseId === 'great_bow' ||
    baseId.startsWith('bow_')
  );
}

/**
 * Checks whether a 2-Handed weapon has a Feat, Unique, Legendary, or explicit variable override
 * allowing it to be wielded 1-handed in Main Hand or equipped in Side Hand (`slot2`).
 */
export function canBypassTwoHandRestriction(
  weaponOrId?: WeaponDefinition | string | null,
  state?: OrionState
): boolean {
  if (!weaponOrId) return false;
  const def = typeof weaponOrId === 'string' ? getWeaponDefinition(weaponOrId) : weaponOrId;
  if (!def) return false;
  const baseId = parseEquipmentInstanceId(def.id).baseId;
  // Bows physically require both hands to draw the string
  if (def.category === 'Bows' || baseId === 'great_bow' || baseId.startsWith('bow_')) {
    return false;
  }
  // Strict two-handed Legendaries (e.g., Balmung) never bypass 2H restriction even with Feats
  if (def.legendarySpec?.strictTwoHandedNoOffhand) {
    return false;
  }
  if (def.gripMode === 'VERSATILE' || def.allowOneHandGrip || def.allowSideSlot || def.isLegendary) {
    return true;
  }
  // Bastard Sword is explicitly hand-and-a-half versatile
  if (baseId === 'straight_05_bastard' || baseId === 'hl110_dawnblade') {
    return true;
  }
  // Counterbalanced Unique Magitech weapons can be wielded 1-handed alongside a Side weapon or Shield
  if (
    def.weaponTier === 'unique' &&
    (baseId === 'ls900_swordspear' ||
      baseId === 'hl110_dawnblade' ||
      baseId === 'hl310_sarissa_pike' ||
      baseId === 'm350_mauler' ||
      baseId === 'cl210_sanctum_mace' ||
      baseId === 'hallowed_scepter' ||
      baseId === 'cl500_absolution' ||
      baseId === 'wz650_prism_lance')
  ) {
    return true;
  }
  // v2.2.0 MD-2.4 Single-Arm Gyro-Torque Mastery & High-Tier Frame Torque Feats
  // Torque-limited 2H melee weapons only (Bows & Balmung already returned false above)
  if (state?.equippedFeats && state.equippedFeats.length > 0) {
    const fnType = resolveWeaponFunctionalType(
      def.id,
      def.category || 'Blades: Straight',
      def.weaponClass,
      def.name
    );
    const hasMd24GyroTorque = state.equippedFeats.some(
      (fid) => fid === 'md_2_4_single_arm_gyro_torque' || fid === 'MD-2.4'
    );
    if (
      hasMd24GyroTorque &&
      (fnType === 'Lance' ||
        fnType === 'Pike' ||
        fnType === 'Boar Spear' ||
        fnType === 'Broad Spear' ||
        fnType === 'Partisan' ||
        fnType === 'Spetum' ||
        fnType === 'Zweihander' ||
        fnType === 'Flamberge' ||
        fnType === 'Executioner Sword' ||
        fnType === 'Odachi' ||
        fnType === 'Dadao' ||
        fnType === 'Falx' ||
        fnType === 'Labrys' ||
        fnType === 'Battle Axe' ||
        fnType === 'Mallet')
    ) {
      return true;
    }
    const hasHeavyGripFeat = state.equippedFeats.some(
      (fid) =>
        fid === 'tree1_superheavy_weapons' ||
        fid === 'main_weapon_twin_link' ||
        fid === 'salvo_link' ||
        fid === 'unyielding_bulwark' ||
        fid === 'unfaltering' ||
        fid === 'artillery_assist' ||
        fid === 'siege_outrigger'
    );
    if (hasHeavyGripFeat) return true;
  }
  return false;
}

/**
 * Returns true if the weapon strictly requires a 2-Handed grip in the Main Slot (`slot1`)
 * and does not have an active Feat, Unique, Legendary, or versatile override.
 */
export function isTwoHandOnlyWeapon(
  weaponOrId?: WeaponDefinition | string | null,
  state?: OrionState
): boolean {
  return isTwoHandWeapon(weaponOrId) && !canBypassTwoHandRestriction(weaponOrId, state);
}

/**
 * Validates whether a weapon can be equipped into `slot1` (Main), `slot2` (Side), or `slot3` (Aux Back) (`v2.1.6` Universal Launcher Mounting & Three-Class Shield Partition):
 * - Class II Advanced Energy Shields (`Mote`, `Disc`, `Corona`, `Rhom`) are strictly restricted to `slot3` (`Aux [BACK]`).
 * - Class III Physical Shields (`Buckler`, `Heater`, `Norman`, `Scutum`, `Tower`, `Aegis`) are 1H Hand Weapons (`slot1` Main or `slot2` Side).
 * - Launchers & Carriers (`Carriers & Munitions`) can be equipped universally in `slot1` (`Main`), `slot2` (`Side`), or `slot3` (`Aux Back`) and never hip-holster.
 * - 2H weapons are Main Slot (`slot1`) only unless overridden by Feat, Unique, Legendary, or variable.
 */
export function canEquipWeaponInSlot(
  weaponOrId: WeaponDefinition | string | null | undefined,
  slot: 'slot1' | 'slot2' | 'slot3',
  state?: OrionState
): { allowed: boolean; reason?: string } {
  if (!weaponOrId) return { allowed: false, reason: 'Unknown equipment.' };
  const def = typeof weaponOrId === 'string' ? getWeaponDefinition(weaponOrId) : weaponOrId;
  if (!def) return { allowed: false, reason: 'Unknown weapon definition.' };

  if (isAdvancedEnergyShieldEquipment(def)) {
    if (slot === 'slot3') {
      return { allowed: true };
    }
    return {
      allowed: false,
      reason: 'Advanced Energy Shields can only be equipped in AUX [BACK] (Slot 3).',
    };
  }

  if (slot === 'slot3') {
    if (isLauncherEquipment(def)) {
      return { allowed: true };
    }
    return {
      allowed: false,
      reason: 'AUX [BACK] slot only accepts Advanced Energy Shields or Launchers & Carriers.',
    };
  }

  if (isLauncherEquipment(def)) {
    return { allowed: true };
  }

  if (slot === 'slot1') {
    return { allowed: true };
  }

  // slot === 'slot2' (Side Hand)
  if (def.legendarySpec?.strictTwoHandedNoOffhand) {
    return {
      allowed: false,
      reason: `${def.name} requires a strict two-handed grip in the MAIN slot.`,
    };
  }
  const mainHandId = state?.equipmentSlots?.slot1 || state?.equippedWeapons?.[0];
  if (mainHandId) {
    const mainDef = getWeaponDefinition(mainHandId);
    if (mainDef?.legendarySpec?.strictTwoHandedNoOffhand) {
      const check = canEquipOffhandWithLegendary(
        mainDef.legendarySpec,
        def.category || 'Blades: Straight'
      );
      if (!check.ok) {
        return {
          allowed: false,
          reason: check.reason,
        };
      }
    }
  }
  if (isTwoHandOnlyWeapon(def, state)) {
    return {
      allowed: false,
      reason: '2H weapons are MAIN slot only unless overridden by a Feat, Unique, or Legendary trait.',
    };
  }
  return { allowed: true };
}

/**
 * Equippable blocking weapons (all Physical Shields and Melee weapons; excludes Class II Advanced Energy Shields).
 * Skill 4 (moveset[3]) is always Block for all equippable blocking weapons.
 */
export function isBlockingWeapon(weaponOrId?: WeaponDefinition | string | null): boolean {
  if (!weaponOrId) return false;
  const def = typeof weaponOrId === 'string' ? getWeaponDefinition(weaponOrId) : weaponOrId;
  if (!def) return false;
  if (isAdvancedEnergyShieldEquipment(def)) return false;
  return Boolean(
    def.canBlock ||
      isPhysicalShieldEquipment(def) ||
      def.equipmentRole === 'melee' ||
      Boolean(def.moveset[3]?.isBlock)
  );
}

/**
 * Canonical Assignable Weapon Skill Slot Proxies (Slots 1..4).
 * Pure slot-binding metadata — all combat stats (tell, action, cd, heat, damage, type, family, range)
 * are sourced strictly from the equipped weapon's `moveset[weaponSkillSlot]` entry in `getResolvedActionDescriptor`.
 */
export const WEAPON_SKILL_ACTIONS: OrionActionTemplate[] = [
  {
    id: 'weapon_skill_1',
    name: 'Weapon Skill 1 (Default L)',
    shortLabel: 'WPN SKILL 1',
    sourceCategory: 'weapon',
    sourceLabel: 'Active Weapon [Slot 1]',
    weaponSkillSlot: 1,
    sortOrder: 1,
    description: 'Executes the active weapon’s Slot 1 ability.',
  },
  {
    id: 'weapon_skill_2',
    name: 'Weapon Skill 2 (Default R)',
    shortLabel: 'WPN SKILL 2',
    sourceCategory: 'weapon',
    sourceLabel: 'Active Weapon [Slot 2]',
    weaponSkillSlot: 2,
    sortOrder: 2,
    description: 'Executes the active weapon’s Slot 2 ability.',
  },
  {
    id: 'weapon_skill_3',
    name: 'Weapon Skill 3',
    shortLabel: 'WPN SKILL 3',
    sourceCategory: 'weapon',
    sourceLabel: 'Active Weapon [Slot 3]',
    weaponSkillSlot: 3,
    sortOrder: 3,
    description: 'Executes the active weapon’s Slot 3 ability.',
  },
  {
    id: 'weapon_skill_4',
    name: 'Weapon Skill 4',
    shortLabel: 'WPN SKILL 4',
    sourceCategory: 'weapon',
    sourceLabel: 'Active Weapon [Slot 4]',
    weaponSkillSlot: 4,
    sortOrder: 4,
    description: 'Executes the active weapon’s Slot 4 ability.',
  },
];
