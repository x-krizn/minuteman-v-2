/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { MapDefinition, RoomDefinition } from '../../../../../../types';

/**
 * Ordered list of all 12 room coordinates across the 3-floor Sunken Bog Crypts Looping Dungeon.
 */
export const BOG_SUNKEN_CRYPT_DUNGEON_ROOM_COORDS: readonly string[] = [
  'dng_f1_r1',
  'dng_f1_r2',
  'dng_f1_r3',
  'dng_f1_r4',
  'dng_f2_r1',
  'dng_f2_r2',
  'dng_f2_r3',
  'dng_f2_r4',
  'dng_f3_r1',
  'dng_f3_r2',
  'dng_f3_r3',
  'dng_f3_r4',
];

/**
 * Checks whether a room coordinate belongs to the 3-floor Sunken Bog Crypts Looping Dungeon (`dng_f1_r1`..`dng_f3_r4`).
 */
export function isBogSunkenCryptDungeonRoom(roomCoord: string | undefined): boolean {
  if (!roomCoord) return false;
  return roomCoord.startsWith('dng_f');
}

/**
 * Parses the floor (`1..3`) and room number (`1..4`) from a Sunken Bog Crypts room coordinate (`dng_f1_r1`..`dng_f3_r4`).
 */
export function parseBogDungeonRoomCoord(
  roomCoord: string | undefined
): { floor: number; roomNum: number; isBossRoom: boolean; isEntryRoom: boolean } | null {
  if (!roomCoord) return null;
  const match = /^dng_f([1-3])_r([1-4])$/.exec(roomCoord);
  if (!match) return null;
  const floor = Number(match[1]);
  const roomNum = Number(match[2]);
  return {
    floor,
    roomNum,
    isBossRoom: roomNum === 4,
    isEntryRoom: roomNum === 1,
  };
}

/**
 * Canonical database definition for `mapBogSunkenCrypts` (`Sunken Bog Crypts — Multi-Floor Looping Dungeon`, id `'map_bog_sunken_crypts'`, scope `'local'`).
 */
export const mapBogSunkenCrypts: MapDefinition = {
  id: 'map_bog_sunken_crypts',
  name: 'Sunken Bog Crypts (Looping Dungeon)',
  title: '3-Floor Multi-Room Progressive Looping Dungeon Beneath the Bog Threshold (3,2)',
  scope: 'local',
  areaId: 'm00_the_bog',
  biomeId: 'belldor_bog',
  specStatus: 'LOCKED',
  docRef: 'bog-v2.md',
  openDesignId: 'OD-BOG-DNG-01',
  description:
    'A progressive 3-floor, 12-room looping dungeon accessed via the Colossal Waygate at the Bog Threshold Campfire (3,2). Each floor spans three interconnected chambers and a Floor Boss Sanctum with a Waygate conduit.',
  localRoomCoords: [...BOG_SUNKEN_CRYPT_DUNGEON_ROOM_COORDS],
  globalRoomSlots: [],
  connectedMapIds: ['map_deep_bog_maze', 'map_bog_chunked_expanse'],
  zoneFeatures: [
    {
      name: 'B1F Sunken Mire Vestibule (Rooms 1–3 & Mire Warden Boss Chamber)',
      status: 'LOCKED',
      coord: 'dng_f1_r1',
    },
    {
      name: 'B2F Drowned Reliquary Catacombs (Rooms 1–3 & Crypt Sentinel Boss Chamber)',
      status: 'LOCKED',
      coord: 'dng_f2_r1',
    },
    {
      name: 'B3F Abyssal Conduit Vaults (Rooms 1–3 & Abyssal Loop Waygate Boss Sanctum)',
      status: 'LOCKED',
      coord: 'dng_f3_r4',
    },
  ],
};

// ─── FLOOR 1: SUNKEN MIRE VESTIBULE (B1F) ────────────────────────────────────

/**
 * Canonical database definition for `roomDngF1R1` (`B1F Entry Vestibule`, id `'room_dng_f1_r1'`, coord `'dng_f1_r1'`, scope `'local'`).
 */
