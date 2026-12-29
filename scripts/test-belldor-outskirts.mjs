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
let desyncWallMod;
let fallenScoutMod;
let enemyHelpersMod;
let entitySysMod;
let bossFlameQueriesMod;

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
  desyncWallMod = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/database/world/global/biomes/general/tiles/desync_wall.ts'
  );
  fallenScoutMod = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/database/world/global/biomes/general/tiles/fallen_scout.ts'
  );
  enemyHelpersMod = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/systems/enemyHelpers.ts'
  );
  entitySysMod = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/systems/entitySystem.ts'
  );
  bossFlameQueriesMod = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/systems/world/bossFlameQueries.ts'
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
    const upperJunction = getPos('bog_upper_junction');
    const raidCamp = getPos('bog_raid_camp');
    const overlook = getPos('bog_overlook');
    const bedivere = getPos('1,-1');
    const keepBoss = getPos('2,-2'); // Sir Bors (North)
    const chapelBoss = getPos('1,2'); // Sir Tristan (Northwest)
    const reliquaryBoss = getPos('-1,2'); // Sir Percival (Far East)
    const ravineBoss = getPos('1,0'); // Orc War Chief (Southeast)
    const bogLane = getPos('3,2');
    const townGate = getPos('3,0');

    // Central Horizontal Axis: Courtyard (W) -> Spawn (-3,0) -> Bedivere (1,-1) -> Campsite (0,0)
    assert.ok(courtyard.cx < spawn.cx && spawn.cx < bedivere.cx && bedivere.cx < campfire.cx);
    assert.equal(spawn.p.startCy, bedivere.p.startCy, 'Dropsite and Bedivere must share startCy');
    assert.equal(bedivere.p.startCy, campfire.p.startCy, 'Bedivere and Campsite must share startCy');
    // Central Vertical Axis: Supply Camp (N) -> Spawn -> Bog Lane (S) -> Town Gate (S)
    assert.ok(supplyCamp.cy < spawn.cy && spawn.cy < bogLane.cy && bogLane.cy < townGate.cy);
    // Upper Corridor: Bell Tower (NW-Center) -> Supply Camp Spur -> Upper Junction (NE-Center)
    assert.ok(bellTower.cx < supplyCamp.cx && supplyCamp.cx < upperJunction.cx);
    assert.ok(bellTower.cy < spawn.cy && upperJunction.cy < campfire.cy);
    // 4 Relic Boss Quadrants
    assert.ok(keepBoss.cy < upperJunction.cy, 'Keep (Sir Bors) should be North');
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

  it('uses the revised 24x24 Dropsite Clearing (-3,0) with center shoreline spawn (12,12), flooded north, and flush east seam into Bedivere', () => {
    const dropRoom = roomLoaderMod.ROOM_REGISTRY['-3,0'];
    assert.ok(dropRoom, 'Expected Dropsite Clearing (-3,0) in ROOM_REGISTRY');
    assert.equal(dropRoom.cols, 24);
    assert.equal(dropRoom.rows, 24);
    assert.equal(dropRoom.grid.length, 24);
    assert.ok(
      dropRoom.grid.every((row) => row.length === 24),
      'Every Dropsite Clearing (-3,0) grid row must be 24 tiles wide'
    );
    assert.equal(
      dropRoom.grid.join(''),
      '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~P~~P~~~~~PP~~~~~~~~~~PPP~~~~P~~~P~~~~~~~~~~~P~~~~~PP~~~PPP~~~~~P~~~PP~~~~P~~P~~~P~~~PPPP~~~PP~~~~P~~~P~~PP~~~PPP~~~~P~~~PP~~~P~~~P~~PP,,~P~~~P~~P~~~~~P~~P~~Pl,,~PP~~~~~P~~~~PP~~P~~PC,,PP...~~~PP~~PP~~~P~~~P,,P.....~~~~~PPPP~~~...~PPP.......~~~~~~~.........P..,,,..................P,,,,,,,,,.......,,,,,,,P,,,P,,P,,,,,..,,,,,PP,,P,,PP,,,P,,,,,,,,,PP,,,P,,,,P,,PPP,,,,,P,,P,,PP,,,,PP,,,P,,..,,,P..,PlC,,,,,PP,,PP...,...P.,,PP,,P,,,,,,P,,,...,,,P,,PP#PPP,,,,PP,,,..,,,PP,,PP##PPP,,,PPP,....,,,PP,,,##PPPPPPP,,.......,,PP,,#########,,....,,########',
      'Dropsite Clearing (-3,0) grid must match the revised 576-character layout verbatim'
    );
    assert.equal(dropRoom.grid[0], '~~~~~~~~~~~~~~~~~~~~~~~~', 'North border must stay flooded bog water');
    assert.equal(dropRoom.grid[12][12], '.', 'Center shoreline spawn tile (col 12, row 12) must be dry floor');
    assert.equal(dropRoom.grid[23], '########,,....,,########', 'South border must preserve the symmetrical walled gate');

    assert.equal(constantsMod.BOG_SPAWN_LOCAL_COLS, 24);
    assert.equal(constantsMod.BOG_SPAWN_LOCAL_ROWS, 24);
    assert.equal(constantsMod.BOG_SPAWN_LOCAL_X, 200);
    assert.equal(constantsMod.BOG_SPAWN_LOCAL_Y, 200);

    const state = playerSysMod.createInitialOrionState();
    const safeSpawn = constantsMod.getBogStartingClearingSpawnPx();
    state.room = constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID;
    state.x = safeSpawn.x;
    state.y = safeSpawn.y;
    const rooms = {
      [constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID]: Array.from(
        { length: constantsMod.EXPANSE_TOTAL_ROWS },
        () => '~'.repeat(constantsMod.EXPANSE_TOTAL_COLS)
      ),
    };
    chunkStreamMod.updateChunkedRoomStreaming(rooms, state, true);

    const spawnTx = Math.floor(safeSpawn.x / constantsMod.TILE_SIZE);
    const spawnTy = Math.floor(safeSpawn.y / constantsMod.TILE_SIZE);
    const grid = rooms[constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID];
    assert.equal(grid[spawnTy]?.[spawnTx], '.', 'Streamed unified spawn tile must be dry floor (.)');

    // Verify 3x3 chunk padding projects N (~), E shoreline (.)/grass (,)/treeline (P), W grass (,), and S gate (#/,/.)
    const placement = constantsMod.getUnifiedBogRoomPlacement('-3,0');
    const baseTx = placement.startCx * constantsMod.CHUNK_COLS;
    const baseTy = placement.startCy * constantsMod.CHUNK_ROWS;
    // Row 0 of 30x27 block (north padding) must stay flooded '~'
    assert.equal(grid[baseTy]?.[baseTx + 15], '~', 'Northern padding row must remain wadeable bog water (~)');
    // West & East shoreline (authored row 12 -> block row 13)
    assert.equal(grid[baseTy + 13]?.[baseTx], ',', 'West shoreline padding must remain walkable grass (,)');
    assert.equal(grid[baseTy + 13]?.[baseTx + 29], '.', 'East shoreline padding must remain open dirt floor (.)');
    // East grass clearing (authored row 14 -> block row 15) & treeline (authored row 15 -> block row 16)
    assert.equal(grid[baseTy + 15]?.[baseTx + 29], ',', 'East grass clearing padding must remain walkable grass (,)');
    assert.equal(grid[baseTy + 16]?.[baseTx + 29], 'P', 'East treeline padding must preserve pillar/tree (P) into Bedivere');
    // South gate center (block row 26, cols 13..16) must project '.' and flanking walls '#'
    assert.equal(grid[baseTy + 26]?.[baseTx + 14], '.', 'South gate opening must project dry floor (.) to chunk border');
    assert.equal(grid[baseTy + 26]?.[baseTx + 5], '#', 'South gate flank must project stone wall (#) to chunk border');
  });

  it('uses the revised 4-room East Ravine L-shape approach with verbatim grids, seamless seams, curated Act I loot, and consolidated Stone Mire lantern', () => {
    const expectedRooms = [
      {
        coord: 'bog_orc_p1',
        title: 'East Ravine Overlook',
        cols: 35,
        rows: 14,
        startCx: 32,
        startCy: 35,
        chunksW: 4,
        chunksH: 2,
        flat: '..........................................#.............#.........#..#......#__....._...//_#....__.......#____#____###___#//__####____#######_____________#//_____##_________###..................................#;;;.....;;.....;;;;;......;;......#;;;;;;;#;;;#;#;#;;;#;###;;;;;;#;;#######;;#;;######;;########;#;;#########;;#;;;####;;;;;;#######;;###########;;;########;;;#######;;############;;##########;;;;####;;#############lC############;;;##;;#############################;;;;;#########',
      },
      {
        coord: 'bog_orc_p2',
        title: 'East Ravine Stone Mire',
        cols: 35,
        rows: 16,
        startCx: 32,
        startCy: 37,
        chunksW: 4,
        chunksH: 2,
        flat: '##########;;;;#######;;;;;############;;;;;;;;;##;;;;;;;;;;;;;;;;;;;;##;;;....;;;..##;;###;;;;;;;;;;######;;..L...;....##;;##;;;;;;##########;;.....;;;..;##;;l#;;;;;;;;o;;;#;##;;;...;;;;;;;;;;;###s;;;;o;;;#;;;###;;;;;;;....;;;;;##;;;;;#;s;#;;;;;###;;;;...;;;;;;;####;;;#;;;;;;#;;;####;;;;;;;;############;;;;###;;;;#####;;;;#;;;########;;;;;;#####;;;#####;;;;;;;;###########;;;######;;#######;;;;;############;;#################;;;;;;;;;;;;;;;;;;;##################;;;;;;;;;;;;;;;;;;;;#############################l;;V;;l#######################################',
      },
      {
        coord: 'bog_orc_p3',
        title: 'East Ravine Mire Path',
        cols: 29,
        rows: 20,
        startCx: 36,
        startCy: 37,
        chunksW: 3,
        chunksH: 3,
        flat: '####################################;;;;;;;;;;;;;;;;;;;;;;#####;;;;,,,,,,,,............####;;;,,,,,.........~~~~~~~~###;;;;;,,,........~~~~~~~~~~##;;;;;;;,,,,....~~~~~~~~#~~~#;;;;;;;;;;;;;....~~~~~~~~~~~;;;;;;;;;;;;;;..;;~~~~~~~~~~~;;;;;;;;;;;;;...;;;~~~~~~~#~~;;;;;;;;;;;;;.#.;;;~~~~~~~~~~;;;;;;;;;;;;;##;;;;;;~~~~~~~~;;;;;;;;;;;;###;;;;#;;;~~~~~~#;;;;;;;;;;;;;,,,,,..;;;;~~~~####..###;;;;##P,,...;;;;;~~~##.....###.....##,,...;;;;;;;#.......####.o...,o..,,,,..;;#.......###....#,o,,P,,P,,.;;#......####.s.##,,,s,,s,,,...##.lC.##########,P,,,,,,,,.###############################',
      },
      {
        coord: 'bog_orc_p4',
        title: 'East Ravine Mire Pond',
        cols: 29,
        rows: 20,
        startCx: 39,
        startCy: 37,
        chunksW: 3,
        chunksH: 3,
        flat: '#############################;;;;;;;;;;o;;s;;;;;##########;;;;;;;;;;;;;;;;;;;;;########~~~~~~~~~~~~~~~;;;;;;;;######~~~~~~~~~~~~~~~~~~~~;;;######~~~~~~~~~~~~~~~~~~~~~~~~#####~~~~~~~~~~~~~~~~~~~~~~~######~~~~~~~~~~~#~~~~~~~~~;;;#####~~~~~~~~~~#~~~~~~~~~~~#######~~~~~~~~~##~~~~~~~~##########~~~~~~~.###.~W~~~~~~~~~~;####~~~~~~..,##,.~~~~~~~~~~######~~~~~~~.,C,.~~~~~~~~~~~~~~;;;~~~~~~~~.,..~~~~~~~~~~~~~~~~~;;~~~~~~~..~~~~~~~~~~~~~~~~~;;;;;~~~~~~~~~~~~~~~~~~~~~~~;;...;;;~~~~~~~~~~~~~~~~~~;;;;;....;;;;;;;;;;;;;;;;;;;;;;...#............................#############################',
      },
    ];

    for (const spec of expectedRooms) {
      const room = roomLoaderMod.ROOM_REGISTRY[spec.coord];
      assert.ok(room, `Expected ${spec.coord} in ROOM_REGISTRY`);
      assert.equal(room.title, spec.title);
      assert.equal(room.cols, spec.cols);
      assert.equal(room.rows, spec.rows);
      assert.equal(room.grid.length, spec.rows);
      assert.ok(room.grid.every((r) => r.length === spec.cols));
      assert.equal(room.grid.join(''), spec.flat, `${spec.coord} grid must match verbatim`);

      const placement = constantsMod.getUnifiedBogRoomPlacement(spec.coord);
      assert.equal(placement.startCx, spec.startCx);
      assert.equal(placement.startCy, spec.startCy);
      assert.equal(placement.chunksW, spec.chunksW);
      assert.equal(placement.chunksH, spec.chunksH);

      assert.ok(room.cache && room.cache.scrap >= 30, `${spec.coord} should grant curated Act I scrap`);
      assert.ok(room.cache.items.length >= 2, `${spec.coord} should grant curated Act I items/gems`);
      assert.ok(room.lootPool?.equipmentIds?.length >= 3, `${spec.coord} should expose Act I gear pool`);
    }

    // Stream all 4 East Ravine rooms + Orc Ravine Gatehouse onto the expanse grid and verify seams & lanterns
    const state = playerSysMod.createInitialOrionState();
    state.room = constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID;
    const rooms = {
      [constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID]: Array.from(
        { length: constantsMod.EXPANSE_TOTAL_ROWS },
        () => '#'.repeat(constantsMod.EXPANSE_TOTAL_COLS)
      ),
    };
    for (const [cx, cy] of [
      [33, 35],
      [33, 37],
      [35, 38],
      [37, 38],
      [40, 38],
      [47, 32],
    ]) {
      state.x = cx * constantsMod.CHUNK_COLS * constantsMod.TILE_SIZE + 16;
      state.y = cy * constantsMod.CHUNK_ROWS * constantsMod.TILE_SIZE + 16;
      chunkStreamMod.updateChunkedRoomStreaming(rooms, state, true);
    }
    const grid = rooms[constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID];

    // 1. Overlook (cy 35..36) -> Stone Mire (cy 37..38) aligned 5-tile seam at local cols 21..25 (offsetCol=2 => +23..+27)
    const p1BaseTx = 32 * constantsMod.CHUNK_COLS;
    const seamBottomTy = 37 * constantsMod.CHUNK_ROWS - 1;
    const seamTopTy = 37 * constantsMod.CHUNK_ROWS;
    for (let dx = 23; dx <= 27; dx++) {
      assert.equal(grid[seamBottomTy]?.[p1BaseTx + dx], ';', `Overlook south seam col ${dx} must be open (;)`);
      assert.equal(grid[seamTopTy]?.[p1BaseTx + dx], ';', `Stone Mire north seam col ${dx} must be open (;)`);
    }

    // 2. Stone Mire east funnel (cx 35 right edge) -> Mire Path west doorway (cx 36 left edge)
    const p2RightTx = 36 * constantsMod.CHUNK_COLS - 1;
    const p3LeftTx = 36 * constantsMod.CHUNK_COLS;
    const p2BaseTy = 37 * constantsMod.CHUNK_ROWS;
    assert.equal(grid[p2BaseTy + 10]?.[p2RightTx], ';', 'Stone Mire east funnel must open at row +10');
    assert.equal(grid[p2BaseTy + 10]?.[p3LeftTx], ';', 'Mire Path west doorway must open at row +10');

    // 3. Mire Path (cx 36..38) -> Mire Pond (cx 39..41) unbroken water & floor seam
    const p3RightTx = 39 * constantsMod.CHUNK_COLS - 1;
    const p4LeftTx = 39 * constantsMod.CHUNK_COLS;
    assert.equal(grid[p2BaseTy + 3 + 6]?.[p3RightTx], '~', 'Mire Path east water seam must project ~');
    assert.equal(grid[p2BaseTy + 3 + 6]?.[p4LeftTx], '~', 'Mire Pond west water seam must start with ~');
    assert.equal(grid[p2BaseTy + 3 + 17]?.[p3RightTx], '.', 'Mire Path south bank seam must project .');
    assert.equal(grid[p2BaseTy + 3 + 17]?.[p4LeftTx], '.', 'Mire Pond south bank seam must start with .');

    // 4. Consolidated Wayfarer Lantern in Stone Mire (bog_orc_p2, local 5,3) validates; Orc vestibule duplicate is suppressed
    const stoneMireLanternGx = 32 * constantsMod.CHUNK_COLS + 2 + 5;
    const stoneMireLanternGy = 37 * constantsMod.CHUNK_ROWS + 1 + 3;
    assert.equal(grid[stoneMireLanternGy]?.[stoneMireLanternGx], 'L', 'Stone Mire Wayfarer Lantern (L) must be stamped');
    assert.equal(
      dungeonProgressMod.isValidWayfarerLanternTile(
        constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID,
        'bog_orc_p2',
        stoneMireLanternGx,
        stoneMireLanternGy
      ),
      true,
      'Stone Mire Wayfarer Lantern (L) must validate'
    );

    const orcSpec = chunkStreamMod
      .getBogMiniDungeonComplexSpecs()
      .find((s) => s.complexId === 'orc_ravine_complex');
    assert.ok(orcSpec, 'Expected orc_ravine_complex spec');
    assert.equal(orcSpec.suppressVestibuleLantern, true, 'Orc Ravine vestibule duplicate lantern must be suppressed');
    assert.notEqual(
      grid[orcSpec.lanternGy]?.[orcSpec.lanternGx],
      'L',
      'Orc Ravine Gatehouse (bog_orc_d1) vestibule must not stamp a duplicate L tile'
    );
    assert.equal(
      dungeonProgressMod.isValidWayfarerLanternTile(
        constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID,
        'bog_orc_d1',
        orcSpec.lanternGx,
        orcSpec.lanternGy
      ),
      false,
      'Legacy Orc Ravine vestibule lantern coord must be rejected & pruned'
    );
  });

  it('stitches the 3-room Mire Clearing seamlessly from Mire Pond to Orc Gatehouse with unified labels, north Wilds breach, and Scrap+flask-only caches', () => {
    const expectedMireClearing = [
      {
        coord: 'bog_orc_mc1',
        cols: 20,
        rows: 30,
        startCx: 42,
        startCy: 36,
        chunksW: 2,
        chunksH: 4,
        expectedCaches: 2,
        flat: '#,,,..,,,,,#########,,,,...,,,,,#########,,,,..,,,,,,,########,,,,...,,,,,,,,######,,...,,,,,,,,########,,,..,,,,,,,,,##,,,,,......,,,,,,,,,.................................,P,....,,,,,,,,...,P,,,,,,,#,,,P,,,,..,P,,,,#####,,,PP,,...,P,,,PPP##;;,PP,,o..,,P,s,,P#;;;#P,,,..,P,,,,PPP#;C##;;,,...,P,s,,PP####;;;;....,,PP,,PP##;;;#;;...,,,P,,,,P###;;;#;;...,P,,,.,P#####;#;;..,P,...,,P#####;;#;...,P,,..,P###;;;;##;...,#,...P###########...,...PP;;;;;;C#####......##;;;;;;;;##....######;;;;;..........#####;;;.............####;..................#........................................####################',
      },
      {
        coord: 'bog_orc_mc2',
        cols: 20,
        rows: 30,
        startCx: 42,
        startCy: 32,
        chunksW: 2,
        chunksH: 4,
        expectedCaches: 1,
        flat: '#########,,###########,,,,,,,,,,,,,,,,,,#######,,,,,,,,,,,,,##,,,######,,,,,,,,,##,,,,,,####,,,,,,,,#,,#C#,,,##,,,,,,,,,#,,###,#####,,,,....,,,,,,,,s,##,,,,,...##,,,,,,###,,,.#....###,,o,,##,,,.......####,,,,##,,,.##....##,,,,,,##,,,###....#,,,,,,,,##,,,.#....##,,,....,,#,,.##...####,,......,,##,...#l,#######,,,##,....#,,....####,,.......#...s...####,,,.....#.s...s.####,,,.....#...o....####,,.....#.......####,,,.....#.....####,,,......,#...####,,,.......,,#..###,,.........,,,,,,,,,..........,####,,,,.....,,,,###,,,#,,,,,....,####,,,,,#,,,,,,,,,#,,,,,,,,,#,,,,,,.,##,,,,,,,,,#,,,...,,,,,,,######',
      },
      {
        coord: 'bog_orc_mc3',
        cols: 25,
        rows: 30,
        startCx: 44,
        startCy: 32,
        chunksW: 3,
        chunksH: 4,
        expectedCaches: 2,
        flat: '#########################,,,,,,,,..............C##..........#PPP..#########........,,,,,P,,,,,,#####......,,,,,,,,,,,,,,,,###......P....,,,,,,,,,:::::..,,,,P,,..,,,:::::::::::.,,,,###,,..,,,,:::::::::..,,,,,#,,,...,,,,,,:::::..,,,,,##,,,..,,o,,,,,###...,,,,####,,...,,,,,,,##....,P,,,###,..,,,,,s,,,#....,,,,,###,,..P,,,,,,,#...,,,,,####,,...,,PP,,,#..,P,,,####,,,....,,P,,,#...,,,,,####,,,,.,..,.,,#..,,P,,####,,,..,,.,,.,,#..,,,,##,,,,.....,s..,,##.,,,,####,,,,.o....,,,###..,,,##,,,,.....,P,.,,###...,,,,,,###,,,....,,,,##,,,,#######,,.....,P,,,##,,#######,,,,....,,,,,###,,,###,,,,,,,o,,,,,######,,#####,,,,,,,,,,,,######,,,###,,,,s,,,s,,,#######,,,,##,,,,,,,,,,,,#######,,,,###,,,,,,,,,#########,,,#####,,lC,,####################################',
      },
    ];

    const healingFlaskIds = new Set(['demantoid_flask', 'grail_water']);
    let totalCaches = 0;

    for (const spec of expectedMireClearing) {
      const room = roomLoaderMod.ROOM_REGISTRY[spec.coord];
      assert.ok(room, `Expected ${spec.coord} in ROOM_REGISTRY`);
      assert.equal(room.title, 'Mire Clearing', `${spec.coord} title must be unified Mire Clearing`);
      assert.equal(room.bannerTitle, 'MIRE CLEARING', `${spec.coord} bannerTitle must be MIRE CLEARING`);
      assert.equal(room.landmarkLabel, 'MIRE CLEARING', `${spec.coord} landmarkLabel must be MIRE CLEARING`);
      assert.equal(room.cols, spec.cols);
      assert.equal(room.rows, spec.rows);
      assert.equal(room.grid.length, spec.rows);
      assert.ok(room.grid.every((row) => row.length === spec.cols));
      assert.equal(room.grid.join(''), spec.flat, `${spec.coord} grid must match submitted ASCII verbatim`);

      const cacheCount = (spec.flat.match(/C/g) || []).length;
      assert.equal(cacheCount, spec.expectedCaches, `${spec.coord} cache tile count mismatch`);
      totalCaches += cacheCount;

      const placement = constantsMod.getUnifiedBogRoomPlacement(spec.coord);
      assert.ok(placement, `Missing placement for ${spec.coord}`);
      assert.equal(placement.title, 'Mire Clearing', `${spec.coord} map placement label must be Mire Clearing`);
      assert.equal(placement.startCx, spec.startCx);
      assert.equal(placement.startCy, spec.startCy);
      assert.equal(placement.chunksW, spec.chunksW);
      assert.equal(placement.chunksH, spec.chunksH);

      assert.ok(room.cache && room.cache.scrap > 0, `${spec.coord} cache must grant Scrap`);
      assert.equal(room.cache.suppressBonusDrops, true, `${spec.coord} cache must suppress bonus gems and gear`);
      assert.ok(room.cache.items.length >= 1, `${spec.coord} cache must grant healing flasks`);
      for (const item of room.cache.items) {
        assert.ok(
          healingFlaskIds.has(item.itemId),
          `${spec.coord} cache item ${item.itemId} must be a healing flask only`
        );
      }
    }
    assert.equal(totalCaches, 5, 'Mire Clearing must contain exactly 5 hidden caches (C)');

    // Stream Mire Pond, all 3 Mire Clearing rooms, north Bog Wilds, and Orc Ravine Gatehouse
    const state = playerSysMod.createInitialOrionState();
    state.room = constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID;
    const rooms = {
      [constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID]: Array.from(
        { length: constantsMod.EXPANSE_TOTAL_ROWS },
        () => '#'.repeat(constantsMod.EXPANSE_TOTAL_COLS)
      ),
    };
    const streamChunks = [
      [41, 38],
      [42, 39],
      [42, 37],
      [42, 36],
      [42, 35],
      [42, 33],
      [42, 32],
      [43, 33],
      [44, 33],
      [45, 33],
      [46, 32],
      [46, 33],
      [47, 32],
    ];
    for (const [cx, cy] of streamChunks) {
      state.x = cx * constantsMod.CHUNK_COLS * constantsMod.TILE_SIZE + 16;
      state.y = cy * constantsMod.CHUNK_ROWS * constantsMod.TILE_SIZE + 16;
      chunkStreamMod.updateChunkedRoomStreaming(rooms, state, true);
    }
    const grid = rooms[constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID];

    // Verify HUD / banner / landmark metadata resolves to Mire Clearing in all 3 rooms
    for (const [cx, cy] of [
      [42, 37],
      [42, 33],
      [45, 33],
    ]) {
      state.x = cx * constantsMod.CHUNK_COLS * constantsMod.TILE_SIZE + 16;
      state.y = cy * constantsMod.CHUNK_ROWS * constantsMod.TILE_SIZE + 16;
      chunkStreamMod.updateChunkedRoomStreaming(rooms, state, true);
      const liveMeta = roomLoaderMod.ORION_ROOM_METADATA[state.room];
      assert.equal(liveMeta.title, 'Mire Clearing');
      assert.equal(liveMeta.bannerTitle, 'MIRE CLEARING');
      assert.equal(liveMeta.landmarkLabel, 'MIRE CLEARING');
    }

    // 1. Mire Pond (cx 39..41) -> Ravine Exit (cx 42..43): 1:1 aligned seam at global rows 348..355
    const pondRightTx = 42 * constantsMod.CHUNK_COLS - 1;
    const mc1LeftTx = 42 * constantsMod.CHUNK_COLS;
    assert.equal(grid[348]?.[pondRightTx], ';', 'Mire Pond row 12 east exit must be ;');
    assert.equal(grid[348]?.[mc1LeftTx], ';', 'Ravine Exit row 22 west entry must be ;');
    assert.equal(grid[353]?.[pondRightTx], '.', 'Mire Pond south dirt bank must project .');
    assert.equal(grid[353]?.[mc1LeftTx], '.', 'Ravine Exit south dirt bank must match .');
    assert.equal(grid[355]?.[mc1LeftTx], '#', 'Ravine Exit bottom wall row 29 must seal #');

    // 2. Ravine Exit (cy 36..39) -> Left Clearing (cy 32..35): 10-tile open seam across cy=35/36
    const mc2BottomTy = 36 * constantsMod.CHUNK_ROWS - 1;
    const mc1TopTy = 36 * constantsMod.CHUNK_ROWS;
    for (let dx = 1; dx <= 10; dx++) {
      assert.notEqual(grid[mc2BottomTy]?.[mc1LeftTx + dx], '#', `Left Clearing south seam col ${dx} must be open`);
      assert.notEqual(grid[mc1TopTy]?.[mc1LeftTx + dx], '#', `Ravine Exit north seam col ${dx} must be open`);
    }

    // 3. Left Clearing north 2-tile opening (cols 9..10) opens directly into Bog Wilds at cy=31
    const mc2TopTy = 32 * constantsMod.CHUNK_ROWS;
    assert.equal(grid[mc2TopTy]?.[mc1LeftTx + 8], '#', 'North wall west of Wilds gap must stay sealed #');
    assert.equal(grid[mc2TopTy]?.[mc1LeftTx + 9], ',', 'North Wilds opening col 9 must stay open ,');
    assert.equal(grid[mc2TopTy]?.[mc1LeftTx + 10], ',', 'North Wilds opening col 10 must stay open ,');
    assert.equal(grid[mc2TopTy]?.[mc1LeftTx + 11], '#', 'North wall east of Wilds gap must stay sealed #');
    assert.equal(
      constantsMod.getUnifiedBogRoomAtChunk(42, 31),
      undefined,
      'Chunk north of Mire Clearing opening must be open Bog Wilds'
    );

    // 4. Left Clearing (cx 42..43) -> Right Clearing (cx 44..46): unbroken open seam across cx=43/44
    const mc2RightTx = 44 * constantsMod.CHUNK_COLS - 1;
    const mc3LeftTx = 44 * constantsMod.CHUNK_COLS;
    assert.equal(grid[32 * constantsMod.CHUNK_ROWS + 2 + 10]?.[mc2RightTx], '.', 'Left Clearing east dirt seam must be open');
    assert.equal(grid[32 * constantsMod.CHUNK_ROWS + 2 + 10]?.[mc3LeftTx], '.', 'Right Clearing west dirt seam must be open');

    // 5. Right Clearing east stone road (rows 5..8 -> global 295..298) -> Orc Ravine Gatehouse vestibule foyer (294..298)
    const mc3RightTx = 47 * constantsMod.CHUNK_COLS - 1;
    const d1LeftTx = 47 * constantsMod.CHUNK_COLS;
    for (let gy = 295; gy <= 298; gy++) {
      assert.equal(grid[gy]?.[mc3RightTx], ':', `Right Clearing east road at row ${gy} must project :`);
      assert.equal(grid[gy]?.[d1LeftTx], ':', `Orc Ravine Gatehouse west approach at row ${gy} must accept :`);
    }

    // 6. Looting a Mire Clearing cache grants Scrap + healing flask ONLY (zero bonus gems or equipment)
    const lootState = playerSysMod.createInitialOrionState();
    lootState.room = constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID;
    lootState.inventorySlots = [];
    lootState.unlockedEquipmentIds = [];
    lootState.salvageScrap = 0;
    const cacheGx = 42 * constantsMod.CHUNK_COLS + 4; // bog_orc_mc2 local (4,5) -> block (4,7)
    const cacheGy = 32 * constantsMod.CHUNK_ROWS + 2 + 5;
    assert.equal(grid[cacheGy]?.[cacheGx], 'C', 'Expected Mire Clearing cache tile C at bog_orc_mc2 (4,5)');
    lootState.x = cacheGx * constantsMod.TILE_SIZE + 8;
    lootState.y = cacheGy * constantsMod.TILE_SIZE + 8;
    chunkStreamMod.updateChunkedRoomStreaming(rooms, lootState, true);

    const messages = [];
    const interacted = tutorialSysMod.performDirectWorldInteraction(
      rooms,
      lootState,
      {
        say: (msg) => messages.push(msg),
        spawnParticles: () => {},
        onEnterRoom: () => {},
      },
      { tx: cacheGx, ty: cacheGy }
    );
    assert.equal(interacted, true, 'Interacting with Mire Clearing cache must succeed');
    assert.equal(lootState.salvageScrap, 30, 'Expected +30 Scrap from Mire Clearing cache');
    assert.equal(lootState.unlockedEquipmentIds.length, 0, 'Mire Clearing cache must not unlock equipment');
    assert.equal(lootState.inventorySlots.length, 1, 'Mire Clearing cache must grant only healing flask (no bonus gems)');
    assert.equal(lootState.inventorySlots[0].itemId, 'grail_water');
    assert.equal(lootState.inventorySlots[0].count, 1);
    assert.ok(messages.some((m) => m.includes('MIRE CLEARING CACHE')));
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

      const expectedLanterns = spec.suppressVestibuleLantern
        ? []
        : [`${spec.lanternGx},${spec.lanternGy}`];
      assert.deepEqual(
        lanterns,
        expectedLanterns,
        spec.suppressVestibuleLantern
          ? `${spec.complexId} (${spec.entryRoomCoord}) must omit duplicate vestibule Wayfarer Lantern (consolidated into bog_orc_p2 Stone Mire), found [${lanterns.join(', ')}]`
          : `${spec.complexId} (${spec.entryRoomCoord}) must have strictly 1 exterior vestibule Wayfarer Lantern, found [${lanterns.join(', ')}]`
      );
      assert.equal(
        shrines.length,
        0,
        `${spec.complexId} (${spec.entryRoomCoord}) hostile gatehouse must not contain a Shrine (H)`
      );
    }
  });
});

