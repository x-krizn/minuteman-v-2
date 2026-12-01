/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { MapDefinition, RoomDefinition } from '../../../../../../types';

/**
 * Canonical database definition for `mapBogDropZone` (`Mire Awakening Trail, First Campfire & Poe Branch`, id `'map_bog_drop_zone'`, scope `'local'`) —
 * Multi-screen opening trail of M00 The Bog: Mire Awakening Hollow (`-3,0`) -> 2-part Maze of Downed Trees (`-2,0` & `-1,0`) -> First Campfire Sanctuary (`0,0`) -> Drowned Monastic Colonnade (`0,-1`) & Poe Lantern Shrine (`0,-2`), or East through Sir Bedivere’s Shattered Temple (`1,0`).
 */
export const mapBogDropZone: MapDefinition = {
  id: 'map_bog_drop_zone',
  name: 'Mire Awakening Trail, First Campfire & Poe Branch',
  title: 'Mire Awakening Hollow, Downed Trees, First Campfire & Poe Sanctuary (bog-v2.md)',
  scope: 'local',
  areaId: 'm00_the_bog',
  biomeId: 'belldor_bog',
  specStatus: 'LOCKED',
  docRef: 'bog-v2.md',
  description:
    'Multi-screen opening trail of M00 The Bog: Mire Awakening Hollow (-3,0) -> 2-part Maze of Downed Trees (-2,0 & -1,0) -> First Campfire Sanctuary (0,0) -> Drowned Monastic Colonnade (0,-1) & Poe Lantern Shrine (0,-2), or East through Sir Bedivere’s Shattered Temple (1,0).',
  localRoomCoords: [
    '-4,0',
    '-3,0',
    '-2,0',
    '-1,0',
    '-2,1',
    '-1,1',
    '-1,2',
    '0,0',
    '0,-1',
    '0,-2',
    '1,0',
  ],
  globalRoomSlots: [
    {
      coord: '0,1',
      globalRoomId: 'global_marsh_crossing',
      biomeId: 'belldor_bog',
      title: 'Southern Mud Causeway',
      bannerTitle: 'SOUTHERN MUD CAUSEWAY',
      chunkPlacement: { rx: 0, ry: 1, startCx: 12, startCy: 12, chunksW: 2, chunksH: 2 },
    },
    {
      coord: '1,-1',
      globalRoomId: 'global_pillar_sanctuary',
      biomeId: 'belldor_bog',
      title: 'Overgrown Pylon Grove',
      bannerTitle: 'OVERGROWN PYLON GROVE',
      chunkPlacement: { rx: 1, ry: -1, startCx: 15, startCy: 6, chunksW: 2, chunksH: 2 },
    },
  ],
  connectedMapIds: ['map_deep_bog_maze', 'map_bog_chunked_expanse', 'global_wetland_expanse_map'],
  zoneFeatures: [
    { name: 'Mire Awakening Hollow (Quiet Bog Awakening)', status: 'LOCKED', coord: '-3,0' },
    { name: 'Maze of downed trees', status: 'LOCKED', coord: '-2,0' },
    { name: 'Hollow Timber Boss Lair (Relic Boss #1)', status: 'LOCKED', coord: '-1,2' },
    { name: 'First Campfire (Respawn & Transit)', status: 'LOCKED', coord: '0,0' },
    { name: 'The Poe & Poe Lantern (Companion Choice)', status: 'LOCKED', coord: '0,-2' },
    { name: "Bedivere's corpse (en route to Main Bog)", status: 'LOCKED', coord: '1,0' },
  ],
};

/**
 * Canonical database definition for `roomCheatPodBay` (`Training Room (Sandbox Bay)`, id `'room_neg4_0_cheat_pod_bay'`, coord `"-4,0"`, scope `'local'`, safety tier `'sanctuary'`).
 */
