/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { createServer } from 'vite';

let viteServer;
let weapons;
let compCatalog;
let energyLogic;
let damageSys;
let vendorSys;
let formatters;

before(async () => {
  viteServer = await createServer({
    logLevel: 'error',
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
  });
  weapons = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/database/equipment/weapons/index.ts'
  );
  compCatalog = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/database/progression/weaponComponentCatalog.ts'
  );
  energyLogic = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/systems/combat/energyShieldLogic.ts'
  );
  damageSys = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/systems/combat/damageSystem.ts'
  );
  vendorSys = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/systems/vendorEconomySystem.ts'
  );
  formatters = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/systems/combat/weaponDisplayFormatters.ts'
  );
});

after(async () => {
  if (viteServer) {
    await viteServer.close();
  }
});

describe('Class II Energy Shield Redux (v2.2.5)', () => {
  it('matches approved absorption ratios and Break Cooldowns across all 7 Class II shields', () => {
    const cases = [
      ['shield_07_mote', 0.95, 2.5],
      ['cl150_ward_mote', 0.95, 2.5],
      ['shield_08_disc', 0.85, 2.0],
      ['vx10_eclipse_disc', 0.85, 2.0],
      ['shield_06_corona', 0.72, 3.0],
      ['ti350_radiant_corona', 0.72, 3.0],
      ['shield_09_rhom', 0.62, 4.0],
    ];
    for (const [id, expectedRatio, expectedCd] of cases) {
      const w = weapons.getWeaponDefinition(id);
      assert.ok(w, `Missing weapon definition for ${id}`);
      assert.equal(w.shieldClass, 'advanced_energy', `${id} must stay Class II`);
      assert.equal(w.baseEnergyShieldPool, undefined, `${id} must retire baseEnergyShieldPool`);
      assert.equal(w.passiveShieldBonus, undefined, `${id} must clear passiveShieldBonus`);
      assert.equal(w.shieldAbsorptionRatio, expectedRatio, `${id} ratio mismatch`);
      assert.equal(w.shieldBreakCooldownSec, expectedCd, `${id} break cooldown mismatch`);
      assert.match(
        formatters.formatWeaponDamageLine(id),
        new RegExp(`Shield: ${expectedRatio.toFixed(2)}× Ratio \\(CD ${expectedCd.toFixed(1)}s\\)`)
      );
    }
  });

  it('carries exact Class II Redux modifiers on all 4 wmod_eshield_* components', () => {
    const coil = compCatalog.BESPOKE_WEAPON_COMPONENT_BY_ID.wmod_eshield_capacitance_coil;
    assert.equal(coil.statModifiers.shieldAbsorptionRatioDelta, -0.08);
    assert.equal(coil.statModifiers.breakCooldownSecDelta, 1);
    assert.equal(coil.statModifiers.weightDelta, 2);

    const baffle = compCatalog.BESPOKE_WEAPON_COMPONENT_BY_ID.wmod_eshield_cryo_baffle;
    assert.equal(baffle.statModifiers.absorbedHitHeatMultDelta, -0.3);
    assert.equal(baffle.statModifiers.shieldAbsorptionRatioDelta, 0.06);

    const flash = compCatalog.BESPOKE_WEAPON_COMPONENT_BY_ID.wmod_eshield_flash_capacitor;
    assert.equal(flash.statModifiers.rebootEnergyRatioDelta, 0.1);
    assert.equal(flash.statModifiers.breakCooldownMultDelta, -0.15);
    assert.equal(flash.statModifiers.weightDelta, 2);

    const prism = compCatalog.BESPOKE_WEAPON_COMPONENT_BY_ID.wmod_eshield_aether_prism;
    assert.equal(prism.statModifiers.breakShockwaveDamage, 18);
    assert.equal(prism.statModifiers.breakShockwaveRadiusPx, 36);
    assert.equal(prism.statModifiers.shieldAbsorptionRatioDelta, 0.05);
    assert.equal(prism.statModifiers.weightDelta, 2);
  });

  it('clamps absorption ratios to [0.35, 1.50] and applies Break Cooldown modifiers', () => {
    assert.equal(
      energyLogic.computeShieldAbsorptionRatio(0.62, -0.9),
      energyLogic.MIN_SHIELD_ABSORPTION_RATIO
    );
    assert.equal(
      energyLogic.computeShieldAbsorptionRatio(0.95, 0.9),
      energyLogic.MAX_SHIELD_ABSORPTION_RATIO
    );
    assert.equal(energyLogic.computeShieldAbsorptionRatio(0.85, -0.08), 0.77);
    assert.equal(energyLogic.resolveEnergyShieldBreakCooldownSec(2.0, 1.0, 1.0), 3.0);
    assert.equal(energyLogic.resolveEnergyShieldBreakCooldownSec(4.0, 0, 0.85), 3.4);
  });

  it('drains stored Reactor Energy directly and enters Break Cooldown on 0E with no standby wait', () => {
    let energy = 100;
    let tripped = 0;
    let broke = 0;
    const shields = {
      type: 'energy',
      mode: 'advanced_energy',
      capacity: 100,
      maxCapacity: 100,
      overloaded: false,
      overloadTimer: 0,
      rechargeDelay: 0,
      energyPhase: 'active',
      absorptionRatio: 0.85,
      cooldownDuration: 2.0,
      breakCooldownBaseSec: 2.0,
      rebootEnergyRatio: 0.25,
    };
    const armor = { type: 'Reactive', durability: 40, maxDurability: 40, rating: 4, threshold: 4 };
    const frame = { integrity: 100, maxIntegrity: 100, state: 'Operational' };
    const energyBus = {
      get energy() {
        return energy;
      },
      maxEnergy: 100,
      drainEnergy: (amt) => {
        energy = Math.max(0, energy - amt);
        return { depleted: energy <= 0 };
      },
      onZeroEnergyBreak: () => {
        tripped += 1;
      },
    };

    // Hit 1: 40 dmg * 0.85 = 34 E drained -> 66 E left, 0 frame damage
    const res1 = damageSys.applyDamageToLayers(shields, armor, frame, 40, 'Pulse', undefined, {
      energyBus,
      onEnergyShieldBreak: () => {
        broke += 1;
      },
    });
    assert.equal(res1.absorbedByShield, 40);
    assert.equal(res1.frameDamage, 0);
    assert.equal(energy, 66);
    assert.equal(tripped, 0);
    assert.equal(broke, 0);

    // Hit 2: 100 dmg * 0.85 = 85 E >= 66 E -> 0E power trip + Break CD 2.0s
    const res2 = damageSys.applyDamageToLayers(shields, armor, frame, 100, 'Pulse', undefined, {
      energyBus,
      onEnergyShieldBreak: () => {
        broke += 1;
      },
    });
    assert.equal(energy, 0);
    assert.equal(tripped, 1);
    assert.equal(broke, 1);
    assert.equal(shields.overloaded, true);
    assert.equal(shields.energyPhase, 'cooldown');
    assert.equal(shields.cooldownTimer, 2.0);
    assert.ok(res2.absorbedByShield > 0);

    const t1 = energyLogic.tickAdvancedEnergyShield(shields, 1.0);
    assert.equal(t1.snappedOnline, false);
    assert.equal(shields.overloaded, true);
    assert.equal(shields.cooldownTimer, 1.0);
    const t2 = energyLogic.tickAdvancedEnergyShield(shields, 1.0);
    assert.equal(t2.snappedOnline, true);
    assert.equal(shields.overloaded, false);
    assert.equal(shields.energyPhase, 'active');
    assert.equal(shields.rechargeDelay, 0);
  });

  it('removes phantom offense from Vendor PWR and scales monotonically with absorption efficiency', () => {
    const mote = vendorSys.evaluateEquipmentPowerAndPrice('shield_07_mote').powerScore;
    const disc = vendorSys.evaluateEquipmentPowerAndPrice('shield_08_disc').powerScore;
    const corona = vendorSys.evaluateEquipmentPowerAndPrice('shield_06_corona').powerScore;
    const rhom = vendorSys.evaluateEquipmentPowerAndPrice('shield_09_rhom').powerScore;
    assert.ok(mote >= 30 && mote <= 55, `Mote PWR ${mote} out of range 30–55`);
    assert.ok(disc >= 40 && disc <= 65, `Disc PWR ${disc} out of range 40–65`);
    assert.ok(corona >= 50 && corona <= 75, `Corona PWR ${corona} out of range 50–75`);
    assert.ok(rhom >= 55 && rhom <= 80, `Rhom PWR ${rhom} out of range 55–80`);
    assert.ok(mote < disc && disc < corona && corona < rhom, 'Higher-efficiency shields must climb in PWR');
  });

  it('enforces enemy Class II parity (ratio drain, 0E trip, +15 heat, 15%/25% reboot, 36px 18 BCU shockwave)', () => {
    const cfg = energyLogic.buildEnemyClassIIShieldConfig('vx10_eclipse_disc', {
      mainWeaponId: 'gladius_boltcaster',
      auxWeaponId: 'vx10_eclipse_disc',
      installedComponentIds: ['wmod_eshield_flash_capacitor', 'wmod_eshield_aether_prism'],
      activeFeatIds: [],
    });
    assert.equal(cfg.absorptionRatio, 0.9);
    assert.equal(cfg.cooldownDuration, 1.7);
    assert.equal(cfg.rebootEnergyRatio, 0.25);
    assert.equal(cfg.breakShockwaveDamage, 18);
    assert.equal(cfg.breakShockwaveRadiusPx, 36);

    const enemy = {
      id: 1,
      type: 'lady_of_the_lake',
      name: 'Lady of the Lake',
      x: 0,
      y: 0,
      z: 0,
      vz: 0,
      dir: 'S',
      speed: 40,
      damage: 10,
      damageType: 'Pulse',
      stun: 0,
      hurt: 0,
      t: 0,
      state: 'idle',
      stateTimer: 0,
      attackCd: 0,
      energy: 50,
      maxEnergy: 100,
      energyRegenPerSec: 10,
      powerTripTimer: 0,
      heat: 0,
      maxHeat: 100,
      shields: {
        type: 'energy',
        mode: 'advanced_energy',
        capacity: 50,
        maxCapacity: 100,
        overloaded: false,
        overloadTimer: 0,
        rechargeDelay: 0,
        energyPhase: 'active',
        ...cfg,
      },
      armor: { type: 'Reactive', durability: 30, maxDurability: 30, rating: 3, threshold: 3 },
      frame: { integrity: 150, maxIntegrity: 150, state: 'Operational' },
    };

    const dummyPlayer = {
      x: 20,
      y: 0,
      z: 0,
      heat: 0,
      maxHeat: 100,
      energy: 100,
      maxEnergy: 100,
      equippedFeats: [],
      equipmentSlots: { slot1: 'gladius_boltcaster', slot2: null, slot3: null },
      shields: {
        type: 'energy',
        mode: 'basic_field',
        capacity: 5,
        maxCapacity: 5,
        basicValue: 5,
        basicOverloadLimit: 10,
        overloaded: false,
        overloadTimer: 0,
        rechargeDelay: 0,
      },
      armor: { type: 'Reactive', durability: 20, maxDurability: 20, rating: 1, threshold: 1 },
      frame: { integrity: 100, maxIntegrity: 100, state: 'Operational' },
    };

    damageSys.applyDamageToLayers(
      enemy.shields,
      enemy.armor,
      enemy.frame,
      100,
      'Pulse',
      undefined,
      damageSys.buildEnemyClassIIDamageOptions(enemy, dummyPlayer)
    );
    assert.equal(enemy.energy, 0);
    assert.equal(enemy.heat, 50 * 0.12 + energyLogic.ZERO_ENERGY_HEAT_SPIKE);
    assert.equal(enemy.powerTripTimer, energyLogic.ZERO_ENERGY_POWER_TRIP_SEC);
    assert.equal(enemy.shields.overloaded, true);
    // 36px Pulse 18 BCU break shockwave struck dummyPlayer at distance 20px
    assert.ok(dummyPlayer.frame.integrity < 100 || dummyPlayer.armor.durability < 20, 'Prism shockwave should hit nearby target');

    // Advance past 0.45s lockout -> emergency reboot to 25% Energy (25 E)
    energyLogic.tickEnemyEnergyAndShield(enemy, 0.5);
    assert.equal(enemy.powerTripTimer, 0);
    assert.equal(enemy.energy, 25);
    assert.equal(enemy.shields.overloaded, true);

    // Advance past remaining Break CD -> shield active again
    energyLogic.tickEnemyEnergyAndShield(enemy, 1.3);
    assert.equal(enemy.shields.overloaded, false);
    assert.equal(enemy.shields.energyPhase, 'active');
    assert.ok(enemy.shields.capacity >= 25);
  });
});
