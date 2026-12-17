/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { MapDefinition, RoomDefinition } from '../../../../../../types';
import { BOG_DEEP_MAZE_EXTENSION_COORDS } from './map_bog_mini_dungeons';

/**
 * Canonical database definition for `mapDeepBogMaze` (`Main Bog Expanse & Lady of the Lake Arena`, id `'map_deep_bog_maze'`, scope `'local'`) —
 * Expansive multi-screen Main Bog sectors featuring deep corrosive mire basins, stepping-stone ruins, submerged Bog Wurm ambushes, 4-room approaches into the Drowned Chapel & Sunken Watchtower mini-dungeons with large boss arenas, and the `40 x 30` Lady of the Lake Sanctum arena.
 */
export const mapDeepBogMaze: MapDefinition = {
  id: 'map_deep_bog_maze',
  name: 'Main Bog Expanse & Lady of the Lake Arena',
  title: 'Corrosive Marsh Trail, Main Bog Expanse & Secret Lake Arena (bog-v2.md)',
  scope: 'local',
  areaId: 'm00_the_bog',
  biomeId: 'belldor_bog',
  specStatus: 'LOCKED',
  docRef: 'bog-v2.md',
  openDesignId: 'OD-BOG-01',
  description:
    'Expansive multi-screen Main Bog sectors featuring deep corrosive mire basins, stepping-stone ruins, submerged Bog Wurm ambushes, 4-room trails into multi-room Relic Boss mini-dungeons with large boss arenas, and the 40x30 Lady of the Lake Sanctum arena.',
  localRoomCoords: [
    '2,0',
    '3,0',
    '3,-1',
    '2,-2',
    '3,-2',
    '0,2',
    '1,2',
    '2,2',
    'wcath_d1',
    'wcath_d2',
    'wcath_d3',
    'wcath_d4',
    '2,1',
    '3,2',
    ...BOG_DEEP_MAZE_EXTENSION_COORDS,
  ],
  globalRoomSlots: [
    {
      coord: '1,1',
      globalRoomId: 'global_sinkhole_bridge',
      biomeId: 'belldor_bog',
      title: 'Submerged Causeway',
      bannerTitle: 'SUBMERGED CAUSEWAY · WETLAND EXPANSE',
      chunkPlacement: { rx: 1, ry: 1, startCx: 33, startCy: 24, chunksW: 2, chunksH: 2 },
    },
    {
      coord: '2,-1',
      globalRoomId: 'global_marsh_crossing',
      biomeId: 'belldor_bog',
      title: 'Northern Reed Hollow',
      bannerTitle: 'NORTHERN REED HOLLOW',
      chunkPlacement: { rx: 2, ry: -1, startCx: 25, startCy: 11, chunksW: 2, chunksH: 2 },
    },
  ],
  connectedMapIds: [
    'map_bog_drop_zone',
    'map_border_town_market',
    'map_border_town_cathedral',
    'map_bog_sunken_crypts',
    'global_wetland_expanse_map',
  ],
  zoneFeatures: [
    { name: 'Corrosive bog water zones', status: 'LOCKED', coord: '2,0' },
    {
      name: 'Drowned Chapel Mini-Dungeon (4-Room Trail + 6 Rooms + Large Boss Arena · Sir Tristan)',
      status: 'LOCKED',
      coord: '1,2',
    },
    {
      name: 'Sunken Watchtower Mini-Dungeon (4-Room Trail + 6 Rooms + Large Boss Arena · Sir Bors)',
      status: 'LOCKED',
      coord: '2,-2',
    },
    {
      name: 'Main Bog Entrance & Perimeter Gate',
      status: 'LOCKED',
      coord: '3,0',
    },
    {
      name: 'Lady of the Lake arena (40x30 flooded amphitheater, center-island trigger)',
      status: 'LOCKED',
      coord: '2,1',
    },
    {
      name: 'Bog Threshold Campfire & Sunken Dungeon Waygate',
      status: 'LOCKED',
      coord: '3,2',
    },
  ],
};

/**
 * Canonical database definition for `room20DeepBogMaze` (`Corrosive Marsh Trail`, id `'room_2_0_deep_bog_maze'`, coord `"2,0"`, scope `'local'`, safety tier `'hazard'`).
 */
export const room20DeepBogMaze: RoomDefinition = {
  id: 'room_2_0_deep_bog_maze',
  scope: 'local',
  nodeType: 'key',
  coord: '2,0',
  mapId: 'map_deep_bog_maze',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Corrosive Marsh Trail',
  bannerTitle: 'CORROSIVE MARSH TRAIL · ACIDIC MIRE BASIN',
  landmarkLabel: 'STEPPING-STONE CAUSEWAY & CORROSIVE BASIN',
  cols: 18,
  rows: 13,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.62,
    cornerShadowIntensity: 0.82,
    playerVisionRadiusPx: 80,
    ambientTintColor: '#a855f7',
  },
  lootPool: {
    equipmentIds: ['ls900_swordspear', 'wz450_sparkstrike', 'cl350_litany', 'sv12_viper'],
    gemIds: ['rubellite', 'kyanite', 'charoite'],
    equipmentDropChance: 0.45,
  },
  routes: {
    W: { targetKeyCoord: '1,0', routeTotal: 0 },
    S: { targetKeyCoord: '3,-1', routeTotal: 0 },
  },
  chunkPlacement: { rx: 2, ry: 0, startCx: 55, startCy: 22, chunksW: 2, chunksH: 2 },
  grid: [
    ',,,,,,..::::..,,,,',
    ',,,~~~~,,,,~~~~,,,',
    ',,P,~~~~..~~~~,P,,',
    ',,;;~~~::::~~~;;,,',
    ',,;;W..::::..W;;,,',
    '::::...::::.....::',
    ':::::::P::P:::::::',
    '::::...::::.....::',
    ',,;;s..::::..;;;,,',
    ',,;;~~~::::~~~;;,,',
    ',,P,~~~~..~~~~,P,,',
    ',,,,...::::...,,,,',
    ',,,,,,..::::..,,,,',
  ],
};

