/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { MapDefinition, RoomDefinition } from '../../../../../../types';

/**
 * Canonical database definition for `mapCamelotWaygateDepths` (`Deep Dungeon & Camelot Interior Waygate`, id `'map_camelot_waygate_depths'`, scope `'local'`) —
 * Deep Dungeon (`OD-BT-01`) and Camelot Interior Waygate threshold. Currently `UNDEFINED` in zone docs and sealed in-game.
 */
export const mapCamelotWaygateDepths: MapDefinition = {
  id: 'map_camelot_waygate_depths',
  name: 'Albion Outer Wards & Inner Citadel',
  title: 'Albion Hub: Causeway Gate, Artisan Bailey, Tournament Lists, Round Table & Inner Citadel',
  scope: 'local',
  areaId: 'camelot_interior',
  biomeId: 'camelot_waygate_sanctum',
  specStatus: 'LOCKED',
  docRef: 'Belldor Regional Atlas & Revision Plan §Phase 3 · worlds.md §1',
  description:
    'The Albion Outer Wards (Causeway Gate 6,0; Artisan Bailey & Cyclopean Dwarf Forge 6,-1; Tournament Lists 6,1; Round Table Concourse & Colossal Waygate 8,0) and the 4-Seal-Gated Albion Inner Citadel (Castle of Maidens 9,0 guarded by Sir Galahad; High Keep of Pendragon 10,0 guarded by King Arthur).',
  localRoomCoords: ['6,0', '6,-1', '6,1', '8,0', '9,0', '10,0'],
  globalRoomSlots: [
    {
      coord: '6,-2',
      globalRoomId: 'global_aether_conduit_hall',
      biomeId: 'camelot_waygate_sanctum',
      title: 'Northern Tuning Vault',
      bannerTitle: 'ALBION OUTER WARDS · NORTHERN TUNING VAULT',
    },
  ],
  connectedMapIds: [
    'map_border_town_cathedral',
    'map_belldor_spoke_capitals',
    'map_tyrranus_gatehead',
    'global_aether_drift_bridge_map',
  ],
  zoneFeatures: [
    {
      name: 'Albion Causeway Gate & Waystation Hearth',
      detail: 'Entry from Border Town Cathedral (`5,0`)',
      status: 'LOCKED',
      coord: '6,0',
    },
    {
      name: 'The Artisan Bailey & Cyclopean Dwarf Forge',
      detail: 'Mastercraft Frame & Weapon Reforging Sanctuary',
      status: 'LOCKED',
      coord: '6,-1',
    },
    {
      name: 'The Tournament Lists',
      detail: 'Combat Arena & Repeatable Knight Trials',
      status: 'LOCKED',
      coord: '6,1',
    },
    {
      name: 'The Round Table Concourse & Colossal Waygate',
      detail: 'Central Radial Hub to 4 Spoke Capitals & Inner Citadel',
      status: 'LOCKED',
      coord: '8,0',
    },
    {
      name: 'Albion Inner Citadel: Castle of Maidens',
      detail: 'Sir Galahad Sentinel Gate (Requires 4 Sovereign Seals)',
      status: 'LOCKED',
      coord: '9,0',
    },
    {
      name: 'Albion Inner Citadel: High Keep of Pendragon',
      detail: 'King Arthur Throne Sanctum (Belldor World Boss)',
      status: 'LOCKED',
      coord: '10,0',
    },
  ],
};

/**
 * Canonical database definition for `room60WaygateSanctum` (`Albion Causeway Gate & Waystation Hearth`, id `'room_6_0_waygate_sanctum'`, coord `"6,0"`, scope `'local'`, safety tier `'sanctuary'`).
 */
