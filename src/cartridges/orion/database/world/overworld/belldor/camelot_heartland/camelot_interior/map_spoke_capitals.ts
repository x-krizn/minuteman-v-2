/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { MapDefinition, RoomDefinition } from '../../../../../../types';

/**
 * Canonical database definition for `mapBelldorSpokeCapitals` (`Four Open Spoke Capitals & Knight Keeps`, id `'map_belldor_spoke_capitals'`, scope `'local'`) —
 * The four radial Arthurian spoke capitals connected to the Albion Round Table Concourse (`8,0`):
 * 1. North Spoke (`8,-1`): Carduel & The Green Chapel Hold — guarded by Sir Gawain (`seal_north_march`).
 * 2. West Spoke (`8,1`): Caer-Usk & The Chapel Perilous — guarded by Sir Pellinore & Questing Beast (`seal_legion`).
 * 3. Southwest Spoke (`8,2`): Tintagael & Tower of the Red Launds — guarded by Sir Gareth (`seal_tide`).
 * 4. East Spoke (`9,-1`): Joyous Gard & The Dolorous Tower — guarded by Sir Lancelot (`seal_white_tower`).
 */
export const mapBelldorSpokeCapitals: MapDefinition = {
  id: 'map_belldor_spoke_capitals',
  name: 'Four Open Spoke Capitals & Knight Keeps',
  title: 'Carduel, Caer-Usk, Tintagael & Joyous Gard (Four Sovereign Seals)',
  scope: 'local',
  areaId: 'camelot_interior',
  biomeId: 'camelot_waygate_sanctum',
  specStatus: 'LOCKED',
  docRef: 'Belldor Regional Atlas & Revision Plan §Phase 3',
  description:
    'The four open radial Spoke Capitals of Belldor and their Knight Keeps. Each Spoke Keep is a one-way, boss-gated sanctuary guarded by a Round Table Knight whose defeat yields one of the Four Sovereign Seals required to unseal the Albion Inner Citadel.',
  localRoomCoords: ['8,-1', '8,1', '8,2', '9,-1'],
  globalRoomSlots: [],
  connectedMapIds: ['map_camelot_waygate_depths'],
  zoneFeatures: [
    {
      name: 'North Spoke: Carduel & The Green Chapel Hold',
      detail: 'Sir Gawain → Seal of the North March (`seal_north_march`)',
      status: 'LOCKED',
      coord: '8,-1',
    },
    {
      name: 'West Spoke: Caer-Usk & The Chapel Perilous',
      detail: 'Sir Pellinore & Questing Beast → Seal of the Legion (`seal_legion`)',
      status: 'LOCKED',
      coord: '8,1',
    },
    {
      name: 'Southwest Spoke: Tintagael & Tower of the Red Launds',
      detail: 'Sir Gareth → Seal of the Tide (`seal_tide`)',
      status: 'LOCKED',
      coord: '8,2',
    },
    {
      name: 'East Spoke: Joyous Gard & The Dolorous Tower',
      detail: 'Sir Lancelot → Seal of the White Tower (`seal_white_tower`)',
      status: 'LOCKED',
      coord: '9,-1',
    },
  ],
};

/**
 * Canonical database definition for `room8Neg1CarduelGreenChapel` (`North Spoke: Carduel & The Green Chapel Hold`, id `'room_8_neg1_carduel_green_chapel'`, coord `"8,-1"`, scope `'local'`, safety tier `'abyss'`).
 */
export const room8Neg1CarduelGreenChapel: RoomDefinition = {
  id: 'room_8_neg1_carduel_green_chapel',
  scope: 'local',
  nodeType: 'key',
  coord: '8,-1',
  mapId: 'map_belldor_spoke_capitals',
  areaId: 'camelot_interior',
  regionId: 'region_belldor_camelot_heartland',
  biomeId: 'camelot_waygate_sanctum',
  title: 'North Spoke: Carduel & The Green Chapel Hold (Sir Gawain)',
  bannerTitle: 'NORTH SPOKE · CARDUEL & THE GREEN CHAPEL HOLD (SIR GAWAIN)',
  landmarkLabel: 'HOLLY-CROWNED VAULT & SUN-CREST ALTAR OF SIR GAWAIN',
  cols: 14,
  rows: 11,
  lighting: {
    safetyTier: 'abyss',
    ambientDarkness: 0.5,
    cornerShadowIntensity: 0.74,
    playerVisionRadiusPx: 84,
    ambientTintColor: '#22c55e',
  },
  enemySpawnTypes: {
    K: 'camelot_duelist_knight',
  },
  miniDungeonSpec: {
    miniDungeonId: 'mini_dng_carduel_gawain',
    oneWayEntry: true,
    bossGatedExit: true,
    resetOnLeaveBeforeBoss: true,
    preserveLootedCaches: true,
    bossClearFlag: 'gawain_cleared',
    relicRewardItemId: 'seal_north_march',
    entryCoord: '8,0',
    guardianLabel: 'Sir Gawain, Knight of the Sun & Warden of the Green Chapel',
  },
  routes: {
    W: { targetKeyCoord: '6,-1', routeTotal: 1 },
    S: { targetKeyCoord: '8,0', routeTotal: 1 },
    E: { targetKeyCoord: '9,-1', routeTotal: 1 },
  },
  grid: [
    '##############',
    '#..::::::::..#',
    '#..P::::::P..#',
    '#...::K:::...#',
    '###..::::..###',
    '::M:::Qo:::M::',
    '::M:::..V::M::',
    '###..::::..###',
    '#..P.#MM#.P..#',
    '#....#::#....#',
    '######..######',
  ],
  cache: {
    scrap: 75,
    items: [
      { itemId: 'seal_north_march', count: 1 },
      { itemId: 'grail_water', count: 2 },
    ],
    toast: 'RECOVERED SOVEREIGN SEAL III: SEAL OF THE NORTH MARCH (CARDUEL · SIR GAWAIN)',
  },
};

