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
import {
  ALBION_PRISON_DUNGEON_CELLS,
  ALBION_PRISON_DUNGEON_SPEC,
} from '../../camelot_heartland/border_town/map_albion_prison';
import {
  UNDERCROFT_DUNGEON_CELLS,
  UNDERCROFT_DUNGEON_SPEC,
} from '../../camelot_heartland/border_town/map_undercroft_dungeon';

// ─── 1. COMPACT PROCEDURAL & BESPOKE DUNGEON ROOM BUILDER ────────────────────

interface BuildDungeonRoomArgs {
  coord: string;
  mapId: string;
  areaId?: string;
  dungeonId: string;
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
  isKeyLockedRoom?: boolean;
  isPuzzleRoom?: boolean;
  ascendTargetCoord?: string;
  descendTargetCoord?: string;
  requiredGateFlag?: string;
  requiredGateHint?: string;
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

function createDungeonRoomAndCell(args: BuildDungeonRoomArgs): {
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
    mapId: args.mapId,
    areaId: args.areaId || (args.dungeonId === 'dng_looping' ? 'camelot_border_town' : 'm00_the_bog'),
    regionId: 'region_belldor_outskirts',
    biomeId: 'belldor_bog',
    title: args.title,
    bannerTitle: args.bannerTitle,
    landmarkLabel: args.landmarkLabel,
    cols,
    rows,
    doorDirs,
    lighting: {
      safetyTier: args.safetyTier || (args.isBossRoom ? 'abyss' : 'hazard'),
      ambientDarkness: Math.min(0.7, 0.54 + (args.floor - 1) * 0.04),
      cornerShadowIntensity: Math.min(0.9, 0.76 + (args.floor - 1) * 0.03),
      playerVisionRadiusPx: args.isBossRoom ? 84 : 78,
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
        ...(args.isBossRoom || args.isKeyLockedRoom
          ? [{ itemId: 'grail_water', count: 1 }]
          : []),
      ],
      toast: `LOOTED ${args.title.toUpperCase()}: +${args.scrap} SCRAP & SUPPLIES`,
    },
  };

  const cell: DungeonRoomCellSpec = {
    coord: args.coord,
    dungeonId: args.dungeonId,
    floor: args.floor,
    cellLabel: args.cellLabel,
    floorCol: args.floorCol,
    floorRow: args.floorRow,
    title: args.title,
    isEntryRoom: args.isEntryRoom,
    isBossRoom: args.isBossRoom,
    isFinalRoom: args.isFinalRoom,
    isKeyLockedRoom: args.isKeyLockedRoom,
    isPuzzleRoom: args.isPuzzleRoom,
    ascendTargetCoord: args.ascendTargetCoord,
    descendTargetCoord: args.descendTargetCoord,
    requiredGateFlag: args.requiredGateFlag,
    requiredGateHint: args.requiredGateHint,
  };

  return { room, cell };
}

// Shared 16x12 dungeon chamber templates (carveRoomCardinalDoors seals outer borders & opens only defined route directions)
const TPL_B1F_ENTRY_SHRINE: string[] = [
  '################',
  '#,,P,::::::,P,,#',
  '#,..::::::::..,#',
  '#,..::H:::::..,#',
  '#,P.::Q::::s.P,#',
  '#,..::::::::..,#',
  '#,..::::::::..,#',
  '#,P.:::::::E.P,#',
  '#,..::::::::..,#',
  '#,..::::::::..,#',
  '#,,P,::::::,P,,#',
  '################',
];

const TPL_ENTRY_CONDUIT: string[] = [
  '################',
  '#,,P,::::::,P,,#',
  '#,..::::::::..,#',
  '#,..::::::::..,#',
  '#,P.::Q::::s.P,#',
  '#,..::::::::..,#',
  '#,..::::::::..,#',
  '#,P.:::::::E.P,#',
  '#,..::::::::..,#',
  '#,..::::::::..,#',
  '#,,P,::::::,P,,#',
  '################',
];

const TPL_CORRIDOR_CHAMBER: string[] = [
  '################',
  '#,,~~~::::~~~,,#',
  '#,P,~~::::~~,P,#',
  '#,;s..::::..;;,#',
  '#,;;..:o::..;;,#',
  '#,..::P::P::..,#',
  '#,..::....::..,#',
  '#,;;..::::..;;,#',
  '#,;;..::::..;;,#',
  '#,P,~W::::~~,P,#',
  '#,,~~~::::~~~,,#',
  '################',
];

const TPL_VAULT_CHAMBER: string[] = [
  '################',
  '#,,P,.::::.,P,,#',
  '#,~~~.::::s~~~,#',
  '#,~~~.::o:.~~~,#',
  '#,..::::::::..,#',
  '#,..::P::P::..,#',
  '#,..:::C::::..,#',
  '#,..::::::::..,#',
  '#,~~W......~~~,#',
  '#,P,~~::::~~,P,#',
  '#,,,..::::..,,,#',
  '################',
];

const TPL_BOSS_CONDUIT_CHAMBER_W: string[] = [
  '################',
  '#,,P,::::::,P,,#',
  '#,~~~::::::~~~,#',
  '#,~~~::::::~~~,#',
  '#,..::o::::..V,#',
  '#H..::P::P::..,#',
  '#,..:::K::Q:..,#',
  '#,..::P::P::..,#',
  '#,..:::::::...,#',
  '#,~~W::::::~~~,#',
  '#,,P,::::::,P,,#',
  '################',
];

const TPL_BOSS_CONDUIT_CHAMBER_S: string[] = [
  '################',
  '#,,P,::::::,P,,#',
  '#,~~~::::::~~~,#',
  '#,~~~::::::~~~,#',
  '#,..::o::::..V,#',
  '#,..::P::P::..,#',
  '#,..:::K::Q:..,#',
  '#,..::P::P::..,#',
  '#,..:::::::...,#',
  '#,~~W::::::~~~,#',
  '#,,P,:H::::,P,,#',
  '################',
];

const TPL_BOSS_CONDUIT_CHAMBER_E: string[] = [
  '################',
  '#,,P,::::::,P,,#',
  '#,~~~::::::~~~,#',
  '#,~~~::::::~~~,#',
  '#,..::o::::..V,#',
  '#,..::P::P::..H#',
  '#,..:::K::Q:..,#',
  '#,..::P::P::..,#',
  '#,..:::::::...,#',
  '#,~~W::::::~~~,#',
  '#,,P,::::::,P,,#',
  '################',
];

const TPL_BOSS_CONDUIT_CHAMBER_N: string[] = [
  '################',
  '#,,P,:H::::,P,,#',
  '#,~~~::::::~~~,#',
  '#,~~~::::::~~~,#',
  '#,..::o::::..V,#',
  '#,..::P::P::..,#',
  '#,..:::K::Q:..,#',
  '#,..::P::P::..,#',
  '#,..:::::::...,#',
  '#,~~W::::::~~~,#',
  '#,,P,::::::,P,,#',
  '################',
];

const TPL_GATE_SOUTH_CONDUIT: string[] = [
  '################',
  '#,,P,::::::,P,,#',
  '#,~~W::::::~~~,#',
  '#,..::::::::..,#',
  '#,P.::Q::::o.P,#',
  '#,..::::::::..,#',
  '#,..::P::P::..,#',
  '#,P.::s::::..P,#',
  '#,..::::::::..,#',
  '#,..::::::::..,#',
  '#,,P,::GG::,P,,#',
  '#######GG#######',
];

const TPL_GATE_EAST_CONDUIT: string[] = [
  '################',
  '#,,P,::::::,P,,#',
  '#,~~W::::::~~~,#',
  '#,..::::::::..,#',
  '#,P.::Q::::o.P,#',
  '#,..::::::::..GG',
  '#,..::::::::..GG',
  '#,P.::s::::..P,#',
  '#,..::::::::..,#',
  '#,..::::::::..,#',
  '#,,P,::::::,P,,#',
  '################',
];

const TPL_GATE_EAST_CHAMBER: string[] = [
  '################',
  '#,,~~~::::~~~,,#',
  '#,P,~~::::~~,P,#',
  '#,;s..::::..;;,#',
  '#,;;..:o::..;;,#',
  '#,..::P::P::..GG',
  '#,..::....::..GG',
  '#,;;..::::..;;,#',
  '#,;;..::::..;;,#',
  '#,P,~W::::~~,P,#',
  '#,,~~~::::~~~,,#',
  '################',
];

const TPL_KEY_LOCKED_VAULT_F2E: string[] = [
  '#######GG#######',
  '#,,P,::GG::,P,,#',
  '#,~~~::::::~~~,#',
  '#,..::::::::..,#',
  '#,..::P::P:%C%,#',
  'GG..:::!:::%%%,#',
  'GG..::::::::..,#',
  '#,..::P::P::..,#',
  '#,..::o::s::..,#',
  '#,~~~::::::~~~,#',
  '#,,P,::::::,P,,#',
  '################',
];

const TPL_PUZZLE_CHAMBER_F3R4: string[] = [
  '################',
  '#,,P,::::::,P,,#',
  '#,~~~::::::~~~,#',
  '#,..:::1::::..,#',
  '#,..::P::P:%C%,#',
  'GG..:::2:::%%%,#',
  'GG..::::::::..,#',
  '#,..::P::P::..,#',
  '#,..:::3::::..,#',
  '#,~~~::::::~~~,#',
  '#,,P,::::::,P,,#',
  '################',
];

const TPL_BOSS_GATE_WEST_F4R3: string[] = [
  '################',
  '#,,P,::::::,P,,#',
  '#,~~~::::::~~~,#',
  '#,~~~::::::~~~,#',
  '#,..::o::::..V,#',
  'GG..::P::P::..H#',
  'GG..:::K::Q:..,#',
  '#,..::P::P::..,#',
  '#,..:::::::...,#',
  '#,~~W::::::~~~,#',
  '#,,P,::::::,P,,#',
  '################',
];

