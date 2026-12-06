/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ItemWikiDefinition, OrionState } from '../../../../types';
import { avalon } from '../../../equipment/weapons/base_sprites';
import { AMULET_ICON_BASE64 } from './bedivere_relic';

function grantInventoryItemPure(state: OrionState, itemId: string, count: number = 1): void {
  state.inventorySlots = state.inventorySlots || [];
  const existing = state.inventorySlots.find((entry) => entry.itemId === itemId);
  if (existing) {
    existing.count += count;
  } else {
    state.inventorySlots.push({ itemId, count });
  }
}

/**
 * Counts how many of the 3 distinct Bog Knight Relics (`bedivere_relic_chalice`, `bedivere_relic_spur`, `bedivere_relic_dew`) have been recovered in `inventorySlots` or `flags`.
 */
export function countRecoveredBogKnightRelics(
  inventorySlots?: OrionState['inventorySlots'],
  flags?: Record<string, string | number | boolean>
): number {
  const slots = inventorySlots || [];
  const f = flags || {};
  const hasChalice =
    Boolean(
      f['relic_claimed:bedivere_relic_chalice'] ||
        f.bog_relic_boss_1 ||
        f.mini_dng_percival_cleared
    ) || slots.some((s) => s.itemId === 'bedivere_relic_chalice' && s.count > 0);
  const hasSpur =
    Boolean(
      f['relic_claimed:bedivere_relic_spur'] ||
        f.bog_relic_boss_2 ||
        f.mini_dng_tristan_cleared
    ) || slots.some((s) => s.itemId === 'bedivere_relic_spur' && s.count > 0);
  const hasDew =
    Boolean(
      f['relic_claimed:bedivere_relic_dew'] ||
        f.bog_relic_boss_3 ||
        f.mini_dng_bors_cleared
    ) || slots.some((s) => s.itemId === 'bedivere_relic_dew' && s.count > 0);
  return (hasChalice ? 1 : 0) + (hasSpur ? 1 : 0) + (hasDew ? 1 : 0);
}

/**
 * Returns `true` when all 3 Bog Knight Relics have been recovered.
 */
export function hasAllThreeBogKnightRelics(
  inventorySlots?: OrionState['inventorySlots'],
  flags?: Record<string, string | number | boolean>
): boolean {
  return countRecoveredBogKnightRelics(inventorySlots, flags) >= 3;
}

/**
 * Counts how many of the 4 Sovereign Seals (`seal_legion`, `seal_tide`, `seal_north_march`, `seal_white_tower`) have been broken in `inventorySlots` or `flags`.
 */
export function countBrokenSovereignSeals(
  inventorySlots?: OrionState['inventorySlots'],
  flags?: Record<string, string | number | boolean>
): number {
  const slots = inventorySlots || [];
  const f = flags || {};
  const hasLegion =
    Boolean(f.seal_legion || f.pellinore_cleared) ||
    slots.some((s) => s.itemId === 'seal_legion' && s.count > 0);
  const hasTide =
    Boolean(f.seal_tide || f.gareth_cleared) ||
    slots.some((s) => s.itemId === 'seal_tide' && s.count > 0);
  const hasNorthMarch =
    Boolean(f.seal_north_march || f.gawain_cleared) ||
    slots.some((s) => s.itemId === 'seal_north_march' && s.count > 0);
  const hasWhiteTower =
    Boolean(f.seal_white_tower || f.lancelot_cleared) ||
    slots.some((s) => s.itemId === 'seal_white_tower' && s.count > 0);
  return (
    (hasLegion ? 1 : 0) +
    (hasTide ? 1 : 0) +
    (hasNorthMarch ? 1 : 0) +
    (hasWhiteTower ? 1 : 0)
  );
}

/**
 * Returns `true` when all 4 Sovereign Seals (`seal_legion`, `seal_tide`, `seal_north_march`, `seal_white_tower`) have been broken.
 */
export function hasAllFourSovereignSeals(
  inventorySlots?: OrionState['inventorySlots'],
  flags?: Record<string, string | number | boolean>
): boolean {
  return countBrokenSovereignSeals(inventorySlots, flags) >= 4;
}

