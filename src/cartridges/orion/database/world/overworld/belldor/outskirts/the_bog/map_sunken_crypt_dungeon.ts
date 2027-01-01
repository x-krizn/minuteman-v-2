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
  VolumetricStairPrefabId,
} from '../../../../../../types';
import {
  ALBION_PRISON_DUNGEON_CELLS,
  ALBION_PRISON_DUNGEON_SPEC,
} from '../../camelot_heartland/border_town/map_albion_prison';
import {
  UNDERCROFT_DUNGEON_CELLS,
  UNDERCROFT_DUNGEON_SPEC,
} from '../../camelot_heartland/border_town/map_undercroft_dungeon';
import {
  buildBossArenaGrid28x24,
  buildBufferRoomGrid16x12,
  buildCombatRoomGrid24x18,
} from './dungeonRoomTemplates';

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
  safetyTier?: 'sanctuary' | 'hazard' | 'abyss';
  enemySpawnTypes?: EnemySpawnMap;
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
      ambientDarkness:
        args.safetyTier === 'sanctuary'
          ? 0.42
          : Math.min(0.7, 0.54 + (args.floor - 1) * 0.04),
      cornerShadowIntensity:
        args.safetyTier === 'sanctuary'
          ? 0.62
          : Math.min(0.9, 0.76 + (args.floor - 1) * 0.03),
      playerVisionRadiusPx: args.isBossRoom ? 92 : 84,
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

// ─── 2. CATHEDRAL CRYPTS (6 FLOORS: HYBRID LINEAR + ROUNDHOUSE + TASK GATES) ─
// Killing the boss on Floor 4 (`dng_f4_r3`) grants the key (`dng_loop_f4_boss_key`) to Floor 2 Room [e] (`dng_f2_r5`)
// that unlocks (`dng_loop_f2_room_unlocked`) the puzzle on Floor 3 (`dng_f3_r4`)
// which unlocks (`dng_loop_f3_puzzle_solved`) the pre-boss buffer (`dng_f4_buf2`) and Abyssal Sanctum (`dng_f4_r4`) -> B5F/B6F.

