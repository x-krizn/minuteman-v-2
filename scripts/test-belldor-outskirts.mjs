/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { createServer } from 'vite';

let viteServer;
let constantsMod;
let topologyMod;
let roomLoaderMod;
let dungeonProgressMod;
let playerSysMod;
let chunkStreamMod;
let worldDbMod;
let worldRendererMod;
let stairPrefabsMod;
let bogMiniDungeonsMod;
let worldTransitionsMod;
let tutorialSysMod;

before(async () => {
  viteServer = await createServer({
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
    logLevel: 'silent',
  });
  constantsMod = await viteServer.ssrLoadModule('/src/cartridges/orion/constants.ts');
  topologyMod = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/database/world/overworld/topology.ts'
  );
  roomLoaderMod = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/systems/world/roomLoader.ts'
  );
  dungeonProgressMod = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/systems/world/dungeonProgressSystem.ts'
  );
  playerSysMod = await viteServer.ssrLoadModule('/src/cartridges/orion/systems/playerSystem.ts');
  chunkStreamMod = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/systems/world/chunkStreamingSystem.ts'
  );
  worldDbMod = await viteServer.ssrLoadModule('/src/cartridges/orion/database/world/index.ts');
  worldRendererMod = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/systems/render/worldRenderer.ts'
  );
  stairPrefabsMod = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/database/world/global/volumetricStairPrefabs.ts'
  );
  bogMiniDungeonsMod = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/database/world/overworld/belldor/outskirts/the_bog/map_bog_mini_dungeons.ts'
  );
  worldTransitionsMod = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/systems/world/worldTransitions.ts'
  );
  tutorialSysMod = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/systems/world/tutorialSystem.ts'
  );
});

after(async () => {
  if (viteServer) {
    await viteServer.close();
  }
});

describe('Belldor Outskirts Unified Bog Grid Layout & Node-Graph Compliance', () => {
  it('places every authored room and corridor with zero chunk overlaps', () => {
    const occupied = new Map();

    for (const p of constantsMod.UNIFIED_BOG_ROOM_PLACEMENTS) {
      for (let dy = 0; dy < p.chunksH; dy++) {
        for (let dx = 0; dx < p.chunksW; dx++) {
          const key = `${p.startCx + dx},${p.startCy + dy}`;
          assert.equal(
            occupied.has(key),
            false,
            `Room chunk overlap at (${key}) between ${occupied.get(key)} and room:${p.roomCoord}`
          );
          occupied.set(key, `room:${p.roomCoord}`);
        }
      }
    }

    for (const c of constantsMod.SET_PATH_CORRIDOR_CHUNKS) {
      const key = `${c.cx},${c.cy}`;
      assert.equal(
        occupied.has(key),
        false,
        `Corridor chunk overlap at (${key}) between ${occupied.get(key)} and corridor:${c.title}`
      );
      occupied.set(key, `corridor:${c.title}`);
    }

    assert.ok(
      constantsMod.UNIFIED_BOG_ROOM_PLACEMENTS.length >= 56,
      `Expected >= 56 unified Bog rooms, got ${constantsMod.UNIFIED_BOG_ROOM_PLACEMENTS.length}`
    );
  });

  it('enforces the Wilds-to-Fog outer buffer so no authored landmark or corridor touches raw Aether Fog', () => {
    for (const p of constantsMod.UNIFIED_BOG_ROOM_PLACEMENTS) {
      const endCx = p.startCx + p.chunksW - 1;
      const endCy = p.startCy + p.chunksH - 1;
      assert.ok(
        p.startCx >= 6 && endCx <= 55,
        `Room ${p.roomCoord} X-span [${p.startCx}..${endCx}] violates Wilds buffer [6..55]`
      );
      assert.ok(
        p.startCy >= 5 && endCy <= 43,
        `Room ${p.roomCoord} Y-span [${p.startCy}..${endCy}] violates Wilds buffer [5..43]`
      );
      for (let dy = 0; dy < p.chunksH; dy++) {
        for (let dx = 0; dx < p.chunksW; dx++) {
          assert.equal(
            constantsMod.getOuterFogPenetrationDepth(p.startCx + dx, p.startCy + dy),
            0,
            `Room ${p.roomCoord} must not touch Outer Aether Fog`
          );
        }
      }
    }

    for (const c of constantsMod.SET_PATH_CORRIDOR_CHUNKS) {
      assert.ok(
        c.cx >= 6 && c.cx <= 55 && c.cy >= 5 && c.cy <= 43,
        `Corridor ${c.title} at (${c.cx},${c.cy}) violates Wilds buffer [6..55, 5..43]`
      );
      assert.equal(constantsMod.getOuterFogPenetrationDepth(c.cx, c.cy), 0);
    }
  });

  it('registers all 4 new Outskirts landmarks and aligns cardinal relative positions to the spec', () => {
    const getPos = (coord) => {
      const p = constantsMod.getUnifiedBogRoomPlacement(coord);
      assert.ok(p, `Missing Unified Bog placement for ${coord}`);
      assert.ok(roomLoaderMod.ROOM_REGISTRY[coord], `Missing ROOM_REGISTRY entry for ${coord}`);
      return {
        cx: p.startCx + p.chunksW / 2,
        cy: p.startCy + p.chunksH / 2,
        p,
      };
    };

    const spawn = getPos('-3,0');
    const campfire = getPos('0,0');
    const courtyard = getPos('2,2');
    const supplyCamp = getPos('bog_supply_camp');
    const bellTower = getPos('bog_bell_tower');
    const raidCamp = getPos('bog_raid_camp');
    const overlook = getPos('bog_overlook');
    const bedivere = getPos('1,-1');
    const keepBoss = getPos('2,-2'); // Sir Bors (North)
    const chapelBoss = getPos('1,2'); // Sir Tristan (Northwest)
    const reliquaryBoss = getPos('-1,2'); // Sir Percival (Far East)
    const ravineBoss = getPos('1,0'); // Orc War Chief (Southeast)
    const bogLane = getPos('3,2');
    const townGate = getPos('3,0');

    // Central Horizontal Axis: Courtyard (W) -> Spawn (Center) -> Campfire (E)
    assert.ok(courtyard.cx < spawn.cx && spawn.cx < campfire.cx);
    // Central Vertical Axis: Supply Camp (N) -> Spawn -> Bog Lane (S) -> Town Gate (S)
    assert.ok(supplyCamp.cy < spawn.cy && spawn.cy < bogLane.cy && bogLane.cy < townGate.cy);
    // Upper Corridor: Bell Tower (NW-Center) -> Supply Camp Spur -> Bedivere (NE-Center)
    assert.ok(bellTower.cx < supplyCamp.cx && supplyCamp.cx < bedivere.cx);
    assert.ok(bellTower.cy < spawn.cy && bedivere.cy < campfire.cy);
    // 4 Relic Boss Quadrants
    assert.ok(keepBoss.cy < bedivere.cy, 'Keep (Sir Bors) should be North');
    assert.ok(
      chapelBoss.cx < spawn.cx && chapelBoss.cy < spawn.cy,
      'Chapel (Sir Tristan) should be Northwest'
    );
    assert.ok(
      reliquaryBoss.cx > campfire.cx,
      'Reliquary (Sir Percival) should be Far East'
    );
    assert.ok(
      ravineBoss.cx > townGate.cx && ravineBoss.cy > campfire.cy,
      'Ravine (Orc Boss) should be Southeast'
    );
    // Raid Camp & Overlook sit between Central/South Hub and Southeast Ravine
    assert.ok(raidCamp.cx > bogLane.cx && raidCamp.cy < ravineBoss.cy);
    assert.ok(overlook.cy > campfire.cy && overlook.cy < ravineBoss.cy);
  });

  it('connects every authored Bog room to Central Spawn (-3,0) via continuous Set Path chunks', () => {
    const spawn = constantsMod.getUnifiedBogRoomPlacement('-3,0');
    assert.ok(spawn);
    const spine = constantsMod.SET_PATH_SPINE_SET;
    const startKey = `${spawn.startCx},${spawn.startCy}`;
    assert.ok(spine.has(startKey));

    const visited = new Set([startKey]);
    const queue = [{ cx: spawn.startCx, cy: spawn.startCy }];
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];

    while (queue.length > 0) {
      const cur = queue.shift();
      for (const [dx, dy] of dirs) {
        const nk = `${cur.cx + dx},${cur.cy + dy}`;
        if (!visited.has(nk) && spine.has(nk)) {
          visited.add(nk);
          queue.push({ cx: cur.cx + dx, cy: cur.cy + dy });
        }
      }
    }

    for (const p of constantsMod.UNIFIED_BOG_ROOM_PLACEMENTS) {
      const roomKey = `${p.startCx},${p.startCy}`;
      assert.ok(
        visited.has(roomKey),
        `Authored Bog room ${p.roomCoord} at (${roomKey}) is not reachable via Set Path from Spawn (-3,0)`
      );
    }
  });
});

