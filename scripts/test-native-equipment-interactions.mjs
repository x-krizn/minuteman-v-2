/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { createServer } from 'vite';

let viteServer;
let prog;
let weapons;
let combat;

before(async () => {
  viteServer = await createServer({
    logLevel: 'error',
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
  });
  prog = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/database/progression/index.ts'
  );
  weapons = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/database/equipment/weapons/index.ts'
  );
  combat = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/systems/combat/skillExecution.ts'
  );
});

after(async () => {
  if (viteServer) {
    await viteServer.close();
  }
});

/**
 * Builds a Level 1, 0-Feat test pilot state with customizable hardpoint slots (`slot1`, `slot2`, `slot3`),
 * `mainGrip`, and `auxActive` state. Verifies zero Feat gates across all Native Equipment Interactions.
 */
function createLoadoutState({
  slot1,
  slot2 = null,
  slot3 = null,
  mainGrip = '1h',
  auxActive = false,
}) {
  const eq = prog.createInitialEquipmentSlots('Warrior');
  eq.slot1 = slot1;
  eq.slot2 = slot2;
  eq.slot3 = slot3;
  eq.mainGrip = mainGrip;
  eq.auxActive = auxActive;
  const state = {
    pilotName: 'NATIVE_LINK_PILOT',
    traitLine: 'Warrior',
    room: '0,0',
    bypassProgressionGates: false,
    level: 1,
    equippedFeats: [],
    equippedWeapons: [slot1, slot2, slot3].filter(Boolean),
    activeWeaponIndex: 0,
    installedMods: { melee: null, ranged: null, mobility: null },
    equipmentSlots: eq,
    inventorySlots: [],
    actionCooldowns: {},
    skillActiveTimers: {},
    skillInternalAmmo: {},
    flags: {},
  };
  for (const id of [slot1, slot2, slot3].filter(Boolean)) {
    prog.unlockEquipmentItem(state, id);
  }
  return state;
}

