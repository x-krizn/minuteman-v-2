/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { createServer } from 'vite';

let viteServer;
let prog;

before(async () => {
  viteServer = await createServer({
    logLevel: 'error',
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
  });
  prog = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/database/progression/index.ts'
  );
});

after(async () => {
  if (viteServer) {
    await viteServer.close();
  }
});

function createNonCheatForgeState() {
  const eq = prog.createInitialEquipmentSlots('Warrior');
  const state = {
    pilotName: 'TEST_PILOT',
    traitLine: 'Warrior',
    room: '4,0',
    bypassProgressionGates: false,
    salvageScrap: 300,
    level: 1,
    equippedFeats: [],
    equippedWeapons: ['long_sword', 'gladius_boltcaster'],
    installedMods: { melee: null, ranged: null, mobility: null },
    equipmentSlots: eq,
    inventorySlots: [
      { itemId: 'charoite', count: 5 },
      { itemId: 'titanite', count: 5 },
      { itemId: 'spinel', count: 5 },
      { itemId: 'carnelian', count: 5 },
      { itemId: 'hematite', count: 5 },
      { itemId: 'kyanite', count: 5 },
      { itemId: 'demantoid', count: 5 },
      { itemId: 'moonstone', count: 5 },
      { itemId: 'rubellite', count: 5 },
    ],
    flags: { foundFirstCampfire: true },
  };
  prog.unlockEquipmentItem(state, 'long_sword');
  prog.unlockEquipmentItem(state, 'n55_gladius');
  prog.unlockEquipmentItem(state, 'short_spear');
  state.equipmentSlots.slot1 = 'long_sword';
  state.equipmentSlots.slot2 = 'gladius_boltcaster';
  return state;
}

