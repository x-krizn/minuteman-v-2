/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { MapDefinition, RoomDefinition } from '../../../../../../types';

/**
 * Canonical database definition for `mapBorderTownBarracks` (`Barracks Quarter`, id `'map_border_town_barracks'`, scope `'local'`) —
 * Barracks Quarter of Camelot Border Town patrolled by Percival, Tristan, and Bors.
 */
export const mapBorderTownBarracks: MapDefinition = {
  id: 'map_border_town_barracks',
  name: 'Barracks Quarter',
  title: 'Percival / Tristan / Bors Patrols (border-town-v1.md)',
  scope: 'local',
  areaId: 'camelot_border_town',
  biomeId: 'camelot_border_town',
  specStatus: 'LOCKED',
  docRef: 'border-town-v1.md',
  description:
    'Barracks Quarter of Camelot Border Town patrolled by Percival, Tristan, and Bors.',
  enemySpawnTypes: {
    K: ['percival_knight', 'tristan_knight'],
  },
  localRoomCoords: ['4,-1'],
  globalRoomSlots: [
    {
      coord: '5,-1',
      globalRoomId: 'global_pillar_sanctuary',
      biomeId: 'camelot_border_town',
      title: 'Garrison Cloister Walk',
      bannerTitle: 'GARRISON CLOISTER WALK',
    },
  ],
  connectedMapIds: ['map_border_town_market', 'map_border_town_cathedral'],
  zoneFeatures: [
    { name: 'Barracks Quarter (Percival/Tristan/Bors patrols)', status: 'LOCKED', coord: '4,-1' },
  ],
};

/**
 * Canonical database definition for `room4Neg1BorderTownBarracks` (`Barracks Quarter`, id `'room_4_neg1_border_town_barracks'`, coord `"4,-1"`, scope `'local'`, safety tier `'hazard'`).
 */
export const room4Neg1BorderTownBarracks: RoomDefinition = {
  id: 'room_4_neg1_border_town_barracks',
  scope: 'local',
  nodeType: 'key',
  coord: '4,-1',
  mapId: 'map_border_town_barracks',
  areaId: 'camelot_border_town',
  regionId: 'region_belldor_camelot_heartland',
  biomeId: 'camelot_border_town',
  title: 'Barracks Quarter',
  bannerTitle: 'BARRACKS QUARTER',
  landmarkLabel: 'CAMELOT KNIGHT GARRISON & SECRET ARMORY SWITCH',
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.22,
    cornerShadowIntensity: 0.42,
    playerVisionRadiusPx: 124,
    ambientTintColor: '#f59e0b',
  },
  lootPool: {
    equipmentIds: [
      'siegebreaker',
      'm350_mauler',
      'm450_pilum',
      'b25_brushcutter',
      'rs450_radiant_projector',
    ],
    gemIds: ['rubellite', 'carnelian', 'titanite', 'demantoid'],
    equipmentDropChance: 0.8,
  },
  enemySpawnTypes: {
    K: ['percival_knight', 'tristan_knight'],
  },
  doorDirs: ['S', 'W'],
  routes: {
    S: { targetKeyCoord: '4,0', routeTotal: 0 },
    W: { targetKeyCoord: '5,0', routeTotal: 0 },
  },
  grid: [
    '################',
    '#:::::2:%C%::::#',
    '#::P::::%%%:P::#',
    '#::::K::::K::::#',
    '###::P::::P::..#',
    ':::::::::::::..#',
    '::::::::o::::..#',
    '###::P::::P::..#',
    '#::::::::::::::#',
    '#::P::::::::P::#',
    '#::::::::::::::#',
    '#######::#######',
  ],
  cache: {
    scrap: 50,
    items: [
      { itemId: 'rubellite', count: 1 },
      { itemId: 'demantoid_flask', count: 2 },
    ],
    toast:
      'LOOTED BARRACKS ARMORY VAULT: +50 SCRAP, RUBELLITE GEM & 2x DEMANTOID FLASKS',
  },
};
