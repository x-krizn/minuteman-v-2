/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  BELLDOR_ENEMY_EQUIPMENT_LOADOUTS,
  getEnemyLoadoutDropPool,
  getEnemyLoadoutGemPool,
} from '../../database/enemies/belldor/enemyLoadouts';
import {
  CANONICAL_HARDWARE_CATALOG,
  findHardwareItemByNameOrId,
} from '../../database/equipment/chassis_hardware';
import {
  getWeaponDefinition,
  isTwoHandOnlyWeapon,
  WEAPON_REGISTRY,
} from '../../database/equipment/weapons';
import {
  BESPOKE_WEAPON_COMPONENT_BY_ID,
  getOwnedWeaponCount,
  isEquipmentUnlocked,
} from '../../database/progression';
import { AREA_REGISTRY, REGION_REGISTRY } from '../../database/world';
import {
  getCanonicalRoomPersistenceKey,
  isRoomCacheLooted,
  markRoomCacheLooted,
} from '../../database/world/global/biomes/general/tiles/doodads_atlas';
import { OrionState } from '../../types';
import { ORION_ROOM_METADATA, ROOM_REGISTRY } from './roomLoader';

export { getCanonicalRoomPersistenceKey, isRoomCacheLooted, markRoomCacheLooted };

// [ORION-ANCHOR: CONTEXTUAL-LOOT-TABLES]
/**
 * Exported const `ENEMY_EQUIPMENT_DROP_POOLS` (enemy equipment drop pools) in `worldPersistence.ts`.
 * Derived directly from each Belldor enemy's canonical equipped weapon, armor/sub-system hardware, and installed looted weapon components (`BELLDOR_ENEMY_EQUIPMENT_LOADOUTS`).
 */
export const ENEMY_EQUIPMENT_DROP_POOLS: Record<
  string,
  { equipmentIds: string[]; baseChance: number }
> = Object.fromEntries(
  Object.entries(BELLDOR_ENEMY_EQUIPMENT_LOADOUTS).map(([key, loadout]) => [
    key,
    {
      equipmentIds: getEnemyLoadoutDropPool(key),
      baseChance: loadout.dropBaseChance ?? (key.includes('knight') || key.includes('lady') || key.includes('boss') ? 1.0 : 0.28),
    },
  ])
);

/**
 * Type contract for `ContextualLootQuery` (contextual loot query) in `worldPersistence.ts`.
 */
export interface ContextualLootQuery {
  enemyType?: string;
  spawnKey?: string;
  roomCoord?: string;
  areaId?: string;
  regionId?: string;
  allowSecondCopy?: boolean;
}

/**
 * Resolves a contextual weapon, auxiliary, looted weapon component (`wmod_*`), armor, reactor, or sensor drop across the hierarchy:
 * `Defeated Enemy's Equipped Loadout -> Room Pool -> Area Pool -> Region Pool -> Universal Catalog`.
 * Enforces Exterior Armor, Sub-System & Component Acquisition Rules:
 * - When an enemy is defeated (`query.enemyType`), drops roll directly from that enemy's equipped weapon, armor/sub-system hardware, and installed `LOOTED` weapon components (`getEnemyLoadoutDropPool`).
 * - `forge_blueprint` exterior armor pieces (`Sets 12–15`) and `material_crafted` internal sub-modules NEVER drop directly as ready-to-wear gear.
 */