export const roomDngF1R1: RoomDefinition = {
  id: 'room_dng_f1_r1',
  scope: 'local',
  nodeType: 'key',
  coord: 'dng_f1_r1',
  mapId: 'map_bog_sunken_crypts',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'B1F Sunken Mire Entry Hall',
  bannerTitle: 'SUNKEN CRYPT · B1F ENTRY VESTIBULE',
  landmarkLabel: 'B1F RETURN WAYGATE & FLOODED COLONNADE',
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.56,
    cornerShadowIntensity: 0.78,
    playerVisionRadiusPx: 84,
    ambientTintColor: '#38bdf8',
  },
  lootPool: {
    equipmentIds: ['s2_turbine_khopesh', 'n55_gladius', 'm300_hasta', 'sv12_viper'],
    gemIds: ['spinel', 'hematite', 'moonstone'],
    equipmentDropChance: 0.5,
  },
  routes: {
    E: { targetKeyCoord: 'dng_f1_r2', routeTotal: 0 },
  },
  grid: [
    '################',
    '#,,P,::::::,P,,#',
    '#,..::L::L::..,#',
    '#,..::::::::..,#',
    '#,P.::Q::::s.P,#',
    '#,..:::::::::::.' ,
    '#,..:::::::::::.',
    '#,P.:::::::E.P,#',
    '#,..::::::::..,#',
    '#,..::L::L::C.,#',
    '#,,P,::::::,P,,#',
    '################',
  ],
  cache: {
    scrap: 24,
    items: [{ itemId: 'demantoid_flask', count: 1 }],
    toast: 'LOOTED B1F ENTRY CACHE: +24 SCRAP & DEMANTOID FLASK',
  },
};

/**
 * Canonical database definition for `roomDngF1R2` (`B1F Flooded Causeway Junction`, id `'room_dng_f1_r2'`, coord `'dng_f1_r2'`, scope `'local'`).
 */
export const roomDngF1R2: RoomDefinition = {
  id: 'room_dng_f1_r2',
  scope: 'local',
  nodeType: 'key',
  coord: 'dng_f1_r2',
  mapId: 'map_bog_sunken_crypts',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'B1F Flooded Causeway Junction',
  bannerTitle: 'SUNKEN CRYPT · B1F FLOODED CAUSEWAY',
  landmarkLabel: 'B1F CROSSROADS & MIRE BASIN',
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.6,
    cornerShadowIntensity: 0.8,
    playerVisionRadiusPx: 80,
    ambientTintColor: '#38bdf8',
  },
  lootPool: {
    equipmentIds: ['m300_hasta', 'ls900_swordspear', 'sv12_viper', 'aegis_charge_buckler'],
    gemIds: ['spinel', 'hematite', 'charoite'],
    equipmentDropChance: 0.55,
  },
  routes: {
    W: { targetKeyCoord: 'dng_f1_r1', routeTotal: 0 },
    S: { targetKeyCoord: 'dng_f1_r3', routeTotal: 0 },
    E: { targetKeyCoord: 'dng_f1_r4', routeTotal: 0 },
  },
  grid: [
    '################',
    '#,,~~~::::~~~,,#',
    '#,P,~~:L::~~,P,#',
    '#,;;..o:::s.;;,#',
    '#,;;..::::..;;,#',
    '.:::::P::P:::::.',
    '.:::::....:::::.',
    '#,;;..::::..;;,#',
    '#,;;..W:::E.;;,#',
    '#,P,~~::::~~,P,#',
    '#,,~~~::::~~~,,#',
    '######....######',
  ],
};

/**
 * Canonical database definition for `roomDngF1R3` (`B1F Sunken Reliquary Vault`, id `'room_dng_f1_r3'`, coord `'dng_f1_r3'`, scope `'local'`).
 */
