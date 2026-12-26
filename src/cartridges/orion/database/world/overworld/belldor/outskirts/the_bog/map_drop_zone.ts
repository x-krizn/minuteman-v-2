/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { MapDefinition, RoomDefinition } from '../../../../../../types';
import { BOG_DROP_ZONE_EXTENSION_COORDS } from './map_bog_mini_dungeons';

/**
 * Canonical database definition for `mapBogDropZone` (`Starting Clearing, First Campfire & Eastern Orc Ravine`, id `'map_bog_drop_zone'`, scope `'local'`) —
 * Opening sector of M00 The Bog: `24×24` Starting Clearing (`-3,0`) -> dry causeway East to First Campfire Sanctuary (`0,0`) -> Wayfarer Lantern Crossing (`0,-2`), North to Sir Bedivere's Camp (`1,-1`) & East to the Sunken Reliquary Mini-Dungeon (`-1,2`), and Southeast through the 4-room East Ravine & 3-room Mire Clearing to the 6-room Orc Ravine Mini-Dungeon & Boss Arena (`1,0`).
 */
export const mapBogDropZone: MapDefinition = {
  id: 'map_bog_drop_zone',
  name: 'Starting Clearing, First Campfire & Eastern Orc Ravine',
  title: 'Starting Clearing, First Campfire, Orc Party & Bedivere Camp (Belldor Regional Atlas)',
  scope: 'local',
  areaId: 'm00_the_bog',
  biomeId: 'belldor_bog',
  specStatus: 'LOCKED',
  docRef: 'bog-v2.md · Belldor Regional Atlas §3',
  description:
    'Act I Outskirts crossing: revised 24×24 Starting Clearing (-3,0, flooded northern ruins toward Supply Camp, center shoreline spawn, West to Cathedral Courtyard, East to First Campfire, South gate to Bog Lane & Border Town) -> First Campfire (0,0) -> North along the Lantern spine to Sir Bedivere’s Camp (1,-1) and Far-East Sunken Reliquary Mini-Dungeon (-1,2), and Southeast through the 4-room East Ravine & 3-room Mire Clearing into the 6-room Orc Ravine Mini-Dungeon & Boss Arena (1,0).',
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
    '1,-1',
    ...BOG_DROP_ZONE_EXTENSION_COORDS,
  ],
  globalRoomSlots: [
    {
      coord: '0,1',
      globalRoomId: 'global_marsh_crossing',
      biomeId: 'belldor_bog',
      title: 'Southern Mud Causeway (West Pocket)',
      bannerTitle: 'SOUTHERN MUD CAUSEWAY · WESTERN MIRE POCKET',
      chunkPlacement: { rx: 0, ry: 1, startCx: 23, startCy: 33, chunksW: 2, chunksH: 2 },
    },
  ],
  connectedMapIds: ['map_deep_bog_maze', 'map_bog_chunked_expanse', 'global_wetland_expanse_map'],
  zoneFeatures: [
    {
      name: 'Dropsite Clearing (Central Spawn · W to Courtyard/Cathedral · E to Campfire · S to Bog & Town)',
      status: 'LOCKED',
      coord: '-3,0',
    },
    { name: 'Sunken Reliquary Trail (East of Bedivere-Campfire Corridor · 4 rooms)', status: 'LOCKED', coord: '-2,0' },
    {
      name: 'Sunken Reliquary Mini-Dungeon (Far East · 6 Rooms + Boss Arena · Sir Percival · Knight Relic I)',
      status: 'LOCKED',
      coord: '-1,2',
    },
    { name: 'Bog Campfire Waystation (East of Spawn · N to Bedivere/Reliquary · S to Overlook)', status: 'LOCKED', coord: '0,0' },
    { name: 'Bog Lantern Crossing (Eastern Corridor between Campfire & Bedivere)', status: 'LOCKED', coord: '0,-2' },
    {
      name: 'Ravine Orc Outpost (Southeast · 4-Room East Ravine + 3-Room Mire Clearing + 6 Rooms + Boss Arena · Gates Albion Prison)',
      status: 'LOCKED',
      coord: '1,0',
    },
    {
      name: "Bedivere's Camp (North-Right · West to Upper Corridor · South to Reliquary & Campfire)",
      status: 'LOCKED',
      coord: '1,-1',
    },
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
 * Canonical database definition for `roomDropPodCrater` (`Starting Clearing`, id `'room_neg3_0_drop_pod_crater'`, coord `"-3,0"`, scope `'local'`, safety tier `'sanctuary'`).
 * Revised 3x3 chunk (24x24 authored) starting clearing: flooded bog water (`~`) and scattered ruin pillars (`P`) fill the northern half (wadeable north to Supply Camp), a continuous dry dirt shoreline (`.`) spans the middle with pilot spawn centered at `(col 12, row 12)`, and a grassy pillar-studded clearing (`,`) funnels down into a symmetrical stone-walled southern gate (`#`) toward Bog Lane and Border Town (`3,0`).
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
  title: 'Dropsite Clearing (Dry Sanctuary Pad)',
  bannerTitle: 'DROPSITE · DRY SANCTUARY PAD',
  landmarkLabel: 'CENTRAL SPAWN (N: FLOODED WILDS & SUPPLY CAMP · W: COURTYARD/CATHEDRAL · E: CAMPFIRE · S: BOG & TOWN)',
  cols: 24,
  rows: 24,
  lighting: {
    safetyTier: 'sanctuary',
    ambientDarkness: 0.26,
    cornerShadowIntensity: 0.48,
    playerVisionRadiusPx: 104,
    ambientTintColor: '#38bdf8',
  },
  lootPool: {
    equipmentIds: ['n55_gladius', 's2_turbine_khopesh'],
    gemIds: ['spinel', 'hematite'],
    equipmentDropChance: 0.35,
  },
  routes: {
    N: { targetKeyCoord: 'bog_supply_camp', routeTotal: 0 },
    E: { targetKeyCoord: '0,0', routeTotal: 0 },
    W: { targetKeyCoord: '2,2', routeTotal: 0 },
    S: { targetKeyCoord: '3,2', routeTotal: 0 },
  },
  chunkPlacement: { rx: -3, ry: 0, startCx: 27, startCy: 25, chunksW: 3, chunksH: 3 },
  grid: [
    '~~~~~~~~~~~~~~~~~~~~~~~~',
    '~~~~~~~~P~~P~~~~~PP~~~~~',
    '~~~~~PPP~~~~P~~~P~~~~~~~',
    '~~~~P~~~~~PP~~~PPP~~~~~P',
    '~~~PP~~~~P~~P~~~P~~~PPPP',
    '~~~PP~~~~P~~~P~~PP~~~PPP',
    '~~~~P~~~PP~~~P~~~P~~PP~~',
    '~P~~~P~~P~~~~~P~~P~~P~~~',
    '~PP~~~~~P~~~~PP~~P~~P~~~',
    'PP...~~~PP~~PP~~~P~~~P~~',
    '......~~~~~PPPP~~~...~~~',
    '........~~~~~~~.........',
    '...,,,..................',
    ',,,,,,,,,,.......,,,,,,,',
    ',,,,P,,P,,,,,..,,,,,PPP,',
    ',,,PP,,,P,,,,,,,,,PP,,,,',
    ',,,,P,,PPP,,,,,P,,P,,PP,',
    ',,,PP,,,P,,..,,,P..,PPP,',
    ',,,,PP,,PP...,...P.,,PP#',
    ',P,,,,,,P,,,...,,,P,,PP#',
    'PPP,,,,PP,,,..,,,PP,,PP#',
    '#PPP,,,PPP,....,,,PP,,,#',
    '#PPPPPPP,,.......,,PP,,#',
    '########,,....,,########',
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
  bannerTitle: 'MAZE OF DOWNED TREES (WEST) · RELIQUARY APPROACH (1/4)',
  landmarkLabel: 'DRY STONE CAUSEWAY & CORROSIVE SIDE CUL-DE-SACS',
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
    W: { targetKeyCoord: '0,-1', routeTotal: 0 },
    E: { targetKeyCoord: '-1,0', routeTotal: 0 },
  },
  chunkPlacement: { rx: -2, ry: 0, startCx: 41, startCy: 16, chunksW: 2, chunksH: 2 },
  grid: [
    ',,,,~~,,,,~~,,,,',
    ',~~~P~~~~~~P~~~,',
    ',~~~~~~###~~~~,,',
    ',~~~~~~###.s..,,',
    ',~~~~..P::::::,,',
    '::::::::::::::::',
    '::::::::::::::::',
    ',,..s..###.~~~,,',
    ',,,....P...~~~,,',
    ',~~~P~~~~~~P~~~,',
    ',,,,,..::..,,,,,',
    ',,,,,..::::..,,,',
  ],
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
  title: 'Far Western Mire Trail',
  bannerTitle: 'FAR WESTERN MIRE · RELIQUARY APPROACH (2/4)',
  landmarkLabel: 'CORROSIVE FEN & WESTERN RELIQUARY TRAIL',
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'trail',
    ambientDarkness: 0.46,
    cornerShadowIntensity: 0.66,
    playerVisionRadiusPx: 80,
  },
  routes: {
    W: { targetKeyCoord: '-2,0', routeTotal: 0 },
    E: { targetKeyCoord: 'bog_perc_p3', routeTotal: 0 },
  },
  chunkPlacement: { rx: -1, ry: 0, startCx: 44, startCy: 16, chunksW: 2, chunksH: 2 },
  grid: [
    ',,,,,,....,,,,,,',
    ',,,~~~~,,~~~~,,,',
    ',,P,~~~..~~~,P,,',
    ',,..s..::....,,,',
    ',,###..::..###,,',
    '::::::::::::::::',
    '::::::::::::::::',
    ',,###..::..###,,',
    ',,....s..~~~,P,,',
    ',,,P,~~~.~~~~,,,',
    ',,,,,......,,,,,',
    ',,,,,,....,,,,,,',
  ],
};