const loopingEntries = [
  // Floor 1: Linear West -> East (Entry Buffer -> 24x18 -> 24x18 -> Pre-Boss Shrine Buffer -> 28x24 Boss)
  createDungeonRoomAndCell({
    coord: 'dng_f1_r1',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 1,
    cellLabel: '1',
    floorCol: 0,
    floorRow: 0,
    title: 'B1F Sunken Mire Entry [1]',
    bannerTitle: 'CATHEDRAL CRYPTS · B1F ENTRY BUFFER [1/5]',
    landmarkLabel: 'SAFE ENTRY BUFFER · SURFACE RETURN CONDUIT & B1F POE SHRINE',
    routes: { E: 'dng_f1_r2' },
    grid: buildBufferRoomGrid16x12({
      theme: 'crypt',
      openDirs: ['E'],
      hasShrine: true,
      hasConduit: true,
    }),
    ambientTintColor: '#38bdf8',
    safetyTier: 'sanctuary',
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
    bannerTitle: 'CATHEDRAL CRYPTS · B1F CAUSEWAY [2/5]',
    landmarkLabel: 'B1F CAUSEWAY GALLERY',
    routes: { W: 'dng_f1_r1', E: 'dng_f1_r3' },
    grid: buildCombatRoomGrid24x18({
      theme: 'crypt',
      variant: 'volumetric_stair',
      stairPrefab: 't2_b',
      openDirs: ['W', 'E'],
    }),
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
    title: 'B1F Reliquary Colonnade [3]',
    bannerTitle: 'CATHEDRAL CRYPTS · B1F RELIQUARY [3/5]',
    landmarkLabel: 'B1F RELIQUARY ALCOVE',
    routes: { W: 'dng_f1_r2', E: 'dng_f1_buf' },
    grid: buildCombatRoomGrid24x18({
      theme: 'crypt',
      variant: 'vault',
      openDirs: ['W', 'E'],
    }),
    ambientTintColor: '#38bdf8',
    equipmentIds: ['b25_brushcutter', 'm350_mauler', 'ls900_swordspear', 'arc_conductor'],
    gemIds: ['moonstone', 'rubellite', 'spinel'],
    equipmentDropChance: 0.65,
    scrap: 35,
  }),
  createDungeonRoomAndCell({
    coord: 'dng_f1_buf',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 1,
    cellLabel: 'S',
    floorCol: 3,
    floorRow: 0,
    title: 'B1F Warden Antechamber [S]',
    bannerTitle: 'CATHEDRAL CRYPTS · B1F PRE-BOSS SHRINE [4/5]',
    landmarkLabel: 'SAFE PRE-BOSS BUFFER · LOCAL POE SHRINE · EAST TO MIRE WARDEN',
    routes: { W: 'dng_f1_r3', E: 'dng_f1_r4' },
    grid: buildBufferRoomGrid16x12({
      theme: 'crypt',
      openDirs: ['W', 'E'],
      hasShrine: true,
    }),
    ambientTintColor: '#a855f7',
    safetyTier: 'sanctuary',
    equipmentIds: ['b25_brushcutter', 'm350_mauler', 'ls900_swordspear'],
    gemIds: ['moonstone', 'spinel'],
    equipmentDropChance: 0.65,
    scrap: 36,
  }),
  createDungeonRoomAndCell({
    coord: 'dng_f1_r4',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 1,
    cellLabel: 'B',
    floorCol: 4,
    floorRow: 0,
    title: 'B1F Mire Warden Sanctum [4]',
    bannerTitle: 'CATHEDRAL CRYPTS · B1F WARDEN BOSS ARENA [5/5]',
    landmarkLabel: 'B1F BOSS ARENA & B2F DESCENT CONDUIT',
    routes: { W: 'dng_f1_buf' },
    grid: buildBossArenaGrid28x24({
      theme: 'crypt',
      openDirs: ['W'],
      bossChar: 'K',
      hasConduit: true,
      hasVault: true,
    }),
    ambientTintColor: '#a855f7',
    enemySpawnTypes: { K: 'camelot_siege_knight', o: 'orc_warrior', W: 'bog_wurm_queen' },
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
    bannerTitle: 'CATHEDRAL CRYPTS · B2F ENTRY BUFFER [a]',
    landmarkLabel: 'SAFE FLOOR BUFFER · B2F ASCEND CONDUIT TO B1F',
    routes: { E: 'dng_f2_r2', S: 'dng_f2_r8' },
    grid: buildBufferRoomGrid16x12({
      theme: 'crypt',
      openDirs: ['E', 'S'],
      hasShrine: false,
      hasConduit: true,
    }),
    ambientTintColor: '#818cf8',
    safetyTier: 'sanctuary',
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
    bannerTitle: 'CATHEDRAL CRYPTS · B2F ROUNDHOUSE [b]',
    landmarkLabel: 'B2F NORTHERN RING GALLERY',
    routes: { W: 'dng_f2_r1', E: 'dng_f2_r3' },
    grid: buildCombatRoomGrid24x18({
      theme: 'crypt',
      variant: 'cloister',
      openDirs: ['W', 'E'],
    }),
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
    bannerTitle: 'CATHEDRAL CRYPTS · B2F ROUNDHOUSE [c]',
    landmarkLabel: 'B2F OSSUARY CORNER',
    routes: { W: 'dng_f2_r2', S: 'dng_f2_r4' },
    grid: buildCombatRoomGrid24x18({
      theme: 'crypt',
      variant: 'vault',
      openDirs: ['W', 'S'],
    }),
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
    bannerTitle: 'CATHEDRAL CRYPTS · B2F ROUNDHOUSE [d]',
    landmarkLabel: 'B3F DESCENT CONDUIT & SEALED ROOM [e] GATE',
    routes: { N: 'dng_f2_r3', S: 'dng_f2_r5' },
    grid: buildCombatRoomGrid24x18({
      theme: 'crypt',
      variant: 'conduit_nexus',
      openDirs: ['N', 'S'],
      gatedDirs: ['S'],
    }),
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
    bannerTitle: 'CATHEDRAL CRYPTS · B2F SEALED VAULT [e]',
    landmarkLabel: 'B3F PUZZLE ACCESS MECHANISM [!]',
    routes: { N: 'dng_f2_r4', W: 'dng_f2_r6' },
    grid: buildCombatRoomGrid24x18({
      theme: 'crypt',
      variant: 'key_locked_vault',
      openDirs: ['N', 'W'],
      gatedDirs: ['N', 'W'],
    }),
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
    bannerTitle: 'CATHEDRAL CRYPTS · B2F ROUNDHOUSE [f]',
    landmarkLabel: 'B2F SOUTHERN RING GALLERY & VAULT GATE',
    routes: { E: 'dng_f2_r5', W: 'dng_f2_r7' },
    grid: buildCombatRoomGrid24x18({
      theme: 'crypt',
      variant: 'cloister',
      openDirs: ['E', 'W'],
      gatedDirs: ['E'],
    }),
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
    bannerTitle: 'CATHEDRAL CRYPTS · B2F ROUNDHOUSE [g]',
    landmarkLabel: 'B2F SOUTHWEST CATACOMB',
    routes: { E: 'dng_f2_r6', N: 'dng_f2_r8' },
    grid: buildCombatRoomGrid24x18({
      theme: 'crypt',
      variant: 'vault',
      openDirs: ['E', 'N'],
    }),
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
    bannerTitle: 'CATHEDRAL CRYPTS · B2F ROUNDHOUSE [h]',
    landmarkLabel: 'B2F WESTERN RING PASSAGE',
    routes: { S: 'dng_f2_r7', N: 'dng_f2_r1' },
    grid: buildCombatRoomGrid24x18({
      theme: 'crypt',
      variant: 'cloister',
      openDirs: ['S', 'N'],
    }),
    ambientTintColor: '#818cf8',
    equipmentIds: ['m350_mauler', 'wz450_sparkstrike', 'cl350_litany'],
    gemIds: ['charoite', 'rubellite', 'kyanite'],
    equipmentDropChance: 0.65,
    scrap: 34,
  }),

  // Floor 3: Linear (1 -> 2 -> 3 -> 4 Puzzle)
  createDungeonRoomAndCell({
    coord: 'dng_f3_r1',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 3,
    cellLabel: '1',
    floorCol: 0,
    floorRow: 0,
    title: 'B3F Abyssal Conduit Entry [1]',
    bannerTitle: 'CATHEDRAL CRYPTS · B3F ENTRY BUFFER [1/4]',
    landmarkLabel: 'SAFE FLOOR BUFFER · B3F ASCEND CONDUIT TO B2F',
    routes: { E: 'dng_f3_r2' },
    grid: buildBufferRoomGrid16x12({
      theme: 'crypt',
      openDirs: ['E'],
      hasShrine: false,
      hasConduit: true,
    }),
    ambientTintColor: '#22d3ee',
    safetyTier: 'sanctuary',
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
    bannerTitle: 'CATHEDRAL CRYPTS · B3F CONDUIT BRIDGE [2/4]',
    landmarkLabel: 'B3F SUNKEN BRIDGE & CORROSIVE CHASM',
    routes: { W: 'dng_f3_r1', E: 'dng_f3_r3' },
    grid: buildCombatRoomGrid24x18({
      theme: 'crypt',
      variant: 'cloister',
      openDirs: ['W', 'E'],
    }),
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
    bannerTitle: 'CATHEDRAL CRYPTS · B3F NEXUS [3/4]',
    landmarkLabel: 'B4F DESCENT CONDUIT & B3F PUZZLE GATE',
    routes: { W: 'dng_f3_r2', E: 'dng_f3_r4' },
    grid: buildCombatRoomGrid24x18({
      theme: 'crypt',
      variant: 'conduit_nexus',
      openDirs: ['W', 'E'],
      gatedDirs: ['E'],
    }),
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
    bannerTitle: 'CATHEDRAL CRYPTS · B3F PUZZLE SANCTUM [4/4]',
    landmarkLabel: 'ENGAGE ALL 3 LEVERS [1·2·3] TO UNLOCK B4F FINAL SANCTUM',
    routes: { W: 'dng_f3_r3' },
    grid: buildCombatRoomGrid24x18({
      theme: 'crypt',
      variant: 'tri_puzzle',
      openDirs: ['W'],
      gatedDirs: ['W'],
    }),
    ambientTintColor: '#f59e0b',
    equipmentIds: ['wz650_prism_lance', 'wz200_manacore_staff', 'hallowed_scepter', 'grace_edge'],
    gemIds: ['moonstone', 'rubellite', 'demantoid', 'kyanite', 'titanite', 'carnelian'],
    equipmentDropChance: 0.95,
    scrap: 70,
    isPuzzleRoom: true,
    requiredGateFlag: 'dng_loop_f2_room_unlocked',
    requiredGateHint: 'LOCKED: ACTIVATE THE MECHANISM IN B2F LOCKED ROOM [e] TO UNSEAL THE B3F PUZZLE CHAMBER',
  }),

  // Floor 4: Reverse East -> West (Entry Buffer -> 24x18 -> Shrine Buffer 1 -> 28x24 Key Boss -> Shrine Buffer 2 -> 28x24 Sanctum Boss)
  createDungeonRoomAndCell({
    coord: 'dng_f4_r1',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 4,
    cellLabel: '1',
    floorCol: 5,
    floorRow: 0,
    title: 'B4F Abyssal East Landing [1]',
    bannerTitle: 'CATHEDRAL CRYPTS · B4F ENTRY BUFFER [1/6]',
    landmarkLabel: 'SAFE FLOOR BUFFER · B4F ASCEND CONDUIT TO B3F',
    routes: { W: 'dng_f4_r2' },
    grid: buildBufferRoomGrid16x12({
      theme: 'crypt',
      openDirs: ['W'],
      hasShrine: false,
      hasConduit: true,
    }),
    ambientTintColor: '#e879f9',
    safetyTier: 'sanctuary',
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
    floorCol: 4,
    floorRow: 0,
    title: 'B4F Sovereign Approach [2]',
    bannerTitle: 'CATHEDRAL CRYPTS · B4F APPROACH [2/6]',
    landmarkLabel: 'B4F ABYSSAL CAUSEWAY',
    routes: { E: 'dng_f4_r1', W: 'dng_f4_buf1' },
    grid: buildCombatRoomGrid24x18({
      theme: 'crypt',
      variant: 'cloister',
      openDirs: ['E', 'W'],
    }),
    ambientTintColor: '#e879f9',
    safetyTier: 'abyss',
    equipmentIds: ['wz650_prism_lance', 'wz200_manacore_staff', 'hallowed_scepter', 'siegebreaker'],
    gemIds: ['moonstone', 'rubellite', 'demantoid', 'kyanite', 'titanite'],
    equipmentDropChance: 0.85,
    scrap: 58,
  }),
  createDungeonRoomAndCell({
    coord: 'dng_f4_buf1',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 4,
    cellLabel: 'S',
    floorCol: 3,
    floorRow: 0,
    title: 'B4F Key-Warden Antechamber [S]',
    bannerTitle: 'CATHEDRAL CRYPTS · B4F PRE-BOSS SHRINE [3/6]',
    landmarkLabel: 'SAFE PRE-BOSS BUFFER · LOCAL POE SHRINE · WEST TO KEY-WARDEN BOSS',
    routes: { E: 'dng_f4_r2', W: 'dng_f4_r3' },
    grid: buildBufferRoomGrid16x12({
      theme: 'crypt',
      openDirs: ['E', 'W'],
      hasShrine: true,
    }),
    ambientTintColor: '#e879f9',
    safetyTier: 'sanctuary',
    equipmentIds: ['wz650_prism_lance', 'hallowed_scepter', 'siegebreaker'],
    gemIds: ['moonstone', 'rubellite', 'kyanite'],
    equipmentDropChance: 0.85,
    scrap: 58,
  }),
  createDungeonRoomAndCell({
    coord: 'dng_f4_r3',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 4,
    cellLabel: 'B',
    floorCol: 2,
    floorRow: 0,
    title: 'B4F Key-Warden Boss Arena [3]',
    bannerTitle: 'CATHEDRAL CRYPTS · B4F KEY-WARDEN BOSS [4/6]',
    landmarkLabel: 'DEFEAT B4F BOSS FOR B2F KEY · WEST GATE REQUIRES B3F PUZZLE',
    routes: { E: 'dng_f4_buf1', W: 'dng_f4_buf2' },
    grid: buildBossArenaGrid28x24({
      theme: 'crypt',
      openDirs: ['E', 'W'],
      gatedDirs: ['W'],
      bossChar: 'K',
      hasConduit: true,
      hasVault: true,
    }),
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
    coord: 'dng_f4_buf2',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 4,
    cellLabel: 'S',
    floorCol: 1,
    floorRow: 0,
    title: 'B4F Sanctum Antechamber [S]',
    bannerTitle: 'CATHEDRAL CRYPTS · B4F SANCTUM SHRINE [5/6]',
    landmarkLabel: 'SAFE PRE-BOSS BUFFER · LOCAL POE SHRINE · WEST TO ABYSSAL SANCTUM BOSS',
    routes: { E: 'dng_f4_r3', W: 'dng_f4_r4' },
    grid: buildBufferRoomGrid16x12({
      theme: 'crypt',
      openDirs: ['E', 'W'],
      gatedDirs: ['E'],
      hasShrine: true,
    }),
    ambientTintColor: '#e879f9',
    safetyTier: 'sanctuary',
    equipmentIds: ['wz650_prism_lance', 'hallowed_scepter', 'grace_edge'],
    gemIds: ['moonstone', 'rubellite', 'kyanite'],
    equipmentDropChance: 0.9,
    scrap: 76,
    requiredGateFlag: 'dng_loop_f3_puzzle_solved',
    requiredGateHint: 'SEALED: SOLVE THE TRI-COUNTERWEIGHT PUZZLE ON B3F ROOM [4] TO UNLOCK THE B4F DEEP DESCENT',
  }),
  createDungeonRoomAndCell({
    coord: 'dng_f4_r4',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 4,
    cellLabel: 'B',
    floorCol: 0,
    floorRow: 0,
    title: 'B4F Abyssal Core Sanctum [4]',
    bannerTitle: 'CATHEDRAL CRYPTS · B4F ABYSSAL BOSS ARENA [6/6]',
    landmarkLabel: 'B4F SANCTUM GUARDIAN & B5F DEEP OSSUARY DESCENT CONDUIT',
    routes: { E: 'dng_f4_buf2' },
    grid: buildBossArenaGrid28x24({
      theme: 'crypt',
      openDirs: ['E'],
      bossChar: 'K',
      hasConduit: true,
      hasVault: true,
    }),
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

  // Floor 5: Dark Stone & Mire Deep Ossuary (West -> East)
  createDungeonRoomAndCell({
    coord: 'dng_f5_r1',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 5,
    cellLabel: '1',
    floorCol: 0,
    floorRow: 0,
    title: 'B5F Deep Ossuary Threshold [1]',
    bannerTitle: 'CATHEDRAL CRYPTS · B5F ENTRY BUFFER [1/5]',
    landmarkLabel: 'SAFE FLOOR BUFFER · ASCEND TO B4F · EAST TO DARK STONE CATACOMBS',
    routes: { E: 'dng_f5_r2' },
    grid: buildBufferRoomGrid16x12({
      theme: 'ossuary',
      openDirs: ['E'],
      hasShrine: false,
      hasConduit: true,
    }),
    ambientTintColor: '#a855f7',
    safetyTier: 'sanctuary',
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
    bannerTitle: 'CATHEDRAL CRYPTS · B5F DEEP OSSUARY [2/5]',
    landmarkLabel: 'DARK STONE CATACOMB & MIRE CHANNELS',
    routes: { W: 'dng_f5_r1', E: 'dng_f5_r3' },
    grid: buildCombatRoomGrid24x18({
      theme: 'ossuary',
      variant: 'cloister',
      openDirs: ['W', 'E'],
      enemies: [
        { char: 's', x: 7, y: 5 },
        { char: 'K', x: 12, y: 8 },
        { char: 'o', x: 16, y: 12 },
        { char: 'W', x: 8, y: 13 },
      ],
    }),
    ambientTintColor: '#a855f7',
    safetyTier: 'abyss',
    enemySpawnTypes: { K: 'camelot_duelist_knight', o: 'orc_warrior', W: 'bog_wurm', s: 'bog_crawler' },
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
    bannerTitle: 'CATHEDRAL CRYPTS · B5F RELIQUARY VAULT [3/5]',
    landmarkLabel: 'COUNTERWEIGHT SWITCH & PHASE-SEALED OSSUARY CACHE',
    routes: { W: 'dng_f5_r2', E: 'dng_f5_buf' },
    grid: buildCombatRoomGrid24x18({
      theme: 'ossuary',
      variant: 'switch_vault',
      openDirs: ['W', 'E'],
      enemies: [
        { char: 'K', x: 12, y: 8 },
        { char: 'W', x: 8, y: 13 },
        { char: 'o', x: 16, y: 13 },
      ],
    }),
    ambientTintColor: '#a855f7',
    safetyTier: 'abyss',
    enemySpawnTypes: { K: 'camelot_siege_knight', o: 'orc_warrior', W: 'bog_wurm' },
    equipmentIds: ['wz800_arclight_cannon', 'cl700_sanctifier', 'wz650_prism_lance', 'siegebreaker', 'sr910_longshot', 'vx700_ghost_rail'],
    gemIds: ['moonstone', 'rubellite', 'demantoid', 'kyanite', 'titanite'],
    equipmentDropChance: 0.9,
    scrap: 82,
  }),
  createDungeonRoomAndCell({
    coord: 'dng_f5_buf',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 5,
    cellLabel: 'S',
    floorCol: 3,
    floorRow: 0,
    title: 'B5F Crypt Warden Antechamber [S]',
    bannerTitle: 'CATHEDRAL CRYPTS · B5F PRE-BOSS SHRINE [4/5]',
    landmarkLabel: 'SAFE PRE-BOSS BUFFER · LOCAL POE SHRINE · EAST TO CRYPT WARDEN',
    routes: { W: 'dng_f5_r3', E: 'dng_f5_r4' },
    grid: buildBufferRoomGrid16x12({
      theme: 'ossuary',
      openDirs: ['W', 'E'],
      hasShrine: true,
    }),
    ambientTintColor: '#a855f7',
    safetyTier: 'sanctuary',
    equipmentIds: ['wz800_arclight_cannon', 'cl700_sanctifier', 'siegebreaker'],
    gemIds: ['moonstone', 'rubellite', 'titanite'],
    equipmentDropChance: 0.9,
    scrap: 82,
  }),
  createDungeonRoomAndCell({
    coord: 'dng_f5_r4',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 5,
    cellLabel: 'B',
    floorCol: 4,
    floorRow: 0,
    title: 'B5F Crypt Warden Sanctum [4]',
    bannerTitle: 'CATHEDRAL CRYPTS · B5F CRYPT WARDEN ARENA [5/5]',
    landmarkLabel: 'B5F CRYPT WARDEN BOSS & B6F ABYSSAL DESCENT CONDUIT',
    routes: { W: 'dng_f5_buf' },
    grid: buildBossArenaGrid28x24({
      theme: 'ossuary',
      openDirs: ['W'],
      bossChar: 'K',
      hasConduit: true,
      hasVault: true,
    }),
    ambientTintColor: '#a855f7',
    safetyTier: 'abyss',
    enemySpawnTypes: { K: 'camelot_siege_knight', o: 'orc_warrior', W: 'bog_wurm_queen' },
    equipmentIds: ['wz800_arclight_cannon', 'cl700_sanctifier', 'wz200_manacore_staff', 'siegebreaker', 'm520_siege_mortar', 'cl850_tempest'],
    gemIds: ['moonstone', 'rubellite', 'demantoid', 'kyanite', 'titanite', 'carnelian'],
    equipmentDropChance: 0.95,
    scrap: 96,
    isBossRoom: true,
    descendTargetCoord: 'dng_f6_r1',
  }),

  // Floor 6: Deepest Cathedral Crypts Sanctum (Reverse East -> West)
  createDungeonRoomAndCell({
    coord: 'dng_f6_r1',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 6,
    cellLabel: '1',
    floorCol: 4,
    floorRow: 0,
    title: 'B6F Abyssal Crypt Entry [1]',
    bannerTitle: 'CATHEDRAL CRYPTS · B6F ENTRY BUFFER [1/5]',
    landmarkLabel: 'SAFE FLOOR BUFFER · ASCEND TO B5F · WEST TO FALLEN CHOIR',
    routes: { W: 'dng_f6_r2' },
    grid: buildBufferRoomGrid16x12({
      theme: 'ossuary',
      openDirs: ['W'],
      hasShrine: false,
      hasConduit: true,
    }),
    ambientTintColor: '#f43f5e',
    safetyTier: 'sanctuary',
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
    floorCol: 3,
    floorRow: 0,
    title: 'B6F Fallen Choir Nave [2]',
    bannerTitle: 'CATHEDRAL CRYPTS · B6F FALLEN CHOIR [2/5]',
    landmarkLabel: 'ABYSSAL CHOIR & KNIGHT VANGUARD',
    routes: { E: 'dng_f6_r1', W: 'dng_f6_r3' },
    grid: buildCombatRoomGrid24x18({
      theme: 'ossuary',
      variant: 'cloister',
      openDirs: ['E', 'W'],
      enemies: [
        { char: 'K', x: 7, y: 5 },
        { char: 'o', x: 12, y: 8 },
        { char: 'K', x: 16, y: 12 },
        { char: 'W', x: 8, y: 13 },
      ],
    }),
    ambientTintColor: '#f43f5e',
    safetyTier: 'abyss',
    enemySpawnTypes: {
      K: ['camelot_duelist_knight', 'camelot_siege_knight'],
      o: 'orc_warrior',
      W: 'bog_wurm',
    },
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
    floorCol: 2,
    floorRow: 0,
    title: 'B6F High Ossuary Treasury [3]',
    bannerTitle: 'CATHEDRAL CRYPTS · B6F HIGH OSSUARY [3/5]',
    landmarkLabel: 'HIGH OSSUARY VAULT & RELIQUARY CACHE',
    routes: { E: 'dng_f6_r2', W: 'dng_f6_buf' },
    grid: buildCombatRoomGrid24x18({
      theme: 'ossuary',
      variant: 'vault',
      openDirs: ['E', 'W'],
      enemies: [
        { char: 'K', x: 8, y: 5 },
        { char: 'o', x: 16, y: 5 },
        { char: 'W', x: 8, y: 13 },
        { char: 's', x: 16, y: 13 },
      ],
    }),
    ambientTintColor: '#f43f5e',
    safetyTier: 'abyss',
    enemySpawnTypes: { K: 'camelot_duelist_knight', o: 'orc_warrior', W: 'bog_wurm', s: 'bog_crawler' },
    equipmentIds: ['wz800_arclight_cannon', 'cl700_sanctifier', 'hallowed_scepter', 'grace_edge'],
    gemIds: ['moonstone', 'rubellite', 'demantoid', 'kyanite', 'titanite', 'carnelian'],
    equipmentDropChance: 0.95,
    scrap: 102,
  }),
  createDungeonRoomAndCell({
    coord: 'dng_f6_buf',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 6,
    cellLabel: 'S',
    floorCol: 1,
    floorRow: 0,
    title: 'B6F Sovereign Antechamber [S]',
    bannerTitle: 'CATHEDRAL CRYPTS · B6F PRE-BOSS SHRINE [4/5]',
    landmarkLabel: 'SAFE PRE-BOSS BUFFER · LOCAL POE SHRINE · WEST TO FINAL CRYPT SOVEREIGN',
    routes: { E: 'dng_f6_r3', W: 'dng_f6_r4' },
    grid: buildBufferRoomGrid16x12({
      theme: 'ossuary',
      openDirs: ['E', 'W'],
      hasShrine: true,
    }),
    ambientTintColor: '#f43f5e',
    safetyTier: 'sanctuary',
    equipmentIds: ['wz800_arclight_cannon', 'cl700_sanctifier', 'hallowed_scepter'],
    gemIds: ['moonstone', 'rubellite', 'demantoid', 'kyanite'],
    equipmentDropChance: 0.95,
    scrap: 102,
  }),
  createDungeonRoomAndCell({
    coord: 'dng_f6_r4',
    mapId: 'map_bog_sunken_crypts',
    dungeonId: 'dng_looping',
    floor: 6,
    cellLabel: 'B',
    floorCol: 0,
    floorRow: 0,
    title: 'B6F Cathedral Crypts Final Sanctum [4]',
    bannerTitle: 'CATHEDRAL CRYPTS · B6F FINAL BOSS ARENA [5/5]',
    landmarkLabel: 'B6F FINAL CRYPT SOVEREIGN & GRAVEYARD EXTRACT CONDUIT',
    routes: { E: 'dng_f6_buf' },
    grid: buildBossArenaGrid28x24({
      theme: 'ossuary',
      openDirs: ['E'],
      bossChar: 'K',
      hasConduit: true,
      hasVault: true,
    }),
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
      'arc900_nova_howitzer',
      'arc950_starfall',
    ],
    gemIds: ['moonstone', 'rubellite', 'demantoid', 'kyanite', 'titanite', 'carnelian'],
    equipmentDropChance: 1.0,
    scrap: 135,
    isBossRoom: true,
    isFinalRoom: true,
  }),
];

// ─── 3. LINEAR DUNGEON (4 FLOORS: ENTRY BUFFER -> 24x18 -> 24x18 -> PRE-BOSS SHRINE -> 28x24 BOSS) ─

function buildLinearFloorEntries(cfg: {
  floor: number;
  forwardDir: AetherCardinalDir;
  backDir: AetherCardinalDir;
  positions: Array<{ col: number; row: number }>;
  tint: string;
  safetyTier?: 'hazard' | 'abyss';
  equipmentIds: string[];
  gemIds: string[];
  baseScrap: number;
  scrapStep: number;
  baseDropChance: number;
  bossDropChance: number;
  ascendTargetCoord?: string;
  descendTargetCoord?: string;
  isFinalFloor?: boolean;
  bannerSubtitle: string;
  titleNoun: string;
}): Array<{ room: RoomDefinition; cell: DungeonRoomCellSpec }> {
  const f = cfg.floor;
  const c1 = `dng_lin_f${f}_1`;
  const c2 = `dng_lin_f${f}_2`;
  const c3 = `dng_lin_f${f}_3`;
  const cBuf = `dng_lin_f${f}_buf`;
  const c4 = `dng_lin_f${f}_4`;
  const [p1, p2, p3, pBuf, p4] = cfg.positions;

  return [
    createDungeonRoomAndCell({
      coord: c1,
      mapId: 'map_bog_linear_spire',
      dungeonId: 'dng_linear',
      floor: f,
      cellLabel: '1',
      floorCol: p1.col,
      floorRow: p1.row,
      title: `Linear B${f}F ${cfg.titleNoun} Entry [1]`,
      bannerTitle: `SUNKEN SPIRE (LINEAR) · B${f}F ENTRY BUFFER [1/5]`,
      landmarkLabel:
        f === 1
          ? 'SAFE ENTRY BUFFER · B1F POE SHRINE & SURFACE EXTRACT CONDUIT'
          : `SAFE FLOOR BUFFER · B${f}F ASCEND CONDUIT TO B${f - 1}F`,
      routes: { [cfg.forwardDir]: c2 },
      grid: buildBufferRoomGrid16x12({
        theme: f >= 4 ? 'ossuary' : 'crypt',
        openDirs: [cfg.forwardDir],
        hasShrine: f === 1,
        hasConduit: true,
      }),
      ambientTintColor: cfg.tint,
      safetyTier: 'sanctuary',
      equipmentIds: cfg.equipmentIds,
      gemIds: cfg.gemIds,
      equipmentDropChance: cfg.baseDropChance,
      scrap: cfg.baseScrap + cfg.scrapStep,
      isEntryRoom: true,
      ascendTargetCoord: cfg.ascendTargetCoord,
    }),
    createDungeonRoomAndCell({
      coord: c2,
      mapId: 'map_bog_linear_spire',
      dungeonId: 'dng_linear',
      floor: f,
      cellLabel: '2',
      floorCol: p2.col,
      floorRow: p2.row,
      title: `Linear B${f}F ${cfg.titleNoun} [2]`,
      bannerTitle: `SUNKEN SPIRE (LINEAR) · B${f}F ${cfg.bannerSubtitle} [2/5]`,
      landmarkLabel: `B${f}F LINEAR GALLERY [2]`,
      routes: { [cfg.backDir]: c1, [cfg.forwardDir]: c3 },
      grid: buildCombatRoomGrid24x18({
        theme: f >= 4 ? 'ossuary' : 'crypt',
        variant: 'volumetric_stair',
        stairPrefab: (
          ['t1_b', 't2_b', 't3_b', 't5_a', 't5_b', 't5_e'] as VolumetricStairPrefabId[]
        )[(f - 1) % 6],
        openDirs: [cfg.backDir, cfg.forwardDir],
      }),
      ambientTintColor: cfg.tint,
      safetyTier: cfg.safetyTier,
      equipmentIds: cfg.equipmentIds,
      gemIds: cfg.gemIds,
      equipmentDropChance: cfg.baseDropChance,
      scrap: cfg.baseScrap + cfg.scrapStep * 2,
    }),
    createDungeonRoomAndCell({
      coord: c3,
      mapId: 'map_bog_linear_spire',
      dungeonId: 'dng_linear',
      floor: f,
      cellLabel: '3',
      floorCol: p3.col,
      floorRow: p3.row,
      title: `Linear B${f}F ${cfg.titleNoun} Vault [3]`,
      bannerTitle: `SUNKEN SPIRE (LINEAR) · B${f}F ${cfg.bannerSubtitle} [3/5]`,
      landmarkLabel: `B${f}F RELIQUARY VAULT [3]`,
      routes: { [cfg.backDir]: c2, [cfg.forwardDir]: cBuf },
      grid: buildCombatRoomGrid24x18({
        theme: f >= 4 ? 'ossuary' : 'crypt',
        variant: 'vault',
        openDirs: [cfg.backDir, cfg.forwardDir],
      }),
      ambientTintColor: cfg.tint,
      safetyTier: cfg.safetyTier,
      equipmentIds: cfg.equipmentIds,
      gemIds: cfg.gemIds,
      equipmentDropChance: cfg.baseDropChance + 0.05,
      scrap: cfg.baseScrap + cfg.scrapStep * 3,
    }),
    createDungeonRoomAndCell({
      coord: cBuf,
      mapId: 'map_bog_linear_spire',
      dungeonId: 'dng_linear',
      floor: f,
      cellLabel: 'S',
      floorCol: pBuf.col,
      floorRow: pBuf.row,
      title: `Linear B${f}F Boss Antechamber [S]`,
      bannerTitle: `SUNKEN SPIRE (LINEAR) · B${f}F PRE-BOSS SHRINE [4/5]`,
      landmarkLabel: `SAFE PRE-BOSS BUFFER · LOCAL POE SHRINE · AHEAD TO B${f}F GUARDIAN`,
      routes: { [cfg.backDir]: c3, [cfg.forwardDir]: c4 },
      grid: buildBufferRoomGrid16x12({
        theme: f >= 4 ? 'ossuary' : 'crypt',
        openDirs: [cfg.backDir, cfg.forwardDir],
        hasShrine: true,
      }),
      ambientTintColor: cfg.tint,
      safetyTier: 'sanctuary',
      equipmentIds: cfg.equipmentIds,
      gemIds: cfg.gemIds,
      equipmentDropChance: cfg.baseDropChance + 0.05,
      scrap: cfg.baseScrap + cfg.scrapStep * 3,
    }),
    createDungeonRoomAndCell({
      coord: c4,
      mapId: 'map_bog_linear_spire',
      dungeonId: 'dng_linear',
      floor: f,
      cellLabel: 'B',
      floorCol: p4.col,
      floorRow: p4.row,
      title: `Linear B${f}F ${cfg.titleNoun} Sanctum [4]`,
      bannerTitle: `SUNKEN SPIRE (LINEAR) · B${f}F BOSS ARENA [5/5]`,
      landmarkLabel: cfg.isFinalFloor
        ? 'B4F FINAL BOSS ARENA & DEPTH CONDUIT'
        : `B${f}F GUARDIAN ARENA & B${f + 1}F DESCENT`,
      routes: { [cfg.backDir]: cBuf },
      grid: buildBossArenaGrid28x24({
        theme: f >= 4 ? 'ossuary' : 'crypt',
        openDirs: [cfg.backDir],
        bossChar: 'K',
        hasConduit: true,
        hasVault: true,
      }),
      ambientTintColor: cfg.tint,
      safetyTier: cfg.safetyTier || 'abyss',
      enemySpawnTypes: {
        K:
          f === 2
            ? 'camelot_duelist_knight'
            : f === 3
              ? 'camelot_siege_knight'
              : 'camelot_knight',
        o: 'orc_warrior',
        W: 'bog_wurm_queen',
      },
      equipmentIds: cfg.equipmentIds,
      gemIds: cfg.gemIds,
      equipmentDropChance: cfg.bossDropChance,
      scrap: cfg.baseScrap + cfg.scrapStep * 4,
      isBossRoom: true,
      isFinalRoom: cfg.isFinalFloor,
      descendTargetCoord: cfg.descendTargetCoord,
    }),
  ];
}

const linearEntries = [
  ...buildLinearFloorEntries({
    floor: 1,
    forwardDir: 'E',
    backDir: 'W',
    positions: [
      { col: 0, row: 0 },
      { col: 1, row: 0 },
      { col: 2, row: 0 },
      { col: 3, row: 0 },
      { col: 4, row: 0 },
    ],
    tint: '#38bdf8',
    equipmentIds: ['s2_turbine_khopesh', 'n55_gladius', 'm300_hasta', 'b25_brushcutter'],
    gemIds: ['spinel', 'hematite', 'moonstone'],
    baseScrap: 24,
    scrapStep: 6,
    baseDropChance: 0.55,
    bossDropChance: 0.85,
    descendTargetCoord: 'dng_lin_f2_1',
    bannerSubtitle: 'EASTWARD GALLERY',
    titleNoun: 'Chamber',
  }),
  ...buildLinearFloorEntries({
    floor: 2,
    forwardDir: 'N',
    backDir: 'S',
    positions: [
      { col: 0, row: 4 },
      { col: 0, row: 3 },
      { col: 0, row: 2 },
      { col: 0, row: 1 },
      { col: 0, row: 0 },
    ],
    tint: '#818cf8',
    equipmentIds: ['m350_mauler', 'wz450_sparkstrike', 'm450_pilum', 'rs450_radiant_projector'],
    gemIds: ['charoite', 'rubellite', 'kyanite'],
    baseScrap: 32,
    scrapStep: 7,
    baseDropChance: 0.6,
    bossDropChance: 0.88,
    ascendTargetCoord: 'dng_lin_f1_4',
    descendTargetCoord: 'dng_lin_f3_1',
    bannerSubtitle: 'VERTICAL SHAFT',
    titleNoun: 'Shaft',
  }),
  ...buildLinearFloorEntries({
    floor: 3,
    forwardDir: 'E',
    backDir: 'W',
    positions: [
      { col: 0, row: 0 },
      { col: 1, row: 0 },
      { col: 2, row: 0 },
      { col: 3, row: 0 },
      { col: 4, row: 0 },
    ],
    tint: '#22d3ee',
    equipmentIds: ['wz650_prism_lance', 'hallowed_scepter', 'grace_edge', 'siegebreaker'],
    gemIds: ['moonstone', 'rubellite', 'demantoid', 'kyanite'],
    baseScrap: 42,
    scrapStep: 8,
    baseDropChance: 0.7,
    bossDropChance: 0.92,
    ascendTargetCoord: 'dng_lin_f2_4',
    descendTargetCoord: 'dng_lin_f4_1',
    bannerSubtitle: 'CONDUIT SPAN',
    titleNoun: 'Conduit',
  }),
  ...buildLinearFloorEntries({
    floor: 4,
    forwardDir: 'W',
    backDir: 'E',
    positions: [
      { col: 4, row: 0 },
      { col: 3, row: 0 },
      { col: 2, row: 0 },
      { col: 1, row: 0 },
      { col: 0, row: 0 },
    ],
    tint: '#e879f9',
    safetyTier: 'abyss',
    equipmentIds: ['wz650_prism_lance', 'wz200_manacore_staff', 'hallowed_scepter', 'grace_edge', 'siegebreaker'],
    gemIds: ['moonstone', 'rubellite', 'demantoid', 'kyanite', 'titanite', 'carnelian'],
    baseScrap: 54,
    scrapStep: 10,
    baseDropChance: 0.8,
    bossDropChance: 1.0,
    ascendTargetCoord: 'dng_lin_f3_4',
    isFinalFloor: true,
    bannerSubtitle: 'REVERSE SANCTUM',
    titleNoun: 'Sanctum',
  }),
];

// ─── 4. ROUNDHOUSE DUNGEON (2 FLOORS: RING + PRE-BOSS SHRINE BUFFER + 28x24 BOSS) ─

interface RoundhouseCellSpec {
  coord: string;
  label: string;
  col: number;
  row: number;
  kind: 'entry' | 'combat' | 'vault' | 'preboss' | 'boss';
  routes: Partial<Record<AetherCardinalDir, string>>;
}

const ROUNDHOUSE_F1_SPECS: RoundhouseCellSpec[] = [
  { coord: 'dng_rnd_f1_a', label: 'a', col: 0, row: 0, kind: 'entry', routes: { E: 'dng_rnd_f1_b', S: 'dng_rnd_f1_h' } },
  { coord: 'dng_rnd_f1_b', label: 'b', col: 1, row: 0, kind: 'vault', routes: { W: 'dng_rnd_f1_a', E: 'dng_rnd_f1_c' } },
  { coord: 'dng_rnd_f1_c', label: 'c', col: 2, row: 0, kind: 'combat', routes: { W: 'dng_rnd_f1_b', S: 'dng_rnd_f1_d' } },
  { coord: 'dng_rnd_f1_d', label: 'd', col: 2, row: 1, kind: 'vault', routes: { N: 'dng_rnd_f1_c', S: 'dng_rnd_f1_buf' } },
  { coord: 'dng_rnd_f1_buf', label: 'S', col: 2, row: 2, kind: 'preboss', routes: { N: 'dng_rnd_f1_d', W: 'dng_rnd_f1_f', E: 'dng_rnd_f1_e' } },
  { coord: 'dng_rnd_f1_e', label: 'B', col: 3, row: 2, kind: 'boss', routes: { W: 'dng_rnd_f1_buf' } },
  { coord: 'dng_rnd_f1_f', label: 'f', col: 1, row: 2, kind: 'vault', routes: { E: 'dng_rnd_f1_buf', W: 'dng_rnd_f1_g' } },
  { coord: 'dng_rnd_f1_g', label: 'g', col: 0, row: 2, kind: 'combat', routes: { E: 'dng_rnd_f1_f', N: 'dng_rnd_f1_h' } },
  { coord: 'dng_rnd_f1_h', label: 'h', col: 0, row: 1, kind: 'vault', routes: { S: 'dng_rnd_f1_g', N: 'dng_rnd_f1_a' } },
];

const ROUNDHOUSE_F2_SPECS: RoundhouseCellSpec[] = [
  { coord: 'dng_rnd_f2_a', label: 'a', col: 0, row: 1, kind: 'entry', routes: { N: 'dng_rnd_f2_b', S: 'dng_rnd_f2_l' } },
  { coord: 'dng_rnd_f2_b', label: 'b', col: 0, row: 0, kind: 'combat', routes: { S: 'dng_rnd_f2_a', E: 'dng_rnd_f2_c' } },
  { coord: 'dng_rnd_f2_c', label: 'c', col: 1, row: 0, kind: 'combat', routes: { W: 'dng_rnd_f2_b', E: 'dng_rnd_f2_d' } },
  { coord: 'dng_rnd_f2_d', label: 'd', col: 2, row: 0, kind: 'vault', routes: { W: 'dng_rnd_f2_c', E: 'dng_rnd_f2_e' } },
  { coord: 'dng_rnd_f2_e', label: 'e', col: 3, row: 0, kind: 'combat', routes: { W: 'dng_rnd_f2_d', S: 'dng_rnd_f2_f' } },
  { coord: 'dng_rnd_f2_f', label: 'f', col: 3, row: 1, kind: 'combat', routes: { N: 'dng_rnd_f2_e', S: 'dng_rnd_f2_g' } },
  { coord: 'dng_rnd_f2_g', label: 'g', col: 3, row: 2, kind: 'vault', routes: { N: 'dng_rnd_f2_f', S: 'dng_rnd_f2_buf' } },
  { coord: 'dng_rnd_f2_buf', label: 'S', col: 3, row: 3, kind: 'preboss', routes: { N: 'dng_rnd_f2_g', W: 'dng_rnd_f2_i', E: 'dng_rnd_f2_h' } },
  { coord: 'dng_rnd_f2_h', label: 'B', col: 4, row: 3, kind: 'boss', routes: { W: 'dng_rnd_f2_buf' } },
  { coord: 'dng_rnd_f2_i', label: 'i', col: 2, row: 3, kind: 'combat', routes: { E: 'dng_rnd_f2_buf', W: 'dng_rnd_f2_j' } },
  { coord: 'dng_rnd_f2_j', label: 'j', col: 1, row: 3, kind: 'vault', routes: { E: 'dng_rnd_f2_i', W: 'dng_rnd_f2_k' } },
  { coord: 'dng_rnd_f2_k', label: 'k', col: 0, row: 3, kind: 'combat', routes: { E: 'dng_rnd_f2_j', N: 'dng_rnd_f2_l' } },
  { coord: 'dng_rnd_f2_l', label: 'l', col: 0, row: 2, kind: 'combat', routes: { S: 'dng_rnd_f2_k', N: 'dng_rnd_f2_a' } },
];

const roundhouseEntries = [
  ...ROUNDHOUSE_F1_SPECS.map((s, idx) => {
    const openDirs = Object.keys(s.routes) as AetherCardinalDir[];
    const grid =
      s.kind === 'entry'
        ? buildBufferRoomGrid16x12({ theme: 'crypt', openDirs, hasShrine: true, hasConduit: true })
        : s.kind === 'preboss'
          ? buildBufferRoomGrid16x12({ theme: 'crypt', openDirs, hasShrine: true })
          : s.kind === 'boss'
            ? buildBossArenaGrid28x24({ theme: 'crypt', openDirs, bossChar: 'K', hasConduit: true, hasVault: true })
            : buildCombatRoomGrid24x18({
                theme: 'crypt',
                variant:
                  s.kind === 'vault'
                    ? 'vault'
                    : idx % 2 === 1
                      ? 'volumetric_stair'
                      : 'cloister',
                stairPrefab: (
                  ['t1_c', 't2_b', 't3_b', 't4_b', 't4_c'] as VolumetricStairPrefabId[]
                )[idx % 5],
                openDirs,
              });
    return createDungeonRoomAndCell({
      coord: s.coord,
      mapId: 'map_bog_roundhouse_catacombs',
      dungeonId: 'dng_roundhouse',
      floor: 1,
      cellLabel: s.label,
      floorCol: s.col,
      floorRow: s.row,
      title:
        s.kind === 'preboss'
          ? 'Roundhouse B1F Ring Boss Antechamber [S]'
          : `Roundhouse B1F Ring [${s.label}]`,
      bannerTitle:
        s.kind === 'entry'
          ? 'ROUNDHOUSE CATACOMBS · B1F ENTRY BUFFER [A]'
          : s.kind === 'preboss'
            ? 'ROUNDHOUSE CATACOMBS · B1F PRE-BOSS SHRINE [S]'
            : s.kind === 'boss'
              ? 'ROUNDHOUSE CATACOMBS · B1F BOSS ARENA [E]'
              : `ROUNDHOUSE CATACOMBS · B1F RING [${s.label.toUpperCase()}]`,
      landmarkLabel:
        s.kind === 'entry'
          ? 'SAFE ENTRY BUFFER · B1F POE SHRINE & SURFACE CONDUIT'
          : s.kind === 'preboss'
            ? 'SAFE PRE-BOSS BUFFER · LOCAL POE SHRINE · EAST TO B1F RING GUARDIAN'
            : s.kind === 'boss'
              ? 'B1F RING GUARDIAN ARENA & B2F DESCENT CONDUIT'
              : `B1F PERIMETER RING CHAMBER [${s.label.toUpperCase()}]`,
      routes: s.routes,
      grid,
      ambientTintColor: '#38bdf8',
      safetyTier: s.kind === 'entry' || s.kind === 'preboss' ? 'sanctuary' : s.kind === 'boss' ? 'abyss' : 'hazard',
      ...(s.kind === 'boss'
        ? { enemySpawnTypes: { K: 'camelot_duelist_knight', o: 'orc_warrior', W: 'bog_wurm_queen' } }
        : {}),
      equipmentIds: ['m300_hasta', 'ls900_swordspear', 'b25_brushcutter', 'm350_mauler'],
      gemIds: ['spinel', 'hematite', 'moonstone', 'charoite'],
      equipmentDropChance: s.kind === 'boss' ? 0.85 : 0.6,
      scrap: 28 + idx * 4,
      isEntryRoom: s.kind === 'entry',
      isBossRoom: s.kind === 'boss',
      descendTargetCoord: s.kind === 'boss' ? 'dng_rnd_f2_a' : undefined,
    });
  }),
  ...ROUNDHOUSE_F2_SPECS.map((s, idx) => {
    const openDirs = Object.keys(s.routes) as AetherCardinalDir[];
    const grid =
      s.kind === 'entry'
        ? buildBufferRoomGrid16x12({ theme: 'ossuary', openDirs, hasShrine: false, hasConduit: true })
        : s.kind === 'preboss'
          ? buildBufferRoomGrid16x12({ theme: 'ossuary', openDirs, hasShrine: true })
          : s.kind === 'boss'
            ? buildBossArenaGrid28x24({ theme: 'ossuary', openDirs, bossChar: 'K', hasConduit: true, hasVault: true })
            : buildCombatRoomGrid24x18({
                theme: 'ossuary',
                variant:
                  s.kind === 'vault'
                    ? 'vault'
                    : idx % 2 === 0
                      ? 'volumetric_stair'
                      : 'cloister',
                stairPrefab: (
                  ['t5_a', 't5_c', 't5_d', 't5_f', 't1_d'] as VolumetricStairPrefabId[]
                )[idx % 5],
                openDirs,
              });
    return createDungeonRoomAndCell({
      coord: s.coord,
      mapId: 'map_bog_roundhouse_catacombs',
      dungeonId: 'dng_roundhouse',
      floor: 2,
      cellLabel: s.label,
      floorCol: s.col,
      floorRow: s.row,
      title:
        s.kind === 'preboss'
          ? 'Roundhouse B2F Outer Ring Boss Antechamber [S]'
          : `Roundhouse B2F Outer Ring [${s.label}]`,
      bannerTitle:
        s.kind === 'entry'
          ? 'ROUNDHOUSE CATACOMBS · B2F ENTRY BUFFER [A]'
          : s.kind === 'preboss'
            ? 'ROUNDHOUSE CATACOMBS · B2F PRE-BOSS SHRINE [S]'
            : s.kind === 'boss'
              ? 'ROUNDHOUSE CATACOMBS · B2F FINAL BOSS ARENA [H]'
              : `ROUNDHOUSE CATACOMBS · B2F 4×4 RING [${s.label.toUpperCase()}]`,
      landmarkLabel:
        s.kind === 'entry'
          ? 'SAFE FLOOR BUFFER · B2F ASCEND CONDUIT TO B1F'
          : s.kind === 'preboss'
            ? 'SAFE PRE-BOSS BUFFER · LOCAL POE SHRINE · EAST TO B2F FINAL BOSS'
            : s.kind === 'boss'
              ? 'B2F FINAL BOSS ARENA & DEPTH ADVANCE CONDUIT'
              : `B2F OUTER RING GALLERY [${s.label.toUpperCase()}]`,
      routes: s.routes,
      grid,
      ambientTintColor: '#c084fc',
      safetyTier: s.kind === 'entry' || s.kind === 'preboss' ? 'sanctuary' : s.kind === 'boss' ? 'abyss' : 'hazard',
      ...(s.kind === 'boss'
        ? { enemySpawnTypes: { K: 'camelot_siege_knight', o: 'orc_warrior', W: 'bog_wurm_queen' } }
        : {}),
      equipmentIds: ['wz650_prism_lance', 'rs450_radiant_projector', 'hallowed_scepter', 'grace_edge', 'siegebreaker'],
      gemIds: ['kyanite', 'rubellite', 'demantoid', 'titanite', 'moonstone'],
      equipmentDropChance: s.kind === 'boss' ? 1.0 : 0.72,
      scrap: 38 + idx * 5,
      isEntryRoom: s.kind === 'entry',
      isBossRoom: s.kind === 'boss',
      isFinalRoom: s.kind === 'boss',
      ascendTargetCoord: s.kind === 'entry' ? 'dng_rnd_f1_e' : undefined,
    });
  }),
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
        title: 'B1F Linear Vestibule (Entry -> 24x18 -> Shrine -> Boss)',
        floorLayout: 'linear_h_lr',
        gridCols: 5,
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
        title: 'B4F Reverse Abyssal Core (Key Boss [3] & Descent Boss [4])',
        floorLayout: 'linear_h_rl',
        gridCols: 6,
        gridRows: 1,
      },
      {
        floor: 5,
        title: 'B5F Deep Dark-Stone Ossuary (Entry -> Vault -> Shrine -> Boss)',
        floorLayout: 'linear_h_lr',
        gridCols: 5,
        gridRows: 1,
      },
      {
        floor: 6,
        title: 'B6F Deepest Cathedral Crypt Sanctum (Entry -> Treasury -> Shrine -> Sovereign)',
        floorLayout: 'linear_h_rl',
        gridCols: 5,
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
        title: 'B1F Eastward Gallery (Entry -> 24x18 -> Shrine -> Boss)',
        floorLayout: 'linear_h_lr',
        gridCols: 5,
        gridRows: 1,
      },
      {
        floor: 2,
        title: 'B2F Northward Shaft (Entry -> 24x18 -> Shrine -> Boss)',
        floorLayout: 'linear_v_bt',
        gridCols: 1,
        gridRows: 5,
      },
      {
        floor: 3,
        title: 'B3F Eastward Conduit (Entry -> 24x18 -> Shrine -> Boss)',
        floorLayout: 'linear_h_lr',
        gridCols: 5,
        gridRows: 1,
      },
      {
        floor: 4,
        title: 'B4F Westward Sanctum (Entry -> 24x18 -> Shrine -> Boss)',
        floorLayout: 'linear_h_rl',
        gridCols: 5,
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
        title: 'B1F Inner Ring Cloister (3×3 Ring + Pre-Boss Shrine -> Boss)',
        floorLayout: 'roundhouse_3x3',
        gridCols: 4,
        gridRows: 3,
      },
      {
        floor: 2,
        title: 'B2F Outer Ring Nave (4×4 Ring + Pre-Boss Shrine -> Boss)',
        floorLayout: 'roundhouse_4x4',
        gridCols: 5,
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
 * Ordered list of all 33 room coordinates across the 6-floor Cathedral Crypts Dungeon.
 */
export const BOG_SUNKEN_CRYPT_DUNGEON_ROOM_COORDS: readonly string[] = loopingEntries.map(
  (e) => e.room.coord
);

/**
 * Ordered list of all 75 dungeon `RoomDefinition` entries across Cathedral Crypts (`33`), Linear (`20`), and Roundhouse (`22`) dungeons.
 */
export const BOG_SUNKEN_CRYPT_DUNGEON_ROOMS: readonly RoomDefinition[] = [
  ...loopingEntries.map((e) => e.room),
  ...linearEntries.map((e) => e.room),
  ...roundhouseEntries.map((e) => e.room),
];

/**
 * Individual `RoomDefinition` exports for the 33 Cathedral Crypts Dungeon rooms, auto-discovered by `database/world/index.ts`.
 */
export const [
  roomDngF1R1,
  roomDngF1R2,
  roomDngF1R3,
  roomDngF1Buf,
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
  roomDngF4Buf1,
  roomDngF4R3,
  roomDngF4Buf2,
  roomDngF4R4,
  roomDngF5R1,
  roomDngF5R2,
  roomDngF5R3,
  roomDngF5Buf,
  roomDngF5R4,
  roomDngF6R1,
  roomDngF6R2,
  roomDngF6R3,
  roomDngF6Buf,
  roomDngF6R4,
] = loopingEntries.map((e) => e.room);

/**
 * Individual `RoomDefinition` exports for the 20 Linear Keep Dungeon rooms, auto-discovered by `database/world/index.ts`.
 */
export const [
  roomDngLinF1R1,
  roomDngLinF1R2,
  roomDngLinF1R3,
  roomDngLinF1Buf,
  roomDngLinF1R4,
  roomDngLinF2R1,
  roomDngLinF2R2,
  roomDngLinF2R3,
  roomDngLinF2Buf,
  roomDngLinF2R4,
  roomDngLinF3R1,
  roomDngLinF3R2,
  roomDngLinF3R3,
  roomDngLinF3Buf,
  roomDngLinF3R4,
  roomDngLinF4R1,
  roomDngLinF4R2,
  roomDngLinF4R3,
  roomDngLinF4Buf,
  roomDngLinF4R4,
] = linearEntries.map((e) => e.room);

/**
 * Individual `RoomDefinition` exports for the 22 Roundhouse Vault Dungeon rooms, auto-discovered by `database/world/index.ts`.
 */
export const [
  roomDngRndF1A,
  roomDngRndF1B,
  roomDngRndF1C,
  roomDngRndF1D,
  roomDngRndF1Buf,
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
  roomDngRndF2Buf,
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
  docRef: 'INDEX.md',
  openDesignId: 'OD-BOG-DNG-01',
  description:
    'A 6-floor, 33-room subterranean crypt complex entered from the Cathedral Graveyard (4,2). Opens every floor with a safe 16x12 entry buffer, expands combat/puzzle halls to 24x18, stages safe 16x12 pre-boss Shrine antechambers before every 28x24 floor boss, and combines Linear, Roundhouse, and deep dark-stone Ossuary tiers (B1F–B6F).',
  localRoomCoords: loopingEntries.map((e) => e.room.coord),
  globalRoomSlots: [],
  connectedMapIds: ['map_border_town_cathedral'],
  dungeonSpec: LOOPING_DUNGEON_SPEC,
  zoneFeatures: [
    { name: 'B1F Linear Vestibule (Entry Buffer -> 24x18 -> Shrine -> Boss)', status: 'LOCKED', coord: 'dng_f1_r1' },
    { name: 'B2F Roundhouse Catacombs (3×3 Ring a..h & Key-Locked Room [e])', status: 'LOCKED', coord: 'dng_f2_r1' },
    { name: 'B3F Conduit & Counterweight Puzzle Sanctum (Rooms 1–4)', status: 'LOCKED', coord: 'dng_f3_r4' },
    { name: 'B4F Reverse Abyssal Core (Key-Warden Boss [3] & Deep Descent [4])', status: 'LOCKED', coord: 'dng_f4_r4' },
    { name: 'B5F Deep Dark-Stone Ossuary (Entry -> Vault -> Shrine -> Crypt Warden)', status: 'LOCKED', coord: 'dng_f5_r1' },
    { name: 'B6F Deepest Cathedral Crypt Sanctum (Entry -> Treasury -> Shrine -> Final Sovereign)', status: 'LOCKED', coord: 'dng_f6_r4' },
  ],
};

/**
 * Canonical database definition for `mapBogLinearSpire` (`Sunken Spire Gauntlet — 4-Floor Linear Dungeon`, id `'map_bog_linear_spire'`, scope `'local'`).
 */
export const mapBogLinearSpire: MapDefinition = {
  id: 'map_bog_linear_spire',
  name: 'Sunken Spire Gauntlet (Linear Dungeon)',
  title: '4-Floor Alternating Linear Descent (16x12 Buffers, 24x18 Galleries, 28x24 Bosses)',
  scope: 'local',
  areaId: 'm00_the_bog',
  biomeId: 'belldor_bog',
  specStatus: 'LOCKED',
  docRef: 'INDEX.md',
  openDesignId: 'OD-BOG-DNG-02',
  description:
    'A 4-floor, 20-room Linear Escalating Descent with safe 16x12 floor entry buffers, 24x18 combat & vault chambers, dedicated 16x12 pre-boss Shrine antechambers, and 28x24 boss arenas across alternating cardinal axes.',
  localRoomCoords: linearEntries.map((e) => e.room.coord),
  globalRoomSlots: [],
  connectedMapIds: ['map_belldor_spoke_capitals'],
  dungeonSpec: LINEAR_DUNGEON_SPEC,
  zoneFeatures: [
    { name: 'B1F Eastward Gallery (Entry -> 24x18 -> Shrine -> Boss)', status: 'LOCKED', coord: 'dng_lin_f1_1' },
    { name: 'B2F Northward Shaft (Entry -> 24x18 -> Shrine -> Boss)', status: 'LOCKED', coord: 'dng_lin_f2_1' },
    { name: 'B3F Eastward Conduit (Entry -> 24x18 -> Shrine -> Boss)', status: 'LOCKED', coord: 'dng_lin_f3_1' },
    { name: 'B4F Westward Sanctum (Entry -> 24x18 -> Shrine -> Boss)', status: 'LOCKED', coord: 'dng_lin_f4_4' },
  ],
};

/**
 * Canonical database definition for `mapBogRoundhouseCatacombs` (`Cathedral Ring Catacombs — 2-Floor Roundhouse Dungeon`, id `'map_bog_roundhouse_catacombs'`, scope `'local'`).
 */
export const mapBogRoundhouseCatacombs: MapDefinition = {
  id: 'map_bog_roundhouse_catacombs',
  name: 'Cathedral Ring Catacombs (Roundhouse Dungeon)',
  title: '2-Floor Concentric Ring Descent (16x12 Buffers, 24x18 Rings, 28x24 Bosses)',
  scope: 'local',
  areaId: 'm00_the_bog',
  biomeId: 'belldor_bog',
  specStatus: 'LOCKED',
  docRef: 'INDEX.md',
  openDesignId: 'OD-BOG-DNG-03',
  description:
    'A 2-floor, 22-room Roundhouse Escalating Descent featuring safe 16x12 floor entry buffers, 24x18 perimeter ring galleries, converging 16x12 pre-boss Shrine antechambers, and 28x24 boss arenas.',
  localRoomCoords: roundhouseEntries.map((e) => e.room.coord),
  globalRoomSlots: [],
  connectedMapIds: ['map_belldor_spoke_capitals'],
  dungeonSpec: ROUNDHOUSE_DUNGEON_SPEC,
  zoneFeatures: [
    { name: 'B1F 3×3 Ring Cloister + Pre-Boss Shrine -> Boss', status: 'LOCKED', coord: 'dng_rnd_f1_a' },
    { name: 'B2F 4×4 Ring Nave + Pre-Boss Shrine -> Final Boss', status: 'LOCKED', coord: 'dng_rnd_f2_h' },
  ],
};