export const roomDngF1R3: RoomDefinition = {
  id: 'room_dng_f1_r3',
  scope: 'local',
  nodeType: 'key',
  coord: 'dng_f1_r3',
  mapId: 'map_bog_sunken_crypts',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'B1F Sunken Reliquary Vault',
  bannerTitle: 'SUNKEN CRYPT · B1F RELIQUARY VAULT',
  landmarkLabel: 'B1F RELIQUARY CHEST & MIRE POOL',
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.62,
    cornerShadowIntensity: 0.82,
    playerVisionRadiusPx: 78,
    ambientTintColor: '#38bdf8',
  },
  lootPool: {
    equipmentIds: ['b25_brushcutter', 'm350_mauler', 'ls900_swordspear', 'arc_conductor'],
    gemIds: ['moonstone', 'rubellite', 'spinel'],
    equipmentDropChance: 0.75,
  },
  routes: {
    N: { targetKeyCoord: 'dng_f1_r2', routeTotal: 0 },
  },
  grid: [
    '######....######',
    '#,,P,.::::.,P,,#',
    '#,~~~.::::.~~~,#',
    '#,~~~o::::s~~~,#',
    '#,..::::::::..,#',
    '#,..::P::P::..,#',
    '#,..:::V::::..,#',
    '#,..::L::L::C.,#',
    '#,~~~..W...~~~,#',
    '#,P,~~~~~~~~,P,#',
    '#,,,........,,,#',
    '################',
  ],
  cache: {
    scrap: 35,
    items: [
      { itemId: 'grail_water', count: 1 },
      { itemId: 'demantoid_flask', count: 1 },
    ],
    toast: 'LOOTED B1F RELIQUARY VAULT: +35 SCRAP, GRAIL WATER & DEMANTOID FLASK',
  },
};

/**
 * Canonical database definition for `roomDngF1R4` (`B1F Mire Warden Sanctum`, id `'room_dng_f1_r4'`, coord `'dng_f1_r4'`, scope `'local'`).
 */
export const roomDngF1R4: RoomDefinition = {
  id: 'room_dng_f1_r4',
  scope: 'local',
  nodeType: 'key',
  coord: 'dng_f1_r4',
  mapId: 'map_bog_sunken_crypts',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'B1F Mire Warden Boss Sanctum',
  bannerTitle: 'SUNKEN CRYPT · B1F MIRE WARDEN SANCTUM',
  landmarkLabel: 'B1F BOSS ARENA & DESCENT WAYGATE',
  cols: 18,
  rows: 13,
  lighting: {
    safetyTier: 'abyss',
    ambientDarkness: 0.62,
    cornerShadowIntensity: 0.84,
    playerVisionRadiusPx: 84,
    ambientTintColor: '#a855f7',
  },
  enemySpawnTypes: {
    K: 'bors_knight',
    o: 'orc_warrior',
    W: 'bog_wurm',
  },
  lootPool: {
    equipmentIds: ['b25_brushcutter', 'm350_mauler', 'siegebreaker', 'm450_pilum'],
    gemIds: ['carnelian', 'titanite', 'spinel', 'moonstone'],
    equipmentDropChance: 0.85,
  },
  routes: {
    W: { targetKeyCoord: 'dng_f1_r2', routeTotal: 0 },
  },
  grid: [
    '##################',
    '#,,P,::::::::,P,,#',
    '#,~~~::L::L::~~~,#',
    '#,~~~::::::::~~~,#',
    '#,..:::o:::::...V#',
    '.::::::P::P::::::#',
    '.::::::::K:::Q:::#',
    '.::::::P::P::::::#',
    '#,..:::W:::::...C#',
    '#,~~~::::::::~~~,#',
    '#,~~~::L::L::~~~,#',
    '#,,P,::::::::,P,,#',
    '##################',
  ],
  cache: {
    scrap: 45,
    items: [
      { itemId: 'demantoid_flask', count: 1 },
      { itemId: 'grail_water', count: 1 },
    ],
    toast: 'LOOTED B1F WARDEN SANCTUM: +45 SCRAP, DEMANTOID FLASK & GRAIL WATER',
  },
};

// ─── FLOOR 2: DROWNED RELIQUARY CATACOMBS (B2F) ──────────────────────────────

/**
 * Canonical database definition for `roomDngF2R1` (`B2F Catacomb Landing`, id `'room_dng_f2_r1'`, coord `'dng_f2_r1'`, scope `'local'`).
 */
