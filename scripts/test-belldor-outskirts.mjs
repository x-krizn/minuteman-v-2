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