describe('Open Interior Wilds vs. Outer Aether Fog Perimeter', () => {
  it('keeps interior unassigned Wilds and the Wilds-to-Fog buffer completely clear of Aether Fog', () => {
    const state = playerSysMod.createInitialOrionState();
    state.room = constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID;
    state.level = 1;

    const clearWildsChunks = [
      [22, 20], // Interior Wilds NW
      [34, 20], // Interior Wilds NE
      [20, 32], // Interior Wilds SW
      [35, 30], // Interior Wilds SE
      [5, 25], // West Wilds buffer
      [56, 25], // East Wilds buffer
      [30, 4], // North Wilds buffer
      [30, 45], // South Wilds buffer
    ];

    for (const [cx, cy] of clearWildsChunks) {
      const m = constantsMod.computeChunkFogMetrics(state, cx, cy);
      assert.equal(m.outerFogDepth, 0, `Wilds chunk (${cx},${cy}) should have outerFogDepth 0`);
      assert.equal(m.isOuterFogZone, false);
      assert.equal(m.fogIntensity, 0, `Wilds chunk (${cx},${cy}) must have 0 fogIntensity`);
      assert.equal(m.isSoftCapAbyss, false);
      assert.equal(
        constantsMod.isDeepFogDungeonChunk(104729, cx, cy),
        false,
        `Deep-fog dungeons must not spawn inside open Wilds (${cx},${cy})`
      );
    }
  });

  it('activates Aether Fog strictly in the outer perimeter and responds to Poe Lantern suppression', () => {
    const state = playerSysMod.createInitialOrionState();
    state.room = constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID;
    state.level = 1;
    state.flags = {};
    state.inventorySlots = [];

    const outerFogChunks = [
      [2, 25], // West Outer Fog (depth 2)
      [0, 25], // West Deep Edge (depth 4)
      [59, 25], // East Outer Fog (depth 2)
      [30, 1], // North Outer Fog (depth 2)
      [30, 48], // South Outer Fog (depth 3)
    ];

    for (const [cx, cy] of outerFogChunks) {
      const mNoLantern = constantsMod.computeChunkFogMetrics(state, cx, cy);
      assert.ok(mNoLantern.outerFogDepth >= 2, `Expected outerFogDepth >= 2 at (${cx},${cy})`);
      assert.equal(mNoLantern.isOuterFogZone, true);
      assert.ok(mNoLantern.fogIntensity > 0, `Expected positive fogIntensity at (${cx},${cy})`);
      assert.equal(mNoLantern.isSoftCapAbyss, true, `Expected Abyss Cap without lantern at (${cx},${cy})`);

      // Equip Poe Lantern via canonical flag and verify fog suppression
      const litState = { ...state, flags: { poe_lantern_gift: true } };
      const mLit = constantsMod.computeChunkFogMetrics(litState, cx, cy);
      assert.ok(
        mLit.fogIntensity < mNoLantern.fogIntensity,
        `Poe Lantern should reduce fogIntensity at (${cx},${cy})`
      );
      assert.equal(mLit.isSoftCapAbyss, false);
    }

    // All 6 signature deep-fog dungeons lie in the outer fog perimeter
    const sigCoords = [
      [1, 16],
      [2, 1],
      [2, 47],
      [59, 13],
      [60, 32],
      [59, 47],
    ];
    for (const [cx, cy] of sigCoords) {
      assert.equal(constantsMod.isDeepFogDungeonChunk(104729, cx, cy), true);
      assert.ok(constantsMod.getOuterFogPenetrationDepth(cx, cy) >= 1);
    }
  });
});

