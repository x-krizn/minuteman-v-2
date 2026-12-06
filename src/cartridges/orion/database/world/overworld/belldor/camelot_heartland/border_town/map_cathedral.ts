/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { MapDefinition, RoomDefinition } from '../../../../../../types';

/**
 * Canonical database definition for `mapBorderTownCathedral` (`Cathedral District & Dungeon Entrance`, id `'map_border_town_cathedral'`, scope `'local'`) —
 * Cathedral District lore zone and Dungeon Entrance guarded by Sir Bors. Leads toward the Deep Dungeon (`UNDEFINED`: `OD-BT-01`) and the Camelot Waygate Key.
 */
export const mapBorderTownCathedral: MapDefinition = {
  id: 'map_border_town_cathedral',
  name: 'Cathedral District & South Courtyard Graveyard',
  title: 'Cathedral Nave, South Courtyard Graveyard & Crypt Vestibule (border-town-v1.md)',
  scope: 'local',
  areaId: 'camelot_border_town',
  biomeId: 'camelot_border_town',
  specStatus: 'LOCKED',
  docRef: 'border-town-v1.md',
  openDesignId: 'OD-BT-01',
  description:
    'Cathedral District bridging the Bog North Cathedral Courtyard (2,2), Border Town Northwest Gate (4,0), and the South Cathedral Courtyard Graveyard (4,2), which connects to Border Town West Gate and houses the explicit walled Crypt Dungeon Entrance Vestibule.',
  enemySpawnTypes: {
    K: ['percival_knight', 'tristan_knight', 'bors_knight'],
  },
  localRoomCoords: ['5,0', '4,2'],
  globalRoomSlots: [
    {
      coord: '5,1',
      globalRoomId: 'global_ruined_arcade',
      biomeId: 'camelot_border_town',
      title: 'Shattered Bellfry Nave',
      bannerTitle: 'SHATTERED BELLFRY NAVE',
    },
  ],
  connectedMapIds: [
    'map_deep_bog_maze',
    'map_border_town_market',
    'map_border_town_barracks',
    'map_camelot_waygate_depths',
  ],
  zoneFeatures: [
    {
      name: 'Cathedral District (Bridges Bog North Courtyard 2,2 & Border Town NW Gate 4,0)',
      status: 'LOCKED',
      coord: '5,0',
    },
    {
      name: 'South Cathedral Courtyard (Graveyard & Walled Crypt Dungeon Entrance Vestibule)',
      status: 'LOCKED',
      openDesignId: 'OD-BT-01',
      coord: '4,2',
    },
  ],
};

/**
 * Canonical database definition for `room50BorderTownCathedral` (`Cathedral District & Sanctum Vestibule`, id `'room_5_0_border_town_cathedral'`, coord `"5,0"`, scope `'local'`, safety tier `'abyss'`).
 */
export const room50BorderTownCathedral: RoomDefinition = {
  id: 'room_5_0_border_town_cathedral',
  scope: 'local',
  nodeType: 'key',
  coord: '5,0',
  mapId: 'map_border_town_cathedral',
  areaId: 'camelot_border_town',
  regionId: 'region_belldor_camelot_heartland',
  biomeId: 'camelot_border_town',
  title: 'Cathedral District & Sanctum Vestibule',
  bannerTitle: 'CATHEDRAL NAVE & SANCTUM VESTIBULE',
  landmarkLabel: 'NORTH BOG COURTYARD GATE · EAST NW TOWN GATE · SOUTH GRAVEYARD GATE',
  cols: 20,
  rows: 15,
  doorDirs: ['N', 'S', 'E', 'W'],
  lighting: {
    safetyTier: 'abyss',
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
    equipmentDropChance: 0.85,
  },
  enemySpawnTypes: {
    K: ['percival_knight', 'tristan_knight', 'bors_knight'],
  },
  routes: {
    N: { targetKeyCoord: '2,2', routeTotal: 0 },
    S: { targetKeyCoord: '4,2', routeTotal: 0 },
    E: { targetKeyCoord: '4,0', routeTotal: 0 },
    W: { targetKeyCoord: '4,-1', routeTotal: 0 },
  },
  grid: [
    '#########::#########',
    '#::3:::::::::::%V%:#',
    '#::P:::::::::::%%%:#',
    '#::::##########::::#',
    '#::::#::::::::#::::#',
    '#::::#::K::K::#::::#',
    '###::#:::K::::#::###',
    ':::::#::::::::#:::::',
    ':::::#::P::P::#:::::',
    '###::####MM####::###',
    '#::::::::L:::::::::#',
    '#::P::::::::::::P::#',
    '#::::::::::::::::::#',
    '#::::::::::::::::::#',
    '#########::#########',
  ],
  cache: {
    scrap: 60,
    items: [
      { itemId: 'dungeon_key', count: 1 },
      { itemId: 'moonstone', count: 1 },
      { itemId: 'grail_water', count: 1 },
    ],
    toast:
      'LOOTED CATHEDRAL RELIQUARY: +60 SCRAP, CAMELOT WAYGATE KEY, MOONSTONE & GRAIL WATER',
  },
};

/**
 * Canonical database definition for `room42SouthCathedralGraveyard` (`South Cathedral Courtyard · Graveyard & Crypt Vestibule`, id `'room_4_2_south_cathedral_graveyard'`, coord `"4,2"`, scope `'local'`, safety tier `'hazard'`).
 */
export const room42SouthCathedralGraveyard: RoomDefinition = {
  id: 'room_4_2_south_cathedral_graveyard',
  scope: 'local',
  nodeType: 'key',
  coord: '4,2',
  mapId: 'map_border_town_cathedral',
  areaId: 'camelot_border_town',
  regionId: 'region_belldor_camelot_heartland',
  biomeId: 'camelot_border_town',
  title: 'South Cathedral Courtyard (Graveyard)',
  bannerTitle: 'SOUTH CATHEDRAL COURTYARD · GRAVEYARD',
  landmarkLabel: 'CATHEDRAL OSSUARY · BORDER TOWN WEST GATE · WALLED CRYPT DUNGEON VESTIBULE',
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
    K: ['bors_knight', 'tristan_knight'],
  },
  routes: {
    N: { targetKeyCoord: '5,0', routeTotal: 0 },
    E: { targetKeyCoord: '4,0', routeTotal: 0 },
  },
  grid: [
    '#########::#########',
    '#..1:::::::::::%C%.#',
    '#.,P.,P.::::.P,%%%.#',
    '#.......::::.......#',
    '#######.::::.P..s..#',
    '#Q:L::#.::::.......#',
    '#::P::M.::::.P..,P.#',
    '#:::::M.:::::::::###',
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
