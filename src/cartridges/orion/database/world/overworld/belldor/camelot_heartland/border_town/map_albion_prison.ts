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

interface PrisonRoomArgs {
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
  isFinalRoom?: boolean;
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

function createPrisonRoomAndCell(args: PrisonRoomArgs): {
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
    mapId: 'map_albion_prison',
    areaId: 'camelot_border_town',
    regionId: 'region_belldor_outskirts',
    biomeId: 'camelot_border_town',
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
        args.safetyTier === 'sanctuary' ? 0.42 : args.floor === 1 ? 0.52 : 0.62,
      cornerShadowIntensity:
        args.safetyTier === 'sanctuary' ? 0.62 : args.floor === 1 ? 0.74 : 0.84,
      playerVisionRadiusPx: args.isBossRoom ? 96 : 88,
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
        { itemId: 'demantoid_flask', count: 1 },
        ...(args.isBossRoom ? [{ itemId: 'grail_water', count: 2 }] : []),
      ],
      toast: `LOOTED ${args.title.toUpperCase()}: +${args.scrap} SCRAP & PRISON SUPPLIES`,
    },
  };

  const cell: DungeonRoomCellSpec = {
    coord: args.coord,
    dungeonId: 'dng_albion_prison',
    floor: args.floor,
    cellLabel: args.cellLabel,
    floorCol: args.floorCol,
    floorRow: args.floorRow,
    title: args.title,
    isEntryRoom: args.isEntryRoom,
    isBossRoom: args.isBossRoom,
    isFinalRoom: args.isFinalRoom,
    ascendTargetCoord: args.ascendTargetCoord,
    descendTargetCoord: args.descendTargetCoord,
  };

  return { room, cell };
}