export const roomDngF2R1: RoomDefinition = {
  id: 'room_dng_f2_r1',
  scope: 'local',
  nodeType: 'key',
  coord: 'dng_f2_r1',
  mapId: 'map_bog_sunken_crypts',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'B2F Drowned Catacomb Landing',
  bannerTitle: 'SUNKEN CRYPT · B2F CATACOMB LANDING',
  landmarkLabel: 'B2F RETURN CONDUIT & DROWNED STEPS',
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.62,
    cornerShadowIntensity: 0.82,
    playerVisionRadiusPx: 80,
    ambientTintColor: '#818cf8',
  },
  lootPool: {
    equipmentIds: ['b25_brushcutter', 'm350_mauler', 'wz450_sparkstrike', 'cl350_litany'],
    gemIds: ['charoite', 'rubellite', 'kyanite'],
    equipmentDropChance: 0.6,
  },
  routes: {
    E: { targetKeyCoord: 'dng_f2_r2', routeTotal: 0 },
  },
  grid: [
    '################',
    '#,,P,~~~~~~,P,,#',
    '#,..::L::L::..,#',
    '#,..::::::::..,#',
    '#,P.::Q::::o.P,#',
    '#,..:::::::::::.',
    '#,..:::::::::::.',
    '#,P.:::::::s.P,#',
    '#,..::::::::..,#',
    '#,..::L::L::C.,#',
    '#,,P,~~~~~~,P,,#',
    '################',
  ],
  cache: {
    scrap: 32,
    items: [{ itemId: 'demantoid_flask', count: 1 }],
    toast: 'LOOTED B2F CATACOMB LANDING: +32 SCRAP & DEMANTOID FLASK',
  },
};

/**
 * Canonical database definition for `roomDngF2R2` (`B2F Drowned Reliquary Nave`, id `'room_dng_f2_r2'`, coord `'dng_f2_r2'`, scope `'local'`).
 */
export const roomDngF2R2: RoomDefinition = {
  id: 'room_dng_f2_r2',
  scope: 'local',
  nodeType: 'key',
  coord: 'dng_f2_r2',
  mapId: 'map_bog_sunken_crypts',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'B2F Drowned Reliquary Nave',
  bannerTitle: 'SUNKEN CRYPT · B2F DROWNED NAVE',
  landmarkLabel: 'B2F PILLARED NAVE & CATACOMB CROSSING',
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.64,
    cornerShadowIntensity: 0.84,
    playerVisionRadiusPx: 78,
    ambientTintColor: '#818cf8',
  },
  lootPool: {
    equipmentIds: ['m450_pilum', 'rs450_radiant_projector', 'wz450_sparkstrike', 's4_whisper_blade'],
    gemIds: ['kyanite', 'rubellite', 'charoite', 'hematite'],
    equipmentDropChance: 0.65,
  },
  routes: {
    W: { targetKeyCoord: 'dng_f2_r1', routeTotal: 0 },
    N: { targetKeyCoord: 'dng_f2_r3', routeTotal: 0 },
    E: { targetKeyCoord: 'dng_f2_r4', routeTotal: 0 },
  },
  grid: [
    '######....######',
    '#,,~~~::::~~~,,#',
    '#,P,~~::::~~,P,#',
    '#,;;.o::::W.;;,#',
    '#,;;..:L::..;;,#',
    '.:::::P::P:::::.',
    '.:::::....:::::.',
    '#,;;..:L::..;;,#',
    '#,;;.s::::o.;;,#',
    '#,P,~~::::~~,P,#',
    '#,,~~~::::~~~,,#',
    '################',
  ],
};

/**
 * Canonical database definition for `roomDngF2R3` (`B2F Northern Ossuary Treasury`, id `'room_dng_f2_r3'`, coord `'dng_f2_r3'`, scope `'local'`).
 */
export const roomDngF2R3: RoomDefinition = {
  id: 'room_dng_f2_r3',
  scope: 'local',
  nodeType: 'key',
  coord: 'dng_f2_r3',
  mapId: 'map_bog_sunken_crypts',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'B2F Northern Ossuary Treasury',
  bannerTitle: 'SUNKEN CRYPT · B2F OSSUARY TREASURY',
  landmarkLabel: 'B2F SUNKEN OSSUARY RELIQUARY',
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.65,
    cornerShadowIntensity: 0.85,
    playerVisionRadiusPx: 76,
    ambientTintColor: '#818cf8',
  },
  lootPool: {
    equipmentIds: ['siegebreaker', 'm450_pilum', 'rs450_radiant_projector', 'grace_edge'],
    gemIds: ['titanite', 'demantoid', 'kyanite', 'moonstone'],
    equipmentDropChance: 0.85,
  },
  routes: {
    S: { targetKeyCoord: 'dng_f2_r2', routeTotal: 0 },
  },
  grid: [
    '################',
    '#,,,........,,,#',
    '#,P,~~~~~~~~,P,#',
    '#,~~~..W...~~~,#',
    '#,..::L::L::C.,#',
    '#,..:::V::::..,#',
    '#,..::P::P::..,#',
    '#,..::::::::..,#',
    '#,~~~o::::o~~~,#',
    '#,~~~.::::.~~~,#',
    '#,,P,.::::.,P,,#',
    '######....######',
  ],
  cache: {
    scrap: 48,
    items: [
      { itemId: 'grail_water', count: 2 },
      { itemId: 'demantoid_flask', count: 1 },
    ],
    toast: 'LOOTED B2F OSSUARY TREASURY: +48 SCRAP, 2x GRAIL WATER & DEMANTOID FLASK',
  },
};

