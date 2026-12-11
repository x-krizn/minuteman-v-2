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
    // ─── CENTRAL HUB CORRIDORS ───────────────────────────────────────────────
    // Starting Clearing [-3,0 at 25..27, 20..22] <-> First Campfire [0,0 at 30..31, 20..21]
    ...hSpan(28, 29, 20, 'Dry Stone Causeway to First Campfire'),
    // Starting Clearing [-3,0] North -> Flooded Cathedral Courtyard [2,2 at 25..26, 17..18] (corrosive mire channel)
    ...vSpan(25, 19, 19, 'Corrosive Mire to Cathedral Courtyard', { corrosive: true }),
    // Starting Clearing [-3,0] South -> Border Town South Gate [3,0 at 25..26, 24..25]
    ...vSpan(25, 23, 23, 'Cobbled Road to Border Town South Gate'),
    // First Campfire [0,0] North -> Overgrown Ruin Approach [0,-1 at 30..31, 17..18] -> Poe Lantern [0,-2 at 30..31, 14..15]
    ...vSpan(30, 19, 19, 'Monastic Ruin Steps'),
    ...vSpan(30, 16, 16, 'Lantern Shrine Walk'),
    // First Campfire [0,0] South -> Bog Threshold [3,2 at 30..31, 24..25]
    ...vSpan(30, 22, 23, 'Threshold Waystation Walk'),
    // Border Town Gate [3,0] <-> Bog Threshold [3,2] <-> Submerged Causeway [1,1 at 33..34, 24..25]
    ...hSpan(27, 29, 24, 'Border Town Gatehouse Causeway'),
    ...hSpan(32, 32, 24, 'Submerged Causeway Span'),
    // Border Town Gate [3,0] West <-> Southern Mud Causeway [0,1 at 22..23, 24..25] <-> Downed Trees West [-2,0 at 22..23, 20..21]
    ...hSpan(24, 24, 24, 'Southern Mud Causeway Span'),
    ...vSpan(22, 22, 23, 'Western Mire Loop Trail'),
    // Safe Northern Perimeter: Poe Lantern [0,-2] <-> Fen Watch-Bridge [3,-2 at 25..26, 14..15] -> NW Breach of [2,2]
    ...hSpan(27, 29, 14, 'Safe Northern Perimeter Span'),
    { cx: 25, cy: 16, title: 'NW Cathedral Courtyard Breach Approach', orientation: 'V' },
    // Fen Watch-Bridge [3,-2] North -> Northern Reed Hollow [2,-1 at 25..26, 11..12]
    ...vSpan(25, 13, 13, 'Northern Reed Hollow Trail'),
    // Courtyard East Rim: [2,2 at 25..26, 17..18] <-> [0,-1 at 30..31, 17..18]
    ...hSpan(27, 29, 17, 'Courtyard East Rim Causeway'),

    // ─── AREA 1 (EAST): EASTERN ORC RAVINE APPROACH (4 ROOMS) + 6-ROOM DUNGEON + 3x3 BOSS [1,0] ─
    ...hSpan(32, 32, 20, 'Eastern Ravine Approach I'),
    ...hSpan(35, 35, 20, 'Eastern Ravine Approach II'),
    ...hSpan(38, 38, 20, 'Eastern Ravine Approach III'),
    ...hSpan(41, 41, 20, 'Eastern Ravine Approach IV'),
    // Walled Mini-Dungeon Entrance & Interior Corridors
    ...hSpan(44, 44, 20, 'Orc Ravine Vestibule Approach', { walled: true }),
    ...hSpan(47, 47, 20, 'Palisade Stockade Passage', { walled: true }),
    ...vSpan(45, 22, 22, 'Forager Kennel Descent', { walled: true }),
    ...vSpan(48, 22, 22, 'Garrison Pit Descent', { walled: true }),
    ...hSpan(47, 47, 23, 'War-Drum Crossing Passage', { walled: true }),
    ...vSpan(45, 25, 25, 'Supply Dugout Descent', { walled: true }),
    ...vSpan(48, 25, 25, 'Blood-Bridge Descent', { walled: true }),
    ...hSpan(47, 47, 26, 'Southern Flank Trench', { walled: true }),
    // Garrison Pit [bog_orc_d4 at 48..49, 23..24] -> Boss Arena [1,0 at 51..53, 22..24]
    ...hSpan(50, 50, 23, 'First Orc Party Arena Gate', { walled: true }),
    // Boss Arena [1,0] North -> Bedivere's Camp [1,-1 at 51..52, 19..20]
    ...vSpan(51, 21, 21, "Northern Ridge to Bedivere's Camp"),
    // Boss Arena [1,0] East -> Corrosive Marsh Trail [2,0 at 55..56, 22..23] -> Northern Bog Hollow [3,-1 at 55..56, 25..26]
    ...hSpan(54, 54, 22, 'Corrosive Marsh Basin Span'),
    ...vSpan(55, 24, 24, 'Outer Mist Fen Crossing'),

    // ─── AREA 2 (WEST): SUNKEN RELIQUARY APPROACH (4 ROOMS) + 6-ROOM DUNGEON + 3x3 BOSS [-1,2] ─
    ...hSpan(24, 24, 20, 'Starting Clearing West Mire', { corrosive: true }),
    ...hSpan(21, 21, 20, 'Western Mire Causeway II'),
    ...hSpan(18, 18, 20, 'Sunken Root Approach III'),
    ...hSpan(15, 15, 20, 'Reliquary Arch Approach IV'),
    // Walled Mini-Dungeon Entrance & Interior Corridors
    ...vSpan(13, 22, 22, 'Reliquary Gatehouse Descent', { walled: true }),
    ...hSpan(12, 12, 23, 'Reliquary West Vault Passage', { walled: true }),
    ...hSpan(9, 9, 23, 'Choir Gallery Passage', { walled: true }),
    ...vSpan(13, 25, 25, 'Ossuary Hall Descent', { walled: true }),
    ...vSpan(10, 25, 25, 'Culvert Antechamber Descent', { walled: true }),
    ...vSpan(7, 25, 25, 'Reliquary Crypt Descent', { walled: true }),
    ...hSpan(9, 9, 26, 'Crypt-to-Culvert Passage', { walled: true }),
    ...hSpan(12, 12, 26, 'Ossuary-to-Culvert Passage', { walled: true }),
    // Culvert Antechamber [bog_perc_d6 at 10..11, 26..27] -> Boss Arena [-1,2 at 10..12, 29..31]
    ...vSpan(10, 28, 28, 'Sunken Reliquary Boss Culvert', { walled: true }),

    // ─── AREA 3 (SOUTH): DROWNED CHAPEL APPROACH (4 ROOMS) + 6-ROOM DUNGEON + 3x3 BOSS [1,2] ─
    ...vSpan(30, 26, 26, 'Cloister Road Approach I'),
    ...vSpan(30, 29, 29, 'Gargoyle Causeway Approach II'),
    ...vSpan(30, 32, 32, 'Pilgrim Steps Approach III'),
    ...vSpan(30, 35, 35, 'Narthex Threshold Approach IV'),
    // Walled Mini-Dungeon Entrance & Interior Corridors
    ...vSpan(30, 38, 38, 'Drowned Chapel Vestibule Steps', { walled: true }),
    ...hSpan(32, 32, 39, 'Flooded Nave Passage', { walled: true }),
    ...hSpan(35, 35, 39, 'Sacristy Vault Passage', { walled: true }),
    ...vSpan(30, 41, 41, 'Baptistery Descent', { walled: true }),
    ...vSpan(33, 41, 41, 'Chancel Crossing Descent', { walled: true }),
    ...vSpan(36, 41, 41, 'Choir-Stall Descent', { walled: true }),
    ...hSpan(32, 32, 42, 'Baptistery-to-Chancel Passage', { walled: true }),
    ...hSpan(35, 35, 42, 'Chancel-to-Choir Passage', { walled: true }),
    // Choir-Stall Hall [bog_tris_d6 at 36..37, 42..43] -> Boss Arena [1,2 at 39..41, 41..43]
    ...hSpan(38, 38, 42, 'Sir Tristan Sanctum Gate', { walled: true }),

    // ─── AREA 4 (NE): SUNKEN WATCHTOWER APPROACH (4 ROOMS) + 6-ROOM DUNGEON + 3x3 BOSS [2,-2] ─
    ...hSpan(32, 32, 14, 'Mist-Fen Watchtower Trail I'),
    ...hSpan(35, 35, 14, 'Signal-Cairn Watchtower Trail II'),
    ...vSpan(36, 13, 13, 'Garrison Causeway Trail III'),
    ...vSpan(36, 10, 10, 'Outer Rampart Trail IV'),
    // Walled Mini-Dungeon Entrance & Interior Corridors
    ...hSpan(38, 38, 8, 'Watchtower Gatehouse Approach', { walled: true }),
    ...hSpan(41, 41, 8, 'Armory Barracks Passage', { walled: true }),
    ...hSpan(44, 44, 8, 'Munitions Vault Passage', { walled: true }),
    ...vSpan(39, 7, 7, 'Battlement Walk Ascent', { walled: true }),
    ...vSpan(42, 7, 7, 'War Hall Ascent', { walled: true }),
    ...vSpan(45, 7, 7, 'Command Antechamber Ascent', { walled: true }),
    ...hSpan(41, 41, 5, 'Battlement-to-War-Hall Passage', { walled: true }),
    ...hSpan(44, 44, 5, 'War-Hall-to-Command Passage', { walled: true }),
    // Command Antechamber [bog_bors_d6 at 45..46, 5..6] -> Boss Arena [2,-2 at 48..50, 5..7]
    ...hSpan(47, 47, 5, 'Sir Bors Keep Gate', { walled: true }),
  ],
  zoneFeatures: [
    { name: 'Starting Clearing (-3,0 · 3x3 Dry Sanctuary Pad)', status: 'LOCKED', coord: '-3,-1' },
    { name: 'First Campfire Waystation (0,0 · Direct East)', status: 'LOCKED', coord: '-3,-1' },
    { name: 'Eastern Orc Ravine Mini-Dungeon (4-Room Trail + 6 Rooms + 3x3 Boss Arena 1,0)', status: 'LOCKED', coord: '-3,-1' },
    { name: "Bedivere's Corpse & Camp (1,-1 · North of Orc Arena)", status: 'LOCKED', coord: '-3,-1' },
    { name: 'Border Town South Gate (3,0 · Direct South)', status: 'LOCKED', coord: '-3,-1' },
    { name: 'Flooded Cathedral Courtyard (2,2 · Direct North)', status: 'LOCKED', coord: '-3,-1' },
    { name: 'West Cathedral Sub-Vault & Lady of the Lake Sanctum (2,1)', status: 'LOCKED', coord: '-3,-1' },
    { name: 'Sunken Reliquary Mini-Dungeon (4-Room Trail + 6 Rooms + 3x3 Boss Arena -1,2 · Sir Percival)', status: 'LOCKED', coord: '-3,-1' },
    { name: 'Drowned Chapel Mini-Dungeon (4-Room Trail + 6 Rooms + 3x3 Boss Arena 1,2 · Sir Tristan)', status: 'LOCKED', coord: '-3,-1' },
    { name: 'Sunken Watchtower Mini-Dungeon (4-Room Trail + 6 Rooms + 3x3 Boss Arena 2,-2 · Sir Bors)', status: 'LOCKED', coord: '-3,-1' },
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
