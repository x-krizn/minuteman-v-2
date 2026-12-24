/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  AetherCardinalDir,
  DungeonFloorDefinition,
  DungeonMapSpec,
  DungeonRoomCellSpec,
  EnemySpawnMap,
  KeyNodeRouteDescriptor,
  MapDefinition,
  RoomDefinition,
} from '../../../../../../types';
import {
  buildBossArenaGrid28x24,
  buildBufferRoomGrid16x12,
  buildCombatRoomGrid24x18,
} from '../../outskirts/the_bog/dungeonRoomTemplates';

interface UndercroftRoomArgs {
  coord: string;
  floor: number;
  cellLabel: string;
  floorCol: number;
  floorRow: number;
  title: string;
  bannerTitle: string;
  landmarkLabel: string;
  routes: Partial<Record<AetherCardinalDir, string>>;
  grid: string[];
  ambientTintColor: string;
  safetyTier?: 'sanctuary' | 'hazard' | 'abyss';
  enemySpawnTypes?: EnemySpawnMap;
  equipmentIds: string[];
  gemIds: string[];
  equipmentDropChance: number;
  scrap: number;
  isEntryRoom?: boolean;
  isBossRoom?: boolean;
  ascendTargetCoord?: string;
  descendTargetCoord?: string;
}

function buildRouteTable(
  routes: Partial<Record<AetherCardinalDir, string>>
): Partial<Record<AetherCardinalDir, KeyNodeRouteDescriptor>> {
  const out: Partial<Record<AetherCardinalDir, KeyNodeRouteDescriptor>> = {};
  for (const [dir, targetKeyCoord] of Object.entries(routes)) {
    if (targetKeyCoord) {
      out[dir as AetherCardinalDir] = { targetKeyCoord, routeTotal: 0 };
    }
  }
  return out;
}

function createUndercroftRoomAndCell(args: UndercroftRoomArgs): {
  room: RoomDefinition;
  cell: DungeonRoomCellSpec;
} {
  const doorDirs = Object.keys(args.routes) as AetherCardinalDir[];
  const cols = args.grid[0]?.length || 16;
  const rows = args.grid.length || 12;
  const room: RoomDefinition = {
    id: `room_${args.coord}`,
    scope: 'local',
    nodeType: 'key',
    coord: args.coord,
    mapId: 'map_cathedral_undercroft',
    areaId: 'camelot_border_town',
    regionId: 'region_belldor_outskirts',
    biomeId: 'belldor_bog',
    title: args.title,
    bannerTitle: args.bannerTitle,
    landmarkLabel: args.landmarkLabel,
    isWalledComplex: true,
    cols,
    rows,
    doorDirs,
    lighting: {
      safetyTier: args.safetyTier || (args.isBossRoom ? 'abyss' : 'hazard'),
      ambientDarkness:
        args.safetyTier === 'sanctuary'
          ? 0.42
          : Math.min(0.68, 0.5 + (args.floor - 1) * 0.04),
      cornerShadowIntensity:
        args.safetyTier === 'sanctuary'
          ? 0.62
          : Math.min(0.86, 0.72 + (args.floor - 1) * 0.03),
      playerVisionRadiusPx: args.isBossRoom ? 94 : 88,
      ambientTintColor: args.ambientTintColor,
    },
    ...(args.enemySpawnTypes ? { enemySpawnTypes: args.enemySpawnTypes } : {}),
    lootPool: {
      equipmentIds: args.equipmentIds,
      gemIds: args.gemIds,
      equipmentDropChance: args.equipmentDropChance,
    },
    routes: buildRouteTable(args.routes),
    grid: args.grid,
    cache: {
      scrap: args.scrap,
      items: [
        { itemId: 'kyanite', count: 1 },
        { itemId: 'grail_water', count: 1 },
      ],
      toast: `LOOTED ${args.title.toUpperCase()}: +${args.scrap} SCRAP, KYANITE & GRAIL WATER`,
    },
  };

  const cell: DungeonRoomCellSpec = {
    coord: args.coord,
    dungeonId: 'dng_undercroft',
    floor: args.floor,
    cellLabel: args.cellLabel,
    floorCol: args.floorCol,
    floorRow: args.floorRow,
    title: args.title,
    isEntryRoom: args.isEntryRoom,
    isBossRoom: args.isBossRoom,
    ascendTargetCoord: args.ascendTargetCoord,
    descendTargetCoord: args.descendTargetCoord,
  };

  return { room, cell };
}