/**
 * Canonical database definition for `room22DrownedLakeCauseway` (`Flooded Cathedral Courtyard`, id `'room_2_2_drowned_lake_causeway'`, coord `"2,2"`, scope `'local'`, safety tier `'hazard'`).
 * Directly North of the Starting Clearing (`-3,0`). Surrounded by an impassable stone-and-iron fence (`#`) with a single Northwest (`NW`) breach, an outer Southeast (`SE`) rim walkway connecting `South ↔ East` outside the fence, an inner Northeast (`NE`) Wurm Nest (`W`), and a low-water path to the West Cathedral Door (`W` route to `2,1`).
 */
export const room22DrownedLakeCauseway: RoomDefinition = {
  id: 'room_2_2_drowned_lake_causeway',
  scope: 'local',
  nodeType: 'key',
  coord: '2,2',
  mapId: 'map_deep_bog_maze',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Flooded Cathedral Courtyard',
  bannerTitle: 'FLOODED CATHEDRAL COURTYARD · FENCED SANCTUARY & NW BREACH',
  landmarkLabel: 'IMPASSABLE COURTYARD FENCE, NW BREACH, NE WURM NEST & SE RIM PATH',
  isWalledComplex: true,
  cols: 18,
  rows: 13,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.58,
    cornerShadowIntensity: 0.78,
    playerVisionRadiusPx: 84,
    ambientTintColor: '#22d3ee',
  },
  lootPool: {
    equipmentIds: ['ls900_swordspear', 'wz450_sparkstrike', 'grace_edge'],
    gemIds: ['moonstone', 'kyanite', 'rubellite'],
    equipmentDropChance: 0.55,
  },
  routes: {
    N: { targetKeyCoord: '3,-2', routeTotal: 0 },
    W: { targetKeyCoord: 'wcath_d1', routeTotal: 0 },
    E: { targetKeyCoord: '0,-1', routeTotal: 0 },
    S: { targetKeyCoord: '-3,0', routeTotal: 0 },
  },
  chunkPlacement: { rx: 2, ry: 2, startCx: 25, startCy: 17, chunksW: 2, chunksH: 2 },
  grid: [
    '##::::############',
    '#:..::~~~..~W~~~,#',
    '#:::..~~~..~~~W~,#',
    '#:::..:::::::...,#',
    '####..:::::::...,#',
    '::::..::.::.:...##',
    '::::..:::::::...##',
    '####..~~.::.~~..##',
    '#:::..~~.::.~~.###',
    '######::.::.::#:..',
    '#,,,,#::L:::::#:..',
    '#,,,,####MM####:::',
    '#########::####:::',
  ],
};

/**
 * Canonical database definition for `room02SunkenBellTowerSteps` (`Drowned Chapel Antechamber`, id `'room_0_2_sunken_bell_tower_steps'`, coord `"0,2"`, scope `'local'`, safety tier `'hazard'`).
 */
export const room02SunkenBellTowerSteps: RoomDefinition = {
  id: 'room_0_2_sunken_bell_tower_steps',
  scope: 'local',
  nodeType: 'key',
  coord: '0,2',
  mapId: 'map_deep_bog_maze',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Drowned Chapel Antechamber (Bell-Tower Steps)',
  bannerTitle: 'DROWNED CHAPEL ANTECHAMBER · WALLED MINI-DUNGEON VESTIBULE',
  landmarkLabel: 'WALLED VESTIBULE FOYER & OUTER CHAPEL GATEHOUSE (EAST TO NAVE · SOUTH TO BAPTISTERY)',
  isWalledComplex: true,
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.56,
    cornerShadowIntensity: 0.76,
    playerVisionRadiusPx: 84,
    ambientTintColor: '#38bdf8',
  },
  lootPool: {
    equipmentIds: ['m300_hasta', 'cl350_litany', 'aegis_charge_buckler'],
    gemIds: ['moonstone', 'demantoid', 'titanite'],
    equipmentDropChance: 0.55,
  },
  routes: {
    N: { targetKeyCoord: 'bog_tris_p4', routeTotal: 0 },
    E: { targetKeyCoord: 'bog_tris_d2', routeTotal: 0 },
    S: { targetKeyCoord: 'bog_tris_d4', routeTotal: 0 },
  },
  chunkPlacement: { rx: 0, ry: 2, startCx: 30, startCy: 39, chunksW: 2, chunksH: 2 },
  grid: [
    '######::::######',
    '#,,P,#H:::#,P,,#',
    '#,..~#::::#~..,#',
    '#,..~##GG##~..,#',
    '#,..s::P:::o..,#',
    '#,..:::::::...::',
    '#,..:::::::...::',
    '#,..~:::P::~~~,#',
    '#,..~~~::~~~..,#',
    '#,,P,..::..,P,,#',
    '#,,,,..::..,,,,#',
    '######::::######',
  ],
};

