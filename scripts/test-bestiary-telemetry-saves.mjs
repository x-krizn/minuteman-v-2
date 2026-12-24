/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { createServer } from 'vite';

let viteServer;
let enemiesDb;
let playerSys;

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

before(async () => {
  installMemoryLocalStorage();
  viteServer = await createServer({
    logLevel: 'error',
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
  });
  enemiesDb = await viteServer.ssrLoadModule('/src/cartridges/orion/database/enemies/index.ts');
  playerSys = await viteServer.ssrLoadModule('/src/cartridges/orion/systems/playerSystem.ts');
});

after(async () => {
  if (viteServer) {
    await viteServer.close();
  }
});

describe('Project Orion Bestiary Variant Catalog', () => {
  it('lists every base archetype plus all named variants with unique canonical IDs', () => {
    const baseCount = Object.keys(enemiesDb.ENEMY_REGISTRY).length;
    const variantCount = enemiesDb.BESTIARY_VARIANT_SPECS.length;
    const catalog = enemiesDb.getBestiaryCatalog();

    assert.equal(baseCount, 15);
    assert.equal(variantCount, 47);
    assert.equal(catalog.length, baseCount + variantCount);

    const uniqueIds = new Set(catalog.map((e) => e.id));
    assert.equal(uniqueIds.size, catalog.length);

    for (const entry of catalog) {
      assert.ok(enemiesDb.ENEMY_REGISTRY[entry.baseType], `Missing parent archetype ${entry.baseType}`);
      assert.ok(entry.name.length > 0);
      assert.ok(entry.habitat.length > 0);
    }
  });

  it('normalizes dynamic depth, floor, brood, and loyalist enemy names to canonical variant IDs', () => {
    assert.equal(
      enemiesDb.resolveEnemyBestiaryId({ type: 'bog_wurm', name: 'Bog Wurm' }),
      'bog_wurm'
    );
    assert.equal(
      enemiesDb.resolveEnemyBestiaryId({ type: 'bog_wurm', name: 'Fog-Touched Bog Wurm' }),
      'bog_wurm__fog_touched'
    );
    assert.equal(
      enemiesDb.resolveEnemyBestiaryId({
        type: 'bog_wurm_queen',
        name: 'Bog Wurm Matriarch (Depth 4 Boss)',
      }),
      'bog_wurm_queen__matriarch_fog_boss'
    );
    assert.equal(
      enemiesDb.resolveEnemyBestiaryId({
        type: 'camelot_knight',
        name: 'B3F Floor Warden (Depth 2)',
      }),
      'camelot_knight__floor_warden'
    );
    assert.equal(
      enemiesDb.resolveEnemyBestiaryId({
        type: 'camelot_knight',
        name: 'B4F Key-Warden Guardian (Depth 3)',
      }),
      'camelot_knight__b4f_key_warden'
    );
    assert.equal(
      enemiesDb.resolveEnemyBestiaryId({
        type: 'camelot_knight',
        name: 'Abyssal Core Sovereign (Depth 5)',
      }),
      'camelot_knight__abyssal_core_sovereign'
    );
    assert.equal(
      enemiesDb.resolveEnemyBestiaryId({
        type: 'bog_crawler',
        name: 'Queen Broodling',
      }),
      'bog_crawler__queen_broodling'
    );
    assert.equal(
      enemiesDb.resolveEnemyBestiaryId({
        type: 'town_npc',
        name: 'Quartermaster Garrick (Hostile Loyalist)',
      }),
      'town_npc__hostile_loyalist'
    );
  });
});

describe('Project Orion Service Record Telemetry (Playtime, Kills, Deaths)', () => {
  it('accumulates continuous loaded playtime and pauses on title screen', () => {
    const state = playerSys.createInitialOrionState('Warrior', 'Pilot Clock');
    state.atTitleMenu = false;
    playerSys.resetPilotPlaytimeClock(state, 1_000_000);

    playerSys.flushPilotPlaytime(state, 1_065_000);
    assert.equal(Math.floor(state.pilotStats.playtimeSeconds), 65);
    assert.equal(playerSys.formatPilotPlaytime(state.pilotStats.playtimeSeconds), '00:01:05');

    // Title screen pauses tracking cleanly
    state.atTitleMenu = true;
    playerSys.flushPilotPlaytime(state, 1_200_000);
    assert.equal(Math.floor(state.pilotStats.playtimeSeconds), 65);

    // Resuming starts a fresh anchor without adding title screen idle time
    state.atTitleMenu = false;
    playerSys.flushPilotPlaytime(state, 1_200_000);
    playerSys.flushPilotPlaytime(state, 1_210_000);
    assert.equal(Math.floor(state.pilotStats.playtimeSeconds), 75);
  });

  it('tracks deaths and normalizes legacy saves missing pilotStats', () => {
    const state = playerSys.createInitialOrionState('Scout', 'Pilot Legacy');
    playerSys.recordPlayerDeathInPilotStats(state);
    playerSys.recordPlayerDeathInPilotStats(state);
    assert.equal(state.pilotStats.totalDeaths, 2);

    const normalized = playerSys.normalizePilotStats(undefined);
    assert.deepEqual(normalized, {
      playtimeSeconds: 0,
      totalKills: 0,
      totalDeaths: 0,
      enemyKills: {},
    });
  });
});