export function resolveContextualEquipmentDrop(
  state: OrionState,
  query: ContextualLootQuery
): string | undefined {
  const roomKey = query.roomCoord || state.room;
  const meta = ORION_ROOM_METADATA[roomKey];
  const areaId = query.areaId || meta?.areaId || state.areaId || 'm00_the_bog';
  const areaDef = AREA_REGISTRY[areaId];
  const regionId =
    query.regionId || meta?.regionId || state.regionId || areaDef?.regionId || 'region_belldor_outskirts';
  const regionDef = REGION_REGISTRY[regionId];

  const isDirectEnemyDrop = Boolean(query.enemyType);
  const enemyPool = query.enemyType
    ? getEnemyLoadoutDropPool(query.enemyType, query.spawnKey)
    : [];
  const enemyPoolSet = new Set(enemyPool);

  const isEligibleDropId = (id: string): boolean => {
    if (id.startsWith('bp_armor_')) {
      return isDirectEnemyDrop && enemyPoolSet.has(id);
    }
    const bespokeMod = BESPOKE_WEAPON_COMPONENT_BY_ID[id];
    if (bespokeMod) {
      return bespokeMod.acquisitionSource === 'LOOTED';
    }
    const wDef = getWeaponDefinition(id);
    if (wDef) {
      // Legendary folklore relics never drop from random loot pools
      return wDef.weaponTier !== 'legendary';
    }
    const hwDef = findHardwareItemByNameOrId(id);
    if (!hwDef) return false;
    // forge_blueprint exterior armor and material_crafted sub-modules never drop as ready-to-wear loot (Sets 12-15 drop via their bp_armor_* blueprint instead)
    if (
      hwDef.acquisition === 'forge_blueprint' ||
      hwDef.subSystemOrigin === 'material_crafted' ||
      hwDef.origin === 'crafted'
    ) {
      return false;
    }
    // If the defeated enemy explicitly wears/equips this hardware in their loadout, it is directly eligible to drop!
    if (isDirectEnemyDrop && enemyPoolSet.has(id)) {
      return true;
    }
    // Fallback ambient pools: starter_post_boss exterior armor sets and mech_unique_tech sub-modules outside the enemy's own loadout stay in post-boss caches
    const isExteriorArmor =
      hwDef.slot === 'plating' || hwDef.slot === 'head' || hwDef.slot === 'arms';
    if (
      (isExteriorArmor || hwDef.subSystemOrigin === 'mech_unique_tech') &&
      isDirectEnemyDrop
    ) {
      return false;
    }
    return true;
  };

  // For direct enemy drops, prioritize the defeated enemy's actual equipped gear and installed components first
  const roomPool = meta?.lootPool?.equipmentIds || ROOM_REGISTRY[roomKey]?.lootPool?.equipmentIds || [];
  const areaPool = areaDef?.lootPool?.equipmentIds || [];
  const regionPool = regionDef?.lootPool?.equipmentIds || [];
  const universalWeaponIds = Object.keys(WEAPON_REGISTRY);
  const universalHardwareIds = CANONICAL_HARDWARE_CATALOG.map((hw) => hw.id);

  const combinedOrderedPool = Array.from(
    new Set(
      isDirectEnemyDrop && enemyPool.length > 0
        ? [...enemyPool, ...roomPool, ...areaPool, ...regionPool]
        : [
            ...enemyPool,
            ...roomPool,
            ...areaPool,
            ...regionPool,
            ...universalWeaponIds,
            ...universalHardwareIds,
          ]
    )
  ).filter(isEligibleDropId);

  const firstCopyId = combinedOrderedPool.find((id) => !isEquipmentUnlocked(state, id));
  if (firstCopyId) {
    return firstCopyId;
  }

  if (query.allowSecondCopy !== false) {
    const secondCopyCandidates = Array.from(
      new Set([
        ...combinedOrderedPool,
        ...(state.equippedWeapons || []),
        ...(state.equipmentSlots?.unlockedEquipment || []),
      ])
    ).filter(isEligibleDropId);
    const secondCopyId = secondCopyCandidates.find((id) => {
      const bespokeMod = BESPOKE_WEAPON_COMPONENT_BY_ID[id];
      if (bespokeMod) {
        return getOwnedWeaponCount(state, bespokeMod.id) < 2;
      }
      const wDef = getWeaponDefinition(id);
      const hwDef = findHardwareItemByNameOrId(id);
      if (wDef) {
        return !isTwoHandOnlyWeapon(wDef) && getOwnedWeaponCount(state, id) < 2;
      }
      if (hwDef) {
        return getOwnedWeaponCount(state, hwDef.id) < 2;
      }
      return false;
    });
    if (secondCopyId) {
      return secondCopyId;
    }
  }

  // If the pilot already owns 2 copies of everything in the enemy's loadout, roll a random salvage piece from the enemy's own equipped pool (excluding already-unlocked blueprints)
  if (isDirectEnemyDrop && enemyPool.length > 0) {
    const eligibleEnemyPool = enemyPool.filter(
      (id) => isEligibleDropId(id) && (!id.startsWith('bp_armor_') || !isEquipmentUnlocked(state, id))
    );
    if (eligibleEnemyPool.length > 0) {
      return eligibleEnemyPool[Math.floor(Math.random() * eligibleEnemyPool.length)];
    }
  }

  return undefined;
}

/**
 * Executes `resolveContextualGemPool` (resolve contextual gem pool) in `worldPersistence.ts`.
 * Rolls directly from the defeated enemy's socketed gemstone loadout (`getEnemyLoadoutGemPool`).
 */
export function resolveContextualGemPool(
  state: OrionState,
  enemyType?: string,
  spawnKey?: string
): string[] {
  if (enemyType) {
    const loadoutGems = getEnemyLoadoutGemPool(enemyType, spawnKey);
    if (loadoutGems && loadoutGems.length > 0) {
      return loadoutGems;
    }
  }
  const meta = ORION_ROOM_METADATA[state.room];
  if (meta?.lootPool?.gemIds && meta.lootPool.gemIds.length > 0) {
    return meta.lootPool.gemIds;
  }
  const areaDef = AREA_REGISTRY[meta?.areaId || state.areaId || 'm00_the_bog'];
  if (areaDef?.lootPool?.gemIds && areaDef.lootPool.gemIds.length > 0) {
    return areaDef.lootPool.gemIds;
  }
  const regionDef = REGION_REGISTRY[meta?.regionId || state.regionId || 'region_belldor_outskirts'];
  if (regionDef?.lootPool?.gemIds && regionDef.lootPool.gemIds.length > 0) {
    return regionDef.lootPool.gemIds;
  }
  return ['moonstone', 'rubellite', 'hematite', 'spinel'];
}

/**
 * Executes `evaluateCathedralDoorStatus` (evaluate cathedral door status) in `worldPersistence.ts`.
 */
export function evaluateCathedralDoorStatus(state: OrionState): {
  canOpen: boolean;
  reason: string;
} {
  const flags = state.flags || {};
  const fragments = Number(flags.grail_fragments || 0);
  const switches = Number(flags.dungeon_switches || 0);
  const trust = Number(flags.town_trust || 0);
  const requiredTrust = flags.bedivere_ring_choice === 'taken' ? 5 : 3;

  if (fragments >= 3) {
    return { canOpen: true, reason: 'BY FORCE (3/3 GRAIL FRAGMENTS)' };
  }
  if (switches >= 3) {
    return { canOpen: true, reason: 'BY EXPLORATION (3/3 HIDDEN SWITCHES)' };
  }
  if (trust >= requiredTrust) {
    return { canOpen: true, reason: `BY TOWN TRUST (${trust}/${requiredTrust})` };
  }

  return {
    canOpen: false,
    reason: `FORCE (${fragments}/3) · SWITCHES (${switches}/3) · TRUST (${trust}/${requiredTrust})`,
  };
}