/**
 * Canonical database definition for `room12DrownedCloisterSanctum` (`Drowned Chapel Boss Arena`, id `'room_1_2_drowned_cloister_sanctum'`, coord `"1,2"`, scope `'local'`, safety tier `'hazard'`).
 * Dedicated 3x3 chunk (28x24 authored) large boss arena guarded by **Sir Tristan** & the Corrupted Chapel Warden, awarding **Knight Relic II: Broken Spur of Camlann** (`bedivere_relic_spur`).
 */
export const room12DrownedCloisterSanctum: RoomDefinition = {
  id: 'room_1_2_drowned_cloister_sanctum',
  scope: 'local',
  nodeType: 'key',
  coord: '1,2',
  mapId: 'map_deep_bog_maze',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Drowned Chapel Boss Arena (Sir Tristan)',
  bannerTitle: 'DROWNED CHAPEL BOSS ARENA · SIR TRISTAN & RELIC II',
  landmarkLabel: 'GRAND FLOODED SANCTUM OF SIR TRISTAN (BROKEN SPUR OF CAMLANN)',
  isWalledComplex: true,
  cols: 28,
  rows: 24,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.58,
    cornerShadowIntensity: 0.8,
    playerVisionRadiusPx: 92,
    ambientTintColor: '#38bdf8',
  },
  enemySpawnTypes: {
    K: 'tristan_knight',
    s: 'bog_crawler',
    W: 'bog_wurm',
  },
  miniDungeonSpec: {
    id: 'mini_dng_drowned_chapel_tristan',
    miniDungeonId: 'mini_dng_drowned_chapel_tristan',
    title: 'Drowned Chapel (Sir Tristan)',
    entryRoomCoord: '0,2',
    roomCoords: ['0,2', 'bog_tris_d2', 'bog_tris_d3', 'bog_tris_d4', 'bog_tris_d5', 'bog_tris_d6', '1,2'],
    oneWayEntry: true,
    bossGatedExit: true,
    resetOnLeaveBeforeBoss: true,
    preserveLootedCaches: true,
    bossClearFlag: 'mini_dng_tristan_cleared',
    relicRewardItemId: 'bedivere_relic_spur',
    lockedRetreatDir: 'N',
    guardianName: 'Sir Tristan & Chapel Warden',
  },
  lootPool: {
    equipmentIds: ['grace_edge', 's4_whisper_blade', 'sv12_viper', 'cl350_litany'],
    gemIds: ['charoite', 'rubellite', 'moonstone'],
    equipmentDropChance: 0.85,
  },
  routes: {
    W: { targetKeyCoord: 'bog_tris_d6', routeTotal: 0 },
  },
  chunkPlacement: { rx: 1, ry: 2, startCx: 39, startCy: 41, chunksW: 3, chunksH: 3 },
  grid: [
    '############################',
    '#,,P,~~~~::::::::::~~~~,P,,#',
    '#,~~~::::::::::::::::::~~~,#',
    '#,~~::::::::::::::::::::~~,#',
    '#,~~::P::::::::::::::P::~~,#',
    '#,::::::::::::::::::::::::,#',
    '#,::::::s:::::::::::::::::,#',
    '#,:::::::P::::::::P:::::::,#',
    '#,::::::::::::::::::::::::,#',
    '#,~~::::::::::::::::::::~~,#',
    '#,~~::::::P::::::P::::::~~,#',
    ':::::::::::::K::::::::::W~,#',
    '::::::::::::::::::::::::~~,#',
    '::::::::::P::::::P::::::~~,#',
    '::::::::::::::::::::::::~~,#',
    '::::::::::::::::::::::::~~,#',
    ':::::::P::::::::P:::::::::,#',
    '#,::::::::::::::::::::::::,#',
    '#,::::::::::::::::::::::::,#',
    '#,~~::P::::::::::::::P::~~,#',
    '#,~~:::::::::V::::::::::~~,#',
    '#,~~~::::::::::::::::::~~~,#',
    '#,,P,~~~~::::::::::~~~~,P,,#',
    '############################',
  ],
  cache: {
    scrap: 38,
    items: [
      { itemId: 'bedivere_relic_spur', count: 1 },
      { itemId: 'grail_water', count: 1 },
    ],
    toast: 'LOOTED DROWNED CHAPEL RELIQUARY: BROKEN SPUR OF CAMLANN & GRAIL WATER',
  },
};

/**
 * Canonical database definition for `room2Neg2MistFenLeviathanBasin` (`Sunken Watchtower Boss Arena`, id `'room_2_neg2_mist_fen_leviathan_basin'`, coord `"2,-2"`, scope `'local'`, safety tier `'hazard'`).
 * Dedicated 3x3 chunk (28x24 authored) large boss arena guarded by **Sir Bors** & Mire Chieftain Gorgath, awarding **Knight Relic III: Vial of Avalon Dew** (`bedivere_relic_dew`).
 */