describe('Project Orion v2.1.6 Native Equipment Interactions', () => {
  it('allows universal Launcher mounting in slot1, slot2, and slot3 while keeping Class II Energy Shields slot3-only', () => {
    const state = createLoadoutState({ slot1: 'long_sword' });

    for (const launcherId of [
      'carrier_01_bandolier',
      'carrier_02_quiver',
      'carrier_06_rack',
      'ln1200_avalanche',
      'lg950_tomahawk',
    ]) {
      assert.equal(weapons.canEquipWeaponInSlot(launcherId, 'slot1', state).allowed, true);
      assert.equal(weapons.canEquipWeaponInSlot(launcherId, 'slot2', state).allowed, true);
      assert.equal(weapons.canEquipWeaponInSlot(launcherId, 'slot3', state).allowed, true);
    }

    for (const energyShieldId of [
      'shield_06_corona',
      'shield_07_mote',
      'shield_08_disc',
      'shield_09_rhom',
      'cl150_ward_mote',
    ]) {
      assert.equal(weapons.canEquipWeaponInSlot(energyShieldId, 'slot1', state).allowed, false);
      assert.equal(weapons.canEquipWeaponInSlot(energyShieldId, 'slot2', state).allowed, false);
      assert.equal(weapons.canEquipWeaponInSlot(energyShieldId, 'slot3', state).allowed, true);
    }
  });

  it('Scenario 1 (One-to-Many Broadcast): slot3 Bandolier benefits both slot1 Bolt Caster and slot2 Pulse Caster', () => {
    const state = createLoadoutState({
      slot1: 'caster_01_bolt',
      slot2: 'caster_04_pulse',
      slot3: 'carrier_01_bandolier',
      mainGrip: '1h',
    });

    const resolved = prog.resolveNativeEquipmentInteractions(state);
    assert.equal(resolved.slot1.active, true);
    assert.equal(resolved.slot1.providerSlot, 'slot3');
    assert.equal(resolved.slot1.providerLabel, 'BANDOLIER');
    assert.equal(resolved.slot1.payload.reloadTimeMult, 0.9);
    assert.equal(resolved.slot1.payload.action3BonusCharges, 1);

    assert.equal(resolved.slot2.active, true);
    assert.equal(resolved.slot2.providerSlot, 'slot3');
    assert.equal(resolved.slot2.providerLabel, 'BANDOLIER');
    assert.equal(resolved.slot2.payload.reloadTimeMult, 0.9);
    assert.equal(resolved.slot2.payload.action3BonusCharges, 1);
  });

  it('Scenarios 2 & 3 (Competing Carriers): slot1 Bow switches between slot2 Quiver and slot3 Yebira via auxActive', () => {
    const stateA = createLoadoutState({
      slot1: 'bow_07_long',
      slot2: 'carrier_02_quiver',
      slot3: 'carrier_03_yebira',
      mainGrip: '2h',
      auxActive: false,
    });
    const resA = prog.resolveNativeEquipmentInteractions(stateA);
    assert.equal(resA.deployedSlots.slot2, true, 'slot2 Launcher never hip-holsters under 2H Bow');
    assert.equal(resA.slot1.active, true);
    assert.equal(resA.slot1.providerSlot, 'slot2');
    assert.equal(resA.slot1.providerLabel, 'QUIVER');
    assert.equal(resA.slot1.suppressedProviderSlot, 'slot3');
    assert.equal(resA.slot1.payload.action3BonusCharges, 1);
    assert.equal(resA.slot1.payload.bowDrawTimeMult, 1.0);

    const stateB = createLoadoutState({
      slot1: 'bow_07_long',
      slot2: 'carrier_02_quiver',
      slot3: 'carrier_03_yebira',
      mainGrip: '2h',
      auxActive: true,
    });
    const resB = prog.resolveNativeEquipmentInteractions(stateB);
    assert.equal(resB.slot1.active, true);
    assert.equal(resB.slot1.providerSlot, 'slot3');
    assert.equal(resB.slot1.providerLabel, 'YEBIRA');
    assert.equal(resB.slot1.suppressedProviderSlot, 'slot2');
    assert.equal(resB.slot1.payload.bowDrawTimeMult, 0.9);
    assert.equal(resB.slot1.payload.action3CooldownMult, 0.92);
    assert.equal(resB.slot1.payload.action3BonusCharges, 0);
  });

  it('Scenario 4 (Non-Competing Retention): slot1 Bow retains slot2 Quiver even when auxActive selects non-matching slot3 Bandolier', () => {
    const state = createLoadoutState({
      slot1: 'bow_07_long',
      slot2: 'carrier_02_quiver',
      slot3: 'carrier_01_bandolier',
      mainGrip: '2h',
      auxActive: true,
    });

    const resolved = prog.resolveNativeEquipmentInteractions(state);
    assert.equal(resolved.slot1.active, true);
    assert.equal(resolved.slot1.providerSlot, 'slot2');
    assert.equal(resolved.slot1.providerLabel, 'QUIVER');
    assert.equal(resolved.slot1.suppressedProviderSlot, null);
  });

  it('Scenario 5 (Independent Side-Hand Benefit): slot2 Bolt Caster gains slot3 Bandolier while slot1 Katana has no match', () => {
    const state = createLoadoutState({
      slot1: 'curved_02_katana',
      slot2: 'caster_01_bolt',
      slot3: 'carrier_01_bandolier',
      mainGrip: '1h',
    });

    const resolved = prog.resolveNativeEquipmentInteractions(state);
    assert.equal(resolved.slot1.active, false);
    assert.equal(resolved.slot2.active, true);
    assert.equal(resolved.slot2.providerSlot, 'slot3');
    assert.equal(resolved.slot2.providerLabel, 'BANDOLIER');
    assert.equal(resolved.slot2.payload.reloadTimeMult, 0.9);
  });

  it('Scenario 6 (Primary-Slot Launcher): slot1 Rack stays dorsal and grants +1 Ordnance charge to deployed slot2 Blast Caster', () => {
    const state = createLoadoutState({
      slot1: 'carrier_06_rack',
      slot2: 'caster_06_blast',
      slot3: null,
      mainGrip: '1h',
    });

    assert.equal(prog.getEffectiveMainGrip(state), '1h');
    const resolved = prog.resolveNativeEquipmentInteractions(state);
    assert.equal(resolved.deployedSlots.slot1, true);
    assert.equal(resolved.deployedSlots.slot2, true);
    assert.equal(resolved.slot2.active, true);
    assert.equal(resolved.slot2.providerSlot, 'slot1');
    assert.equal(resolved.slot2.providerLabel, 'RACK');
    assert.equal(resolved.slot2.payload.action5BonusCharges, 1);

    const skills = combat.getResolvedCombatSkills(state);
    assert.equal(skills.skill5?.sourceConsumerSlot, 'slot2');
    assert.equal((skills.skill5?.internalCharges ?? 0) >= 2, true);
  });

  it('Scenario 7 (2H Hip-Holster Suspension): slot2 Bolt Caster suspends Bandolier link when slot1 Zweihander is 2H and restores in 1H', () => {
    const state2H = createLoadoutState({
      slot1: 'straight_07_zweihander',
      slot2: 'caster_01_bolt',
      slot3: 'carrier_01_bandolier',
      mainGrip: '2h',
    });
    const res2H = prog.resolveNativeEquipmentInteractions(state2H);
    assert.equal(res2H.deployedSlots.slot2, false);
    assert.equal(res2H.slot2.active, false);
    assert.equal(res2H.slot2.suspendedByHolster, true);

    const state1H = createLoadoutState({
      slot1: 'straight_05_bastard',
      slot2: 'caster_01_bolt',
      slot3: 'carrier_01_bandolier',
      mainGrip: '1h',
    });
    const res1H = prog.resolveNativeEquipmentInteractions(state1H);
    assert.equal(res1H.deployedSlots.slot2, true);
    assert.equal(res1H.slot2.active, true);
    assert.equal(res1H.slot2.suspendedByHolster, false);
    assert.equal(res1H.slot2.providerSlot, 'slot3');
  });

  it('covers all 11 canonical provider families including Legendary Aegis and Magitech equivalents', () => {
    const cases = [
      // Section 5.1 Carrier & Launcher Links
      ['bow_04_recurve', 'carrier_02_quiver', null, 'QUIVER'],
      ['m300_cantabrian_recurve', 'm10_bodkin_quiver', null, 'QUIVER'],
      ['bow_09_great', null, 'carrier_03_yebira', 'YEBIRA'],
      ['spear_03_javelin', null, 'carrier_05_sheaf', 'SHEAF'],
      ['bow_07_long', null, 'carrier_05_sheaf', 'SHEAF'],
      ['n55_gladius', null, 'n20_rotary_bandolier', 'BANDOLIER'],
      ['caster_02_beam', null, 'carrier_04_battery', 'BATTERY'],
      ['caster_08_meteoric', null, 'ln1200_avalanche', 'RACK'],
      ['hafted_06_tomahawk', null, 'carrier_09_pangao', 'PANGAO'],
      ['straight_02_spatha', null, 'n12_plumbata_pod', 'PLUMBATA'],
      ['hafted_01_cudgel', null, 'carrier_08_kaad', 'KAAD'],
      // Section 5.2 Companion Weapon & Physical Shield Links (including Legendary Aegis)
      ['s8_ghost_katana', 's4_whisper_wakizashi', null, 'WAKIZASHI'],
      ['straight_04_arming', 'straight_01_cinquedea', null, 'CINQUEDEA'],
      ['spear_01_short', 'shield_01_buckler', null, 'BUCKLER'],
      ['straight_02_spatha', 'ti400_aegis_scutum', null, 'SCUTUM'],
      ['hafted_02_mace', 'leg_aegis', null, 'AEGIS'],
    ];

    for (const [slot1, slot2, slot3, expectedProvider] of cases) {
      const state = createLoadoutState({ slot1, slot2, slot3, mainGrip: '1h' });
      const res = prog.resolveNativeEquipmentInteractions(state);
      assert.equal(
        res.slot1.active,
        true,
        `Expected active native link for slot1=${slot1} with slot2=${slot2}, slot3=${slot3}`
      );
      assert.equal(res.slot1.providerLabel, expectedProvider);
      if (expectedProvider === 'BUCKLER' || expectedProvider === 'SCUTUM' || expectedProvider === 'AEGIS') {
        assert.equal(res.slot1.payload.guardRecoveryMult, 0.9);
        assert.equal(res.slot1.payload.action4CooldownMult, 0.9);
      }
    }
  });

  it('applies +1 skill charges via getResolvedCombatSkills without overriding Action 4 block/parry or exceeding Rule P-08 0.70x floor', () => {
    const state = createLoadoutState({
      slot1: 'spear_03_javelin',
      slot2: 'shield_01_buckler',
      slot3: 'carrier_05_sheaf',
      mainGrip: '1h',
    });

    const skills = combat.getResolvedCombatSkills(state);
    assert.equal(skills.skill3?.sourceConsumerSlot, 'slot1');
    assert.equal((skills.skill3?.internalCharges ?? 0) >= 2, true);
    assert.equal(skills.skill4?.isBlock, true, 'Native interactions never override Action 4 block/parry');

    const nativeCd = prog.getNativeSkillCooldownMultiplier(state, 'slot1', 3);
    assert.equal(nativeCd, 0.9);
    // Rule P-08 global tempo floor clamp prevents stacking below 0.70x
    assert.equal(weapons.clampTempoMultiplier(0.72 * nativeCd), 0.7);
  });
});