const undercroftEntries = [
  // Floor 1: Westward Flooded Sub-Nave (Entry Buffer -> 24x18 Cloister -> Pre-Boss Shrine Buffer -> 28x24 Boss)
  createUndercroftRoomAndCell({
    coord: 'und_f1_r1',
    floor: 1,
    cellLabel: '1',
    floorCol: 3,
    floorRow: 0,
    title: 'Undercroft B1F Flooded Vestibule',
    bannerTitle: 'CATHEDRAL UNDERCROFT · B1F ENTRY BUFFER [1/4]',
    landmarkLabel: 'SAFE ENTRY BUFFER · B1F POE SHRINE · EAST TO CATHEDRAL (5,0) · WEST TO CLOISTER',
    routes: { E: '5,0', W: 'und_f1_r2' },
    grid: buildBufferRoomGrid16x12({
      theme: 'flooded',
      openDirs: ['E', 'W'],
      hasShrine: true,
      hasConduit: true,
    }),
    ambientTintColor: '#22d3ee',
    safetyTier: 'sanctuary',
    equipmentIds: ['grace_edge', 'hl220_lightburst_lance', 'cl350_litany'],
    gemIds: ['moonstone', 'kyanite', 'demantoid'],
    equipmentDropChance: 0.55,
    scrap: 32,
    isEntryRoom: true,
  }),
  createUndercroftRoomAndCell({
    coord: 'und_f1_r2',
    floor: 1,
    cellLabel: '2',
    floorCol: 2,
    floorRow: 0,
    title: 'Undercroft B1F Submerged Cloister',
    bannerTitle: 'CATHEDRAL UNDERCROFT · B1F SUBMERGED CLOISTER [2/4]',
    landmarkLabel: 'DROWNED NAVE COLONNADE & KNIGHT PATROL',
    routes: { E: 'und_f1_r1', W: 'und_f1_buf' },
    grid: buildCombatRoomGrid24x18({
      theme: 'flooded',
      variant: 'cloister',
      openDirs: ['E', 'W'],
      enemies: [
        { char: 's', x: 7, y: 5 },
        { char: 'K', x: 12, y: 8 },
        { char: 'W', x: 16, y: 12 },
        { char: 's', x: 7, y: 13 },
      ],
    }),
    ambientTintColor: '#22d3ee',
    enemySpawnTypes: { s: 'bog_crawler', W: 'bog_wurm', K: 'camelot_duelist_knight' },
    equipmentIds: ['wz650_prism_lance', 'grace_edge', 'hallowed_scepter'],
    gemIds: ['moonstone', 'kyanite', 'rubellite'],
    equipmentDropChance: 0.62,
    scrap: 38,
  }),
  createUndercroftRoomAndCell({
    coord: 'und_f1_buf',
    floor: 1,
    cellLabel: 'S',
    floorCol: 1,
    floorRow: 0,
    title: 'Undercroft B1F Boss Antechamber',
    bannerTitle: 'CATHEDRAL UNDERCROFT · B1F PRE-BOSS SHRINE [3/4]',
    landmarkLabel: 'SAFE PRE-BOSS BUFFER · LOCAL POE SHRINE · WEST TO B1F CISTERN GUARDIAN',
    routes: { E: 'und_f1_r2', W: 'und_f1_r3' },
    grid: buildBufferRoomGrid16x12({
      theme: 'flooded',
      openDirs: ['E', 'W'],
      hasShrine: true,
    }),
    ambientTintColor: '#22d3ee',
    safetyTier: 'sanctuary',
    equipmentIds: ['wz650_prism_lance', 'grace_edge', 'hallowed_scepter'],
    gemIds: ['moonstone', 'kyanite', 'demantoid'],
    equipmentDropChance: 0.6,
    scrap: 36,
  }),
  createUndercroftRoomAndCell({
    coord: 'und_f1_r3',
    floor: 1,
    cellLabel: 'B',
    floorCol: 0,
    floorRow: 0,
    title: 'Undercroft B1F Cistern Descent',
    bannerTitle: 'CATHEDRAL UNDERCROFT · B1F CISTERN BOSS ARENA [4/4]',
    landmarkLabel: 'B1F GUARDIAN ARENA & CONDUIT TO UNDERCROFT B2F',
    routes: { E: 'und_f1_buf' },
    grid: buildBossArenaGrid28x24({
      theme: 'flooded',
      openDirs: ['E'],
      bossChar: 'K',
      hasConduit: true,
      hasVault: true,
      hasCache: true,
      escorts: [
        { char: 'W', x: 10, y: 6 },
        { char: 's', x: 11, y: 17 },
      ],
    }),
    ambientTintColor: '#22d3ee',
    enemySpawnTypes: { s: 'bog_crawler', W: 'bog_wurm', K: 'camelot_duelist_knight' },
    equipmentIds: ['wz650_prism_lance', 'hl220_lightburst_lance', 'hallowed_scepter'],
    gemIds: ['moonstone', 'kyanite', 'demantoid'],
    equipmentDropChance: 0.68,
    scrap: 44,
    isBossRoom: true,
    descendTargetCoord: 'und_f2_r1',
  }),

  // Floor 2: North-to-South Sluice & Baptistery (Entry Buffer -> 24x18 Switch Vault -> Pre-Boss Shrine Buffer -> 28x24 Boss)
  createUndercroftRoomAndCell({
    coord: 'und_f2_r1',
    floor: 2,
    cellLabel: '1',
    floorCol: 0,
    floorRow: 0,
    title: 'Undercroft B2F Sluice Landing',
    bannerTitle: 'CATHEDRAL UNDERCROFT · B2F ENTRY BUFFER [1/4]',
    landmarkLabel: 'SAFE FLOOR BUFFER · ASCEND CONDUIT TO B1F · SOUTH TO FLOODED BAPTISTERY',
    routes: { S: 'und_f2_r2' },
    grid: buildBufferRoomGrid16x12({
      theme: 'flooded',
      openDirs: ['S'],
      hasShrine: false,
      hasConduit: true,
    }),
    ambientTintColor: '#38bdf8',
    safetyTier: 'sanctuary',
    equipmentIds: ['grace_edge', 'wz200_manacore_staff', 'hallowed_scepter'],
    gemIds: ['moonstone', 'kyanite', 'charoite'],
    equipmentDropChance: 0.65,
    scrap: 42,
    isEntryRoom: true,
    ascendTargetCoord: 'und_f1_r3',
  }),
  createUndercroftRoomAndCell({
    coord: 'und_f2_r2',
    floor: 2,
    cellLabel: '2',
    floorCol: 0,
    floorRow: 1,
    title: 'Undercroft B2F Flooded Baptistery',
    bannerTitle: 'CATHEDRAL UNDERCROFT · B2F FLOODED BAPTISTERY [2/4]',
    landmarkLabel: 'COUNTERWEIGHT FLOODGATE SWITCH & PHASE-SEALED RELIQUARY',
    routes: { N: 'und_f2_r1', S: 'und_f2_buf' },
    grid: buildCombatRoomGrid24x18({
      theme: 'flooded',
      variant: 'switch_vault',
      openDirs: ['N', 'S'],
      enemies: [
        { char: 'W', x: 16, y: 5 },
        { char: 'K', x: 11, y: 9 },
        { char: 's', x: 7, y: 13 },
      ],
    }),
    ambientTintColor: '#38bdf8',
    enemySpawnTypes: { s: 'bog_crawler', W: 'bog_wurm', K: 'camelot_siege_knight' },
    equipmentIds: ['wz200_manacore_staff', 'hallowed_scepter', 'grace_edge'],
    gemIds: ['moonstone', 'kyanite', 'demantoid'],
    equipmentDropChance: 0.7,
    scrap: 50,
  }),
  createUndercroftRoomAndCell({
    coord: 'und_f2_buf',
    floor: 2,
    cellLabel: 'S',
    floorCol: 0,
    floorRow: 2,
    title: 'Undercroft B2F Boss Antechamber',
    bannerTitle: 'CATHEDRAL UNDERCROFT · B2F PRE-BOSS SHRINE [3/4]',
    landmarkLabel: 'SAFE PRE-BOSS BUFFER · LOCAL POE SHRINE · SOUTH TO AQUEDUCT WARDEN',
    routes: { N: 'und_f2_r2', S: 'und_f2_r3' },
    grid: buildBufferRoomGrid16x12({
      theme: 'flooded',
      openDirs: ['N', 'S'],
      hasShrine: true,
    }),
    ambientTintColor: '#38bdf8',
    safetyTier: 'sanctuary',
    equipmentIds: ['wz200_manacore_staff', 'hallowed_scepter', 'grace_edge'],
    gemIds: ['moonstone', 'kyanite', 'demantoid'],
    equipmentDropChance: 0.68,
    scrap: 48,
  }),
  createUndercroftRoomAndCell({
    coord: 'und_f2_r3',
    floor: 2,
    cellLabel: 'B',
    floorCol: 0,
    floorRow: 3,
    title: 'Undercroft B2F Aqueduct Warden',
    bannerTitle: 'CATHEDRAL UNDERCROFT · B2F AQUEDUCT BOSS ARENA [4/4]',
    landmarkLabel: 'B2F WARDEN ARENA & CONDUIT TO UNDERCROFT B3F',
    routes: { N: 'und_f2_buf' },
    grid: buildBossArenaGrid28x24({
      theme: 'flooded',
      openDirs: ['N'],
      bossChar: 'K',
      hasConduit: true,
      hasVault: true,
      escorts: [
        { char: 'W', x: 9, y: 12 },
        { char: 's', x: 18, y: 12 },
      ],
    }),
    ambientTintColor: '#38bdf8',
    enemySpawnTypes: { s: 'bog_crawler', W: 'bog_wurm_queen', K: 'camelot_siege_knight' },
    equipmentIds: ['wz650_prism_lance', 'wz200_manacore_staff', 'hallowed_scepter'],
    gemIds: ['moonstone', 'kyanite', 'rubellite'],
    equipmentDropChance: 0.78,
    scrap: 56,
    isBossRoom: true,
    descendTargetCoord: 'und_f3_r1',
  }),

  // Floor 3: Deep Flooded Vaults (Entry Buffer -> 24x18 Cloister -> Pre-Boss Shrine Buffer -> 28x24 Boss)
  createUndercroftRoomAndCell({
    coord: 'und_f3_r1',
    floor: 3,
    cellLabel: '1',
    floorCol: 3,
    floorRow: 0,
    title: 'Undercroft B3F Deep Vault Landing',
    bannerTitle: 'CATHEDRAL UNDERCROFT · B3F ENTRY BUFFER [1/4]',
    landmarkLabel: 'SAFE FLOOR BUFFER · ASCEND CONDUIT TO B2F · WEST TO DROWNED CHOIR',
    routes: { W: 'und_f3_r2' },
    grid: buildBufferRoomGrid16x12({
      theme: 'flooded',
      openDirs: ['W'],
      hasShrine: false,
      hasConduit: true,
    }),
    ambientTintColor: '#06b6d4',
    safetyTier: 'sanctuary',
    equipmentIds: ['wz650_prism_lance', 'hl220_lightburst_lance', 'hallowed_scepter'],
    gemIds: ['moonstone', 'kyanite', 'rubellite'],
    equipmentDropChance: 0.72,
    scrap: 54,
    isEntryRoom: true,
    ascendTargetCoord: 'und_f2_r3',
  }),
  createUndercroftRoomAndCell({
    coord: 'und_f3_r2',
    floor: 3,
    cellLabel: '2',
    floorCol: 2,
    floorRow: 0,
    title: 'Undercroft B3F Sunken Choir Vault',
    bannerTitle: 'CATHEDRAL UNDERCROFT · B3F SUNKEN CHOIR [2/4]',
    landmarkLabel: 'SUBMERGED CHOIR ARCHES & ABYSSAL GUARD',
    routes: { E: 'und_f3_r1', W: 'und_f3_buf' },
    grid: buildCombatRoomGrid24x18({
      theme: 'flooded',
      variant: 'cloister',
      openDirs: ['E', 'W'],
      enemies: [
        { char: 's', x: 7, y: 4 },
        { char: 'K', x: 12, y: 8 },
        { char: 'W', x: 16, y: 12 },
        { char: 'K', x: 8, y: 13 },
      ],
    }),
    ambientTintColor: '#06b6d4',
    safetyTier: 'abyss',
    enemySpawnTypes: {
      s: 'bog_crawler',
      W: 'bog_wurm',
      K: ['camelot_duelist_knight', 'camelot_siege_knight'],
    },
    equipmentIds: ['wz650_prism_lance', 'wz200_manacore_staff', 'grace_edge'],
    gemIds: ['moonstone', 'kyanite', 'rubellite', 'demantoid'],
    equipmentDropChance: 0.76,
    scrap: 60,
  }),
  createUndercroftRoomAndCell({
    coord: 'und_f3_buf',
    floor: 3,
    cellLabel: 'S',
    floorCol: 1,
    floorRow: 0,
    title: 'Undercroft B3F Boss Antechamber',
    bannerTitle: 'CATHEDRAL UNDERCROFT · B3F PRE-BOSS SHRINE [3/4]',
    landmarkLabel: 'SAFE PRE-BOSS BUFFER · LOCAL POE SHRINE · WEST TO LAKE-GATE WARDEN',
    routes: { E: 'und_f3_r2', W: 'und_f3_r3' },
    grid: buildBufferRoomGrid16x12({
      theme: 'flooded',
      openDirs: ['E', 'W'],
      hasShrine: true,
    }),
    ambientTintColor: '#06b6d4',
    safetyTier: 'sanctuary',
    equipmentIds: ['wz650_prism_lance', 'wz200_manacore_staff', 'grace_edge'],
    gemIds: ['moonstone', 'kyanite', 'rubellite'],
    equipmentDropChance: 0.76,
    scrap: 58,
  }),
  createUndercroftRoomAndCell({
    coord: 'und_f3_r3',
    floor: 3,
    cellLabel: 'B',
    floorCol: 0,
    floorRow: 0,
    title: 'Undercroft B3F Lake-Gate Warden',
    bannerTitle: 'CATHEDRAL UNDERCROFT · B3F LAKE-GATE BOSS ARENA [4/4]',
    landmarkLabel: 'B3F WARDEN ARENA & DESCENT TO B4F LADY OF THE LAKE SANCTUM',
    routes: { E: 'und_f3_buf' },
    grid: buildBossArenaGrid28x24({
      theme: 'flooded',
      openDirs: ['E'],
      bossChar: 'K',
      hasConduit: true,
      hasVault: true,
      hasCache: true,
      escorts: [
        { char: 'W', x: 10, y: 6 },
        { char: 's', x: 11, y: 17 },
      ],
    }),
    ambientTintColor: '#06b6d4',
    safetyTier: 'abyss',
    enemySpawnTypes: { s: 'bog_crawler', W: 'bog_wurm_queen', K: 'camelot_siege_knight' },
    equipmentIds: ['wz650_prism_lance', 'wz200_manacore_staff', 'hallowed_scepter', 'siegebreaker'],
    gemIds: ['moonstone', 'kyanite', 'rubellite', 'demantoid'],
    equipmentDropChance: 0.85,
    scrap: 68,
    isBossRoom: true,
    descendTargetCoord: 'und_f4_r1',
  }),

  // Floor 4: Lake Sanctum Approach (Entry Buffer -> 24x18 Drowned Apse -> Pre-Boss Shrine Buffer -> 2,1 Lady of the Lake)
  createUndercroftRoomAndCell({
    coord: 'und_f4_r1',
    floor: 4,
    cellLabel: '1',
    floorCol: 0,
    floorRow: 0,
    title: 'Undercroft B4F Avalon Threshold',
    bannerTitle: 'CATHEDRAL UNDERCROFT · B4F ENTRY BUFFER [1/3]',
    landmarkLabel: 'SAFE FLOOR BUFFER · ASCEND CONDUIT TO B3F · SOUTH TO DROWNED APSE',
    routes: { S: 'und_f4_r2' },
    grid: buildBufferRoomGrid16x12({
      theme: 'flooded',
      openDirs: ['S'],
      hasShrine: false,
      hasConduit: true,
    }),
    ambientTintColor: '#22d3ee',
    safetyTier: 'sanctuary',
    equipmentIds: ['wz650_prism_lance', 'wz200_manacore_staff', 'hallowed_scepter'],
    gemIds: ['moonstone', 'kyanite', 'rubellite', 'demantoid'],
    equipmentDropChance: 0.8,
    scrap: 64,
    isEntryRoom: true,
    ascendTargetCoord: 'und_f3_r3',
  }),
  createUndercroftRoomAndCell({
    coord: 'und_f4_r2',
    floor: 4,
    cellLabel: '2',
    floorCol: 0,
    floorRow: 1,
    title: 'Undercroft B4F Drowned Apse Crossing',
    bannerTitle: 'CATHEDRAL UNDERCROFT · B4F DROWNED APSE [2/3]',
    landmarkLabel: 'ABYSSAL APSE GAUNTLET · SOUTH TO LADY OF THE LAKE SHRINE BUFFER',
    routes: { N: 'und_f4_r1', S: 'und_f4_buf' },
    grid: buildCombatRoomGrid24x18({
      theme: 'flooded',
      variant: 'cloister',
      openDirs: ['N', 'S'],
      enemies: [
        { char: 's', x: 7, y: 5 },
        { char: 'K', x: 12, y: 8 },
        { char: 'W', x: 16, y: 12 },
      ],
    }),
    ambientTintColor: '#22d3ee',
    safetyTier: 'abyss',
    enemySpawnTypes: { s: 'bog_crawler', W: 'bog_wurm', K: 'camelot_duelist_knight' },
    equipmentIds: ['wz650_prism_lance', 'hl220_lightburst_lance', 'hallowed_scepter'],
    gemIds: ['moonstone', 'rubellite', 'kyanite'],
    equipmentDropChance: 0.85,
    scrap: 72,
  }),
  createUndercroftRoomAndCell({
    coord: 'und_f4_buf',
    floor: 4,
    cellLabel: 'S',
    floorCol: 0,
    floorRow: 2,
    title: 'Undercroft B4F Avalon Sanctum Antechamber',
    bannerTitle: 'CATHEDRAL UNDERCROFT · B4F PRE-BOSS SHRINE [3/3]',
    landmarkLabel: 'SAFE PRE-BOSS BUFFER · LOCAL POE SHRINE · SOUTH TO LADY OF THE LAKE (2,1)',
    routes: { N: 'und_f4_r2', S: '2,1' },
    grid: buildBufferRoomGrid16x12({
      theme: 'flooded',
      openDirs: ['N', 'S'],
      hasShrine: true,
    }),
    ambientTintColor: '#22d3ee',
    safetyTier: 'sanctuary',
    equipmentIds: ['wz650_prism_lance', 'hl220_lightburst_lance', 'hallowed_scepter'],
    gemIds: ['moonstone', 'rubellite', 'kyanite'],
    equipmentDropChance: 0.85,
    scrap: 72,
  }),
];