/**
 * Canonical database definition for `room81CaerUskChapelPerilous` (`West Spoke: Caer-Usk & The Chapel Perilous`, id `'room_8_1_caer_usk_chapel_perilous'`, coord `"8,1"`, scope `'local'`, safety tier `'abyss'`).
 */
export const room81CaerUskChapelPerilous: RoomDefinition = {
  id: 'room_8_1_caer_usk_chapel_perilous',
  scope: 'local',
  nodeType: 'key',
  coord: '8,1',
  mapId: 'map_belldor_spoke_capitals',
  areaId: 'camelot_interior',
  regionId: 'region_belldor_camelot_heartland',
  biomeId: 'camelot_waygate_sanctum',
  title: 'West Spoke: Caer-Usk & The Chapel Perilous (Sir Pellinore)',
  bannerTitle: 'WEST SPOKE · CAER-USK & THE CHAPEL PERILOUS (SIR PELLINORE)',
  landmarkLabel: 'AMPHITHEATER BASTION & CHAPEL PERILOUS CONDUIT',
  cols: 14,
  rows: 11,
  lighting: {
    safetyTier: 'abyss',
    ambientDarkness: 0.5,
    cornerShadowIntensity: 0.74,
    playerVisionRadiusPx: 84,
    ambientTintColor: '#38bdf8',
  },
  enemySpawnTypes: {
    K: 'camelot_siege_knight',
    W: 'bog_wurm_queen',
  },
  miniDungeonSpec: {
    miniDungeonId: 'mini_dng_caer_usk_pellinore',
    oneWayEntry: true,
    bossGatedExit: true,
    resetOnLeaveBeforeBoss: true,
    preserveLootedCaches: true,
    bossClearFlag: 'pellinore_cleared',
    relicRewardItemId: 'seal_legion',
    entryCoord: '8,0',
    guardianLabel: 'Sir Pellinore & The Questing Beast of Caer-Usk',
  },
  routes: {
    N: { targetKeyCoord: '8,0', routeTotal: 1 },
    W: { targetKeyCoord: '6,1', routeTotal: 1 },
    S: { targetKeyCoord: '8,2', routeTotal: 1 },
  },
  grid: [
    '######..######',
    '#....#::#....#',
    '#..P.#MM#.P..#',
    '#...::K:::...#',
    '###..:W::....#',
    '::M:::Qo:::::#',
    '::M:::..V::::#',
    '###..::::....#',
    '#..P.::::.P..#',
    '#....::::....#',
    '######..######',
  ],
  cache: {
    scrap: 75,
    items: [
      { itemId: 'seal_legion', count: 1 },
      { itemId: 'demantoid_flask', count: 2 },
    ],
    toast: 'RECOVERED SOVEREIGN SEAL I: SEAL OF THE LEGION (CAER-USK · SIR PELLINORE)',
  },
};

/**
 * Canonical database definition for `room82TintagaelRedLaunds` (`Southwest Spoke: Tintagael & Tower of the Red Launds`, id `'room_8_2_tintagael_red_launds'`, coord `"8,2"`, scope `'local'`, safety tier `'abyss'`).
 */