export const room60WaygateSanctum: RoomDefinition = {
  id: 'room_6_0_waygate_sanctum',
  scope: 'local',
  nodeType: 'key',
  coord: '6,0',
  mapId: 'map_camelot_waygate_depths',
  areaId: 'camelot_interior',
  regionId: 'region_belldor_camelot_heartland',
  biomeId: 'camelot_waygate_sanctum',
  title: 'Albion Causeway Gate & Waystation Hearth',
  bannerTitle: 'ALBION OUTER WARDS · CAUSEWAY GATE & WAYSTATION HEARTH',
  landmarkLabel: 'ALBION CAUSEWAY ARCH & CENTRAL WAYSTATION HEARTH',
  cols: 12,
  rows: 10,
  lighting: {
    safetyTier: 'sanctuary',
    ambientDarkness: 0.38,
    cornerShadowIntensity: 0.62,
    playerVisionRadiusPx: 92,
    ambientTintColor: '#38bdf8',
  },
  routes: {
    W: { targetKeyCoord: '5,0', routeTotal: 1 },
    N: { targetKeyCoord: '6,-1', routeTotal: 1 },
    S: { targetKeyCoord: '6,1', routeTotal: 1 },
    E: { targetKeyCoord: '8,0', routeTotal: 1 },
  },
  grid: [
    '#####..#####',
    '#..A::::C..#',
    '#..P::::P..#',
    '#...::::...#',
    ':::::Q::::::',
    ':::::o::::::',
    '#...::::...#',
    '#..P::::P..#',
    '#...::::...#',
    '#####..#####',
  ],
  cache: {
    scrap: 50,
    items: [
      { itemId: 'grail_water', count: 2 },
      { itemId: 'corrupted_shard', count: 2 },
    ],
    toast: 'LOOTED ALBION CAUSEWAY VAULT: +50 SCRAP, 2x GRAIL WATER & 2x SHARDS',
  },
};

/**
 * Canonical database definition for `room6Neg1ArtisanBailey` (`The Artisan Bailey & Cyclopean Dwarf Forge`, id `'room_6_neg1_artisan_bailey'`, coord `"6,-1"`, scope `'local'`, safety tier `'sanctuary'`).
 */
export const room6Neg1ArtisanBailey: RoomDefinition = {
  id: 'room_6_neg1_artisan_bailey',
  scope: 'local',
  nodeType: 'key',
  coord: '6,-1',
  mapId: 'map_camelot_waygate_depths',
  areaId: 'camelot_interior',
  regionId: 'region_belldor_camelot_heartland',
  biomeId: 'camelot_waygate_sanctum',
  title: 'The Artisan Bailey & Cyclopean Dwarf Forge',
  bannerTitle: 'ALBION OUTER WARDS · ARTISAN BAILEY & CYCLOPEAN DWARF FORGE',
  landmarkLabel: 'CYCLOPEAN ANVIL-HEARTH & RELIC REFORGING FOUNDRY',
  cols: 12,
  rows: 10,
  lighting: {
    safetyTier: 'sanctuary',
    ambientDarkness: 0.36,
    cornerShadowIntensity: 0.58,
    playerVisionRadiusPx: 94,
    ambientTintColor: '#f59e0b',
  },
  routes: {
    S: { targetKeyCoord: '6,0', routeTotal: 1 },
    E: { targetKeyCoord: '8,-1', routeTotal: 1 },
  },
  grid: [
    '############',
    '#..V::::C..#',
    '#..P::::P..#',
    '#..N::::N..#',
    '#...AoA....:',
    '#...:::....:',
    '#..P::::P..#',
    '#...::::...#',
    '#...::::...#',
    '#####..#####',
  ],
  cache: {
    scrap: 65,
    items: [
      { itemId: 'corrupted_shard', count: 3 },
      { itemId: 'demantoid_flask', count: 2 },
    ],
    toast: 'LOOTED CYCLOPEAN DWARF FORGE CACHE: +65 SCRAP, 3x SHARDS & 2x DEMANTOID FLASKS',
  },
};

/**
 * Canonical database definition for `room61TournamentLists` (`The Tournament Lists`, id `'room_6_1_tournament_lists'`, coord `"6,1"`, scope `'local'`, safety tier `'hazard'`).
 */
