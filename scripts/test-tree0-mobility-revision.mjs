/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';

async function loadOrionModules() {
  const server = await createServer({
    logLevel: 'silent',
    server: { middlewareMode: true },
  });
  try {
    const canonical = await server.ssrLoadModule(
      '/src/cartridges/orion/database/progression/canonical_feats.ts'
    );
    const progression = await server.ssrLoadModule(
      '/src/cartridges/orion/database/progression/index.ts'
    );
    const migration = await server.ssrLoadModule(
      '/src/cartridges/orion/database/progression/tree0MobilityMigration.ts'
    );
    const enemyLoadouts = await server.ssrLoadModule(
      '/src/cartridges/orion/database/enemies/belldor/enemyLoadouts.ts'
    );
    const runtime = await server.ssrLoadModule(
      '/src/cartridges/orion/systems/combat/tree0MobilityRuntime.ts'
    );
    const playerSystem = await server.ssrLoadModule(
      '/src/cartridges/orion/systems/playerSystem.ts'
    );
    return {
      server,
      canonical,
      progression,
      migration,
      enemyLoadouts,
      runtime,
      playerSystem,
    };
  } catch (err) {
    await server.close();
    throw err;
  }
}

test('Tree 0 v2.2.5 Mobility & Thrusters Revision — Full Verification Suite', async (t) => {
  const {
    server,
    canonical,
    progression,
    migration,
    enemyLoadouts,
    runtime,
    playerSystem,
  } = await loadOrionModules();

  try {
    await t.test('1. All 32 Tree 0 nodes exist with Rule P-01 gem costs', () => {
      const tree0 = canonical.CANONICAL_FRAME_FEAT_CATALOG.filter(
        (f) => f.isMobilityFeat === true
      );
      assert.equal(tree0.length, 32, `Expected 32 Tree 0 nodes, got ${tree0.length}`);

      const expectedCountByLineage = { a: 7, b: 5, c: 5, d: 6, e: 4, f: 5 };
      for (const [lineage, count] of Object.entries(expectedCountByLineage)) {
        const subset = tree0.filter((f) =>
          (f.nodeCode || '').toLowerCase().startsWith(`0.${lineage}`)
        );
        assert.equal(
          subset.length,
          count,
          `Lineage ${lineage}: expected ${count} nodes, got ${subset.length}`
        );
      }

      for (const f of tree0) {
        const totalGems = (f.gemSockets || []).reduce((acc, s) => acc + s.count, 0);
        if (f.tier === 'I' || f.tier === 'II') {
          assert.equal(totalGems, 1, `${f.id} (T${f.tier}) must cost 1G`);
        } else if (f.tier === 'III' || f.tier === 'IV') {
          assert.equal(totalGems, 2, `${f.id} (T${f.tier}) must cost 2G`);
        }
      }
    });

    await t.test('2. Zero dangling retired Tree 0 IDs in starters, enemies, or Tree 4', () => {
      const retired = migration.RETIRED_TREE0_FEAT_IDS;
      const registry = new Map(
        canonical.CANONICAL_FRAME_FEAT_CATALOG.map((f) => [f.id, f])
      );

      for (const [kit, feats] of Object.entries(progression.STARTER_FEAT_LOADOUT_BY_KIT)) {
        for (const id of feats) {
          assert.ok(!retired.has(id), `Starter kit ${kit} still references retired feat ${id}`);
          assert.ok(
            registry.has(id),
            `Starter kit ${kit} references unknown feat ${id}`
          );
        }
      }

      for (const [key, loadout] of Object.entries(enemyLoadouts.BELLDOR_ENEMY_EQUIPMENT_LOADOUTS)) {
        for (const id of loadout.activeFeatIds || []) {
          assert.ok(
            !retired.has(id),
            `Enemy loadout ${key} still references retired feat ${id}`
          );
        }
      }

      const dimSight = registry.get('dimensional_sight_line');
      if (dimSight) {
        const prereqs = [
          dimSight.prerequisiteFeatId,
          ...(dimSight.prerequisiteFeatIds || []),
          ...(dimSight.anyPrerequisiteFeatIds || []),
        ].filter(Boolean);
        assert.ok(
          !prereqs.includes('phase_step'),
          'dimensional_sight_line must not reference retired phase_step'
        );
      }
    });

    await t.test('3. Retired-node migration refunds 100% gems and is idempotent', () => {
      const state = playerSystem.createInitialOrionState('Warrior');
      delete state.flags[migration.TREE0_MOBILITY_V225_MIGRATION_FLAG];
      state.equippedFeats = ['dynamic_engagement', 'radiant_dash', 'phase_step'];
      state.socketedFeatGems = {
        dynamic_engagement: { spinel: 1 },
        radiant_dash: { demantoid: 1 },
        phase_step: { kyanite: 2 },
      };

      const demBefore = state.inventorySlots.find((s) => s.itemId === 'demantoid')?.count || 0;
      const kyaBefore = state.inventorySlots.find((s) => s.itemId === 'kyanite')?.count || 0;

      const res1 = migration.migrateLegacyTree0MobilityV225(state);
      assert.equal(res1.migrated, true);
      assert.deepEqual(res1.removedFeats.sort(), ['phase_step', 'radiant_dash']);
      assert.equal(state.equippedFeats.includes('radiant_dash'), false);
      assert.equal(state.equippedFeats.includes('phase_step'), false);
      assert.equal(state.equippedFeats.includes('dynamic_engagement'), true);

      const demAfter = state.inventorySlots.find((s) => s.itemId === 'demantoid')?.count || 0;
      const kyaAfter = state.inventorySlots.find((s) => s.itemId === 'kyanite')?.count || 0;
      assert.equal(demAfter - demBefore, 1, 'Expected 1 Demantoid refunded');
      assert.equal(kyaAfter - kyaBefore, 2, 'Expected 2 Kyanite refunded');

      // Second run must be a no-op
      const res2 = migration.migrateLegacyTree0MobilityV225(state);
      assert.equal(res2.migrated, false);
      assert.equal(res2.removedFeats.length, 0);
    });

    await t.test('4. Multiple Tree 0 lineages socket together & expose active [B] mode selector', () => {
      const state = playerSystem.createInitialOrionState('Warrior');
      state.equippedFeats = [
        'dynamic_engagement',
        'momentum_guard',
        'shock_dampening',
        'shadow_step',
        'wake_stabilizer',
        'backstep',
      ];
      state.activeMobilityMode = 'stealth';
      const profile = progression.resolveMobilityKitProfile(state);
      assert.equal(profile.availableMobilityModes.length, 6);
      assert.equal(profile.activeMobilityMode, 'stealth');
      assert.ok(profile.tapModeLabel.includes('SHADOW STEP'));

      state.activeMobilityMode = 'wake';
      state.activeMobilityStance = 'wake_stabilizer';
      const wakeProfile = progression.resolveMobilityKitProfile(state);
      assert.equal(wakeProfile.activeMobilityMode, 'wake');
      assert.equal(wakeProfile.isStanceActive, true);
      assert.equal(wakeProfile.isWakeAuraActive, true);
    });

    await t.test('5. Shadow Walk (+8E/s Class II / +8 Shield/s Class I) skips Break Cooldown', () => {
      // Class II Energy Shield in Break CD
      const c2 = playerSystem.createInitialOrionState('Wizard');
      c2.shields.mode = 'advanced_energy';
      c2.shields.energyPhase = 'cooldown';
      c2.shields.overloaded = true;
      c2.shields.cooldownTimer = 3.0;
      c2.maxEnergy = 100;
      c2.energy = 20;
      runtime.applyShadowWalkStealthRecovery(c2, 1.0);
      assert.equal(c2.shields.energyPhase, 'active');
      assert.equal(c2.shields.overloaded, false);
      assert.equal(c2.shields.cooldownTimer, 0);
      assert.equal(c2.energy, 28);

      // Class I Basic Aether Field broken
      const c1 = playerSystem.createInitialOrionState('Warrior');
      c1.shields.mode = 'basic_field';
      c1.shields.basicValue = 40;
      c1.shields.capacity = 0;
      c1.shields.basicBroken = true;
      c1.shields.basicBreakTimer = 4.0;
      runtime.applyShadowWalkStealthRecovery(c1, 1.0);
      assert.equal(c1.shields.basicBroken, false);
      assert.equal(c1.shields.basicBreakTimer, 0);
      assert.equal(c1.shields.capacity, 8);
    });

    await t.test('6. Dash, Blink, and Backstep scale cleanly to 3–6 tiles (48–96px) by weight', () => {
      const state = playerSystem.createInitialOrionState('Rogue');
      const setLoad = (loadPct) => {
        state.gates = {
          ...(state.gates || {}),
          loadPenalty: { ...(state.gates?.loadPenalty || {}), loadPct },
        };
      };

      setLoad(0);
      assert.equal(runtime.computeWeightScaledMobilityTiles(state), 6);
      assert.equal(runtime.computeWeightScaledMobilityRangePx(state), 96);
      assert.equal(runtime.computeBackstepDistancePx(state), 96);

      setLoad(25);
      assert.equal(runtime.computeWeightScaledMobilityTiles(state), 5.25);
      assert.equal(runtime.computeWeightScaledMobilityRangePx(state), 84);

      setLoad(50);
      assert.equal(runtime.computeWeightScaledMobilityTiles(state), 4.5);
      assert.equal(runtime.computeWeightScaledMobilityRangePx(state), 72);

      setLoad(75);
      assert.equal(runtime.computeWeightScaledMobilityTiles(state), 3.75);
      assert.equal(runtime.computeWeightScaledMobilityRangePx(state), 60);

      setLoad(100);
      assert.equal(runtime.computeWeightScaledMobilityTiles(state), 3);
      assert.equal(runtime.computeWeightScaledMobilityRangePx(state), 48);
      assert.equal(runtime.computeBackstepDistancePx(state), 48);

      // Overloaded stays clamped at 3 tiles (48px)
      setLoad(135);
      assert.equal(runtime.computeWeightScaledMobilityTiles(state), 3);
      assert.equal(runtime.computeWeightScaledMobilityRangePx(state), 48);
    });

    await t.test('7. Ambush / Sneak Attack / Sneak Attack + enforce Rule P-08 1.95x cap', () => {
      const plan = runtime.resolveAmbushMultiHitPlan([
        'ambush',
        'sneak_attack',
        'sneak_attack_plus',
      ]);
      const sum =
        plan.primaryBcuMult + plan.extraHitMults.reduce((a, b) => a + b, 0);
      assert.ok(sum <= 1.95 + 1e-6, `Expected <= 1.95x, got ${sum}`);
      assert.equal(plan.ignoreArmorThrRatio, 0.25);
      assert.equal(plan.extraHitMults.length, 2);
    });

    await t.test('8. Juxtaposed decoys drain 100% gear upkeep each & despawn on 0E Power Trip', () => {
      const state = playerSystem.createInitialOrionState('Rogue');
      playerSystem.syncPlayerReactorSystem(state);
      state.equippedFeats = ['backstep', 'juxtaposition', 'juxtaposed'];
      state.reactorSystem.totalConstantUpkeep = 5.0;
      const baseUpkeep = runtime.computeBaseGearUpkeepPerSec(state);
      assert.ok(baseUpkeep > 0);

      runtime.spawnMobilityDecoy(state, 100, 100, true);
      runtime.spawnMobilityDecoy(state, 110, 100, true);
      runtime.spawnMobilityDecoy(state, 120, 100, true);
      // 4th spawn should cap at 3
      runtime.spawnMobilityDecoy(state, 130, 100, true);
      assert.equal(state.mobilityDecoys.length, 3);

      const extraDrain = runtime.computeJuxtaposedDecoyUpkeepDrain(state);
      assert.ok(
        Math.abs(extraDrain - baseUpkeep * 3) < 1e-6,
        `Expected extra drain ${baseUpkeep * 3}, got ${extraDrain}`
      );

      // 0E Power Trip must immediately despawn all decoys
      state.reactorSystem.emergencyReserveBuffer = false;
      playerSystem.triggerZeroEnergyCollapse(state);
      assert.equal(state.mobilityDecoys.length, 0);
    });

    const makeDummyEnemy = (x, y) => ({
      id: 999,
      type: 'bog_slime',
      x,
      y,
      z: 0,
      hurt: 0,
      isSubmerged: false,
      shields: {
        mode: 'none',
        capacity: 0,
        maxCapacity: 0,
        overloaded: false,
        overloadTimer: 0,
        rechargeDelayTimer: 0,
      },
      armor: {
        durability: 0,
        maxDurability: 0,
        threshold: 0,
      },
      frame: {
        integrity: 200,
        maxIntegrity: 200,
      },
    });

    await t.test('9. Juxtaposed decoy strikes charge 100% scaled Action 1 Energy & Heat (Load + Feat + Reactor)', () => {
      const state = playerSystem.createInitialOrionState('Wizard');
      state.equipmentSlots.slot1 = 'wz200_manacore_staff';
      state.equippedWeapons = ['wz200_manacore_staff'];
      state.equippedFeats = ['backstep', 'juxtaposition', 'juxtaposed'];
      playerSystem.syncPlayerReactorSystem(state);

      // Baseline cost for wz200_manacore_staff
      const baseCosts = playerSystem.resolveMainHandAction1ResourceCosts(state);
      assert.ok(baseCosts.finalEnergyCost > 0, `Expected positive Action 1 energy cost, got ${baseCosts.finalEnergyCost}`);
      assert.ok(baseCosts.finalHeatCost > 0, `Expected positive Action 1 heat cost, got ${baseCosts.finalHeatCost}`);

      // Verify Load heat multiplier scales decoy heat cost identically
      state.gates = {
        ...(state.gates || {}),
        loadPenalty: { ...(state.gates?.loadPenalty || {}), heatMult: 1.35 },
      };
      // Verify caster energy discount feat scales decoy energy cost identically
      state.equippedFeats = ['backstep', 'juxtaposition', 'juxtaposed', 'overclock_guard'];
      const scaledCosts = playerSystem.resolveMainHandAction1ResourceCosts(state);
      assert.ok(
        scaledCosts.finalHeatCost > baseCosts.finalHeatCost,
        `Expected Load heatMult (1.35×) to increase heat cost (${baseCosts.finalHeatCost} -> ${scaledCosts.finalHeatCost})`
      );
      if (scaledCosts.isCasterOrBeam) {
        assert.ok(
          scaledCosts.finalEnergyCost < baseCosts.finalEnergyCost,
          `Expected overclock_guard to discount caster/beam energy cost (${baseCosts.finalEnergyCost} -> ${scaledCosts.finalEnergyCost})`
        );
      }

      // Execute a single decoy attack via updateMobilityDecoys with the real resource hook
      state.energy = 100;
      state.reactorSystem.energy = 100;
      state.reactorSystem.storedEnergy = 100;
      state.reactorSystem.totalConstantUpkeep = 0;
      state.reactorSystem.rollingDischargeUsed = 0;
      state.reactorSystem.maxDischargePerSec = 100;
      state.heat = 0;
      state.maxHeat = 100;
      state.thermalLockoutTimer = 0;

      const enemy = makeDummyEnemy(120, 100);
      state.enemies = [enemy];
      runtime.spawnMobilityDecoy(state, 100, 100, true);
      state.mobilityDecoys[0].attackCd = 0;

      runtime.updateMobilityDecoys(state, 0.016, undefined, {
        tryConsumeActionCost: playerSystem.tryConsumeDecoyMainHandActionCost,
      });

      assert.ok(
        enemy.frame.integrity < 200,
        'Expected decoy to hit enemy when player has Energy & Heat headroom'
      );
      assert.ok(
        Math.abs((100 - state.energy) - scaledCosts.finalEnergyCost) < 0.05,
        `Expected Energy spent ${scaledCosts.finalEnergyCost}, actual ${100 - state.energy}`
      );
      assert.ok(
        Math.abs(state.heat - scaledCosts.finalHeatCost) < 0.05,
        `Expected Heat added ${scaledCosts.finalHeatCost}, actual ${state.heat}`
      );
      assert.ok(state.heatDecayDelayTimer > 0, 'Expected heatDecayDelayTimer to refresh');
    });

    await t.test('10. Juxtaposed decoy skips attack on low Energy or exact-0E without triggering Power Trip', () => {
      const state = playerSystem.createInitialOrionState('Wizard');
      state.equipmentSlots.slot1 = 'wz200_manacore_staff';
      state.equippedWeapons = ['wz200_manacore_staff'];
      state.equippedFeats = ['backstep', 'juxtaposition', 'juxtaposed'];
      playerSystem.syncPlayerReactorSystem(state);

      const costs = playerSystem.resolveMainHandAction1ResourceCosts(state);
      assert.ok(costs.finalEnergyCost > 0);

      // Set Energy exactly equal to cost so executing would drop pilot to 0E and trip
      state.energy = costs.finalEnergyCost;
      state.reactorSystem.energy = costs.finalEnergyCost;
      state.reactorSystem.storedEnergy = costs.finalEnergyCost;
      state.reactorSystem.totalConstantUpkeep = 0;
      state.reactorSystem.powerTripTimer = 0;
      state.heat = 0;
      state.maxHeat = 100;
      state.thermalLockoutTimer = 0;

      const enemy = makeDummyEnemy(110, 100);
      state.enemies = [enemy];
      runtime.spawnMobilityDecoy(state, 100, 100, true);
      state.mobilityDecoys[0].attackCd = 0;

      runtime.updateMobilityDecoys(state, 0.016, undefined, {
        tryConsumeActionCost: playerSystem.tryConsumeDecoyMainHandActionCost,
      });

      assert.equal(enemy.frame.integrity, 200, 'Decoy must skip strike when Energy is insufficient to avoid 0E');
      assert.equal(state.reactorSystem.powerTripTimer, 0, 'Skipped decoy strike must not trigger Power Trip');
      assert.equal(state.mobilityDecoys.length, 1, 'Decoy must remain active after skipping');
      assert.equal(state.mobilityDecoys[0].attackCd, 0.25, 'Skipped decoy should wait 0.25s retry backoff');
      assert.equal(state.heat, 0, 'Skipped decoy strike must not add Heat');
    });

    await t.test('11. Juxtaposed decoy skips attack while player is in Thermal Lockout', () => {
      const state = playerSystem.createInitialOrionState('Wizard');
      state.equipmentSlots.slot1 = 'wz200_manacore_staff';
      state.equippedWeapons = ['wz200_manacore_staff'];
      state.equippedFeats = ['backstep', 'juxtaposition', 'juxtaposed'];
      playerSystem.syncPlayerReactorSystem(state);

      state.energy = 100;
      state.reactorSystem.energy = 100;
      state.reactorSystem.storedEnergy = 100;
      state.reactorSystem.totalConstantUpkeep = 0;
      state.heat = 50;
      state.maxHeat = 100;
      state.thermalLockoutTimer = 1.5;

      const enemy = makeDummyEnemy(110, 100);
      state.enemies = [enemy];
      runtime.spawnMobilityDecoy(state, 100, 100, true);
      state.mobilityDecoys[0].attackCd = 0;

      runtime.updateMobilityDecoys(state, 0.016, undefined, {
        tryConsumeActionCost: playerSystem.tryConsumeDecoyMainHandActionCost,
      });

      assert.equal(enemy.frame.integrity, 200, 'Decoy must skip strike during Thermal Lockout');
      assert.equal(state.energy, 100, 'Skipped strike must not spend Energy');
      assert.equal(state.heat, 50, 'Skipped strike must not add Heat');
      assert.equal(state.mobilityDecoys[0].attackCd, 0.25);
    });

    await t.test('12. Paid decoy strike that fills Heat triggers Thermal Lockout & pauses second decoy', () => {
      const state = playerSystem.createInitialOrionState('Wizard');
      state.equipmentSlots.slot1 = 'wz200_manacore_staff';
      state.equippedWeapons = ['wz200_manacore_staff'];
      state.equippedFeats = ['backstep', 'juxtaposition', 'juxtaposed'];
      playerSystem.syncPlayerReactorSystem(state);

      const costs = playerSystem.resolveMainHandAction1ResourceCosts(state);
      assert.ok(costs.finalHeatCost > 0);

      state.energy = 100;
      state.reactorSystem.energy = 100;
      state.reactorSystem.storedEnergy = 100;
      state.reactorSystem.totalConstantUpkeep = 0;
      state.reactorSystem.rollingDischargeUsed = 0;
      state.reactorSystem.maxDischargePerSec = 100;
      state.maxHeat = 100;
      state.heat = Math.max(0, 100 - costs.finalHeatCost + 0.5);
      state.thermalLockoutTimer = 0;

      const enemy = makeDummyEnemy(110, 100);
      state.enemies = [enemy];
      runtime.spawnMobilityDecoy(state, 100, 100, true);
      runtime.spawnMobilityDecoy(state, 105, 100, true);
      state.mobilityDecoys[0].attackCd = 0;
      state.mobilityDecoys[1].attackCd = 0;

      runtime.updateMobilityDecoys(state, 0.016, undefined, {
        tryConsumeActionCost: playerSystem.tryConsumeDecoyMainHandActionCost,
      });

      assert.equal(state.heat, 100, 'First decoy strike should cap Heat at maxHeat');
      assert.ok(state.thermalLockoutTimer > 0, 'First decoy strike should trigger Thermal Lockout');
      assert.ok(enemy.frame.integrity < 200, 'First decoy should land its paid strike');
      assert.equal(
        state.mobilityDecoys[0].attackCd,
        0.85,
        'First decoy should enter full attack cooldown'
      );
      assert.equal(
        state.mobilityDecoys[1].attackCd,
        0.25,
        'Second decoy must immediately skip with 0.25s backoff after lockout engaged'
      );
      assert.ok(
        Math.abs((100 - state.energy) - costs.finalEnergyCost) < 0.05,
        'Only the first decoy should have spent Energy'
      );
    });
  } finally {
    await server.close();
  }
});