export const room2Neg2MistFenLeviathanBasin: RoomDefinition = {
  id: 'room_2_neg2_mist_fen_leviathan_basin',
  scope: 'local',
  nodeType: 'key',
  coord: '2,-2',
  mapId: 'map_deep_bog_maze',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Sunken Watchtower Boss Arena (Sir Bors)',
  bannerTitle: 'SUNKEN WATCHTOWER BOSS ARENA · SIR BORS & RELIC III',
  landmarkLabel: 'GRAND CITADEL KEEP OF SIR BORS (VIAL OF AVALON DEW)',
  isWalledComplex: true,
  cols: 28,
  rows: 24,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.6,
    cornerShadowIntensity: 0.82,
    playerVisionRadiusPx: 92,
    ambientTintColor: '#a855f7',
  },
  enemySpawnTypes: {
    K: 'bors_knight',
    W: 'bog_wurm',
    o: 'orc_warrior',
  },
  miniDungeonSpec: {
    id: 'mini_dng_sunken_watchtower_bors',
    miniDungeonId: 'mini_dng_sunken_watchtower_bors',
    title: 'Sunken Watchtower (Sir Bors)',
    entryRoomCoord: 'bog_bors_d1',
    roomCoords: ['bog_bors_d1', 'bog_bors_d2', 'bog_bors_d3', 'bog_bors_d4', 'bog_bors_d5', 'bog_bors_d6', '2,-2'],
    oneWayEntry: true,
    bossGatedExit: true,
    resetOnLeaveBeforeBoss: true,
    preserveLootedCaches: true,
    bossClearFlag: 'mini_dng_bors_cleared',
    relicRewardItemId: 'bedivere_relic_dew',
    lockedRetreatDir: 'W',
    guardianName: 'Sir Bors & Mire Chieftain',
  },
  lootPool: {
    equipmentIds: ['ls900_swordspear', 'wz450_sparkstrike', 'm450_pilum', 'arc_conductor'],
    gemIds: ['kyanite', 'rubellite', 'moonstone'],
    equipmentDropChance: 0.9,
  },
  routes: {
    W: { targetKeyCoord: 'bog_bors_d6', routeTotal: 0 },
  },
  chunkPlacement: { rx: 2, ry: -2, startCx: 48, startCy: 5, chunksW: 3, chunksH: 3 },
  grid: [
    '############################',
    '#,,P,~~~~::::::::::~~~~,P,,#',
    '#,~~~::::::::::::::::::~~~,#',
    '::::::::::::::::::::::::~~,#',
    '::::::P::::::::::::::P::~~,#',
    '::::::::::::::::::::::::::,#',
    '::::::::o:::::::::::::::::,#',
    ':::::::::P::::::::P:::::::,#',
    '::::::::::::::::::::::::::,#',
    '::::::::::::::::::::::::~~,#',
    '::::::::::P::::::P::::::~~,#',
    '#,~~:::::::::K::::::::::W~,#',
    '#,~~::::::::::::::::::::~~,#',
    '#,~~::::::P::::::P::::::~~,#',
    '#,::::::::::::::::::::::::,#',
    '#,::::::::::::::::::::::::,#',
    '#,:::::::P::::::::P:::::::,#',
    '#,::::::::::::::::::::::::,#',
    '#,::::::::::::::::::::::::,#',
    '#,~~::P::::::::::::::P::~~,#',
    '#,~~:::::::::V::::::::::~~,#',
    '#,~~~::::::::::::::::::~~~,#',
    '#,,P,~~~~::::::::::~~~~,P,,#',
    '############################',
  ],
  cache: {
    scrap: 42,
    items: [
      { itemId: 'bedivere_relic_dew', count: 1 },
      { itemId: 'grail_water', count: 1 },
    ],
    toast: 'LOOTED WATCHTOWER RELIQUARY: VIAL OF AVALON DEW & GRAIL WATER',
  },
};

/**
 * Canonical database definition for `room3Neg2FenWatchBridge` (`Fen Watch-Bridge`, id `'room_3_neg2_fen_watch_bridge'`, coord `"3,-2"`, scope `'local'`, safety tier `'hazard'`).
 */
export const room3Neg2FenWatchBridge: RoomDefinition = {
  id: 'room_3_neg2_fen_watch_bridge',
  scope: 'local',
  nodeType: 'key',
  coord: '3,-2',
  mapId: 'map_deep_bog_maze',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Fen Watch-Bridge',
  bannerTitle: 'FEN WATCH-BRIDGE · NORTHERN BOG SAFE PERIMETER',
  landmarkLabel: 'OVERGROWN WATCH-SPAN & NORTHERN SAFE BOG ROUTE',
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.54,
    cornerShadowIntensity: 0.76,
    playerVisionRadiusPx: 80,
  },
  lootPool: {
    equipmentIds: ['m300_hasta', 'sv12_viper', 'cl350_litany'],
    gemIds: ['charoite', 'rubellite', 'hematite'],
    equipmentDropChance: 0.5,
  },
  routes: {
    E: { targetKeyCoord: '0,-2', routeTotal: 0 },
    S: { targetKeyCoord: '2,2', routeTotal: 0 },
    N: { targetKeyCoord: '2,-1', routeTotal: 0 },
  },
  chunkPlacement: { rx: 3, ry: -2, startCx: 25, startCy: 14, chunksW: 2, chunksH: 2 },
  grid: [
    ',,,,,..::::..,,,',
    ',,,P,~~~~~~,P,,,',
    ',,~~~::::::~~~,,',
    ',,~~.::::::.~~,,',
    ',,~~.s::::o.~~,,',
    '..,:::::::::::::',
    '..,:::::::::::::',
    ',,~~.::::::.~~,,',
    ',,~~~::::::~~~,,',
    ',,,P,..::..,P,,,',
    ',,,,,..::..,,,,,',
    ',,,,,..::::..,,,',
  ],
};