function recordBogKnightRelicProgress(
  state: OrionState,
  itemId: string,
  relicTitle: string
): string {
  grantInventoryItemPure(state, itemId, 1);
  grantInventoryItemPure(state, 'bedivere_relic', 1);
  state.flags = state.flags || {};
  state.flags[`relic_claimed:${itemId}`] = true;
  const collectedCount = countRecoveredBogKnightRelics(state.inventorySlots, state.flags);
  state.flags.bedivere_list_items = Math.max(
    Number(state.flags.bedivere_list_items || 0),
    collectedCount
  );
  return collectedCount >= 3
    ? `${relicTitle} RECOVERED (3/3 BOG KNIGHT RELICS) · THE LADY OF THE LAKE SANCTUM AWAITS`
    : `${relicTitle} RECOVERED (${collectedCount}/3 BOG KNIGHT RELICS)`;
}

function recordSovereignSealProgress(
  state: OrionState,
  sealId: string,
  sealTitle: string
): string {
  grantInventoryItemPure(state, sealId, 1);
  state.flags = state.flags || {};
  state.flags[sealId] = true;
  const sealCount = countBrokenSovereignSeals(state.inventorySlots, state.flags);
  state.flags.albion_seals_broken = sealCount;
  if (sealCount >= 4) {
    state.flags.albion_citadel_unbarred = true;
  }
  return sealCount >= 4
    ? `${sealTitle} BROKEN (4/4 SOVEREIGN SEALS) · ALBION INNER CITADEL UNBARRED!`
    : `${sealTitle} BROKEN (${sealCount}/4 SOVEREIGN SEALS)`;
}

/**
 * Canonical database definition for `bedivereRelicChaliceItem` (`Tarnished Grail Chalice`, id `'bedivere_relic_chalice'`, slot `'key'`) —
 * Bog Knight Relic I recovered from Sir Percival's Sunken Reliquary mini-dungeon (`-2,1`).
 * Wiring: Auto-discovered by `src/cartridges/orion/database/items/index.ts`.
 * Removal: Delete `src/cartridges/orion/database/items/quest/belldor/atlas_relics_and_seals.ts` and its export line in `quest/belldor/index.ts`.
 */
export const bedivereRelicChaliceItem: ItemWikiDefinition = {
  id: 'bedivere_relic_chalice',
  name: 'Tarnished Grail Chalice (Knight Relic I)',
  category: 'key',
  description:
    '0 WT Bog Knight Relic I · Recovered from Sir Percival in the Sunken Reliquary (-2,1). Resonates at the Lady of the Lake Sanctum (1/3).',
  lore: 'A salt-corroded ritual chalice carried by Sir Percival into the western mire.',
  buyPrice: 0,
  sellPrice: 0,
  lightBonus: 3,
  iconColor: '#38bdf8',
  iconSprite: {
    base64: AMULET_ICON_BASE64,
    cellWidth: 16,
    cellHeight: 16,
    anchor: 'bottom-center',
  },
  onCollect(state, ctx) {
    const msg = recordBogKnightRelicProgress(
      state,
      'bedivere_relic_chalice',
      'TARNISHED GRAIL CHALICE'
    );
    ctx.say(msg);
  },
};

/**
 * Canonical database definition for `bedivereRelicSpurItem` (`Broken Spur of Camlann`, id `'bedivere_relic_spur'`, slot `'key'`) —
 * Bog Knight Relic II recovered from Sir Tristan's Drowned Chapel mini-dungeon (`1,2`).
 * Wiring: Auto-discovered by `src/cartridges/orion/database/items/index.ts`.
 * Removal: Delete `src/cartridges/orion/database/items/quest/belldor/atlas_relics_and_seals.ts`.
 */
export const bedivereRelicSpurItem: ItemWikiDefinition = {
  id: 'bedivere_relic_spur',
  name: 'Broken Spur of Camlann (Knight Relic II)',
  category: 'key',
  description:
    '0 WT Bog Knight Relic II · Recovered from Sir Tristan in the Drowned Chapel (1,2). Resonates at the Lady of the Lake Sanctum (2/3).',
  lore: 'A gilded cavalry spur sheared off during the final stand before Camelot desynchronized.',
  buyPrice: 0,
  sellPrice: 0,
  lightBonus: 3,
  iconColor: '#c084fc',
  iconSprite: {
    base64: AMULET_ICON_BASE64,
    cellWidth: 16,
    cellHeight: 16,
    anchor: 'bottom-center',
  },
  onCollect(state, ctx) {
    const msg = recordBogKnightRelicProgress(
      state,
      'bedivere_relic_spur',
      'BROKEN SPUR OF CAMLANN'
    );
    ctx.say(msg);
  },
};

