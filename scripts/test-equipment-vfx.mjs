/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';

async function loadModules() {
  const server = await createServer({
    logLevel: 'silent',
    server: { middlewareMode: true },
  });
  try {
    const equipmentVfx = await server.ssrLoadModule(
      '/src/cartridges/orion/systems/render/equipmentVfxRenderer.ts'
    );
    return { server, equipmentVfx };
  } catch (err) {
    await server.close();
    throw err;
  }
}

function makeState(overrides = {}) {
  return {
    x: 80,
    y: 72,
    z: 0,
    dir: 'S',
    t: 0,
    isBoosterDashing: false,
    isContinuousBoosting: false,
    boosterDirX: 1,
    boosterDirY: 0,
    isHoldingBlock: false,
    blockHoldTimer: 0.5,
    isChargingBow: false,
    bowChargeTimer: 0,
    bowMaxChargeSec: 0.8,
    darkMatterConcealmentTimer: 0,
    skillActiveTimers: {},
    equippedWeapons: [],
    activeWeaponIndex: 0,
    equipmentSlots: { installedMods: {} },
    gates: { loadPenalty: { loadBracket: 'medium' } },
    shields: { mode: 'none', type: 'none', capacity: 0, maxCapacity: 0 },
    ...overrides,
  };
}

test('Equipment & Booster VFX resolvers differentiate load tiers, mobility mods, shields, bows, and VFX styles', async (t) => {
  const { server, equipmentVfx } = await loadModules();
  t.after(async () => {
    await server.close();
  });

  const {
    resolveBoosterModSignature,
    resolveBoosterVfxProfile,
    resolveBowVisualClass,
    resolveEquipmentLightPops,
    resolveEquipmentLoadTier,
    resolveShieldVfxProfile,
    resolveShieldVisualClass,
  } = equipmentVfx;

  await t.test('resolveEquipmentLoadTier maps load brackets into light, medium, and heavy', () => {
    assert.equal(resolveEquipmentLoadTier(makeState({ gates: { loadPenalty: { loadBracket: 'light' } } })), 'light');
    assert.equal(resolveEquipmentLoadTier(makeState({ gates: { loadPenalty: { loadBracket: 'medium' } } })), 'medium');
    assert.equal(resolveEquipmentLoadTier(makeState({ gates: { loadPenalty: { loadBracket: 'heavy' } } })), 'heavy');
    assert.equal(resolveEquipmentLoadTier(makeState({ gates: { loadPenalty: { loadBracket: 'overloaded' } } })), 'heavy');
    assert.equal(resolveEquipmentLoadTier(makeState({ gates: undefined })), 'medium');
  });

  await t.test('booster exhaust scales from light minimal to medium clean to heavy industrial', () => {
    const light = resolveBoosterVfxProfile(
      makeState({ isBoosterDashing: true, gates: { loadPenalty: { loadBracket: 'light' } } }),
      'classic'
    );
    const medium = resolveBoosterVfxProfile(
      makeState({ isBoosterDashing: true, gates: { loadPenalty: { loadBracket: 'medium' } } }),
      'classic'
    );
    const heavy = resolveBoosterVfxProfile(
      makeState({ isBoosterDashing: true, gates: { loadPenalty: { loadBracket: 'heavy' } } }),
      'classic'
    );

    assert.ok(light.plumeLengthPx < medium.plumeLengthPx);
    assert.ok(medium.plumeLengthPx < heavy.plumeLengthPx);
    assert.equal(light.smokeCount, 0);
    assert.equal(light.twinNozzle, false);
    assert.ok(heavy.smokeCount >= 3);
    assert.ok(heavy.sparkCount >= 3);
    assert.equal(heavy.twinNozzle, true);
  });

  await t.test('all 5 installed mobility mods produce distinct visual signatures', () => {
    const mods = [
      'mod_phase_thruster',
      'mod_inertial_gyro_telemetry',
      'mod_mobility_crafted_carnelian_rig',
      'mod_mobility_looted_pnsy_roughrider',
      'mod_mobility_looted_vx_slipstream',
    ];
    const sigs = new Set(mods.map((id) => resolveBoosterModSignature(id)));
    assert.equal(sigs.size, 5);

    const phase = resolveBoosterVfxProfile(
      makeState({ equipmentSlots: { installedMods: { mobility: 'mod_phase_thruster' } } }),
      'tactical'
    );
    const gyro = resolveBoosterVfxProfile(
      makeState({ equipmentSlots: { installedMods: { mobility: 'mod_inertial_gyro_telemetry' } } }),
      'tactical'
    );
    const hauler = resolveBoosterVfxProfile(
      makeState({ equipmentSlots: { installedMods: { mobility: 'mod_mobility_crafted_carnelian_rig' } } }),
      'retro_modern'
    );
    const rough = resolveBoosterVfxProfile(
      makeState({ equipmentSlots: { installedMods: { mobility: 'mod_mobility_looted_pnsy_roughrider' } } }),
      'retro_modern'
    );
    const slip = resolveBoosterVfxProfile(
      makeState({ equipmentSlots: { installedMods: { mobility: 'mod_mobility_looted_vx_slipstream' } } }),
      'tactical'
    );

    assert.equal(phase.hasEchoStreaks, true);
    assert.equal(gyro.hasGyroTicks, true);
    assert.equal(gyro.twinNozzle, true);
    assert.ok(hauler.smokeCount >= 3 && hauler.sparkCount >= 3);
    assert.ok(rough.smokeCount >= 2);
    assert.equal(slip.hasSlipstreamRibbon, true);
    assert.equal(slip.smokeCount, 0);
  });

  await t.test('stealth damps booster glow and retro_modern uses warm industrial palette', () => {
    const stealthDark = resolveBoosterVfxProfile(
      makeState({
        isContinuousBoosting: true,
        darkMatterConcealmentTimer: 2.0,
        gates: { loadPenalty: { loadBracket: 'heavy' } },
      }),
      'classic'
    );
    assert.ok(stealthDark.lightRadius <= 10);
    assert.equal(stealthDark.midColor, '#a855f7');

    const retro = resolveBoosterVfxProfile(makeState({ isBoosterDashing: true }), 'retro_modern');
    const tactical = resolveBoosterVfxProfile(makeState({ isBoosterDashing: true }), 'tactical');
    assert.equal(retro.coreColor, '#fff7d6');
    assert.equal(retro.midColor, '#f97316');
    assert.ok(tactical.lightRadius <= 14);
  });

  await t.test('shield visual classes differentiate buckler, heater, tower, and energy barriers', () => {
    assert.equal(resolveShieldVisualClass({ weaponId: 'shield_01_buckler' }), 'buckler');
    assert.equal(resolveShieldVisualClass({ weaponId: 'shield_02_heater' }), 'heater');
    assert.equal(resolveShieldVisualClass({ weaponId: 'shield_03_tower' }), 'tower');
    assert.equal(resolveShieldVisualClass({ isEnergyShield: true }), 'energy');

    const buckler = resolveShieldVfxProfile({ visualClass: 'buckler' });
    const heater = resolveShieldVfxProfile({ visualClass: 'heater' });
    const tower = resolveShieldVfxProfile({ visualClass: 'tower' });
    const energyBroken = resolveShieldVfxProfile({ visualClass: 'energy', isOverloaded: true });

    assert.ok(buckler.arcHalfAngle < heater.arcHalfAngle);
    assert.ok(heater.arcHalfAngle < tower.arcHalfAngle);
    assert.equal(tower.hasRivets, true);
    assert.equal(tower.segments, 3);
    assert.equal(energyBroken.segments, 4);
    assert.equal(energyBroken.primaryColor, '#ef4444');
  });

  await t.test('resolveBowVisualClass maps shortbow, longbow, and heavy bow archetypes', () => {
    assert.equal(resolveBowVisualClass('recurve_bow'), 'shortbow');
    assert.equal(resolveBowVisualClass('iron_longbow'), 'longbow');
    assert.equal(resolveBowVisualClass('siege_arbalest'), 'heavy_bow');
  });

  await t.test('resolveEquipmentLightPops emits booster, perfect block, and full-draw bow glows', () => {
    const idle = resolveEquipmentLightPops(makeState(), 'tactical');
    assert.equal(idle.length, 0);

    const active = resolveEquipmentLightPops(
      makeState({
        isBoosterDashing: true,
        isHoldingBlock: true,
        blockHoldTimer: 0.05,
        isChargingBow: true,
        bowChargeTimer: 0.78,
        bowMaxChargeSec: 0.8,
      }),
      'retro_modern'
    );
    assert.equal(active.length, 3);
    for (const pop of active) {
      assert.ok(pop.radius > 0 && pop.intensity > 0);
    }
  });
});