const prisonEntries = [
  // Floor 1: Iron Cellblock Ward (gated South of Border Town 4,0 by East Ravine Orc War Chief)
  createPrisonRoomAndCell({
    coord: 'prison_f1_r1',
    floor: 1,
    cellLabel: '1',
    floorCol: 0,
    floorRow: 0,
    title: 'Albion Prison B1F Gatehouse',
    bannerTitle: 'ALBION PRISON · B1F ENTRY BUFFER [1/5]',
    landmarkLabel:
      'SAFE ENTRY BUFFER · B1F POE SHRINE · NORTH TO BORDER TOWN (4,0) · EAST CELLBLOCK · SOUTH VAULT',
    routes: { N: '4,0', E: 'prison_f1_r2', S: 'prison_f1_r3' },
    grid: buildBufferRoomGrid16x12({
      theme: 'prison',
      openDirs: ['N', 'E', 'S'],
      hasShrine: true,
      hasConduit: true,
    }),
    ambientTintColor: '#f59e0b',
    safetyTier: 'sanctuary',
    equipmentIds: ['m350_mauler', 'siegebreaker', 'm450_pilum', 'tig_edge'],
    gemIds: ['carnelian', 'hematite', 'titanite'],
    equipmentDropChance: 0.62,
    scrap: 40,
    isEntryRoom: true,
  }),
  createPrisonRoomAndCell({
    coord: 'prison_f1_r2',
    floor: 1,
    cellLabel: '2',
    floorCol: 1,
    floorRow: 0,
    title: 'Albion Prison B1F East Cellblock',
    bannerTitle: 'ALBION PRISON · B1F EAST CELLBLOCK [2/5]',
    landmarkLabel: 'IRON STOCKADE CELLS & ORC GAOLERS',
    routes: { W: 'prison_f1_r1', S: 'prison_f1_buf' },
    grid: buildCombatRoomGrid24x18({
      theme: 'prison',
      variant: 'vault',
      openDirs: ['W', 'S'],
      enemies: [
        { char: 'o', x: 7, y: 5 },
        { char: 's', x: 16, y: 5 },
        { char: 'o', x: 15, y: 12 },
        { char: 's', x: 8, y: 13 },
      ],
    }),
    ambientTintColor: '#f59e0b',
    enemySpawnTypes: { o: 'orc_warrior', s: 'orc_scout' },
    equipmentIds: ['siegebreaker', 'sv18_serpent', 'sr440_shadowfang', 'm450_pilum'],
    gemIds: ['carnelian', 'demantoid', 'titanite'],
    equipmentDropChance: 0.68,
    scrap: 48,
  }),
  createPrisonRoomAndCell({
    coord: 'prison_f1_r3',
    floor: 1,
    cellLabel: '3',
    floorCol: 0,
    floorRow: 1,
    title: 'Albion Prison B1F Warden Vault',
    bannerTitle: 'ALBION PRISON · B1F WARDEN VAULT [3/5]',
    landmarkLabel: 'COUNTERWEIGHT CELL LOCK & PHASE-SEALED ARMORY',
    routes: { N: 'prison_f1_r1', E: 'prison_f1_buf' },
    grid: buildCombatRoomGrid24x18({
      theme: 'prison',
      variant: 'switch_vault',
      openDirs: ['N', 'E'],
      enemies: [
        { char: 'K', x: 12, y: 9 },
        { char: 's', x: 7, y: 12 },
        { char: 's', x: 16, y: 12 },
      ],
    }),
    ambientTintColor: '#f59e0b',
    enemySpawnTypes: { K: 'camelot_duelist_knight', s: 'orc_scout' },
    equipmentIds: ['rs450_radiant_projector', 'hl220_lightburst_lance', 's6_phantom_edge'],
    gemIds: ['moonstone', 'titanite', 'rubellite'],
    equipmentDropChance: 0.72,
    scrap: 54,
  }),
  createPrisonRoomAndCell({
    coord: 'prison_f1_buf',
    floor: 1,
    cellLabel: 'S',
    floorCol: 1,
    floorRow: 1,
    title: 'Albion Prison B1F Gaoler Antechamber',
    bannerTitle: 'ALBION PRISON · B1F PRE-BOSS SHRINE [4/5]',
    landmarkLabel: 'SAFE PRE-BOSS BUFFER · LOCAL POE SHRINE · EAST TO HEAD GAOLER ARENA',
    routes: { N: 'prison_f1_r2', W: 'prison_f1_r3', E: 'prison_f1_r4' },
    grid: buildBufferRoomGrid16x12({
      theme: 'prison',
      openDirs: ['N', 'W', 'E'],
      hasShrine: true,
    }),
    ambientTintColor: '#f59e0b',
    safetyTier: 'sanctuary',
    equipmentIds: ['siegebreaker', 'rs450_radiant_projector', 'hallowed_scepter'],
    gemIds: ['moonstone', 'titanite', 'carnelian'],
    equipmentDropChance: 0.72,
    scrap: 50,
  }),
  createPrisonRoomAndCell({
    coord: 'prison_f1_r4',
    floor: 1,
    cellLabel: 'B',
    floorCol: 2,
    floorRow: 1,
    title: 'Albion Prison B1F Gaoler Descent',
    bannerTitle: 'ALBION PRISON · B1F HEAD GAOLER BOSS ARENA [5/5]',
    landmarkLabel: 'HEAD GAOLER ARENA & DESCENT CONDUIT TO B2F OUBLIETTE',
    routes: { W: 'prison_f1_buf' },
    grid: buildBossArenaGrid28x24({
      theme: 'prison',
      openDirs: ['W'],
      bossChar: 'K',
      hasConduit: true,
      hasVault: true,
      escorts: [
        { char: 'o', x: 11, y: 6 },
        { char: 's', x: 17, y: 17 },
      ],
    }),
    ambientTintColor: '#f59e0b',
    enemySpawnTypes: { K: 'camelot_siege_knight', o: 'orc_warrior', s: 'orc_scout' },
    equipmentIds: ['siegebreaker', 'rs450_radiant_projector', 'hallowed_scepter'],
    gemIds: ['moonstone', 'titanite', 'carnelian'],
    equipmentDropChance: 0.8,
    scrap: 62,
    isBossRoom: true,
    descendTargetCoord: 'prison_f2_r1',
  }),

  // Floor 2: Flooded Oubliette & Bog Wurm Hivelord Arena (Entry Buffer -> 24x18 -> 24x18 -> Pre-Boss Shrine Buffer -> 28x24 Boss)
  createPrisonRoomAndCell({
    coord: 'prison_f2_r1',
    floor: 2,
    cellLabel: '1',
    floorCol: 0,
    floorRow: 0,
    title: 'Albion Prison B2F Oubliette Landing',
    bannerTitle: 'ALBION PRISON · B2F ENTRY BUFFER [1/5]',
    landmarkLabel: 'SAFE FLOOR BUFFER · ASCEND CONDUIT TO B1F · EAST TO FLOODED DRAINS',
    routes: { E: 'prison_f2_r2' },
    grid: buildBufferRoomGrid16x12({
      theme: 'ossuary',
      openDirs: ['E'],
      hasShrine: false,
      hasConduit: true,
    }),
    ambientTintColor: '#f43f5e',
    safetyTier: 'sanctuary',
    equipmentIds: ['wz650_prism_lance', 'cl500_absolution', 'hallowed_scepter'],
    gemIds: ['rubellite', 'demantoid', 'kyanite'],
    equipmentDropChance: 0.74,
    scrap: 56,
    isEntryRoom: true,
    ascendTargetCoord: 'prison_f1_r4',
  }),
  createPrisonRoomAndCell({
    coord: 'prison_f2_r2',
    floor: 2,
    cellLabel: '2',
    floorCol: 1,
    floorRow: 0,
    title: 'Albion Prison B2F Collapsed Sewer',
    bannerTitle: 'ALBION PRISON · B2F COLLAPSED SEWER [2/5]',
    landmarkLabel: 'CORROSIVE DRAINAGE CHANNELS & BOG WURM BROOD',
    routes: { W: 'prison_f2_r1', E: 'prison_f2_r3' },
    grid: buildCombatRoomGrid24x18({
      theme: 'ossuary',
      variant: 'cloister',
      openDirs: ['W', 'E'],
      enemies: [
        { char: 'W', x: 8, y: 5 },
        { char: 's', x: 16, y: 5 },
        { char: 's', x: 8, y: 12 },
        { char: 'W', x: 16, y: 12 },
      ],
    }),
    ambientTintColor: '#f43f5e',
    safetyTier: 'abyss',
    enemySpawnTypes: { W: 'bog_wurm', s: 'bog_crawler' },
    equipmentIds: ['wz650_prism_lance', 'wz800_arclight_cannon', 'grace_edge', 'vx700_ghost_rail', 'sr910_longshot'],
    gemIds: ['rubellite', 'kyanite', 'demantoid'],
    equipmentDropChance: 0.78,
    scrap: 64,
  }),
  createPrisonRoomAndCell({
    coord: 'prison_f2_r3',
    floor: 2,
    cellLabel: '3',
    floorCol: 2,
    floorRow: 0,
    title: 'Albion Prison B2F Execution Gallery',
    bannerTitle: 'ALBION PRISON · B2F EXECUTION GALLERY [3/5]',
    landmarkLabel: 'CHITIN-CRUSTED GARRISON GALLERY (EAST TO HIVELORD SHRINE BUFFER)',
    routes: { W: 'prison_f2_r2', E: 'prison_f2_buf' },
    grid: buildCombatRoomGrid24x18({
      theme: 'ossuary',
      variant: 'vault',
      openDirs: ['W', 'E'],
      enemies: [
        { char: 'o', x: 7, y: 5 },
        { char: 'W', x: 16, y: 5 },
        { char: 's', x: 8, y: 12 },
        { char: 'o', x: 16, y: 12 },
      ],
    }),
    ambientTintColor: '#f43f5e',
    safetyTier: 'abyss',
    enemySpawnTypes: { W: 'bog_wurm', o: 'orc_warrior', s: 'bog_crawler' },
    equipmentIds: ['wz800_arclight_cannon', 'cl700_sanctifier', 'siegebreaker', 'm520_siege_mortar', 'cl850_tempest'],
    gemIds: ['rubellite', 'demantoid', 'titanite', 'moonstone'],
    equipmentDropChance: 0.85,
    scrap: 72,
  }),
  createPrisonRoomAndCell({
    coord: 'prison_f2_buf',
    floor: 2,
    cellLabel: 'S',
    floorCol: 3,
    floorRow: 0,
    title: 'Albion Prison B2F Hivelord Antechamber',
    bannerTitle: 'ALBION PRISON · B2F PRE-BOSS SHRINE [4/5]',
    landmarkLabel: 'SAFE PRE-BOSS BUFFER · LOCAL POE SHRINE · EAST TO BOG WURM HIVELORD PIT',
    routes: { W: 'prison_f2_r3', E: 'prison_f2_r4' },
    grid: buildBufferRoomGrid16x12({
      theme: 'ossuary',
      openDirs: ['W', 'E'],
      hasShrine: true,
    }),
    ambientTintColor: '#f43f5e',
    safetyTier: 'sanctuary',
    equipmentIds: ['wz800_arclight_cannon', 'cl700_sanctifier', 'siegebreaker'],
    gemIds: ['rubellite', 'demantoid', 'titanite'],
    equipmentDropChance: 0.85,
    scrap: 70,
  }),
  createPrisonRoomAndCell({
    coord: 'prison_f2_r4',
    floor: 2,
    cellLabel: 'B',
    floorCol: 4,
    floorRow: 0,
    title: 'Albion Oubliette Hive Pit (Bog Wurm Hivelord)',
    bannerTitle: 'ALBION PRISON · B2F BOG WURM HIVELORD ARENA [5/5]',
    landmarkLabel: 'APEX BOSS: BOG WURM HIVELORD & SURFACE EXTRACT CONDUIT TO BORDER TOWN',
    routes: { W: 'prison_f2_buf' },
    grid: buildBossArenaGrid28x24({
      theme: 'ossuary',
      openDirs: ['W'],
      bossChar: 'W',
      hasConduit: true,
      hasVault: true,
      escorts: [
        { char: 's', x: 11, y: 6 },
        { char: 's', x: 17, y: 17 },
      ],
    }),
    ambientTintColor: '#f43f5e',
    safetyTier: 'abyss',
    enemySpawnTypes: { W: 'bog_wurm_hivelord', s: 'bog_crawler' },
    equipmentIds: [
      'wz800_arclight_cannon',
      'cl700_sanctifier',
      'wz650_prism_lance',
      'siegebreaker',
      'hallowed_scepter',
      'arc900_nova_howitzer',
      'arc950_starfall',
    ],
    gemIds: ['rubellite', 'demantoid', 'titanite', 'moonstone', 'kyanite'],
    equipmentDropChance: 1.0,
    scrap: 120,
    isBossRoom: true,
    isFinalRoom: true,
  }),
];

