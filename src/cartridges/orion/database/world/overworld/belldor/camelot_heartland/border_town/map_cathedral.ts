/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { MapDefinition, RoomDefinition } from '../../../../../../types';

/**
 * Canonical database definition for `mapBorderTownCathedral` (`Cathedral District & Sanctum Mini-Dungeon`, id `'map_border_town_cathedral'`, scope `'local'`) —
 * Cathedral District hub (`5,0`), South Courtyard Graveyard (`4,2`), and the multi-room walled Cathedral Sanctum Mini-Dungeon (`cath_d1`..`cath_boss`) structured like the Bog boss complexes.
 */
export const mapBorderTownCathedral: MapDefinition = {
  id: 'map_border_town_cathedral',
  name: 'Cathedral District, Sanctum Mini-Dungeon & South Courtyard Graveyard',
  title: 'Cathedral Crossroads, Walled Sanctum Mini-Dungeon & South Courtyard Graveyard (border-town-v1.md)',
  scope: 'local',
  areaId: 'camelot_border_town',
  biomeId: 'camelot_border_town',
  specStatus: 'LOCKED',
  docRef: 'border-town-v1.md',
  openDesignId: 'OD-BT-01',
  description:
    'Cathedral District bridging the Bog North Cathedral Courtyard (2,2), Border Town Northwest Gate (4,0), South Cathedral Courtyard Graveyard (4,2), and the multi-room walled Cathedral Sanctum Mini-Dungeon (cath_d1..cath_boss) housing the Grail Knights boss arena.',
  enemySpawnTypes: {
    K: 'camelot_knight',
  },
  localRoomCoords: ['5,0', 'cath_d1', 'cath_d2', 'cath_d3', 'cath_d4', 'cath_boss', '4,2'],
  globalRoomSlots: [],
  connectedMapIds: [
    'map_deep_bog_maze',
    'map_border_town_market',
    'map_camelot_waygate_depths',
  ],
  zoneFeatures: [
    {
      name: 'Cathedral District Outer Nave (Bridges Bog 2,2, Border Town 4,0, Graveyard 4,2 & West Sanctum Portal)',
      status: 'LOCKED',
      coord: '5,0',
    },
    {
      name: 'Cathedral Sanctum Mini-Dungeon (Bog-Style Walled Complex & 28x24 Grail Knights Boss Arena)',
      status: 'LOCKED',
      coord: 'cath_boss',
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
 * Canonical database definition for `room50BorderTownCathedral` (`Cathedral District & Outer Nave`, id `'room_5_0_border_town_cathedral'`, coord `"5,0"`, scope `'local'`, safety tier `'hazard'`).
 * Open overworld crossroads connecting the Bog North Courtyard (`2,2`), Border Town NW Gate (`4,0`), South Graveyard (`4,2`), and the permanent 3-way Cathedral Portal (`MM`) leading West into the walled Cathedral Sanctum Mini-Dungeon (`cath_d1`).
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
  title: 'Cathedral District & Outer Nave',
  bannerTitle: 'CATHEDRAL DISTRICT · OUTER NAVE & SANCTUM PORTAL',
  landmarkLabel: 'NORTH BOG COURTYARD · EAST NW TOWN GATE · SOUTH GRAVEYARD · WEST SANCTUM PORTAL',
  cols: 20,
  rows: 15,
  doorDirs: ['N', 'S', 'E', 'W'],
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
    N: { targetKeyCoord: '2,2', routeTotal: 0 },
    S: { targetKeyCoord: '4,2', routeTotal: 0 },
    E: { targetKeyCoord: '4,0', routeTotal: 0 },
    W: { targetKeyCoord: 'cath_d1', routeTotal: 0 },
  },
  grid: [
    '#########::#########',
    '#::3:::::L:::::%C%:#',
    '#::P:::::::::::%%%:#',
    '#::::::P::::P::::::#',
    '#::::::::::::::::::#',
    '###::::::::::::::###',
    'M::::::::::::::::::#',
    'M::::::P::::P:::::::',
    'M:::::::::::::::::::',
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
    toast: 'LOOTED OUTER NAVE ALCOVE: +45 SCRAP, MOONSTONE & GRAIL WATER',
  },
};

/**
 * Canonical database definition for `roomCathD1Vestibule` (`Cathedral Sanctum Vestibule`, id `'room_cath_d1_vestibule'`, coord `"cath_d1"`, scope `'local'`, safety tier `'hazard'`).
 * Outer sealing vestibule of the Cathedral Sanctum Mini-Dungeon, matching the Bog boss mini-dungeon gatehouse pattern with a one-way threshold gate (`G`) and respawn Lantern (`L`).
 */
export const roomCathD1Vestibule: RoomDefinition = {
  id: 'room_cath_d1_vestibule',
  scope: 'local',
  nodeType: 'key',
  coord: 'cath_d1',
  mapId: 'map_border_town_cathedral',
  areaId: 'camelot_border_town',
  regionId: 'region_belldor_camelot_heartland',
  biomeId: 'camelot_border_town',
  title: 'Cathedral Sanctum Vestibule',
  bannerTitle: 'CATHEDRAL SANCTUM VESTIBULE · MINI-DUNGEON THRESHOLD (1/4)',
  landmarkLabel: 'SEALING VESTIBULE GATEHOUSE (WEST TO CLOISTER NAVE)',
  isWalledComplex: true,
  cols: 16,
  rows: 12,
  doorDirs: ['E', 'W'],
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.44,
    cornerShadowIntensity: 0.68,
    playerVisionRadiusPx: 96,
    ambientTintColor: '#fbbf24',
  },
  enemySpawnTypes: {
    K: 'camelot_knight',
  },
  lootPool: {
    equipmentIds: ['hl220_lightburst_lance', 'hallowed_scepter', 'm450_pilum'],
    gemIds: ['moonstone', 'carnelian', 'titanite'],
    equipmentDropChance: 0.55,
  },
  routes: {
    E: { targetKeyCoord: '5,0', routeTotal: 0 },
    W: { targetKeyCoord: 'cath_d2', routeTotal: 0 },
  },
  grid: [
    '################',
    '#::P::::::::P::#',
    '#::::::##::::::#',
    '#::K::#::#L::###',
    '###:::#::#:::G::',
    '::::::#::#:::G::',
    '::::::#::#:::G::',
    '###:::#::#:::###',
    '#::K::#::#:::::#',
    '#::::::##::::::#',
    '#::P::::::::P::#',
    '################',
  ],
};