describe('Bog Opening Sequence, Poe % Veil, Campsite Progression, Sir Bedivere Boss & Isolated bedivere_instance', () => {
  const createMutableRooms = () =>
    Object.fromEntries(
      Object.entries(roomLoaderMod.ORION_TUTORIAL_ROOMS).map(([k, grid]) => [k, [...grid]])
    );

  const createMockCtx = (messages = []) => ({
    say: (m) => messages.push(m),
    spawnParticles: () => {},
    spawnFloatingText: () => {},
  });

  it('aligns Dropsite (-3,0), Bedivere (1,-1), and Enclosed Campsite (0,0) flush on Row 0 with sealed N/E/S campsite perimeter', () => {
    const bedivereRoom = roomLoaderMod.ROOM_REGISTRY['1,-1'];
    const campsiteRoom = roomLoaderMod.ROOM_REGISTRY['0,0'];
    const instanceRoom = roomLoaderMod.ROOM_REGISTRY['bedivere_instance'];
    const upperJunction = roomLoaderMod.ROOM_REGISTRY['bog_upper_junction'];

    assert.equal(bedivereRoom.cols, 35);
    assert.equal(bedivereRoom.rows, 24);
    assert.equal(campsiteRoom.cols, 24);
    assert.equal(campsiteRoom.rows, 19);
    assert.equal(instanceRoom.cols, 35);
    assert.equal(instanceRoom.rows, 24);
    assert.ok(upperJunction, 'Expected bog_upper_junction in ROOM_REGISTRY');

    const pDrop = constantsMod.getUnifiedBogRoomPlacement('-3,0');
    const pBed = constantsMod.getUnifiedBogRoomPlacement('1,-1');
    const pCamp = constantsMod.getUnifiedBogRoomPlacement('0,0');
    assert.equal(pDrop.startCx + pDrop.chunksW, pBed.startCx, 'Dropsite East edge must touch Bedivere West edge');
    assert.equal(pBed.startCx + pBed.chunksW, pCamp.startCx, 'Bedivere East edge must touch Campsite West edge');
    assert.equal(pDrop.startCy, pBed.startCy);
    assert.equal(pBed.startCy, pCamp.startCy);

    // Stream all chunks covering Dropsite, Bedivere (4 chunks wide), and Campsite into the Bog Expanse
    const rooms = createMutableRooms();
    const state = playerSysMod.createInitialOrionState();
    state.room = constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID;
    for (const p of [pDrop, pBed, pCamp]) {
      for (let dx = 0; dx < p.chunksW; dx++) {
        state.x = (p.startCx + dx) * constantsMod.CHUNK_COLS * constantsMod.TILE_SIZE + 16;
        state.y = (p.startCy + 1) * constantsMod.CHUNK_ROWS * constantsMod.TILE_SIZE + 16;
        chunkStreamMod.updateChunkedRoomStreaming(rooms, state, true);
      }
    }

    const expanse = rooms[constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID];
    const baseTy = pDrop.startCy * constantsMod.CHUNK_ROWS;
    const dropEastBorder = (pDrop.startCx + pDrop.chunksW) * constantsMod.CHUNK_COLS - 1;
    const bedWestBorder = pBed.startCx * constantsMod.CHUNK_COLS;
    const bedEastBorder = (pBed.startCx + pBed.chunksW) * constantsMod.CHUNK_COLS - 1;
    const campWestBorder = pCamp.startCx * constantsMod.CHUNK_COLS;

    // Dropsite <-> Bedivere open grass/shoreline seam (Row 9 -> block row 10: ',' / '.'; Row 12 -> block row 13: '.' / ',')
    assert.equal(expanse[baseTy + 13]?.[dropEastBorder], '.');
    assert.equal(expanse[baseTy + 13]?.[bedWestBorder], ',');
    // Bedivere <-> Campsite upper shelf grass/path corridor (Rows 3..5 -> block rows 4..6)
    assert.equal(expanse[baseTy + 4]?.[bedEastBorder], ',');
    assert.equal(expanse[baseTy + 4]?.[campWestBorder], ',');
    assert.equal(expanse[baseTy + 5]?.[bedEastBorder], '.');
    assert.equal(expanse[baseTy + 5]?.[campWestBorder], ',');

    // Enclosed Campsite (0,0) must have solid P/# perimeter on North, East, and South edges of its 3x3 chunk block
    const campStartTx = pCamp.startCx * constantsMod.CHUNK_COLS;
    const campEndTx = (pCamp.startCx + pCamp.chunksW) * constantsMod.CHUNK_COLS - 1;
    const campStartTy = pCamp.startCy * constantsMod.CHUNK_ROWS;
    const campEndTy = (pCamp.startCy + pCamp.chunksH) * constantsMod.CHUNK_ROWS - 1;
    for (let tx = campStartTx; tx <= campEndTx; tx++) {
      assert.ok(
        expanse[campStartTy]?.[tx] === 'P' || expanse[campStartTy]?.[tx] === '#',
        `Campsite North border at (${tx},${campStartTy}) must be enclosed (P/#), got "${expanse[campStartTy]?.[tx]}"`
      );
      assert.ok(
        expanse[campEndTy]?.[tx] === 'P' || expanse[campEndTy]?.[tx] === '#',
        `Campsite South border at (${tx},${campEndTy}) must be enclosed (P/#), got "${expanse[campEndTy]?.[tx]}"`
      );
    }
    for (let ty = campStartTy; ty <= campEndTy; ty++) {
      assert.ok(
        expanse[ty]?.[campEndTx] === 'P' || expanse[ty]?.[campEndTx] === '#',
        `Campsite East border at (${campEndTx},${ty}) must be enclosed (P/#), got "${expanse[ty]?.[campEndTx]}"`
      );
    }
  });

  it('keeps % Poe veil tiles in 1,-1 and bedivere_instance always passable while occluding sight until Poe accompanies the pilot', () => {
    const state = playerSysMod.createInitialOrionState();
    state.room = 'bedivere_instance';
    state.flags = {};
    state.enemies = [];

    // Locate a '%' tile in bedivere_instance
    const grid = roomLoaderMod.ORION_TUTORIAL_ROOMS['bedivere_instance'];
    let veilTx = -1;
    let veilTy = -1;
    for (let y = 0; y < grid.length && veilTx < 0; y++) {
      const idx = grid[y].indexOf('%');
      if (idx >= 0) {
        veilTx = idx;
        veilTy = y;
      }
    }
    assert.ok(veilTx >= 0 && veilTy >= 0, 'Expected % Poe veil tiles in bedivere_instance');

    assert.equal(desyncWallMod.isBediverePoeVeilTile(state, 'bedivere_instance', veilTx, veilTy), true);
    assert.equal(desyncWallMod.isBediverePoeVeilActive(state), true);
    assert.equal(
      desyncWallMod.isPhaseBarrierSolid(state, 'bedivere_instance', veilTx, veilTy),
      false,
      'Bedivere % veil must ALWAYS be passable (never solid)'
    );
    assert.equal(
      enemyHelpersMod.isTileBlockingSight('%', state, veilTx, veilTy),
      true,
      'Bedivere % veil must block sight/LOS while Poe is absent'
    );

    // Grant Poe companion -> veil dissolves visually & stops blocking sight
    state.poeCompanion = true;
    state.flags.poe_state = 'companion';
    assert.equal(desyncWallMod.isBediverePoeVeilActive(state), false);
    assert.equal(desyncWallMod.isPhaseBarrierSolid(state, 'bedivere_instance', veilTx, veilTy), false);
    assert.equal(
      enemyHelpersMod.isTileBlockingSight('%', state, veilTx, veilTy),
      false,
      'Bedivere % veil must stop blocking sight once Poe accompanies the pilot'
    );
  });

  it('enforces Campsite (0,0) C loot, A -> V lock/unlock with 3 Codex entries, and hidden S corpse -> bedivere_ring', () => {
    const rooms = createMutableRooms();
    const state = playerSysMod.createInitialOrionState();
    state.room = constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID;
    state.flags = {};
    state.inventory = [];
    state.inventorySlots = [];

    const pCamp = constantsMod.getUnifiedBogRoomPlacement('0,0');
    const campGrid = rooms['0,0'];
    const findLocalTile = (ch) => {
      for (let y = 0; y < campGrid.length; y++) {
        const x = campGrid[y].indexOf(ch);
        if (x >= 0) return { x, y };
      }
      return null;
    };
    const posC = findLocalTile('C');
    const posA = findLocalTile('A');
    const posV = findLocalTile('V');
    const posS = findLocalTile('S');
    assert.ok(posC && posA && posV && posS, 'Campsite (0,0) must contain C, A, V, and S');

    const toUnified = (pt) => {
      const px = constantsMod.convertBogRoomPosToUnifiedPx(
        '0,0',
        pt.x * constantsMod.TILE_SIZE + 8,
        pt.y * constantsMod.TILE_SIZE + 8,
        campGrid[0].length,
        campGrid.length
      );
      return {
        px,
        tx: Math.floor(px.x / constantsMod.TILE_SIZE),
        ty: Math.floor(px.y / constantsMod.TILE_SIZE),
      };
    };
    const uC = toUnified(posC);
    const uA = toUnified(posA);
    const uV = toUnified(posV);
    const uS = toUnified(posS);

    state.x = uA.px.x;
    state.y = uA.px.y;
    chunkStreamMod.updateChunkedRoomStreaming(rooms, state, true);

    // 1. S corpse must be hidden & non-solid until V is opened
    assert.equal(
      fallenScoutMod.isCampsiteCorpseHidden(state, constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID, uS.tx, uS.ty),
      true
    );

    // 2. Interacting with C grants Bedivere's Sword, Bolt Caster, Bedivere's Heater, and Demantoid Flask
    const messages = [];
    const ctx = createMockCtx(messages);
    state.x = (uC.tx - 1) * constantsMod.TILE_SIZE + 8;
    state.y = uC.ty * constantsMod.TILE_SIZE + 8;
    state.dir = 'E';
    assert.equal(tutorialSysMod.executeWorldInteraction(rooms, state, ctx), true);
    const lootCIdx = state.contextMenu.options.findIndex((o) => o.id === 'primary');
    assert.ok(lootCIdx >= 0);
    tutorialSysMod.executeContextMenuOption(rooms, state, ctx, lootCIdx);
    const unlocked = state.equipmentSlots?.unlockedEquipment || [];
    assert.ok(unlocked.includes('bedivere_sword'), 'C must grant Bedivere Sword');
    assert.ok(unlocked.includes('caster_01_bolt'), 'C must grant Bolt Caster');
    assert.ok(unlocked.includes('bedivere_heater'), 'C must grant Bedivere Heater');
    assert.ok(
      state.inventorySlots.some((s) => s.itemId === 'demantoid_flask'),
      'C must grant Demantoid Flask'
    );

    // 3. Chest V is locked before lighting campfire A
    state.x = (uV.tx - 1) * constantsMod.TILE_SIZE + 8;
    state.y = uV.ty * constantsMod.TILE_SIZE + 8;
    state.dir = 'E';
    assert.equal(tutorialSysMod.executeWorldInteraction(rooms, state, ctx), true);
    assert.equal(state.contextMenu.title, 'SEALED CAMPSITE RELIQUARY');
    assert.equal(
      state.contextMenu.options.some((o) => o.id === 'primary'),
      false,
      'Locked Campsite chest V must not expose an open option before hearth A is lit'
    );
    tutorialSysMod.executeContextMenuOption(rooms, state, ctx, 0);
    assert.equal(Boolean(state.flags.bedivere_campsite_vault_opened), false, 'Chest V must stay locked before hearth A is lit');
    assert.equal(
      fallenScoutMod.isCampsiteCorpseHidden(state, constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID, uS.tx, uS.ty),
      true
    );

    // 4. Light campfire A -> unseals V
    state.x = (uA.tx - 1) * constantsMod.TILE_SIZE + 8;
    state.y = uA.ty * constantsMod.TILE_SIZE + 8;
    state.dir = 'E';
    assert.equal(tutorialSysMod.executeWorldInteraction(rooms, state, ctx), true);
    const kindleIdx = state.contextMenu.options.findIndex((o) => o.id === 'primary');
    if (kindleIdx >= 0) {
      tutorialSysMod.executeContextMenuOption(rooms, state, ctx, kindleIdx);
    }
    assert.equal(Boolean(state.flags.first_campfire_lit), true, 'Interacting with Campsite A must light the hearth');
    state.contextMenu = null;

    // 5. Open V -> grants Rusted Gate Key, Bedivere's List, Bedivere's Note, 3 Codex flags, and reveals S
    state.x = (uV.tx - 1) * constantsMod.TILE_SIZE + 8;
    state.y = uV.ty * constantsMod.TILE_SIZE + 8;
    state.dir = 'E';
    assert.equal(tutorialSysMod.executeWorldInteraction(rooms, state, ctx), true);
    const openVIdx = state.contextMenu.options.findIndex((o) => o.id === 'primary');
    assert.ok(openVIdx >= 0);
    tutorialSysMod.executeContextMenuOption(rooms, state, ctx, openVIdx);
    assert.equal(Boolean(state.flags.bedivere_campsite_vault_opened), true);
    assert.equal(Boolean(state.discoveredCodex?.enemies?.bedivere_knight), true);
    assert.equal(Boolean(state.discoveredCodex?.items?.bedivere_list), true);
    assert.equal(Boolean(state.discoveredCodex?.items?.bedivere_note), true);
    assert.ok(state.inventorySlots.some((s) => s.itemId === 'rusted_gate_key'));
    assert.ok(state.inventorySlots.some((s) => s.itemId === 'bedivere_list'));
    assert.ok(state.inventorySlots.some((s) => s.itemId === 'bedivere_note'));
    assert.equal(
      fallenScoutMod.isCampsiteCorpseHidden(state, constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID, uS.tx, uS.ty),
      false,
      'Opening Campsite V must reveal Bedivere corpse S'
    );

    // 6. Inspect & loot Bedivere corpse S -> exact prompt text -> grants bedivere_ring
    state.x = (uS.tx - 1) * constantsMod.TILE_SIZE + 8;
    state.y = uS.ty * constantsMod.TILE_SIZE + 8;
    state.dir = 'E';
    assert.equal(tutorialSysMod.executeWorldInteraction(rooms, state, ctx), true);
    assert.equal(state.contextMenu.dialogueText, 'the long-dead corpse of bedivere.');
    const inspectSIdx = state.contextMenu.options.findIndex((o) => o.id === 'bedivere_corpse_inspect');
    assert.ok(inspectSIdx >= 0);
    tutorialSysMod.executeContextMenuOption(rooms, state, ctx, inspectSIdx);
    assert.equal(
      state.contextMenu.dialogueText,
      'a shrunken, decaying, corroded pile of remains in the faint shape of a man, the only thing seemingly valuable is a signet ring.'
    );
    const lootSIdx = state.contextMenu.options.findIndex((o) => o.id === 'bedivere_corpse_loot');
    assert.ok(lootSIdx >= 0);
    assert.equal(state.contextMenu.options[lootSIdx].label, 'loot corpse?');
    tutorialSysMod.executeContextMenuOption(rooms, state, ctx, lootSIdx);
    assert.ok(
      state.inventorySlots.some((s) => s.itemId === 'bedivere_ring'),
      'Looting Bedivere corpse S must grant bedivere_ring'
    );

    // 7. Resting a 2nd time at Campsite hearth A summons Poe right beside A and Poe stays near the campfire
    state.x = (uA.tx - 1) * constantsMod.TILE_SIZE + 8;
    state.y = uA.ty * constantsMod.TILE_SIZE + 8;
    state.flags.bog_campfire_rest_count = 1;
    state.flags.poe_state = 'unmet';
    tutorialSysMod.startCampfireRestSequence(state, '0,0', false, uA.px.x, uA.px.y);
    tutorialSysMod.updateCampfireRestSequence(rooms, state, ctx, 0.9);
    const summonedPoe = state.enemies.find((e) => e.type === 'bog_poe');
    assert.ok(summonedPoe, '2nd rest at Campsite A must summon Bog Poe');
    assert.ok(
      Math.hypot(summonedPoe.x - uA.px.x, summonedPoe.y - uA.px.y) <= 24,
      `Summoned Poe must spawn beside campfire A (${uA.px.x},${uA.px.y}), got (${summonedPoe.x},${summonedPoe.y})`
    );
    for (let f = 0; f < 120; f++) {
      entitySysMod.updateEnemies(rooms, state, ctx, 0.016);
    }
    assert.ok(
      Math.hypot(summonedPoe.x - uA.px.x, summonedPoe.y - uA.px.y) <= 24,
      `Summoned Poe must stay near campfire A (${uA.px.x},${uA.px.y}) after updates, got (${summonedPoe.x},${summonedPoe.y})`
    );
  });

  it('triggers overworld 1,-1 Sir Bedivere via @, converts K -> L on defeat, and runs isolated 4-tier bedivere_instance', () => {
    const rooms = createMutableRooms();
    const state = playerSysMod.createInitialOrionState();
    state.room = constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID;
    state.flags = {};
    state.enemies = [];

    const anchors = chunkStreamMod.getBedivereOverworldAnchorTiles();
    assert.ok(anchors, 'Expected overworld Bedivere anchor tiles');

    // Stream 1,-1 and verify passive K does not auto-spawn before activating @
    state.x = (anchors.conduit.gx - 1) * constantsMod.TILE_SIZE + 8;
    state.y = anchors.conduit.gy * constantsMod.TILE_SIZE + 8;
    state.dir = 'E';
    chunkStreamMod.updateChunkedRoomStreaming(rooms, state, true);
    assert.equal(
      state.enemies.some((e) => e.type === 'bedivere_knight'),
      false,
      'Sir Bedivere must NOT auto-spawn in overworld 1,-1 before @ is activated'
    );
    assert.equal(rooms[constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID][anchors.conduit.gy][anchors.conduit.gx], '@');

    // Interact with overworld @ -> exact prompt -> activate boss -> @ hides & Lv 20 bedivere_knight spawns
    const messages = [];
    const ctx = createMockCtx(messages);
    assert.equal(tutorialSysMod.executeWorldInteraction(rooms, state, ctx), true);
    assert.equal(state.contextMenu.dialogueText, 'investigate aether event? (Boss Warning).');
    const triggerIdx = state.contextMenu.options.findIndex((o) => o.id === 'bedivere_overworld_trigger');
    assert.ok(triggerIdx >= 0);
    tutorialSysMod.executeContextMenuOption(rooms, state, ctx, triggerIdx);

    const owBoss = state.enemies.find((e) => e.type === 'bedivere_knight');
    assert.ok(owBoss, 'Activating @ must spawn overworld Sir Bedivere');
    assert.match(owBoss.name, /Bedivere/i, 'Overworld boss must be Sir Bedivere');
    assert.equal(owBoss.frame.maxIntegrity, 200, 'Overworld Sir Bedivere must have 200 HP per bar (true 2-bar 400 HP)');
    assert.equal(owBoss.bossPhaseMaxBars, 2);
    assert.equal(owBoss.bossPhaseBarsRemaining, 2);
    assert.equal(owBoss.equipmentLoadout?.mainWeaponId, 'hl310_sarissa_pike');
    assert.equal(owBoss.equipmentLoadout?.sideWeaponId, 'heater_shield');
    assert.equal(owBoss.equipmentLoadout?.auxWeaponId, 'ti350_radiant_corona');
    assert.equal(owBoss.equipmentLoadout?.activeFeatIds.length, 20);
    const baseDamage = owBoss.damage;
    assert.ok(baseDamage > 0, 'Overworld Sir Bedivere must have Lv 20 base damage');
    assert.equal(
      rooms[constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID][anchors.conduit.gy][anchors.conduit.gx],
      '.',
      '@ must disappear while overworld Sir Bedivere is active'
    );

    // Exhaust Bar 1 -> MUST transition to Phase 2 (NOT die), refill to 200 HP, drop physical shield
    owBoss.frame.integrity = 0;
    entitySysMod.updateEnemies(rooms, state, ctx, 0.016);
    assert.equal(Boolean(state.flags.bedivere_overworld_defeated), false, 'Bar 1 depletion must NOT defeat Sir Bedivere');
    assert.equal(owBoss.bossPhase, 2, 'Bar 1 depletion must transition Sir Bedivere to Phase 2');
    assert.equal(owBoss.bossPhaseBarsRemaining, 1, 'Bar 1 depletion must leave 1 bar remaining');
    assert.equal(owBoss.frame.integrity, 200, 'Bar 2 must refill to full 200 HP');
    assert.equal(owBoss.bossShieldDropped, true, 'Phase 2 must cast aside physical shield');
    assert.equal(owBoss.equipmentLoadout?.sideWeaponId, null, 'Phase 2 loadout must drop sideWeaponId');
    assert.equal(owBoss.frame.state, 'Operational');

    // Exhaust Bar 2 -> defeats overworld Sir Bedivere, converts K -> L, and restores @
    owBoss.frame.integrity = 0;
    entitySysMod.updateEnemies(rooms, state, ctx, 0.016);
    assert.equal(Boolean(state.flags.bedivere_overworld_defeated), true);
    assert.equal(
      rooms[constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID][anchors.boss.gy][anchors.boss.gx],
      'L',
      'Defeating overworld Sir Bedivere must convert K to permanent Wayfarer Lantern L'
    );
    assert.equal(
      rooms[constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID][anchors.conduit.gy][anchors.conduit.gx],
      '@',
      'Defeating overworld Sir Bedivere must restore @ as the 4-tier instance conduit'
    );

    // Verify all 4 difficulty tiers are immediately selectable from @
    assert.equal(tutorialSysMod.executeWorldInteraction(rooms, state, ctx), true);
    const tierIds = state.contextMenu.options.map((o) => o.id);
    assert.ok(tierIds.includes('bedivere_inst_enter:discover'));
    assert.ok(tierIds.includes('bedivere_inst_enter:norm'));
    assert.ok(tierIds.includes('bedivere_inst_enter:hard'));
    assert.ok(tierIds.includes('bedivere_inst_enter:hell'));
    state.contextMenu = null;

    // Verify bedivere_instance is strictly isolated (no chunkPlacement, no routes)
    const instRoomDef = roomLoaderMod.ROOM_REGISTRY['bedivere_instance'];
    assert.equal(instRoomDef.chunkPlacement, undefined, 'bedivere_instance must NOT be stamped into Bog chunks');
    assert.equal(instRoomDef.routes, undefined, 'bedivere_instance must NOT have cardinal routes');

    // Test all 4 difficulty tier spawns & specs + isolated dungeonProgress['bedivere_instance']
    const tierExpectations = [
      { tier: 'discover', count: 1, labelRe: /Discover · Lv 15/, dmgMult: 0.78, shieldId: 'heater_shield', featCount: 15, armorDur: 225, shieldPool: 115 },
      { tier: 'norm', count: 1, labelRe: /Norm · Lv 20/, dmgMult: 1.0, shieldId: 'heater_shield', featCount: 20, armorDur: 295, shieldPool: 155 },
      { tier: 'hard', count: 1, labelRe: /Hard · Lv 25/, dmgMult: 1.28, shieldId: 'ti400_aegis_scutum', featCount: 25, armorDur: 365, shieldPool: 205 },
      { tier: 'hell', count: 2, labelRe: /Hell · Lv 20/, dmgMult: 1.0, shieldId: 'heater_shield', featCount: 20, armorDur: 295, shieldPool: 155 },
    ];
    for (const exp of tierExpectations) {
      tutorialSysMod.enterBedivereInstanceRoom(rooms, state, exp.tier, ctx);
      assert.equal(state.room, 'bedivere_instance');
      assert.ok(
        state.dungeonProgress?.bedivere_instance,
        'bedivere_instance must track isolated dungeonProgress'
      );
      const bosses = state.enemies.filter((e) => e.type === 'bedivere_knight');
      assert.equal(bosses.length, exp.count, `Tier ${exp.tier} must spawn ${exp.count} Bedivere boss(es)`);
      for (const b of bosses) {
        assert.match(b.name, exp.labelRe, `Tier ${exp.tier} boss label must match ${exp.labelRe}`);
        assert.equal(b.frame.maxIntegrity, 200, `Tier ${exp.tier} boss must have 200 HP per bar (true 2-bar)`);
        assert.equal(b.bossPhaseBarsRemaining, 2, `Tier ${exp.tier} boss must start with 2 bars`);
        assert.equal(b.equipmentLoadout?.sideWeaponId, exp.shieldId, `Tier ${exp.tier} shield mismatch`);
        assert.equal(b.equipmentLoadout?.activeFeatIds.length, exp.featCount, `Tier ${exp.tier} feat count mismatch`);
        assert.equal(b.armor.maxDurability, exp.armorDur, `Tier ${exp.tier} armor durability mismatch`);
        assert.equal(b.shields.maxCapacity, exp.shieldPool, `Tier ${exp.tier} shield pool mismatch`);
        assert.equal(
          b.damage,
          Math.max(12, Math.round(32 * exp.dmgMult)),
          `Tier ${exp.tier} boss damage scaling mismatch`
        );
      }
      // Reliquary V at (17,18) must remain hidden until boss defeat
      assert.equal(
        bossFlameQueriesMod.isBossArenaLootHidden(state, 17, 18),
        true,
        'Reliquary V must be hidden during active bedivere_instance combat'
      );
    }

    // Exhaust Bar 1 then Bar 2 on both Hell-tier twins -> spawns blue return flame at (16,18) & reveals Reliquary V at (17,18)
    const hellBosses = state.enemies.filter((e) => e.type === 'bedivere_knight');
    for (const b of hellBosses) {
      b.frame.integrity = 0;
    }
    entitySysMod.updateEnemies(rooms, state, ctx, 0.016);
    assert.equal(state.bossReturnFlames?.bedivere_instance, undefined, 'Bar 1 depletion on Hell twins must NOT clear instance');
    for (const b of hellBosses) {
      assert.equal(b.bossPhase, 2);
      assert.equal(b.bossShieldDropped, true);
      assert.equal(b.frame.integrity, 200);
      b.frame.integrity = 0;
    }
    entitySysMod.updateEnemies(rooms, state, ctx, 0.016);
    const instFlame = state.bossReturnFlames?.bedivere_instance;
    assert.ok(instFlame, 'Defeating bedivere_instance must ignite blue return flame');
    assert.equal(Math.floor(instFlame.x / constantsMod.TILE_SIZE), 16);
    assert.equal(Math.floor(instFlame.y / constantsMod.TILE_SIZE), 18);
    assert.equal(
      bossFlameQueriesMod.isBossArenaLootHidden(state, 17, 18),
      false,
      'Defeating bedivere_instance must reveal Reliquary V beside blue return flame'
    );

    // Open Reliquary V once -> sets boss_drop_claimed:bedivere_instance
    state.x = 16 * constantsMod.TILE_SIZE + 8;
    state.y = 18 * constantsMod.TILE_SIZE + 8;
    state.dir = 'E';
    assert.equal(tutorialSysMod.executeWorldInteraction(rooms, state, ctx), true);
    const openRelIdx = state.contextMenu.options.findIndex((o) => o.id === 'primary');
    assert.ok(openRelIdx >= 0);
    tutorialSysMod.executeContextMenuOption(rooms, state, ctx, openRelIdx);
    assert.equal(Boolean(state.flags['boss_drop_claimed:bedivere_instance']), true);

    // Manual @ conduit at (26,7) allows restart/extract without disturbing overworld 1,-1 L
    state.x = 25 * constantsMod.TILE_SIZE + 8;
    state.y = 7 * constantsMod.TILE_SIZE + 8;
    state.dir = 'E';
    assert.equal(tutorialSysMod.executeWorldInteraction(rooms, state, ctx), true);
    const exitIdx = state.contextMenu.options.findIndex((o) => o.id === 'bedivere_inst_exit');
    assert.ok(exitIdx >= 0);
    tutorialSysMod.executeContextMenuOption(rooms, state, ctx, exitIdx);
    assert.equal(state.room, constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID);
    assert.equal(
      rooms[constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID][anchors.boss.gy][anchors.boss.gx],
      'L',
      'Extracting from bedivere_instance must preserve overworld 1,-1 Wayfarer Lantern L'
    );
  });
});