describe('Gated Rooms, Dungeon Descents & Legacy Save Safety', () => {
  it('keeps Courtyard west gate open for Cathedral (5,0) and wires Cathedral -> Graveyard -> Sunken Crypt -> Border Town', () => {
    const courtyard = constantsMod.getUnifiedBogRoomPlacement('2,2');
    assert.ok(courtyard);
    // No authored room or corridor directly west of Courtyard (2,2) so walking West triggers Cathedral (5,0)
    for (let dy = 0; dy < courtyard.chunksH; dy++) {
      const westCx = courtyard.startCx - 1;
      const westCy = courtyard.startCy + dy;
      assert.equal(
        Boolean(constantsMod.getUnifiedBogRoomAtChunk(westCx, westCy)),
        false,
        `Nothing may block Cathedral gate directly West of Courtyard at (${westCx},${westCy})`
      );
      assert.equal(
        Boolean(constantsMod.SET_PATH_CORRIDOR_BY_CHUNK[`${westCx},${westCy}`]),
        false
      );
    }

    const cathedral = roomLoaderMod.ROOM_REGISTRY['5,0'];
    const graveyard = roomLoaderMod.ROOM_REGISTRY['4,2'];
    const borderTown = roomLoaderMod.ROOM_REGISTRY['4,0'];

    assert.equal(cathedral.routes?.E?.targetKeyCoord, '2,2');
    assert.equal(cathedral.routes?.W?.targetKeyCoord, 'und_f1_r1');
    assert.equal(cathedral.routes?.S?.targetKeyCoord, '4,2');

    assert.equal(graveyard.routes?.N?.targetKeyCoord, '5,0');
    assert.equal(graveyard.routes?.E?.targetKeyCoord, '4,0');
    assert.ok(
      graveyard.grid.some((row) => row.includes('Q')),
      'Graveyard (4,2) must contain the Q Crypt Vestibule descent tile'
    );
    assert.equal(
      dungeonProgressMod.resolveCanonicalDungeonSurfaceCoord('dng_looping'),
      '4,2',
      '6-Floor Sunken Crypt must return to Cathedral Graveyard (4,2)'
    );

    assert.equal(borderTown.routes?.N?.targetKeyCoord, '3,0');
    assert.equal(borderTown.routes?.W?.targetKeyCoord, '4,2');
    assert.equal(borderTown.routes?.S?.targetKeyCoord, 'prison_f1_r1');
    assert.equal(borderTown.routes?.E?.targetKeyCoord, '6,0');
  });

  it('safely relocates legacy Bog saves that land on solid tiles after the layout shift', () => {
    const state = playerSysMod.createInitialOrionState();
    state.room = constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID;
    state.biomeId = 'belldor_bog';
    // Build a synthetic expanse grid of solid '#' everywhere except the Central Spawn chunk
    const solidRow = '#'.repeat(constantsMod.EXPANSE_TOTAL_COLS);
    const rooms = {
      [constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID]: Array.from(
        { length: constantsMod.EXPANSE_TOTAL_ROWS },
        () => solidRow
      ),
    };

    // Place legacy player deep inside solid walls at (120, 120)
    state.x = 120;
    state.y = 120;
    const relocated = playerSysMod.ensureSafeBogExpanseSpawn(state, rooms);
    const safeSpawn = constantsMod.getBogStartingClearingSpawnPx();
    assert.equal(relocated, true);
    assert.equal(state.x, safeSpawn.x);
    assert.equal(state.y, safeSpawn.y);

    // Stream real Starting Clearing chunks and verify the spawn itself is NOT blocked
    chunkStreamMod.updateChunkedRoomStreaming(rooms, state, true);
    const relocatedAgain = playerSysMod.ensureSafeBogExpanseSpawn(state, rooms);
    assert.equal(relocatedAgain, false, 'Central Spawn (-3,0) must be dry, walkable ground');
  });
});