function groupPrisonFloors(cells: DungeonRoomCellSpec[]): DungeonFloorDefinition[] {
  return [
    {
      floor: 1,
      title: 'B1F Iron Cellblock Ward (South of Border Town 4,0)',
      floorLayout: 'linear_h_lr',
      gridCols: 3,
      gridRows: 2,
      rooms: cells.filter((c) => c.floor === 1),
    },
    {
      floor: 2,
      title: 'B2F Flooded Oubliette -> Bog Wurm Hivelord Pit',
      floorLayout: 'linear_h_lr',
      gridCols: 5,
      gridRows: 1,
      rooms: cells.filter((c) => c.floor === 2),
    },
  ];
}

/**
 * Canonical `DungeonMapSpec` for the 2-Floor Albion Prison (`dng_albion_prison`).
 */
export const ALBION_PRISON_DUNGEON_SPEC: DungeonMapSpec = {
  dungeonId: 'dng_albion_prison',
  name: 'Albion Prison (2-Floor Dungeon)',
  mode: 'dungeon',
  layout: 'linear',
  surfaceRoomCoord: '4,0',
  floors: groupPrisonFloors(prisonEntries.map((e) => e.cell)),
};

/**
 * Ordered list of all 10 Albion Prison `DungeonRoomCellSpec` entries.
 */