function groupUndercroftFloors(cells: DungeonRoomCellSpec[]): DungeonFloorDefinition[] {
  return [
    {
      floor: 1,
      title: 'B1F Flooded Sub-Nave (West of Cathedral 5,0)',
      floorLayout: 'linear_h_rl',
      gridCols: 4,
      gridRows: 1,
      rooms: cells.filter((c) => c.floor === 1),
    },
    {
      floor: 2,
      title: 'B2F Submerged Sluice & Baptistery',
      floorLayout: 'linear_v_bt',
      gridCols: 1,
      gridRows: 4,
      rooms: cells.filter((c) => c.floor === 2),
    },
    {
      floor: 3,
      title: 'B3F Deep Reliquary Vaults',
      floorLayout: 'linear_h_rl',
      gridCols: 4,
      gridRows: 1,
      rooms: cells.filter((c) => c.floor === 3),
    },
    {
      floor: 4,
      title: 'B4F Avalon Threshold -> Lady of the Lake Arena (2,1)',
      floorLayout: 'linear_v_bt',
      gridCols: 1,
      gridRows: 3,
      rooms: cells.filter((c) => c.floor === 4),
    },
  ];
}

/**
 * Canonical `DungeonMapSpec` for the 4-Floor Cathedral Undercroft (`dng_undercroft`).
 */