export const roomCheatPodBay: RoomDefinition = {
  id: 'room_neg4_0_cheat_pod_bay',
  scope: 'local',
  nodeType: 'end',
  coord: '-4,0',
  mapId: 'map_bog_drop_zone',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Training Room (Sandbox Bay)',
  bannerTitle: 'TRAINING ROOM · DROP-POD & WAYGATE SANDBOX',
  landmarkLabel: 'DROP-POD BAY, COLOSSAL WAYGATE & DIAGNOSTIC TERMINALS',
  cols: 12,
  rows: 10,
  lighting: {
    safetyTier: 'sanctuary',
    ambientDarkness: 0.14,
    cornerShadowIntensity: 0.25,
    playerVisionRadiusPx: 140,
    ambientTintColor: '#38bdf8',
  },
  grid: [
    '############',
    '#;;1::::2;;#',
    '#;;::::::;;#',
    '#3;P;;;;P;!#',
    '#;;......;;#',
    '#;;.::::.;;#',
    '#;;.::::.;;#',
    '#C;;;;;;;;V#',
    '#;;;;D;;Q;;#',
    '############',
  ],
  cache: {
    scrap: 100,
    items: [
      { itemId: 'demantoid_flask', count: 3 },
      { itemId: 'grail_water', count: 2 },
    ],
    toast: 'TRAINING CACHE: +100 SCRAP, 3x DEMANTOID FLASK & 2x GRAIL WATER',
  },
};

/**
 * Canonical database definition for `roomDropPodCrater` (`Mire Awakening Hollow`, id `'room_neg3_0_drop_pod_crater'`, coord `"-3,0"`, scope `'local'`, safety tier `'sanctuary'`).
 */
export const roomDropPodCrater: RoomDefinition = {
  id: 'room_neg3_0_drop_pod_crater',
  scope: 'local',
  nodeType: 'key',
  coord: '-3,0',
  mapId: 'map_bog_drop_zone',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Mire Awakening Hollow',
  bannerTitle: 'MIRE AWAKENING HOLLOW · FORGOTTEN SHALLOWS',
  landmarkLabel: 'OVERGROWN STONE HOLLOW & STILL MIRE',
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'sanctuary',
    ambientDarkness: 0.28,
    cornerShadowIntensity: 0.52,
    playerVisionRadiusPx: 96,
    ambientTintColor: '#38bdf8',
  },
  lootPool: {
    equipmentIds: ['n55_gladius', 's2_turbine_khopesh'],
    gemIds: ['spinel', 'hematite'],
    equipmentDropChance: 0.35,
  },
  routes: {
    E: { targetKeyCoord: '-2,0', routeTotal: 0 },
  },
  chunkPlacement: { rx: -3, ry: 0, startCx: 3, startCy: 9, chunksW: 2, chunksH: 2 },
  grid: [
    '######,,,,######',
    '#,,,,......,,,,#',
    '#,,P,::::::,P,,#',
    '#,..:::..:::..,#',
    '#,..::....::..,#',
    ',,..::....::..,,',
    ',,..,::~~::...,,',
    '#,...,~~~~,...,,',
    '#,,P,......,P,,#',
    '#,,,,......,,,,#',
    '#,,,,......,,,,#',
    '######,,,,######',
  ],
};

/**
 * Canonical database definition for `roomDownedTreesWest` (`Downed Trees West`, id `'room_neg2_0_downed_trees_west'`, coord `"-2,0"`, scope `'local'`, safety tier `'trail'`).
 */
export const roomDownedTreesWest: RoomDefinition = {
  id: 'room_neg2_0_downed_trees_west',
  scope: 'local',
  nodeType: 'key',
  coord: '-2,0',
  mapId: 'map_bog_drop_zone',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Downed Trees West',
  bannerTitle: 'MAZE OF DOWNED TREES (WEST) · HOLLOW TIMBER',
  landmarkLabel: 'FELLOW GREAT-TRUNK LABYRINTH',
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'trail',
    ambientDarkness: 0.46,
    cornerShadowIntensity: 0.68,
    playerVisionRadiusPx: 80,
  },
  lootPool: {
    equipmentIds: ['s2_turbine_khopesh', 'aegis_charge_buckler', 'sv12_viper'],
    gemIds: ['spinel', 'hematite', 'charoite'],
    equipmentDropChance: 0.4,
  },
  routes: {
    W: { targetKeyCoord: '-3,0', routeTotal: 0 },
    E: { targetKeyCoord: '-1,0', routeTotal: 0 },
    S: { targetKeyCoord: '-2,1', routeTotal: 0 },
  },
  chunkPlacement: { rx: -2, ry: 0, startCx: 6, startCy: 9, chunksW: 2, chunksH: 2 },
  grid: [
    '######,,,,######',
    '#,,,P,,,,,,P,,,#',
    '#,C,...###...,,#',
    '#,..~~.###.s..,#',
    '#,..~~..P.....,#',
    ',,............,,',
    ',,.....###....,,',
    '#,..s..###.~~.,#',
    '#,,....P...~~,,#',
    '#,,,P,,,,,,P,,,#',
    '#,,,,......,,,,#',
    '######,,,,######',
  ],
  cache: {
    scrap: 18,
    items: [{ itemId: 'demantoid_flask', count: 1 }],
    toast: 'LOOTED HOLLOW TRUNK: +18 SCRAP & DEMANTOID FLASK',
  },
};