export const ALBION_PRISON_DUNGEON_CELLS: readonly DungeonRoomCellSpec[] = prisonEntries.map(
  (e) => e.cell
);

/**
 * Ordered list of all 10 Albion Prison `RoomDefinition` entries (`prison_f1_r1`..`prison_f2_r4`).
 */
export const ALBION_PRISON_DUNGEON_ROOMS: readonly RoomDefinition[] = prisonEntries.map(
  (e) => e.room
);

/**
 * Individual `RoomDefinition` exports for the 10 Albion Prison chambers, auto-discovered by `database/world/index.ts`.
 */
export const [
  roomPrisonF1R1,
  roomPrisonF1R2,
  roomPrisonF1R3,
  roomPrisonF1Buf,
  roomPrisonF1R4,
  roomPrisonF2R1,
  roomPrisonF2R2,
  roomPrisonF2R3,
  roomPrisonF2Buf,
  roomPrisonF2R4,
] = prisonEntries.map((e) => e.room);

/**
 * Canonical database definition for `mapAlbionPrison` (`Albion Prison — 2-Floor Dungeon`, id `'map_albion_prison'`, scope `'local'`).
 */
export const mapAlbionPrison: MapDefinition = {
  id: 'map_albion_prison',
  name: 'Albion Prison (2-Floor Dungeon)',
  title: '2-Floor Iron Cellblock & Oubliette Hive Pit (South of Border Town 4,0)',
  scope: 'local',
  areaId: 'camelot_border_town',
  biomeId: 'camelot_border_town',
  specStatus: 'LOCKED',
  docRef: 'INDEX.md',
  description:
    'A 2-floor subterranean gaol located directly South of Border Town (4,0), sealed until the Orc War Chief of the East Ravine (1,0) is defeated. Opens with safe 16x12 floor buffers, expands into 24x18 cellblock and oubliette chambers, and places safe 16x12 pre-boss Shrine antechambers before the 28x24 Head Gaoler and Bog Wurm Hivelord arenas.',
  localRoomCoords: prisonEntries.map((e) => e.room.coord),
  globalRoomSlots: [],
  connectedMapIds: ['map_border_town_market'],
  dungeonSpec: ALBION_PRISON_DUNGEON_SPEC,
  zoneFeatures: [
    {
      name: 'B1F Iron Cellblock Ward (Gated by East Ravine Orc War Chief)',
      status: 'LOCKED',
      coord: 'prison_f1_r1',
    },
    {
      name: 'B2F Flooded Oubliette & Bog Wurm Hivelord Arena',
      status: 'LOCKED',
      coord: 'prison_f2_r4',
    },
  ],
};