const TPL_FINAL_SANCTUM_F4R4: string[] = [
  '################',
  '#,,P,::::::,P,,#',
  '#,~~~::::::~~~,#',
  '#,~~~.::::oV~~,#',
  '#,..::::::::.H,#',
  '#,..::P::P::..GG',
  '#,..::Q::K::..GG',
  '#,..::P::P::..,#',
  '#,..::::::::..,#',
  '#,~~W::::::~~~,#',
  '#,,P,::::::,P,,#',
  '################',
];

// ─── 2. LOOPING DUNGEON (4 FLOORS: HYBRID LINEAR + ROUNDHOUSE + TASK GATES) ──
// Combines both linear and roundhouse floors, gated by task completions:
// Killing the boss on Floor 4 (`dng_f4_r3`) grants the key (`dng_loop_f4_boss_key`) to the room on Floor 2 (`dng_f2_r5` / cell `e`)
// that allows access (`dng_loop_f2_room_unlocked`) to the puzzle on Floor 3 (`dng_f3_r4` / cell `4`)
// which unlocks (`dng_loop_f3_puzzle_solved`) the path to the final room on Floor 4 (`dng_f4_r4` / cell `4`).

const loopingEntries = [
  // Floor 1: Linear (1 2 3 4)
  createDungeonRoomAndCell({
    coord: 'dng_f1_r1',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 1,
    cellLabel: '1',
    floorCol: 0,
    floorRow: 0,
    title: 'B1F Sunken Mire Entry [1]',
    bannerTitle: 'LOOPING CRYPT · B1F LINEAR [1/4]',
    landmarkLabel: 'B1F SURFACE RETURN CONDUIT & LOCAL ENTRY SHRINE',
    routes: { E: 'dng_f1_r2' },
    grid: TPL_B1F_ENTRY_SHRINE,
    ambientTintColor: '#38bdf8',
    equipmentIds: ['s2_turbine_khopesh', 'n55_gladius', 'm300_hasta', 'sv12_viper'],
    gemIds: ['spinel', 'hematite', 'moonstone'],
    equipmentDropChance: 0.5,
    scrap: 24,
    isEntryRoom: true,
  }),
  createDungeonRoomAndCell({
    coord: 'dng_f1_r2',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 1,
    cellLabel: '2',
    floorCol: 1,
    floorRow: 0,
    title: 'B1F Flooded Causeway [2]',
    bannerTitle: 'LOOPING CRYPT · B1F LINEAR [2/4]',
    landmarkLabel: 'B1F CAUSEWAY GALLERY',
    routes: { W: 'dng_f1_r1', E: 'dng_f1_r3' },
    grid: TPL_CORRIDOR_CHAMBER,
    ambientTintColor: '#38bdf8',
    equipmentIds: ['m300_hasta', 'ls900_swordspear', 'sv12_viper', 'aegis_charge_buckler'],
    gemIds: ['spinel', 'hematite', 'charoite'],
    equipmentDropChance: 0.55,
    scrap: 28,
  }),
  createDungeonRoomAndCell({
    coord: 'dng_f1_r3',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 1,
    cellLabel: '3',
    floorCol: 2,
    floorRow: 0,
    title: 'B1F Reliquary Colonade [3]',
    bannerTitle: 'LOOPING CRYPT · B1F LINEAR [3/4]',
    landmarkLabel: 'B1F RELIQUARY ALCOVE',
    routes: { W: 'dng_f1_r2', E: 'dng_f1_r4' },
    grid: TPL_VAULT_CHAMBER,
    ambientTintColor: '#38bdf8',
    equipmentIds: ['b25_brushcutter', 'm350_mauler', 'ls900_swordspear', 'arc_conductor'],
    gemIds: ['moonstone', 'rubellite', 'spinel'],
    equipmentDropChance: 0.65,
    scrap: 35,
  }),
  createDungeonRoomAndCell({
    coord: 'dng_f1_r4',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 1,
    cellLabel: '4',
    floorCol: 3,
    floorRow: 0,
    title: 'B1F Mire Warden Sanctum [4]',
    bannerTitle: 'LOOPING CRYPT · B1F WARDEN SANCTUM [4/4]',
    landmarkLabel: 'B1F BOSS ARENA & B2F DESCENT CONDUIT',
    routes: { W: 'dng_f1_r3' },
    grid: TPL_BOSS_CONDUIT_CHAMBER_W,
    ambientTintColor: '#a855f7',
    enemySpawnTypes: { K: 'camelot_knight', o: 'orc_warrior', W: 'bog_wurm_queen' },
    equipmentIds: ['b25_brushcutter', 'm350_mauler', 'siegebreaker', 'm450_pilum'],
    gemIds: ['carnelian', 'titanite', 'spinel', 'moonstone'],
    equipmentDropChance: 0.85,
    scrap: 45,
    isBossRoom: true,
    descendTargetCoord: 'dng_f2_r1',
  }),

  // Floor 2: Roundhouse 3x3 (abc / h d / gfe) with Locked Room `e` (`dng_f2_r5`)
  createDungeonRoomAndCell({
    coord: 'dng_f2_r1',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 2,
    cellLabel: 'a',
    floorCol: 0,
    floorRow: 0,
    title: 'B2F Ring North-West Landing [a]',
    bannerTitle: 'LOOPING CRYPT · B2F ROUNDHOUSE [a]',
    landmarkLabel: 'B2F ASCEND CONDUIT TO B1F',
    routes: { E: 'dng_f2_r2', S: 'dng_f2_r8' },
    grid: TPL_ENTRY_CONDUIT,
    ambientTintColor: '#818cf8',
    equipmentIds: ['b25_brushcutter', 'm350_mauler', 'wz450_sparkstrike', 'cl350_litany'],
    gemIds: ['charoite', 'rubellite', 'kyanite'],
    equipmentDropChance: 0.6,
    scrap: 32,
    isEntryRoom: true,
    ascendTargetCoord: 'dng_f1_r4',
  }),
  createDungeonRoomAndCell({
    coord: 'dng_f2_r2',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 2,
    cellLabel: 'b',
    floorCol: 1,
    floorRow: 0,
    title: 'B2F Ring North Nave [b]',
    bannerTitle: 'LOOPING CRYPT · B2F ROUNDHOUSE [b]',
    landmarkLabel: 'B2F NORTHERN RING GALLERY',
    routes: { W: 'dng_f2_r1', E: 'dng_f2_r3' },
    grid: TPL_CORRIDOR_CHAMBER,
    ambientTintColor: '#818cf8',
    equipmentIds: ['m450_pilum', 'rs450_radiant_projector', 'wz450_sparkstrike'],
    gemIds: ['kyanite', 'rubellite', 'charoite'],
    equipmentDropChance: 0.65,
    scrap: 34,
  }),
  createDungeonRoomAndCell({
    coord: 'dng_f2_r3',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 2,
    cellLabel: 'c',
    floorCol: 2,
    floorRow: 0,
    title: 'B2F Ring North-East Corner [c]',
    bannerTitle: 'LOOPING CRYPT · B2F ROUNDHOUSE [c]',
    landmarkLabel: 'B2F OSSUARY CORNER',
    routes: { W: 'dng_f2_r2', S: 'dng_f2_r4' },
    grid: TPL_VAULT_CHAMBER,
    ambientTintColor: '#818cf8',
    equipmentIds: ['siegebreaker', 'm450_pilum', 'rs450_radiant_projector', 'grace_edge'],
    gemIds: ['titanite', 'demantoid', 'kyanite'],
    equipmentDropChance: 0.75,
    scrap: 40,
  }),
  createDungeonRoomAndCell({
    coord: 'dng_f2_r4',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 2,
    cellLabel: 'd',
    floorCol: 2,
    floorRow: 1,
    title: 'B2F East Conduit & Vault Gate [d]',
    bannerTitle: 'LOOPING CRYPT · B2F ROUNDHOUSE [d]',
    landmarkLabel: 'B3F DESCENT CONDUIT & SEALED ROOM [e] GATE',
    routes: { N: 'dng_f2_r3', S: 'dng_f2_r5' },
    grid: TPL_GATE_SOUTH_CONDUIT,
    ambientTintColor: '#c084fc',
    equipmentIds: ['siegebreaker', 'm450_pilum', 'rs450_radiant_projector', 'wz650_prism_lance'],
    gemIds: ['kyanite', 'rubellite', 'charoite', 'titanite'],
    equipmentDropChance: 0.8,
    scrap: 46,
    descendTargetCoord: 'dng_f3_r1',
    requiredGateFlag: 'dng_loop_f4_boss_key',
    requiredGateHint: 'LOCKED: REQUIRES B4F BOSS KEY (DEFEAT THE BOSS ON FLOOR 4 TO UNLOCK B2F ROOM [e])',
  }),
  createDungeonRoomAndCell({
    coord: 'dng_f2_r5',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 2,
    cellLabel: 'e',
    floorCol: 2,
    floorRow: 2,
    title: 'B2F Key-Locked Sigil Vault [e]',
    bannerTitle: 'LOOPING CRYPT · B2F SEALED VAULT [e]',
    landmarkLabel: 'B3F PUZZLE ACCESS MECHANISM [!]',
    routes: { N: 'dng_f2_r4', W: 'dng_f2_r6' },
    grid: TPL_KEY_LOCKED_VAULT_F2E,
    ambientTintColor: '#f59e0b',
    equipmentIds: ['wz650_prism_lance', 'hallowed_scepter', 'grace_edge', 'siegebreaker'],
    gemIds: ['moonstone', 'rubellite', 'demantoid', 'kyanite'],
    equipmentDropChance: 0.95,
    scrap: 65,
    isKeyLockedRoom: true,
    requiredGateFlag: 'dng_loop_f4_boss_key',
    requiredGateHint: 'LOCKED: REQUIRES B4F BOSS KEY (DEFEAT THE BOSS ON FLOOR 4 TO UNLOCK B2F ROOM [e])',
  }),
  createDungeonRoomAndCell({
    coord: 'dng_f2_r6',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 2,
    cellLabel: 'f',
    floorCol: 1,
    floorRow: 2,
    title: 'B2F Ring South Arcade [f]',
    bannerTitle: 'LOOPING CRYPT · B2F ROUNDHOUSE [f]',
    landmarkLabel: 'B2F SOUTHERN RING GALLERY & VAULT GATE',
    routes: { E: 'dng_f2_r5', W: 'dng_f2_r7' },
    grid: TPL_GATE_EAST_CHAMBER,
    ambientTintColor: '#818cf8',
    equipmentIds: ['m450_pilum', 'rs450_radiant_projector', 'wz450_sparkstrike'],
    gemIds: ['kyanite', 'rubellite', 'charoite'],
    equipmentDropChance: 0.65,
    scrap: 36,
    requiredGateFlag: 'dng_loop_f4_boss_key',
    requiredGateHint: 'LOCKED: REQUIRES B4F BOSS KEY (DEFEAT THE BOSS ON FLOOR 4 TO UNLOCK B2F ROOM [e])',
  }),
  createDungeonRoomAndCell({
    coord: 'dng_f2_r7',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 2,
    cellLabel: 'g',
    floorCol: 0,
    floorRow: 2,
    title: 'B2F Ring South-West Corner [g]',
    bannerTitle: 'LOOPING CRYPT · B2F ROUNDHOUSE [g]',
    landmarkLabel: 'B2F SOUTHWEST CATACOMB',
    routes: { E: 'dng_f2_r6', N: 'dng_f2_r8' },
    grid: TPL_VAULT_CHAMBER,
    ambientTintColor: '#818cf8',
    equipmentIds: ['b25_brushcutter', 'm350_mauler', 'wz450_sparkstrike'],
    gemIds: ['charoite', 'rubellite', 'titanite'],
    equipmentDropChance: 0.7,
    scrap: 38,
  }),
  createDungeonRoomAndCell({
    coord: 'dng_f2_r8',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 2,
    cellLabel: 'h',
    floorCol: 0,
    floorRow: 1,
    title: 'B2F Ring West Cloister [h]',
    bannerTitle: 'LOOPING CRYPT · B2F ROUNDHOUSE [h]',
    landmarkLabel: 'B2F WESTERN RING PASSAGE',
    routes: { S: 'dng_f2_r7', N: 'dng_f2_r1' },
    grid: TPL_CORRIDOR_CHAMBER,
    ambientTintColor: '#818cf8',
    equipmentIds: ['m350_mauler', 'wz450_sparkstrike', 'cl350_litany'],
    gemIds: ['charoite', 'rubellite', 'kyanite'],
    equipmentDropChance: 0.65,
    scrap: 34,
  }),

  // Floor 3: Linear (1 2 3 4) with Room 3 hosting Descent to Floor 4 & Gate to Room 4 (B3F Puzzle Chamber)
  createDungeonRoomAndCell({
    coord: 'dng_f3_r1',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 3,
    cellLabel: '1',
    floorCol: 0,
    floorRow: 0,
    title: 'B3F Abyssal Conduit Entry [1]',
    bannerTitle: 'LOOPING CRYPT · B3F LINEAR [1/4]',
    landmarkLabel: 'B3F ASCEND CONDUIT TO B2F',
    routes: { E: 'dng_f3_r2' },
    grid: TPL_ENTRY_CONDUIT,
    ambientTintColor: '#22d3ee',
    equipmentIds: ['wz650_prism_lance', 'hallowed_scepter', 'grace_edge', 'hl220_lightburst_lance'],
    gemIds: ['moonstone', 'rubellite', 'demantoid', 'kyanite'],
    equipmentDropChance: 0.7,
    scrap: 42,
    isEntryRoom: true,
    ascendTargetCoord: 'dng_f2_r4',
  }),
  createDungeonRoomAndCell({
    coord: 'dng_f3_r2',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 3,
    cellLabel: '2',
    floorCol: 1,
    floorRow: 0,
    title: 'B3F Abyssal Conduit Bridge [2]',
    bannerTitle: 'LOOPING CRYPT · B3F LINEAR [2/4]',
    landmarkLabel: 'B3F SUNKEN BRIDGE & CORROSIVE CHASM',
    routes: { W: 'dng_f3_r1', E: 'dng_f3_r3' },
    grid: TPL_CORRIDOR_CHAMBER,
    ambientTintColor: '#22d3ee',
    equipmentIds: ['wz650_prism_lance', 'wz200_manacore_staff', 'hallowed_scepter', 'grace_edge'],
    gemIds: ['moonstone', 'rubellite', 'demantoid', 'kyanite', 'charoite'],
    equipmentDropChance: 0.75,
    scrap: 48,
  }),
  createDungeonRoomAndCell({
    coord: 'dng_f3_r3',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 3,
    cellLabel: '3',
    floorCol: 2,
    floorRow: 0,
    title: 'B3F Descent Nexus & Puzzle Gate [3]',
    bannerTitle: 'LOOPING CRYPT · B3F NEXUS [3/4]',
    landmarkLabel: 'B4F DESCENT CONDUIT & B3F PUZZLE GATE',
    routes: { W: 'dng_f3_r2', E: 'dng_f3_r4' },
    grid: TPL_GATE_EAST_CONDUIT,
    ambientTintColor: '#22d3ee',
    equipmentIds: ['wz650_prism_lance', 'hallowed_scepter', 'grace_edge', 'siegebreaker'],
    gemIds: ['moonstone', 'rubellite', 'demantoid', 'kyanite', 'titanite'],
    equipmentDropChance: 0.85,
    scrap: 55,
    descendTargetCoord: 'dng_f4_r1',
    requiredGateFlag: 'dng_loop_f2_room_unlocked',
    requiredGateHint: 'LOCKED: ACTIVATE THE MECHANISM IN B2F LOCKED ROOM [e] TO UNSEAL THE B3F PUZZLE CHAMBER',
  }),
  createDungeonRoomAndCell({
    coord: 'dng_f3_r4',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 3,
    cellLabel: '4',
    floorCol: 3,
    floorRow: 0,
    title: 'B3F Tri-Counterweight Puzzle Sanctum [4]',
    bannerTitle: 'LOOPING CRYPT · B3F PUZZLE SANCTUM [4/4]',
    landmarkLabel: 'ENGAGE ALL 3 LEVERS [1·2·3] TO UNLOCK B4F FINAL ROOM',
    routes: { W: 'dng_f3_r3' },
    grid: TPL_PUZZLE_CHAMBER_F3R4,
    ambientTintColor: '#f59e0b',
    equipmentIds: ['wz650_prism_lance', 'wz200_manacore_staff', 'hallowed_scepter', 'grace_edge'],
    gemIds: ['moonstone', 'rubellite', 'demantoid', 'kyanite', 'titanite', 'carnelian'],
    equipmentDropChance: 0.95,
    scrap: 70,
    isPuzzleRoom: true,
    requiredGateFlag: 'dng_loop_f2_room_unlocked',
    requiredGateHint: 'LOCKED: ACTIVATE THE MECHANISM IN B2F LOCKED ROOM [e] TO UNSEAL THE B3F PUZZLE CHAMBER',
  }),

  // Floor 4: Linear Reverse (4 3 2 1) where Room 3 Boss drops B2F Key & Room 4 Final Sanctum is unlocked by B3F Puzzle
  createDungeonRoomAndCell({
    coord: 'dng_f4_r1',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 4,
    cellLabel: '1',
    floorCol: 3,
    floorRow: 0,
    title: 'B4F Abyssal East Landing [1]',
    bannerTitle: 'LOOPING CRYPT · B4F LINEAR [1/4]',
    landmarkLabel: 'B4F ASCEND CONDUIT TO B3F',
    routes: { W: 'dng_f4_r2' },
    grid: TPL_ENTRY_CONDUIT,
    ambientTintColor: '#e879f9',
    safetyTier: 'abyss',
    equipmentIds: ['wz650_prism_lance', 'hallowed_scepter', 'grace_edge', 'hl220_lightburst_lance'],
    gemIds: ['moonstone', 'rubellite', 'demantoid', 'kyanite'],
    equipmentDropChance: 0.8,
    scrap: 52,
    isEntryRoom: true,
    ascendTargetCoord: 'dng_f3_r3',
  }),
  createDungeonRoomAndCell({
    coord: 'dng_f4_r2',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 4,
    cellLabel: '2',
    floorCol: 2,
    floorRow: 0,
    title: 'B4F Sovereign Approach [2]',
    bannerTitle: 'LOOPING CRYPT · B4F LINEAR [2/4]',
    landmarkLabel: 'B4F ABYSSAL CAUSEWAY',
    routes: { E: 'dng_f4_r1', W: 'dng_f4_r3' },
    grid: TPL_CORRIDOR_CHAMBER,
    ambientTintColor: '#e879f9',
    safetyTier: 'abyss',
    equipmentIds: ['wz650_prism_lance', 'wz200_manacore_staff', 'hallowed_scepter', 'siegebreaker'],
    gemIds: ['moonstone', 'rubellite', 'demantoid', 'kyanite', 'titanite'],
    equipmentDropChance: 0.85,
    scrap: 58,
  }),
  createDungeonRoomAndCell({
    coord: 'dng_f4_r3',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 4,
    cellLabel: '3',
    floorCol: 1,
    floorRow: 0,
    title: 'B4F Key-Warden Boss Arena [3]',
    bannerTitle: 'LOOPING CRYPT · B4F KEY-WARDEN BOSS [3/4]',
    landmarkLabel: 'DEFEAT B4F BOSS FOR B2F KEY · WEST GATE REQUIRES B3F PUZZLE',
    routes: { E: 'dng_f4_r2', W: 'dng_f4_r4' },
    grid: TPL_BOSS_GATE_WEST_F4R3,
    ambientTintColor: '#e879f9',
    safetyTier: 'abyss',
    enemySpawnTypes: { K: 'camelot_knight', o: 'orc_warrior', W: 'bog_wurm_queen' },
    equipmentIds: ['wz650_prism_lance', 'wz200_manacore_staff', 'hallowed_scepter', 'grace_edge', 'siegebreaker'],
    gemIds: ['moonstone', 'rubellite', 'demantoid', 'kyanite', 'titanite', 'carnelian'],
    equipmentDropChance: 0.95,
    scrap: 75,
    isBossRoom: true,
    ascendTargetCoord: 'dng_f2_r1',
    requiredGateFlag: 'dng_loop_f3_puzzle_solved',
    requiredGateHint: 'SEALED: SOLVE THE TRI-COUNTERWEIGHT PUZZLE ON B3F ROOM [4] TO UNLOCK THE B4F FINAL SANCTUM',
  }),
  createDungeonRoomAndCell({
    coord: 'dng_f4_r4',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 4,
    cellLabel: '4',
    floorCol: 0,
    floorRow: 0,
    title: 'B4F Abyssal Core Sanctum [4]',
    bannerTitle: 'CATHEDRAL CRYPTS · B4F ABYSSAL SANCTUM [4/4]',
    landmarkLabel: 'B4F SANCTUM GUARDIAN & B5F DEEP OSSUARY DESCENT CONDUIT',
    routes: { E: 'dng_f4_r3' },
    grid: TPL_FINAL_SANCTUM_F4R4,
    ambientTintColor: '#e879f9',
    safetyTier: 'abyss',
    enemySpawnTypes: { K: 'camelot_knight', o: 'orc_warrior', W: 'bog_wurm_queen' },
    equipmentIds: ['wz650_prism_lance', 'wz200_manacore_staff', 'hallowed_scepter', 'grace_edge', 'hl220_lightburst_lance', 'siegebreaker'],
    gemIds: ['moonstone', 'rubellite', 'demantoid', 'kyanite', 'titanite', 'carnelian'],
    equipmentDropChance: 0.95,
    scrap: 90,
    isBossRoom: true,
    isFinalRoom: false,
    descendTargetCoord: 'dng_f5_r1',
    requiredGateFlag: 'dng_loop_f3_puzzle_solved',
    requiredGateHint: 'SEALED: SOLVE THE TRI-COUNTERWEIGHT PUZZLE ON B3F ROOM [4] TO UNLOCK THE B4F DEEP DESCENT',
  }),

  // Floor 5: Dark Stone & Mire Deep Ossuary (1234 Horizontal West -> East)
  createDungeonRoomAndCell({
    coord: 'dng_f5_r1',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 5,
    cellLabel: '1',
    floorCol: 0,
    floorRow: 0,
    title: 'B5F Deep Ossuary Threshold [1]',
    bannerTitle: 'CATHEDRAL CRYPTS · B5F DEEP OSSUARY [1/4]',
    landmarkLabel: 'ASCEND TO B4F · EAST TO DARK STONE CATACOMBS',
    routes: { E: 'dng_f5_r2' },
    grid: [
      '################',
      '#;;P;::::::;P;;#',
      '#;;;;::::::;;;;#',
      '#;;s;::Q:::;;;;#',
      '#;;;;::::::..###',
      '#;;P;:::::::::::',
      '#;;;;:::::::::::',
      '#;;;;::P:::..###',
      '#;~~~::::::~~~;#',
      '#;;P;::::::;P;;#',
      '#;;;;;;;;;;;;;;#',
      '################',
    ],
    ambientTintColor: '#a855f7',
    safetyTier: 'abyss',
    enemySpawnTypes: { s: 'bog_crawler', K: 'camelot_knight' },
    equipmentIds: ['wz650_prism_lance', 'hallowed_scepter', 'grace_edge', 'siegebreaker'],
    gemIds: ['moonstone', 'rubellite', 'demantoid', 'kyanite', 'titanite'],
    equipmentDropChance: 0.85,
    scrap: 68,
    isEntryRoom: true,
    ascendTargetCoord: 'dng_f4_r4',
  }),
  createDungeonRoomAndCell({
    coord: 'dng_f5_r2',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 5,
    cellLabel: '2',
    floorCol: 1,
    floorRow: 0,
    title: 'B5F Mire-Flooded Catacomb [2]',
    bannerTitle: 'CATHEDRAL CRYPTS · B5F DEEP OSSUARY [2/4]',
    landmarkLabel: 'DARK STONE CATACOMB & MIRE CHANNELS',
    routes: { W: 'dng_f5_r1', E: 'dng_f5_r3' },
    grid: [
      '################',
      '#;;~~~::::~~~;;#',
      '#;P;~~::::~~;P;#',
      '#;;s..::::..;;;#',
      '###;..:K::..;###',
      '::::::P::P::::::',
      '::::::....::::::',
      '###;..::::..;###',
      '#;;;..:o::..;;;#',
      '#;P;~W::::~~;P;#',
      '#;;~~~::::~~~;;#',
      '################',
    ],
    ambientTintColor: '#a855f7',
    safetyTier: 'abyss',
    enemySpawnTypes: { K: 'camelot_knight', o: 'orc_warrior', W: 'bog_wurm', s: 'bog_crawler' },
    equipmentIds: ['wz650_prism_lance', 'wz200_manacore_staff', 'hallowed_scepter', 'siegebreaker'],
    gemIds: ['moonstone', 'rubellite', 'demantoid', 'kyanite', 'titanite'],
    equipmentDropChance: 0.88,
    scrap: 74,
  }),
  createDungeonRoomAndCell({
    coord: 'dng_f5_r3',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 5,
    cellLabel: '3',
    floorCol: 2,
    floorRow: 0,
    title: 'B5F Sealed Reliquary Vault [3]',
    bannerTitle: 'CATHEDRAL CRYPTS · B5F RELIQUARY VAULT [3/4]',
    landmarkLabel: 'COUNTERWEIGHT SWITCH & PHASE-SEALED OSSUARY CACHE',
    routes: { W: 'dng_f5_r2', E: 'dng_f5_r4' },
    grid: [
      '################',
      '#%C%;::::::;!;;#',
      '#%%%;::::::;P;;#',
      '#;~~~::P:::~~~;#',
      '###..::::::..###',
      ':::::::K::::::::',
      '::::::P::P::::::',
      '###..::::::..###',
      '#;~~W::::::o~~;#',
      '#;;P;::::::;P;;#',
      '#;;;;;;;;;;;;;;#',
      '################',
    ],
    ambientTintColor: '#a855f7',
    safetyTier: 'abyss',
    enemySpawnTypes: { K: 'camelot_knight', o: 'orc_warrior', W: 'bog_wurm' },
    equipmentIds: ['wz800_arclight_cannon', 'cl700_sanctifier', 'wz650_prism_lance', 'siegebreaker'],
    gemIds: ['moonstone', 'rubellite', 'demantoid', 'kyanite', 'titanite'],
    equipmentDropChance: 0.9,
    scrap: 82,
  }),
  createDungeonRoomAndCell({
    coord: 'dng_f5_r4',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 5,
    cellLabel: '4',
    floorCol: 3,
    floorRow: 0,
    title: 'B5F Crypt Warden Sanctum [4]',
    bannerTitle: 'CATHEDRAL CRYPTS · B5F CRYPT WARDEN [4/4]',
    landmarkLabel: 'B5F CRYPT WARDEN BOSS & B6F ABYSSAL DESCENT CONDUIT',
    routes: { W: 'dng_f5_r3' },
    grid: TPL_BOSS_CONDUIT_CHAMBER_W,
    ambientTintColor: '#a855f7',
    safetyTier: 'abyss',
    enemySpawnTypes: { K: 'camelot_knight', o: 'orc_warrior', W: 'bog_wurm_queen' },
    equipmentIds: ['wz800_arclight_cannon', 'cl700_sanctifier', 'wz200_manacore_staff', 'siegebreaker'],
    gemIds: ['moonstone', 'rubellite', 'demantoid', 'kyanite', 'titanite', 'carnelian'],
    equipmentDropChance: 0.95,
    scrap: 96,
    isBossRoom: true,
    descendTargetCoord: 'dng_f6_r1',
  }),

  // Floor 6: Deepest Cathedral Crypts Sanctum (4321 Reverse East -> West)
  createDungeonRoomAndCell({
    coord: 'dng_f6_r1',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 6,
    cellLabel: '1',
    floorCol: 3,
    floorRow: 0,
    title: 'B6F Abyssal Crypt Entry [1]',
    bannerTitle: 'CATHEDRAL CRYPTS · B6F DEEPEST SANCTUM [1/4]',
    landmarkLabel: 'ASCEND TO B5F · WEST TO ABYSSAL CRYPT',
    routes: { W: 'dng_f6_r2' },
    grid: [
      '################',
      '#;;P;::::::;P;;#',
      '#;;;;::::::;;;;#',
      '#;;;;::Q:::;s;;#',
      '###..::::::;;;;#',
      ':::::::::::;P;;#',
      ':::::::::::;;;;#',
      '###..::P:::;;;;#',
      '#;~~~::::::~~~;#',
      '#;;P;::::::;P;;#',
      '#;;;;;;;;;;;;;;#',
      '################',
    ],
    ambientTintColor: '#f43f5e',
    safetyTier: 'abyss',
    enemySpawnTypes: { s: 'bog_crawler', K: 'camelot_knight' },
    equipmentIds: ['wz800_arclight_cannon', 'cl700_sanctifier', 'wz650_prism_lance'],
    gemIds: ['moonstone', 'rubellite', 'demantoid', 'kyanite', 'titanite'],
    equipmentDropChance: 0.9,
    scrap: 86,
    isEntryRoom: true,
    ascendTargetCoord: 'dng_f5_r4',
  }),
  createDungeonRoomAndCell({
    coord: 'dng_f6_r2',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 6,
    cellLabel: '2',
    floorCol: 2,
    floorRow: 0,
    title: 'B6F Fallen Choir Nave [2]',
    bannerTitle: 'CATHEDRAL CRYPTS · B6F FALLEN CHOIR [2/4]',
    landmarkLabel: 'ABYSSAL CHOIR & KNIGHT VANGUARD',
    routes: { E: 'dng_f6_r1', W: 'dng_f6_r3' },
    grid: [
      '################',
      '#;;~~~::::~~~;;#',
      '#;P;~~::::~~;P;#',
      '#;;K..::::..;;;#',
      '###;..:o::..;###',
      '::::::P::P::::::',
      '::::::....::::::',
      '###;..::::..;###',
      '#;;;..:K::..;;;#',
      '#;P;~W::::~~;P;#',
      '#;;~~~::::~~~;;#',
      '################',
    ],
    ambientTintColor: '#f43f5e',
    safetyTier: 'abyss',
    enemySpawnTypes: { K: 'camelot_knight', o: 'orc_warrior', W: 'bog_wurm' },
    equipmentIds: ['wz800_arclight_cannon', 'cl700_sanctifier', 'wz200_manacore_staff', 'siegebreaker'],
    gemIds: ['moonstone', 'rubellite', 'demantoid', 'kyanite', 'titanite', 'carnelian'],
    equipmentDropChance: 0.92,
    scrap: 94,
  }),
  createDungeonRoomAndCell({
    coord: 'dng_f6_r3',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 6,
    cellLabel: '3',
    floorCol: 1,
    floorRow: 0,
    title: 'B6F High Ossuary Treasury [3]',
    bannerTitle: 'CATHEDRAL CRYPTS · B6F HIGH OSSUARY [3/4]',
    landmarkLabel: 'FINAL ANTECHAMBER & RELIQUARY CACHE',
    routes: { E: 'dng_f6_r2', W: 'dng_f6_r4' },
    grid: TPL_VAULT_CHAMBER,
    ambientTintColor: '#f43f5e',
    safetyTier: 'abyss',
    enemySpawnTypes: { K: 'camelot_knight', o: 'orc_warrior', W: 'bog_wurm', s: 'bog_crawler' },
    equipmentIds: ['wz800_arclight_cannon', 'cl700_sanctifier', 'hallowed_scepter', 'grace_edge'],
    gemIds: ['moonstone', 'rubellite', 'demantoid', 'kyanite', 'titanite', 'carnelian'],
    equipmentDropChance: 0.95,
    scrap: 102,
  }),
  createDungeonRoomAndCell({
    coord: 'dng_f6_r4',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 6,
    cellLabel: '4',
    floorCol: 0,
    floorRow: 0,
    title: 'B6F Cathedral Crypts Final Sanctum [4]',
    bannerTitle: 'CATHEDRAL CRYPTS · B6F FINAL ABYSSAL SANCTUM [4/4]',
    landmarkLabel: 'B6F FINAL CRYPT SOVEREIGN & GRAVEYARD EXTRACT CONDUIT',
    routes: { E: 'dng_f6_r3' },
    grid: TPL_FINAL_SANCTUM_F4R4,
    ambientTintColor: '#f43f5e',
    safetyTier: 'abyss',
    enemySpawnTypes: { K: 'camelot_knight', o: 'orc_warrior', W: 'bog_wurm_queen' },
    equipmentIds: [
      'wz800_arclight_cannon',
      'cl700_sanctifier',
      'wz650_prism_lance',
      'wz200_manacore_staff',
      'hallowed_scepter',
      'siegebreaker',
    ],
    gemIds: ['moonstone', 'rubellite', 'demantoid', 'kyanite', 'titanite', 'carnelian'],
    equipmentDropChance: 1.0,
    scrap: 135,
    isBossRoom: true,
    isFinalRoom: true,
  }),
];