/**
 * Canonical database definition for `roomDownedTreesEast` (`Downed Trees East`, id `'room_neg1_0_downed_trees_east'`, coord `"-1,0"`, scope `'local'`, safety tier `'trail'`).
 */
export const roomDownedTreesEast: RoomDefinition = {
  id: 'room_neg1_0_downed_trees_east',
  scope: 'local',
  nodeType: 'key',
  coord: '-1,0',
  mapId: 'map_bog_drop_zone',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Downed Trees East',
  bannerTitle: 'MAZE OF DOWNED TREES (EAST) · CANOPY CREEK',
  landmarkLabel: 'FALLEN CANOPY CROSSING & MIRE CREEK',
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'trail',
    ambientDarkness: 0.44,
    cornerShadowIntensity: 0.65,
    playerVisionRadiusPx: 80,
  },
  routes: {
    W: { targetKeyCoord: '-2,0', routeTotal: 0 },
    E: { targetKeyCoord: '0,0', routeTotal: 0 },
    S: { targetKeyCoord: '-1,1', routeTotal: 0 },
  },
  chunkPlacement: { rx: -1, ry: 0, startCx: 9, startCy: 9, chunksW: 2, chunksH: 2 },
  grid: [
    '######,,,,######',
    '#,,~~~~,,~~~~,,#',
    '#,P,~~~..~~~,P,#',
    '#,..s..::....,,#',
    '#,###..::..###,#',
    ',,.....::.....,,',
    ',,.....::.....,,',
    '#,###..::..###,#',
    '#,....s..~~~,P,#',
    '#,,P,~~~.~~~~,,#',
    '#,,,,......,,,,#',
    '######,,,,######',
  ],
};

/**
 * Canonical database definition for `roomNeg21FallenRootHollow` (`Fallen Root Hollow`, id `'room_neg2_1_fallen_root_hollow'`, coord `"-2,1"`, scope `'local'`, safety tier `'trail'`).
 */
export const roomNeg21FallenRootHollow: RoomDefinition = {
  id: 'room_neg2_1_fallen_root_hollow',
  scope: 'local',
  nodeType: 'key',
  coord: '-2,1',
  mapId: 'map_bog_drop_zone',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Fallen Root Hollow',
  bannerTitle: 'FALLEN ROOT HOLLOW · SOUTH-WEST TIMBER BRANCH',
  landmarkLabel: 'SUNKEN CYPRESS ROOTS & MIRE BASIN',
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'trail',
    ambientDarkness: 0.48,
    cornerShadowIntensity: 0.7,
    playerVisionRadiusPx: 80,
  },
  lootPool: {
    equipmentIds: ['s2_turbine_khopesh', 'aegis_charge_buckler', 'sv12_viper'],
    gemIds: ['spinel', 'hematite', 'charoite'],
    equipmentDropChance: 0.45,
  },
  routes: {
    N: { targetKeyCoord: '-2,0', routeTotal: 0 },
    E: { targetKeyCoord: '-1,1', routeTotal: 0 },
  },
  chunkPlacement: { rx: -2, ry: 1, startCx: 6, startCy: 12, chunksW: 2, chunksH: 2 },
  grid: [
    '######,,,,######',
    '#,,P,..::..,P,,#',
    '#,..~~.::.~~..,#',
    '#,..~~.::.~~s.,#',
    '#,###..::..###,#',
    '#,....::::....,,',
    '#,....::::....,,',
    '#,###..::..###,#',
    '#,C..s.::.~~..,#',
    '#,,P,..::..~~,,#',
    '#,,,,......,,,,#',
    '################',
  ],
  cache: {
    scrap: 20,
    items: [{ itemId: 'demantoid_flask', count: 1 }],
    toast: 'LOOTED ROOT HOLLOW: +20 SCRAP & DEMANTOID FLASK',
  },
};