/**
 * Canonical database definition for `roomDngF2R4` (`B2F Crypt Sentinel Arena`, id `'room_dng_f2_r4'`, coord `'dng_f2_r4'`, scope `'local'`).
 */
export const roomDngF2R4: RoomDefinition = {
  id: 'room_dng_f2_r4',
  scope: 'local',
  nodeType: 'key',
  coord: 'dng_f2_r4',
  mapId: 'map_bog_sunken_crypts',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'B2F Crypt Sentinel Boss Arena',
  bannerTitle: 'SUNKEN CRYPT · B2F CRYPT SENTINEL ARENA',
  landmarkLabel: 'B2F BOSS ARENA & ABYSSAL DESCENT WAYGATE',
  cols: 18,
  rows: 13,
  lighting: {
    safetyTier: 'abyss',
    ambientDarkness: 0.66,
    cornerShadowIntensity: 0.86,
    playerVisionRadiusPx: 82,
    ambientTintColor: '#c084fc',
  },
  enemySpawnTypes: {
    K: 'tristan_knight',
    o: 'orc_warrior',
    W: 'bog_wurm',
  },
  lootPool: {
    equipmentIds: [
      'siegebreaker',
      'm450_pilum',
      'rs450_radiant_projector',
      'wz650_prism_lance',
      'grace_edge',
    ],
    gemIds: ['kyanite', 'rubellite', 'charoite', 'titanite', 'demantoid'],
    equipmentDropChance: 0.9,
  },
  routes: {
    W: { targetKeyCoord: 'dng_f2_r2', routeTotal: 0 },
  },
  grid: [
    '##################',
    '#,,P,::::::::,P,,#',
    '#,~~~::L::L::~~~,#',
    '#,~~~::o:::::~~~,#',
    '#,..:::::::::...V#',
    '.::::::P::P::::::#',
    '.::::::::K:::Q:::#',
    '.::::::P::P::::::#',
    '#,..:::W::o::...C#',
    '#,~~~::::::::~~~,#',
    '#,~~~::L::L::~~~,#',
    '#,,P,::::::::,P,,#',
    '##################',
  ],
  cache: {
    scrap: 58,
    items: [
      { itemId: 'demantoid_flask', count: 1 },
      { itemId: 'grail_water', count: 2 },
    ],
    toast: 'LOOTED B2F SENTINEL ARENA: +58 SCRAP, 2x GRAIL WATER & DEMANTOID FLASK',
  },
};

// ─── FLOOR 3: ABYSSAL CONDUIT VAULTS (B3F) ───────────────────────────────────

/**
 * Canonical database definition for `roomDngF3R1` (`B3F Abyssal Vault Threshold`, id `'room_dng_f3_r1'`, coord `'dng_f3_r1'`, scope `'local'`).
 */