export const UNDERCROFT_DUNGEON_SPEC: DungeonMapSpec = {
  dungeonId: 'dng_undercroft',
  name: 'Cathedral Undercroft (4-Floor Dungeon)',
  mode: 'dungeon',
  layout: 'linear',
  surfaceRoomCoord: '5,0',
  floors: groupUndercroftFloors(undercroftEntries.map((e) => e.cell)),
};

/**
 * Ordered list of all 15 Cathedral Undercroft `DungeonRoomCellSpec` entries.
 */
export const UNDERCROFT_DUNGEON_CELLS: readonly DungeonRoomCellSpec[] = undercroftEntries.map(
  (e) => e.cell
);

/**
 * Ordered list of all 15 Cathedral Undercroft `RoomDefinition` entries (`und_f1_r1`..`und_f4_buf`).
 */
export const UNDERCROFT_DUNGEON_ROOMS: readonly RoomDefinition[] = undercroftEntries.map(
  (e) => e.room
);

/**
 * Individual `RoomDefinition` exports for the 15 Cathedral Undercroft chambers, auto-discovered by `database/world/index.ts`.
 */
export const [
  roomUndF1R1,
  roomUndF1R2,
  roomUndF1Buf,
  roomUndF1R3,
  roomUndF2R1,
  roomUndF2R2,
  roomUndF2Buf,
  roomUndF2R3,
  roomUndF3R1,
  roomUndF3R2,
  roomUndF3Buf,
  roomUndF3R3,
  roomUndF4R1,
  roomUndF4R2,
  roomUndF4Buf,
] = undercroftEntries.map((e) => e.room);