/**
 * Canonical database definition for `roomNeg11RottingTimberApproach` (`Rotting Timber Approach`, id `'room_neg1_1_rotting_timber_approach'`, coord `"-1,1"`, scope `'local'`, safety tier `'hazard'`).
 */
export const roomNeg11RottingTimberApproach: RoomDefinition = {
  id: 'room_neg1_1_rotting_timber_approach',
  scope: 'local',
  nodeType: 'key',
  coord: '-1,1',
  mapId: 'map_bog_drop_zone',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Rotting Timber Approach',
  bannerTitle: 'ROTTING TIMBER APPROACH · GOLIATH TRAIL',
  landmarkLabel: 'SHATTERED LOG CAUSEWAY & BOG AMBUSH',
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.52,
    cornerShadowIntensity: 0.74,
    playerVisionRadiusPx: 80,
  },
  lootPool: {
    equipmentIds: ['s2_turbine_khopesh', 'm300_hasta', 'sv12_viper'],
    gemIds: ['spinel', 'hematite', 'titanite'],
    equipmentDropChance: 0.5,
  },
  routes: {
    N: { targetKeyCoord: '-1,0', routeTotal: 0 },
    W: { targetKeyCoord: '-2,1', routeTotal: 0 },
    E: { targetKeyCoord: '0,1', routeTotal: 0 },
    S: { targetKeyCoord: '-1,2', routeTotal: 0 },
  },
  chunkPlacement: { rx: -1, ry: 1, startCx: 9, startCy: 12, chunksW: 2, chunksH: 2 },
  grid: [
    '######,,,,######',
    '#,,P,..::..,P,,#',
    '#,..~~~::~~~..,#',
    '#,..s..::..o..,#',
    '#,###..::..###,#',
    ',,....::::....,,',
    ',,....::::....,,',
    '#,###..::..###,#',
    '#,..~~~::~~~..,#',
    '#,,P,..::..,P,,#',
    '#,,,,..::..,,,,#',
    '######,,,,######',
  ],
};

/**
 * Canonical database definition for `roomNeg12TimberGoliathLair` (`Hollow Timber Boss Lair`, id `'room_neg1_2_timber_goliath_lair'`, coord `"-1,2"`, scope `'local'`, safety tier `'hazard'`).
 * Guarded by Relic Boss #1 (`The Sunken Timber Goliath`), who drops Sir Bedivere's Relic I (`bedivere_relic`).
 */
export const roomNeg12TimberGoliathLair: RoomDefinition = {
  id: 'room_neg1_2_timber_goliath_lair',
  scope: 'local',
  nodeType: 'key',
  coord: '-1,2',
  mapId: 'map_bog_drop_zone',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Hollow Timber Boss Lair',
  bannerTitle: 'HOLLOW TIMBER BOSS LAIR · RELIC GUARDIAN I',
  landmarkLabel: 'SUNKEN TIMBER GOLIATH SANCTUM (BEDIVERE RELIC I)',
  cols: 18,
  rows: 13,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.58,
    cornerShadowIntensity: 0.8,
    playerVisionRadiusPx: 84,
    ambientTintColor: '#f59e0b',
  },
  enemySpawnTypes: {
    K: 'bors_knight',
    s: 'bog_crawler',
  },
  lootPool: {
    equipmentIds: ['b25_brushcutter', 'm350_mauler', 'aegis_charge_buckler', 's2_turbine_khopesh'],
    gemIds: ['carnelian', 'titanite', 'spinel'],
    equipmentDropChance: 0.85,
  },
  routes: {
    N: { targetKeyCoord: '-1,1', routeTotal: 0 },
    E: { targetKeyCoord: '0,2', routeTotal: 0 },
  },
  chunkPlacement: { rx: -1, ry: 2, startCx: 9, startCy: 15, chunksW: 2, chunksH: 2 },
  grid: [
    '#######,,,,#######',
    '#,,P,..::::..,P,,#',
    '#,..~~~::::~~~..,#',
    '#,..~::::::::~..,#',
    '#,..s::::::::s..,#',
    '#,..:::P::P:::..,,',
    '#,..::::K:::::..,,',
    '#,..:::P::P:::..,#',
    '#,..~::::::::~V.,#',
    '#,..~~~::::~~~..,#',
    '#,,P,..::::..,P,,#',
    '#,,,,........,,,,#',
    '##################',
  ],
  cache: {
    scrap: 35,
    items: [{ itemId: 'grail_water', count: 1 }],
    toast: 'LOOTED TIMBER GOLIATH RELIQUARY: +35 SCRAP & GRAIL WATER',
  },
};