/**
 * Canonical database definition for `roomCathD2CloisterNave` (`Cathedral Cloister Nave`, id `'room_cath_d2_cloister_nave'`, coord `"cath_d2"`, scope `'local'`, safety tier `'hazard'`).
 * Inner walled Gothic nave branching North to the Reliquary Side-Vault (`cath_d3`) and West toward the Choir Crossing (`cath_d4`).
 */
export const roomCathD2CloisterNave: RoomDefinition = {
  id: 'room_cath_d2_cloister_nave',
  scope: 'local',
  nodeType: 'key',
  coord: 'cath_d2',
  mapId: 'map_border_town_cathedral',
  areaId: 'camelot_border_town',
  regionId: 'region_belldor_camelot_heartland',
  biomeId: 'camelot_border_town',
  title: 'Cathedral Cloister Nave',
  bannerTitle: 'CATHEDRAL CLOISTER NAVE · INNER SANCTUM HALL (2/4)',
  landmarkLabel: 'PILLARED NAVE (NORTH TO RELIQUARY VAULT · WEST TO CHOIR CROSSING)',
  isWalledComplex: true,
  cols: 16,
  rows: 12,
  doorDirs: ['N', 'E', 'W'],
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.48,
    cornerShadowIntensity: 0.72,
    playerVisionRadiusPx: 92,
    ambientTintColor: '#fbbf24',
  },
  enemySpawnTypes: {
    K: 'camelot_knight',
    s: 'orc_scout',
  },
  lootPool: {
    equipmentIds: ['rs450_radiant_projector', 'hl220_lightburst_lance', 'm450_pilum'],
    gemIds: ['moonstone', 'rubellite', 'demantoid'],
    equipmentDropChance: 0.6,
  },
  routes: {
    E: { targetKeyCoord: 'cath_d1', routeTotal: 0 },
    N: { targetKeyCoord: 'cath_d3', routeTotal: 0 },
    W: { targetKeyCoord: 'cath_d4', routeTotal: 0 },
  },
  grid: [
    '######::::######',
    '#::P::::::::P::#',
    '#:::s::::::::::#',
    '#::##::::::##::#',
    '###::::::::::###',
    ':::::P:K::P:::::',
    ':::::P::K:P:::::',
    '###::::::::::###',
    '#::##::::::##::#',
    '#::::::::::::::#',
    '#::P::::::::P::#',
    '################',
  ],
};

/**
 * Canonical database definition for `roomCathD3ReliquaryVault` (`Cathedral Reliquary Side-Vault`, id `'room_cath_d3_reliquary_vault'`, coord `"cath_d3"`, scope `'local'`, safety tier `'hazard'`).
 * Walled side reliquary off the Cloister Nave (`cath_d2`) with a non-permanent counterweight switch (`!`) lowering `%` phase barriers around the Cathedral Reliquary Vault chest (`V`).
 */