// ─── 3. LINEAR DUNGEON (4 FLOORS: F1 1234, F2 4/3/2/1, F3 1234, F4 4321) ─────

const linearEntries = [
  // Floor 1: 1234 (Horizontal 4x1 West -> East)
  ...[1, 2, 3, 4].map((n) =>
    createDungeonRoomAndCell({
      coord: `dng_lin_f1_${n}`,
      mapId: 'map_bog_linear_spire',
      dungeonId: 'dng_linear',
      floor: 1,
      cellLabel: String(n),
      floorCol: n - 1,
      floorRow: 0,
      title: `Linear B1F Chamber [${n}]`,
      bannerTitle: `SUNKEN SPIRE (LINEAR) · B1F [${n}/4]`,
      landmarkLabel: n === 1 ? 'B1F ENTRY & EXTRACT CONDUIT' : n === 4 ? 'B1F GUARDIAN & B2F DESCENT' : `B1F LINEAR GALLERY [${n}]`,
      routes: {
        ...(n > 1 ? { W: `dng_lin_f1_${n - 1}` } : {}),
        ...(n < 4 ? { E: `dng_lin_f1_${n + 1}` } : {}),
      },
      grid: n === 1 ? TPL_B1F_ENTRY_SHRINE : n === 4 ? TPL_BOSS_CONDUIT_CHAMBER_W : n === 3 ? TPL_VAULT_CHAMBER : TPL_CORRIDOR_CHAMBER,
      ambientTintColor: '#38bdf8',
      ...(n === 4 ? { enemySpawnTypes: { K: 'camelot_knight', o: 'orc_warrior', W: 'bog_wurm_queen' } } : {}),
      equipmentIds: ['s2_turbine_khopesh', 'n55_gladius', 'm300_hasta', 'b25_brushcutter'],
      gemIds: ['spinel', 'hematite', 'moonstone'],
      equipmentDropChance: n === 4 ? 0.85 : 0.55,
      scrap: 24 + n * 6,
      isEntryRoom: n === 1,
      isBossRoom: n === 4,
      descendTargetCoord: n === 4 ? 'dng_lin_f2_1' : undefined,
    })
  ),
  // Floor 2: Vertical 1x4 (4 at top row 0, 3 at row 1, 2 at row 2, 1 at bottom row 3)
  ...[1, 2, 3, 4].map((n) =>
    createDungeonRoomAndCell({
      coord: `dng_lin_f2_${n}`,
      mapId: 'map_bog_linear_spire',
      dungeonId: 'dng_linear',
      floor: 2,
      cellLabel: String(n),
      floorCol: 0,
      floorRow: 4 - n,
      title: `Linear B2F Shaft [${n}]`,
      bannerTitle: `SUNKEN SPIRE (LINEAR) · B2F VERTICAL [${n}/4]`,
      landmarkLabel: n === 1 ? 'B2F ASCEND CONDUIT TO B1F' : n === 4 ? 'B2F GUARDIAN & B3F DESCENT' : `B2F NORTHWARD SHAFT [${n}]`,
      routes: {
        ...(n > 1 ? { S: `dng_lin_f2_${n - 1}` } : {}),
        ...(n < 4 ? { N: `dng_lin_f2_${n + 1}` } : {}),
      },
      grid: n === 1 ? TPL_ENTRY_CONDUIT : n === 4 ? TPL_BOSS_CONDUIT_CHAMBER_S : n === 3 ? TPL_VAULT_CHAMBER : TPL_CORRIDOR_CHAMBER,
      ambientTintColor: '#818cf8',
      ...(n === 4 ? { enemySpawnTypes: { K: 'camelot_knight', o: 'orc_warrior', W: 'bog_wurm_queen' } } : {}),
      equipmentIds: ['m350_mauler', 'wz450_sparkstrike', 'm450_pilum', 'rs450_radiant_projector'],
      gemIds: ['charoite', 'rubellite', 'kyanite'],
      equipmentDropChance: n === 4 ? 0.88 : 0.6,
      scrap: 32 + n * 7,
      isEntryRoom: n === 1,
      isBossRoom: n === 4,
      ascendTargetCoord: n === 1 ? 'dng_lin_f1_4' : undefined,
      descendTargetCoord: n === 4 ? 'dng_lin_f3_1' : undefined,
    })
  ),
  // Floor 3: 1234 (Horizontal 4x1 West -> East)
  ...[1, 2, 3, 4].map((n) =>
    createDungeonRoomAndCell({
      coord: `dng_lin_f3_${n}`,
      mapId: 'map_bog_linear_spire',
      dungeonId: 'dng_linear',
      floor: 3,
      cellLabel: String(n),
      floorCol: n - 1,
      floorRow: 0,
      title: `Linear B3F Conduit [${n}]`,
      bannerTitle: `SUNKEN SPIRE (LINEAR) · B3F [${n}/4]`,
      landmarkLabel: n === 1 ? 'B3F ASCEND CONDUIT TO B2F' : n === 4 ? 'B3F GUARDIAN & B4F DESCENT' : `B3F CONDUIT SPAN [${n}]`,
      routes: {
        ...(n > 1 ? { W: `dng_lin_f3_${n - 1}` } : {}),
        ...(n < 4 ? { E: `dng_lin_f3_${n + 1}` } : {}),
      },
      grid: n === 1 ? TPL_ENTRY_CONDUIT : n === 4 ? TPL_BOSS_CONDUIT_CHAMBER_W : n === 3 ? TPL_VAULT_CHAMBER : TPL_CORRIDOR_CHAMBER,
      ambientTintColor: '#22d3ee',
      ...(n === 4 ? { enemySpawnTypes: { K: 'camelot_knight', o: 'orc_warrior', W: 'bog_wurm_queen' } } : {}),
      equipmentIds: ['wz650_prism_lance', 'hallowed_scepter', 'grace_edge', 'siegebreaker'],
      gemIds: ['moonstone', 'rubellite', 'demantoid', 'kyanite'],
      equipmentDropChance: n === 4 ? 0.92 : 0.7,
      scrap: 42 + n * 8,
      isEntryRoom: n === 1,
      isBossRoom: n === 4,
      ascendTargetCoord: n === 1 ? 'dng_lin_f2_4' : undefined,
      descendTargetCoord: n === 4 ? 'dng_lin_f4_1' : undefined,
    })
  ),
  // Floor 4: 4321 (Horizontal 4x1 East -> West: col 0 is '4', col 1 is '3', col 2 is '2', col 3 is '1')
  ...[1, 2, 3, 4].map((n) =>
    createDungeonRoomAndCell({
      coord: `dng_lin_f4_${n}`,
      mapId: 'map_bog_linear_spire',
      dungeonId: 'dng_linear',
      floor: 4,
      cellLabel: String(n),
      floorCol: 4 - n,
      floorRow: 0,
      title: `Linear B4F Sanctum [${n}]`,
      bannerTitle: `SUNKEN SPIRE (LINEAR) · B4F REVERSE [${n}/4]`,
      landmarkLabel: n === 1 ? 'B4F ASCEND CONDUIT TO B3F' : n === 4 ? 'B4F FINAL BOSS & DEPTH CONDUIT' : `B4F WESTWARD APPROACH [${n}]`,
      routes: {
        ...(n > 1 ? { E: `dng_lin_f4_${n - 1}` } : {}),
        ...(n < 4 ? { W: `dng_lin_f4_${n + 1}` } : {}),
      },
      grid: n === 1 ? TPL_ENTRY_CONDUIT : n === 4 ? TPL_BOSS_CONDUIT_CHAMBER_E : n === 3 ? TPL_VAULT_CHAMBER : TPL_CORRIDOR_CHAMBER,
      ambientTintColor: '#e879f9',
      safetyTier: 'abyss',
      ...(n === 4 ? { enemySpawnTypes: { K: 'camelot_knight', o: 'orc_warrior', W: 'bog_wurm_queen' } } : {}),
      equipmentIds: ['wz650_prism_lance', 'wz200_manacore_staff', 'hallowed_scepter', 'grace_edge', 'siegebreaker'],
      gemIds: ['moonstone', 'rubellite', 'demantoid', 'kyanite', 'titanite', 'carnelian'],
      equipmentDropChance: n === 4 ? 1.0 : 0.8,
      scrap: 54 + n * 10,
      isEntryRoom: n === 1,
      isBossRoom: n === 4,
      isFinalRoom: n === 4,
      ascendTargetCoord: n === 1 ? 'dng_lin_f3_4' : undefined,
    })
  ),
];