/**
 * Canonical database definition for `room00DropPodCrater` (`Bog Outskirts Campfire`, id `'room_0_0_first_campfire'`, coord `"0,0"`, scope `'local'`, safety tier `'sanctuary'`).
 */
export const room00DropPodCrater: RoomDefinition = {
  id: 'room_0_0_first_campfire',
  scope: 'local',
  nodeType: 'key',
  coord: '0,0',
  mapId: 'map_bog_drop_zone',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Bog Outskirts Campfire',
  bannerTitle: 'FIRST CAMPFIRE CLEARING · WAYSTATION SANCTUARY',
  landmarkLabel: 'WAYSTATION HEARTH & ANCIENT FLAGSTONE RING',
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'sanctuary',
    ambientDarkness: 0.72,
    cornerShadowIntensity: 0.76,
    playerVisionRadiusPx: 80,
    ambientTintColor: '#f59e0b',
  },
  lootPool: {
    equipmentIds: ['aegis_charge_buckler', 'm300_hasta', 'ls900_swordspear'],
    gemIds: ['moonstone', 'titanite', 'spinel'],
    equipmentDropChance: 0.5,
  },
  routes: {
    W: { targetKeyCoord: '-1,0', routeTotal: 0 },
    N: { targetKeyCoord: '0,-1', routeTotal: 0 },
    E: { targetKeyCoord: '1,0', routeTotal: 0 },
    S: { targetKeyCoord: '0,1', routeTotal: 0 },
  },
  chunkPlacement: { rx: 0, ry: 0, startCx: 12, startCy: 9, chunksW: 2, chunksH: 2 },
  grid: [
    '######,,,,######',
    '#,,,P..::..P,p,#',
    '#,,P,::::::,P.,#',
    '#,,..::::::..,,#',
    '#,..:::A::::..,#',
    ',,..::::::::..,,',
    ',,..::::::::..,,',
    '#,..::::::::.,C#',
    '#,,..::::::..,P#',
    '#,,P,::::::,P,,#',
    '#,,,,......,,,,#',
    '######,,,,######',
  ],
  cache: {
    scrap: 20,
    items: [{ itemId: 'demantoid_flask', count: 1 }],
    toast: 'LOOTED WAYSTATION CACHE: +20 SCRAP & DEMANTOID FLASK',
  },
};

/**
 * Canonical database definition for `room0Neg1RuinBranch` (`Overgrown Ruin Approach`, id `'room_0_neg1_ruin_branch'`, coord `"0,-1"`, scope `'local'`, safety tier `'hazard'`).
 */
export const room0Neg1RuinBranch: RoomDefinition = {
  id: 'room_0_neg1_ruin_branch',
  scope: 'local',
  nodeType: 'key',
  coord: '0,-1',
  mapId: 'map_bog_drop_zone',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Overgrown Ruin Approach',
  bannerTitle: 'OVERGROWN RUIN APPROACH · DROWNED COLONNADE',
  landmarkLabel: 'DROWNED MONASTIC COLONNADE',
  cols: 16,
  rows: 13,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.54,
    cornerShadowIntensity: 0.76,
    playerVisionRadiusPx: 80,
  },
  routes: {
    S: { targetKeyCoord: '0,0', routeTotal: 0 },
    N: { targetKeyCoord: '0,-2', routeTotal: 0 },
    E: { targetKeyCoord: '1,-1', routeTotal: 0 },
  },
  chunkPlacement: { rx: 0, ry: -1, startCx: 12, startCy: 6, chunksW: 2, chunksH: 2 },
  grid: [
    '######::::######',
    '#::::..::..::::#',
    '#:P::~~~~~~::P:#',
    '#,,..~~~~~~..,,#',
    '#,..s.::::..s.,#',
    '#,~~~~::::~~~~,#',
    ',,....::::....,,',
    ',,....::::....,,',
    '#,~~~~::::~~~~,#',
    '#,..P.::::.P..,#',
    '#,,,..::::..,,,#',
    '#::::......::::#',
    '######,,,,######',
  ],
};

/**
 * Canonical database definition for `room0Neg2PoeLanternSanctuary` (`Poe Lantern Clearing`, id `'room_0_neg2_poe_lantern_sanctuary'`, coord `"0,-2"`, scope `'local'`, safety tier `'sanctuary'`).
 */
