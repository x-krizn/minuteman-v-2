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
    '3,2',
    ...BOG_DEEP_MAZE_EXTENSION_COORDS,
  ],
  globalRoomSlots: [
    {
      coord: '1,1',
      globalRoomId: 'global_sinkhole_bridge',
      biomeId: 'belldor_bog',
      title: 'Submerged Causeway (East Pocket)',
      bannerTitle: 'SUBMERGED CAUSEWAY · EASTERN MIRE POCKET',
      chunkPlacement: { rx: 1, ry: 1, startCx: 30, startCy: 30, chunksW: 2, chunksH: 2 },
    },
    {
      coord: '2,-1',
      globalRoomId: 'global_marsh_crossing',
      biomeId: 'belldor_bog',
      title: 'Northern Reed Hollow',
      bannerTitle: 'NORTHERN REED HOLLOW · NORTHERN BOG EDGE',
      chunkPlacement: { rx: 2, ry: -1, startCx: 28, startCy: 7, chunksW: 2, chunksH: 2 },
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
  chunkPlacement: { rx: 2, ry: 0, startCx: 54, startCy: 28, chunksW: 2, chunksH: 2 },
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
  title: 'Cathedral Courtyard (Outer Approach)',
  bannerTitle: 'CATHEDRAL COURTYARD · OUTER SANCTUARY',
  landmarkLabel: 'CATHEDRAL MAIN COURTYARD (WEST TO ENTRANCE HALL & UNDERCROFT · EAST TO DROPSITE)',
  isWalledComplex: true,
  cols: 18,
  rows: 13,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.48,
    cornerShadowIntensity: 0.7,
    playerVisionRadiusPx: 92,
    ambientTintColor: '#22d3ee',
  },
  lootPool: {
    equipmentIds: ['ls900_swordspear', 'wz450_sparkstrike', 'grace_edge'],
    gemIds: ['moonstone', 'kyanite', 'rubellite'],
    equipmentDropChance: 0.55,
  },
  routes: {
    N: { targetKeyCoord: '3,-2', routeTotal: 0 },
    W: { targetKeyCoord: '5,0', routeTotal: 0 },
    E: { targetKeyCoord: '-3,0', routeTotal: 0 },
  },
  chunkPlacement: { rx: 2, ry: 2, startCx: 22, startCy: 26, chunksW: 2, chunksH: 2 },
  grid: [
    '#######::::#######',
    '#:..::~~~..~W~~~,#',
    '#:::..~~~..~~~W~,#',
    '#:::..:::::::...,#',
    '####..:::::::...,#',
    '::::::::::::::::::',
    '::::::::::::::::::',
    '####..~~.::.~~..##',
    '#:::..~~.::.~~.###',
    '######::.::.::#:..',
    '#,,,,#::L:::::#:..',
    '#,,,,##########:::',
    '##################',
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
  chunkPlacement: { rx: 0, ry: 2, startCx: 6, startCy: 19, chunksW: 2, chunksH: 2 },
  grid: [
    '######::::######',
    '#,,P,#::::#,P,,#',
    '#,..~#L:::#~..,#',
    '#,..~##GG##~..,#',
    '#,..s:H::::o..,#',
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
  chunkPlacement: { rx: 1, ry: 2, startCx: 15, startCy: 21, chunksW: 3, chunksH: 3 },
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
    '#H:~~:::::P::::::P::::::~~,#',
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
  chunkPlacement: { rx: 2, ry: -2, startCx: 20, startCy: 3, chunksW: 3, chunksH: 3 },
  grid: [
    '############################',
    '#,,P,~~~~::::::::::~~~~,P,,#',
    '#H:~~::::::::::::::::::~~~,#',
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
    E: { targetKeyCoord: '0,0', routeTotal: 0 },
    S: { targetKeyCoord: '2,2', routeTotal: 0 },
  },
  chunkPlacement: { rx: 3, ry: -2, startCx: 22, startCy: 22, chunksW: 2, chunksH: 2 },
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
 * Retired legacy West Cathedral Sub-Vault room list (replaced by the 4-Floor Cathedral Undercroft `dng_undercroft` leading into `2,1`).
 */
export const WEST_CATHEDRAL_MINI_DUNGEON_ROOMS: RoomDefinition[] = [];

/**
 * Canonical database definition for `room21LadyOfTheLakeArena` (`Undercroft Abyss · Lady of the Lake Sanctum`, id `'room_2_1_lady_of_the_lake_arena'`, coord `"2,1"`, scope `'local'`, safety tier `'abyss'`).
 * Dedicated 40x30 tile (640x480 px) flooded amphitheater boss arena at the base of the 4-Floor Cathedral Undercroft (`und_f1_r1`..`und_f4_r2` -> `2,1`). Dynamically checks the player's inventory for the 3 Bog Knight Relics (`bedivere_relic_chalice`, `bedivere_relic_spur`, `bedivere_relic_dew`) before manifesting **The Lady of the Lake**, who awards **The Scabbard of Avalon** (`scabbard_of_avalon`) on first victory.
 */
export const room21LadyOfTheLakeArena: RoomDefinition = {
  id: 'room_2_1_lady_of_the_lake_arena',
  scope: 'local',
  nodeType: 'key',
  coord: '2,1',
  mapId: 'map_cathedral_undercroft',
  areaId: 'camelot_border_town',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Undercroft Sanctum (Lady of the Lake)',
  bannerTitle: 'UNDERCROFT FLOOR 4 SANCTUM · LADY OF THE LAKE AMPHITHEATER',
  landmarkLabel: 'GRAND FLOODED AMPHITHEATER OF THE LADY OF THE LAKE (REQUIRES 3 BOG KNIGHT RELICS)',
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
    title: 'Cathedral Undercroft Sanctum (Lady of the Lake)',
    entryRoomCoord: 'und_f4_r1',
    roomCoords: ['und_f4_r1', 'und_f4_r2', '2,1'],
    oneWayEntry: false,
    bossGatedExit: false,
    resetOnLeaveBeforeBoss: false,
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
    N: { targetKeyCoord: 'und_f4_r2', routeTotal: 0 },
  },
  grid: [
    '##################::::##################',
    '#~~~~~~~~~~~~~~~~H::::~~~~~~~~~~~~~~~~~#',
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
  chunkPlacement: { rx: 3, ry: -1, startCx: 54, startCy: 31, chunksW: 2, chunksH: 2 },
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
  title: 'Border Town North Road Gate',
  bannerTitle: 'BOG PATH SOUTH · BORDER TOWN GATEHOUSE',
  landmarkLabel: 'SOUTH BOG SPINE GATEHOUSE (SOUTH TO BORDER TOWN · NORTH TO BOG PATH)',
  isWalledComplex: true,
  cols: 18,
  rows: 13,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.4,
    cornerShadowIntensity: 0.6,
    playerVisionRadiusPx: 98,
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
    N: { targetKeyCoord: '3,2', routeTotal: 0 },
    S: { targetKeyCoord: '4,0', routeTotal: 0 },
  },
  chunkPlacement: { rx: 3, ry: 0, startCx: 27, startCy: 33, chunksW: 2, chunksH: 2 },
  grid: [
    '#######::::#######',
    '#,,,..::::::..:::#',
    '#,,P,::::::::,::P#',
    '#,,,.~~~~~~..::::#',
    '#,;;.~~~~~~.s#:::#',
    '#:::..o......::::#',
    '#:::.........::::#',
    '#............#:::#',
    '#,;;.~~~~~~..::::#',
    '#,,P,~~W~~~.,P:::#',
    '#,,,.#::::::#::::#',
    '#,,,,#::::::#::::#',
    '#######::::#######',
  ],
};

/**
 * Canonical database definition for `room32BogDungeonCampfire` (`South Bog Path Waymarker`, id `'room_3_2_bog_dungeon_campfire'`, coord `"3,2"`, scope `'local'`, safety tier `'sanctuary'`).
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
  title: 'South Bog Path Waymarker',
  bannerTitle: 'SOUTH BOG PATH · BORDER TOWN APPROACH',
  landmarkLabel: 'SOUTH BOG SPINE · NORTH TO DROPSITE · SOUTH TO BORDER TOWN',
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
    N: { targetKeyCoord: '-3,0', routeTotal: 0 },
    S: { targetKeyCoord: '3,0', routeTotal: 0 },
    W: { targetKeyCoord: '0,1', routeTotal: 0 },
    E: { targetKeyCoord: '1,1', routeTotal: 0 },
  },
  chunkPlacement: { rx: 3, ry: 2, startCx: 27, startCy: 30, chunksW: 2, chunksH: 2 },
  grid: [
    ',,,,,,..::::..,,,,',
    ',,,P,::::::::,P,,,',
    ',,..::::::::::..,,',
    ',,..::::::P:::..,,',
    ',,..:::L::::::..,,',
    '::::::::::::::::::',
    '::::::::::::::::::',
    ',,..::::::::::..,,',
    ',,..:::P::::::..,,',
    ',,,P,::::::::,P,,,',
    ',,,,..::::::..,,,,',
    ',,,,,..::::..,,,,,',
    ',,,,,,..::::..,,,,',
  ],
};