// ─── 4. ROUNDHOUSE DUNGEON (2 FLOORS: F1 3x3 RING a..h, F2 4x4 RING a..l) ────

const ROUNDHOUSE_F1_SPECS: Array<{
  label: string;
  col: number;
  row: number;
  routes: Partial<Record<AetherCardinalDir, string>>;
}> = [
  { label: 'a', col: 0, row: 0, routes: { E: 'dng_rnd_f1_b', S: 'dng_rnd_f1_h' } },
  { label: 'b', col: 1, row: 0, routes: { W: 'dng_rnd_f1_a', E: 'dng_rnd_f1_c' } },
  { label: 'c', col: 2, row: 0, routes: { W: 'dng_rnd_f1_b', S: 'dng_rnd_f1_d' } },
  { label: 'd', col: 2, row: 1, routes: { N: 'dng_rnd_f1_c', S: 'dng_rnd_f1_e' } },
  { label: 'e', col: 2, row: 2, routes: { N: 'dng_rnd_f1_d', W: 'dng_rnd_f1_f' } },
  { label: 'f', col: 1, row: 2, routes: { E: 'dng_rnd_f1_e', W: 'dng_rnd_f1_g' } },
  { label: 'g', col: 0, row: 2, routes: { E: 'dng_rnd_f1_f', N: 'dng_rnd_f1_h' } },
  { label: 'h', col: 0, row: 1, routes: { S: 'dng_rnd_f1_g', N: 'dng_rnd_f1_a' } },
];

