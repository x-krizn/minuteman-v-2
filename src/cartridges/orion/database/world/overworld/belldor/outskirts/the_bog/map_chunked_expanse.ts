/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  MapDefinition,
  RoomDefinition,
  SetPathCorridorSpec,
  VolumetricStairPrefabId,
} from '../../../../../../types';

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
      corridorSetId: title,
      orientation: 'H',
      ...(opts?.walled ? { walledSides: ['N'] } : {}),
      ...(opts?.corrosive ? { isCorrosiveChannel: true } : {}),
    });
    out.push({
      cx,
      cy: topCy + 1,
      title: `${title} (South)`,
      corridorSetId: title,
      orientation: 'H',
      ...(opts?.walled ? { walledSides: ['S'] } : {}),
      ...(opts?.corrosive ? { isCorrosiveChannel: true } : {}),
    });
  }
  return out;
}

type ExtraStairChunkSpec =
  | {
      cy: number;
      side: 'W' | 'E';
      prefab: VolumetricStairPrefabId;
      mirrorX?: boolean;
      enemySpawn: { type: string; name: string };
      hiddenLoot?: 'C' | 'V';
    }
  | {
      cy: number;
      side: 'W' | 'E';
      prefab: VolumetricStairPrefabId;
      mirrorX?: boolean;
      enemySpawn?: { type: string; name: string };
      hiddenLoot: 'C' | 'V';
    };