export const room0Neg2PoeLanternSanctuary: RoomDefinition = {
  id: 'room_0_neg2_poe_lantern_sanctuary',
  scope: 'local',
  nodeType: 'key',
  coord: '0,-2',
  mapId: 'map_bog_drop_zone',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'Poe Lantern Clearing',
  bannerTitle: 'POE LANTERN CLEARING · LANTERN SHRINE',
  landmarkLabel: 'SUNKEN LANTERN SHRINE OF THE POE',
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'sanctuary',
    ambientDarkness: 0.22,
    cornerShadowIntensity: 0.42,
    playerVisionRadiusPx: 118,
    ambientTintColor: '#22d3ee',
  },
  lootPool: {
    equipmentIds: ['arc_conductor', 'grace_edge', 'ls900_swordspear', 'wz450_sparkstrike'],
    gemIds: ['moonstone', 'kyanite', 'rubellite'],
    equipmentDropChance: 0.65,
  },
  routes: {
    S: { targetKeyCoord: '0,-1', routeTotal: 0 },
    E: { targetKeyCoord: '2,-2', routeTotal: 0 },
  },
  chunkPlacement: { rx: 0, ry: -2, startCx: 12, startCy: 3, chunksW: 2, chunksH: 2 },
  grid: [
    '################',
    '#:::P::::::P:::#',
    '#:V..::::::..::#',
    '#::..::L.::..::#',
    '#,,..::::::..,,#',
    '#,~~~.::::.~~~,#',
    ',,~~~.::p:.~~~,,',
    ',,....::::....,,',
    '#,,P,.::::.,P,,#',
    '#,,,..::::..,,,#',
    '#::::......::::#',
    '######::::######',
  ],
  cache: {
    scrap: 25,
    items: [{ itemId: 'grail_water', count: 1 }],
    toast: 'LOOTED SANCTUARY RELIQUARY: +25 SCRAP & GRAIL WATER',
  },
};

/**
 * Canonical database definition for `room10SunkenPylonTrail` (`Temple Ruins & Bedivere's Corpse`, id `'room_1_0_sunken_pylon_trail'`, coord `"1,0"`, scope `'local'`, safety tier `'hazard'`).
 */
export const room10SunkenPylonTrail: RoomDefinition = {
  id: 'room_1_0_sunken_pylon_trail',
  scope: 'local',
  nodeType: 'key',
  coord: '1,0',
  mapId: 'map_bog_drop_zone',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: "Temple Ruins & Bedivere's Corpse",
  bannerTitle: "TEMPLE RUINS & SIR BEDIVERE'S CORPSE",
  landmarkLabel: "SHATTERED TEMPLE NAVE & SIR BEDIVERE'S REMAINS",
  cols: 18,
  rows: 12,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.52,
    cornerShadowIntensity: 0.74,
    playerVisionRadiusPx: 80,
  },
  lootPool: {
    equipmentIds: ['s2_turbine_khopesh', 'm300_hasta', 'tig_edge', 's4_whisper_blade'],
    gemIds: ['titanite', 'spinel', 'hematite'],
    equipmentDropChance: 0.55,
  },
  routes: {
    W: { targetKeyCoord: '0,0', routeTotal: 0 },
    N: { targetKeyCoord: '1,-1', routeTotal: 0 },
    E: { targetKeyCoord: '2,0', routeTotal: 0 },
    S: { targetKeyCoord: '1,1', routeTotal: 0 },
  },
  chunkPlacement: { rx: 1, ry: 0, startCx: 15, startCy: 9, chunksW: 2, chunksH: 2 },
  grid: [
    '#######,,,,#######',
    '#:::P,,::::,,P:::#',
    '#:::..::::::..:C:#',
    '#,P,..::S:::..,P,#',
    '#,,~~~::::::~~~,,#',
    ',,.~~~..::..~~~.,,',
    ',,......::......,,',
    '#,,;;;..::..;;;,,#',
    '#,P,s...::...s,P,#',
    '#,,,...::::...,,,#',
    '#,,,,........,,,,#',
    '#######,,,,#######',
  ],
  cache: {
    scrap: 22,
    items: [{ itemId: 'demantoid_flask', count: 1 }],
    toast: 'LOOTED TEMPLE NAVE: +22 SCRAP & DEMANTOID FLASK',
  },
};
