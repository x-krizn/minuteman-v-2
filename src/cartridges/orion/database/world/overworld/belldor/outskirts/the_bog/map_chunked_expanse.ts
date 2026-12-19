/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { MapDefinition, RoomDefinition, SetPathCorridorSpec } from '../../../../../../types';

const INITIAL_EXPANSE_ROW = '#'.repeat(620);
const INITIAL_EXPANSE_GRID: string[] = Array.from({ length: 450 }, () => INITIAL_EXPANSE_ROW);

function hSpan(
  startCx: number,
  endCx: number,
  topCy: number,
  title: string,
  opts?: { walled?: boolean; corrosive?: boolean }
): SetPathCorridorSpec[] {
  const out: SetPathCorridorSpec[] = [];
  for (let cx = startCx; cx <= endCx; cx++) {
    out.push({
      cx,
      cy: topCy,
      title: `${title} (North)`,
      orientation: 'H',
      ...(opts?.walled ? { walledSides: ['N'] } : {}),
      ...(opts?.corrosive ? { isCorrosiveChannel: true } : {}),
    });
    out.push({
      cx,
      cy: topCy + 1,
      title: `${title} (South)`,
      orientation: 'H',
      ...(opts?.walled ? { walledSides: ['S'] } : {}),
      ...(opts?.corrosive ? { isCorrosiveChannel: true } : {}),
    });
  }
  return out;
}

function vSpan(
  leftCx: number,
  startCy: number,
  endCy: number,
  title: string,
  opts?: { walled?: boolean; corrosive?: boolean }
): SetPathCorridorSpec[] {
  const out: SetPathCorridorSpec[] = [];
  for (let cy = startCy; cy <= endCy; cy++) {
    out.push({
      cx: leftCx,
      cy,
      title: `${title} (West)`,
      orientation: 'V',
      ...(opts?.walled ? { walledSides: ['W'] } : {}),
      ...(opts?.corrosive ? { isCorrosiveChannel: true } : {}),
    });
    out.push({
      cx: leftCx + 1,
      cy,
      title: `${title} (East)`,
      orientation: 'V',
      ...(opts?.walled ? { walledSides: ['E'] } : {}),
      ...(opts?.corrosive ? { isCorrosiveChannel: true } : {}),
    });
  }
  return out;
}

/**
 * Canonical database definition for `mapBogChunkedExpanse` (`Unified Bog Grid (62x50 Seamless Room-Node & Fog Sector)`, id `'map_bog_chunked_expanse'`, scope `'local'`) —
 * Unified `620 x 450` tile (`62 x 50` screen chunks, `9920 x 7200` `px`) seamless Bog sector where all authored M00 The Bog `RoomDefinition` nodes, refined 4-room approach paths, and 6-room mini-dungeons with large `3x3` boss arenas are placed directly onto the grid and surrounded by dynamic off-path Aether Fog wilds.
 */
