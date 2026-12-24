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
  name: 'Border Town Plaza & Open-Front Dwarf Forge',
  title: 'Five-Gate Walled Settlement, Open-Front Forge & Prison Gatehouse (border-town-v1.md)',
  scope: 'local',
  areaId: 'camelot_border_town',
  biomeId: 'camelot_border_town',
  specStatus: 'LOCKED',
  docRef: 'border-town-v1.md',
  description:
    'Oversized 40x30 walled frontier settlement featuring five cardinal gates (North Bog Gate, Northwest Cathedral Avenue, West Graveyard Gate, East Albion Gate, and a single fortified South Albion Prison Portcullis), an open central Campfire Waystation plaza, an open-front Dwarf Forge with hearth and anvil, and distinct outer shopfronts and cloister gardens.',
  localRoomCoords: ['4,0'],
  globalRoomSlots: [],
  connectedMapIds: [
    'map_deep_bog_maze',
    'map_border_town_cathedral',
    'map_albion_prison',
    'map_camelot_waygate_depths',
    'global_desync_outskirts_map',
  ],
  zoneFeatures: [
    { name: 'North Bog Gatehouse & Northwest Cathedral Avenue', status: 'LOCKED', coord: '4,0' },
    { name: 'Open Campfire Plaza, Open-Front Dwarf Forge & Outer Shops', status: 'LOCKED', coord: '4,0' },
    { name: 'West Graveyard Gate, Fortified South Albion Prison Portcullis & East Albion Gate', status: 'LOCKED', coord: '4,0' },
  ],
};

/**
 * Canonical database definition for `room40BorderTownMarket` (`Border Town Plaza & Open-Front Dwarf Forge`, id `'room_4_0_border_town_market'`, coord `"4,0"`, scope `'local'`, safety tier `'sanctuary'`).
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
  title: 'Border Town Plaza & Open-Front Dwarf Forge',
  bannerTitle: 'BORDER TOWN · PLAZA, DWARF FORGE & PRISON GATE',
  landmarkLabel: 'N: BOG · NW: CATHEDRAL · W: GRAVEYARD · S: ALBION PRISON · E: ALBION',
  cols: 40,
  rows: 30,
  doorDirs: ['N', 'S', 'E', 'W'],
  lighting: {
    safetyTier: 'sanctuary',
    ambientDarkness: 0.34,
    cornerShadowIntensity: 0.32,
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
    '#,,,::::,,,,,,,,##::::##,,,,,,,,,,,,,,,#',
    '#,,,::::#########T::::T##.###########,,#',
    '#,,T::::#:::::::#.::::.##.#::::::::C#,,#',
    '#,,,::::#:N:::N:#.::::..P.#:P:::::P:#,,#',
    '#,,,::::#:::F:::#.::::N...#::::N::::#,,#',
    '#,,,::::#:::::::#.::::....#:::::::::#,,#',
    '#,,T::::#:N:::N:#.::::.T..#:::::::::#,,#',
    '#,,,::::PT:::::TP.::::....####:::####,,#',
    '#,,,::::..........::::...N...T:::T.....#',
    '#,,,::::::::::::::::::::::::::::::::,,,#',
    '#,,T::::::::::PT::::::::TP:::::P~P:N:,,#',
    '###.::::::::::::::::::::::::::::::::.###',
    '::::::::::::::::::::::::::::::::::::::::',
    ':::::::::::::::::::A::::::::::::::::::::',
    '::::::::::::::::::::::::::::::::::::::::',
    '::::::::::::::::::::::::::::::::::::::::',
    '###.::::::::::PT::::::::TP::::::::::.###',
    '#,,T:::T.,.T:::T..::::....T::T..,,::,,,#',
    '#,##:::##,##:::##.::::..###::###,,::,,,#',
    '#,#:...:#,#:::::#.::::..#::::::#,,P:P,,#',
    '#,#:::::#,#:::::#T::::T.#::::::#,,:::T,#',
    '#,#::N::#,#::N::#.::::..#:::N::#,,::::,#',
    '#,#:::::#,#:::::#.::::..#::::::#,,:N::,#',
    '#,#P:::P#,#P:::P#N::::..#P::::P#,,P::P,#',
    '#,#######,#######.::::..########,,,,,,,#',
    '#,,,,,,,,,,,,,,##T::::T##,,,,,,,,,,,,,,#',
    '#,,,,,,,,,,,,,,###::::###,,,,,,,,,,,,,,#',
    '#,,,,,,,,,,,,,,###GGGG###,,,,,,,,,,,,,,#',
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
      'LOOTED BORDER TOWN ARCHIVE & QUARTERMASTER CACHE: +55 SCRAP, CARNELIAN GEM, DEMANTOID FLASK & GRAIL WATER',
  },
};
