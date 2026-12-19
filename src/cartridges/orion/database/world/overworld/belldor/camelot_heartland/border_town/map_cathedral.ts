/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { MapDefinition, RoomDefinition } from '../../../../../../types';

/**
 * Canonical database definition for `mapBorderTownCathedral` (`Cathedral Main Floor & Graveyard`, id `'map_border_town_cathedral'`, scope `'local'`) —
 * Cathedral Main Floor (`5,0`) bridging the Bog Dropsite Courtyard (`2,2`), the 4-Floor Cathedral Undercroft (`und_f1_r1`..`2,1`), and the South Cathedral Graveyard (`4,2`) leading into the 6-Floor Cathedral Crypts (`dng_looping`).
 */
export const mapBorderTownCathedral: MapDefinition = {
  id: 'map_border_town_cathedral',
  name: 'Cathedral Main Floor & South Courtyard Graveyard',
  title: 'Cathedral Main Floor, 4F Undercroft Gateway & Graveyard (Belldor Outskirts Layout Revision)',
  scope: 'local',
  areaId: 'camelot_border_town',
  biomeId: 'camelot_border_town',
  specStatus: 'LOCKED',
  docRef: 'Belldor Outskirts Layout Revision.md',
  openDesignId: 'OD-BT-01',
  description:
    'Cathedral Main Floor (5,0) connecting East to the Flooded Cathedral Courtyard & Bog Dropsite (2,2), West into the 4-Floor Cathedral Undercroft (und_f1_r1..2,1), and South into the Cathedral Graveyard (4,2) which borders Border Town (4,0) and houses the entrance to the 6-Floor Cathedral Crypts.',
  enemySpawnTypes: {
    K: 'camelot_knight',
  },
  localRoomCoords: ['5,0', '4,2'],
  globalRoomSlots: [],
  connectedMapIds: [
    'map_deep_bog_maze',
    'map_cathedral_undercroft',
    'map_bog_sunken_crypts',
    'map_border_town_market',
  ],
  zoneFeatures: [
    {
      name: 'Cathedral Main Floor (East to Bog Courtyard 2,2 · West to 4F Undercroft · South to Graveyard 4,2)',
      status: 'LOCKED',
      coord: '5,0',
    },
    {
      name: 'Cathedral Graveyard (North to Cathedral 5,0 · East to Border Town 4,0 · 6-Floor Cathedral Crypts Vestibule)',
      status: 'LOCKED',
      openDesignId: 'OD-BT-01',
      coord: '4,2',
    },
  ],
};

/**
 * Canonical database definition for `room50BorderTownCathedral` (`Cathedral Main Floor & Entrance Hall`, id `'room_5_0_border_town_cathedral'`, coord `"5,0"`, scope `'local'`, safety tier `'hazard'`).
 * Open cathedral nave bridging the Bog Dropsite Courtyard (`2,2`, East), the 4-Floor Cathedral Undercroft (`und_f1_r1`, West), and the Cathedral Graveyard (`4,2`, South).
 */
export const room50BorderTownCathedral: RoomDefinition = {
  id: 'room_5_0_border_town_cathedral',
  scope: 'local',
  nodeType: 'key',
  coord: '5,0',
  mapId: 'map_border_town_cathedral',
  areaId: 'camelot_border_town',
  regionId: 'region_belldor_outskirts',
  biomeId: 'camelot_border_town',
  title: 'Cathedral Main Floor',
  bannerTitle: 'CATHEDRAL MAIN FLOOR · ENTRANCE HALL',
  landmarkLabel: 'EAST BOG COURTYARD (2,2) · WEST 4F UNDERCROFT · SOUTH GRAVEYARD (4,2)',
  cols: 20,
  rows: 15,
  doorDirs: ['S', 'E', 'W'],
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.22,
    cornerShadowIntensity: 0.4,
    playerVisionRadiusPx: 132,
    ambientTintColor: '#fbbf24',
  },
  lootPool: {
    equipmentIds: [
      'siegebreaker',
      'rs450_radiant_projector',
      'hl220_lightburst_lance',
      'hallowed_scepter',
      'm450_pilum',
    ],
    gemIds: ['moonstone', 'rubellite', 'carnelian', 'demantoid'],
    equipmentDropChance: 0.55,
  },
  enemySpawnTypes: {
    K: 'camelot_knight',
  },
  routes: {
    E: { targetKeyCoord: '2,2', routeTotal: 0 },
    W: { targetKeyCoord: 'und_f1_r1', routeTotal: 0 },
    S: { targetKeyCoord: '4,2', routeTotal: 0 },
  },
  grid: [
    '####################',
    '#::3:::::L:::::%C%:#',
    '#::P:::::::::::%%%:#',
    '#::::::P::::P::::::#',
    '#::::::::::::::::::#',
    '###::::::::::::::###',
    ':::::::::::::::::::#',
    ':::::::P::::P:::::::',
    '::::::::::::::::::::',
    '###::::::::::::::###',
    '#::::::::::::::::::#',
    '#::P:::::K::::::P::#',
    '#::::::::::::::::::#',
    '#::::::::::P:::::::#',
    '#########::#########',
  ],
  cache: {
    scrap: 45,
    items: [
      { itemId: 'moonstone', count: 1 },
      { itemId: 'grail_water', count: 1 },
    ],
    toast: 'LOOTED CATHEDRAL NAVE ALCOVE: +45 SCRAP, MOONSTONE & GRAIL WATER',
  },
};