export const mapBogChunkedExpanse: MapDefinition = {
  id: 'map_bog_chunked_expanse',
  name: 'Unified Bog Grid (62x50 Seamless Room-Node & Fog Sector)',
  title: 'M00 The Bog · Expanded Seamless Room-Node & Off-Path Fog Grid',
  scope: 'local',
  areaId: 'm00_the_bog',
  biomeId: 'belldor_bog',
  specStatus: 'LOCKED',
  docRef: 'bog-v2.md',
  description:
    'Unified 620x450 tile (62x50 screen chunks, 9,920x7,200 px) seamless Bog sector featuring an expanded dry Starting Clearing (-3,0), refined 4-room approach paths to all four campaign mini-dungeons, 6-room walled mini-dungeon complexes with large 3x3 boss arenas, and vast off-path Aether Fog wilds.',
  localRoomCoords: ['-3,-1'],
  globalRoomSlots: [],
  connectedMapIds: [
    'map_bog_drop_zone',
    'map_deep_bog_maze',
    'map_bog_sunken_crypts',
    'map_border_town_market',
  ],
  corridorChunks: [
    // ─── CENTRAL HUB & NORTH-SOUTH BOG SPINE ─────────────────────────────────
    // Dropsite [-3,0 at 27..29, 26..28] North -> Bog Campfire [0,0 at 28..29, 22..23]
    ...vSpan(28, 24, 25, 'Dry Stone Causeway to Bog Campfire'),
    // Bog Campfire [0,0] North -> Bog Path Lantern [0,-2 at 28..29, 19..20] -> Overgrown Ruin [0,-1 at 28..29, 16..17] -> Bedivere's Camp [1,-1 at 28..29, 11..12] -> Northern Reed Hollow [2,-1 at 28..29, 7..8]
    ...vSpan(28, 21, 21, 'Lantern Path Walk'),
    ...vSpan(28, 18, 18, 'Monastic Ruin Steps'),
    ...vSpan(28, 13, 15, "North Bog Causeway to Bedivere's Camp"),
    ...vSpan(28, 9, 10, 'Northern Reed Hollow Trail'),
    // Dropsite [-3,0 at 27..29, 26..28] South -> South Bog Path [3,2 at 27..28, 30..31] -> Border Town North Approach [3,0 at 27..28, 33..34]
    ...vSpan(27, 29, 29, 'South Bog Waymarker Causeway'),
    ...vSpan(27, 32, 32, 'Border Town North Approach Road'),
    // South Bog Path [3,2] lateral flanks: West [0,1 at 24..25, 30..31] & East [1,1 at 30..31, 30..31]
    ...hSpan(26, 26, 30, 'Southern Mud Causeway Span'),
    ...hSpan(29, 29, 30, 'Submerged Causeway Span'),
    // Dropsite [-3,0] West -> Flooded Cathedral Courtyard [2,2 at 22..23, 26..27] (gateway West into Cathedral 5,0)
    ...hSpan(24, 26, 26, 'Cathedral Courtyard Causeway', { corrosive: true }),
    // Bog Campfire [0,0] West -> Fen Watch-Bridge [3,-2 at 22..23, 22..23] -> South into Cathedral Courtyard [2,2]
    ...hSpan(24, 27, 22, 'Fen Watch-Bridge Perimeter Span'),
    ...vSpan(22, 24, 25, 'NW Cathedral Courtyard Approach'),

    // ─── NODE (b) EAST RAVINE: EAST OF DROPSITE [-3,0] -> 6-ROOM DUNGEON + 3x3 BOSS [1,0] ─
    ...hSpan(30, 31, 26, 'Eastern Ravine Approach I'),
    ...hSpan(34, 34, 26, 'Eastern Ravine Approach II'),
    ...hSpan(37, 37, 26, 'Eastern Ravine Approach III'),
    ...hSpan(40, 40, 26, 'Eastern Ravine Approach IV'),
    // Walled Mini-Dungeon Entrance & Interior Corridors
    ...hSpan(43, 43, 26, 'Orc Ravine Vestibule Approach', { walled: true }),
    ...hSpan(46, 46, 26, 'Palisade Stockade Passage', { walled: true }),
    ...vSpan(44, 28, 28, 'Forager Kennel Descent', { walled: true }),
    ...vSpan(47, 28, 28, 'Garrison Pit Descent', { walled: true }),
    ...hSpan(46, 46, 29, 'War-Drum Crossing Passage', { walled: true }),
    ...vSpan(44, 31, 31, 'Supply Dugout Descent', { walled: true }),
    ...vSpan(47, 31, 31, 'Blood-Bridge Descent', { walled: true }),
    ...hSpan(46, 46, 32, 'Southern Flank Trench', { walled: true }),
    // Garrison Pit [bog_orc_d4 at 47..48, 29..30] -> Boss Arena [1,0 at 50..52, 28..30]
    ...hSpan(49, 49, 29, 'East Ravine Boss Arena Gate', { walled: true }),
    // Boss Arena [1,0] East -> Corrosive Marsh Trail [2,0 at 54..55, 28..29] -> Northern Bog Hollow [3,-1 at 54..55, 31..32]
    ...hSpan(53, 53, 28, 'Corrosive Marsh Basin Span'),
    ...vSpan(54, 30, 30, 'Outer Mist Fen Crossing'),

    // ─── NODE (c) SUNKEN RELIQUARY: EAST OF BEDIVERE'S CAMP [1,-1] -> 6-ROOM DUNGEON + 3x3 BOSS [-1,2] ─
    ...hSpan(30, 31, 11, 'Sunken Reliquary Trail I'),
    ...hSpan(34, 36, 11, 'Sunken Reliquary Trail II'),
    ...hSpan(39, 41, 11, 'Sunken Root Approach III'),
    ...hSpan(44, 47, 11, 'Reliquary Arch Approach IV'),
    // Walled Mini-Dungeon Entrance & Interior Corridors
    ...vSpan(48, 13, 13, 'Reliquary Gatehouse Descent', { walled: true }),
    ...hSpan(47, 47, 14, 'Reliquary West Vault Passage', { walled: true }),
    ...hSpan(44, 44, 14, 'Choir Gallery Passage', { walled: true }),
    ...vSpan(48, 16, 16, 'Ossuary Hall Descent', { walled: true }),
    ...vSpan(45, 16, 16, 'Culvert Antechamber Descent', { walled: true }),
    ...vSpan(42, 16, 16, 'Reliquary Crypt Descent', { walled: true }),
    ...hSpan(44, 44, 17, 'Crypt-to-Culvert Passage', { walled: true }),
    ...hSpan(47, 47, 17, 'Ossuary-to-Culvert Passage', { walled: true }),
    // Culvert Antechamber [bog_perc_d6 at 45..46, 17..18] -> Boss Arena [-1,2 at 45..47, 20..22]
    ...vSpan(45, 19, 19, 'Sunken Reliquary Boss Culvert', { walled: true }),

    // ─── NODE (d) DROWNED CHAPEL: WEST OF NORTH SPINE [0,-1] -> 6-ROOM DUNGEON + 3x3 BOSS [1,2] ─
    ...hSpan(25, 27, 16, 'Cloister Road Approach I'),
    ...hSpan(20, 22, 16, 'Gargoyle Causeway Approach II'),
    ...hSpan(14, 17, 16, 'Pilgrim Steps Approach III'),
    ...hSpan(8, 11, 16, 'Narthex Threshold Approach IV'),
    // Walled Mini-Dungeon Entrance & Interior Corridors
    ...vSpan(6, 18, 18, 'Drowned Chapel Vestibule Steps', { walled: true }),
    ...hSpan(8, 8, 19, 'Flooded Nave Passage', { walled: true }),
    ...hSpan(11, 11, 19, 'Sacristy Vault Passage', { walled: true }),
    ...vSpan(6, 21, 21, 'Baptistery Descent', { walled: true }),
    ...vSpan(9, 21, 21, 'Chancel Crossing Descent', { walled: true }),
    ...vSpan(12, 21, 21, 'Choir-Stall Descent', { walled: true }),
    ...hSpan(8, 8, 22, 'Baptistery-to-Chancel Passage', { walled: true }),
    ...hSpan(11, 11, 22, 'Chancel-to-Choir Passage', { walled: true }),
    // Choir-Stall Hall [bog_tris_d6 at 12..13, 22..23] -> Boss Arena [1,2 at 15..17, 21..23]
    ...hSpan(14, 14, 22, 'Sir Tristan Sanctum Gate', { walled: true }),

    // ─── NODE (e) SUNKEN WATCHTOWER: NW OF BEDIVERE'S CAMP [1,-1] -> 6-ROOM DUNGEON + 3x3 BOSS [2,-2] ─
    ...hSpan(25, 27, 11, 'Mist-Fen Watchtower Trail I'),
    ...hSpan(19, 22, 11, 'Signal-Cairn Watchtower Trail II'),
    ...hSpan(10, 16, 11, 'Garrison Causeway Trail III'),
    ...vSpan(8, 8, 10, 'Outer Rampart Trail IV'),
    // Walled Mini-Dungeon Entrance & Interior Corridors
    ...hSpan(10, 10, 6, 'Watchtower Gatehouse Approach', { walled: true }),
    ...hSpan(13, 13, 6, 'Armory Barracks Passage', { walled: true }),
    ...hSpan(16, 16, 6, 'Munitions Vault Passage', { walled: true }),
    ...vSpan(11, 5, 5, 'Battlement Walk Ascent', { walled: true }),
    ...vSpan(14, 5, 5, 'War Hall Ascent', { walled: true }),
    ...vSpan(17, 5, 5, 'Command Antechamber Ascent', { walled: true }),
    ...hSpan(13, 13, 3, 'Battlement-to-War-Hall Passage', { walled: true }),
    ...hSpan(16, 16, 3, 'War-Hall-to-Command Passage', { walled: true }),
    // Command Antechamber [bog_bors_d6 at 17..18, 3..4] -> Boss Arena [2,-2 at 20..22, 3..5]
    ...hSpan(19, 19, 3, 'Sir Bors Keep Gate', { walled: true }),
  ],
  zoneFeatures: [
    { name: 'Dropsite (-3,0 · 3x3 Central Bog Hub)', status: 'LOCKED', coord: '-3,-1' },
    { name: 'Bog Campfire (0,0 · Direct North · 2nd Rest Spawns Poe)', status: 'LOCKED', coord: '-3,-1' },
    { name: 'East Ravine Orc Outpost (East of Dropsite · Boss Arena 1,0 · Unseals Albion Prison)', status: 'LOCKED', coord: '-3,-1' },
    { name: "Bedivere's Camp (1,-1 · North Spine between Watchtower & Reliquary)", status: 'LOCKED', coord: '-3,-1' },
    { name: 'South Bog Path -> Border Town North Gate (3,2 -> 3,0 -> 4,0)', status: 'LOCKED', coord: '-3,-1' },
    { name: 'Flooded Cathedral Courtyard (2,2 · West of Dropsite -> Cathedral 5,0)', status: 'LOCKED', coord: '-3,-1' },
    { name: 'Sunken Reliquary (East of Bedivere Camp · Boss Arena -1,2 · Sir Percival)', status: 'LOCKED', coord: '-3,-1' },
    { name: 'Drowned Chapel (West of North Spine · Boss Arena 1,2 · Sir Tristan)', status: 'LOCKED', coord: '-3,-1' },
    { name: 'Sunken Watchtower (NW of Bedivere Camp · Boss Arena 2,-2 · Sir Bors)', status: 'LOCKED', coord: '-3,-1' },
  ],
};