describe('Project Orion Save Timestamps & Import Conflict Resolution', () => {
  it('embeds matching timestamps on save and resolves identical, overwrite, and create-new imports', () => {
    installMemoryLocalStorage();

    const state = playerSys.createInitialOrionState('Warrior', 'Pilot Vane');
    state.atTitleMenu = false;
    state.level = 7;
    state.pilotStats = {
      playtimeSeconds: 420,
      totalKills: 19,
      totalDeaths: 3,
      enemyKills: { bog_crawler: 12, bog_wurm__fog_touched: 7 },
    };
    assert.equal(playerSys.saveOrionGame(state), true);

    const rosterAfterSave = playerSys.loadPilotRoster();
    assert.equal(rosterAfterSave.length, 1);
    const savedEntry = rosterAfterSave[0];
    const parsedSaved = JSON.parse(savedEntry.savedDataJson);

    assert.equal(parsedSaved.savedAt, savedEntry.updatedAt);
    assert.equal(savedEntry.playtimeSeconds, 420);
    assert.equal(savedEntry.totalKills, 19);
    assert.equal(savedEntry.totalDeaths, 3);
    assert.notEqual(playerSys.formatSaveTimestamp(savedEntry.updatedAt), 'No timestamp');

    // 1. Same name + identical timestamp -> silently overwrites without conflict
    const identicalRes = playerSys.importOrionPilotSaveJson(savedEntry.savedDataJson, null, false);
    assert.equal(identicalRes.ok, true);
    assert.equal(identicalRes.overwroteIdentical, true);
    assert.equal(identicalRes.conflict, undefined);
    assert.equal(playerSys.loadPilotRoster().length, 1);

    // 2. Same name + different timestamp -> triggers conflict without mutating roster
    const modifiedPayload = {
      ...parsedSaved,
      level: 11,
      savedAt: parsedSaved.savedAt + 60_000,
    };
    const conflictRes = playerSys.importOrionPilotSaveJson(
      JSON.stringify(modifiedPayload),
      null,
      false
    );
    assert.equal(conflictRes.ok, false);
    assert.ok(conflictRes.conflict);
    assert.equal(conflictRes.conflict.existingEntry.pilotName, 'Pilot Vane');
    assert.equal(conflictRes.conflict.incoming.level, 11);
    assert.equal(playerSys.loadPilotRoster()[0].level, 7);

    // 3. Create-new rejects blank or duplicate pilot name
    const emptyNameRes = playerSys.importOrionPilotSaveJson(
      JSON.stringify(modifiedPayload),
      null,
      false,
      { mode: 'create_new', newPilotName: '   ' }
    );
    assert.equal(emptyNameRes.ok, false);
    assert.ok(emptyNameRes.error);

    const dupNameRes = playerSys.importOrionPilotSaveJson(
      JSON.stringify(modifiedPayload),
      null,
      false,
      { mode: 'create_new', newPilotName: 'pilot vane' }
    );
    assert.equal(dupNameRes.ok, false);
    assert.ok(dupNameRes.error);

    // 4. Create-new with unique name adds a second save and preserves the original
    const createNewRes = playerSys.importOrionPilotSaveJson(
      JSON.stringify(modifiedPayload),
      null,
      false,
      { mode: 'create_new', newPilotName: 'Pilot Vane II' }
    );
    assert.equal(createNewRes.ok, true);
    assert.equal(createNewRes.entry.pilotName, 'Pilot Vane II');
    assert.notEqual(createNewRes.entry.pilotId, savedEntry.pilotId);
    assert.equal(playerSys.loadPilotRoster().length, 2);

    // 5. Overwrite replaces the conflicting entry in place
    const overwritePayload = {
      ...parsedSaved,
      level: 14,
      savedAt: parsedSaved.savedAt + 120_000,
    };
    const overwriteRes = playerSys.importOrionPilotSaveJson(
      JSON.stringify(overwritePayload),
      null,
      false,
      { mode: 'overwrite' }
    );
    assert.equal(overwriteRes.ok, true);
    assert.equal(overwriteRes.entry.pilotId, savedEntry.pilotId);
    assert.equal(overwriteRes.entry.level, 14);
    assert.equal(playerSys.loadPilotRoster().length, 2);

    // 6. Legacy save without savedAt sharing an existing name also prompts conflict
    const legacyNoTimestamp = { ...parsedSaved };
    delete legacyNoTimestamp.savedAt;
    const legacyConflictRes = playerSys.importOrionPilotSaveJson(
      JSON.stringify(legacyNoTimestamp),
      null,
      false
    );
    assert.equal(legacyConflictRes.ok, false);
    assert.ok(legacyConflictRes.conflict);
    assert.equal(legacyConflictRes.conflict.incoming.savedAt, null);
  });
});
