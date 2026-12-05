/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { MapDefinition, RoomDefinition } from '../../../../../../types';

const INITIAL_EXPANSE_ROW = '#'.repeat(260);
const INITIAL_EXPANSE_GRID: string[] = Array.from({ length: 162 }, () => INITIAL_EXPANSE_ROW);

/**
 * Canonical database definition for `mapBogChunkedExpanse` (`Unified Bog Grid (26x18 Seamless Room-Node & Fog Sector)`, id `'map_bog_chunked_expanse'`, scope `'local'`) —
 * Unified `260 x 162` tile (`26 x 18` screen chunks, `4160 x 2592` `px`) seamless Bog sector where all authored M00 The Bog `RoomDefinition` nodes are placed directly onto the grid by coordinate and connected by co-located Set-Path corridor chunks.
 */
export const mapBogChunkedExpanse: MapDefinition = {
  id: 'map_bog_chunked_expanse',
  name: 'Unified Bog Grid (26x18 Seamless Room-Node & Fog Sector)',
  title: 'M00 The Bog · Unified Seamless Room-Node & Off-Path Fog Grid',
  scope: 'local',
  areaId: 'm00_the_bog',
  biomeId: 'belldor_bog',
  specStatus: 'LOCKED',
  docRef: 'bog-v2.md',
  description:
    'Unified 260x162 tile (26x18 screen chunks, 4,160x2,592 px) seamless Bog sector where all authored M00 The Bog RoomDefinitions (-3,0 Drop Pod through 3,0 Exit Gate, 0,-2 Poe Lantern, and 2,1 Lady of the Lake) are placed directly onto the grid by coordinate and size, connected by Set-Path corridor chunks, and surrounded by dynamic off-path Aether Fog with Lantern Anchors and Fog Loop Dungeons.',
  localRoomCoords: ['-3,-1'],
  globalRoomSlots: [],
  connectedMapIds: [
    'map_bog_drop_zone',
    'map_deep_bog_maze',
    'map_bog_sunken_crypts',
    'map_border_town_market',
  ],
  corridorChunks: [
    // East-West Center Row Corridors (cy = 9..10: [-1,0 at 3..4] <-> [-2,0 at 6..7] <-> [-3,0 Starting Clearing at 9..10] <-> [0,0 First Campfire at 12..13] <-> [1,0 First Orc Party at 15..16] <-> [2,0 at 18..19] <-> [3,-1 at 21..22])
    { cx: 5, cy: 9, title: 'Western Mire Cul-de-Sac Channel (North)', orientation: 'H' },
    { cx: 5, cy: 10, title: 'Western Mire Cul-de-Sac Channel (South)', orientation: 'H' },
    { cx: 8, cy: 9, title: 'Starting Clearing West Mire (North)', orientation: 'H' },
    { cx: 8, cy: 10, title: 'Starting Clearing West Mire (South)', orientation: 'H' },
    { cx: 11, cy: 9, title: 'Dry Stone Causeway to First Campfire (North)', orientation: 'H' },
    { cx: 11, cy: 10, title: 'Dry Stone Causeway to First Campfire (South)', orientation: 'H' },
    { cx: 14, cy: 9, title: 'Eastern Orc Ravine Approach (North)', orientation: 'H' },
    { cx: 14, cy: 10, title: 'Eastern Orc Ravine Approach (South)', orientation: 'H' },
    { cx: 17, cy: 9, title: 'Corrosive Marsh Basin Span (North)', orientation: 'H' },
    { cx: 17, cy: 10, title: 'Corrosive Marsh Basin Span (South)', orientation: 'H' },
    { cx: 20, cy: 9, title: 'Outer Mist Fen Crossing (North)', orientation: 'H' },
    { cx: 20, cy: 10, title: 'Outer Mist Fen Crossing (South)', orientation: 'H' },

    // Direct North & South Connections from Starting Clearing [-3,0 at 9..10, 9..10]
    { cx: 9, cy: 8, title: 'Corrosive Mire to Cathedral Courtyard (West)', orientation: 'V' },
    { cx: 10, cy: 8, title: 'Corrosive Mire to Cathedral Courtyard (East)', orientation: 'V' },
    { cx: 9, cy: 11, title: 'Cobbled Road to Border Town South Gate (West)', orientation: 'V' },
    { cx: 10, cy: 11, title: 'Cobbled Road to Border Town South Gate (East)', orientation: 'V' },

    // Direct North Connection from First Orc Party [1,0 at 15..16, 9..10] to Bedivere's Camp [1,-1 at 15..16, 6..7]
    { cx: 15, cy: 8, title: "Northern Ridge to Bedivere's Camp (West)", orientation: 'V' },
    { cx: 16, cy: 8, title: "Northern Ridge to Bedivere's Camp (East)", orientation: 'V' },

    // Safe Northern Bog Perimeter Route to NW Cathedral Breach (cy = 3..4 & cy = 5: [2,-2 at 18..19, 3..4] <-> [0,-2 at 12..13, 3..4] <-> [3,-2 at 9..10, 3..4] -> NW Breach of [2,2 at 9, 6])
    { cx: 11, cy: 3, title: 'Safe Northern Perimeter Span (North)', orientation: 'H' },
    { cx: 11, cy: 4, title: 'Safe Northern Perimeter Span (South)', orientation: 'H' },
    { cx: 9, cy: 5, title: 'NW Cathedral Courtyard Breach Approach', orientation: 'V' },
    { cx: 14, cy: 3, title: 'Lantern Mist-Fen Causeway', orientation: 'H' },
    { cx: 14, cy: 4, title: 'Lantern Mist-Fen Causeway', orientation: 'H' },
    { cx: 15, cy: 3, title: 'Lantern Mist-Fen Causeway', orientation: 'H' },
    { cx: 15, cy: 4, title: 'Lantern Mist-Fen Causeway', orientation: 'H' },
    { cx: 16, cy: 3, title: 'Lantern Mist-Fen Causeway', orientation: 'H' },
    { cx: 16, cy: 4, title: 'Lantern Mist-Fen Causeway', orientation: 'H' },
    { cx: 17, cy: 3, title: 'Lantern Mist-Fen Causeway', orientation: 'H' },
    { cx: 17, cy: 4, title: 'Lantern Mist-Fen Causeway', orientation: 'H' },

    // Upper-Mid Row Corridors (cy = 6..7: [2,2 Courtyard at 9..10] <-> [0,-1 at 12..13] <-> [1,-1 Bedivere Camp at 15..16] <-> [2,-1 at 18..19])
    { cx: 11, cy: 6, title: 'Courtyard East Rim Causeway (North)', orientation: 'H' },
    { cx: 11, cy: 7, title: 'Courtyard East Rim Causeway (South)', orientation: 'H' },
    { cx: 14, cy: 6, title: 'Northern Reed Causeway (North)', orientation: 'H' },
    { cx: 14, cy: 7, title: 'Northern Reed Causeway (South)', orientation: 'H' },
    { cx: 17, cy: 6, title: 'Northern Mist Fen Trail (North)', orientation: 'H' },
    { cx: 17, cy: 7, title: 'Northern Mist Fen Trail (South)', orientation: 'H' },

    // Lower-Mid Row Corridors (cy = 12..13: [-2,1 at 3..4] <-> [-1,1 at 6..7], [3,0 Gate at 9..10] <-> [3,2 Threshold at 12..13] <-> [0,1 at 15..16] <-> [1,1 at 18..19])
    { cx: 5, cy: 12, title: 'Fallen Root Bridge (North)', orientation: 'H' },
    { cx: 5, cy: 13, title: 'Fallen Root Bridge (South)', orientation: 'H' },
    { cx: 11, cy: 12, title: 'Border Town Gatehouse Causeway (North)', orientation: 'H' },
    { cx: 11, cy: 13, title: 'Border Town Gatehouse Causeway (South)', orientation: 'H' },
    { cx: 14, cy: 12, title: 'Southern Causeway Span (North)', orientation: 'H' },
    { cx: 14, cy: 13, title: 'Southern Causeway Span (South)', orientation: 'H' },
    { cx: 17, cy: 12, title: 'Submerged Causeway Span (North)', orientation: 'H' },
    { cx: 17, cy: 13, title: 'Submerged Causeway Span (South)', orientation: 'H' },

    // Southern Knight Mini-Dungeon Corridors (cy = 15..16: [-1,2 Sir Percival at 6..7] <-> [0,2 at 12..13] <-> [1,2 Sir Tristan at 15..16])
    { cx: 8, cy: 15, title: 'Reliquary Bell-Tower Causeway (West)', orientation: 'H' },
    { cx: 8, cy: 16, title: 'Reliquary Bell-Tower Causeway (West)', orientation: 'H' },
    { cx: 9, cy: 15, title: 'Reliquary Bell-Tower Causeway (Mid)', orientation: 'H' },
    { cx: 9, cy: 16, title: 'Reliquary Bell-Tower Causeway (Mid)', orientation: 'H' },
    { cx: 10, cy: 15, title: 'Reliquary Bell-Tower Causeway (East)', orientation: 'H' },
    { cx: 10, cy: 16, title: 'Reliquary Bell-Tower Causeway (East)', orientation: 'H' },
    { cx: 11, cy: 15, title: 'Goliath Bell-Tower Causeway (North)', orientation: 'H' },
    { cx: 11, cy: 16, title: 'Goliath Bell-Tower Causeway (South)', orientation: 'H' },
    { cx: 14, cy: 15, title: 'Cloister Sanctum Causeway (North)', orientation: 'H' },
    { cx: 14, cy: 16, title: 'Cloister Sanctum Causeway (South)', orientation: 'H' },

    // Additional North-South Connectors (cy = 5, 8, 11, 14)
    { cx: 3, cy: 11, title: 'Western Cul-de-Sac Descent (West)', orientation: 'V' },
    { cx: 4, cy: 11, title: 'Western Cul-de-Sac Descent (East)', orientation: 'V' },
    { cx: 6, cy: 11, title: 'Rotting Timber Descent (West)', orientation: 'V' },
    { cx: 7, cy: 11, title: 'Rotting Timber Descent (East)', orientation: 'V' },
    { cx: 6, cy: 14, title: 'Sunken Reliquary Culvert (West)', orientation: 'V' },
    { cx: 7, cy: 14, title: 'Sunken Reliquary Culvert (East)', orientation: 'V' },
    { cx: 12, cy: 5, title: 'Lantern Shrine Walk (West)', orientation: 'V' },
    { cx: 13, cy: 5, title: 'Lantern Shrine Walk (East)', orientation: 'V' },
    { cx: 12, cy: 8, title: 'Monastic Ruin Steps (West)', orientation: 'V' },
    { cx: 13, cy: 8, title: 'Monastic Ruin Steps (East)', orientation: 'V' },
    { cx: 12, cy: 11, title: 'Threshold Waystation Walk (West)', orientation: 'V' },
    { cx: 13, cy: 11, title: 'Threshold Waystation Walk (East)', orientation: 'V' },
    { cx: 12, cy: 14, title: 'Bell-Tower Steps (West)', orientation: 'V' },
    { cx: 13, cy: 14, title: 'Bell-Tower Steps (East)', orientation: 'V' },
    { cx: 15, cy: 11, title: 'Submerged Temple Steps (West)', orientation: 'V' },
    { cx: 16, cy: 11, title: 'Submerged Temple Steps (East)', orientation: 'V' },
    { cx: 15, cy: 14, title: 'Drowned Cloister Steps (West)', orientation: 'V' },
    { cx: 16, cy: 14, title: 'Drowned Cloister Steps (East)', orientation: 'V' },
    { cx: 18, cy: 5, title: 'Leviathan Basin Approach (West)', orientation: 'V' },
    { cx: 19, cy: 5, title: 'Leviathan Basin Approach (East)', orientation: 'V' },
    { cx: 18, cy: 8, title: 'Reed Hollow Steps (West)', orientation: 'V' },
    { cx: 19, cy: 8, title: 'Reed Hollow Steps (East)', orientation: 'V' },
    { cx: 18, cy: 11, title: 'Drowned Sanctum Causeway (West)', orientation: 'V' },
    { cx: 19, cy: 11, title: 'Drowned Sanctum Causeway (East)', orientation: 'V' },
  ],
  zoneFeatures: [
    { name: 'Starting Clearing (-3,0 · Chunks 9..10, 9..10 · SE Dry Pad)', status: 'LOCKED', coord: '-3,-1' },
    { name: 'First Campfire Waystation (0,0 · Chunks 12..13, 9..10 · Direct East)', status: 'LOCKED', coord: '-3,-1' },
    { name: 'First Orc Party Mini-Dungeon (1,0 · Chunks 15..16, 9..10)', status: 'LOCKED', coord: '-3,-1' },
    { name: "Bedivere's Corpse & Camp (1,-1 · Chunks 15..16, 6..7 · North of Orcs)", status: 'LOCKED', coord: '-3,-1' },
    { name: 'Border Town South Gate (3,0 · Chunks 9..10, 12..13 · Direct South)', status: 'LOCKED', coord: '-3,-1' },
    { name: 'Flooded Cathedral Courtyard (2,2 · Chunks 9..10, 6..7 · Direct North)', status: 'LOCKED', coord: '-3,-1' },
    { name: 'West Cathedral Sub-Vault & Lady of the Lake Sanctum (2,1)', status: 'LOCKED', coord: '-3,-1' },
    { name: 'Sunken Reliquary Mini-Dungeon (-1,2 · Chunks 6..7, 15..16 · Sir Percival)', status: 'LOCKED', coord: '-3,-1' },
    { name: 'Drowned Chapel Mini-Dungeon (1,2 · Chunks 15..16, 15..16 · Sir Tristan)', status: 'LOCKED', coord: '-3,-1' },
    { name: 'Sunken Watchtower Mini-Dungeon (2,-2 · Chunks 18..19, 3..4 · Sir Bors)', status: 'LOCKED', coord: '-3,-1' },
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
  landmarkLabel: 'DROP-POD IMPACT CRATER · SET PATH [-3,0]',
  cols: 260,
  rows: 162,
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