export const room61TournamentLists: RoomDefinition = {
  id: 'room_6_1_tournament_lists',
  scope: 'local',
  nodeType: 'key',
  coord: '6,1',
  mapId: 'map_camelot_waygate_depths',
  areaId: 'camelot_interior',
  regionId: 'region_belldor_camelot_heartland',
  biomeId: 'camelot_waygate_sanctum',
  title: 'The Tournament Lists',
  bannerTitle: 'ALBION OUTER WARDS · THE TOURNAMENT LISTS',
  landmarkLabel: 'ROYAL TILT-YARD & KNIGHT TRIAL PAVILION',
  cols: 14,
  rows: 10,
  lighting: {
    safetyTier: 'hazard',
    ambientDarkness: 0.44,
    cornerShadowIntensity: 0.66,
    playerVisionRadiusPx: 88,
    ambientTintColor: '#38bdf8',
  },
  enemySpawnTypes: {
    K: ['percival_knight', 'tristan_knight'],
  },
  routes: {
    N: { targetKeyCoord: '6,0', routeTotal: 1 },
    E: { targetKeyCoord: '8,1', routeTotal: 1 },
  },
  grid: [
    '######..######',
    '#....::::....#',
    '#..P.::::.P..#',
    '#..:..K...:..#',
    '#..::::::::...:',
    '#..::::::::...:',
    '#..:...K..:..#',
    '#..P.::::.P..#',
    '#....V::C....#',
    '##############',
  ],
  cache: {
    scrap: 55,
    items: [{ itemId: 'grail_water', count: 2 }],
    toast: 'LOOTED TOURNAMENT PAVILION CHEST: +55 SCRAP & 2x GRAIL WATER',
  },
};

/**
 * Canonical database definition for `room80RoundTableConcourse` (`The Round Table Concourse & Colossal Waygate`, id `'room_8_0_round_table_concourse'`, coord `"8,0"`, scope `'local'`, safety tier `'sanctuary'`).
 */
export const room80RoundTableConcourse: RoomDefinition = {
  id: 'room_8_0_round_table_concourse',
  scope: 'local',
  nodeType: 'key',
  coord: '8,0',
  mapId: 'map_camelot_waygate_depths',
  areaId: 'camelot_interior',
  regionId: 'region_belldor_camelot_heartland',
  biomeId: 'camelot_waygate_sanctum',
  title: 'The Round Table Concourse & Colossal Waygate',
  bannerTitle: 'ALBION HUB · ROUND TABLE CONCOURSE & FOUR-SPOKE NEXUS',
  landmarkLabel: 'RING OF TWELVE THRONE PLINTHS & FOUR-SEAL CITADEL GATE',
  cols: 14,
  rows: 12,
  lighting: {
    safetyTier: 'sanctuary',
    ambientDarkness: 0.36,
    cornerShadowIntensity: 0.6,
    playerVisionRadiusPx: 96,
    ambientTintColor: '#38bdf8',
  },
  routes: {
    W: { targetKeyCoord: '6,0', routeTotal: 1 },
    N: { targetKeyCoord: '8,-1', routeTotal: 1 },
    S: { targetKeyCoord: '8,1', routeTotal: 1 },
    E: { targetKeyCoord: '9,0', routeTotal: 1 },
  },
  grid: [
    '######..######',
    '#....::::....#',
    '#..P.::::.P..#',
    '#...::::::...#',
    '#..P::Qo::P..#',
    '::::::AC::::G.',
    '::::::..::::G.',
    '#..P::::::P..#',
    '#...::::::...#',
    '#..P.::::.P..#',
    '#....::::....#',
    '######..######',
  ],
  cache: {
    scrap: 70,
    items: [
      { itemId: 'grail_water', count: 2 },
      { itemId: 'corrupted_shard', count: 2 },
    ],
    toast: 'LOOTED ROUND TABLE RELIQUARY: +70 SCRAP, 2x GRAIL WATER & 2x SHARDS',
  },
};

/**
 * Canonical database definition for `room90CastleOfMaidens` (`Albion Inner Citadel: Castle of Maidens`, id `'room_9_0_castle_of_maidens'`, coord `"9,0"`, scope `'local'`, safety tier `'abyss'`).
 */