/**
 * Canonical database definition for `mapCathedralUndercroft` (`Cathedral Undercroft — 4-Floor Dungeon`, id `'map_cathedral_undercroft'`, scope `'local'`).
 */
export const mapCathedralUndercroft: MapDefinition = {
  id: 'map_cathedral_undercroft',
  name: 'Cathedral Undercroft (4-Floor Dungeon)',
  title: '4-Floor Flooded Cathedral Undercroft & Lady of the Lake Sanctum (5,0 -> 2,1)',
  scope: 'local',
  areaId: 'camelot_border_town',
  biomeId: 'belldor_bog',
  specStatus: 'LOCKED',
  docRef: 'INDEX.md',
  description:
    'A 4-floor flooded subterranean dungeon entered freely from the West flank of the Cathedral Main Floor (5,0). Every floor opens with a safe 16x12 entry buffer, expands into 24x18 flooded combat chambers, stages a safe 16x12 pre-boss Shrine antechamber before each 28x24 floor boss, and descends into the 40x30 Flooded Amphitheater of The Lady of the Lake (2,1).',
  localRoomCoords: [...undercroftEntries.map((e) => e.room.coord), '2,1'],
  globalRoomSlots: [],
  connectedMapIds: ['map_border_town_cathedral'],
  dungeonSpec: UNDERCROFT_DUNGEON_SPEC,
  zoneFeatures: [
    { name: 'B1F Flooded Sub-Nave (West of Cathedral 5,0)', status: 'LOCKED', coord: 'und_f1_r1' },
    { name: 'B2F Submerged Sluice & Counterweight Baptistery', status: 'LOCKED', coord: 'und_f2_r1' },
    { name: 'B3F Deep Reliquary Vaults', status: 'LOCKED', coord: 'und_f3_r1' },
    { name: 'B4F Avalon Threshold -> Lady of the Lake Sanctum (2,1)', status: 'LOCKED', coord: '2,1' },
  ],
};
