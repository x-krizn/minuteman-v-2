/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AreaWikiDefinition } from '../../../../../../types';

/**
 * Canonical database definition for `camelotBorderTownArea` (`CAMELOT BORDER TOWN`, id `'camelot_border_town'`, scope `'local'`) —
 * Locked second zone of Belldor comprising the 40x30 five-gate seamless Border Town grid (`4,0` with embedded walled Forge, Garrison Armory, Market Hall, and Cloister), Cathedral District (`5,0` bridging the Bog North Courtyard and South Graveyard), and South Cathedral Courtyard Graveyard (`4,2` with the walled Crypt Dungeon Entrance Vestibule).
 */
export const camelotBorderTownArea: AreaWikiDefinition = {
  id: 'camelot_border_town',
  name: 'CAMELOT BORDER TOWN',
  title: 'Five-Gate Town Plaza, Contained Forge, Cathedral & South Courtyard Graveyard (border-town-v1.md · LOCKED)',
  scope: 'local',
  regionId: 'region_belldor_outskirts',
  biomeId: 'camelot_border_town',
  world: 'Belldor (Camelot)',
  recommendedLevels: 'Levels 3–6',
  specStatus: 'LOCKED',
  docRef: 'Belldor Outskirts Layout Revision.md',
  openDesignId: 'OD-BT-01',
  description:
    'Belldor Outskirts hub comprising the 40x30 Border Town plaza & Dwarf Forge (4,0), Cathedral Main Floor (5,0), 4-Floor Cathedral Undercroft leading to The Lady of the Lake (2,1), Cathedral Graveyard (4,2) & 6-Floor Cathedral Crypts, and the 2-Floor Albion Prison south of town.',
  lore:
    'Everyone here suffers from Grail Sickness. Factions fight over the road to the Camelot Waygate while Novarin orc raids strike without warning.',
  localMapIds: [
    'map_border_town_market',
    'map_border_town_cathedral',
    'map_cathedral_undercroft',
    'map_bog_sunken_crypts',
    'map_albion_prison',
  ],
  globalMapIds: ['global_desync_outskirts_map'],
  connectedAreaIds: ['m00_the_bog', 'camelot_interior', 'global_shattered_wilds_area'],
  spawnAnchor: { room: '4,0', x: 320, y: 32 },
  exitAnchor: { room: '5,0', x: 128, y: 96 },
  waystation: {
    id: 'ws_border_town_market',
    name: 'Border Town Plaza & Forge Waystation',
    regionId: 'region_belldor_outskirts',
    areaId: 'camelot_border_town',
    mapId: 'map_border_town_market',
    room: '4,0',
    x: 312,
    y: 264,
    lore: 'Central hearth spire and Open-Front Dwarf Forge in the Border Town plaza that holds local alignment despite the town’s temporal drift.',
  },
  lootPool: {
    equipmentIds: [
      'rs450_radiant_projector',
      'hl220_lightburst_lance',
      'tig_edge',
      'sv18_serpent',
      'sr440_shadowfang',
      's6_phantom_edge',
      'wz650_prism_lance',
      'wz800_arclight_cannon',
      'cl700_sanctifier',
      'cl500_absolution',
      'hallowed_scepter',
      'sr910_longshot',
      'vx700_ghost_rail',
      'm520_siege_mortar',
      'cl850_tempest',
      'arc900_nova_howitzer',
      'arc950_starfall',
    ],
    gemIds: ['titanite', 'moonstone', 'demantoid', 'kyanite', 'charoite'],
    consumableIds: ['demantoid_flask', 'grail_water'],
    equipmentDropChance: 0.55,
  },
  zoneFeatures: [
    {
      name: 'Border Town Plaza, Open-Front Dwarf Forge & Five Gates',
      detail: '40x30 walled settlement with North Bog Gate, NW Cathedral Avenue, West Graveyard Gate, fortified South Albion Prison Portcullis & East Albion Gate',
      status: 'LOCKED',
      coord: '4,0',
    },
    {
      name: 'Cathedral Main Floor & 4-Floor Undercroft -> Lady of the Lake',
      detail: 'Open nave (5,0) connecting East to Bog Courtyard (2,2), South to Graveyard (4,2), and West freely into the 4F Undercroft -> 2,1',
      status: 'LOCKED',
      coord: '5,0',
    },
    {
      name: 'Cathedral Graveyard & 6-Floor Cathedral Crypts',
      detail: 'Graveyard (4,2) bridging Cathedral and Border Town with the entrance to the 6-Floor Cathedral Crypts (B1F–B6F)',
      status: 'LOCKED',
      openDesignId: 'OD-BT-01',
      coord: '4,2',
    },
    {
      name: 'Albion Prison (2-Floor Dungeon · Bog Wurm Hivelord)',
      detail: 'South of Border Town (4,0); sealed until the East Ravine Orc War Chief (1,0) is defeated',
      status: 'LOCKED',
      coord: 'prison_f1_r1',
    },
  ],
};