export const roomDngF3R1: RoomDefinition = {
  id: 'room_dng_f3_r1',
  scope: 'local',
  nodeType: 'key',
  coord: 'dng_f3_r1',
  mapId: 'map_bog_sunken_crypts',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'B3F Abyssal Conduit Entry',
  bannerTitle: 'SUNKEN CRYPT · B3F ABYSSAL ENTRY',
  landmarkLabel: 'B3F RETURN CONDUIT & ABYSSAL THRESHOLD',
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'abyss',
    ambientDarkness: 0.66,
    cornerShadowIntensity: 0.86,
    playerVisionRadiusPx: 78,
    ambientTintColor: '#22d3ee',
  },
  lootPool: {
    equipmentIds: [
      'wz650_prism_lance',
      'hallowed_scepter',
      'grace_edge',
      'hl220_lightburst_lance',
    ],
    gemIds: ['moonstone', 'rubellite', 'demantoid', 'kyanite'],
    equipmentDropChance: 0.7,
  },
  routes: {
    E: { targetKeyCoord: 'dng_f3_r2', routeTotal: 0 },
  },
  grid: [
    '################',
    '#,,P,~~~~~~,P,,#',
    '#,..::L::L::..,#',
    '#,..::::::::..,#',
    '#,P.::Q::::o.P,#',
    '#,..:::::::::::.',
    '#,..:::::::::::.',
    '#,P.:::::::W.P,#',
    '#,..::::::::..,#',
    '#,..::L::L::C.,#',
    '#,,P,~~~~~~,P,,#',
    '################',
  ],
  cache: {
    scrap: 42,
    items: [
      { itemId: 'demantoid_flask', count: 1 },
      { itemId: 'grail_water', count: 1 },
    ],
    toast: 'LOOTED B3F ABYSSAL THRESHOLD: +42 SCRAP, DEMANTOID FLASK & GRAIL WATER',
  },
};

/**
 * Canonical database definition for `roomDngF3R2` (`B3F Abyssal Conduit Bridge`, id `'room_dng_f3_r2'`, coord `'dng_f3_r2'`, scope `'local'`).
 */
export const roomDngF3R2: RoomDefinition = {
  id: 'room_dng_f3_r2',
  scope: 'local',
  nodeType: 'key',
  coord: 'dng_f3_r2',
  mapId: 'map_bog_sunken_crypts',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'B3F Abyssal Conduit Bridge',
  bannerTitle: 'SUNKEN CRYPT · B3F CONDUIT BRIDGE',
  landmarkLabel: 'B3F SUNKEN BRIDGE & CORROSIVE CHASM',
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'abyss',
    ambientDarkness: 0.68,
    cornerShadowIntensity: 0.88,
    playerVisionRadiusPx: 76,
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
    gemIds: ['moonstone', 'rubellite', 'demantoid', 'kyanite', 'charoite'],
    equipmentDropChance: 0.75,
  },
  routes: {
    W: { targetKeyCoord: 'dng_f3_r1', routeTotal: 0 },
    S: { targetKeyCoord: 'dng_f3_r3', routeTotal: 0 },
    E: { targetKeyCoord: 'dng_f3_r4', routeTotal: 0 },
  },
  grid: [
    '################',
    '#,,~~~~::::~~~~#',
    '#,P,~~~:L::~~~P#',
    '#,;;..o::::W.;;#',
    '#,;;..::::::.;;#',
    '.:::::P::::P:::.',
    '.:::::......:::.',
    '#,;;..::::::.;;#',
    '#,;;..W::::o.;;#',
    '#,P,~~~::::~~~P#',
    '#,,~~~~::::~~~~#',
    '######....######',
  ],
};

/**
 * Canonical database definition for `roomDngF3R3` (`B3F High Reliquary Vault`, id `'room_dng_f3_r3'`, coord `'dng_f3_r3'`, scope `'local'`).
 */
export const roomDngF3R3: RoomDefinition = {
  id: 'room_dng_f3_r3',
  scope: 'local',
  nodeType: 'key',
  coord: 'dng_f3_r3',
  mapId: 'map_bog_sunken_crypts',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'B3F High Reliquary Vault',
  bannerTitle: 'SUNKEN CRYPT · B3F HIGH RELIQUARY',
  landmarkLabel: 'B3F ABYSSAL RELIQUARY SANCTUM',
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'abyss',
    ambientDarkness: 0.68,
    cornerShadowIntensity: 0.88,
    playerVisionRadiusPx: 76,
    ambientTintColor: '#22d3ee',
  },
  lootPool: {
    equipmentIds: [
      'wz650_prism_lance',
      'hallowed_scepter',
      'grace_edge',
      'hl220_lightburst_lance',
      'siegebreaker',
    ],
    gemIds: ['moonstone', 'rubellite', 'demantoid', 'kyanite', 'titanite', 'carnelian'],
    equipmentDropChance: 0.95,
  },
  routes: {
    N: { targetKeyCoord: 'dng_f3_r2', routeTotal: 0 },
  },
  grid: [
    '######....######',
    '#,,P,.::::.,P,,#',
    '#,~~~.::::.~~~,#',
    '#,~~~o::::o~~~,#',
    '#,..::::::::..,#',
    '#,..::P::P::..,#',
    '#,..:::V::::..,#',
    '#,..::L::L::C.,#',
    '#,~~~..W...~~~,#',
    '#,P,~~~~~~~~,P,#',
    '#,,,........,,,#',
    '################',
  ],
  cache: {
    scrap: 65,
    items: [
      { itemId: 'grail_water', count: 2 },
      { itemId: 'demantoid_flask', count: 1 },
      { itemId: 'corrupted_shard', count: 1 },
    ],
    toast: 'LOOTED B3F HIGH RELIQUARY: +65 SCRAP, 2x GRAIL WATER, FLASK & CORRUPTED SHARD',
  },
};