function vSpan(
  leftCx: number,
  startCy: number,
  endCy: number,
  title: string,
  opts?: {
    walled?: boolean;
    corrosive?: boolean;
    /** Single signature Volumetric Stair chunk placed at the set midpoint unless overridden by stairCy/stairSide */
    stairPrefab?: VolumetricStairPrefabId;
    stairFloorChar?: '.' | ';' | ':';
    stairCy?: number;
    stairSide?: 'W' | 'E';
    stairMirrorX?: boolean;
    /** Additional Volumetric Stair chunks strictly justified by guaranteed enemy spawns or hidden loot caches */
    extraStairs?: ExtraStairChunkSpec[];
  }
): SetPathCorridorSpec[] {
  const out: SetPathCorridorSpec[] = [];
  const primaryCy =
    opts?.stairCy !== undefined
      ? opts.stairCy
      : startCy + Math.floor((endCy - startCy) / 2);
  const primarySide = opts?.stairSide ?? 'W';

  const findExtra = (cy: number, side: 'W' | 'E'): ExtraStairChunkSpec | undefined =>
    opts?.extraStairs?.find((entry) => entry.cy === cy && entry.side === side);

  for (let cy = startCy; cy <= endCy; cy++) {
    for (const side of ['W', 'E'] as const) {
      const cx = side === 'W' ? leftCx : leftCx + 1;
      const isPrimaryStair = Boolean(opts?.stairPrefab) && cy === primaryCy && side === primarySide;
      const extra = !isPrimaryStair ? findExtra(cy, side) : undefined;
      const prefab = isPrimaryStair ? opts?.stairPrefab : extra?.prefab;
      const mirrorX = isPrimaryStair
        ? Boolean(opts?.stairMirrorX)
        : extra
          ? Boolean(extra.mirrorX ?? side === 'E')
          : undefined;

      out.push({
        cx,
        cy,
        title: `${title} (${side === 'W' ? 'West' : 'East'})`,
        corridorSetId: title,
        orientation: 'V',
        ...(opts?.walled ? { walledSides: [side] } : {}),
        ...(opts?.corrosive ? { isCorrosiveChannel: true } : {}),
        ...(prefab
          ? {
              stairPrefab: prefab,
              stairFloorChar: opts?.stairFloorChar,
              stairMirrorX: mirrorX,
              ...(extra?.enemySpawn ? { stairEnemySpawn: extra.enemySpawn } : {}),
              ...(extra?.hiddenLoot ? { stairHiddenLoot: extra.hiddenLoot } : {}),
            }
          : {}),
      });
    }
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
    // ─── CENTRAL HORIZONTAL AXIS: COURTYARD [2,2] ↔ SPAWN [-3,0] ↔ CAMPFIRE [0,0] ─
    // Courtyard [16..17, 25..26] East -> Spawn [-3,0 at 27..29, 25..27]
    ...hSpan(18, 26, 25, 'Cathedral Courtyard Causeway', { corrosive: true }),
    // Spawn [-3,0 at 27..29, 25..27] East -> Bog Campfire [0,0 at 38..39, 25..26]
    ...hSpan(30, 37, 25, 'Dry Stone Causeway to Bog Campfire'),

    // ─── CENTRAL NORTH-SOUTH WILDS & VERTICAL BOG LANE: SUPPLY CAMP ↔ SPAWN ↔ BOG ↔ TOWN ─
    // Spawn [-3,0] North through Central Wilds -> Supply Camp [bog_supply_camp at 28..29, 16..17]
    ...vSpan(28, 18, 24, 'Central Wilds Supply Trail', {
      stairPrefab: 'ex1_diagonal',
      stairFloorChar: '.',
      stairCy: 21,
      stairSide: 'W',
      extraStairs: [
        {
          cy: 19,
          side: 'E',
          prefab: 'ex2_mid_landing',
          mirrorX: true,
          enemySpawn: { type: 'orc_scout', name: 'Ridge Ambush Scout' },
        },
        {
          cy: 23,
          side: 'E',
          prefab: 'ex2_mid_landing',
          mirrorX: true,
          hiddenLoot: 'C',
        },
      ],
    }),
    // Supply Camp [28..29, 16..17] North -> Upper Corridor [bog_bors_p2 at 28..29, 12..13]
    ...vSpan(28, 14, 15, 'Upper Corridor Supply Spur', {
      stairPrefab: 'ex1_diagonal',
      stairFloorChar: '.',
    }),
    // Spawn [-3,0 at 27..29, 25..27] South -> Vertical Bog Lane [3,2 at 27..28, 33..34]
    ...vSpan(27, 28, 32, 'South Bog Lane Causeway'),
    // Bog Lane [3,2] South -> Border Town North Road Gate [3,0 at 27..28, 40..41]
    ...vSpan(27, 35, 39, 'Border Town North Approach Road', {
      stairPrefab: 'ex2_mid_landing',
      stairFloorChar: ':',
      stairCy: 37,
      stairSide: 'W',
      extraStairs: [
        {
          cy: 36,
          side: 'E',
          prefab: 'ex1_diagonal',
          mirrorX: true,
          enemySpawn: { type: 'orc_warrior', name: 'Roadside Raider' },
        },
      ],
    }),
    // Bog Lane [3,2] West -> Southern Mud Causeway Pocket [0,1 at 23..24, 33..34]
    ...hSpan(25, 26, 33, 'Southern Mud Causeway Span'),
    // Bog Lane [3,2] East -> Raid Camp [bog_raid_camp at 32..33, 33..34]
    ...hSpan(29, 31, 33, 'Raid Camp Marsh Crossing'),

    // ─── EASTERN SPINE: BEDIVERE [1,-1] ↔ RELIQUARY BRANCH [0,-1] ↔ CAMPFIRE [0,0] ↔ OVERLOOK ─
    // Northern Reed Hollow [2,-1 at 38..39, 8..9] South -> Bedivere [1,-1 at 38..39, 12..13]
    ...vSpan(38, 10, 11, 'Northern Reed Hollow Trail', {
      stairPrefab: 'ex1_diagonal',
      stairFloorChar: '.',
    }),
    // Bedivere [1,-1 at 38..39, 12..13] South -> Overgrown Ruin Approach [0,-1 at 38..39, 16..17]
    ...vSpan(38, 14, 15, "Bedivere's South Ridge Road", {
      stairPrefab: 'ex2_mid_landing',
      stairFloorChar: '.',
    }),
    // Overgrown Ruin [0,-1 at 38..39, 16..17] South -> Bog Lantern Clearing [0,-2 at 38..39, 20..21]
    ...vSpan(38, 18, 19, 'Monastic Ruin Steps', {
      stairPrefab: 'ex1_diagonal',
      stairFloorChar: ':',
    }),
    // Bog Lantern Clearing [0,-2 at 38..39, 20..21] South -> Bog Campfire [0,0 at 38..39, 25..26]
    ...vSpan(38, 22, 24, 'Lantern Path Walk'),
    // Bog Campfire [0,0 at 38..39, 25..26] South -> Overlook [bog_overlook at 38..39, 30..31]
    ...vSpan(38, 27, 29, 'Mire Overlook Ridge', {
      stairPrefab: 'ex2_mid_landing',
      stairFloorChar: '.',
    }),
    // Overlook [bog_overlook at 38..39, 30..31] South -> Ravine Approach [bog_orc_p3 at 38..39, 36..37]
    ...vSpan(38, 32, 35, 'Overlook Ravine Descent', {
      stairPrefab: 'ex2_mid_landing',
      stairFloorChar: '.',
      stairCy: 33,
      stairSide: 'W',
      extraStairs: [
        {
          cy: 34,
          side: 'E',
          prefab: 'ex3_fall_hazard',
          mirrorX: true,
          hiddenLoot: 'C',
          enemySpawn: { type: 'bog_crawler', name: 'Ravine Ledge Stalker' },
        },
      ],
    }),

    // ─── UPPER CORRIDOR & NORTHERN KEEP (SIR BORS): BELL TOWER ↔ UPPER CORRIDOR ↔ BEDIVERE ─
    // Bell Tower [bog_bell_tower at 20..21, 12..13] East -> bog_bors_p3 [23..24, 12..13]
    ...hSpan(22, 22, 12, 'Bell Tower Upper Corridor Span'),
    // bog_bors_p3 [23..24, 12..13] East -> bog_bors_p2 [28..29, 12..13] -> bog_bors_p1 [34..35, 12..13] -> Bedivere [38..39, 12..13]
    ...hSpan(25, 27, 12, 'Upper Corridor West Span'),
    ...hSpan(30, 33, 12, 'Upper Corridor East Span'),
    ...hSpan(36, 37, 12, "Bedivere's Upper Approach"),
    // Keep Approach North: bog_bors_p3 [23..24, 12..13] North -> bog_bors_p4 [23..24, 8..9]
    ...vSpan(23, 10, 11, 'Northern Keep Ascent', {
      stairPrefab: 'ex3_fall_hazard',
      stairFloorChar: ';',
    }),
    // Keep Walled 6-Room Mini-Dungeon + 3x3 Boss Arena [2,-2 at 35..37, 5..7]
    ...hSpan(25, 25, 8, 'Keep Gatehouse Approach', { walled: true }),
    ...hSpan(28, 28, 8, 'Armory Barracks Passage', { walled: true }),
    ...hSpan(31, 31, 8, 'Munitions Vault Passage', { walled: true }),
    ...vSpan(26, 7, 7, 'Battlement Walk Ascent', {
      walled: true,
      stairPrefab: 'ex1_diagonal',
      stairFloorChar: ';',
    }),
    ...vSpan(29, 7, 7, 'War Hall Ascent', {
      walled: true,
      stairPrefab: 'ex2_mid_landing',
      stairFloorChar: ';',
    }),
    ...vSpan(32, 7, 7, 'Command Antechamber Ascent', {
      walled: true,
      stairPrefab: 'ex1_diagonal',
      stairFloorChar: ';',
    }),
    ...hSpan(28, 28, 5, 'Battlement-to-War-Hall Passage', { walled: true }),
    ...hSpan(31, 31, 5, 'War-Hall-to-Command Passage', { walled: true }),
    ...hSpan(34, 34, 5, 'Sir Bors Keep Gate', { walled: true }),

    // ─── NORTHWEST CHAPEL (SIR TRISTAN) & WESTERN CORRIDOR TO COURTYARD ─
    // Bell Tower [20..21, 12..13] West -> bog_tris_p1 [17..18, 12..13] -> p2 [14..15] -> p3 [11..12] -> p4 [8..9]
    ...hSpan(19, 19, 12, 'Cloister Road Approach I'),
    ...hSpan(16, 16, 12, 'Gargoyle Causeway Approach II'),
    ...hSpan(13, 13, 12, 'Pilgrim Steps Approach III'),
    ...hSpan(10, 10, 12, 'Narthex Threshold Approach IV'),
    // Western Corridor: bog_tris_p4 [8..9, 12..13] West -> South [6..7, 12..22] -> East [8..15, 21..22] -> Fen Watch-Bridge [3,-2 at 16..17, 21..22] -> Courtyard [2,2 at 16..17, 25..26]
    ...vSpan(6, 12, 22, 'Western Chapel-to-Courtyard Corridor', {
      stairPrefab: 'ex1_diagonal',
      stairFloorChar: '.',
      stairCy: 17,
      stairSide: 'W',
      extraStairs: [
        {
          cy: 14,
          side: 'E',
          prefab: 'ex2_mid_landing',
          mirrorX: true,
          hiddenLoot: 'C',
        },
        {
          cy: 20,
          side: 'E',
          prefab: 'ex3_fall_hazard',
          mirrorX: true,
          enemySpawn: { type: 'orc_scout', name: 'Cliffside Boltcaster' },
        },
      ],
    }),
    ...hSpan(8, 15, 21, 'Fen Watch-Bridge Western Span'),
    ...vSpan(16, 23, 24, 'North Cathedral Courtyard Approach', {
      stairPrefab: 'ex1_diagonal',
      stairFloorChar: ':',
    }),
    // Drowned Chapel Walled 6-Room Mini-Dungeon + 3x3 Boss Arena [1,2 at 17..19, 17..19]
    ...vSpan(8, 14, 14, 'Drowned Chapel Vestibule Steps', {
      walled: true,
      stairPrefab: 'ex1_diagonal',
      stairFloorChar: ';',
    }),
    ...hSpan(10, 10, 15, 'Flooded Nave Passage', { walled: true }),
    ...hSpan(13, 13, 15, 'Sacristy Vault Passage', { walled: true }),
    ...vSpan(8, 17, 17, 'Baptistery Descent', {
      walled: true,
      stairPrefab: 'ex2_mid_landing',
      stairFloorChar: ';',
    }),
    ...vSpan(11, 17, 17, 'Chancel Crossing Descent', {
      walled: true,
      stairPrefab: 'ex1_diagonal',
      stairFloorChar: ';',
    }),
    ...vSpan(14, 17, 17, 'Choir-Stall Descent', {
      walled: true,
      stairPrefab: 'ex2_mid_landing',
      stairFloorChar: ';',
    }),
    ...hSpan(10, 10, 18, 'Baptistery-to-Chancel Passage', { walled: true }),
    ...hSpan(13, 13, 18, 'Chancel-to-Choir Passage', { walled: true }),
    ...hSpan(16, 16, 18, 'Sir Tristan Sanctum Gate', { walled: true }),

    // ─── FAR-EAST RELIQUARY (SIR PERCIVAL): EAST OF 0,-1 [38..39, 16..17] ─
    ...hSpan(40, 40, 16, 'Sunken Reliquary Trail I'),
    ...hSpan(43, 43, 16, 'Sunken Reliquary Trail II'),
    ...hSpan(46, 46, 16, 'Sunken Root Approach III'),
    ...hSpan(49, 50, 16, 'Reliquary Arch Approach IV'),
    // Reliquary Walled 6-Room Mini-Dungeon + 3x3 Boss Arena [-1,2 at 48..50, 25..27]
    ...vSpan(51, 18, 18, 'Reliquary Gatehouse Descent', {
      walled: true,
      stairPrefab: 'ex1_diagonal',
      stairFloorChar: ':',
    }),
    ...hSpan(50, 50, 19, 'Reliquary West Vault Passage', { walled: true }),
    ...hSpan(47, 47, 19, 'Choir Gallery Passage', { walled: true }),
    ...vSpan(51, 21, 21, 'Ossuary Hall Descent', {
      walled: true,
      stairPrefab: 'ex2_mid_landing',
      stairFloorChar: ';',
    }),
    ...vSpan(48, 21, 21, 'Culvert Antechamber Descent', {
      walled: true,
      stairPrefab: 'ex1_diagonal',
      stairFloorChar: ';',
    }),
    ...vSpan(45, 21, 21, 'Reliquary Crypt Descent', {
      walled: true,
      stairPrefab: 'ex2_mid_landing',
      stairFloorChar: ';',
    }),
    ...hSpan(47, 47, 22, 'Crypt-to-Culvert Passage', { walled: true }),
    ...hSpan(50, 50, 22, 'Ossuary-to-Culvert Passage', { walled: true }),
    ...vSpan(48, 24, 24, 'Sunken Reliquary Boss Culvert', { walled: true }),

    // ─── SOUTHEAST RAVINE (ORC OUTPOST · GORGATH): SOUTH OF RAID CAMP & OVERLOOK ─
    // Raid Camp [32..33, 33..34] South -> bog_orc_p1 [32..33, 36..37]
    ...vSpan(32, 35, 35, 'Raid Camp Ravine Trail', {
      stairPrefab: 'ex2_mid_landing',
      stairFloorChar: '.',
    }),
    // bog_orc_p1 [32..33, 36..37] South -> Submerged Causeway Pocket [1,1 at 32..33, 40..41]
    ...vSpan(32, 38, 39, 'South Wilds Ravine Flank', {
      stairPrefab: 'ex1_diagonal',
      stairFloorChar: '.',
    }),
    // Ravine 4-Room Approach: p1 [32..33] -> p2 [35..36] -> p3 [38..39] -> p4 [41..42] -> d1 [44..45]
    ...hSpan(34, 34, 36, 'Ravine Approach I'),
    ...hSpan(37, 37, 36, 'Ravine Approach II'),
    ...hSpan(40, 40, 36, 'Ravine Approach III'),
    // Ravine Walled 6-Room Mini-Dungeon + 3x3 Boss Arena [1,0 at 50..52, 38..40]
    ...hSpan(43, 43, 36, 'Orc Ravine Vestibule Approach', { walled: true }),
    ...hSpan(46, 46, 36, 'Palisade Stockade Passage', { walled: true }),
    ...vSpan(44, 38, 38, 'Forager Kennel Descent', {
      walled: true,
      stairPrefab: 'ex1_diagonal',
      stairFloorChar: ';',
    }),
    ...vSpan(47, 38, 38, 'Garrison Pit Descent', {
      walled: true,
      stairPrefab: 'ex2_mid_landing',
      stairFloorChar: ';',
    }),
    ...hSpan(46, 46, 39, 'War-Drum Crossing Passage', { walled: true }),
    ...vSpan(44, 41, 41, 'Supply Dugout Descent', {
      walled: true,
      stairPrefab: 'ex2_mid_landing',
      stairFloorChar: ';',
    }),
    ...vSpan(47, 41, 41, 'Blood-Bridge Descent', {
      walled: true,
      stairPrefab: 'ex3_fall_hazard',
      stairFloorChar: ';',
    }),
    ...hSpan(46, 46, 42, 'Southern Flank Trench', { walled: true }),
    ...hSpan(49, 49, 39, 'Ravine Boss Arena Gate', { walled: true }),
    // Boss Arena [1,0 at 50..52, 38..40] East -> Corrosive Marsh Trail [2,0 at 54..55, 38..39] -> Outer Bog Hollow [3,-1 at 54..55, 41..42]
    ...hSpan(53, 53, 38, 'Corrosive Marsh Basin Span'),
    ...vSpan(54, 40, 40, 'Outer Mist Fen Crossing', {
      stairPrefab: 'ex1_diagonal',
      stairFloorChar: '.',
    }),
  ],
  zoneFeatures: [
    { name: 'Central Spawn (-3,0 · Dry Sanctuary Anchor)', status: 'LOCKED', coord: '-3,-1' },
    { name: 'Bog Campfire (0,0 · East-Center Hub · N to Bedivere/Reliquary · S to Overlook)', status: 'LOCKED', coord: '-3,-1' },
    { name: 'Cathedral Courtyard (2,2 · West-Center · West Gate to Cathedral 5,0)', status: 'LOCKED', coord: '-3,-1' },
    { name: 'Northern Keep (Sir Bors · 6-Room Complex + Boss Arena 2,-2)', status: 'LOCKED', coord: '-3,-1' },
    { name: 'Northwest Chapel & Bell Tower (Sir Tristan · 6-Room Complex + Boss Arena 1,2)', status: 'LOCKED', coord: '-3,-1' },
    { name: "Supply Camp & Bedivere's Camp (Upper Corridor · North-Center & North-Right)", status: 'LOCKED', coord: '-3,-1' },
    { name: 'Far-East Sunken Reliquary (Sir Percival · 6-Room Complex + Boss Arena -1,2)', status: 'LOCKED', coord: '-3,-1' },
    { name: 'Vertical Bog Lane, Raid Camp & Overlook -> Southeast Ravine (Boss Arena 1,0)', status: 'LOCKED', coord: '-3,-1' },
    { name: 'Border Town North Gate (3,0 -> Border Town 4,0)', status: 'LOCKED', coord: '-3,-1' },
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