export const roomCathD3ReliquaryVault: RoomDefinition = {
  id: 'room_cath_d3_reliquary_vault',
  scope: 'local',
  nodeType: 'key',
  coord: 'cath_d3',
  mapId: 'map_border_town_cathedral',
  areaId: 'camelot_border_town',
  regionId: 'region_belldor_camelot_heartland',
  biomeId: 'camelot_border_town',
  title: 'Cathedral Reliquary Side-Vault',
  bannerTitle: 'CATHEDRAL RELIQUARY SIDE-VAULT · SEALED TREASURY (3/4)',
  landmarkLabel: 'NON-PERMANENT COUNTERWEIGHT SWITCH & PHASE-SEALED RELIQUARY',
  isWalledComplex: true,
  cols: 16,
  rows: 12,
  doorDirs: ['S'],
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.5,
    cornerShadowIntensity: 0.74,
    playerVisionRadiusPx: 90,
    ambientTintColor: '#fbbf24',
  },
  enemySpawnTypes: {
    K: 'camelot_knight',
  },
  lootPool: {
    equipmentIds: ['siegebreaker', 'hallowed_scepter', 'rs450_radiant_projector'],
    gemIds: ['moonstone', 'rubellite', 'carnelian'],
    equipmentDropChance: 0.7,
  },
  routes: {
    S: { targetKeyCoord: 'cath_d2', routeTotal: 0 },
  },
  grid: [
    '################',
    '#::!::::::::%V%#',
    '#::P::::::::%%%#',
    '#::::::P:::::::#',
    '#::##::::::##::#',
    '#::::::K:::::::#',
    '#::::::P:::::::#',
    '#::##::::::##::#',
    '#::P::::::::P::#',
    '#::::::::::::::#',
    '#:::::P::P:::::#',
    '######::::######',
  ],
  cache: {
    scrap: 60,
    items: [
      { itemId: 'moonstone', count: 1 },
      { itemId: 'grail_water', count: 1 },
      { itemId: 'demantoid_flask', count: 1 },
    ],
    toast: 'LOOTED CATHEDRAL RELIQUARY: +60 SCRAP, MOONSTONE, GRAIL WATER & DEMANTOID FLASK',
  },
};

/**
 * Canonical database definition for `roomCathD4ChoirCrossing` (`Cathedral Choir Crossing`, id `'room_cath_d4_choir_crossing'`, coord `"cath_d4"`, scope `'local'`, safety tier `'abyss'`).
 * Final walled approach hall before the Grand Cathedral Boss Arena (`cath_boss`), guarded by Camelot Knight sentries.
 */
export const roomCathD4ChoirCrossing: RoomDefinition = {
  id: 'room_cath_d4_choir_crossing',
  scope: 'local',
  nodeType: 'key',
  coord: 'cath_d4',
  mapId: 'map_border_town_cathedral',
  areaId: 'camelot_border_town',
  regionId: 'region_belldor_camelot_heartland',
  biomeId: 'camelot_border_town',
  title: 'Cathedral Choir Crossing',
  bannerTitle: 'CATHEDRAL CHOIR CROSSING · SANCTUM ANTECHAMBER (4/4)',
  landmarkLabel: 'CHOIR STALLS & KNIGHT VANGUARD (WEST TO GRAND BOSS ARENA)',
  isWalledComplex: true,
  cols: 16,
  rows: 12,
  doorDirs: ['E', 'W'],
  lighting: {
    safetyTier: 'abyss',
    ambientDarkness: 0.52,
    cornerShadowIntensity: 0.76,
    playerVisionRadiusPx: 92,
    ambientTintColor: '#fbbf24',
  },
  enemySpawnTypes: {
    K: 'camelot_knight',
    o: 'orc_warrior',
  },
  lootPool: {
    equipmentIds: ['siegebreaker', 'hl220_lightburst_lance', 'hallowed_scepter'],
    gemIds: ['moonstone', 'carnelian', 'demantoid'],
    equipmentDropChance: 0.65,
  },
  routes: {
    E: { targetKeyCoord: 'cath_d2', routeTotal: 0 },
    W: { targetKeyCoord: 'cath_boss', routeTotal: 0 },
  },
  grid: [
    '################',
    '#::P::::::::P::#',
    '#::::::##::::::#',
    '#::K:::::::::::#',
    '###::::P:::::###',
    '::::::::::::::::',
    '::::::::::::::::',
    '###::::P:::::###',
    '#::o::::::::K::#',
    '#::::::##::::::#',
    '#::P::::::::P::#',
    '################',
  ],
};

