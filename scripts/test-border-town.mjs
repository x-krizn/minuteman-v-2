/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { createServer } from 'vite';

let viteServer;
let marketMod;
let townNpcMod;
let rustedGateMod;
let townTorchMod;
let worldDbMod;
let entitySysMod;
let effectsMod;
let playerSys;
let tutorialSys;
let dungeonProgressMod;
let worldTransitionsMod;
let enemyHelpersMod;
let orcWarriorMod;
let orcScoutMod;

function installMemoryLocalStorage() {
  const store = new Map();
  globalThis.localStorage = {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
    removeItem(key) {
      store.delete(key);
    },
    clear() {
      store.clear();
    },
  };
  return store;
}

function createMinimalBorderTownState(overrides = {}) {
  const base = playerSys.createInitialOrionState();
  return {
    ...base,
    room: '4,0',
    rx: 4,
    ry: 0,
    x: 312,
    y: 264,
    camX: 0,
    camY: 0,
    biomeId: 'camelot_border_town',
    areaId: 'camelot_border_town',
    flags: {},
    unlockedGates: {},
    clearedRooms: {},
    lootedCaches: {},
    inventorySlots: [],
    enemies: [],
    stats: { ...base.stats, light: 5 },
    bypassProgressionGates: false,
    ...overrides,
  };
}

before(async () => {
  installMemoryLocalStorage();
  viteServer = await createServer({
    logLevel: 'error',
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
  });
  marketMod = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/database/world/overworld/belldor/camelot_heartland/border_town/map_market.ts'
  );
  townNpcMod = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/database/enemies/belldor/town_npc.ts'
  );
  rustedGateMod = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/database/world/global/biomes/general/tiles/rusted_gate.ts'
  );
  townTorchMod = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/database/world/global/biomes/general/tiles/town_torch.ts'
  );
  worldDbMod = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/database/world/index.ts'
  );
  entitySysMod = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/systems/entitySystem.ts'
  );
  effectsMod = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/systems/render/effectsRenderer.ts'
  );
  playerSys = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/systems/playerSystem.ts'
  );
  tutorialSys = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/systems/world/tutorialSystem.ts'
  );
  dungeonProgressMod = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/systems/world/dungeonProgressSystem.ts'
  );
  worldTransitionsMod = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/systems/world/worldTransitions.ts'
  );
  enemyHelpersMod = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/systems/enemyHelpers.ts'
  );
  orcWarriorMod = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/database/enemies/belldor/orc_warrior.ts'
  );
  orcScoutMod = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/database/enemies/belldor/orc_scout.ts'
  );
});

after(async () => {
  if (viteServer) {
    await viteServer.close();
  }
});