describe('Master Crafter Forge & In-Place Weapon Customization', () => {
  it('modifies weapons in place without creating duplicate composite weapon IDs', () => {
    const state = createNonCheatForgeState();
    const initialCount = prog.getOwnedWeaponCount(state, 'long_sword');
    const initialUnlockedLen = state.equipmentSlots.unlockedEquipment.length;

    const resultId = prog.installBespokeWeaponComponent(
      state,
      'long_sword',
      0,
      'wmod_straight_hollow_fuller'
    );

    assert.equal(resultId, 'long_sword');
    assert.equal(prog.getOwnedWeaponCount(state, 'long_sword'), initialCount);
    assert.equal(
      state.equipmentSlots.unlockedEquipment.length,
      initialUnlockedLen
    );
    assert.equal(
      state.equipmentSlots.unlockedEquipment.some((id) => id.includes('::')),
      false
    );
    assert.equal(state.equipmentSlots.slot1, 'long_sword');

    const profile = prog.resolveWeaponModificationProfile(state, 'long_sword');
    assert.equal(profile.populatedSlotCount, 1);
    assert.equal(profile.semanticDisplayName, 'Custom Camelot Longsword');
    assert.equal(
      prog.getEquipmentDisplayName('long_sword', state),
      'Custom Camelot Longsword'
    );

    const socketedId = prog.socketGemIntoWeaponComponent(
      state,
      'long_sword',
      0,
      0,
      'spinel'
    );
    assert.equal(socketedId, 'long_sword');
    assert.equal(
      state.equipmentSlots.unlockedEquipment.some((id) => id.includes('::')),
      false
    );
    assert.equal(
      prog.getWeaponInstanceSlotRecords(state, 'long_sword')[0]?.socketedGems[0],
      'spinel'
    );
  });

  it('forges crafted components to inventory, mounts for free from stock, and returns stripped/replaced components to inventory', () => {
    const state = createNonCheatForgeState();
    const scrapBefore = state.salvageScrap;
    const charoiteBefore = prog.getInventoryGemCount(state, 'charoite');

    const forged = prog.craftWeaponComponentToInventory(
      state,
      'wmod_straight_hollow_fuller'
    );
    assert.equal(forged, true);
    assert.equal(
      prog.getOwnedCraftedComponentCount(state, 'wmod_straight_hollow_fuller'),
      1
    );
    assert.equal(state.salvageScrap, scrapBefore - 22);
    assert.equal(prog.getInventoryGemCount(state, 'charoite'), charoiteBefore - 1);

    const scrapAfterForge = state.salvageScrap;
    const charoiteAfterForge = prog.getInventoryGemCount(state, 'charoite');
    const mountedId = prog.installBespokeWeaponComponent(
      state,
      'long_sword',
      0,
      'wmod_straight_hollow_fuller',
      undefined,
      { useInventoryOnly: true }
    );
    assert.equal(mountedId, 'long_sword');
    assert.equal(state.salvageScrap, scrapAfterForge);
    assert.equal(prog.getInventoryGemCount(state, 'charoite'), charoiteAfterForge);
    assert.equal(
      prog.getOwnedCraftedComponentCount(state, 'wmod_straight_hollow_fuller'),
      0
    );

    prog.socketGemIntoWeaponComponent(state, 'long_sword', 0, 0, 'spinel');
    const spinelAfterSocket = prog.getInventoryGemCount(state, 'spinel');

    const strippedId = prog.removeBespokeWeaponComponent(state, 'long_sword', 0);
    assert.equal(strippedId, 'long_sword');
    assert.equal(
      prog.getOwnedCraftedComponentCount(state, 'wmod_straight_hollow_fuller'),
      1
    );
    assert.equal(
      prog.getInventoryGemCount(state, 'spinel'),
      spinelAfterSocket + 1
    );
    assert.equal(
      prog.getEquipmentDisplayName('long_sword', state),
      'Camelot Longsword'
    );

    prog.installBespokeWeaponComponent(
      state,
      'short_spear',
      0,
      'wmod_spear_narrow_bodkin'
    );
    assert.equal(
      prog.getOwnedCraftedComponentCount(state, 'wmod_spear_narrow_bodkin'),
      0
    );
    prog.installBespokeWeaponComponent(
      state,
      'short_spear',
      0,
      'wmod_spear_blunt_coronal',
      undefined,
      { autoReplaceConflictingDomain: true }
    );
    assert.equal(
      prog.getOwnedCraftedComponentCount(state, 'wmod_spear_narrow_bodkin'),
      1
    );
  });

  it('allows modifying non-primary inventory weapons without touching slot1', () => {
    const state = createNonCheatForgeState();
    const res = prog.installBespokeWeaponComponent(
      state,
      'short_spear',
      1,
      'wmod_spear_fluted_ashwood'
    );
    assert.equal(res, 'short_spear');
    assert.equal(state.equipmentSlots.slot1, 'long_sword');
    assert.equal(
      prog.resolveWeaponModificationProfile(state, 'long_sword')
        .populatedSlotCount,
      0
    );
    assert.equal(
      prog.resolveWeaponModificationProfile(state, 'short_spear')
        .populatedSlotCount,
      1
    );
    assert.equal(
      prog.getEquipmentDisplayName('short_spear', state),
      'Custom Camelot Short Spear'
    );
  });

  it('migrates legacy composite weapon instance IDs onto canonical base IDs cleanly', () => {
    const state = createNonCheatForgeState();
    const legacyId = 'long_sword::spinel';
    state.equipmentSlots.slot1 = legacyId;
    state.equippedWeapons = [legacyId];
    state.equipmentSlots.unlockedEquipment =
      state.equipmentSlots.unlockedEquipment.filter((u) => u !== 'long_sword');
    state.equipmentSlots.unlockedEquipment.push(legacyId);
    state.equipmentSlots.ownedWeaponCounts[legacyId] = 1;
    delete state.equipmentSlots.ownedWeaponCounts['long_sword'];
    state.equipmentSlots.installedWeaponComponentSlots = {
      [legacyId]: {
        0: { partId: 'wmod_straight_hollow_fuller', socketedGems: ['spinel'] },
      },
    };

    const migrated = prog.migrateLegacyCompositeWeaponInstances(state);
    assert.equal(migrated, 1);
    assert.equal(state.equipmentSlots.slot1, 'long_sword');
    assert.equal(state.equippedWeapons[0], 'long_sword');
    assert.equal(
      state.equipmentSlots.unlockedEquipment.includes('long_sword'),
      true
    );
    assert.equal(
      state.equipmentSlots.unlockedEquipment.some((u) => u.includes('::')),
      false
    );
    const records = prog.getWeaponInstanceSlotRecords(state, 'long_sword');
    assert.equal(records[0]?.partId, 'wmod_straight_hollow_fuller');
    assert.equal(records[0]?.socketedGems[0], 'spinel');
  });

  it('synthesizes Action Mods to inventory or directly mounted and supports unequipping', () => {
    const state = createNonCheatForgeState();
    const targetMod = prog.ACTION_MODIFICATION_CATALOG.find(
      (m) => m.origin !== 'looted' && m.targetCategory === 'melee'
    );
    assert.ok(targetMod, 'Expected a craftable melee Action Mod');

    const okSynth = prog.generateEquipmentModWithGems(
      state,
      targetMod.id,
      undefined,
      { bypassCampfireGate: true, autoEquip: false }
    );
    assert.equal(okSynth, true);
    assert.equal(
      state.equipmentSlots.unlockedMods.includes(targetMod.id),
      true
    );
    assert.notEqual(
      state.equipmentSlots.installedMods?.melee,
      targetMod.id
    );

    const okEquip = prog.equipActionModification(state, targetMod.id);
    assert.equal(okEquip, true);
    assert.equal(state.equipmentSlots.installedMods?.melee, targetMod.id);

    const okUnequip = prog.unequipActionModification(state, 'melee');
    assert.equal(okUnequip, true);
    assert.equal(state.equipmentSlots.installedMods?.melee, undefined);
    assert.equal(
      state.equipmentSlots.unlockedMods.includes(targetMod.id),
      true
    );

    const mobMod = prog.ACTION_MODIFICATION_CATALOG.find(
      (m) => m.origin !== 'looted' && m.targetCategory === 'mobility'
    );
    assert.ok(mobMod, 'Expected a craftable mobility Action Mod');
    const okSynthMount = prog.generateEquipmentModWithGems(
      state,
      mobMod.id,
      undefined,
      { bypassCampfireGate: true, autoEquip: true }
    );
    assert.equal(okSynthMount, true);
    assert.equal(state.equipmentSlots.installedMods?.mobility, mobMod.id);
  });

  it('shares canonical in-place modifications across legacy weapon ID alias gladius_boltcaster and n55_gladius', () => {
    const state = createNonCheatForgeState();
    assert.equal(state.equipmentSlots.slot2, 'gladius_boltcaster');

    const res = prog.installBespokeWeaponComponent(
      state,
      'n55_gladius',
      1,
      'wmod_caster_cyclic_capacitor'
    );
    assert.equal(res, 'n55_gladius');

    const aliasRecords = prog.getWeaponInstanceSlotRecords(
      state,
      'gladius_boltcaster'
    );
    assert.equal(aliasRecords[1]?.partId, 'wmod_caster_cyclic_capacitor');
    assert.equal(
      prog.getEquipmentDisplayName('gladius_boltcaster', state),
      'N-55 Gladius Custom'
    );
    assert.equal(
      prog.getEquipmentDisplayName('n55_gladius', state),
      'N-55 Gladius Custom'
    );
  });
});