/**
 * Canonical database definition for `roomWcathD1Vestibule` (`West Cathedral Sub-Vault Vestibule`, id `'room_wcath_d1_vestibule'`, coord `"wcath_d1"`, scope `'local'`, safety tier `'hazard'`).
 * Outer walled flooded vestibule of the West Cathedral Sub-Vault Mini-Dungeon, matching the Bog boss complex gatehouse pattern with a sealing gate (`GG`) and respawn Lantern (`L`).
 */
export const roomWcathD1Vestibule: RoomDefinition = {
  id: 'room_wcath_d1_vestibule',
  scope: 'local',
  nodeType: 'key',
  coord: 'wcath_d1',
  mapId: 'map_deep_bog_maze',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'West Cathedral Sub-Vault Vestibule',
  bannerTitle: 'WEST CATHEDRAL SUB-VAULT VESTIBULE · MINI-DUNGEON THRESHOLD (1/4)',
  landmarkLabel: 'FLOODED SUB-VAULT GATEHOUSE (NORTH TO COURTYARD · SOUTH TO UNDERCROFT)',
  isWalledComplex: true,
  cols: 16,
  rows: 12,
  doorDirs: ['N', 'S'],
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.52,
    cornerShadowIntensity: 0.76,
    playerVisionRadiusPx: 90,
    ambientTintColor: '#22d3ee',
  },
  enemySpawnTypes: {
    s: 'bog_crawler',
    K: 'camelot_knight',
  },
  lootPool: {
    equipmentIds: ['grace_edge', 'hl220_lightburst_lance', 'cl350_litany'],
    gemIds: ['moonstone', 'kyanite', 'demantoid'],
    equipmentDropChance: 0.55,
  },
  routes: {
    N: { targetKeyCoord: '2,2', routeTotal: 0 },
    S: { targetKeyCoord: 'wcath_d2', routeTotal: 0 },
  },
  grid: [
    '######::::######',
    '#~~P~#H:::#~P~~#',
    '#~~~~#::::#~~~~#',
    '#~~s~##GG##~s~~#',
    '#~~~~..::..~~~~#',
    '#~~P...::...P~~#',
    '#~~~~..::..~~~~#',
    '#~~##..::..##~~#',
    '#~~~~..::..~~~~#',
    '#~~P~..::..~P~~#',
    '#~~~~..::..~~~~#',
    '######::::######',
  ],
};

/**
 * Canonical database definition for `roomWcathD2SubmergedNave` (`Submerged Undercroft Nave`, id `'room_wcath_d2_submerged_nave'`, coord `"wcath_d2"`, scope `'local'`, safety tier `'hazard'`).
 * Flooded colonnade branching West to the Flooded Baptistery Alcove (`wcath_d3`) and South toward the Drowned Apse Crossing (`wcath_d4`).
 */
export const roomWcathD2SubmergedNave: RoomDefinition = {
  id: 'room_wcath_d2_submerged_nave',
  scope: 'local',
  nodeType: 'key',
  coord: 'wcath_d2',
  mapId: 'map_deep_bog_maze',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Submerged Undercroft Nave',
  bannerTitle: 'SUBMERGED UNDERCROFT NAVE · WEST CATHEDRAL SUB-VAULT (2/4)',
  landmarkLabel: 'DROWNED COLONNADE (WEST TO BAPTISTERY · SOUTH TO APSE CROSSING)',
  isWalledComplex: true,
  cols: 16,
  rows: 12,
  doorDirs: ['N', 'S', 'W'],
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.56,
    cornerShadowIntensity: 0.78,
    playerVisionRadiusPx: 88,
    ambientTintColor: '#22d3ee',
  },
  enemySpawnTypes: {
    s: 'bog_crawler',
    W: 'bog_wurm',
    K: 'camelot_knight',
  },
  lootPool: {
    equipmentIds: ['wz650_prism_lance', 'grace_edge', 'hallowed_scepter'],
    gemIds: ['moonstone', 'kyanite', 'rubellite'],
    equipmentDropChance: 0.65,
  },
  routes: {
    N: { targetKeyCoord: 'wcath_d1', routeTotal: 0 },
    W: { targetKeyCoord: 'wcath_d3', routeTotal: 0 },
    S: { targetKeyCoord: 'wcath_d4', routeTotal: 0 },
  },
  grid: [
    '######::::######',
    '#~~P~..::..~P~~#',
    '#~~~~..::..~~~~#',
    '#~~~~::P:::~W~~#',
    '###::::::..~~~~#',
    ':::::::K:..~P~~#',
    ':::::::..::~~~~#',
    '###~~::P:::~s~~#',
    '#~~~~..::..~~~~#',
    '#~~P~..::..~P~~#',
    '#~~~~..::..~~~~#',
    '######::::######',
  ],
};

/**
 * Canonical database definition for `roomWcathD3BaptisteryVault` (`Flooded Baptistery Alcove`, id `'room_wcath_d3_baptistery_vault'`, coord `"wcath_d3"`, scope `'local'`, safety tier `'hazard'`).
 * Walled side baptistery off `wcath_d2` with a non-permanent counterweight switch (`!`) lowering `%` phase barriers around a submerged reliquary cache (`C`).
 */