describe('Path to Border Town (Old Cathedral Path 3,2 · Gate Approach 3,0 · Forward Raid Camp)', () => {
  it('verifies verbatim grids, flush road/clearing seams, Rusted Gate alignment, orc garrisons, and chest rewards', () => {
    const pathRoom = roomLoaderMod.ROOM_REGISTRY['3,2'];
    const gateRoom = roomLoaderMod.ROOM_REGISTRY['3,0'];
    const campRoom = roomLoaderMod.ROOM_REGISTRY['bog_raid_camp'];

    assert.ok(pathRoom && gateRoom && campRoom, 'All 3 Path to Border Town rooms must exist');
    assert.equal(pathRoom.cols, 24);
    assert.equal(pathRoom.rows, 20);
    assert.equal(gateRoom.cols, 35);
    assert.equal(gateRoom.rows, 27);
    assert.equal(campRoom.cols, 35);
    assert.equal(campRoom.rows, 23);

    for (const [label, r] of [
      ['3,2', pathRoom],
      ['3,0', gateRoom],
      ['bog_raid_camp', campRoom],
    ]) {
      assert.equal(r.grid.length, r.rows, `${label} row count mismatch`);
      for (let y = 0; y < r.rows; y++) {
        assert.equal(r.grid[y].length, r.cols, `${label} row ${y} width mismatch`);
      }
    }

    // Verify exact enemy & prop counts
    const countChar = (grid, ch) =>
      grid.reduce((sum, row) => sum + row.split('').filter((c) => c === ch).length, 0);
    assert.equal(countChar(pathRoom.grid, 'L'), 1, '3,2 must have 1 Wayfarer Lantern L');
    assert.equal(countChar(pathRoom.grid, 'l'), 2, '3,2 must have 2 small lanterns flanking cache');
    assert.equal(countChar(pathRoom.grid, 'C'), 1, '3,2 must have 1 supply cache');
    assert.equal(countChar(gateRoom.grid, 'C'), 2, '3,0 must have 2 supply caches');
    assert.equal(countChar(gateRoom.grid, 'o'), 1, '3,0 must have 1 Orc Warrior');
    assert.equal(countChar(gateRoom.grid, 's'), 2, '3,0 must have 2 Orc Scouts');
    assert.equal(countChar(gateRoom.grid, '_'), 3, '3,0 must have 3-tile chasm gap');
    assert.equal(countChar(campRoom.grid, 'o'), 7, 'bog_raid_camp must have 7 Orc Warriors');
    assert.equal(countChar(campRoom.grid, 's'), 9, 'bog_raid_camp must have 9 Orc Scouts');
    assert.equal(countChar(campRoom.grid, 'l'), 2, 'bog_raid_camp must have 2 small lanterns');
    assert.equal(countChar(campRoom.grid, 'C'), 1, 'bog_raid_camp must have 1 supply cache');
    assert.equal(countChar(campRoom.grid, '_'), 5, 'bog_raid_camp must have 5 pitfall tiles');

    // Verify orc spawn mappings & key chest rewards
    assert.equal(gateRoom.enemySpawnTypes?.o, 'orc_warrior');
    assert.equal(gateRoom.enemySpawnTypes?.s, 'orc_scout');
    assert.equal(campRoom.enemySpawnTypes?.o, 'orc_warrior');
    assert.equal(campRoom.enemySpawnTypes?.s, 'orc_scout');
    assert.ok(
      gateRoom.cache?.items?.some((it) => it.itemId === 'rusted_gate_key'),
      '3,0 cache must grant a backup rusted_gate_key'
    );
    assert.ok(
      campRoom.cache?.items?.some((it) => it.itemId === 'dungeon_key'),
      'bog_raid_camp cache must grant a camp/dungeon key'
    );

    // Stream the full south spine + raid camp onto the Unified Bog grid and verify seams & Rusted Gate
    const state = playerSysMod.createInitialOrionState();
    state.room = constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID;
    const rooms = {
      [constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID]: [...roomLoaderMod.ROOM_REGISTRY[constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID].grid],
    };
    const pDrop = constantsMod.getUnifiedBogRoomPlacement('-3,0');
    const pPath = constantsMod.getUnifiedBogRoomPlacement('3,2');
    const pGate = constantsMod.getUnifiedBogRoomPlacement('3,0');
    const pCamp = constantsMod.getUnifiedBogRoomPlacement('bog_raid_camp');
    assert.equal(pDrop.startCx, 27);
    assert.equal(pPath.startCx, 27);
    assert.equal(pPath.startCy, 28);
    assert.equal(pGate.startCx, 27);
    assert.equal(pGate.startCy, 31);
    assert.equal(pCamp.startCx, 31);
    assert.equal(pCamp.startCy, 31);

    for (let cy = 25; cy <= 33; cy++) {
      for (let cx = 27; cx <= 34; cx++) {
        state.x = cx * constantsMod.CHUNK_W_PX + 48;
        state.y = cy * constantsMod.CHUNK_H_PX + 48;
        chunkStreamMod.updateChunkedRoomStreaming(rooms, state, true);
      }
    }
    const grid = rooms[constantsMod.SUNKEN_BOG_EXPANSE_ROOM_ID];

    // Main vertical road spine must align on world cols 283..286 from Dropsite south edge through Gate Approach south gate
    const pathNorthExpected = ['.', ':', ':', '.'];
    for (let i = 0; i < 4; i++) {
      const c = 283 + i;
      assert.equal(grid[27 * 9 + 8][c], '.', `Dropsite south edge col ${c} must be '.'`);
      assert.equal(
        grid[28 * 9][c],
        pathNorthExpected[i],
        `Old Cathedral Path north seam col ${c} must match verbatim '.::.'`
      );
      assert.equal(grid[30 * 9 + 8][c], ':', `Old Cathedral Path south seam col ${c} must be ':'`);
      assert.equal(grid[31 * 9][c], ':', `Gate Approach north seam col ${c} must be ':'`);
      assert.equal(grid[33 * 9 + 8][c], 'G', `Gate Approach south exit col ${c} must be Rusted Gate 'G'`);
    }

    // East/West open clearing seam between Gate Approach (3,0) and Forward Raid Camp on rows 9..12 (world rows 31*9 + 9..12)
    for (let r = 9; r <= 12; r++) {
      const gy = 31 * 9 + r;
      const westSide = grid[gy][31 * 10 - 1];
      const eastSide = grid[gy][31 * 10];
      assert.ok(
        (westSide === '.' || westSide === ',') && (eastSide === '.' || eastSide === ','),
        `Row ${r} seam between 3,0 and bog_raid_camp must be walkable (got '${westSide}' | '${eastSide}')`
      );
    }

    // Verify ZERO chunk overlaps across all Unified Bog room placements
    const all = constantsMod.UNIFIED_BOG_ROOM_PLACEMENTS;
    for (let i = 0; i < all.length; i++) {
      for (let j = i + 1; j < all.length; j++) {
        const a = all[i];
        const b = all[j];
        const overlaps =
          a.startCx < b.startCx + b.chunksW &&
          a.startCx + a.chunksW > b.startCx &&
          a.startCy < b.startCy + b.chunksH &&
          a.startCy + a.chunksH > b.startCy;
        assert.equal(
          overlaps,
          false,
          `Chunk overlap detected between ${a.roomCoord} and ${b.roomCoord}`
        );
      }
    }
  });
});