/**
 * Canonical database definition for `bedivereRelicDewItem` (`Vial of Avalon Dew`, id `'bedivere_relic_dew'`, slot `'key'`) —
 * Bog Knight Relic III recovered from Sir Bors's Sunken Watchtower mini-dungeon (`2,-2`).
 * Wiring: Auto-discovered by `src/cartridges/orion/database/items/index.ts`.
 * Removal: Delete `src/cartridges/orion/database/items/quest/belldor/atlas_relics_and_seals.ts`.
 */
export const bedivereRelicDewItem: ItemWikiDefinition = {
  id: 'bedivere_relic_dew',
  name: 'Vial of Avalon Dew (Knight Relic III)',
  category: 'key',
  description:
    '0 WT Bog Knight Relic III · Recovered from Sir Bors in the Sunken Watchtower (2,-2). Resonates at the Lady of the Lake Sanctum (3/3).',
  lore: 'A sealed crystal phial of luminous lake-condensate guarded by Sir Bors in the eastern fen.',
  buyPrice: 0,
  sellPrice: 0,
  lightBonus: 3,
  iconColor: '#22d3ee',
  iconSprite: {
    base64: AMULET_ICON_BASE64,
    cellWidth: 16,
    cellHeight: 16,
    anchor: 'bottom-center',
  },
  onCollect(state, ctx) {
    const msg = recordBogKnightRelicProgress(
      state,
      'bedivere_relic_dew',
      'VIAL OF AVALON DEW'
    );
    ctx.say(msg);
  },
};

/**
 * Canonical database definition for `scabbardOfAvalonItem` (`The Scabbard of Avalon`, id `'scabbard_of_avalon'`, slot `'key'`) —
 * Secret Sanctum Relic awarded upon defeating The Lady of the Lake after presenting the 3 Bog Knight Relics.
 * Wiring: Auto-discovered by `src/cartridges/orion/database/items/index.ts`.
 * Removal: Delete `src/cartridges/orion/database/items/quest/belldor/atlas_relics_and_seals.ts`.
 */
export const scabbardOfAvalonItem: ItemWikiDefinition = {
  id: 'scabbard_of_avalon',
  name: 'The Scabbard of Avalon',
  category: 'key',
  description:
    '0 WT Secret Sanctum Relic · Awarded by The Lady of the Lake. Grants +6 Passive Light Resonance & wards Layer 2 Armor Durability in mire hazards.',
  lore: 'Worth tenfold the blade itself; while borne, its bearer suffers no mortal corrosion from the drowned waters of Belldor.',
  buyPrice: 0,
  sellPrice: 0,
  lightBonus: 6,
  iconColor: '#fde047',
  iconSprite: {
    base64: avalon,
    cellWidth: 16,
    cellHeight: 16,
    anchor: 'bottom-center',
  },
  onCollect(state, ctx) {
    grantInventoryItemPure(state, 'scabbard_of_avalon', 1);
    state.flags = state.flags || {};
    state.flags.scabbard_of_avalon_claimed = true;
    ctx.say('CLAIMED SECRET RELIC: THE SCABBARD OF AVALON (+6 LIGHT & MIRE WARD)');
  },
};

/**
 * Canonical database definition for `sealLegionItem` (`Seal of the Legion`, id `'seal_legion'`, slot `'key'`) —
 * Sovereign Seal 1/4 claimed from Sir Pellinore & the Questing Beast in Caer-Usk's Chapel Perilous (`West Spoke`).
 * Wiring: Auto-discovered by `src/cartridges/orion/database/items/index.ts`.
 * Removal: Delete `src/cartridges/orion/database/items/quest/belldor/atlas_relics_and_seals.ts`.
 */
export const sealLegionItem: ItemWikiDefinition = {
  id: 'seal_legion',
  name: 'Seal of the Legion (West Spoke · Caer-Usk)',
  category: 'key',
  description:
    '0 WT Sovereign Seal (1/4) · Claimed from Sir Pellinore in The Chapel Perilous (Caer-Usk). Required to unbar Albion Inner Citadel.',
  lore: 'Cast from white Caer-Usk marble and legionary bronze; bears the crest of the Questing Beast.',
  buyPrice: 0,
  sellPrice: 0,
  lightBonus: 4,
  iconColor: '#f59e0b',
  iconSprite: {
    base64: AMULET_ICON_BASE64,
    cellWidth: 16,
    cellHeight: 16,
    anchor: 'bottom-center',
  },
  onCollect(state, ctx) {
    ctx.say(recordSovereignSealProgress(state, 'seal_legion', 'SEAL OF THE LEGION'));
  },
};

