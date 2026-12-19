/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  AetherCardinalDir,
  DungeonFloorDefinition,
  DungeonMapSpec,
  DungeonRoomCellSpec,
  KeyNodeRouteDescriptor,
  MapDefinition,
  RoomDefinition,
} from '../../../../../../types';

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
  safetyTier?: 'hazard' | 'abyss';
  enemySpawnTypes?: Record<string, string>;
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
      ambientDarkness: args.floor === 1 ? 0.52 : 0.62,
      cornerShadowIntensity: args.floor === 1 ? 0.74 : 0.84,
      playerVisionRadiusPx: args.isBossRoom ? 96 : 86,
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

const PRISON_TPL_F1_GATEHOUSE: string[] = [
  '######::::######',
  '#;;P;H.::..;P;;#',
  '#;;;;::::::;;;;#',
  '#;;s;..::..;;;;#',
  '#;;;;::Q:::;;###',
  '#;;P;:::::::::::',
  '#;;;;:::::::::::',
  '#;;;;::P:::;;###',
  '#;;o;..::..;;;;#',
  '#;;P;..::..;P;;#',
  '#;;;;..::..;;;;#',
  '######::::######',
];

const PRISON_TPL_F1_CELLBLOCK: string[] = [
  '################',
  '#;;P;##::##;P;;#',
  '#;;C;#::::#;s;;#',
  '#;;##::P:::##;;#',
  '###..::::::..;;#',
  ':::::::::o::;;;#',
  '::::::::::::;;;#',
  '###..::P:::..;;#',
  '#;;;;..::..;o;;#',
  '#;;P;..::..;P;;#',
  '#;;;;..::..;;;;#',
  '######::::######',
];

const PRISON_TPL_F1_TORTURE_VAULT: string[] = [
  '######::::######',
  '#%C%;..::..;!;;#',
  '#%%%;..::..;P;;#',
  '#;;;;::P:::;;;;#',
  '#;;##::::::..###',
  '#;;;;::K::::::::',
  '#;;;;:::::::::::',
  '#;;##::P:::..###',
  '#;;s;::::::;;;;#',
  '#;;P;::::::;P;;#',
  '#;;;;;;;;;;;;;;#',
  '################',
];

const PRISON_TPL_F1_GAOLER_DESCENT: string[] = [
  '######::::######',
  '#;;P;H.::..;P;;#',
  '#;;;;..::..;;;;#',
  '#;;o;::P:::;s;;#',
  '###..::::::;;;;#',
  ':::::::K:::;Q;;#',
  ':::::::P:::;;;;#',
  '###..::::::;;;;#',
  '#;;;;::V:::;;;;#',
  '#;;P;::::::;P;;#',
  '#;;;;;;;;;;;;;;#',
  '################',
];

const PRISON_TPL_F2_OUBLIETTE_ENTRY: string[] = [
  '################',
  '#~~P~::::::~P~~#',
  '#~~~~::::::~~~~#',
  '#~~~~::Q:::~~~~#',
  '#~~P~::::::..###',
  '#~~~~:::::::::::',
  '#~~~~:::::::::::',
  '#~~P~::::::..###',
  '#~~s~::::::~~~~#',
  '#~~P~::::::~P~~#',
  '#~~~~~~~~~~~~~~#',
  '################',
];

const PRISON_TPL_F2_SEWER_DRAIN: string[] = [
  '################',
  '#~~P~~~~~~~;P~~#',
  '#~~~~..::..~~~~#',
  '#~~W~::P:::~s~~#',
  '###..::::::..###',
  '::::::::::::::::',
  '::::::::::::::::',
  '###..::P:::..###',
  '#~~s~::::::~W~~#',
  '#~~P~~~~~~~;P~~#',
  '#~~~~~~~~~~~~~~#',
  '################',
];

const PRISON_TPL_F2_EXECUTION_HALL: string[] = [
  '################',
  '#~~P~;C;;;;~P~~#',
  '#~~~~;####;~~~~#',
  '#~~o~::::::~W~~#',
  '###..::P:::..###',
  '::::::::::::::::',
  '::::::::::::::::',
  '###..::P:::..###',
  '#~~s~::::::~o~~#',
  '#~~P~;;;;;;~P~~#',
  '#~~~~~~~~~~~~~~#',
  '################',
];