/**
 * Canonical database definition for `roomNeg21FallenRootHollow` (`Sunken Reliquary West Vault`, id `'room_neg2_1_fallen_root_hollow'`, coord `"-2,1"`, scope `'local'`, safety tier `'hazard'`).
 * Interior chamber inside the 6-room Sunken Reliquary Mini-Dungeon Complex connecting `-1,1`, `bog_perc_d4`, and `bog_perc_d6`.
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
  title: 'Sunken Reliquary West Vault',
  bannerTitle: 'SUNKEN RELIQUARY WEST VAULT · WALLED INNER SANCTUM',
  landmarkLabel: 'WALLED RELIQUARY INNER CROSSING (WEST TO CHOIR · SOUTH TO CULVERT)',
  isWalledComplex: true,
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.52,
    cornerShadowIntensity: 0.74,
    playerVisionRadiusPx: 84,
    ambientTintColor: '#38bdf8',
  },
  lootPool: {
    equipmentIds: ['s2_turbine_khopesh', 'aegis_charge_buckler', 'sv12_viper'],
    gemIds: ['spinel', 'hematite', 'charoite'],
    equipmentDropChance: 0.55,
  },
  routes: {
    E: { targetKeyCoord: '-1,1', routeTotal: 0 },
    W: { targetKeyCoord: 'bog_perc_d4', routeTotal: 0 },
    S: { targetKeyCoord: 'bog_perc_d6', routeTotal: 0 },
  },
  chunkPlacement: { rx: -2, ry: 1, startCx: 48, startCy: 19, chunksW: 2, chunksH: 2 },
  grid: [
    '################',
    '#~~P~~~::~~~P~~#',
    '#~~~~~~::~~~~~~#',
    '#~~~o~~::~~~~~~#',
    '#,###..::..###,#',
    '::::::::::::::::',
    '::::::::::::::::',
    '#,###..::..###,#',
    '#~~~~~~::~~~~s~#',
    '#~~P~~~::~~~P~~#',
    '#,,,,,::::,,,,,#',
    '######::::######',
  ],
};

/**
 * Canonical database definition for `roomNeg11RottingTimberApproach` (`Sunken Reliquary Antechamber`, id `'room_neg1_1_rotting_timber_approach'`, coord `"-1,1"`, scope `'local'`, safety tier `'hazard'`).
 * Outer entry room of the multi-room Sunken Reliquary Mini-Dungeon Complex. Stepping inside from the North seals the outer North gate behind the pilot until Sir Percival & the Reliquary Wurm are defeated in `-1,2`.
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
  title: 'Sunken Reliquary Antechamber',
  bannerTitle: 'SUNKEN RELIQUARY ANTECHAMBER · OUTER MINI-DUNGEON THRESHOLD',
  landmarkLabel: 'OUTER RELIQUARY GATEHOUSE (WEST TO VAULT · SOUTH TO OSSUARY HALL)',
  isWalledComplex: true,
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.54,
    cornerShadowIntensity: 0.76,
    playerVisionRadiusPx: 84,
    ambientTintColor: '#38bdf8',
  },
  lootPool: {
    equipmentIds: ['s2_turbine_khopesh', 'm300_hasta', 'sv12_viper'],
    gemIds: ['spinel', 'hematite', 'titanite'],
    equipmentDropChance: 0.55,
  },
  routes: {
    N: { targetKeyCoord: 'bog_perc_p4', routeTotal: 0 },
    W: { targetKeyCoord: '-2,1', routeTotal: 0 },
    S: { targetKeyCoord: 'bog_perc_d3', routeTotal: 0 },
  },
  chunkPlacement: { rx: -1, ry: 1, startCx: 51, startCy: 19, chunksW: 2, chunksH: 2 },
  grid: [
    '######::::######',
    '#,,P,#::::#,P,,#',
    '#,..~#::::#~..,#',
    '#,..s##GG##.o.,#',
    '#,###..::..###,#',
    '::....::::....:#',
    '::....::::....:#',
    '#,###..::..###,#',
    '#,..~~~::~~~..,#',
    '#,,P,..::..,P,,#',
    '#,,,,..::..,,,,#',
    '######::::######',
  ],
};

/**
 * Canonical database definition for `roomNeg12TimberGoliathLair` (`Sunken Reliquary Boss Arena`, id `'room_neg1_2_timber_goliath_lair'`, coord `"-1,2"`, scope `'local'`, safety tier `'hazard'`).
 * Dedicated 3x3 chunk (28x24 authored) large boss arena for Sir Percival (`percival_knight`) & Bog Wurm Queen (`bog_wurm_queen`), awarding Knight Relic I (`bedivere_relic_chalice`).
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
  title: 'Sunken Reliquary Boss Arena (Sir Percival)',
  bannerTitle: 'SUNKEN RELIQUARY BOSS ARENA · SIR PERCIVAL & BOG WURM QUEEN',
  landmarkLabel: 'GRAND FLOODED RELIQUARY SANCTUM (KNIGHT RELIC I: TARNISHED GRAIL CHALICE)',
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
    K: 'percival_knight',
    W: 'bog_wurm_queen',
    s: 'bog_crawler',
  },
  lootPool: {
    equipmentIds: ['b25_brushcutter', 'm350_mauler', 'aegis_charge_buckler', 's2_turbine_khopesh'],
    gemIds: ['carnelian', 'titanite', 'spinel'],
    equipmentDropChance: 0.85,
  },
  miniDungeonSpec: {
    id: 'mini_dng_sunken_reliquary',
    title: 'Sunken Reliquary (Sir Percival)',
    entryRoomCoord: '-1,1',
    roomCoords: ['-1,1', '-2,1', 'bog_perc_d3', 'bog_perc_d4', 'bog_perc_d5', 'bog_perc_d6', '-1,2'],
    oneWayEntry: true,
    bossGatedExit: true,
    resetOnLeaveBeforeBoss: true,
    preserveLootedCaches: true,
    bossClearFlag: 'mini_dng_percival_cleared',
    lockedRetreatDir: 'N',
    relicRewardItemId: 'bedivere_relic_chalice',
    guardianName: 'Sir Percival & Bog Wurm Queen',
  },
  routes: {
    N: { targetKeyCoord: 'bog_perc_d6', routeTotal: 0 },
  },
  chunkPlacement: { rx: -1, ry: 2, startCx: 48, startCy: 25, chunksW: 3, chunksH: 3 },
  grid: [
    '###::::::::::::#############',
    '#,,::::::::::::~~,,,,~~,,P,#',
    '#,~::::::::::::~~~~~~~~~,,,#',
    '#,~~::::::::::::::::::::~~,#',
    '#,~~::P::::::::::::::P::~~,#',
    '#,::::::::::::::::::::::::,#',
    '#,::::::s:::::::::::::::::,#',
    '#,:::::::P::::::::P:::::::,#',
    '#,::::::::::::::::::::::::,#',
    '#,~~::::::::::::::::::::~~,#',
    '#,~~::::::P::::::P::::::~~,#',
    '#,~~:::::::::K::::::::::W~,#',
    '#,~~::::::::::::V:::::::~~,#',
    '#,~~::::::P::::::P::::::~~,#',
    '#,::::::::::::::::::::::::,#',
    '#,::::::::::::::::::::::::,#',
    '#,:::::::P::::::::P:::::::,#',
    '#,::::::::::::::::::::::::,#',
    '#,::::::::::::::::::::::::,#',
    '#,~~::P::::::::::::::P::~~,#',
    '#,~~::::::::::::::::::::~~,#',
    '#,~~~::::::::::::::::::~~~,#',
    '#,,P,~~~~::::::::::~~~~,P,,#',
    '############################',
  ],
  cache: {
    scrap: 35,
    items: [
      { itemId: 'bedivere_relic_chalice', count: 1 },
      { itemId: 'grail_water', count: 1 },
    ],
    toast: 'LOOTED SUNKEN RELIQUARY: +35 SCRAP, TARNISHED GRAIL CHALICE (RELIC 1/3) & GRAIL WATER',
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
  title: 'Bog Campfire',
  bannerTitle: 'BOG CAMPFIRE · WAYSTATION SANCTUARY',
  landmarkLabel: 'EAST-CENTER WAYSTATION (WEST: SPAWN · NORTH: BEDIVERE & RELIQUARY · SOUTH: OVERLOOK)',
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
    W: { targetKeyCoord: '-3,0', routeTotal: 0 },
    N: { targetKeyCoord: '0,-2', routeTotal: 0 },
    S: { targetKeyCoord: 'bog_overlook', routeTotal: 0 },
  },
  chunkPlacement: { rx: 0, ry: 0, startCx: 38, startCy: 25, chunksW: 2, chunksH: 2 },
  grid: [
    ',,,,,..::::..,,,',
    ',,,,P..::::..P,,',
    ',,,P,::::::,P.,,',
    ',,,..::::::..,,,',
    ',,..:::A::::..,,',
    ':::::::::::::::,',
    ':::::::::::::::,',
    ',,..::::::::..,,',
    ',,,..::::::..,P,',
    ',,,P,::::::,P,,,',
    ',,,,,..::::..,,,',
    ',,,,,..::::..,,,',
  ],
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
    S: { targetKeyCoord: '0,-2', routeTotal: 0 },
    N: { targetKeyCoord: '1,-1', routeTotal: 0 },
    E: { targetKeyCoord: '-2,0', routeTotal: 0 },
  },
  chunkPlacement: { rx: 0, ry: -1, startCx: 38, startCy: 16, chunksW: 2, chunksH: 2 },
  grid: [
    ',,,,,..::::..,,,',
    ',::::..::::..::,',
    ',:P::~~~~~~::P:,',
    ',,,..~~~~~~..,,,',
    ',,..s.::::..s.,,',
    ',,~~~~::::~~~~,,',
    '::....::::....::',
    '::....::::....::',
    ',,~~~~::::~~~~,,',
    ',,..P.::::.P..,,',
    ',,,,..::::..,,,,',
    ',::::.::::..:::,',
    ',,,,,..::::..,,,',
  ],
};

/**
 * Canonical database definition for `room0Neg2PoeLanternSanctuary` (`Bog Path Lantern Clearing`, id `'room_0_neg2_poe_lantern_sanctuary'`, coord `"0,-2"`, scope `'local'`, safety tier `'sanctuary'`).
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
  title: 'Bog Path Lantern Clearing',
  bannerTitle: 'BOG PATH · WAYFARER LANTERN CROSSING',
  landmarkLabel: 'WAYFARER LANTERN PLACE-MARKER (NORTH TO OVERGROWN RUIN, RELIQUARY & BEDIVERE · SOUTH TO BOG CAMPFIRE)',
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'sanctuary',
    ambientDarkness: 0.28,
    cornerShadowIntensity: 0.46,
    playerVisionRadiusPx: 110,
    ambientTintColor: '#22d3ee',
  },
  lootPool: {
    equipmentIds: ['arc_conductor', 'grace_edge', 'ls900_swordspear', 'wz450_sparkstrike'],
    gemIds: ['moonstone', 'kyanite', 'rubellite'],
    equipmentDropChance: 0.65,
  },
  routes: {
    S: { targetKeyCoord: '0,0', routeTotal: 0 },
    N: { targetKeyCoord: '0,-1', routeTotal: 0 },
  },
  chunkPlacement: { rx: 0, ry: -2, startCx: 38, startCy: 20, chunksW: 2, chunksH: 2 },
  grid: [
    ',,,,,..::::..,,,',
    ',:::P::::::P:::,',
    ',::..::::::..::,',
    ',::..::L.::..::,',
    ',,,..::::::..,,,',
    ':::::.::::.:::::',
    ':::::.::::.:::::',
    ',,....::::....,,',
    ',,,P,.::::.,P,,,',
    ',,,,..::::..,,,,',
    ',::::.::::..:::,',
    ',,,,,..::::..,,,',
  ],
};

/**
 * Canonical database definition for `room10SunkenPylonTrail` (`Eastern Orc Ravine Boss Arena (First Orc Party)`, id `'room_1_0_sunken_pylon_trail'`, coord `"1,0"`, scope `'local'`, safety tier `'hazard'`).
 * Dedicated 3x3 chunk (28x24 authored) large boss arena for the First Orc Party (Orc War-Chief & Guard). Defeating the war-band unbars the southern exit (`2,0`) to Corrosive Marsh Trail and unseals Albion Prison south of Border Town.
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
  title: 'East Ravine Boss Arena (Orc Outpost)',
  bannerTitle: 'EAST RAVINE · ORC WAR CHIEF OUTPOST',
  landmarkLabel: 'ORC WAR-PIT ARENA (DEFEAT ORC WAR CHIEF TO UNSEAL ALBION PRISON SOUTH OF BORDER TOWN)',
  isWalledComplex: true,
  cols: 28,
  rows: 24,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.52,
    cornerShadowIntensity: 0.74,
    playerVisionRadiusPx: 92,
  },
  enemySpawnTypes: {
    o: 'orc_warrior',
    s: 'orc_scout',
  },
  lootPool: {
    equipmentIds: ['s2_turbine_khopesh', 'm300_hasta', 'tig_edge', 's4_whisper_blade'],
    gemIds: ['titanite', 'spinel', 'hematite'],
    equipmentDropChance: 0.75,
  },
  miniDungeonSpec: {
    id: 'mini_dng_first_orc_party',
    title: 'East Ravine (Orc Outpost)',
    entryRoomCoord: 'bog_orc_d1',
    roomCoords: ['bog_orc_d1', 'bog_orc_d2', 'bog_orc_d3', 'bog_orc_d4', 'bog_orc_d5', 'bog_orc_d6', '1,0'],
    oneWayEntry: true,
    bossGatedExit: true,
    resetOnLeaveBeforeBoss: true,
    preserveLootedCaches: true,
    bossClearFlag: 'first_orc_party_cleared',
    lockedRetreatDir: 'W',
    guardianName: 'Orc War Chief & Ravine Guard',
  },
  routes: {
    W: { targetKeyCoord: 'bog_orc_d4', routeTotal: 0 },
    S: { targetKeyCoord: '2,0', routeTotal: 0 },
  },
  chunkPlacement: { rx: 1, ry: 0, startCx: 53, startCy: 34, chunksW: 3, chunksH: 3 },
  grid: [
    '############################',
    '#,,::::::::::::,,P,,,,,,P,,#',
    '#,~~~:::::::::::::::::::~~~#',
    '#,~~:::::::::::::::::::::::#',
    '#,~~::P::::::::::::::P:::::#',
    '#,:::::::::::::::::::::::::#',
    '#,:::::::::::::::::::::::::#',
    '#,:::::::P::::::::P::::::::#',
    '#,:::::::::::::::::::::::::#',
    '#,~~:::::::::::::::::::::::#',
    '#::~~:::::P::::::P::::::~~~#',
    ':::::::::::::o::::::::::~~~#',
    '::::::::::::::::Vo::::::~~~#',
    '::::::::::::::::::::::::~~~#',
    '::::::P::::::P::::::::::~~~#',
    ':::::::::::::s::::::::::~~~#',
    ':::::::P::::::::P::::::::,,#',
    '#,::::::::::::::::::::::::,#',
    '#,::::::::::::::::::::::::,#',
    '#,~~::P::::::::::::::P::~~,#',
    '#,~~::::::::::::::::::::~~,#',
    '#,~~~::::::::::::::~~~~~~~,#',
    '#,,P,~~~~::::GGGGGGGGGG,P,,#',
    '#############GGGGGGGGGGGG###',
  ],
  cache: {
    scrap: 32,
    items: [
      { itemId: 'grail_water', count: 1 },
      { itemId: 'titanite', count: 1 },
    ],
    toast: 'LOOTED ORC WAR-PIT RELIQUARY: +32 SCRAP, GRAIL WATER & TITANITE',
  },
};

/**
 * Canonical database definition for `room1Neg1BedivereCamp` (`Bedivere's Corpse & Abandoned Camp`, id `'room_1_neg1_bedivere_camp'`, coord `"1,-1"`, scope `'local'`, safety tier `'sanctuary'`).
 * Located on the North Bog Spine between the Upper Corridor (West) and the Sunken Reliquary / Bog Campfire spine (South). Houses Sir Bedivere's corpse (`S`) and his concealed supply cache (`C`) containing `rusted_gate_key`, `bedivere_ring`, and `bedivere_numbered_list`.
 */