const ROUNDHOUSE_F2_SPECS: Array<{
  label: string;
  col: number;
  row: number;
  routes: Partial<Record<AetherCardinalDir, string>>;
}> = [
  // Floor 2:
  // bcde (row 0)
  // a  f (row 1)
  // l  g (row 2)
  // kjih (row 3)
  { label: 'a', col: 0, row: 1, routes: { N: 'dng_rnd_f2_b', S: 'dng_rnd_f2_l' } },
  { label: 'b', col: 0, row: 0, routes: { S: 'dng_rnd_f2_a', E: 'dng_rnd_f2_c' } },
  { label: 'c', col: 1, row: 0, routes: { W: 'dng_rnd_f2_b', E: 'dng_rnd_f2_d' } },
  { label: 'd', col: 2, row: 0, routes: { W: 'dng_rnd_f2_c', E: 'dng_rnd_f2_e' } },
  { label: 'e', col: 3, row: 0, routes: { W: 'dng_rnd_f2_d', S: 'dng_rnd_f2_f' } },
  { label: 'f', col: 3, row: 1, routes: { N: 'dng_rnd_f2_e', S: 'dng_rnd_f2_g' } },
  { label: 'g', col: 3, row: 2, routes: { N: 'dng_rnd_f2_f', S: 'dng_rnd_f2_h' } },
  { label: 'h', col: 3, row: 3, routes: { N: 'dng_rnd_f2_g', W: 'dng_rnd_f2_i' } },
  { label: 'i', col: 2, row: 3, routes: { E: 'dng_rnd_f2_h', W: 'dng_rnd_f2_j' } },
  { label: 'j', col: 1, row: 3, routes: { E: 'dng_rnd_f2_i', W: 'dng_rnd_f2_k' } },
  { label: 'k', col: 0, row: 3, routes: { E: 'dng_rnd_f2_j', N: 'dng_rnd_f2_l' } },
  { label: 'l', col: 0, row: 2, routes: { S: 'dng_rnd_f2_k', N: 'dng_rnd_f2_a' } },
];