/**
 * Retired legacy Cathedral 3-Knight Sanctum room list (the three Grail Knights are now fought in their Bog sanctums: `-1,2`, `1,2`, and `2,-2`).
 */
export const CATHEDRAL_MINI_DUNGEON_ROOMS: RoomDefinition[] = [];

/**
 * Canonical database definition for `room42SouthCathedralGraveyard` (`Cathedral Graveyard · Crypt Vestibule`, id `'room_4_2_south_cathedral_graveyard'`, coord `"4,2"`, scope `'local'`, safety tier `'hazard'`).
 */
export const room42SouthCathedralGraveyard: RoomDefinition = {
  id: 'room_4_2_south_cathedral_graveyard',
  scope: 'local',
  nodeType: 'key',
  coord: '4,2',
  mapId: 'map_border_town_cathedral',
  areaId: 'camelot_border_town',
  regionId: 'region_belldor_outskirts',
  biomeId: 'camelot_border_town',
  title: 'Cathedral Graveyard',
  bannerTitle: 'CATHEDRAL GRAVEYARD · 6-FLOOR CRYPT VESTIBULE',
  landmarkLabel: 'NORTH CATHEDRAL (5,0) · EAST BORDER TOWN (4,0) · WEST 6-FLOOR CATHEDRAL CRYPTS (Q)',
  cols: 20,
  rows: 15,
  doorDirs: ['N', 'E'],
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.28,
    cornerShadowIntensity: 0.48,
    playerVisionRadiusPx: 124,
    ambientTintColor: '#38bdf8',
  },
  lootPool: {
    equipmentIds: [
      'siegebreaker',
      'rs450_radiant_projector',
      'hl220_lightburst_lance',
      'hallowed_scepter',
      'cl500_absolution',
    ],
    gemIds: ['moonstone', 'charoite', 'kyanite', 'demantoid'],
    equipmentDropChance: 0.85,
  },
  enemySpawnTypes: {
    K: 'camelot_knight',
  },
  routes: {
    N: { targetKeyCoord: '5,0', routeTotal: 0 },
    E: { targetKeyCoord: '4,0', routeTotal: 0 },
  },
  grid: [
    '#########::#########',
    '#..2:::::::::::%C%.#',
    '#.,P.,P.::::.P,%%%.#',
    '#.......::::.......#',
    '#######.::::.P..s..#',
    '#Q:L::#.::::.......#',
    '#::P:::.::::.P..,P.#',
    '#::::::.:::::::::###',
    '#######.::::::::::::',
    '#.......::::....::::',
    '#.,P.,P.::::.P..:###',
    '#..s....::::....o..#',
    '#.,P.,P.::::.P..,P.#',
    '#.....::::::::.....#',
    '####################',
  ],
  cache: {
    scrap: 55,
    items: [
      { itemId: 'moonstone', count: 1 },
      { itemId: 'grail_water', count: 1 },
      { itemId: 'demantoid_flask', count: 1 },
    ],
    toast:
      'LOOTED GRAVEYARD OSSUARY CACHE: +55 SCRAP, MOONSTONE GEM, GRAIL WATER & DEMANTOID FLASK',
  },
};