const PRISON_TPL_F2_HIVELORD_PIT: string[] = [
  '########################',
  '#~~P~~~~~~~~~~~~~~~~P~~#',
  '#~~~~~;;::::::::;;~~~~~#',
  '#~~~~;;::P::::P::;;~~~~#',
  '#~~~;;::::::::::::;;~~~#',
  '#~~;;::::::s:::::::;;~~#',
  '#~~;::P::::::::::P::;~~#',
  '###H:::::::::::::::::;~#',
  ':::::::P::::::::P:::Q;~#',
  '::::::::::::W::::::V:;~#',
  '###::::::::::::::::::;~#',
  '#~~;::P::::::::::P::;~~#',
  '#~~;;::::::s:::::::;;~~#',
  '#~~~;;::::::::::::;;~~~#',
  '#~~~~;;::P::::P::;;~~~~#',
  '#~~~~~;;::::::::;;~~~~~#',
  '#~~P~~~~~~~~~~~~~~~~P~~#',
  '########################',
];

const prisonEntries = [
  // Floor 1: 2x2 Iron Cellblock Ward (gated South of Border Town 4,0 by East Ravine Orc War Chief)
  createPrisonRoomAndCell({
    coord: 'prison_f1_r1',
    floor: 1,
    cellLabel: '1',
    floorCol: 0,
    floorRow: 0,
    title: 'Albion Prison B1F Gatehouse',
    bannerTitle: 'ALBION PRISON · B1F IRON GATEHOUSE [1/4]',
    landmarkLabel: 'NORTH TO BORDER TOWN (4,0) · LOCAL SHRINE · EAST CELLBLOCK · SOUTH VAULT',
    routes: { N: '4,0', E: 'prison_f1_r2', S: 'prison_f1_r3' },
    grid: PRISON_TPL_F1_GATEHOUSE,
    ambientTintColor: '#f59e0b',
    enemySpawnTypes: { o: 'orc_warrior', s: 'orc_scout' },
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
    bannerTitle: 'ALBION PRISON · B1F EAST CELLBLOCK [2/4]',
    landmarkLabel: 'IRON STOCKADE CELLS & ORC GAOLERS',
    routes: { W: 'prison_f1_r1', S: 'prison_f1_r4' },
    grid: PRISON_TPL_F1_CELLBLOCK,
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
    bannerTitle: 'ALBION PRISON · B1F WARDEN VAULT [3/4]',
    landmarkLabel: 'COUNTERWEIGHT CELL LOCK & PHASE-SEALED ARMORY',
    routes: { N: 'prison_f1_r1', E: 'prison_f1_r4' },
    grid: PRISON_TPL_F1_TORTURE_VAULT,
    ambientTintColor: '#f59e0b',
    enemySpawnTypes: { K: 'camelot_knight', s: 'orc_scout' },
    equipmentIds: ['rs450_radiant_projector', 'hl220_lightburst_lance', 's6_phantom_edge'],
    gemIds: ['moonstone', 'titanite', 'rubellite'],
    equipmentDropChance: 0.72,
    scrap: 54,
  }),
  createPrisonRoomAndCell({
    coord: 'prison_f1_r4',
    floor: 1,
    cellLabel: '4',
    floorCol: 1,
    floorRow: 1,
    title: 'Albion Prison B1F Gaoler Descent',
    bannerTitle: 'ALBION PRISON · B1F GAOLER DESCENT [4/4]',
    landmarkLabel: 'HEAD GAOLER & DESCENT CONDUIT TO B2F OUBLIETTE',
    routes: { N: 'prison_f1_r2', W: 'prison_f1_r3' },
    grid: PRISON_TPL_F1_GAOLER_DESCENT,
    ambientTintColor: '#f59e0b',
    enemySpawnTypes: { K: 'camelot_knight', o: 'orc_warrior', s: 'orc_scout' },
    equipmentIds: ['siegebreaker', 'rs450_radiant_projector', 'hallowed_scepter'],
    gemIds: ['moonstone', 'titanite', 'carnelian'],
    equipmentDropChance: 0.8,
    scrap: 62,
    isBossRoom: true,
    descendTargetCoord: 'prison_f2_r1',
  }),

  // Floor 2: Flooded Oubliette & Bog Wurm Hivelord Arena (1 -> 2 -> 3 -> 4)
  createPrisonRoomAndCell({
    coord: 'prison_f2_r1',
    floor: 2,
    cellLabel: '1',
    floorCol: 0,
    floorRow: 0,
    title: 'Albion Prison B2F Oubliette Landing',
    bannerTitle: 'ALBION PRISON · B2F OUBLIETTE LANDING [1/4]',
    landmarkLabel: 'ASCEND CONDUIT TO B1F · EAST TO FLOODED DRAINS',
    routes: { E: 'prison_f2_r2' },
    grid: PRISON_TPL_F2_OUBLIETTE_ENTRY,
    ambientTintColor: '#f43f5e',
    enemySpawnTypes: { s: 'bog_crawler' },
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
    bannerTitle: 'ALBION PRISON · B2F COLLAPSED SEWER [2/4]',
    landmarkLabel: 'CORROSIVE DRAINAGE CHANNELS & BOG WURM BROOD',
    routes: { W: 'prison_f2_r1', E: 'prison_f2_r3' },
    grid: PRISON_TPL_F2_SEWER_DRAIN,
    ambientTintColor: '#f43f5e',
    safetyTier: 'abyss',
    enemySpawnTypes: { W: 'bog_wurm', s: 'bog_crawler' },
    equipmentIds: ['wz650_prism_lance', 'wz800_arclight_cannon', 'grace_edge'],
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
    bannerTitle: 'ALBION PRISON · B2F EXECUTION GALLERY [3/4]',
    landmarkLabel: 'CHITIN-CRUSTED ANTECHAMBER (EAST TO BOG WURM HIVELORD PIT)',
    routes: { W: 'prison_f2_r2', E: 'prison_f2_r4' },
    grid: PRISON_TPL_F2_EXECUTION_HALL,
    ambientTintColor: '#f43f5e',
    safetyTier: 'abyss',
    enemySpawnTypes: { W: 'bog_wurm', o: 'orc_warrior', s: 'bog_crawler' },
    equipmentIds: ['wz800_arclight_cannon', 'cl700_sanctifier', 'siegebreaker'],
    gemIds: ['rubellite', 'demantoid', 'titanite', 'moonstone'],
    equipmentDropChance: 0.85,
    scrap: 72,
  }),
  createPrisonRoomAndCell({
    coord: 'prison_f2_r4',
    floor: 2,
    cellLabel: '4',
    floorCol: 3,
    floorRow: 0,
    title: 'Albion Oubliette Hive Pit (Bog Wurm Hivelord)',
    bannerTitle: 'ALBION PRISON · B2F BOG WURM HIVELORD ARENA [4/4]',
    landmarkLabel: 'APEX BOSS: BOG WURM HIVELORD & SURFACE EXTRACT CONDUIT TO BORDER TOWN',
    routes: { W: 'prison_f2_r3' },
    grid: PRISON_TPL_F2_HIVELORD_PIT,
    ambientTintColor: '#f43f5e',
    safetyTier: 'abyss',
    enemySpawnTypes: { W: 'bog_wurm_hivelord', s: 'bog_crawler' },
    equipmentIds: [
      'wz800_arclight_cannon',
      'cl700_sanctifier',
      'wz650_prism_lance',
      'siegebreaker',
      'hallowed_scepter',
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
      floorLayout: 'roundhouse_3x3',
      gridCols: 2,
      gridRows: 2,
      rooms: cells.filter((c) => c.floor === 1),
    },
    {
      floor: 2,
      title: 'B2F Flooded Oubliette -> Bog Wurm Hivelord Pit',
      floorLayout: 'linear_h_lr',
      gridCols: 4,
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
 * Ordered list of all 8 Albion Prison `DungeonRoomCellSpec` entries.
 */
export const ALBION_PRISON_DUNGEON_CELLS: readonly DungeonRoomCellSpec[] = prisonEntries.map(
  (e) => e.cell
);

/**
 * Ordered list of all 8 Albion Prison `RoomDefinition` entries (`prison_f1_r1`..`prison_f2_r4`).
 */
export const ALBION_PRISON_DUNGEON_ROOMS: readonly RoomDefinition[] = prisonEntries.map(
  (e) => e.room
);

/**
 * Individual `RoomDefinition` exports for the 8 Albion Prison chambers, auto-discovered by `database/world/index.ts`.
 */
export const [
  roomPrisonF1R1,
  roomPrisonF1R2,
  roomPrisonF1R3,
  roomPrisonF1R4,
  roomPrisonF2R1,
  roomPrisonF2R2,
  roomPrisonF2R3,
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
  docRef: 'Belldor Outskirts Layout Revision.md',
  description:
    'A 2-floor subterranean gaol located directly South of Border Town (4,0), sealed until the Orc War Chief of the East Ravine (1,0) is defeated. Descends from the B1F Iron Cellblock into the flooded B2F Oubliette Hive Pit ruled by the Bog Wurm Hivelord.',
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