/**
 * Canonical database definition for `sealTideItem` (`Seal of the Tide`, id `'seal_tide'`, slot `'key'`) —
 * Sovereign Seal 2/4 claimed from Sir Gareth in Tintagael's Tower of the Red Launds (`Southwest Spoke`).
 * Wiring: Auto-discovered by `src/cartridges/orion/database/items/index.ts`.
 * Removal: Delete `src/cartridges/orion/database/items/quest/belldor/atlas_relics_and_seals.ts`.
 */
export const sealTideItem: ItemWikiDefinition = {
  id: 'seal_tide',
  name: 'Seal of the Tide (Southwest Spoke · Tintagael)',
  category: 'key',
  description:
    '0 WT Sovereign Seal (2/4) · Claimed from Sir Gareth in Tower of the Red Launds (Tintagael). Required to unbar Albion Inner Citadel.',
  lore: 'Forged in the sea-battered basalt of Tintagael and tempered by the four elemental conduits.',
  buyPrice: 0,
  sellPrice: 0,
  lightBonus: 4,
  iconColor: '#38bdf8',
  iconSprite: {
    base64: AMULET_ICON_BASE64,
    cellWidth: 16,
    cellHeight: 16,
    anchor: 'bottom-center',
  },
  onCollect(state, ctx) {
    ctx.say(recordSovereignSealProgress(state, 'seal_tide', 'SEAL OF THE TIDE'));
  },
};

/**
 * Canonical database definition for `sealNorthMarchItem` (`Seal of the North-March`, id `'seal_north_march'`, slot `'key'`) —
 * Sovereign Seal 3/4 claimed from Sir Gawain in Carduel's Green Chapel Hold (`North Spoke`).
 * Wiring: Auto-discovered by `src/cartridges/orion/database/items/index.ts`.
 * Removal: Delete `src/cartridges/orion/database/items/quest/belldor/atlas_relics_and_seals.ts`.
 */
export const sealNorthMarchItem: ItemWikiDefinition = {
  id: 'seal_north_march',
  name: 'Seal of the North-March (North Spoke · Carduel)',
  category: 'key',
  description:
    '0 WT Sovereign Seal (3/4) · Claimed from Sir Gawain in The Green Chapel Hold (Carduel). Required to unbar Albion Inner Citadel.',
  lore: 'Etched with the solar pentangle of Carduel; radiates the noon-tide heat of Sir Gawain.',
  buyPrice: 0,
  sellPrice: 0,
  lightBonus: 4,
  iconColor: '#4ade80',
  iconSprite: {
    base64: AMULET_ICON_BASE64,
    cellWidth: 16,
    cellHeight: 16,
    anchor: 'bottom-center',
  },
  onCollect(state, ctx) {
    ctx.say(
      recordSovereignSealProgress(state, 'seal_north_march', 'SEAL OF THE NORTH-MARCH')
    );
  },
};

/**
 * Canonical database definition for `sealWhiteTowerItem` (`Seal of the White Tower`, id `'seal_white_tower'`, slot `'key'`) —
 * Sovereign Seal 4/4 claimed from Sir Lancelot in Joyous Gard's Dolorous Tower (`East Spoke`).
 * Wiring: Auto-discovered by `src/cartridges/orion/database/items/index.ts`.
 * Removal: Delete `src/cartridges/orion/database/items/quest/belldor/atlas_relics_and_seals.ts`.
 */
export const sealWhiteTowerItem: ItemWikiDefinition = {
  id: 'seal_white_tower',
  name: 'Seal of the White Tower (East Spoke · Joyous Gard)',
  category: 'key',
  description:
    '0 WT Sovereign Seal (4/4) · Claimed from Sir Lancelot in The Dolorous Tower (Joyous Gard). Required to unbar Albion Inner Citadel.',
  lore: 'Silver signet of Joyous Gard bearing the crossed dueling blades of Sir Lancelot.',
  buyPrice: 0,
  sellPrice: 0,
  lightBonus: 4,
  iconColor: '#e2e8f0',
  iconSprite: {
    base64: AMULET_ICON_BASE64,
    cellWidth: 16,
    cellHeight: 16,
    anchor: 'bottom-center',
  },
  onCollect(state, ctx) {
    ctx.say(
      recordSovereignSealProgress(state, 'seal_white_tower', 'SEAL OF THE WHITE TOWER')
    );
  },
};