const roundhouseEntries = [
  ...ROUNDHOUSE_F1_SPECS.map((s, idx) =>
    createDungeonRoomAndCell({
      coord: `dng_rnd_f1_${s.label}`,
      mapId: 'map_bog_roundhouse_catacombs',
      dungeonId: 'dng_roundhouse',
      floor: 1,
      cellLabel: s.label,
      floorCol: s.col,
      floorRow: s.row,
      title: `Roundhouse B1F Ring [${s.label}]`,
      bannerTitle: `ROUNDHOUSE CATACOMBS · B1F RING [${s.label.toUpperCase()}]`,
      landmarkLabel:
        s.label === 'a'
          ? 'B1F RING ENTRY & SURFACE CONDUIT'
          : s.label === 'e'
            ? 'B1F RING GUARDIAN & B2F DESCENT CONDUIT'
            : `B1F PERIMETER RING CHAMBER [${s.label.toUpperCase()}]`,
      routes: s.routes,
      grid:
        s.label === 'a'
          ? TPL_B1F_ENTRY_SHRINE
          : s.label === 'e'
            ? TPL_BOSS_CONDUIT_CHAMBER_N
            : idx % 2 === 1
              ? TPL_VAULT_CHAMBER
              : TPL_CORRIDOR_CHAMBER,
      ambientTintColor: '#38bdf8',
      ...(s.label === 'e'
        ? { enemySpawnTypes: { K: 'camelot_knight', o: 'orc_warrior', W: 'bog_wurm_queen' } }
        : {}),
      equipmentIds: ['m300_hasta', 'ls900_swordspear', 'b25_brushcutter', 'm350_mauler'],
      gemIds: ['spinel', 'hematite', 'moonstone', 'charoite'],
      equipmentDropChance: s.label === 'e' ? 0.85 : 0.6,
      scrap: 28 + idx * 4,
      isEntryRoom: s.label === 'a',
      isBossRoom: s.label === 'e',
      descendTargetCoord: s.label === 'e' ? 'dng_rnd_f2_a' : undefined,
    })
  ),
  ...ROUNDHOUSE_F2_SPECS.map((s, idx) =>
    createDungeonRoomAndCell({
      coord: `dng_rnd_f2_${s.label}`,
      mapId: 'map_bog_roundhouse_catacombs',
      dungeonId: 'dng_roundhouse',
      floor: 2,
      cellLabel: s.label,
      floorCol: s.col,
      floorRow: s.row,
      title: `Roundhouse B2F Outer Ring [${s.label}]`,
      bannerTitle: `ROUNDHOUSE CATACOMBS · B2F 4×4 RING [${s.label.toUpperCase()}]`,
      landmarkLabel:
        s.label === 'a'
          ? 'B2F ASCEND CONDUIT TO B1F'
          : s.label === 'h'
            ? 'B2F FINAL BOSS & DEPTH ADVANCE CONDUIT'
            : `B2F OUTER RING GALLERY [${s.label.toUpperCase()}]`,
      routes: s.routes,
      grid:
        s.label === 'a'
          ? TPL_ENTRY_CONDUIT
          : s.label === 'h'
            ? TPL_BOSS_CONDUIT_CHAMBER_N
            : idx % 3 === 0
              ? TPL_VAULT_CHAMBER
              : TPL_CORRIDOR_CHAMBER,
      ambientTintColor: '#c084fc',
      safetyTier: s.label === 'h' ? 'abyss' : 'hazard',
      ...(s.label === 'h'
        ? { enemySpawnTypes: { K: 'camelot_knight', o: 'orc_warrior', W: 'bog_wurm_queen' } }
        : {}),
      equipmentIds: ['wz650_prism_lance', 'rs450_radiant_projector', 'hallowed_scepter', 'grace_edge', 'siegebreaker'],
      gemIds: ['kyanite', 'rubellite', 'demantoid', 'titanite', 'moonstone'],
      equipmentDropChance: s.label === 'h' ? 1.0 : 0.72,
      scrap: 38 + idx * 5,
      isEntryRoom: s.label === 'a',
      isBossRoom: s.label === 'h',
      isFinalRoom: s.label === 'h',
      ascendTargetCoord: s.label === 'a' ? 'dng_rnd_f1_e' : undefined,
    })
  ),
];