describe('Camelot Border Town (4,0) Overhaul', () => {
  it('maintains a valid 40x30 town grid with zero dungeon puzzle tiles and clear Campfire separation', () => {
    const grid = marketMod.room40BorderTownMarket.grid;
    assert.equal(grid.length, 30);
    for (let y = 0; y < grid.length; y++) {
      assert.equal(grid[y].length, 40, `Row ${y} must be 40 tiles wide`);
      assert.ok(!grid[y].includes('1'), `Row ${y} must not contain dungeon hidden_switch '1'`);
      assert.ok(!grid[y].includes('%'), `Row ${y} must not contain desync_wall '%'`);
    }

    const campfires = [];
    const npcs = [];
    for (let y = 0; y < grid.length; y++) {
      for (let x = 0; x < grid[y].length; x++) {
        if (grid[y][x] === 'A') campfires.push({ x, y });
        if (grid[y][x] === 'N') npcs.push({ x, y });
      }
    }

    assert.equal(campfires.length, 1, 'Border Town must have exactly 1 Campfire Waystation');
    assert.deepEqual(campfires[0], { x: 19, y: 14 });
    assert.equal(npcs.length, 13, 'Border Town must house all 4 Forge specialists + 9 town NPCs');

    for (const npc of npcs) {
      const dist = Math.hypot(npc.x - campfires[0].x, npc.y - campfires[0].y);
      assert.ok(
        dist >= 4,
        `NPC at (${npc.x},${npc.y}) is too close to Campfire (${dist.toFixed(2)} tiles)`
      );
    }
  });

  it('assigns all 4 unique Cyclopean Forge specialists and all 9 unique town NPC personas deterministically', () => {
    const grid = marketMod.room40BorderTownMarket.grid;
    const roleCounts = new Map();
    let idx = 0;
    for (let y = 0; y < grid.length; y++) {
      for (let x = 0; x < grid[y].length; x++) {
        if (grid[y][x] !== 'N') continue;
        const persona = townNpcMod.resolveBorderTownNpcPersona(x, y, idx++);
        roleCounts.set(persona.roleId, (roleCounts.get(persona.roleId) || 0) + 1);
      }
    }

    const expectedRoles = [
      'cyclopse_vendor_custom',
      'cyclopse_vendor_crafting',
      'cyclopse_vendor_magitech',
      'cyclopse_vendor_legendary',
      'npc_garrick',
      'npc_aldous',
      'npc_mirella',
      'npc_oswin',
      'npc_guard',
      'npc_elspeth',
      'npc_caelum',
      'npc_hale',
      'npc_civilian',
    ];
    for (const role of expectedRoles) {
      assert.equal(roleCounts.get(role), 1, `Expected exactly 1 Border Town NPC with role ${role}`);
    }
  });

  it('connects Campfire Plaza to all 5 gates, all 13 NPCs, and the Quartermaster Cache with no dead-end SE gate', () => {
    const grid = marketMod.room40BorderTownMarket.grid;
    // Verify row 29 has ONLY the single South Prison Gate opening (cols 18..21)
    assert.equal(grid[29], '##################::::##################');
    // Verify row 28 has visible iron portcullis tiles directly north of the South Prison Gate
    assert.equal(grid[28].slice(18, 22), 'GGGG');

    const isWalkable = (ch, allowOpenGate) =>
      ch !== '#' && ch !== 'P' && ch !== '~' && (allowOpenGate || ch !== 'G');

    const bfsFrom = (startX, startY, allowOpenGate) => {
      const seen = new Set([`${startX},${startY}`]);
      const queue = [[startX, startY]];
      while (queue.length > 0) {
        const [cx, cy] = queue.shift();
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx < 0 || nx >= 40 || ny < 0 || ny >= 30) continue;
          const key = `${nx},${ny}`;
          if (seen.has(key)) continue;
          if (!isWalkable(grid[ny][nx], allowOpenGate)) continue;
          seen.add(key);
          queue.push([nx, ny]);
        }
      }
      return seen;
    };

    const lockedReachable = bfsFrom(19, 16, false);
    // NW Cathedral Gate, N Bog Gate, W Graveyard Gate, E Albion Gate, and South Gatehouse courtyard
    assert.ok(lockedReachable.has('5,0'), 'NW Cathedral Gate must be reachable');
    assert.ok(lockedReachable.has('20,0'), 'N Bog Gate must be reachable');
    assert.ok(lockedReachable.has('0,14'), 'W Graveyard Gate must be reachable');
    assert.ok(lockedReachable.has('39,14'), 'E Albion Gate must be reachable');
    assert.ok(lockedReachable.has('20,27'), 'South Gatehouse approach must be reachable');
    assert.ok(!lockedReachable.has('20,29'), 'Sealed portcullis must block row 29 exit');

    // All 13 NPCs and Quartermaster Cache 'C' must be reachable from Campfire Plaza
    for (let y = 0; y < 30; y++) {
      for (let x = 0; x < 40; x++) {
        if (grid[y][x] === 'N' || grid[y][x] === 'C') {
          assert.ok(
            lockedReachable.has(`${x},${y}`),
            `Tile '${grid[y][x]}' at (${x},${y}) must be reachable from Campfire Plaza`
          );
        }
      }
    }

    const unlockedReachable = bfsFrom(19, 16, true);
    assert.ok(unlockedReachable.has('20,29'), 'Unsealed portcullis must open South Prison Gate exit');
  });

  it('enforces South Prison Portcullis lock states under sealed, unlocked, and Orc raid conditions', () => {
    const sealedState = createMinimalBorderTownState();
    assert.equal(rustedGateMod.rustedGateTile.checkSolid(sealedState, '4,0', 19, 28), true);

    const unlockedState = createMinimalBorderTownState({
      flags: { first_orc_party_cleared: true },
    });
    assert.equal(rustedGateMod.rustedGateTile.checkSolid(unlockedState, '4,0', 19, 28), false);

    const raidState = createMinimalBorderTownState({
      flags: { first_orc_party_cleared: true, orc_raid_active: true },
    });
    assert.equal(rustedGateMod.rustedGateTile.checkSolid(raidState, '4,0', 19, 28), true);
  });

  it('uses warm sanctuary lighting in peaceful Border Town and dark siege lighting during Orc raids', () => {
    const grid = marketMod.room40BorderTownMarket.grid;
    const peacefulState = createMinimalBorderTownState();
    const peacefulLighting = effectsMod.resolveRoomLightingProfile(peacefulState, grid);
    assert.ok(
      peacefulLighting.ambientDarkness < 0.5,
      `Peaceful Border Town darkness should be warm & legible (got ${peacefulLighting.ambientDarkness})`
    );
    assert.equal(peacefulLighting.ambientTintColor, '#fbbf24');
    assert.ok(
      peacefulLighting.staticLightAnchors.some((a) => a.color === '#fb923c'),
      'Peaceful Border Town should emit a warm Forge Hearth light pool'
    );

    const raidState = createMinimalBorderTownState({
      flags: { orc_raid_active: true },
    });
    const raidLighting = effectsMod.resolveRoomLightingProfile(raidState, grid);
    assert.ok(
      raidLighting.ambientDarkness >= 0.92,
      `Orc raid Border Town should snap to dark siege lighting (got ${raidLighting.ambientDarkness})`
    );
    assert.equal(raidLighting.ambientTintColor, undefined);
  });

  it('relocates legacy Border Town saves overlapping newly solid tiles to the open Campfire Plaza', () => {
    const rooms = { '4,0': marketMod.room40BorderTownMarket.grid };

    // Inside a solid stone wall (row 2, col 10 -> Forge north wall)
    const trappedState = createMinimalBorderTownState({ x: 10 * 16 + 8, y: 2 * 16 + 8 });
    const relocated = playerSys.ensureSafeBorderTownSpawn(trappedState, rooms);
    assert.equal(relocated, true);
    assert.equal(trappedState.x, 312);
    assert.equal(trappedState.y, 264);

    // Already on an open cobblestone avenue
    const safeState = createMinimalBorderTownState({ x: 20 * 16 + 8, y: 10 * 16 + 8 });
    const moved = playerSys.ensureSafeBorderTownSpawn(safeState, rooms);
    assert.equal(moved, false);
    assert.equal(safeState.x, 20 * 16 + 8);
    assert.equal(safeState.y, 10 * 16 + 8);
  });

  it('uses non-Poe amber Town Torches (T) instead of Poe Lanterns (L) across Border Town without ASCII collisions', () => {
    const grid = marketMod.room40BorderTownMarket.grid;
    let townTorchCount = 0;
    let poeLanternCount = 0;
    for (const row of grid) {
      for (const ch of row) {
        if (ch === 'T') townTorchCount++;
        if (ch === 'L') poeLanternCount++;
      }
    }

    assert.equal(poeLanternCount, 0, 'Border Town must not contain Poe Lanterns (L)');
    assert.ok(townTorchCount >= 16, `Expected Border Town torches (T), found ${townTorchCount}`);
    assert.equal(worldDbMod.TILE_REGISTRY['T']?.id, 'town_torch');
    assert.equal(worldDbMod.TILE_REGISTRY['T']?.type, 'town_torch');
    assert.equal(worldDbMod.TILE_REGISTRY['T']?.name, 'Town Torch');
    assert.equal(worldDbMod.TILE_REGISTRY['T']?.blocksProjectiles, false);
    assert.equal(
      worldDbMod.TILE_CHAR_COLLISIONS.length,
      0,
      'Tile registry must have zero ASCII char collisions'
    );
  });

  it('extinguishes Town Torches and dims town lighting 60s before a raid, then relights automatically on victory', () => {
    const grid = marketMod.room40BorderTownMarket.grid;
    const rooms = { '4,0': grid };
    const notices = [];
    const ctx = {
      say(msg) {
        notices.push(msg);
      },
    };

    // 1. Peaceful phase (> 60s remaining): torches lit with amber pools
    const state = createMinimalBorderTownState({
      flags: { border_town_raid_countdown_sec: 65 },
    });
    assert.equal(townTorchMod.isTownTorchLit(state), true);
    const peacefulLighting = effectsMod.resolveRoomLightingProfile(state, grid);
    const peacefulTorchPools = peacefulLighting.staticLightAnchors.filter(
      (a) => a.color === '#f59e0b' && a.radius === 62
    );
    assert.ok(peacefulTorchPools.length > 0, 'Peaceful Town Torches should emit warm amber light pools');

    // 2. Cross the 60-second pre-raid threshold: torches snuff out + lighting dims to twilight dusk
    entitySysMod.updateBorderTownRaidCycle(rooms, state, ctx, 10);
    assert.equal(state.flags.border_town_raid_countdown_sec, 55);
    assert.equal(townTorchMod.isTownTorchLit(state), false);
    assert.equal(notices.length, 1);
    assert.ok(notices[0].includes('TOWN TORCHES SNUFF OUT'));

    const preRaidLighting = effectsMod.resolveRoomLightingProfile(state, grid);
    assert.ok(
      preRaidLighting.ambientDarkness >= 0.62 && preRaidLighting.ambientDarkness < 0.85,
      `Pre-raid lighting should dim into dusk (got ${preRaidLighting.ambientDarkness})`
    );
    assert.equal(preRaidLighting.ambientTintColor, undefined);
    const preRaidTorchPools = preRaidLighting.staticLightAnchors.filter(
      (a) => a.color === '#f59e0b' && a.radius === 62
    );
    assert.equal(preRaidTorchPools.length, 0, 'Extinguished Town Torches must emit zero light pools');

    // 3. Countdown hits 0: raid begins & Orc raiders spawn on open avenues
    entitySysMod.updateBorderTownRaidCycle(rooms, state, ctx, 55);
    assert.equal(state.flags.orc_raid_active, true);
    assert.equal(townTorchMod.isTownTorchLit(state), false);
    const raiders = state.enemies.filter((e) => e.faction === 'orc');
    assert.ok(raiders.length >= 4, `Expected Orc raiders to spawn on raid start, got ${raiders.length}`);
    for (const r of raiders) {
      const rx = Math.floor(r.x / 16);
      const ry = Math.floor(r.y / 16);
      assert.notEqual(grid[ry]?.[rx], '#', `Raider spawned inside solid wall at (${rx},${ry})`);
    }

    // 4. Raid repelled: countdown resets to next peaceful interval and Town Torches relight in warm amber
    state.flags.orc_raid_active = false;
    state.flags.border_town_raid_countdown_sec = townTorchMod.BORDER_TOWN_RAID_INTERVAL_SEC;
    assert.equal(townTorchMod.isTownTorchLit(state), true);
    const postRaidLighting = effectsMod.resolveRoomLightingProfile(state, grid);
    assert.ok(postRaidLighting.ambientDarkness < 0.5);
    assert.ok(
      postRaidLighting.staticLightAnchors.some((a) => a.color === '#f59e0b' && a.radius === 62),
      'Town Torches should automatically relight with warm amber pools after raid victory'
    );
  });

  it('escalates difficulty and rewards across 5-wave sets, spawns a Wave 5 Raid Boss, and prompts Continue or End Raid', () => {
    const grid = marketMod.room40BorderTownMarket.grid;
    const rooms = { '4,0': grid };
    const notices = [];
    const ctx = {
      say(msg) {
        notices.push(msg);
      },
    };

    // Verify strictly escalating wave difficulty & rewards across Set 1 Waves 1..5 and into Set 2
    for (let w = 1; w < 5; w++) {
      const cur = entitySysMod.getBorderTownRaidWaveSpec(1, w);
      const next = entitySysMod.getBorderTownRaidWaveSpec(1, w + 1);
      assert.ok(
        next.statMultiplier > cur.statMultiplier,
        `Wave ${w + 1} statMultiplier (${next.statMultiplier}) must exceed Wave ${w} (${cur.statMultiplier})`
      );
      assert.ok(
        next.damageMultiplier > cur.damageMultiplier,
        `Wave ${w + 1} damageMultiplier must exceed Wave ${w}`
      );
      assert.ok(
        next.reward.scrap > cur.reward.scrap,
        `Wave ${w + 1} scrap reward (${next.reward.scrap}) must exceed Wave ${w} (${cur.reward.scrap})`
      );
    }
    const set1Wave1 = entitySysMod.getBorderTownRaidWaveSpec(1, 1);
    const set2Wave1 = entitySysMod.getBorderTownRaidWaveSpec(2, 1);
    const set1Wave5 = entitySysMod.getBorderTownRaidWaveSpec(1, 5);
    const set2Wave5 = entitySysMod.getBorderTownRaidWaveSpec(2, 5);
    assert.ok(set2Wave1.statMultiplier > set1Wave1.statMultiplier);
    assert.ok(set2Wave1.reward.scrap > set1Wave1.reward.scrap);
    assert.ok(set2Wave5.reward.setBonusScrap > set1Wave5.reward.setBonusScrap);
    assert.equal(set1Wave5.isBossWave, true);
    assert.ok(set1Wave5.spawns.some((s) => s.isBoss), 'Wave 5 must include a Raid Boss spawn');

    // Run a full Set 1 (Waves 1 -> 5) simulation with 15s intermissions & Campfire lockouts
    const state = createMinimalBorderTownState({
      salvageScrap: 0,
      flags: { border_town_raid_countdown_sec: 1 },
    });

    // Countdown hits 0 -> spawns Set 1, Wave 1
    entitySysMod.updateBorderTownRaidCycle(rooms, state, ctx, 1);
    assert.equal(state.flags.orc_raid_active, true);
    assert.equal(state.flags.border_town_raid_set, 1);
    assert.equal(state.flags.border_town_raid_wave, 1);
    assert.equal(state.flags.border_town_raid_phase, 'combat');
    assert.equal(
      state.enemies.filter((e) => e.faction === 'orc').length,
      set1Wave1.spawns.length
    );

    // Campfire rest must be blocked during active combat
    tutorialSys.startCampfireRestSequence(state, '4,0', false, 19 * 16 + 8, 14 * 16 + 8);
    assert.equal(state.restSequence, undefined, 'Campfire rest must be locked during active raid combat');

    // Clear Waves 1..4 with 15-second intermissions between each wave
    for (let wave = 1; wave <= 4; wave++) {
      const scrapBefore = state.salvageScrap;
      state.enemies = state.enemies.filter((e) => e.faction !== 'orc');
      entitySysMod.handleBorderTownRaidWaveCleared(rooms, state, ctx);

      assert.ok(
        state.salvageScrap > scrapBefore,
        `Clearing Wave ${wave} must immediately bank Scrap rewards`
      );
      assert.equal(state.flags.border_town_raid_phase, 'intermission');
      assert.equal(state.flags.border_town_raid_wave, wave + 1);
      assert.equal(
        state.flags.border_town_raid_intermission_sec,
        entitySysMod.BORDER_TOWN_WAVE_INTERMISSION_SEC
      );

      // Campfire rest must ALSO be blocked during the 15-second intermission break
      tutorialSys.startCampfireRestSequence(state, '4,0', false, 19 * 16 + 8, 14 * 16 + 8);
      assert.equal(
        state.restSequence,
        undefined,
        'Campfire rest must remain locked during 15-second wave intermissions'
      );

      // Tick 10s -> still in intermission with 5s left
      entitySysMod.updateBorderTownRaidCycle(rooms, state, ctx, 10);
      assert.equal(state.flags.border_town_raid_phase, 'intermission');
      assert.equal(state.flags.border_town_raid_intermission_sec, 5);
      assert.equal(state.enemies.filter((e) => e.faction === 'orc').length, 0);

      // Tick remaining 5s -> spawns next wave
      entitySysMod.updateBorderTownRaidCycle(rooms, state, ctx, 5);
      assert.equal(state.flags.border_town_raid_phase, 'combat');
      assert.equal(state.flags.border_town_raid_wave, wave + 1);
      assert.ok(state.enemies.filter((e) => e.faction === 'orc').length > 0);
    }

    // Wave 5 must feature a flagged Raid Boss entity
    const wave5Orcs = state.enemies.filter((e) => e.faction === 'orc');
    const wave5Boss = wave5Orcs.find((e) => e.isBoss);
    assert.ok(wave5Boss, 'Wave 5 must spawn an active Raid Boss entity with isBoss=true');
    assert.equal(wave5Boss.name, 'IRON TARKHAN VANGUARD');

    // Clear Wave 5 -> banks Wave 5 reward + Set-Clear Bonus and opens Continue / End Raid prompt
    const scrapBeforeWave5Clear = state.salvageScrap;
    state.enemies = state.enemies.filter((e) => e.faction !== 'orc');
    entitySysMod.handleBorderTownRaidWaveCleared(rooms, state, ctx);

    assert.equal(
      state.salvageScrap - scrapBeforeWave5Clear,
      set1Wave5.reward.scrap + set1Wave5.reward.setBonusScrap
    );
    assert.equal(state.flags.orc_raid_active, true, 'Raid stays active until pilot chooses Continue or End');
    assert.equal(state.flags.border_town_raid_phase, 'decision');
    assert.equal(state.contextMenu?.targetType, 'raid_decision');
    assert.equal(state.contextMenu?.options[0]?.id, 'raid_continue_next_set');
    assert.equal(state.contextMenu?.options[1]?.id, 'raid_end_victory');

    // Choose Continue (option 0) -> enters 15s intermission for Set 2, Wave 1
    tutorialSys.executeContextMenuOption(rooms, state, ctx, 0);
    assert.equal(state.contextMenu, null);
    assert.equal(state.flags.border_town_raid_set, 2);
    assert.equal(state.flags.border_town_raid_wave, 1);
    assert.equal(state.flags.border_town_raid_phase, 'intermission');
    assert.equal(state.flags.border_town_raid_intermission_sec, 15);

    // Tick 15s -> Set 2, Wave 1 spawns with escalated stats
    entitySysMod.updateBorderTownRaidCycle(rooms, state, ctx, 15);
    assert.equal(state.flags.border_town_raid_phase, 'combat');
    assert.equal(state.flags.border_town_raid_set, 2);
    assert.equal(state.flags.border_town_raid_wave, 1);
    const set2Raiders = state.enemies.filter((e) => e.faction === 'orc');
    assert.equal(set2Raiders.length, set2Wave1.spawns.length);

    // Verify choosing End Raid from a Set 2 Wave 5 prompt relights torches and ends raid cleanly
    entitySysMod.openBorderTownRaidDecisionModal(state, 2);
    tutorialSys.executeContextMenuOption(rooms, state, ctx, 1);
    assert.equal(state.flags.orc_raid_active, false);
    assert.equal(state.flags.border_town_raid_victory, true);
    assert.equal(state.flags.border_town_raid_countdown_sec, townTorchMod.BORDER_TOWN_RAID_INTERVAL_SEC);
    assert.equal(townTorchMod.isTownTorchLit(state), true);
  });

  it('aborts an active raid cleanly on pilot defeat while keeping earned loot and relighting Town Torches', () => {
    const grid = marketMod.room40BorderTownMarket.grid;
    const rooms = { '4,0': grid };
    const ctx = { say() {} };
    const state = createMinimalBorderTownState({
      salvageScrap: 20,
      flags: { border_town_raid_countdown_sec: 1 },
    });

    // Start raid & clear Wave 1 so pilot has banked Wave 1 loot
    entitySysMod.updateBorderTownRaidCycle(rooms, state, ctx, 1);
    state.enemies = state.enemies.filter((e) => e.faction !== 'orc');
    entitySysMod.handleBorderTownRaidWaveCleared(rooms, state, ctx);
    const earnedScrapAfterWave1 = state.salvageScrap;
    assert.ok(earnedScrapAfterWave1 > 20, 'Pilot should have banked Wave 1 Scrap');
    const flaskSlot = state.inventorySlots.find((s) => s.itemId === 'demantoid_flask');
    assert.ok(flaskSlot && flaskSlot.count >= 1, 'Pilot should have banked Wave 1 supply flask');

    // Advance into Wave 2 combat so raiders are active and torches are extinguished
    entitySysMod.updateBorderTownRaidCycle(rooms, state, ctx, 15);
    assert.equal(townTorchMod.isTownTorchLit(state), false);
    assert.ok(state.enemies.filter((e) => e.faction === 'orc').length > 0);

    // Pilot falls during Wave 2 -> raid aborts cleanly, keeps earned loot, clears raiders, relights torches
    const aborted = entitySysMod.abortBorderTownRaidOnDefeat(state);
    assert.equal(aborted, true);
    assert.equal(state.flags.orc_raid_active, false);
    assert.equal(state.flags.border_town_raid_phase, undefined);
    assert.equal(state.enemies.filter((e) => e.faction === 'orc').length, 0);
    assert.equal(state.salvageScrap, earnedScrapAfterWave1, 'All already-earned Scrap must be preserved');
    assert.ok(
      state.inventorySlots.find((s) => s.itemId === 'demantoid_flask')?.count >= 1,
      'All already-earned wave flasks must be preserved'
    );
    assert.equal(state.flags.border_town_raid_countdown_sec, townTorchMod.BORDER_TOWN_RAID_INTERVAL_SEC);
    assert.equal(townTorchMod.isTownTorchLit(state), true, 'Border Town amber Town Torches must relight on raid end');
  });

  it('unlocks manual 5s-warning raid triggers on guards/quartermaster and stops auto-raids once manual raids are unlocked', () => {
    const grid = marketMod.room40BorderTownMarket.grid;
    const rooms = { '4,0': grid };
    const notices = [];
    const ctx = {
      say(msg) {
        notices.push(msg);
      },
    };

    const makeWatchNpc = (roleId, name, x, y) => ({
      id: 900 + Math.floor(Math.random() * 90),
      type: 'town_npc',
      name,
      x,
      y,
      z: 0,
      vz: 0,
      faction: 'npc',
      npcDisposition: 'calm',
      npcRoleId: roleId,
      npcAiClass: 'militant_guard',
      isLoyalist: true,
      provokedByPlayer: false,
      frame: { integrity: 100, maxIntegrity: 100, state: 'Operational' },
      armor: { durability: 50, maxDurability: 50 },
      shields: { capacity: 25, maxCapacity: 25 },
      dir: 'down',
      speed: 20,
      damage: 8,
      damageType: 'kinetic',
      stun: 0,
      hurt: 0,
      t: 0,
      state: 'idle',
      stateTimer: 0,
      attackCd: 0,
    });

    // 1. Before any raid victory (and with Mire Chieftain Gorgath alive): manual trigger is locked
    const preVictoryState = createMinimalBorderTownState({
      x: 200,
      y: 200,
      flags: {},
      enemies: [makeWatchNpc('npc_garrick', 'Quartermaster Garrick (Militant Guard)', 208, 200)],
    });
    assert.equal(entitySysMod.canTriggerManualBorderTownRaid(preVictoryState), false);
    assert.equal(townTorchMod.isBorderTownAutoRaidDisabled(preVictoryState), false);
    assert.equal(entitySysMod.triggerManualBorderTownRaid(preVictoryState, ctx), false);
    tutorialSys.executeWorldInteraction(rooms, preVictoryState, ctx);
    assert.ok(
      !preVictoryState.contextMenu?.options?.some((o) => o.id === 'trigger_border_town_raid'),
      'Guards must not offer manual raid trigger before first raid victory or Gorgath defeat'
    );

    // 2. After one successful raid: auto-raids stop immediately (even with Gorgath alive) while guards offer manual trigger
    const postVictoryIdleState = createMinimalBorderTownState({
      x: 200,
      y: 200,
      flags: {
        border_town_raid_victory: true,
        border_town_raid_countdown_sec: 10, // low stale countdown must not fire
      },
      enemies: [makeWatchNpc('npc_garrick', 'Quartermaster Garrick (Militant Guard)', 208, 200)],
    });
    assert.equal(townTorchMod.isBorderTownAutoRaidDisabled(postVictoryIdleState), true);
    assert.equal(townTorchMod.isTownTorchLit(postVictoryIdleState), true);
    entitySysMod.updateBorderTownRaidCycle(rooms, postVictoryIdleState, ctx, 300);
    assert.equal(
      Boolean(postVictoryIdleState.flags.orc_raid_active),
      false,
      'Auto-raids must not trigger once manual raids are unlocked by a raid victory'
    );
    assert.equal(townTorchMod.isTownTorchLit(postVictoryIdleState), true);

    for (const [roleId, label] of [
      ['npc_garrick', 'Quartermaster Garrick (Militant Guard)'],
      ['npc_guard', 'Border Town Guard (Militant)'],
      ['npc_hale', 'Wounded Scout Hale (Militant Guard)'],
    ]) {
      const watchState = createMinimalBorderTownState({
        x: 200,
        y: 200,
        flags: { border_town_raid_victory: true },
        enemies: [makeWatchNpc(roleId, label, 208, 200)],
      });
      tutorialSys.executeWorldInteraction(rooms, watchState, ctx);
      const raidOptIdx = watchState.contextMenu?.options?.findIndex(
        (o) => o.id === 'trigger_border_town_raid'
      );
      assert.ok(
        raidOptIdx !== undefined && raidOptIdx >= 0,
        `Expected ${roleId} to offer Start Orc Raid option after first raid victory`
      );

      // Selecting the manual trigger immediately snuffs torches for a 5-second warning, then starts Wave 1
      tutorialSys.executeContextMenuOption(rooms, watchState, ctx, raidOptIdx);
      assert.equal(watchState.flags.border_town_raid_manual_pending, true);
      assert.equal(
        watchState.flags.border_town_raid_countdown_sec,
        townTorchMod.BORDER_TOWN_MANUAL_RAID_WARNING_SEC
      );
      assert.equal(townTorchMod.isTownTorchLit(watchState), false, 'Town torches must snuff out immediately on manual trigger');
      assert.equal(Boolean(watchState.flags.orc_raid_active), false);

      // After 3 seconds: still in 5s manual lead-in with 2s left
      entitySysMod.updateBorderTownRaidCycle(rooms, watchState, ctx, 3);
      assert.equal(watchState.flags.border_town_raid_manual_pending, true);
      assert.equal(watchState.flags.border_town_raid_countdown_sec, 2);
      assert.equal(Boolean(watchState.flags.orc_raid_active), false);

      // After final 2 seconds: Set 1, Wave 1 launches
      entitySysMod.updateBorderTownRaidCycle(rooms, watchState, ctx, 2);
      assert.equal(watchState.flags.border_town_raid_manual_pending, false);
      assert.equal(watchState.flags.orc_raid_active, true);
      assert.equal(watchState.flags.border_town_raid_set, 1);
      assert.equal(watchState.flags.border_town_raid_wave, 1);
      assert.ok(watchState.enemies.filter((e) => e.faction === 'orc').length >= 4);
    }

    // 3. Once Mire Chieftain Gorgath (bog_relic_boss_3) is defeated: auto-raids stop permanently, torches stay lit
    const postGorgathState = createMinimalBorderTownState({
      x: 200,
      y: 200,
      flags: {
        bog_relic_boss_3: true,
        border_town_raid_countdown_sec: 15, // even a low stale auto countdown must not fire
      },
      enemies: [makeWatchNpc('npc_garrick', 'Quartermaster Garrick (Militant Guard)', 208, 200)],
    });
    assert.equal(townTorchMod.isBorderTownAutoRaidDisabled(postGorgathState), true);
    assert.equal(townTorchMod.isTownTorchLit(postGorgathState), true);

    entitySysMod.updateBorderTownRaidCycle(rooms, postGorgathState, ctx, 300);
    assert.equal(Boolean(postGorgathState.flags.orc_raid_active), false, 'Auto-raids must not trigger after Gorgath is defeated');
    assert.equal(townTorchMod.isTownTorchLit(postGorgathState), true, 'Town torches must stay warmly lit when auto-raids are stopped');

    // 4. Even after Gorgath is defeated, guards can still manually trigger raids with the 5-second torch-snuff warning
    assert.equal(entitySysMod.canTriggerManualBorderTownRaid(postGorgathState), true);
    tutorialSys.executeWorldInteraction(rooms, postGorgathState, ctx);
    const manualIdx = postGorgathState.contextMenu?.options?.findIndex(
      (o) => o.id === 'trigger_border_town_raid'
    );
    assert.ok(manualIdx !== undefined && manualIdx >= 0, 'Manual raid trigger must remain available after Gorgath is defeated');
    tutorialSys.executeContextMenuOption(rooms, postGorgathState, ctx, manualIdx);
    assert.equal(postGorgathState.flags.border_town_raid_manual_pending, true);
    assert.equal(townTorchMod.isTownTorchLit(postGorgathState), false);

    entitySysMod.updateBorderTownRaidCycle(rooms, postGorgathState, ctx, 5);
    assert.equal(postGorgathState.flags.orc_raid_active, true);
    assert.equal(postGorgathState.flags.border_town_raid_manual_pending, false);

    // Concluding the manual raid returns Border Town to peaceful auto-raid-disabled state with lit torches
    entitySysMod.concludeBorderTownRaidVictory(postGorgathState, ctx);
    assert.equal(postGorgathState.flags.orc_raid_active, false);
    assert.equal(townTorchMod.isTownTorchLit(postGorgathState), true);
    entitySysMod.updateBorderTownRaidCycle(rooms, postGorgathState, ctx, 300);
    assert.equal(postGorgathState.flags.orc_raid_active, false);
  });

  it('prioritizes the player first, guards second, open-street civilians last, ignores sheltered vendors, and locks onto the player on hit or proximity', () => {
    const grid = marketMod.room40BorderTownMarket.grid;
    const rooms = { '4,0': grid };

    const makeEntity = (id, overrides = {}) => ({
      id,
      type: 'town_npc',
      name: 'NPC',
      x: 200,
      y: 224,
      z: 0,
      vz: 0,
      vx: 0,
      vy: 0,
      faction: 'npc',
      npcDisposition: 'calm',
      npcRoleId: 'npc_civilian',
      npcAiClass: 'civilian_non_combat',
      isLoyalist: false,
      provokedByPlayer: false,
      frame: { integrity: 100, maxIntegrity: 100, state: 'Operational' },
      armor: { durability: 50, maxDurability: 50 },
      shields: { capacity: 25, maxCapacity: 25 },
      dir: 'down',
      speed: 21,
      damage: 18,
      damageType: 'Impact',
      stun: 0,
      hurt: 0,
      recentDamageTimer: 0,
      t: 0,
      state: 'idle',
      stateTimer: 0,
      attackCd: 0,
      ...overrides,
    });

    const orc = makeEntity(1, {
      type: 'orc_warrior',
      name: 'Orc Warrior',
      faction: 'orc',
      x: 200,
      y: 224,
    });
    const forgeVendor = makeEntity(2, {
      npcRoleId: 'cyclopse_vendor_custom',
      name: 'Cyclopean Custom Outfitter',
      x: 210,
      y: 224,
    });
    const shopkeeper = makeEntity(3, {
      npcRoleId: 'npc_oswin',
      name: 'Master Oswin',
      x: 212,
      y: 224,
    });
    const openCivilian = makeEntity(4, {
      npcRoleId: 'npc_civilian',
      name: 'Border Town Civilian',
      x: 224,
      y: 224,
    });
    const guard = makeEntity(5, {
      npcRoleId: 'npc_guard',
      npcAiClass: 'militant_guard',
      name: 'Border Town Guard',
      x: 340,
      y: 224,
    });

    // 1. Player alive & distant while sheltered vendors + open civilian stand right next to the Orc:
    //    Orc MUST target the Player, never chasing sheltered vendors or random civilians!
    const state = createMinimalBorderTownState({
      x: 460,
      y: 224,
      flags: { orc_raid_active: true },
      enemies: [orc, forgeVendor, shopkeeper, openCivilian, guard],
    });
    let target = enemyHelpersMod.resolveOrcRaidTarget(rooms, state, orc, 0.1);
    assert.equal(target.isNpc, false, 'Orc must prioritize the alive player over sheltered vendors and open civilians');

    // 2. Intercepting Militant Guard within 56px while Player is far away (260px) and Orc wasn't hit by Player:
    guard.x = 224;
    guard.y = 224;
    orc.raidPlayerAggroTimer = 0;
    target = enemyHelpersMod.resolveOrcRaidTarget(rooms, state, orc, 0.1);
    assert.equal(target.isNpc, true, 'Orc engages a Militant Guard intercepting at close range when player is far away');
    assert.equal(target.npcEntity?.npcRoleId, 'npc_guard');

    // 3. Player strikes the Orc (recentDamageTimer > 0) even from 260px away while the Guard is right beside it:
    //    Orc MUST immediately lock onto the Player!
    orc.recentDamageTimer = 2.5;
    target = enemyHelpersMod.resolveOrcRaidTarget(rooms, state, orc, 0.1);
    assert.equal(target.isNpc, false, 'Striking an Orc must immediately lock it onto the player');
    assert.ok((orc.raidPlayerAggroTimer || 0) >= 5.5);

    // 4. Player steps within combat proximity (<= 128px) even without striking and with Guard right next to Orc:
    orc.recentDamageTimer = 0;
    orc.raidPlayerAggroTimer = 0;
    state.x = 300; // 100px away from Orc at x=200
    target = enemyHelpersMod.resolveOrcRaidTarget(rooms, state, orc, 0.1);
    assert.equal(target.isNpc, false, 'Stepping into combat proximity must immediately lock the Orc onto the player');

    // 5. Fallback priority if Player is down (integrity === 0): Guard first, open civilian second, sheltered vendors NEVER
    state.frame.integrity = 0;
    orc.raidPlayerAggroTimer = 0;
    target = enemyHelpersMod.resolveOrcRaidTarget(rooms, state, orc, 0.1);
    assert.equal(target.npcEntity?.npcRoleId, 'npc_guard', 'With player down, Militant Guard is prioritized second');

    guard.frame.integrity = 0;
    target = enemyHelpersMod.resolveOrcRaidTarget(rooms, state, orc, 0.1);
    assert.equal(target.npcEntity?.npcRoleId, 'npc_civilian', 'With player and guards down, open-street civilian is targeted last');

    openCivilian.frame.integrity = 0;
    target = enemyHelpersMod.resolveOrcRaidTarget(rooms, state, orc, 0.1);
    assert.equal(target.isNpc, false, 'Sheltered Forge specialists and indoor shopkeepers must NEVER be targeted');
  });

  it('navigates Orc raiders and defending Militant Guards cleanly around Border Town building walls via corner-safe BFS pathfinding', () => {
    const grid = marketMod.room40BorderTownMarket.grid;
    const rooms = { '4,0': grid };

    // Place Orc Warrior on the west side of the Dwarf Forge stone wall (tile 6,5 -> px 104,88)
    // and Player inside the Open-Front Dwarf Forge (tile 12,5 -> px 200,88).
    // Col 8 rows 2..7 is a solid '#' wall, so direct movement is completely blocked!
    const orcWarrior = {
      id: 101,
      type: 'orc_warrior',
      name: 'Orc Warrior',
      x: 6 * 16 + 8,
      y: 5 * 16 + 8,
      z: 0,
      vz: 0,
      vx: 0,
      vy: 0,
      faction: 'orc',
      frame: { integrity: 95, maxIntegrity: 95, state: 'Operational' },
      armor: { type: 'Hardened', threshold: 9, rating: 4, durability: 75, maxDurability: 75 },
      shields: { type: 'physical', capacity: 60, maxCapacity: 60 },
      dir: 'right',
      speed: 24,
      damage: 28,
      damageType: 'Impact',
      stun: 0,
      hurt: 0,
      recentDamageTimer: 0,
      t: 0,
      state: 'idle',
      stateTimer: 0,
      attackCd: 0,
    };

    const state = createMinimalBorderTownState({
      x: 12 * 16 + 8,
      y: 5 * 16 + 8,
      flags: { orc_raid_active: true },
      enemies: [orcWarrior],
    });

    assert.equal(
      enemyHelpersMod.hasClearGroundRay(rooms, state, orcWarrior.x, orcWarrior.y, state.x, state.y),
      false,
      'Dwarf Forge stone wall must block direct ray between west road and forge interior'
    );

    const startDist = Math.hypot(state.x - orcWarrior.x, state.y - orcWarrior.y);
    let minDist = startDist;
    for (let step = 0; step < 260; step++) {
      orcWarriorMod.orcWarriorEnemy.update(rooms, state, orcWarrior, 0.1);
      const d = Math.hypot(state.x - orcWarrior.x, state.y - orcWarrior.y);
      if (d < minDist) minDist = d;
    }

    assert.ok(
      minDist <= 42,
      `Expected Orc Warrior to path around the Dwarf Forge wall into combat range (<= 42px), got closest distance ${minDist.toFixed(1)}px at (${orcWarrior.x.toFixed(1)}, ${orcWarrior.y.toFixed(1)})`
    );

    // Also verify Orc Scout navigates around the solid wall of Old Aldous's Archive Hall
    // (Orc Scout at tile 24,5 west of Archive wall -> Player inside Archive at tile 31,5)
    const orcScout = {
      ...orcWarrior,
      id: 102,
      type: 'orc_scout',
      name: 'Orc Scout',
      x: 24 * 16 + 8,
      y: 5 * 16 + 8,
      speed: 27,
      cachedPathWaypoints: undefined,
      cachedPathTargetKey: undefined,
      cachedPathTimer: 0,
    };
    const scoutState = createMinimalBorderTownState({
      x: 31 * 16 + 8,
      y: 5 * 16 + 8,
      flags: { orc_raid_active: true },
      enemies: [orcScout],
    });
    assert.equal(
      enemyHelpersMod.hasClearGroundRay(rooms, scoutState, orcScout.x, orcScout.y, scoutState.x, scoutState.y),
      false,
      'Archive Hall wall must block direct ray between road and interior'
    );

    let scoutGainedClearShot = false;
    for (let step = 0; step < 240; step++) {
      orcScoutMod.orcScoutEnemy.update(rooms, scoutState, orcScout, 0.1);
      if (
        enemyHelpersMod.hasClearGroundRay(rooms, scoutState, orcScout.x, orcScout.y, scoutState.x, scoutState.y)
      ) {
        scoutGainedClearShot = true;
        break;
      }
    }
    assert.equal(
      scoutGainedClearShot,
      true,
      `Expected Orc Scout to round the Archive Hall doorway into clear sightline of the player (ended at ${orcScout.x.toFixed(1)}, ${orcScout.y.toFixed(1)})`
    );

    // Also verify Militant Town Guard uses grid pathfinding around the Forge wall to intercept an Orc
    const trappedOrc = {
      ...orcWarrior,
      id: 103,
      x: 12 * 16 + 8,
      y: 5 * 16 + 8,
    };
    const guard = {
      id: 104,
      type: 'town_npc',
      name: 'Border Town Guard (Militant)',
      x: 6 * 16 + 8,
      y: 5 * 16 + 8,
      z: 0,
      vz: 0,
      vx: 0,
      vy: 0,
      faction: 'npc',
      npcDisposition: 'calm',
      npcRoleId: 'npc_guard',
      npcAiClass: 'militant_guard',
      isLoyalist: true,
      provokedByPlayer: false,
      frame: { integrity: 65, maxIntegrity: 65, state: 'Operational' },
      armor: { durability: 35, maxDurability: 35 },
      shields: { capacity: 25, maxCapacity: 25 },
      dir: 'right',
      speed: 22,
      damage: 18,
      damageType: 'Impact',
      stun: 0,
      hurt: 0,
      t: 0,
      state: 'idle',
      stateTimer: 0,
      attackCd: 0,
    };
    const guardState = createMinimalBorderTownState({
      x: 320,
      y: 260,
      flags: { orc_raid_active: true },
      enemies: [trappedOrc, guard],
    });
    let guardMinDist = Math.hypot(trappedOrc.x - guard.x, trappedOrc.y - guard.y);
    for (let step = 0; step < 260; step++) {
      townNpcMod.townNpcEntity.update(rooms, guardState, guard, 0.1);
      const d = Math.hypot(trappedOrc.x - guard.x, trappedOrc.y - guard.y);
      if (d < guardMinDist) guardMinDist = d;
    }
    assert.ok(
      guardMinDist <= 24,
      `Expected Militant Guard to path around the Forge wall to intercept the Orc (<= 24px), got ${guardMinDist.toFixed(1)}px`
    );
  });

  it('auto-prunes stale Border Town (4,0) and non-L lantern pins on save load while preserving valid Wayfarer Lanterns', () => {
    const rooms = { '4,0': marketMod.room40BorderTownMarket.grid };

    // 1. Border Town 'T' torch coords must never validate or record as Wayfarer Lantern pins
    assert.equal(
      dungeonProgressMod.isValidWayfarerLanternTile('4,0', '4,0', 17, 2, rooms),
      false,
      'Border Town torch (T) at (17,2) must not validate as a Wayfarer Lantern'
    );
    assert.equal(
      dungeonProgressMod.isValidWayfarerLanternTile('5,0', '5,0', 3, 5),
      true,
      'Cathedral Main Floor (5,0) Wayfarer Lantern (L) at (3,5) must validate'
    );
    assert.equal(
      dungeonProgressMod.isValidWayfarerLanternTile('4,2', '4,2', 3, 5),
      true,
      'Cathedral Graveyard (4,2) Wayfarer Lantern (L) at (3,5) must validate'
    );

    const vestCoords = dungeonProgressMod.getBogMiniDungeonVestibuleLanternCoords();
    assert.equal(
      vestCoords.length,
      3,
      'Expected 3 Bog Mini-Dungeon exterior vestibule lanterns (East Ravine lantern lives inside bog_orc_p2 Stone Mire)'
    );
    assert.equal(
      vestCoords.some((v) => v.entryRoomCoord === 'bog_orc_d1'),
      false,
      'Orc Ravine vestibule duplicate lantern must be removed in favor of Stone Mire (bog_orc_p2)'
    );
    const firstVest = vestCoords[0];
    assert.equal(
      dungeonProgressMod.isValidWayfarerLanternTile(
        '-3,-1',
        firstVest.entryRoomCoord,
        firstVest.lanternGx,
        firstVest.lanternGy
      ),
      true,
      'Exterior Bog Mini-Dungeon vestibule Wayfarer Lantern must validate'
    );

    // 2. Simulate a legacy save containing stale Border Town 4,0 pins + valid Cathedral/vestibule pins
    const saveState = createMinimalBorderTownState({
      litLanternPins: {
        '4,0:L:17,2': {
          room: '4,0',
          effectiveRoom: '4,0',
          tx: 17,
          ty: 2,
          label: 'Wayfarer Lantern · Border Town Plaza & Open-Front Dwarf Forge',
        },
        '5,0:L:3,5': {
          room: '5,0',
          effectiveRoom: '5,0',
          tx: 3,
          ty: 5,
          label: 'Wayfarer Lantern · Cathedral Main Floor',
        },
        [`-3,-1:L:${firstVest.lanternGx},${firstVest.lanternGy}`]: {
          room: '-3,-1',
          effectiveRoom: firstVest.entryRoomCoord,
          tx: firstVest.lanternGx,
          ty: firstVest.lanternGy,
          label: 'Wayfarer Lantern · Sunken Reliquary Entry',
        },
      },
      litChunkLanterns: {
        '4,0:L:17,2': true,
        '4,0:L:22,2': true,
        '5,0:L:3,5': true,
        [`-3,-1:L:${firstVest.lanternGx},${firstVest.lanternGy}`]: true,
      },
    });

    // Guard against pinning a Border Town torch directly
    dungeonProgressMod.recordLitLanternPin(saveState, '4,0', '4,0', 22, 2, rooms);
    assert.equal(saveState.litLanternPins['4,0:L:22,2'], undefined);

    // Reject & prune stale Border Town pin on attempted campfire-to-lantern warp
    const warpedToStale = worldTransitionsMod.travelToLitLanternFromCampfire(
      rooms,
      saveState,
      '4,0:L:17,2'
    );
    assert.equal(warpedToStale, false);
    assert.equal(saveState.litLanternPins['4,0:L:17,2'], undefined);

    // Save with stale Border Town entries restored, then reload via loadOrionGame to confirm auto-pruning
    saveState.litLanternPins['4,0:L:17,2'] = {
      room: '4,0',
      effectiveRoom: '4,0',
      tx: 17,
      ty: 2,
      label: 'Wayfarer Lantern · Border Town Plaza & Open-Front Dwarf Forge',
    };
    playerSys.saveOrionGame(saveState);

    const reloaded = playerSys.createInitialOrionState();
    const loadedOk = playerSys.loadOrionGame(reloaded);
    assert.equal(loadedOk, true);
    assert.equal(reloaded.litLanternPins['4,0:L:17,2'], undefined, 'Stale Border Town pin must be auto-pruned on load');
    assert.equal(reloaded.litLanternPins['4,0:L:22,2'], undefined, 'Legacy Border Town chunk lantern must not hydrate into a pin');
    assert.equal(reloaded.litChunkLanterns['4,0:L:17,2'], undefined, 'Stale Border Town litChunkLanterns key must be pruned');
    assert.equal(reloaded.litChunkLanterns['4,0:L:22,2'], undefined, 'Stale Border Town litChunkLanterns key must be pruned');
    assert.ok(reloaded.litLanternPins['5,0:L:3,5'], 'Valid Cathedral Wayfarer Lantern pin must survive load');
    assert.ok(
      reloaded.litLanternPins[`-3,-1:L:${firstVest.lanternGx},${firstVest.lanternGy}`],
      'Valid Bog Mini-Dungeon exterior vestibule Wayfarer Lantern pin must survive load'
    );
  });
});
