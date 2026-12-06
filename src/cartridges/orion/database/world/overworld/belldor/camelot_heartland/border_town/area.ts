/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AreaWikiDefinition } from '../../../../../../types';

/**
 * Canonical database definition for `camelotBorderTownArea` (`CAMELOT BORDER TOWN`, id `'camelot_border_town'`, scope `'local'`) —
 * Locked second zone of Belldor comprising the Outer Perimeter (spawn from the Bog), Market District (central hub), Barracks Quarter (Percival/Tristan/Bors patrols), Cathedral District (lore zone), and the Dungeon Entrance leading to the Deep Dungeon (`UNDEFINED`: `OD-BT-01`) and Camelot Waygate Key.
 */
export const camelotBorderTownArea: AreaWikiDefinition = {
  id: 'camelot_border_town',
  name: 'CAMELOT BORDER TOWN',
  title: 'Outer Perimeter, Market, Barracks & Cathedral (border-town-v1.md · LOCKED)',
  scope: 'local',
  regionId: 'region_belldor_camelot_heartland',
  biomeId: 'camelot_border_town',
  world: 'Belldor (Camelot)',
  recommendedLevels: 'Levels 3–6',
  specStatus: 'LOCKED',
  docRef: 'border-town-v1.md',
  openDesignId: 'OD-BT-01',
  description:
    'Locked second zone of Belldor comprising the Outer Perimeter (spawn from the Bog), Market District (central hub), Barracks Quarter (Percival/Tristan/Bors patrols), Cathedral District (lore zone), and the Dungeon Entrance leading to the Deep Dungeon (UNDEFINED: OD-BT-01) and Camelot Waygate Key.',
  lore:
    'Everyone here suffers from Grail Sickness. Factions fight over the road to the Camelot Waygate while Novarin orc raids strike without warning.',
  localMapIds: [
    'map_border_town_market',
    'map_border_town_barracks',
    'map_border_town_cathedral',
  ],
  globalMapIds: ['global_desync_outskirts_map'],
  connectedAreaIds: ['m00_the_bog', 'camelot_interior', 'global_shattered_wilds_area'],
  spawnAnchor: { room: '4,0', x: 320, y: 32 },
  exitAnchor: { room: '5,0', x: 128, y: 96 },
  waystation: {
    id: 'ws_border_town_market',
    name: 'Border Town Plaza & Forge Waystation',
    regionId: 'region_belldor_camelot_heartland',
    areaId: 'camelot_border_town',
    mapId: 'map_border_town_market',
    room: '4,0',
    x: 312,
    y: 232,
    lore: 'Central hearth spire and smithy forge in the seamless Border Town plaza that holds local alignment despite the town’s temporal drift.',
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
    ],
    gemIds: ['titanite', 'moonstone', 'demantoid', 'kyanite', 'charoite'],
    consumableIds: ['demantoid_flask', 'grail_water'],
    equipmentDropChance: 0.55,
  },
  zoneFeatures: [
    {
      name: 'North Gate (Primary Bog Entrance) & Seamless Town Plaza',
      detail: '40x30 seamless town grid with 5 gates and contained Forge, Armory & Market buildings',
      status: 'LOCKED',
      coord: '4,0',
    },
    {
      name: 'The Forge & Quartermaster Market Stalls',
      detail: 'Contained walled smithy and market buildings inside the seamless town chunk',
      status: 'LOCKED',
      coord: '4,0',
    },
    {
      name: 'Barracks Quarter & Northwest Gatehouse',
      detail: 'Percival/Tristan/Bors patrols guarding the Northwest Cathedral approach',
      status: 'LOCKED',
      coord: '4,-1',
    },
    {
      name: 'Cathedral District (Bridges Bog North Courtyard & South Graveyard)',
      detail: 'Lore zone & walled sanctum vestibule connecting 2,2, 4,0 (NW Gate), and 4,2',
      status: 'LOCKED',
      coord: '5,0',
    },
    {
      name: 'South Cathedral Courtyard (Graveyard & Crypt Dungeon Vestibule)',
      detail: 'West Gate graveyard courtyard with explicit walled Crypt Dungeon entrance vestibule',
      status: 'LOCKED',
      openDesignId: 'OD-BT-01',
      coord: '4,2',
    },
  ],
};