// ─── 5. ASSEMBLED DUNGEON SPECS, MAP DEFINITIONS & LOOKUP HELPERS ────────────

function groupCellsIntoFloors(
  cells: DungeonRoomCellSpec[],
  floorMeta: Array<{
    floor: number;
    title: string;
    floorLayout: DungeonFloorDefinition['floorLayout'];
    gridCols: number;
    gridRows: number;
  }>
): DungeonFloorDefinition[] {
  return floorMeta.map((fm) => ({
    ...fm,
    rooms: cells.filter((c) => c.floor === fm.floor),
  }));
}

/**
 * Canonical `DungeonMapSpec` for the 6-floor Cathedral Crypts Dungeon (`dng_looping`).
 */
export const LOOPING_DUNGEON_SPEC: DungeonMapSpec = {
  dungeonId: 'dng_looping',
  name: 'Cathedral Crypts (6-Floor Dungeon)',
  mode: 'dungeon',
  layout: 'looping',
  surfaceRoomCoord: '4,2',
  floors: groupCellsIntoFloors(
    loopingEntries.map((e) => e.cell),
    [
      {
        floor: 1,
        title: 'B1F Linear Vestibule (1234)',
        floorLayout: 'linear_h_lr',
        gridCols: 4,
        gridRows: 1,
      },
      {
        floor: 2,
        title: 'B2F Roundhouse Catacombs (3×3 Ring · Locked Room [e])',
        floorLayout: 'roundhouse_3x3',
        gridCols: 3,
        gridRows: 3,
      },
      {
        floor: 3,
        title: 'B3F Conduit & Counterweight Puzzle (1234)',
        floorLayout: 'linear_h_lr',
        gridCols: 4,
        gridRows: 1,
      },
      {
        floor: 4,
        title: 'B4F Reverse Abyssal Core (4321 · Key Boss [3] & Descent [4])',
        floorLayout: 'linear_h_rl',
        gridCols: 4,
        gridRows: 1,
      },
      {
        floor: 5,
        title: 'B5F Deep Dark-Stone Ossuary (1234 · Crypt Warden [4])',
        floorLayout: 'linear_h_lr',
        gridCols: 4,
        gridRows: 1,
      },
      {
        floor: 6,
        title: 'B6F Deepest Cathedral Crypt Sanctum (4321 · Final Sovereign [4])',
        floorLayout: 'linear_h_rl',
        gridCols: 4,
        gridRows: 1,
      },
    ]
  ),
};

/**
 * Canonical `DungeonMapSpec` for the 4-floor Sunken Spire Gauntlet Escalating Descent (`dng_linear`).
 */
export const LINEAR_DUNGEON_SPEC: DungeonMapSpec = {
  dungeonId: 'dng_linear',
  name: 'Sunken Spire Gauntlet (4-Floor Descent)',
  mode: 'descent',
  layout: 'linear',
  surfaceRoomCoord: '9,-1',
  floors: groupCellsIntoFloors(
    linearEntries.map((e) => e.cell),
    [
      {
        floor: 1,
        title: 'B1F Eastward Gallery (1234)',
        floorLayout: 'linear_h_lr',
        gridCols: 4,
        gridRows: 1,
      },
      {
        floor: 2,
        title: 'B2F Northward Shaft (4/3/2/1)',
        floorLayout: 'linear_v_bt',
        gridCols: 1,
        gridRows: 4,
      },
      {
        floor: 3,
        title: 'B3F Eastward Conduit (1234)',
        floorLayout: 'linear_h_lr',
        gridCols: 4,
        gridRows: 1,
      },
      {
        floor: 4,
        title: 'B4F Westward Sanctum (4321)',
        floorLayout: 'linear_h_rl',
        gridCols: 4,
        gridRows: 1,
      },
    ]
  ),
};

/**
 * Canonical `DungeonMapSpec` for the 2-floor Cathedral Ring Catacombs Escalating Descent (`dng_roundhouse`).
 */
export const ROUNDHOUSE_DUNGEON_SPEC: DungeonMapSpec = {
  dungeonId: 'dng_roundhouse',
  name: 'Cathedral Ring Catacombs (2-Floor Descent)',
  mode: 'descent',
  layout: 'roundhouse',
  surfaceRoomCoord: '8,1',
  floors: groupCellsIntoFloors(
    roundhouseEntries.map((e) => e.cell),
    [
      {
        floor: 1,
        title: 'B1F Inner Ring Cloister (3×3 Ring · a..h)',
        floorLayout: 'roundhouse_3x3',
        gridCols: 3,
        gridRows: 3,
      },
      {
        floor: 2,
        title: 'B2F Outer Ring Nave (4×4 Ring · a..l)',
        floorLayout: 'roundhouse_4x4',
        gridCols: 4,
        gridRows: 4,
      },
    ]
  ),
};

/**
 * Registry of all 5 multi-floor dungeon specifications (`dng_looping`, `dng_linear`, `dng_roundhouse`, `dng_undercroft`, `dng_albion_prison`).
 */
export const ALL_DUNGEON_MAP_SPECS: Record<string, DungeonMapSpec> = {
  dng_looping: LOOPING_DUNGEON_SPEC,
  dng_linear: LINEAR_DUNGEON_SPEC,
  dng_roundhouse: ROUNDHOUSE_DUNGEON_SPEC,
  dng_undercroft: UNDERCROFT_DUNGEON_SPEC,
  dng_albion_prison: ALBION_PRISON_DUNGEON_SPEC,
};

/**
 * Ordered list of all 28 room coordinates across the 6-floor Cathedral Crypts Dungeon.
 */
export const BOG_SUNKEN_CRYPT_DUNGEON_ROOM_COORDS: readonly string[] = loopingEntries.map(
  (e) => e.room.coord
);

/**
 * Ordered list of all 64 dungeon `RoomDefinition` entries across Cathedral Crypts (`28`), Linear (`16`), and Roundhouse (`20`) dungeons.
 */
export const BOG_SUNKEN_CRYPT_DUNGEON_ROOMS: readonly RoomDefinition[] = [
  ...loopingEntries.map((e) => e.room),
  ...linearEntries.map((e) => e.room),
  ...roundhouseEntries.map((e) => e.room),
];

/**
 * Individual `RoomDefinition` exports for the 28 Cathedral Crypts Dungeon rooms (`dng_f1_r1`..`dng_f6_r4`), auto-discovered by `database/world/index.ts`.
 */
export const [
  roomDngF1R1,
  roomDngF1R2,
  roomDngF1R3,
  roomDngF1R4,
  roomDngF2R1,
  roomDngF2R2,
  roomDngF2R3,
  roomDngF2R4,
  roomDngF2R5,
  roomDngF2R6,
  roomDngF2R7,
  roomDngF2R8,
  roomDngF3R1,
  roomDngF3R2,
  roomDngF3R3,
  roomDngF3R4,
  roomDngF4R1,
  roomDngF4R2,
  roomDngF4R3,
  roomDngF4R4,
  roomDngF5R1,
  roomDngF5R2,
  roomDngF5R3,
  roomDngF5R4,
  roomDngF6R1,
  roomDngF6R2,
  roomDngF6R3,
  roomDngF6R4,
] = loopingEntries.map((e) => e.room);

/**
 * Individual `RoomDefinition` exports for the 16 Linear Keep Dungeon rooms (`dng_lin_f1_r1`..`dng_lin_f4_r4`), auto-discovered by `database/world/index.ts`.
 */
export const [
  roomDngLinF1R1,
  roomDngLinF1R2,
  roomDngLinF1R3,
  roomDngLinF1R4,
  roomDngLinF2R1,
  roomDngLinF2R2,
  roomDngLinF2R3,
  roomDngLinF2R4,
  roomDngLinF3R1,
  roomDngLinF3R2,
  roomDngLinF3R3,
  roomDngLinF3R4,
  roomDngLinF4R1,
  roomDngLinF4R2,
  roomDngLinF4R3,
  roomDngLinF4R4,
] = linearEntries.map((e) => e.room);

/**
 * Individual `RoomDefinition` exports for the 20 Roundhouse Vault Dungeon rooms (`dng_rnd_f1_a`..`dng_rnd_f2_l`), auto-discovered by `database/world/index.ts`.
 */