/**
 * Canonical database definition for `roomSunkenBogExpanse` (`M00 The Bog (Unified Grid)`, id `'room_neg3_neg1_sunken_bog_expanse'`, coord `"-3,-1"`, scope `'local'`, safety tier `'trail'`).
 */
export const roomSunkenBogExpanse: RoomDefinition = {
  id: 'room_neg3_neg1_sunken_bog_expanse',
  scope: 'local',
  nodeType: 'key',
  coord: '-3,-1',
  mapId: 'map_bog_chunked_expanse',
  areaId: 'm00_the_bog',
  regionId: 'region_belldor_outskirts',
  biomeId: 'belldor_bog',
  title: 'M00 The Bog (Unified Grid)',
  bannerTitle: 'M00 THE BOG · SEAMLESS ROOM-NODE & FOG SECTOR',
  landmarkLabel: 'STARTING CLEARING · DRY SANCTUARY PAD [-3,0]',
  cols: 620,
  rows: 450,
  isChunkedExpanse: true,
  lighting: {
    safetyTier: 'trail',
    ambientDarkness: 0.34,
    cornerShadowIntensity: 0.48,
    playerVisionRadiusPx: 92,
    ambientTintColor: '#22d3ee',
  },
  lootPool: {
    equipmentIds: [
      's2_turbine_khopesh',
      'aegis_charge_buckler',
      'm300_hasta',
      'ls900_swordspear',
      'sv12_viper',
      'arc_conductor',
      'grace_edge',
    ],
    gemIds: ['spinel', 'hematite', 'moonstone', 'charoite', 'rubellite', 'kyanite'],
    equipmentDropChance: 0.55,
  },
  grid: INITIAL_EXPANSE_GRID,
  cache: {
    scrap: 35,
    items: [
      { itemId: 'demantoid_flask', count: 1 },
      { itemId: 'grail_water', count: 1 },
    ],
    toast: 'LOOTED EXPANSE CACHE: +35 SCRAP, DEMANTOID FLASK & GRAIL WATER',
  },
};