/**
 * Canonical database definition for `roomCathBossArena` (`Grand Cathedral Boss Arena`, id `'room_cath_boss_arena'`, coord `"cath_boss"`, scope `'local'`, safety tier `'abyss'`).
 * Dedicated 28x24 Bog-scale walled boss sanctum for the three Grail Knights (`percival_knight`, `tristan_knight`, `bors_knight`), matching the Sunken Reliquary, Drowned Chapel, and Sunken Watchtower boss arenas.
 */
export const roomCathBossArena: RoomDefinition = {
  id: 'room_cath_boss_arena',
  scope: 'local',
  nodeType: 'key',
  coord: 'cath_boss',
  mapId: 'map_border_town_cathedral',
  areaId: 'camelot_border_town',
  regionId: 'region_belldor_camelot_heartland',
  biomeId: 'camelot_border_town',
  title: 'Grand Cathedral Boss Arena (Grail Knights)',
  bannerTitle: 'GRAND CATHEDRAL BOSS ARENA · SIR PERCIVAL, SIR TRISTAN & SIR BORS',
  landmarkLabel: 'HIGH ALTAR OF THE GRAIL KNIGHTS (SANCTUM KEY REWARD)',
  isWalledComplex: true,
  cols: 28,
  rows: 24,
  doorDirs: ['E'],
  lighting: {
    safetyTier: 'abyss',
    ambientDarkness: 0.56,
    cornerShadowIntensity: 0.8,
    playerVisionRadiusPx: 100,
    ambientTintColor: '#fbbf24',
  },
  enemySpawnTypes: {
    K: ['percival_knight', 'tristan_knight', 'bors_knight'],
  },
  miniDungeonSpec: {
    id: 'mini_dng_border_town_cathedral',
    miniDungeonId: 'mini_dng_border_town_cathedral',
    title: 'Cathedral Sanctum (Grail Knights)',
    entryRoomCoord: 'cath_d1',
    roomCoords: ['cath_d1', 'cath_d2', 'cath_d3', 'cath_d4', 'cath_boss'],
    oneWayEntry: true,
    bossGatedExit: true,
    resetOnLeaveBeforeBoss: true,
    preserveLootedCaches: true,
    bossClearFlag: 'mini_dng_cathedral_cleared',
    lockedRetreatDir: 'E',
    relicRewardItemId: 'dungeon_key',
    guardianName: 'Sir Percival, Sir Tristan & Sir Bors',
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
    equipmentDropChance: 0.9,
  },
  routes: {
    E: { targetKeyCoord: 'cath_d4', routeTotal: 0 },
  },
  grid: [
    '############################',
    '#::P::::::::::::::::::::P::#',
    '#::::::::::::::::::::::::::#',
    '#::::::P::::::::::::P::::::#',
    '#::::::::::::::::::::::::::#',
    '#::::::::::::::::::::::::::#',
    '#:::::::P::::::::::P:::::::#',
    '#::::::::::::::::::::::::::#',
    '#:::::::::::K::::::::::::::#',
    '#::::::::::::::::::::::::::#',
    '#::::P::::::::::::::::P:::##',
    '#::::::K::::::::K:::::::::::',
    '#:::::::::::::::::::::::::::',
    '#::::P::::::::::::::::P:::##',
    '#::::::::::::::::::::::::::#',
    '#::::::::::::::::::::::::::#',
    '#:::::::P::::::::::P:::::::#',
    '#::::::::::::::::::::::::::#',
    '#::::::P::::::::::::P::::::#',
    '#::::::::::::::::::::::::::#',
    '#::::::::::::V:::::::::::::#',
    '#::::::::::::::::::::::::::#',
    '#::P::::::::::::::::::::P::#',
    '############################',
  ],
  cache: {
    scrap: 75,
    items: [
      { itemId: 'dungeon_key', count: 1 },
      { itemId: 'moonstone', count: 1 },
      { itemId: 'grail_water', count: 2 },
    ],
    toast:
      'LOOTED HIGH ALTAR RELIQUARY: +75 SCRAP, CAMELOT WAYGATE KEY, MOONSTONE & 2x GRAIL WATER',
  },
};

/**
 * Ordered list of walled Cathedral Sanctum Mini-Dungeon extension rooms registered into overworld topology.
 */
export const CATHEDRAL_MINI_DUNGEON_ROOMS: RoomDefinition[] = [
  roomCathD1Vestibule,
  roomCathD2CloisterNave,
  roomCathD3ReliquaryVault,
  roomCathD4ChoirCrossing,
  roomCathBossArena,
];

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