export const [
  roomDngRndF1A,
  roomDngRndF1B,
  roomDngRndF1C,
  roomDngRndF1D,
  roomDngRndF1E,
  roomDngRndF1F,
  roomDngRndF1G,
  roomDngRndF1H,
  roomDngRndF2A,
  roomDngRndF2B,
  roomDngRndF2C,
  roomDngRndF2D,
  roomDngRndF2E,
  roomDngRndF2F,
  roomDngRndF2G,
  roomDngRndF2H,
  roomDngRndF2I,
  roomDngRndF2J,
  roomDngRndF2K,
  roomDngRndF2L,
] = roundhouseEntries.map((e) => e.room);

const DUNGEON_CELL_BY_COORD: Record<string, DungeonRoomCellSpec> = Object.fromEntries([
  ...[...loopingEntries, ...linearEntries, ...roundhouseEntries].map(
    (e): [string, DungeonRoomCellSpec] => [e.cell.coord, e.cell]
  ),
  ...UNDERCROFT_DUNGEON_CELLS.map((c): [string, DungeonRoomCellSpec] => [c.coord, c]),
  ...ALBION_PRISON_DUNGEON_CELLS.map((c): [string, DungeonRoomCellSpec] => [c.coord, c]),
]);

/**
 * Checks whether a room coordinate belongs to any multi-floor dungeon (`dng_looping`, `dng_linear`, `dng_roundhouse`, `dng_undercroft`, or `dng_albion_prison`).
 */
export function isBogSunkenCryptDungeonRoom(roomCoord: string | undefined): boolean {
  if (!roomCoord) return false;
  return (
    Boolean(DUNGEON_CELL_BY_COORD[roomCoord]) ||
    roomCoord.startsWith('dng_') ||
    roomCoord.startsWith('und_f') ||
    roomCoord.startsWith('prison_f')
  );
}

/**
 * Returns the `DungeonRoomCellSpec` and parent `DungeonMapSpec` for a dungeon room coordinate, or `null` if not in a dungeon.
 */
export function parseBogDungeonRoomCoord(
  roomCoord: string | undefined
): (DungeonRoomCellSpec & {
  maxFloors: number;
  mode: DungeonMapSpec['mode'];
  layout: DungeonMapSpec['layout'];
  dungeonName: string;
  surfaceRoomCoord: string;
}) | null {
  if (!roomCoord) return null;
  const cell = DUNGEON_CELL_BY_COORD[roomCoord];
  if (!cell) return null;
  const spec = ALL_DUNGEON_MAP_SPECS[cell.dungeonId] || LOOPING_DUNGEON_SPEC;
  return {
    ...cell,
    maxFloors: spec.floors.length,
    mode: spec.mode,
    layout: spec.layout,
    dungeonName: spec.name,
    surfaceRoomCoord: spec.surfaceRoomCoord,
  };
}

/**
 * Returns the `DungeonMapSpec` for a given `dungeonId` (`'dng_looping' | 'dng_linear' | 'dng_roundhouse' | 'dng_undercroft' | 'dng_albion_prison'`).
 */
export function getDungeonMapSpec(dungeonId: string | undefined): DungeonMapSpec {
  if (dungeonId && ALL_DUNGEON_MAP_SPECS[dungeonId]) {
    return ALL_DUNGEON_MAP_SPECS[dungeonId];
  }
  return LOOPING_DUNGEON_SPEC;
}

/**
 * Returns all room coordinates owned exclusively by a given `dungeonId` (including the Lady of the Lake Arena `2,1` for `dng_undercroft`).
 */
export function getDungeonRoomCoords(dungeonId: string): string[] {
  const spec = ALL_DUNGEON_MAP_SPECS[dungeonId];
  if (!spec) return [];
  const coords = spec.floors.flatMap((floor) => floor.rooms.map((cell) => cell.coord));
  if (dungeonId === 'dng_undercroft' && !coords.includes('2,1')) {
    coords.push('2,1');
  }
  return coords;
}

/**
 * Canonical database definition for `mapBogSunkenCrypts` (`Cathedral Crypts — 6-Floor Task-Gated Dungeon`, id `'map_bog_sunken_crypts'`, scope `'local'`).
 */
export const mapBogSunkenCrypts: MapDefinition = {
  id: 'map_bog_sunken_crypts',
  name: 'Cathedral Crypts (6-Floor Dungeon)',
  title: '6-Floor Task-Gated Cathedral Crypts Dungeon (Entered via Graveyard 4,2)',
  scope: 'local',
  areaId: 'camelot_border_town',
  biomeId: 'belldor_bog',
  specStatus: 'LOCKED',
  docRef: 'Belldor Outskirts Layout Revision.md',
  openDesignId: 'OD-BOG-DNG-01',
  description:
    'A 6-floor, 28-room subterranean crypt complex entered from the Cathedral Graveyard (4,2). Combines Linear, Roundhouse, and deep dark-stone Ossuary tiers (B1F–B6F) with Local Shrines, counterweight switches, and mid-dungeon Crypt Wardens.',
  localRoomCoords: loopingEntries.map((e) => e.room.coord),
  globalRoomSlots: [],
  connectedMapIds: ['map_border_town_cathedral'],
  dungeonSpec: LOOPING_DUNGEON_SPEC,
  zoneFeatures: [
    {
      name: 'B1F Linear Vestibule (Rooms 1–4)',
      status: 'LOCKED',
      coord: 'dng_f1_r1',
    },
    {
      name: 'B2F Roundhouse Catacombs (3×3 Ring a..h & Key-Locked Room [e])',
      status: 'LOCKED',
      coord: 'dng_f2_r1',
    },
    {
      name: 'B3F Conduit & Counterweight Puzzle Sanctum (Rooms 1–4)',
      status: 'LOCKED',
      coord: 'dng_f3_r4',
    },
    {
      name: 'B4F Reverse Abyssal Core (4321 · Key-Warden Boss [3] & Deep Descent [4])',
      status: 'LOCKED',
      coord: 'dng_f4_r4',
    },
    {
      name: 'B5F Deep Dark-Stone Ossuary (1234 · Local Shrine & Crypt Warden [4])',
      status: 'LOCKED',
      coord: 'dng_f5_r1',
    },
    {
      name: 'B6F Deepest Cathedral Crypt Sanctum (4321 · Local Shrine & Final Sovereign [4])',
      status: 'LOCKED',
      coord: 'dng_f6_r4',
    },
  ],
};

/**
 * Canonical database definition for `mapBogLinearSpire` (`Sunken Spire Gauntlet — 4-Floor Linear Dungeon`, id `'map_bog_linear_spire'`, scope `'local'`).
 */
export const mapBogLinearSpire: MapDefinition = {
  id: 'map_bog_linear_spire',
  name: 'Sunken Spire Gauntlet (Linear Dungeon)',
  title: '4-Floor Alternating Linear Dungeon (F1: 1234 · F2: 4/3/2/1 · F3: 1234 · F4: 4321)',
  scope: 'local',
  areaId: 'm00_the_bog',
  biomeId: 'belldor_bog',
  specStatus: 'LOCKED',
  docRef: 'bog-v2.md',
  openDesignId: 'OD-BOG-DNG-02',
  description:
    'A 4-floor, 16-room Linear Dungeon with defined floor borders: Floor 1 progresses West-to-East (1234), Floor 2 ascends South-to-North (4/3/2/1), Floor 3 progresses West-to-East (1234), and Floor 4 reverses East-to-West (4321).',
  localRoomCoords: linearEntries.map((e) => e.room.coord),
  globalRoomSlots: [],
  connectedMapIds: ['map_belldor_spoke_capitals'],
  dungeonSpec: LINEAR_DUNGEON_SPEC,
  zoneFeatures: [
    { name: 'B1F Eastward Gallery (1234)', status: 'LOCKED', coord: 'dng_lin_f1_1' },
    { name: 'B2F Northward Shaft (4/3/2/1)', status: 'LOCKED', coord: 'dng_lin_f2_1' },
    { name: 'B3F Eastward Conduit (1234)', status: 'LOCKED', coord: 'dng_lin_f3_1' },
    { name: 'B4F Westward Sanctum (4321)', status: 'LOCKED', coord: 'dng_lin_f4_4' },
  ],
};

/**
 * Canonical database definition for `mapBogRoundhouseCatacombs` (`Cathedral Ring Catacombs — 2-Floor Roundhouse Dungeon`, id `'map_bog_roundhouse_catacombs'`, scope `'local'`).
 */
export const mapBogRoundhouseCatacombs: MapDefinition = {
  id: 'map_bog_roundhouse_catacombs',
  name: 'Cathedral Ring Catacombs (Roundhouse Dungeon)',
  title: '2-Floor Concentric Ring Roundhouse Dungeon (F1: 3×3 a..h · F2: 4×4 a..l)',
  scope: 'local',
  areaId: 'm00_the_bog',
  biomeId: 'belldor_bog',
  specStatus: 'LOCKED',
  docRef: 'bog-v2.md',
  openDesignId: 'OD-BOG-DNG-03',
  description:
    'A 2-floor, 20-room Roundhouse Dungeon featuring hollow central courtyards and defined outer borders: Floor 1 forms an 8-room 3×3 ring (abc / h d / gfe) and Floor 2 expands into a 12-room 4×4 ring (bcde / a  f / l  g / kjih).',
  localRoomCoords: roundhouseEntries.map((e) => e.room.coord),
  globalRoomSlots: [],
  connectedMapIds: ['map_belldor_spoke_capitals'],
  dungeonSpec: ROUNDHOUSE_DUNGEON_SPEC,
  zoneFeatures: [
    { name: 'B1F 3×3 Ring Cloister (a..h)', status: 'LOCKED', coord: 'dng_rnd_f1_a' },
    { name: 'B2F 4×4 Ring Nave (a..l)', status: 'LOCKED', coord: 'dng_rnd_f2_h' },
  ],
};