/**
 * Canonical database definition for `roomDngF3R4` (`B3F Abyssal Core Sanctum & Loop Waygate`, id `'room_dng_f3_r4'`, coord `'dng_f3_r4'`, scope `'local'`).
 */
export const roomDngF3R4: RoomDefinition = {
  id: 'room_dng_f3_r4',
  scope: 'local',
  nodeType: 'key',
  coord: 'dng_f3_r4',
  mapId: 'map_bog_sunken_crypts',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'B3F Abyssal Core Sanctum (Final Boss & Loop Waygate)',
  bannerTitle: 'SUNKEN CRYPT · B3F ABYSSAL CORE SANCTUM',
  landmarkLabel: 'B3F FINAL BOSS ARENA & ABYSSAL LOOP WAYGATE',
  cols: 20,
  rows: 15,
  lighting: {
    safetyTier: 'abyss',
    ambientDarkness: 0.68,
    cornerShadowIntensity: 0.88,
    playerVisionRadiusPx: 86,
    ambientTintColor: '#e879f9',
  },
  enemySpawnTypes: {
    K: 'gawain_knight',
    o: 'bors_knight',
    W: 'bog_wurm',
  },
  lootPool: {
    equipmentIds: [
      'wz650_prism_lance',
      'wz200_manacore_staff',
      'hallowed_scepter',
      'grace_edge',
      'hl220_lightburst_lance',
      'siegebreaker',
    ],
    gemIds: ['moonstone', 'rubellite', 'demantoid', 'kyanite', 'titanite', 'carnelian'],
    equipmentDropChance: 1.0,
  },
  routes: {
    W: { targetKeyCoord: 'dng_f3_r2', routeTotal: 0 },
  },
  grid: [
    '####################',
    '#,,,P::::::::::P,,,#',
    '#,,..::L::::L::..,,#',
    '#,..~~~::::::~~~..,#',
    '#,~~~~~~o:::~~~~~~,#',
    '#,~~~P::::::::P~V~,#',
    '.:::~~::::::::~~:::#',
    '.:::::::K:::Q::::::#',
    '.:::~~::::::::~~:::#',
    '#,~~~P::::::::P~C~,#',
    '#,~~~~~~W:::~~~~~~,#',
    '#,..~~~::::::~~~..,#',
    '#,,..::L::::L::..,,#',
    '#,,,P,,......,,P,,,#',
    '####################',
  ],
  cache: {
    scrap: 85,
    items: [
      { itemId: 'grail_water', count: 2 },
      { itemId: 'demantoid_flask', count: 2 },
      { itemId: 'corrupted_shard', count: 1 },
    ],
    toast: 'LOOTED B3F ABYSSAL CORE SANCTUM: +85 SCRAP, 2x GRAIL WATER, 2x FLASK & SHARD',
  },
};

/**
 * List of all 12 `RoomDefinition` entries in the 3-floor Sunken Bog Crypts Looping Dungeon.
 */
export const BOG_SUNKEN_CRYPT_DUNGEON_ROOMS: readonly RoomDefinition[] = [
  roomDngF1R1,
  roomDngF1R2,
  roomDngF1R3,
  roomDngF1R4,
  roomDngF2R1,
  roomDngF2R2,
  roomDngF2R3,
  roomDngF2R4,
  roomDngF3R1,
  roomDngF3R2,
  roomDngF3R3,
  roomDngF3R4,
];
