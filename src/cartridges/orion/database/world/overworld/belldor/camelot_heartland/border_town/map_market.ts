/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { MapDefinition, RoomDefinition } from '../../../../../../types';

/**
 * Canonical database definition for `mapBorderTownMarket` (`Outer Perimeter & Market District`, id `'map_border_town_market'`, scope `'local'`) —
 * Outer Perimeter (spawn from M00 The Bog) and the Market District central hub where buildings flicker between intact and ruined.
 */
export const mapBorderTownMarket: MapDefinition = {
  id: 'map_border_town_market',
  name: 'Border Town Seamless Plaza & Contained Forge',
  title: 'Five-Gate Seamless Town Grid & Contained Buildings (border-town-v1.md)',
  scope: 'local',
  areaId: 'camelot_border_town',
  biomeId: 'camelot_border_town',
  specStatus: 'LOCKED',
  docRef: 'border-town-v1.md',
  description:
    'Oversized 40x30 seamless multi-chunk Border Town plaza featuring five cardinal gates (North primary entrance from the Bog, Northwest Gate to the Cathedral, West Gate to the South Cathedral Courtyard Graveyard, South Gate to the Wilderness, East Gate to Albion) and contained interior buildings including The Forge, Garrison Armory, and Quartermaster Market Hall.',
  localRoomCoords: ['4,0'],
  globalRoomSlots: [
    {
      coord: '4,1',
      globalRoomId: 'global_ruined_arcade',
      biomeId: 'camelot_border_town',
      title: 'Southern Wilderness March',
      bannerTitle: 'SOUTHERN WILDERNESS MARCH',
    },
  ],
  connectedMapIds: [
    'map_deep_bog_maze',
    'map_border_town_cathedral',
    'map_albion_prison',
    'map_camelot_waygate_depths',
    'global_desync_outskirts_map',
  ],
  zoneFeatures: [
    { name: 'North Gate (Primary Bog Entrance) & Northwest Cathedral Gate', status: 'LOCKED', coord: '4,0' },
    { name: 'Central Plaza, Dwarf Forge, Armory & Market Hall', status: 'LOCKED', coord: '4,0' },
    { name: 'West Graveyard Gate, South Albion Prison Gate, SE Wilderness Gate & East Albion Gate', status: 'LOCKED', coord: '4,0' },
  ],
};

/**
 * Canonical database definition for `room40BorderTownMarket` (`Border Town Seamless Plaza & Contained Forge`, id `'room_4_0_border_town_market'`, coord `"4,0"`, scope `'local'`, safety tier `'sanctuary'`).
 */
export const room40BorderTownMarket: RoomDefinition = {
  id: 'room_4_0_border_town_market',
  scope: 'local',
  nodeType: 'key',
  coord: '4,0',
  mapId: 'map_border_town_market',
  areaId: 'camelot_border_town',
  regionId: 'region_belldor_outskirts',
  biomeId: 'camelot_border_town',
  title: 'Border Town Plaza & Contained Forge',
  bannerTitle: 'BORDER TOWN · PLAZA, DWARF FORGE & PRISON GATE',
  landmarkLabel: 'N: BOG · W: GRAVEYARD · S: ALBION PRISON · SE: WILDS · E: ALBION',
  cols: 40,
  rows: 30,
  doorDirs: ['N', 'S', 'E', 'W'],
  lighting: {
    safetyTier: 'sanctuary',
    ambientDarkness: 0.16,
    cornerShadowIntensity: 0.34,
    playerVisionRadiusPx: 148,
    ambientTintColor: '#fbbf24',
  },
  lootPool: {
    equipmentIds: [
      'b25_brushcutter',
      'm350_mauler',
      'siegebreaker',
      'm450_pilum',
      'cl350_litany',
    ],
    gemIds: ['carnelian', 'demantoid', 'rubellite', 'titanite'],
    equipmentDropChance: 0.75,
  },
  routes: {
    N: { targetKeyCoord: '3,0', routeTotal: 0 },
    W: { targetKeyCoord: '4,2', routeTotal: 0 },
    S: { targetKeyCoord: 'prison_f1_r1', routeTotal: 0 },
    E: { targetKeyCoord: '6,0', routeTotal: 0 },
  },
  grid: [
    '####::::##########::::##################',
    '#..::::::..######::::::######..........#',
    '#..::::::..######::::::######..........#',
    '#..###::#####....::::::....###########.#',
    '#..#:::1:%C%#....::::::....#:::::::::#.#',
    '#..#:N:P:%%%#....::::::....#:::P:::::#.#',
    '#..#::::::N:#....::::::....#::N:::N::#.#',
    '#..#:::P:::::....::::::....:::::P::::#.#',
    '#..#:N::::N:#....::::::....#:::::::::#.#',
    '#..####::####....::::::....#####::####.#',
    '#.....::::.......::::::........::::....#',
    '#.....:::::::::::::::::::::::::::::....#',
    '###...::::::P::::::::::::::P:::::::...##',
    '::::::::::::::::::::::::::::::::::::::::',
    ':::::::::::::::::::A::::::::::::::::::::',
    ':::::::::::::::::::N::::::::::::::::::::',
    '::::::::::::::::::::::::::::::::::::::::',
    '###...::::::P::::::::::::::P:::::::...##',
    '#.....:::::::::::::::::::::::::::::....#',
    '#.....::::.......::::::........::::....#',
    '#..####::####....::::::....#####::####.#',
    '#..#::::::::#....::::::....#:::::::::#.#',
    '#..#:::P:::::....::::::....:::::::N::#.#',
    '#..#::N:::::#....::::::....#:::P:::::#.#',
    '#..#:::P::::#....::::::....#:::::::::#.#',
    '#..#::::::::#....::::::....#:::::::::#.#',
    '#..##########....::::::....###########.#',
    '#..........######::::::######..::::....#',
    '#..........######L:::::######..::::....#',
    '##################::::##################',
  ],
  cache: {
    scrap: 55,
    items: [
      { itemId: 'carnelian', count: 1 },
      { itemId: 'demantoid_flask', count: 1 },
      { itemId: 'grail_water', count: 1 },
    ],
    toast:
      'LOOTED BORDER TOWN FORGE & QUARTERMASTER CACHE: +55 SCRAP, CARNELIAN GEM, DEMANTOID FLASK & GRAIL WATER',
  },
};