export const room90CastleOfMaidens: RoomDefinition = {
  id: 'room_9_0_castle_of_maidens',
  scope: 'local',
  nodeType: 'key',
  coord: '9,0',
  mapId: 'map_camelot_waygate_depths',
  areaId: 'camelot_interior',
  regionId: 'region_belldor_camelot_heartland',
  biomeId: 'camelot_waygate_sanctum',
  title: 'Albion Inner Citadel: Castle of Maidens (Sir Galahad)',
  bannerTitle: 'ALBION INNER CITADEL · CASTLE OF MAIDENS (SIR GALAHAD)',
  landmarkLabel: 'GRAIL BALUSTRADE & FOUR-SEAL CITADEL ANTECHAMBER',
  cols: 14,
  rows: 11,
  lighting: {
    safetyTier: 'abyss',
    ambientDarkness: 0.48,
    cornerShadowIntensity: 0.72,
    playerVisionRadiusPx: 86,
    ambientTintColor: '#f59e0b',
  },
  enemySpawnTypes: {
    K: ['percival_knight'],
  },
  miniDungeonSpec: {
    miniDungeonId: 'mini_dng_castle_of_maidens_galahad',
    oneWayEntry: true,
    bossGatedExit: true,
    resetOnLeaveBeforeBoss: true,
    preserveLootedCaches: true,
    bossClearFlag: 'galahad_cleared',
    entryCoord: '8,0',
    guardianLabel: 'Sir Galahad, The Pure Sentinel of the Castle of Maidens',
  },
  routes: {
    W: { targetKeyCoord: '8,0', routeTotal: 1 },
    N: { targetKeyCoord: '9,-1', routeTotal: 1 },
    E: { targetKeyCoord: '10,0', routeTotal: 1 },
  },
  grid: [
    '######..######',
    '#....::::....#',
    '#..P.::::.P..#',
    '#...::::::...#',
    '#....:K::....#',
    '::::::..::::::',
    '::::::..::::::',
    '#....::::....#',
    '#..P.:VC:.P..#',
    '#............#',
    '##############',
  ],
  cache: {
    scrap: 85,
    items: [
      { itemId: 'grail_water', count: 3 },
      { itemId: 'corrupted_shard', count: 2 },
    ],
    toast: 'LOOTED CASTLE OF MAIDENS SANCTUARY: +85 SCRAP, 3x GRAIL WATER & 2x SHARDS',
  },
};

/**
 * Canonical database definition for `room100HighKeepPendragon` (`Albion Inner Citadel: The High Keep of Pendragon`, id `'room_10_0_high_keep_pendragon'`, coord `"10,0"`, scope `'local'`, safety tier `'abyss'`).
 */
export const room100HighKeepPendragon: RoomDefinition = {
  id: 'room_10_0_high_keep_pendragon',
  scope: 'local',
  nodeType: 'key',
  coord: '10,0',
  mapId: 'map_camelot_waygate_depths',
  areaId: 'camelot_interior',
  regionId: 'region_belldor_camelot_heartland',
  biomeId: 'camelot_waygate_sanctum',
  title: 'Albion Inner Citadel: The High Keep of Pendragon (King Arthur)',
  bannerTitle: 'THE HIGH KEEP OF PENDRAGON · SOVEREIGN OF THE BROKEN CROWN',
  landmarkLabel: 'THRONE OF ALBION & SHATTERED EXCALIBUR DAIS',
  cols: 16,
  rows: 12,
  lighting: {
    safetyTier: 'abyss',
    ambientDarkness: 0.54,
    cornerShadowIntensity: 0.78,
    playerVisionRadiusPx: 84,
    ambientTintColor: '#f59e0b',
  },
  enemySpawnTypes: {
    K: ['bors_knight', 'tristan_knight'],
  },
  miniDungeonSpec: {
    miniDungeonId: 'mini_dng_high_keep_pendragon_arthur',
    oneWayEntry: true,
    bossGatedExit: true,
    resetOnLeaveBeforeBoss: true,
    preserveLootedCaches: true,
    bossClearFlag: 'arthur_defeated',
    entryCoord: '9,0',
    guardianLabel: 'King Arthur, Sovereign of the Broken Crown',
  },
  routes: {
    W: { targetKeyCoord: '9,0', routeTotal: 1 },
  },
  grid: [
    '################',
    '#...::::::::...#',
    '#..P::V::C::P..#',
    '#...::::::::...#',
    '#....::K:::....#',
    ':::::::..Q:::::#',
    ':::::::..o:::::#',
    '#....:::K::....#',
    '#...::::::::...#',
    '#..P::::::::P..#',
    '#...::::::::...#',
    '################',
  ],
  cache: {
    scrap: 120,
    items: [
      { itemId: 'grail_water', count: 3 },
      { itemId: 'corrupted_shard', count: 4 },
    ],
    toast: 'LOOTED PENDRAGON THRONE VAULT: +120 SCRAP, 3x GRAIL WATER & 4x SHARDS',
  },
};