export const room1Neg1BedivereCamp: RoomDefinition = {
  id: 'room_1_neg1_bedivere_camp',
  scope: 'local',
  nodeType: 'key',
  coord: '1,-1',
  mapId: 'map_bog_drop_zone',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: "Bedivere's Camp",
  bannerTitle: "BEDIVERE'S CAMP · NORTH BOG SPINE",
  landmarkLabel: "BEDIVERE'S CAMP (WEST: UPPER CORRIDOR & KEEP · SOUTH: RELIQUARY & CAMPFIRE)",
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'sanctuary',
    ambientDarkness: 0.36,
    cornerShadowIntensity: 0.58,
    playerVisionRadiusPx: 92,
    ambientTintColor: '#f59e0b',
  },
  lootPool: {
    equipmentIds: ['aegis_charge_buckler', 'm300_hasta', 's2_turbine_khopesh'],
    gemIds: ['moonstone', 'titanite', 'spinel'],
    equipmentDropChance: 0.65,
  },
  routes: {
    S: { targetKeyCoord: '0,-1', routeTotal: 0 },
    W: { targetKeyCoord: 'bog_bors_p1', routeTotal: 0 },
    N: { targetKeyCoord: '2,-1', routeTotal: 0 },
  },
  chunkPlacement: { rx: 1, ry: -1, startCx: 38, startCy: 12, chunksW: 2, chunksH: 2 },
  grid: [
    ',,,,,..::::..,,,',
    ',,,P,::::::,P,,,',
    ',,..::::::::..,,',
    ',,..:::S::::C.,,',
    ',,..::::::::..,,',
    '::::::::::::::::',
    '::::::::::::::::',
    ',,~~..::::..~~,,',
    ',,~~~.::::.~~~,,',
    ',,,P,.::::.,P,,,',
    ',,,,,.::::.,,,,,',
    ',,,,,.::::.,,,,,',
  ],
  cache: {
    scrap: 35,
    items: [
      { itemId: 'rusted_gate_key', count: 1 },
      { itemId: 'bedivere_ring', count: 1 },
      { itemId: 'bedivere_numbered_list', count: 1 },
    ],
    toast:
      "BEDIVERE'S CAMP CACHE: BEDIVERE'S LIST, BEDIVERE'S RING & RUSTED GATE KEY",
  },
};

