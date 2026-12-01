/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { MapDefinition, RoomDefinition } from '../../../../../../types';

/**
 * Canonical database definition for `mapDeepBogMaze` (`Main Bog Expanse & Lady of the Lake Arena`, id `'map_deep_bog_maze'`, scope `'local'`) —
 * Expansive multi-screen Main Bog sectors featuring deep corrosive mire basins, stepping-stone ruins, submerged Bog Wurm ambushes, repeatable exploration loops back to the Poe Lantern branch, and the `20 x 15` Lady of the Lake Sanctum arena.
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
    'Expansive multi-screen Main Bog sectors featuring deep corrosive mire basins, stepping-stone ruins, submerged Bog Wurm ambushes, three off-path Relic Boss branches, repeatable exploration loops, and the 40x30 Lady of the Lake Sanctum arena.',
  localRoomCoords: [
    '2,0',
    '3,0',
    '3,-1',
    '2,-2',
    '3,-2',
    '0,2',
    '1,2',
    '2,2',
    '2,1',
    '3,2',
  ],
  globalRoomSlots: [
    {
      coord: '1,1',
      globalRoomId: 'global_sinkhole_bridge',
      biomeId: 'belldor_bog',
      title: 'Submerged Causeway',
      bannerTitle: 'SUBMERGED CAUSEWAY · WETLAND EXPANSE',
      chunkPlacement: { rx: 1, ry: 1, startCx: 15, startCy: 12, chunksW: 2, chunksH: 2 },
    },
    {
      coord: '2,-1',
      globalRoomId: 'global_marsh_crossing',
      biomeId: 'belldor_bog',
      title: 'Northern Reed Hollow',
      bannerTitle: 'NORTHERN REED HOLLOW',
      chunkPlacement: { rx: 2, ry: -1, startCx: 18, startCy: 6, chunksW: 2, chunksH: 2 },
    },
  ],
  connectedMapIds: [
    'map_bog_drop_zone',
    'map_border_town_market',
    'map_orc_siege_camp',
    'map_bog_sunken_crypts',
    'global_wetland_expanse_map',
  ],
  zoneFeatures: [
    { name: 'Corrosive bog water zones', status: 'LOCKED', coord: '2,0' },
    {
      name: 'Drowned Cloister Boss Sanctum (Relic Boss #2)',
      status: 'LOCKED',
      coord: '1,2',
    },
    {
      name: 'Mist-Fen Leviathan Basin (Relic Boss #3)',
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
    N: { targetKeyCoord: '2,-1', routeTotal: 0 },
    E: { targetKeyCoord: '3,0', routeTotal: 0 },
    S: { targetKeyCoord: '2,2', routeTotal: 0 },
  },
  chunkPlacement: { rx: 2, ry: 0, startCx: 18, startCy: 9, chunksW: 2, chunksH: 2 },
  grid: [
    '#######,,,,#######',
    '#,,~~~~,,,,~~~~,,#',
    '#,P,~~~~..~~~~,P,#',
    '#,;;~~~::::~~~;;,#',
    '#,;;W..::::..W;;,#',
    ',,.....::::.....,,',
    ',,:::::P::P:::::,,',
    ',,.....::::.....,,',
    '#,;;s..::::..;;;,#',
    '#,;;~~~::::~~~;;,#',
    '#,P,~~~~..~~~~,P,#',
    '#,,,...::::...,,,#',
    '#######,,,,#######',
  ],
};

/**
 * Canonical database definition for `room22DrownedLakeCauseway` (`Drowned Lake Threshold`, id `'room_2_2_drowned_lake_causeway'`, coord `"2,2"`, scope `'local'`, safety tier `'hazard'`).
 * Southern approach room connecting `2,0` (Corrosive Marsh Trail) and `1,1` (Submerged Causeway) directly into the 40x30 `2,1` Lady of the Lake Arena.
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
  title: 'Drowned Lake Threshold',
  bannerTitle: 'DROWNED LAKE THRESHOLD · AMPHITHEATER APPROACH',
  landmarkLabel: 'SUBMERGED ARCHWAY TO THE LADY OF THE LAKE ARENA',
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
    N: { targetKeyCoord: '2,0', routeTotal: 0 },
    W: { targetKeyCoord: '1,1', routeTotal: 0 },
    S: { targetKeyCoord: '2,1', routeTotal: 0 },
  },
  chunkPlacement: { rx: 2, ry: 2, startCx: 18, startCy: 12, chunksW: 2, chunksH: 2 },
  grid: [
    '#######::::#######',
    '#,,P,~~::::~~,P,,#',
    '#,~~~~.::::.~~~~,#',
    '#,~~~..::::..~~~,#',
    '#,~~.P.::::.P.~~,#',
    '::.....::::....::#',
    '::.::::L::L::::::#',
    '#,~~...::::...~~,#',
    '#,~~~.s::::s.~~~,#',
    '#,~~~~.::::.~~~~,#',
    '#,,P,~~::::~~,P,,#',
    '#,,,,~~::::~~,,,,#',
    '#######::::#######',
  ],
};

/**
 * Canonical database definition for `room02SunkenBellTowerSteps` (`Sunken Bell-Tower Steps`, id `'room_0_2_sunken_bell_tower_steps'`, coord `"0,2"`, scope `'local'`, safety tier `'hazard'`).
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
  title: 'Sunken Bell-Tower Steps',
  bannerTitle: 'SUNKEN BELL-TOWER STEPS · SOUTHERN CLOISTER TRAIL',
  landmarkLabel: 'DROWNED BELFRY CAUSEWAY & MIRE ARCHES',
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.56,
    cornerShadowIntensity: 0.76,
    playerVisionRadiusPx: 80,
  },
  lootPool: {
    equipmentIds: ['m300_hasta', 'cl350_litany', 'aegis_charge_buckler'],
    gemIds: ['moonstone', 'demantoid', 'titanite'],
    equipmentDropChance: 0.5,
  },
  routes: {
    N: { targetKeyCoord: '0,1', routeTotal: 0 },
    W: { targetKeyCoord: '-1,2', routeTotal: 0 },
    E: { targetKeyCoord: '1,2', routeTotal: 0 },
  },
  chunkPlacement: { rx: 0, ry: 2, startCx: 12, startCy: 15, chunksW: 2, chunksH: 2 },
  grid: [
    '######::::######',
    '#,,P,..::..,P,,#',
    '#,..~~~::~~~..,#',
    '#,..~::::::~..,#',
    '#,..s::P:::o..,#',
    '::...::::::...::',
    '::...::::::...::',
    '#,..~:::P::~C.,#',
    '#,..~~~::~~~..,#',
    '#,,P,..::..,P,,#',
    '#,,,,......,,,,#',
    '################',
  ],
  cache: {
    scrap: 24,
    items: [{ itemId: 'demantoid_flask', count: 1 }],
    toast: 'LOOTED BELL-TOWER CACHE: +24 SCRAP & DEMANTOID FLASK',
  },
};

/**
 * Canonical database definition for `room12DrownedCloisterSanctum` (`Drowned Cloister Boss Sanctum`, id `'room_1_2_drowned_cloister_sanctum'`, coord `"1,2"`, scope `'local'`, safety tier `'hazard'`).
 * Guarded by Relic Boss #2 (`The Drowned Cloister Warden`), who drops Sir Bedivere's Relic II (`bedivere_relic`).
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
  title: 'Drowned Cloister Boss Sanctum',
  bannerTitle: 'DROWNED CLOISTER BOSS SANCTUM · RELIC GUARDIAN II',
  landmarkLabel: 'DROWNED CLOISTER WARDEN SANCTUM (BEDIVERE RELIC II)',
  cols: 18,
  rows: 13,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.58,
    cornerShadowIntensity: 0.8,
    playerVisionRadiusPx: 84,
    ambientTintColor: '#38bdf8',
  },
  enemySpawnTypes: {
    K: 'tristan_knight',
    s: 'bog_crawler',
  },
  lootPool: {
    equipmentIds: ['grace_edge', 's4_whisper_blade', 'sv12_viper', 'cl350_litany'],
    gemIds: ['charoite', 'rubellite', 'moonstone'],
    equipmentDropChance: 0.85,
  },
  routes: {
    W: { targetKeyCoord: '0,2', routeTotal: 0 },
    N: { targetKeyCoord: '1,1', routeTotal: 0 },
  },
  chunkPlacement: { rx: 1, ry: 2, startCx: 15, startCy: 15, chunksW: 2, chunksH: 2 },
  grid: [
    '#######::::#######',
    '#,,P,~~::::~~,P,,#',
    '#,~~~~::::::~~~~,#',
    '#,~~::::::::::~~,#',
    '#,~~:P::::::P:~~,#',
    '::...:::K::::..::#',
    '::...::::::::..::#',
    '#,~~:P::::::P:~~,#',
    '#,~~s::::::::V~~,#',
    '#,~~~~::::::~~~~,#',
    '#,,P,~~~~~~~~,P,,#',
    '#,,,,........,,,,#',
    '##################',
  ],
  cache: {
    scrap: 38,
    items: [{ itemId: 'grail_water', count: 1 }],
    toast: 'LOOTED CLOISTER RELIQUARY: +38 SCRAP & GRAIL WATER',
  },
};

/**
 * Canonical database definition for `room2Neg2MistFenLeviathanBasin` (`Mist-Fen Leviathan Basin`, id `'room_2_neg2_mist_fen_leviathan_basin'`, coord `"2,-2"`, scope `'local'`, safety tier `'hazard'`).
 * Guarded by Relic Boss #3 (`The Mist-Fen Elder Leviathan`), who drops Sir Bedivere's Relic III (`bedivere_relic`).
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
  title: 'Mist-Fen Leviathan Basin',
  bannerTitle: 'MIST-FEN LEVIATHAN BASIN · RELIC GUARDIAN III',
  landmarkLabel: 'MIST-FEN ELDER LEVIATHAN SANCTUM (BEDIVERE RELIC III)',
  cols: 18,
  rows: 13,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.6,
    cornerShadowIntensity: 0.82,
    playerVisionRadiusPx: 84,
    ambientTintColor: '#a855f7',
  },
  enemySpawnTypes: {
    K: 'percival_knight',
    W: 'bog_wurm',
  },
  lootPool: {
    equipmentIds: ['ls900_swordspear', 'wz450_sparkstrike', 'm450_pilum', 'arc_conductor'],
    gemIds: ['kyanite', 'rubellite', 'moonstone'],
    equipmentDropChance: 0.9,
  },
  routes: {
    W: { targetKeyCoord: '0,-2', routeTotal: 0 },
    S: { targetKeyCoord: '2,-1', routeTotal: 0 },
    E: { targetKeyCoord: '3,-2', routeTotal: 0 },
  },
  chunkPlacement: { rx: 2, ry: -2, startCx: 18, startCy: 3, chunksW: 2, chunksH: 2 },
  grid: [
    '##################',
    '#,,P,~~~~~~~~,P,,#',
    '#,~~~~::::::~~~~,#',
    '#,~~::::::::::~~,#',
    '#,~~:P::::::P:~~,#',
    '::...:::K::::...::',
    '::...:::W::::...::',
    '#,~~:P::::::P:~~,#',
    '#,~~:::::::::V~~,#',
    '#,~~~~::::::~~~~,#',
    '#,,P,~~::::~~,P,,#',
    '#,,,,..::::..,,,,#',
    '#######::::#######',
  ],
  cache: {
    scrap: 42,
    items: [{ itemId: 'grail_water', count: 1 }],
    toast: 'LOOTED LEVIATHAN RELIQUARY: +42 SCRAP & GRAIL WATER',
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
  bannerTitle: 'FEN WATCH-BRIDGE · NORTHERN BOG RETURN LOOP',
  landmarkLabel: 'OVERGROWN WATCH-SPAN & MIST FEN CAUSEWAY',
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
    W: { targetKeyCoord: '2,-2', routeTotal: 0 },
    S: { targetKeyCoord: '3,-1', routeTotal: 0 },
  },
  chunkPlacement: { rx: 3, ry: -2, startCx: 21, startCy: 3, chunksW: 2, chunksH: 2 },
  grid: [
    '################',
    '#,,P,~~~~~~,P,,#',
    '#,~~~::::::~~~,#',
    '#,~~.::::::.~~,#',
    '#,~~.s::::o.~~,#',
    '::...::::::..::#',
    '::...::::::..::#',
    '#,~~.:::::C.~~,#',
    '#,~~~::::::~~~,#',
    '#,,P,..::..,P,,#',
    '#,,,,..::..,,,,#',
    '######::::######',
  ],
  cache: {
    scrap: 24,
    items: [{ itemId: 'demantoid_flask', count: 1 }],
    toast: 'LOOTED WATCH-BRIDGE CACHE: +24 SCRAP & DEMANTOID FLASK',
  },
};

/**
 * Canonical database definition for `room21LadyOfTheLakeArena` (`Lady of the Lake Arena`, id `'room_2_1_lady_of_the_lake_arena'`, coord `"2,1"`, scope `'local'`, safety tier `'abyss'`).
 * Dedicated 40x30 tile (640x480 px) flooded amphitheater filled edge-to-edge with corrosive water (`~`), encircled around the outside by submerged stone pillars (`P`) for cover, with a single dry 6x4 stone center island (`:`) holding the Lake Shrine Pedestal (`!`) where the Lady of the Lake boss fight exclusively triggers.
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
  title: 'Lady of the Lake Arena',
  bannerTitle: 'LADY OF THE LAKE ARENA · DROWNED AMPHITHEATER',
  landmarkLabel: 'FLOODED SANCTUM OF THE LADY OF THE LAKE (40x30 ARENA)',
  cols: 40,
  rows: 30,
  lighting: {
    safetyTier: 'abyss',
    ambientDarkness: 0.62,
    cornerShadowIntensity: 0.84,
    playerVisionRadiusPx: 96,
    ambientTintColor: '#22d3ee',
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
    N: { targetKeyCoord: '2,2', routeTotal: 0 },
  },
  grid: [
    '##################~~~~##################',
    '#~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~#',
    '#~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~#',
    '#~~~P~~~~~~P~~~~~~~P~~~~~~~~P~~~~~~P~~~#',
    '#~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~#',
    '#~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~#',
    '#~~~~~~~~P~~~~~~~~~P~~~~~~~~~P~~~~~~~~~#',
    '#~~~P~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~P~~~#',
    '#~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~#',
    '#~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~#',
    '#~~~~~~P~~~~~~~~~~~~~~~~~~~~~~~~P~~~~~~#',
    '#~~~P~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~P~~~#',
    '#~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~#',
    '#~~~~~~~~~~~~~~~~L::::L~~~~~~~~~~~~~~~~#',
    '#~~~~~~~~~~~~~~~~::!V::~~~~~~~~~~~~~~~~#',
    '#~~~~~~~~~~~~~~~~::::::~~~~~~~~~~~~~~~~#',
    '#~~~~~~~~~~~~~~~~L::::L~~~~~~~~~~~~~~~~#',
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
    W: { targetKeyCoord: '2,-1', routeTotal: 0 },
    S: { targetKeyCoord: '3,0', routeTotal: 0 },
    N: { targetKeyCoord: '3,-2', routeTotal: 0 },
  },
  chunkPlacement: { rx: 3, ry: -1, startCx: 21, startCy: 6, chunksW: 2, chunksH: 2 },
  grid: [
    '######,,,,######',
    '#,,~~~~,,~~~~,,#',
    '#,P,~~~..~~~,P,#',
    '#,;;..s..W..;;,#',
    '#,;;..~~~~..;;,#',
    ',,....~~~~....,,',
    ',,....::::....,,',
    '#,;;..::::..;C,#',
    '#,P,..::::..,P,#',
    '#,,,..::::..,,,#',
    '#,,,,......,,,,#',
    '######,,,,######',
  ],
  cache: {
    scrap: 24,
    items: [{ itemId: 'demantoid_flask', count: 1 }],
    toast: 'LOOTED MIST HOLLOW: +24 SCRAP & DEMANTOID FLASK',
  },
};

/**
 * Canonical database definition for `room30BogExitPerimeter` (`Main Bog Expanse & Exit Gate`, id `'room_3_0_bog_exit_perimeter'`, coord `"3,0"`, scope `'local'`, safety tier `'hazard'`).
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
  title: 'Main Bog Expanse & Exit Gate',
  bannerTitle: 'MAIN BOG EXPANSE & PERIMETER GATEHOUSE',
  landmarkLabel: 'FORTIFIED BOG GATEHOUSE & BASTION',
  cols: 18,
  rows: 13,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.56,
    cornerShadowIntensity: 0.76,
    playerVisionRadiusPx: 80,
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
    W: { targetKeyCoord: '2,0', routeTotal: 0 },
    N: { targetKeyCoord: '3,-1', routeTotal: 0 },
    E: { targetKeyCoord: '3,2', routeTotal: 0 },
  },
  chunkPlacement: { rx: 3, ry: 0, startCx: 21, startCy: 9, chunksW: 2, chunksH: 2 },
  grid: [
    '#######,,,,#######',
    '#,,,..::::::..:V:#',
    '#,,P,::::::::,::P#',
    '#,,,.~~~~~~..::::#',
    '#,;;.~~~~~~.s::::#',
    ',,....o......::::G',
    ',,...........::::G',
    ',,...........::::#',
    '#,;;.~~~~~~..::::#',
    '#,,P,~~W~~~.,P:::#',
    '#,,,.........::::#',
    '#,,,,........::::#',
    '#######,,,,#######',
  ],
  cache: {
    scrap: 30,
    items: [{ itemId: 'rusted_gate_key', count: 1 }],
    toast: 'LOOTED GATEHOUSE BASTION: +30 SCRAP & RUSTED GATE KEY',
  },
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
  bannerTitle: 'BOG THRESHOLD CAMPFIRE & SUNKEN DUNGEON WAYGATE',
  landmarkLabel: 'EASTERN WAYSTATION HEARTH & DUNGEON WAYGATE CONDUIT',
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
    E: { targetKeyCoord: '4,0', routeTotal: 2 },
  },
  chunkPlacement: { rx: 3, ry: 2, startCx: 24, startCy: 9, chunksW: 2, chunksH: 2 },
  grid: [
    '#######,,,,#######',
    '#,,P,::::::::,P,,#',
    '#,..:::L::L:::V.,#',
    '#,..::::::::::..,#',
    '#,..:::A::::::..,#',
    '::..::::::::Q:::::',
    '::..::::::::::::::',
    '#,..::::::::::..,#',
    '#,..:::P::P:::C.,#',
    '#,,P,::::::::,P,,#',
    '#,,,..::::::..,,,#',
    '#,,,,........,,,,#',
    '#######,,,,#######',
  ],
  cache: {
    scrap: 35,
    items: [
      { itemId: 'demantoid_flask', count: 1 },
      { itemId: 'grail_water', count: 1 },
    ],
    toast: 'LOOTED DUNGEON THRESHOLD: +35 SCRAP, DEMANTOID FLASK & GRAIL WATER',
  },
};