export const room82TintagaelRedLaunds: RoomDefinition = {
  id: 'room_8_2_tintagael_red_launds',
  scope: 'local',
  nodeType: 'key',
  coord: '8,2',
  mapId: 'map_belldor_spoke_capitals',
  areaId: 'camelot_interior',
  regionId: 'region_belldor_camelot_heartland',
  biomeId: 'camelot_waygate_sanctum',
  title: 'Southwest Spoke: Tintagael & Tower of the Red Launds (Sir Gareth)',
  bannerTitle: 'SOUTHWEST SPOKE · TINTAGAEL & TOWER OF THE RED LAUNDS (SIR GARETH)',
  landmarkLabel: 'SEA-CLIFF CAUSEWAY & CRIMSON LANTERN KEEP',
  cols: 14,
  rows: 11,
  lighting: {
    safetyTier: 'abyss',
    ambientDarkness: 0.52,
    cornerShadowIntensity: 0.76,
    playerVisionRadiusPx: 84,
    ambientTintColor: '#fb7185',
  },
  enemySpawnTypes: {
    K: 'camelot_duelist_knight',
  },
  miniDungeonSpec: {
    miniDungeonId: 'mini_dng_tintagael_gareth',
    oneWayEntry: true,
    bossGatedExit: true,
    resetOnLeaveBeforeBoss: true,
    preserveLootedCaches: true,
    bossClearFlag: 'gareth_cleared',
    relicRewardItemId: 'seal_tide',
    entryCoord: '8,1',
    guardianLabel: 'Sir Gareth, Warden of Tintagael & the Red Launds',
  },
  routes: {
    N: { targetKeyCoord: '8,1', routeTotal: 1 },
  },
  grid: [
    '######..######',
    '#~~~~#::#~~~~#',
    '#~~P.#MM#.P~~#',
    '#....::::....#',
    '#...::K:::...#',
    '#....:Qo:....#',
    '#....:::V....#',
    '#..P.::::.P..#',
    '#...::::::...#',
    '#~~~......~~~#',
    '##############',
  ],
  cache: {
    scrap: 80,
    items: [
      { itemId: 'seal_tide', count: 1 },
      { itemId: 'grail_water', count: 2 },
    ],
    toast: 'RECOVERED SOVEREIGN SEAL II: SEAL OF THE TIDE (TINTAGAEL · SIR GARETH)',
  },
};

/**
 * Canonical database definition for `room9Neg1JoyousGardDolorousTower` (`East Spoke: Joyous Gard & The Dolorous Tower`, id `'room_9_neg1_joyous_gard_dolorous_tower'`, coord `"9,-1"`, scope `'local'`, safety tier `'abyss'`).
 */
export const room9Neg1JoyousGardDolorousTower: RoomDefinition = {
  id: 'room_9_neg1_joyous_gard_dolorous_tower',
  scope: 'local',
  nodeType: 'key',
  coord: '9,-1',
  mapId: 'map_belldor_spoke_capitals',
  areaId: 'camelot_interior',
  regionId: 'region_belldor_camelot_heartland',
  biomeId: 'camelot_waygate_sanctum',
  title: 'East Spoke: Joyous Gard & The Dolorous Tower (Sir Lancelot)',
  bannerTitle: 'EAST SPOKE · JOYOUS GARD & THE DOLOROUS TOWER (SIR LANCELOT)',
  landmarkLabel: 'WHITE CITADEL COURTYARD & DOLOROUS SPIRE CONDUIT',
  cols: 14,
  rows: 11,
  lighting: {
    safetyTier: 'abyss',
    ambientDarkness: 0.5,
    cornerShadowIntensity: 0.74,
    playerVisionRadiusPx: 84,
    ambientTintColor: '#e2e8f0',
  },
  enemySpawnTypes: {
    K: 'camelot_duelist_knight',
  },
  miniDungeonSpec: {
    miniDungeonId: 'mini_dng_joyous_gard_lancelot',
    oneWayEntry: true,
    bossGatedExit: true,
    resetOnLeaveBeforeBoss: true,
    preserveLootedCaches: true,
    bossClearFlag: 'lancelot_cleared',
    relicRewardItemId: 'seal_white_tower',
    entryCoord: '8,-1',
    guardianLabel: 'Sir Lancelot du Lac, Champion of Joyous Gard',
  },
  routes: {
    W: { targetKeyCoord: '8,-1', routeTotal: 1 },
    S: { targetKeyCoord: '9,0', routeTotal: 1 },
  },
  grid: [
    '##############',
    '#..::::::::..#',
    '#..P::::::P..#',
    '#...::K:::...#',
    '###..::::....#',
    '::M:::Qo:::::#',
    '::M:::..V::::#',
    '###..::::....#',
    '#..P.::::.P..#',
    '#....::::....#',
    '######..######',
  ],
  cache: {
    scrap: 90,
    items: [
      { itemId: 'seal_white_tower', count: 1 },
      { itemId: 'grail_water', count: 2 },
    ],
    toast: 'RECOVERED SOVEREIGN SEAL IV: SEAL OF THE WHITE TOWER (JOYOUS GARD · SIR LANCELOT)',
  },
};
