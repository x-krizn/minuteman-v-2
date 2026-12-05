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
  name: 'Starting Clearing, First Campfire & Eastern Orc Ravine',
  title: 'Starting Clearing, First Campfire, Orc Party & Bedivere Camp (Belldor Regional Atlas)',
  scope: 'local',
  areaId: 'm00_the_bog',
  biomeId: 'belldor_bog',
  specStatus: 'LOCKED',
  docRef: 'bog-v2.md · Belldor Regional Atlas §3',
  description:
    'Act I Outskirts crossing: Starting Clearing (-3,0, SE dry pad with corrosive bog water North/West, dry stone East to First Campfire, South cobbled road to Border Town Gate) -> First Campfire (0,0) -> East into the One-Way First Orc Party Mini-Dungeon (1,0) -> North to Sir Bedivere’s Corpse & Hidden Cache (1,-1).',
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
  ],
  globalRoomSlots: [
    {
      coord: '0,1',
      globalRoomId: 'global_marsh_crossing',
      biomeId: 'belldor_bog',
      title: 'Southern Mud Causeway (Backward Loop)',
      bannerTitle: 'SOUTHERN MUD CAUSEWAY · BACKWARD MIRE LOOP',
      chunkPlacement: { rx: 0, ry: 1, startCx: 15, startCy: 12, chunksW: 2, chunksH: 2 },
    },
  ],
  connectedMapIds: ['map_deep_bog_maze', 'map_bog_chunked_expanse', 'global_wetland_expanse_map'],
  zoneFeatures: [
    {
      name: 'Starting Clearing (SE Dry Pad · Corrosive N/W Mire · Dry East Causeway · South Town Gate Road)',
      status: 'LOCKED',
      coord: '-3,0',
    },
    { name: 'Maze of downed trees & corrosive cul-de-sacs', status: 'LOCKED', coord: '-2,0' },
    {
      name: 'Sunken Reliquary Mini-Dungeon (One-Way · Sir Percival · Knight Relic I)',
      status: 'LOCKED',
      coord: '-1,2',
    },
    { name: 'First Campfire Waystation (Respawn & Lv 1–20 Unlock)', status: 'LOCKED', coord: '0,0' },
    { name: 'The Poe & Poe Lantern (Companion Choice)', status: 'LOCKED', coord: '0,-2' },
    {
      name: 'Eastern Orc Ravine (One-Way First Orc Party Mini-Dungeon)',
      status: 'LOCKED',
      coord: '1,0',
    },
    {
      name: "Bedivere's Corpse & Camp (Hidden Cache: Rusted Gate Key, Signet Ring & List)",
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
 * Pilot spawns on the dry SE stone pad; North and West are flooded with corrosive bog water (`~`) that strips Layer 2 Armor Durability (`DUR`), while an unbroken dry causeway (`:`) leads East toward the First Campfire and a cobbled road runs South toward the Border Town Gate (`3,0`).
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
  title: 'Starting Clearing (SE Dry Pad)',
  bannerTitle: 'STARTING CLEARING · SE DRY PAD & CORROSIVE MIRE',
  landmarkLabel: 'SE DRY STONE CAUSEWAY (EAST TO CAMPFIRE · SOUTH TO TOWN GATE · N/W CORROSIVE MIRE)',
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
    E: { targetKeyCoord: '0,0', routeTotal: 0 },
    S: { targetKeyCoord: '3,0', routeTotal: 0 },
    N: { targetKeyCoord: '2,2', routeTotal: 0 },
    W: { targetKeyCoord: '-2,0', routeTotal: 0 },
  },
  chunkPlacement: { rx: -3, ry: 0, startCx: 9, startCy: 9, chunksW: 2, chunksH: 2 },
  grid: [
    '~~~~~~~~~~~~~~~~',
    '~~~~~~~~~~~~~~~~',
    '~~~~P~~~~~~P~~~~',
    '~~~~~~~~~~~~~~~~',
    '~~~~~~~~~..::::#',
    '~~~~~~~~..::::::',
    '~~~~~~~~..::::::',
    '~~~~~~~..::::::#',
    '~~~~P~~..::::P:#',
    '~~~~~~~..::::::#',
    '#,,,,..::::::,,#',
    '######::::######',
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
  bannerTitle: 'MAZE OF DOWNED TREES (WEST) · DRY EAST CAUSEWAY',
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
    E: { targetKeyCoord: '-3,0', routeTotal: 0 },
    W: { targetKeyCoord: '-1,0', routeTotal: 0 },
    S: { targetKeyCoord: '-1,1', routeTotal: 0 },
  },
  chunkPlacement: { rx: -2, ry: 0, startCx: 6, startCy: 9, chunksW: 2, chunksH: 2 },
  grid: [
    '######,,,,######',
    '#~~~P~~~~~~P~~~#',
    '#~C~~~~###~~~~,#',
    '#~~~~~~###.s..,#',
    '#~~~~..P::::::,#',
    '~~~~~~~::::::::~',
    '~~~~~~~::::::::~',
    '#,..s..###.~~~,#',
    '#,,....P...~~~,#',
    '#~~~P~~~~~~P~~~#',
    '#,,,,..::..,,,,#',
    '######::::######',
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
  title: 'Far Western Mire Dead-End',
  bannerTitle: 'FAR WESTERN MIRE · CORROSIVE CUL-DE-SAC & BACKWARD LOOP',
  landmarkLabel: 'CORROSIVE FEN CUL-DE-SAC & BACKWARD MIRE TRAIL',
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'trail',
    ambientDarkness: 0.44,
    cornerShadowIntensity: 0.65,
    playerVisionRadiusPx: 80,
  },
  routes: {
    E: { targetKeyCoord: '-2,0', routeTotal: 0 },
    S: { targetKeyCoord: '-2,1', routeTotal: 0 },
  },
  chunkPlacement: { rx: -1, ry: 0, startCx: 3, startCy: 9, chunksW: 2, chunksH: 2 },
  grid: [
    '######,,,,######',
    '#,,~~~~,,~~~~,,#',
    '#,P,~~~..~~~,P,#',
    '#,..s..::....,,#',
    '#,###..::..###,#',
    ':::::::::::::::,',
    ':::::::::::::::,',
    '#,###..::..###,#',
    '#,....s..~~~,P,#',
    '#,,P,~~~.~~~~,,#',
    '#,,,,......,,,,#',
    '######,,,,######',
  ],
};

