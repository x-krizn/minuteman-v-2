/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { RegionDefinition } from '../../../../../types';

/**
 * Canonical database definition for `regionBelldorOutskirts` (`Belldor — M00 The Bog & Outskirts`, id `'region_belldor_outskirts'`, scope `'local'`) —
 * The outer marshlands of Belldor housing the locked starting zone M00 The Bog (`bog-v2.md`) and seamless Unified Bog Expanse.
 */
export const regionBelldorOutskirts: RegionDefinition = {
  id: 'region_belldor_outskirts',
  name: 'Belldor — Outskirts (The Bog & Border Town)',
  title: 'M00 The Bog, Cathedral Complex, Border Town & Albion Prison (LOCKED)',
  scope: 'local',
  world: 'Belldor (Camelot)',
  culture: 'Arthurian (Canon Original Story)',
  defaultBiomeId: 'belldor_bog',
  desyncStatus: 'Drifting',
  description:
    'The outer marshlands and contested borderlands of Belldor encompassing M00 The Bog, the Cathedral & 4F Undercroft, 6F Cathedral Crypts, Border Town, and the 2F Albion Prison.',
  lore:
    'A drowned maze of fallen trees, monastery ruins, and corrosive bog water bordering the fortified gateway settlement of Border Town.',
  localAreaIds: ['m00_the_bog', 'camelot_border_town'],
  globalAreaIds: ['global_shattered_wilds_area'],
  connectedRegionIds: ['region_belldor_camelot_heartland', 'global_aether_sea_expanse'],
  lootPool: {
    equipmentIds: [
      's2_turbine_khopesh',
      'aegis_charge_buckler',
      'n55_gladius',
      'm300_hasta',
      'm450_pilum',
      'b25_brushcutter',
      'm350_mauler',
      'siegebreaker',
      'ls900_swordspear',
      'sv12_viper',
      's4_whisper_blade',
      'wz450_sparkstrike',
      'cl350_litany',
    ],
    gemIds: ['spinel', 'hematite', 'carnelian', 'moonstone', 'charoite', 'rubellite'],
    consumableIds: ['demantoid_flask', 'grail_water'],
    equipmentDropChance: 0.4,
  },
};