describe('Volumetric Stair Prefabs, Tileset Mapping, Diagonal Slide & Pitfall Recovery', () => {
  it('registers "/" (volumetric_stair) in the Master ASCII Registry with zero tile collisions', () => {
    assert.equal(
      worldDbMod.TILE_CHAR_COLLISIONS.length,
      0,
      `Expected zero ASCII tile collisions, found: ${worldDbMod.TILE_CHAR_COLLISIONS.join('; ')}`
    );
    const master = worldDbMod.getMasterAsciiCharacterRegistry();
    const stairCollisions = master.collisions.filter(
      (msg) => msg.includes("'/'") || msg.includes('volumetric_stair')
    );
    assert.equal(stairCollisions.length, 0);
    const stairTile = worldDbMod.getTileDefinition('/', 'belldor_bog');
    assert.equal(stairTile.id, 'volumetric_stair');
    assert.equal(stairTile.solid, false);
    assert.equal(stairTile.isStair, true);
  });

  it('maps "/" directly to existing Bog tileset stone & overworld stair slices', () => {
    const bogBiome = worldDbMod.getBiomeDefinition('belldor_bog');
    const stoneNorthRoom = [
      ';;;;;',
      ';#/#;',
      ';#/#;',
      ';;;;;',
    ];
    const stoneSlice = worldRendererMod.resolveVolumetricStairTileSlice(
      stoneNorthRoom,
      2,
      1,
      bogBiome
    );
    assert.equal(stoneSlice.clusterAtlasId, 'bogTiles_14_11');

    const overworldNorthRoom = [
      '.....',
      '.#/#.',
      '.#/#.',
      '.....',
    ];
    const overworldSlice = worldRendererMod.resolveVolumetricStairTileSlice(
      overworldNorthRoom,
      2,
      1,
      bogBiome
    );
    assert.equal(overworldSlice.clusterAtlasId, 'bogTiles_14_14');

    const stoneHorizontalRoom = [
      ';####;',
      ';;//;;',
      ';####;',
    ];
    const westFacing = worldRendererMod.resolveVolumetricStairTileSlice(
      stoneHorizontalRoom,
      2,
      1,
      bogBiome
    );
    const eastFacing = worldRendererMod.resolveVolumetricStairTileSlice(
      stoneHorizontalRoom,
      3,
      1,
      bogBiome
    );
    assert.equal(westFacing.clusterAtlasId, 'bogTiles_15_10');
    assert.equal(eastFacing.clusterAtlasId, 'bogTiles_15_12');

    const overworldHorizontalRoom = [
      '.####.',
      '..//..',
      '.####.',
    ];
    assert.equal(
      worldRendererMod.resolveVolumetricStairTileSlice(overworldHorizontalRoom, 2, 1, bogBiome)
        .clusterAtlasId,
      'bogTiles_15_13'
    );
    assert.equal(
      worldRendererMod.resolveVolumetricStairTileSlice(overworldHorizontalRoom, 3, 1, bogBiome)
        .clusterAtlasId,
      'bogTiles_15_15'
    );
  });

  it('includes all 21 canonical Volumetric Stair Prefabs and passes doorway connectivity at 16x12 and 24x18', () => {
    const ids = Object.keys(stairPrefabsMod.VOLUMETRIC_STAIR_PREFAB_CATALOG);
    assert.equal(ids.length, 21, `Expected 21 volumetric stair prefabs, found ${ids.length}`);

    for (const prefabId of ids) {
      const grid16 = stairPrefabsMod.assembleRoomFromStairPrefab(prefabId, {
        cols: 16,
        rows: 12,
        openDirs: ['N', 'S'],
        floorChar: ';',
      });
      assert.equal(grid16.length, 12);
      assert.equal(grid16[0].length, 16);
      assert.ok(
        grid16.some((row) => row.includes('/')),
        `Assembled 16x12 room for ${prefabId} must contain '/' volumetric stairs`
      );
      assert.equal(
        stairPrefabsMod.verifyPrefabRoomDoorConnectivity(grid16, ['N', 'S']),
        true,
        `16x12 room for ${prefabId} failed N-S doorway connectivity`
      );

      const grid24 = stairPrefabsMod.assembleRoomFromStairPrefab(prefabId, {
        cols: 24,
        rows: 18,
        openDirs: ['N', 'S', 'E', 'W'],
        floorChar: ':',
      });
      assert.equal(grid24.length, 18);
      assert.equal(grid24[0].length, 24);
      assert.equal(
        stairPrefabsMod.verifyPrefabRoomDoorConnectivity(grid24, ['N', 'S', 'E', 'W']),
        true,
        `24x18 room for ${prefabId} failed 4-way doorway connectivity`
      );
    }
  });

  it('upgrades Bog overworld corridors and mini-dungeon rooms with connected volumetric stair geometry', () => {
    const stairCorridors = constantsMod.SET_PATH_CORRIDOR_CHUNKS.filter((c) => Boolean(c.stairPrefab));
    assert.ok(
      stairCorridors.length >= 12,
      `Expected >= 12 Bog corridor chunks using Ex. 1–3 stair prefabs, got ${stairCorridors.length}`
    );

    const upgradedMiniDungeonIds = [
      'bog_orc_d2',
      'bog_orc_d3',
      'bog_orc_d5',
      'bog_orc_d6',
      'bog_perc_d3',
      'bog_perc_d4',
      'bog_perc_d5',
      'bog_tris_d2',
      'bog_tris_d3',
      'bog_tris_d4',
      'bog_tris_d5',
      'bog_bors_d2',
      'bog_bors_d3',
      'bog_bors_d4',
      'bog_bors_d5',
    ];
    for (const coord of upgradedMiniDungeonIds) {
      const room = bogMiniDungeonsMod.BOG_MINI_DUNGEON_EXTENSION_ROOMS.find(
        (r) => r.coord === coord
      );
      assert.ok(room, `Missing Bog mini-dungeon room ${coord}`);
      assert.ok(
        room.grid.some((row) => row.includes('/')),
        `Mini-dungeon room ${coord} must contain '/' volumetric stairs`
      );
      const doors = Object.keys(room.routes || {}).filter((d) =>
        ['N', 'S', 'E', 'W'].includes(d)
      );
      assert.equal(
        stairPrefabsMod.verifyPrefabRoomDoorConnectivity(room.grid, doors),
        true,
        `Mini-dungeon room ${coord} failed doorway connectivity for [${doors.join(',')}]`
      );
    }
  });

  it('slides cleanly up an Ex. 1 diagonal volumetric stair without snagging on sawtooth "#" edges', () => {
    const roomGrid = stairPrefabsMod.buildCorridorChunkFromStairPrefab('ex1_diagonal', {
      floorChar: '.',
    });
    const state = playerSysMod.createInitialOrionState();
    state.room = 'test_ex1';
    state.biomeId = 'belldor_bog';
    const rooms = { test_ex1: roomGrid };

    // Locate the bottom-most '/' stair cell to start climbing upward with pure North input
    let startTx = 4;
    let startTy = roomGrid.length - 2;
    for (let y = roomGrid.length - 1; y >= 0; y--) {
      const idx = roomGrid[y].indexOf('/');
      if (idx !== -1) {
        startTx = idx;
        startTy = y;
        break;
      }
    }

    let px = startTx * constantsMod.TILE_SIZE + constantsMod.TILE_SIZE * 0.5;
    let py = startTy * constantsMod.TILE_SIZE + constantsMod.TILE_SIZE * 0.5;
    const initialY = py;
    const initialX = px;

    for (let step = 0; step < 64; step++) {
      const next = playerSysMod.moveEntityWithStairSlide(rooms, state, px, py, 0, 0, -2.0, 4);
      px = next.x;
      py = next.y;
    }

    assert.ok(
      initialY - py >= constantsMod.TILE_SIZE * 4.0,
      `Expected player to climb >= 4.0 tiles up Ex. 1 stair under pure vertical input, climbed ${((initialY - py) / constantsMod.TILE_SIZE).toFixed(2)} tiles`
    );
    assert.ok(
      Math.abs(px - initialX) >= 4,
      'Expected diagonal corner-slide to guide player laterally along the sawtooth stair lane'
    );
  });

  it('recovers from an Ex. 3 fall-hazard chasm pitfall at the nearest dry landing with 20% integrity damage', () => {
    const ex3Grid = stairPrefabsMod.buildCorridorChunkFromStairPrefab('ex3_fall_hazard', {
      floorChar: ';',
    });
    const state = playerSysMod.createInitialOrionState();
    state.room = 'test_ex3';
    state.biomeId = 'belldor_bog';
    state.frame.maxIntegrity = 200;
    state.frame.integrity = 200;
    state.isFallingIntoPit = true;
    state.z = -36;
    state.vz = -120;

    // Locate a safe '/' stair cell and an adjacent '_' chasm cell
    let safeTx = 4;
    let safeTy = 4;
    let chasmTx = 5;
    let chasmTy = 4;
    for (let y = 0; y < ex3Grid.length; y++) {
      for (let x = 0; x < ex3Grid[y].length; x++) {
        if (ex3Grid[y][x] === '/') {
          safeTx = x;
          safeTy = y;
        }
        if (ex3Grid[y][x] === '_') {
          chasmTx = x;
          chasmTy = y;
        }
      }
    }

    const landingX = safeTx * constantsMod.TILE_SIZE + constantsMod.TILE_SIZE * 0.5;
    const landingY = safeTy * constantsMod.TILE_SIZE + constantsMod.TILE_SIZE * 0.5;
    state.lastSafeLandingPos = { room: 'test_ex3', x: landingX, y: landingY };
    state.x = chasmTx * constantsMod.TILE_SIZE + constantsMod.TILE_SIZE * 0.5;
    state.y = chasmTy * constantsMod.TILE_SIZE + constantsMod.TILE_SIZE * 0.5;

    const rooms = { test_ex3: ex3Grid };
    const combatCtx = {
      spawnParticles: () => {},
      spawnFloatingText: () => {},
    };

    playerSysMod.updatePlayerSystem(
      { up: false, down: false, left: false, right: false, a: false, b: false, x: false, y: false, l: false, r: false },
      rooms,
      state,
      combatCtx,
      0.016
    );

    assert.equal(state.isFallingIntoPit, false, 'Pitfall flag should clear after landing recovery');
    assert.equal(state.z, 0, 'Pilot Z should reset to ground level');
    assert.equal(
      state.frame.integrity,
      160,
      'Expected exactly 20% Max Integrity (40) pitfall damage on 200 Max Integrity frame'
    );
    assert.equal(state.x, landingX, 'Pilot should respawn at recorded safe landing X');
    assert.equal(state.y, landingY, 'Pilot should respawn at recorded safe landing Y');
    assert.ok(state.dashIFrameTimer >= 1.0, 'Pilot should gain brief recovery invulnerability frames');
  });
});