export const roomWcathD3BaptisteryVault: RoomDefinition = {
  id: 'room_wcath_d3_baptistery_vault',
  scope: 'local',
  nodeType: 'key',
  coord: 'wcath_d3',
  mapId: 'map_deep_bog_maze',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Flooded Baptistery Alcove',
  bannerTitle: 'FLOODED BAPTISTERY ALCOVE · SUBMERGED SIDE-VAULT (3/4)',
  landmarkLabel: 'NON-PERMANENT FLOODGATE SWITCH & PHASE-SEALED CACHE',
  isWalledComplex: true,
  cols: 16,
  rows: 12,
  doorDirs: ['E'],
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.58,
    cornerShadowIntensity: 0.8,
    playerVisionRadiusPx: 86,
    ambientTintColor: '#22d3ee',
  },
  enemySpawnTypes: {
    W: 'bog_wurm',
    s: 'bog_crawler',
  },
  lootPool: {
    equipmentIds: ['wz200_manacore_staff', 'hallowed_scepter', 'grace_edge'],
    gemIds: ['moonstone', 'kyanite', 'demantoid'],
    equipmentDropChance: 0.7,
  },
  routes: {
    E: { targetKeyCoord: 'wcath_d2', routeTotal: 0 },
  },
  grid: [
    '################',
    '#%C%~~~~~~~!:::#',
    '#%%%~~P~~~~P:::#',
    '#~~~~~~~~~:::::#',
    '#~~~W~~~~~:::###',
    '#~~~~~~~P:::::::',
    '#~~~~~~~P:::::::',
    '#~~~s~~~~~:::###',
    '#~~~~~~~~~:::::#',
    '#~~P~~~~~~~P:::#',
    '#~~~~~~~~~~~~~~#',
    '################',
  ],
  cache: {
    scrap: 50,
    items: [
      { itemId: 'kyanite', count: 1 },
      { itemId: 'grail_water', count: 1 },
    ],
    toast: 'LOOTED BAPTISTERY CACHE: +50 SCRAP, KYANITE & GRAIL WATER',
  },
};

/**
 * Canonical database definition for `roomWcathD4ApseCrossing` (`Drowned Apse Crossing`, id `'room_wcath_d4_apse_crossing'`, coord `"wcath_d4"`, scope `'local'`, safety tier `'abyss'`).
 * Final flooded walled antechamber leading straight South into the 40x30 Flooded Amphitheater of The Lady of the Lake (`2,1`).
 */
export const roomWcathD4ApseCrossing: RoomDefinition = {
  id: 'room_wcath_d4_apse_crossing',
  scope: 'local',
  nodeType: 'key',
  coord: 'wcath_d4',
  mapId: 'map_deep_bog_maze',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Drowned Apse Crossing',
  bannerTitle: 'DROWNED APSE CROSSING · AMPHITHEATER ANTECHAMBER (4/4)',
  landmarkLabel: 'SUBMERGED APSE GUARDIANS (SOUTH TO LADY OF THE LAKE SANCTUM)',
  isWalledComplex: true,
  cols: 16,
  rows: 12,
  doorDirs: ['N', 'S'],
  lighting: {
    safetyTier: 'abyss',
    ambientDarkness: 0.6,
    cornerShadowIntensity: 0.82,
    playerVisionRadiusPx: 90,
    ambientTintColor: '#22d3ee',
  },
  enemySpawnTypes: {
    K: 'camelot_knight',
    W: 'bog_wurm',
    s: 'bog_crawler',
  },
  lootPool: {
    equipmentIds: ['wz650_prism_lance', 'hl220_lightburst_lance', 'hallowed_scepter'],
    gemIds: ['moonstone', 'rubellite', 'kyanite'],
    equipmentDropChance: 0.7,
  },
  routes: {
    N: { targetKeyCoord: 'wcath_d2', routeTotal: 0 },
    S: { targetKeyCoord: '2,1', routeTotal: 0 },
  },
  grid: [
    '######::::######',
    '#~~P~..::..~P~~#',
    '#~~~~..::..~~~~#',
    '#~~s~..::..~~~~#',
    '#~~##::P:::##~~#',
    '#~~~~::K:::~~~~#',
    '#~~~~::::::~~~~#',
    '#~~##:::P::##~~#',
    '#~~~~..::..~W~~#',
    '#~~P~..::..~P~~#',
    '#~~~~..::..~~~~#',
    '######::::######',
  ],
};

/**
 * Ordered list of West Cathedral Sub-Vault Mini-Dungeon approach rooms registered into overworld topology.
 */
export const WEST_CATHEDRAL_MINI_DUNGEON_ROOMS: RoomDefinition[] = [
  roomWcathD1Vestibule,
  roomWcathD2SubmergedNave,
  roomWcathD3BaptisteryVault,
  roomWcathD4ApseCrossing,
];

/**
 * Canonical database definition for `room21LadyOfTheLakeArena` (`West Cathedral Boss Arena · Lady of the Lake`, id `'room_2_1_lady_of_the_lake_arena'`, coord `"2,1"`, scope `'local'`, safety tier `'abyss'`).
 * Dedicated 40x30 tile (640x480 px) flooded amphitheater boss arena at the end of the West Cathedral Sub-Vault Mini-Dungeon (`wcath_d1`..`wcath_d4` -> `2,1`). Dynamically checks the player's inventory for the 3 Bog Knight Relics (`bedivere_relic_chalice`, `bedivere_relic_spur`, `bedivere_relic_dew`) before manifesting **The Lady of the Lake**, who awards **The Scabbard of Avalon** (`scabbard_of_avalon`) on first victory.
 */