/**
 * Canonical database definition for `roomNeg21FallenRootHollow` (`Western Mire Cul-de-Sac & Backward Loop`, id `'room_neg2_1_fallen_root_hollow'`, coord `"-2,1"`, scope `'local'`, safety tier `'trail'`).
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
  title: 'Western Mire Cul-de-Sac',
  bannerTitle: 'WESTERN MIRE CUL-DE-SAC · CORROSIVE DEAD END & RELIQUARY TRAIL',
  landmarkLabel: 'CORROSIVE FEN CUL-DE-SAC & SUNKEN RELIQUARY APPROACH',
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
    N: { targetKeyCoord: '-1,0', routeTotal: 0 },
    E: { targetKeyCoord: '-1,1', routeTotal: 0 },
  },
  chunkPlacement: { rx: -2, ry: 1, startCx: 3, startCy: 12, chunksW: 2, chunksH: 2 },
  grid: [
    '######,,,,######',
    '#~~P~~~::~~~P~~#',
    '#~~~~~~::~~~~~~#',
    '#~~~~~~::~~~~s~#',
    '#,###..::..###,#',
    '~~....::::....,,',
    '~~....::::....,,',
    '#,###..::..###,#',
    '#~C~~s~::~~~~~~#',
    '#~~P~~~::~~~~~~#',
    '#~~~~~~~~~~~~~~#',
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
  bannerTitle: 'ROTTING TIMBER APPROACH · SUNKEN RELIQUARY THRESHOLD',
  landmarkLabel: 'SHATTERED LOG CAUSEWAY & ONE-WAY RELIQUARY CULVERT',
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
    N: { targetKeyCoord: '-2,0', routeTotal: 0 },
    W: { targetKeyCoord: '-2,1', routeTotal: 0 },
    S: { targetKeyCoord: '-1,2', routeTotal: 0 },
  },
  chunkPlacement: { rx: -1, ry: 1, startCx: 6, startCy: 12, chunksW: 2, chunksH: 2 },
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
    '######::::######',
  ],
};

/**
 * Canonical database definition for `roomNeg12TimberGoliathLair` (`Sunken Reliquary Mini-Dungeon`, id `'room_neg1_2_timber_goliath_lair'`, coord `"-1,2"`, scope `'local'`, safety tier `'hazard'`).
 * Bog Mini-Dungeon #2: One-Way entry (`N` seals behind pilot), boss-gated by Sir Percival (`percival_knight`) & Reliquary Wurm (`bog_wurm`), resets completely on early leave while preserving looted caches, and awards Knight Relic I (`bedivere_relic_chalice`).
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
  title: 'Sunken Reliquary (Sir Percival Mini-Dungeon)',
  bannerTitle: 'SUNKEN RELIQUARY · ONE-WAY KNIGHT MINI-DUNGEON (SIR PERCIVAL)',
  landmarkLabel: 'COLLAPSED CULVERT SANCTUM OF SIR PERCIVAL (KNIGHT RELIC I: TARNISHED GRAIL CHALICE)',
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
    K: 'percival_knight',
    W: 'bog_wurm',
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
    entryRoomCoord: '-1,2',
    roomCoords: ['-1,2'],
    oneWayEntry: true,
    bossGatedExit: true,
    resetOnLeaveBeforeBoss: true,
    preserveLootedCaches: true,
    bossClearFlag: 'mini_dng_percival_cleared',
    lockedRetreatDir: 'N',
    relicRewardItemId: 'bedivere_relic_chalice',
    guardianName: 'Sir Percival & Reliquary Wurm',
  },
  routes: {
    N: { targetKeyCoord: '-1,1', routeTotal: 0 },
    E: { targetKeyCoord: '0,2', routeTotal: 0 },
  },
  chunkPlacement: { rx: -1, ry: 2, startCx: 6, startCy: 15, chunksW: 2, chunksH: 2 },
  grid: [
    '#######::::#######',
    '#,,P,..::::..,P,,#',
    '#,..~~~::::~~~..,#',
    '#,..~::::::::~..,#',
    '#,..s::::::::W..,#',
    '#,..:::P::P:::..G#',
    '#,..::::K:::::..G#',
    '#,..:::P::P:::..,#',
    '#,..~::::::::~V.,#',
    '#,..~~~::::~~~..,#',
    '#,,P,..::::..,P,,#',
    '#,,,,........,,,,#',
    '##################',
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
  title: 'Bog Outskirts Campfire',
  bannerTitle: 'FIRST CAMPFIRE CLEARING · WAYSTATION SANCTUARY',
  landmarkLabel: 'WAYSTATION HEARTH & ANCIENT FLAGSTONE RING (EAST TO FIRST ORC PARTY)',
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
    N: { targetKeyCoord: '0,-1', routeTotal: 0 },
    E: { targetKeyCoord: '1,0', routeTotal: 0 },
    S: { targetKeyCoord: '3,2', routeTotal: 0 },
  },
  chunkPlacement: { rx: 0, ry: 0, startCx: 12, startCy: 9, chunksW: 2, chunksH: 2 },
  grid: [
    '######,,,,######',
    '#,,,P..::..P,p,#',
    '#,,P,::::::,P.,#',
    '#,,..::::::..,,#',
    '#,..:::A::::..,#',
    ':::::::::::::::,',
    ':::::::::::::::,',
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
    W: { targetKeyCoord: '-3,0', routeTotal: 0 },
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
 * Canonical database definition for `room10SunkenPylonTrail` (`Eastern Orc Ravine (First Orc Party Mini-Dungeon)`, id `'room_1_0_sunken_pylon_trail'`, coord `"1,0"`, scope `'local'`, safety tier `'hazard'`).
 * Bog Mini-Dungeon #1: Pushing East of the First Campfire drops into a one-way ravine guarded by the First Orc Party (Orc War-Chief & Scout Pair). Defeating the patrol unseals the northern ridge (`1,-1`) to Sir Bedivere's Corpse & Camp.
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
  title: 'Eastern Orc Ravine (First Orc Party)',
  bannerTitle: 'EASTERN ORC RAVINE · ONE-WAY FIRST ORC PARTY MINI-DUNGEON',
  landmarkLabel: "ONE-WAY RAVINE AMBUSH (DEFEAT ORC WAR-CHIEF TO UNSEAL NORTH TO BEDIVERE'S CAMP)",
  cols: 18,
  rows: 12,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.52,
    cornerShadowIntensity: 0.74,
    playerVisionRadiusPx: 80,
  },
  enemySpawnTypes: {
    o: 'orc_warrior',
    s: 'orc_scout',
  },
  lootPool: {
    equipmentIds: ['s2_turbine_khopesh', 'm300_hasta', 'tig_edge', 's4_whisper_blade'],
    gemIds: ['titanite', 'spinel', 'hematite'],
    equipmentDropChance: 0.55,
  },
  miniDungeonSpec: {
    id: 'mini_dng_first_orc_party',
    title: "Eastern Orc Ravine (First Orc Party)",
    entryRoomCoord: '1,0',
    roomCoords: ['1,0'],
    oneWayEntry: true,
    bossGatedExit: true,
    resetOnLeaveBeforeBoss: true,
    preserveLootedCaches: true,
    bossClearFlag: 'first_orc_party_cleared',
    lockedRetreatDir: 'W',
    guardianName: 'Orc War-Chief & Scout Pair',
  },
  routes: {
    W: { targetKeyCoord: '0,0', routeTotal: 0 },
    N: { targetKeyCoord: '1,-1', routeTotal: 0 },
    E: { targetKeyCoord: '2,0', routeTotal: 0 },
    S: { targetKeyCoord: '1,1', routeTotal: 0 },
  },
  chunkPlacement: { rx: 1, ry: 0, startCx: 15, startCy: 9, chunksW: 2, chunksH: 2 },
  grid: [
    '#######GGGG#######',
    '#:::P,,::::,,P:::#',
    '#:::..::::::..:C:#',
    '#,P,..::o:::..,P,#',
    '#,,~~~::::::~~~,,#',
    '::.~~~..::..~~~.::',
    '::......::......::',
    '#,,;;;..::..;;;,,#',
    '#,P,s...::...o,P,#',
    '#,,,...::::...,,,#',
    '#,,,,........,,,,#',
    '#######,,,,#######',
  ],
  cache: {
    scrap: 22,
    items: [{ itemId: 'demantoid_flask', count: 1 }],
    toast: 'LOOTED RAVINE SUPPLY CACHE: +22 SCRAP & DEMANTOID FLASK',
  },
};

/**
 * Canonical database definition for `room1Neg1BedivereCamp` (`Bedivere's Corpse & Abandoned Camp`, id `'room_1_neg1_bedivere_camp'`, coord `"1,-1"`, scope `'local'`, safety tier `'sanctuary'`).
 * Located directly North of the First Orc Party (`1,0`). Houses Sir Bedivere's corpse (`S`) and his concealed supply cache (`C` / `V`) containing `rusted_gate_key`, `bedivere_ring`, and `bedivere_numbered_list`.
 * Wiring: Exported from `map_drop_zone.ts` and registered in `topology.ts` (`AUTHORED_OVERWORLD_ROOMS`).
 * Removal: Remove `room1Neg1BedivereCamp` and restore `'1,-1'` to `mapBogDropZone.globalRoomSlots`.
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
  title: "Bedivere's Corpse & Abandoned Camp",
  bannerTitle: "SIR BEDIVERE'S CORPSE & ABANDONED CAMP · HIDDEN CACHE",
  landmarkLabel: "FALLEN KNIGHT SIR BEDIVERE & CONCEALED CACHE (RUSTED GATE KEY, RING & LIST)",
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
    S: { targetKeyCoord: '1,0', routeTotal: 0 },
    W: { targetKeyCoord: '0,-1', routeTotal: 0 },
    E: { targetKeyCoord: '2,-1', routeTotal: 0 },
  },
  chunkPlacement: { rx: 1, ry: -1, startCx: 15, startCy: 6, chunksW: 2, chunksH: 2 },
  grid: [
    '################',
    '#,,P,::::::,P,,#',
    '#,..:::V::::..,#',
    '#,..:::S::::C.,#',
    '#,..::::::::..,#',
    '::..::::::::..::',
    '::..::::::::..::',
    '#,~~..::::..~~,#',
    '#,~~~.::::.~~~,#',
    '#,,P,.::::.,P,,#',
    '#,,,,.::::.,,,,#',
    '######::::######',
  ],
  cache: {
    scrap: 35,
    items: [
      { itemId: 'rusted_gate_key', count: 1 },
      { itemId: 'bedivere_ring', count: 1 },
      { itemId: 'bedivere_numbered_list', count: 1 },
    ],
    toast:
      "BEDIVERE'S HIDDEN CACHE: RUSTED GATE KEY (UNLOCKS SOUTH BORDER TOWN GATE), SIGNET RING & NUMBERED LIST",
  },
};