describe('Campfire <-> Lantern Non-Resting Travel, Lighted Campfire Map Preservation & Bog Stair Budget', () => {
  const createMutableRooms = () =>
    Object.fromEntries(
      Object.entries(roomLoaderMod.ORION_TUTORIAL_ROOMS).map(([k, grid]) => [k, [...grid]])
    );

  it('supports two-way Campfire <-> Lantern travel via Planet Map without healing or resetting enemies', () => {
    const rooms = createMutableRooms();
    const state = playerSysMod.createInitialOrionState();
    state.room = constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID;
    state.flags.first_campfire_found = true;
    state.flags.first_campfire_lit = true;
    state.flags.campfire_unlocked = true;

    // Position the pilot beside the Bog Campfire (0,0) in unified Bog Expanse coordinates
    const bogCampPlacement = constantsMod.UNIFIED_BOG_ROOM_PLACEMENTS.find(
      (p) => p.roomCoord === '0,0'
    );
    assert.ok(bogCampPlacement, 'Expected Bog Campfire placement for 0,0');
    const campGrid = rooms['0,0'];
    let campLocalTx = 5;
    let campLocalTy = 4;
    for (let y = 0; y < campGrid.length; y++) {
      const idx = campGrid[y].indexOf('A');
      if (idx !== -1) {
        campLocalTx = idx;
        campLocalTy = y;
        break;
      }
    }
    const campUnifiedPx = constantsMod.convertBogRoomPosToUnifiedPx(
      '0,0',
      campLocalTx * constantsMod.TILE_SIZE + 8,
      campLocalTy * constantsMod.TILE_SIZE + 8,
      campGrid[0].length,
      campGrid.length
    );
    const campUnifiedTx = Math.floor(campUnifiedPx.x / constantsMod.TILE_SIZE);
    const campUnifiedTy = Math.floor(campUnifiedPx.y / constantsMod.TILE_SIZE);
    state.x = (campUnifiedTx - 1) * constantsMod.TILE_SIZE + 8;
    state.y = campUnifiedTy * constantsMod.TILE_SIZE + 8;
    state.dir = 'E';
    chunkStreamMod.updateChunkedRoomStreaming(rooms, state);

    // Light the real Wayfarer Lantern in Bog Path Lantern Clearing (0,-2) inside the Bog Expanse
    const lanternClearingPlacement = constantsMod.UNIFIED_BOG_ROOM_PLACEMENTS.find(
      (p) => p.roomCoord === '0,-2'
    );
    assert.ok(lanternClearingPlacement, 'Expected Bog Path Lantern Clearing placement for 0,-2');
    const lanternClearingGrid = rooms['0,-2'];
    let lanternLocalTx = -1;
    let lanternLocalTy = -1;
    for (let y = 0; y < lanternClearingGrid.length; y++) {
      const idx = lanternClearingGrid[y].indexOf('L');
      if (idx !== -1) {
        lanternLocalTx = idx;
        lanternLocalTy = y;
        break;
      }
    }
    assert.ok(
      lanternLocalTx >= 0 && lanternLocalTy >= 0,
      'Expected Bog Path Lantern Clearing (0,-2) to contain a canonical L tile'
    );
    const lanternUnifiedPx = constantsMod.convertBogRoomPosToUnifiedPx(
      '0,-2',
      lanternLocalTx * constantsMod.TILE_SIZE + 8,
      lanternLocalTy * constantsMod.TILE_SIZE + 8,
      lanternClearingGrid[0].length,
      lanternClearingGrid.length
    );
    const lanternUnifiedTx = Math.floor(lanternUnifiedPx.x / constantsMod.TILE_SIZE);
    const lanternUnifiedTy = Math.floor(lanternUnifiedPx.y / constantsMod.TILE_SIZE);

    dungeonProgressMod.recordLitLanternPin(
      state,
      constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID,
      '0,-2',
      lanternUnifiedTx,
      lanternUnifiedTy,
      rooms
    );
    const pinKey = `${constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID}:L:${lanternUnifiedTx},${lanternUnifiedTy}`;
    assert.ok(state.litLanternPins?.[pinKey], 'Expected lit lantern pin to be recorded');

    // Damage the pilot, add heat, and seed an active injured enemy + hibernated chunk record
    state.frame.maxIntegrity = 200;
    state.frame.integrity = 112;
    state.frame.armor = 25;
    state.heat = 63;
    const sentinelEnemyId = 'test_persistent_crawler';
    state.enemies = [
      {
        id: sentinelEnemyId,
        type: 'bog_crawler',
        name: 'Bog Crawler',
        faction: 'hostile',
        x: state.x + 24,
        y: state.y,
        vx: 0,
        vy: 0,
        hp: 17,
        maxHp: 50,
        state: 'idle',
        facing: 'left',
      },
    ];
    state.hibernatedChunkEnemies = {
      '20,20': [
        {
          id: 'hibernated_guard',
          type: 'orc_warrior',
          name: 'Orc Raider',
          faction: 'orc',
          x: 20 * 160 + 40,
          y: 20 * 144 + 40,
          vx: 0,
          vy: 0,
          hp: 21,
          maxHp: 80,
          state: 'idle',
          facing: 'down',
        },
      ],
    };

    const messages = [];
    const ctx = {
      say: (m) => messages.push(m),
      spawnParticles: () => {},
      spawnFloatingText: () => {},
    };

    // Open the Campfire context menu -> verify lantern travel moved to Planet Map (no redundant submenu)
    const openedCampfireMenu = tutorialSysMod.executeWorldInteraction(rooms, state, ctx);
    assert.equal(openedCampfireMenu, true, 'Expected Campfire context menu to open');
    assert.equal(
      state.contextMenu?.options.some((o) => o.id === 'campfire_open_lantern_list'),
      false,
      'Campfire context menu must NOT expose a redundant lantern submenu once integrated into Planet Map'
    );
    const planetMapIdx = state.contextMenu?.options.findIndex(
      (o) => o.id === 'world_map_campfire'
    );
    assert.ok(planetMapIdx >= 0, 'Expected Open Planet Map (Travel) option in Campfire menu');
    tutorialSysMod.executeContextMenuOption(rooms, state, ctx, planetMapIdx);
    assert.equal(state.worldMapModalMode, 'campfire', 'Expected Planet Map modal to open');

    // Trigger non-resting Lantern travel from the Planet Map modal
    const warpedToLantern = worldTransitionsMod.travelToLitLanternFromCampfire(
      rooms,
      state,
      pinKey,
      ctx
    );
    assert.equal(warpedToLantern, true, 'Expected Campfire Planet Map -> Lantern warp to succeed');

    // Pilot must arrive near the target lantern with HP, armor, heat, and hibernated enemies preserved
    const lanternPxX = lanternUnifiedTx * constantsMod.TILE_SIZE + 8;
    const lanternPxY = lanternUnifiedTy * constantsMod.TILE_SIZE + 8;
    const distToLantern = Math.hypot(state.x - lanternPxX, state.y - lanternPxY);
    assert.ok(
      distToLantern <= constantsMod.TILE_SIZE * 3,
      `Expected pilot within 3 tiles of target lantern, got ${(distToLantern / constantsMod.TILE_SIZE).toFixed(2)} tiles`
    );
    assert.equal(state.frame.integrity, 112, 'Campfire -> Lantern warp must NOT heal frame integrity');
    assert.equal(state.frame.armor, 25, 'Campfire -> Lantern warp must NOT restore armor');
    assert.equal(state.heat, 63, 'Campfire -> Lantern warp must NOT vent heat');
    assert.ok(
      state.hibernatedChunkEnemies?.['20,20']?.[0]?.hp === 21,
      'Campfire -> Lantern warp must NOT reset hibernated world enemies'
    );
    assert.equal(
      state.spawnAnchor?.room,
      constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID,
      'Departed Campfire should be saved as spawnAnchor for Lantern return'
    );
    assert.ok(
      Object.keys(state.litCampfirePins || {}).length >= 1,
      'Departed Campfire should be pinned in litCampfirePins'
    );

    // Return to last Campfire from the Lantern — must also NOT heal or reset enemies
    const returnedToCampfire = worldTransitionsMod.returnToLastCampfireViaLantern(rooms, state, ctx);
    assert.equal(returnedToCampfire, true, 'Expected Lantern -> Last Campfire return to succeed');
    const distToCamp = Math.hypot(
      state.x - (campUnifiedTx * constantsMod.TILE_SIZE + 8),
      state.y - (campUnifiedTy * constantsMod.TILE_SIZE + 8)
    );
    assert.ok(
      distToCamp <= constantsMod.TILE_SIZE * 4,
      `Expected pilot to return near last Campfire, got ${(distToCamp / constantsMod.TILE_SIZE).toFixed(2)} tiles`
    );
    assert.equal(state.frame.integrity, 112, 'Lantern -> Campfire return must NOT heal frame integrity');
    assert.equal(state.frame.armor, 25, 'Lantern -> Campfire return must NOT restore armor');
    assert.equal(state.heat, 63, 'Lantern -> Campfire return must NOT vent heat');
    assert.ok(
      state.hibernatedChunkEnemies?.['20,20']?.[0]?.hp === 21,
      'Lantern -> Campfire return must NOT reset hibernated world enemies'
    );
  });

  it('permanently preserves lighted Campfire locations on the Local Mini-Map across resets and legacy saves', () => {
    const rooms = createMutableRooms();
    const state = playerSysMod.createInitialOrionState();
    state.room = constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID;
    state.flags.first_campfire_lit = true;
    state.discoveredWaystations = ['ws_bog_first_campfire', 'ws_border_town_market'];

    // Retroactive hydration from legacy save flags/discoveredWaystations
    dungeonProgressMod.hydrateLitCampfirePinsFromState(state);
    const campPins = Object.values(state.litCampfirePins || {});
    assert.ok(
      campPins.some((p) => p.effectiveRoom === '0,0'),
      'Expected hydration to pin Bog Campfire (0,0) when first_campfire_lit is set'
    );
    assert.ok(
      campPins.some((p) => p.effectiveRoom === '4,0'),
      'Expected hydration to pin Border Town Campfire (4,0) from discoveredWaystations'
    );

    // Verify full Bog Campfire room placement tiles are explored & survive world regeneration + death reset
    const bogCampPlacement = constantsMod.UNIFIED_BOG_ROOM_PLACEMENTS.find(
      (p) => p.roomCoord === '0,0'
    );
    const campSampleKey = `${bogCampPlacement.startCx * constantsMod.CHUNK_COLS + 2},${bogCampPlacement.startCy * constantsMod.CHUNK_ROWS + 2}`;
    assert.ok(
      state.exploredTiles?.[constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID]?.[campSampleKey],
      'Expected entire Bog Campfire sector to be marked explored upon pinning'
    );

    chunkStreamMod.regenerateWorldEnemiesAndOffPathTiles(rooms, state);
    assert.ok(
      Object.values(state.litCampfirePins || {}).some((p) => p.effectiveRoom === '0,0'),
      'litCampfirePins must survive regenerateWorldEnemiesAndOffPathTiles'
    );
    assert.ok(
      state.exploredTiles?.[constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID]?.[campSampleKey],
      'Lighted Campfire explored sector must survive world regeneration'
    );

    worldTransitionsMod.resetAllDungeonsOnDeath(rooms, state);
    assert.ok(
      Object.values(state.litCampfirePins || {}).some((p) => p.effectiveRoom === '0,0'),
      'litCampfirePins must survive resetAllDungeonsOnDeath'
    );
    assert.ok(
      dungeonProgressMod.getAllPreservedLocationPins(state).some((p) => p.effectiveRoom === '0,0'),
      'getAllPreservedLocationPins must include lighted Campfire pins'
    );
  });

  it('caps plain volumetric stair chunks to 1 per Bog corridor set, allowing extras only with enemy spawns or hidden loot', () => {
    const setsById = new Map();
    for (const c of constantsMod.SET_PATH_CORRIDOR_CHUNKS) {
      const setId = c.corridorSetId || c.title;
      if (!setsById.has(setId)) setsById.set(setId, []);
      setsById.get(setId).push(c);
    }

    let setsWithExtraEncounterOrLootStairs = 0;
    for (const [setId, chunks] of setsById.entries()) {
      const stairChunks = chunks.filter((c) => Boolean(c.stairPrefab));
      if (stairChunks.length === 0) continue;

      const plainStairChunks = stairChunks.filter(
        (c) => !c.stairEnemySpawn && !c.stairHiddenLoot
      );
      assert.ok(
        plainStairChunks.length <= 1,
        `Corridor set "${setId}" has ${plainStairChunks.length} plain stair chunks (max 1 allowed without enemy spawn or hidden loot)`
      );
      if (stairChunks.length > 1) {
        setsWithExtraEncounterOrLootStairs++;
      }
    }

    assert.ok(
      setsWithExtraEncounterOrLootStairs >= 2,
      `Expected curated multi-stair encounter/loot corridor sets (>= 2), found ${setsWithExtraEncounterOrLootStairs}`
    );

    // Verify a hidden-loot stair chunk stamps 'C' onto the streamed chunk grid
    const lootStairChunk = constantsMod.SET_PATH_CORRIDOR_CHUNKS.find(
      (c) => Boolean(c.stairPrefab) && c.stairHiddenLoot === 'C'
    );
    assert.ok(lootStairChunk, 'Expected at least one Bog stair chunk with stairHiddenLoot === "C"');

    const rooms = createMutableRooms();
    const state = playerSysMod.createInitialOrionState();
    state.room = constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID;
    state.x = (lootStairChunk.cx * constantsMod.CHUNK_COLS + 5) * constantsMod.TILE_SIZE;
    state.y = (lootStairChunk.cy * constantsMod.CHUNK_ROWS + 4) * constantsMod.TILE_SIZE;
    chunkStreamMod.updateChunkedRoomStreaming(rooms, state);

    const expanseGrid = rooms[constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID];
    const baseTx = lootStairChunk.cx * constantsMod.CHUNK_COLS;
    const baseTy = lootStairChunk.cy * constantsMod.CHUNK_ROWS;
    let foundLootTile = false;
    let foundStairTile = false;
    for (let dy = 0; dy < constantsMod.CHUNK_ROWS; dy++) {
      const row = expanseGrid[baseTy + dy] || '';
      for (let dx = 0; dx < constantsMod.CHUNK_COLS; dx++) {
        const ch = row[baseTx + dx];
        if (ch === 'C') foundLootTile = true;
        if (ch === '/') foundStairTile = true;
      }
    }
    assert.ok(foundStairTile, 'Expected streamed hidden-loot stair chunk to contain "/" stair tiles');
    assert.ok(foundLootTile, 'Expected streamed hidden-loot stair chunk to stamp a "C" supply cache');
  });

  it('places strictly 1 Wayfarer Lantern (exterior vestibule) and 0 rogue Shrines in each Bog Mini-Dungeon entry room', () => {
    const rooms = createMutableRooms();
    const state = playerSysMod.createInitialOrionState();
    state.room = constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID;

    const specs = chunkStreamMod.getBogMiniDungeonComplexSpecs();
    assert.equal(specs.length, 4, 'Expected 4 Bog Mini-Dungeon complex specs');

    for (const spec of specs) {
      const entryPlacement = constantsMod.getUnifiedBogRoomPlacement(spec.entryRoomCoord);
      assert.ok(entryPlacement, `Missing placement for ${spec.entryRoomCoord}`);

      // Stream all chunks covering the entry room and vestibule
      state.x = (spec.lanternGx + 1) * constantsMod.TILE_SIZE;
      state.y = (spec.lanternGy + 1) * constantsMod.TILE_SIZE;
      chunkStreamMod.updateChunkedRoomStreaming(rooms, state, true);

      const expanseGrid = rooms[constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID];
      const minGx = entryPlacement.startCx * constantsMod.CHUNK_COLS;
      const maxGx = (entryPlacement.startCx + entryPlacement.chunksW) * constantsMod.CHUNK_COLS - 1;
      const minGy = entryPlacement.startCy * constantsMod.CHUNK_ROWS;
      const maxGy = (entryPlacement.startCy + entryPlacement.chunksH) * constantsMod.CHUNK_ROWS - 1;

      const lanterns = [];
      const shrines = [];
      for (let gy = minGy; gy <= maxGy; gy++) {
        for (let gx = minGx; gx <= maxGx; gx++) {
          const ch = expanseGrid[gy]?.[gx];
          if (ch === 'L') lanterns.push(`${gx},${gy}`);
          if (ch === 'H') shrines.push(`${gx},${gy}`);
        }
      }

      assert.deepEqual(
        lanterns,
        [`${spec.lanternGx},${spec.lanternGy}`],
        `${spec.complexId} (${spec.entryRoomCoord}) must have strictly 1 exterior vestibule Wayfarer Lantern, found [${lanterns.join(', ')}]`
      );
      assert.equal(
        shrines.length,
        0,
        `${spec.complexId} (${spec.entryRoomCoord}) hostile gatehouse must not contain a Shrine (H)`
      );
    }
  });
});