export const room21LadyOfTheLakeArena: RoomDefinition = {
  id: 'room_2_1_lady_of_the_lake_arena',
  scope: 'local',
  nodeType: 'key',
  coord: '2,1',
  mapId: 'map_deep_bog_maze',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'West Cathedral Boss Arena (Lady of the Lake)',
  bannerTitle: 'WEST CATHEDRAL BOSS ARENA · LADY OF THE LAKE SANCTUM',
  landmarkLabel: 'GRAND FLOODED AMPHITHEATER OF THE LADY OF THE LAKE (REQUIRES 3 KNIGHT RELICS)',
  isWalledComplex: true,
  cols: 40,
  rows: 30,
  doorDirs: ['N'],
  lighting: {
    safetyTier: 'abyss',
    ambientDarkness: 0.62,
    cornerShadowIntensity: 0.84,
    playerVisionRadiusPx: 96,
    ambientTintColor: '#22d3ee',
  },
  miniDungeonSpec: {
    id: 'mini_dng_west_cathedral_lady_of_the_lake',
    miniDungeonId: 'mini_dng_west_cathedral_lady_of_the_lake',
    title: 'West Cathedral Sub-Vault (Lady of the Lake)',
    entryRoomCoord: 'wcath_d1',
    roomCoords: ['wcath_d1', 'wcath_d2', 'wcath_d3', 'wcath_d4', '2,1'],
    oneWayEntry: true,
    bossGatedExit: true,
    resetOnLeaveBeforeBoss: true,
    preserveLootedCaches: true,
    bossClearFlag: 'mini_dng_west_cathedral_cleared',
    lockedRetreatDir: 'N',
    relicRewardItemId: 'scabbard_of_avalon',
    guardianName: 'The Lady of the Lake',
  },
  lootPool: {
    equipmentIds: [
      'wz650_prism_lance',
      'wz200_manacore_staff',
      'hallowed_scepter',
      'grace_edge',
      'hl220_lightburst_lance',
    ],
    gemIds: ['moonstone', 'rubellite', 'demantoid', 'kyanite'],
    equipmentDropChance: 1.0,
  },
  routes: {
    N: { targetKeyCoord: 'wcath_d4', routeTotal: 0 },
  },
  grid: [
    '##################::::##################',
    '#~~~~~~~~~~~~~~~~~::::~~~~~~~~~~~~~~~~~#',
    '#~~~~~~~~~~~~~~~~~::::~~~~~~~~~~~~~~~~~#',
    '#~~~P~~~~~~P~~~~~~::::~~~~~~P~~~~~~P~~~#',
    '#~~~~~~~~~~~~~~~~~::::~~~~~~~~~~~~~~~~~#',
    '#~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~#',
    '#~~~~~~~~P~~~~~~~~~P~~~~~~~~~P~~~~~~~~~#',
    '#~~~P~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~P~~~#',
    '#~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~#',
    '#~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~#',
    '#~~~~~~P~~~~~~~~~~~~~~~~~~~~~~~~P~~~~~~#',
    '#~~~P~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~P~~~#',
    '#~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~#',
    '#~~~~~~~~~~~~~~~~::::::~~~~~~~~~~~~~~~~#',
    '#~~~~~~~~~~~~~~~~::!V::~~~~~~~~~~~~~~~~#',
    '#~~~~~~~~~~~~~~~~::::::~~~~~~~~~~~~~~~~#',
    '#~~~~~~~~~~~~~~~~::::::~~~~~~~~~~~~~~~~#',
    '#~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~#',
    '#~~~P~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~P~~~#',
    '#~~~~~~P~~~~~~~~~~~~~~~~~~~~~~~~P~~~~~~#',
    '#~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~#',
    '#~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~#',
    '#~~~P~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~P~~~#',
    '#~~~~~~~~P~~~~~~~~~P~~~~~~~~~P~~~~~~~~~#',
    '#~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~#',
    '#~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~#',
    '#~~~P~~~~~~P~~~~~~~P~~~~~~~~P~~~~~~P~~~#',
    '#~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~#',
    '#~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~#',
    '########################################',
  ],
  cache: {
    scrap: 65,
    items: [
      { itemId: 'grail_water', count: 2 },
      { itemId: 'corrupted_shard', count: 1 },
    ],
    toast: 'LOOTED LAKE SANCTUM: +65 SCRAP, 2x GRAIL WATER & CORRUPTED SHARD',
  },
};

/**
 * Canonical database definition for `room3Neg1BogLoopHollow` (`Northern Bog Hollow`, id `'room_3_neg1_bog_loop_hollow'`, coord `"3,-1"`, scope `'local'`, safety tier `'hazard'`).
 */
export const room3Neg1BogLoopHollow: RoomDefinition = {
  id: 'room_3_neg1_bog_loop_hollow',
  scope: 'local',
  nodeType: 'key',
  coord: '3,-1',
  mapId: 'map_deep_bog_maze',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Northern Bog Hollow',
  bannerTitle: 'NORTHERN BOG HOLLOW · MIST FEN',
  landmarkLabel: 'SUNKEN REED HOLLOW & WURM BASIN',
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.58,
    cornerShadowIntensity: 0.78,
    playerVisionRadiusPx: 80,
  },
  lootPool: {
    equipmentIds: ['m300_hasta', 'sv12_viper', 's4_whisper_blade', 'cl350_litany'],
    gemIds: ['charoite', 'rubellite', 'hematite'],
    equipmentDropChance: 0.5,
  },
  routes: {
    N: { targetKeyCoord: '2,0', routeTotal: 0 },
  },
  chunkPlacement: { rx: 3, ry: -1, startCx: 55, startCy: 25, chunksW: 2, chunksH: 2 },
  grid: [
    ',,,,,..::::..,,,',
    ',,,~~~~,,~~~~,,,',
    ',,P,~~~..~~~,P,,',
    ',,;;..s..W..;;,,',
    ',,;;..~~~~..;;,,',
    ',,....~~~~....,,',
    ',,....::::....,,',
    ',,;;..::::..;;,,',
    ',,P,..::::..,P,,',
    ',,,,..::::..,,,,',
    ',,,,,......,,,,,',
    ',,,,,..::::..,,,',
  ],
};

/**
 * Canonical database definition for `room30BogExitPerimeter` (`Border Town South Gate & Bog Exit`, id `'room_3_0_bog_exit_perimeter'`, coord `"3,0"`, scope `'local'`, safety tier `'hazard'`).
 * Reached directly South from the Starting Clearing (`-3,0`). Locked by the Rusted Gate Key (`rusted_gate_key`) found on Bedivere's corpse (`1,-1`).
 */
export const room30BogExitPerimeter: RoomDefinition = {
  id: 'room_3_0_bog_exit_perimeter',
  scope: 'local',
  nodeType: 'key',
  coord: '3,0',
  mapId: 'map_deep_bog_maze',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Border Town South Gate & Bog Exit',
  bannerTitle: 'BORDER TOWN SOUTH GATE · LOCKED IRON GATEHOUSE',
  landmarkLabel: 'FORTIFIED BORDER TOWN GATEHOUSE (REQUIRES RUSTED GATE KEY)',
  isWalledComplex: true,
  cols: 18,
  rows: 13,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.42,
    cornerShadowIntensity: 0.62,
    playerVisionRadiusPx: 96,
    ambientTintColor: '#f59e0b',
  },
  lootPool: {
    equipmentIds: [
      'b25_brushcutter',
      'm350_mauler',
      'siegebreaker',
      'm450_pilum',
      'rs450_radiant_projector',
    ],
    gemIds: ['carnelian', 'titanite', 'spinel'],
    equipmentDropChance: 0.65,
  },
  routes: {
    N: { targetKeyCoord: '-3,0', routeTotal: 0 },
    E: { targetKeyCoord: '3,2', routeTotal: 0 },
    W: { targetKeyCoord: '0,1', routeTotal: 0 },
    S: { targetKeyCoord: '4,0', routeTotal: 0 },
  },
  chunkPlacement: { rx: 3, ry: 0, startCx: 25, startCy: 24, chunksW: 2, chunksH: 2 },
  grid: [
    '#######::::#######',
    '#,,,..::::::..:::#',
    '#,,P,::::::::,::P#',
    '#,,,.~~~~~~..::::#',
    '#,;;.~~~~~~.s#:::#',
    '::::..o......::::G',
    '::::.........::::G',
    '#............#:::#',
    '#,;;.~~~~~~..::::#',
    '#,,P,~~W~~~.,P:::#',
    '#,,,.#::::::#::::#',
    '#,,,,#::::::#::::#',
    '#######GGGG#######',
  ],
};

/**
 * Canonical database definition for `room32BogDungeonCampfire` (`Bog Threshold Campfire & Dungeon Entrance`, id `'room_3_2_bog_dungeon_campfire'`, coord `"3,2"`, scope `'local'`, safety tier `'sanctuary'`).
 */
export const room32BogDungeonCampfire: RoomDefinition = {
  id: 'room_3_2_bog_dungeon_campfire',
  scope: 'local',
  nodeType: 'key',
  coord: '3,2',
  mapId: 'map_deep_bog_maze',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Bog Threshold Campfire & Dungeon Waygate',
  bannerTitle: 'BOG THRESHOLD CAMPFIRE & WALLED DUNGEON VESTIBULE',
  landmarkLabel: 'EASTERN WAYSTATION HEARTH & WALLED DUNGEON VESTIBULE CONDUIT (SOUTH TO DROWNED CHAPEL TRAIL)',
  cols: 18,
  rows: 13,
  lighting: {
    safetyTier: 'sanctuary',
    ambientDarkness: 0.42,
    cornerShadowIntensity: 0.64,
    playerVisionRadiusPx: 96,
    ambientTintColor: '#f59e0b',
  },
  lootPool: {
    equipmentIds: [
      'b25_brushcutter',
      'm350_mauler',
      'siegebreaker',
      'm450_pilum',
      'rs450_radiant_projector',
    ],
    gemIds: ['moonstone', 'titanite', 'carnelian', 'demantoid'],
    equipmentDropChance: 0.75,
  },
  routes: {
    W: { targetKeyCoord: '3,0', routeTotal: 0 },
    N: { targetKeyCoord: '0,0', routeTotal: 0 },
    E: { targetKeyCoord: '1,1', routeTotal: 0 },
    S: { targetKeyCoord: 'bog_tris_p1', routeTotal: 0 },
  },
  chunkPlacement: { rx: 3, ry: 2, startCx: 30, startCy: 24, chunksW: 2, chunksH: 2 },
  grid: [
    ',,,,,,..::::..,,,,',
    ',,,P,::::::::,P,,,',
    ',,..::::::::::..,,',
    ',,..::::::######,,',
    ',,..:::A::#L::::,#',
    '::..::::::M::Q:::#',
    '::..::::::M::::::#',
    ',,..::::::#:::::,#',
    ',,..:::P::######,,',
    ',,,P,::::::::,P,,,',
    ',,,,..::::::..,,,,',
    ',,,,,..::::..,,,,,',
    ',,,,,,..::::..,,,,',
  ],
};
