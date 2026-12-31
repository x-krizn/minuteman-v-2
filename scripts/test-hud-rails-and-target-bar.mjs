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
    const graphics = await server.ssrLoadModule(
      '/src/cartridges/orion/systems/graphicsSettingsStore.ts'
    );
    const targetSel = await server.ssrLoadModule(
      '/src/cartridges/orion/systems/targetHudSelection.ts'
    );
    const hudHelpers = await server.ssrLoadModule(
      '/src/cartridges/orion/ui/hud/hudTelemetryHelpers.ts'
    );
    const stateStore = await server.ssrLoadModule(
      '/src/cartridges/orion/systems/stateStore.ts'
    );
    return { server, graphics, targetSel, hudHelpers, stateStore };
  } catch (err) {
    await server.close();
    throw err;
  }
}

function makeSkill(overrides = {}) {
  return {
    id: 'test_skill',
    cooldownKey: 'wpn:test:s1',
    slotIndex: 1,
    name: 'Test Skill',
    shortLabel: 'Bolt',
    sourceCategory: 'weapon',
    sourceSlotName: 'Slot 1',
    damage: 12,
    cooldownSec: 2.0,
    currentCooldown: 0,
    available: true,
    ...overrides,
  };
}

test('Unified HUD rails, Skill 1–5 telemetry rows, and target health bar toggle', async (t) => {
  const { server, graphics, targetSel, hudHelpers, stateStore } = await loadModules();
  t.after(async () => {
    await server.close();
  });

  const {
    applyOrionGraphicsPreset,
    resetOrionGraphicsSettings,
    sanitizeOrionGraphicsSettings,
    updateOrionGraphicsSettings,
  } = graphics;
  const { selectScreenTopTargetEnemy } = targetSel;
  const { resolveSkillTelemetryRow, computeFeedMotion, resolveSkillWeaponHeaderGroups } = hudHelpers;
  const { enqueueCombatFeed, enqueueSystemToastFeed, tickPickupToasts } = stateStore;

  await t.test('targetHealthBarMode defaults to target and preserves active preset', () => {
    assert.equal(sanitizeOrionGraphicsSettings({ preset: 'high' }).targetHealthBarMode, 'target');
    assert.equal(
      sanitizeOrionGraphicsSettings({ targetHealthBarMode: 'screen_top' }).targetHealthBarMode,
      'screen_top'
    );
    assert.equal(
      sanitizeOrionGraphicsSettings({ targetHealthBarMode: 'invalid' }).targetHealthBarMode,
      'target'
    );

    resetOrionGraphicsSettings();
    const tac = applyOrionGraphicsPreset('tactical');
    assert.equal(tac.preset, 'tactical');
    const toggled = updateOrionGraphicsSettings({ targetHealthBarMode: 'screen_top' });
    assert.equal(toggled.preset, 'tactical');
    assert.equal(toggled.targetHealthBarMode, 'screen_top');

    const retro = applyOrionGraphicsPreset('retro_modern');
    assert.equal(retro.preset, 'retro_modern');
    assert.equal(retro.targetHealthBarMode, 'screen_top');
    resetOrionGraphicsSettings();
    updateOrionGraphicsSettings({ targetHealthBarMode: 'target' });
  });

  await t.test('hudTransparent defaults to false, sanitizes invalid values, and preserves active preset', () => {
    assert.equal(sanitizeOrionGraphicsSettings({ preset: 'high' }).hudTransparent, false);
    assert.equal(sanitizeOrionGraphicsSettings({ hudTransparent: true }).hudTransparent, true);
    assert.equal(sanitizeOrionGraphicsSettings({ hudTransparent: 'yes' }).hudTransparent, false);

    resetOrionGraphicsSettings();
    const tac = applyOrionGraphicsPreset('tactical');
    assert.equal(tac.preset, 'tactical');
    assert.equal(tac.hudTransparent, false);

    const toggled = updateOrionGraphicsSettings({ hudTransparent: true });
    assert.equal(toggled.preset, 'tactical');
    assert.equal(toggled.hudTransparent, true);

    const retro = applyOrionGraphicsPreset('retro_modern');
    assert.equal(retro.preset, 'retro_modern');
    assert.equal(retro.hudTransparent, true);

    resetOrionGraphicsSettings();
    updateOrionGraphicsSettings({ hudTransparent: false });
  });

  await t.test('hudFlipped defaults to false, sanitizes invalid values, and preserves active preset', () => {
    assert.equal(sanitizeOrionGraphicsSettings({ preset: 'high' }).hudFlipped, false);
    assert.equal(sanitizeOrionGraphicsSettings({ hudFlipped: true }).hudFlipped, true);
    assert.equal(sanitizeOrionGraphicsSettings({ hudFlipped: 'yes' }).hudFlipped, false);

    resetOrionGraphicsSettings();
    const tac = applyOrionGraphicsPreset('tactical');
    assert.equal(tac.preset, 'tactical');
    assert.equal(tac.hudFlipped, false);

    const toggled = updateOrionGraphicsSettings({ hudFlipped: true });
    assert.equal(toggled.preset, 'tactical');
    assert.equal(toggled.hudFlipped, true);

    const retro = applyOrionGraphicsPreset('retro_modern');
    assert.equal(retro.preset, 'retro_modern');
    assert.equal(retro.hudFlipped, true);

    resetOrionGraphicsSettings();
    updateOrionGraphicsSettings({ hudFlipped: false });
  });

  await t.test('selectScreenTopTargetEnemy follows locked > boss > flashing damaged > closest damaged priority', () => {
    const baseState = { x: 0, y: 0, lockedTargetId: null, enemies: [] };
    assert.equal(selectScreenTopTargetEnemy(baseState), null);

    const undamaged = { id: 1, x: 10, y: 0, isBoss: false, flashTimer: 0, frame: { integrity: 100, maxIntegrity: 100 } };
    const damagedFar = { id: 2, x: 80, y: 0, isBoss: false, flashTimer: 0, frame: { integrity: 60, maxIntegrity: 100 } };
    const damagedNear = { id: 3, x: 25, y: 0, isBoss: false, flashTimer: 0, frame: { integrity: 80, maxIntegrity: 100 } };
    const damagedFlash = { id: 4, x: 90, y: 0, isBoss: false, flashTimer: 0.1, frame: { integrity: 90, maxIntegrity: 100 } };
    const boss = { id: 5, x: 120, y: 0, isBoss: true, flashTimer: 0, frame: { integrity: 200, maxIntegrity: 200 } };
    const deadLocked = { id: 6, x: 5, y: 0, isBoss: false, flashTimer: 0.1, frame: { integrity: 0, maxIntegrity: 100 } };

    assert.equal(
      selectScreenTopTargetEnemy({ ...baseState, enemies: [undamaged, damagedFar, damagedNear] })?.id,
      3
    );
    assert.equal(
      selectScreenTopTargetEnemy({ ...baseState, enemies: [damagedNear, damagedFlash] })?.id,
      4
    );
    assert.equal(
      selectScreenTopTargetEnemy({ ...baseState, enemies: [damagedFlash, boss] })?.id,
      5
    );
    assert.equal(
      selectScreenTopTargetEnemy({ ...baseState, lockedTargetId: 2, enemies: [damagedFlash, boss, damagedFar] })?.id,
      2
    );
    assert.equal(
      selectScreenTopTargetEnemy({ ...baseState, lockedTargetId: 6, enemies: [deadLocked, boss] })?.id,
      5
    );
  });

  await t.test('resolveSkillTelemetryRow formats Skill 1 magazine, reload, and reload-free readouts', () => {
    const basic = resolveSkillTelemetryRow({
      slotNum: 1,
      keyBadge: 'X',
      skill: makeSkill({ slotIndex: 1, shortLabel: 'Bolt', ammoCount: 1 }),
      ammo: 8,
      maxAmmo: 8,
      isReloading: false,
      reloadTimer: 0,
      isHoldingBlock: false,
      isTripped: false,
    });
    assert.equal(basic.ammoText, '8/8');
    assert.equal(basic.hitCountText, '[x1]');

    const reloading = resolveSkillTelemetryRow({
      slotNum: 1,
      keyBadge: 'X',
      skill: makeSkill({ slotIndex: 1, shortLabel: 'Bolt', ammoCount: 1 }),
      ammo: 0,
      maxAmmo: 8,
      isReloading: true,
      reloadTimer: 1.12,
      reloadDurationSec: 1.5,
      isHoldingBlock: false,
      isTripped: false,
    });
    assert.equal(reloading.ammoText, 'RLD 1.1s');
    assert.equal(reloading.isReloading, true);

    const melee = resolveSkillTelemetryRow({
      slotNum: 1,
      keyBadge: 'X',
      skill: makeSkill({ slotIndex: 1, shortLabel: 'Slash', noReload: true }),
      ammo: 1,
      maxAmmo: 1,
      isReloading: false,
      reloadTimer: 0,
      isHoldingBlock: false,
      isTripped: false,
    });
    assert.equal(melee.ammoText, '∞');
    assert.equal(melee.hitCountText, '[x1]');
  });

  await t.test('resolveSkillTelemetryRow formats multi-charge [xN], cooldown, block, belt, and 0E trip states', () => {
    const salvo = resolveSkillTelemetryRow({
      slotNum: 2,
      keyBadge: 'Y',
      skill: makeSkill({
        slotIndex: 2,
        shortLabel: 'Salvo',
        internalCharges: 2,
        remainingCharges: 2,
        ammoCount: 5,
      }),
      ammo: 8,
      maxAmmo: 8,
      isReloading: false,
      reloadTimer: 0,
      isHoldingBlock: false,
      isTripped: false,
    });
    assert.equal(salvo.ammoText, '2/2');
    assert.equal(salvo.hitCountText, '[x5]');

    const cdSingle = resolveSkillTelemetryRow({
      slotNum: 4,
      keyBadge: 'Y+',
      skill: makeSkill({
        slotIndex: 4,
        shortLabel: 'Beam',
        cooldownSec: 4.0,
        currentCooldown: 2.4,
        ammoCount: 1,
      }),
      ammo: 8,
      maxAmmo: 8,
      isReloading: false,
      reloadTimer: 0,
      isHoldingBlock: false,
      isTripped: false,
    });
    assert.equal(cdSingle.ammoText, '0/1');
    assert.equal(cdSingle.cooldownText, '2.4s');
    assert.equal(cdSingle.hitCountText, '[x1]');

    const guardPerf = resolveSkillTelemetryRow({
      slotNum: 3,
      keyBadge: 'R',
      skill: makeSkill({ slotIndex: 3, shortLabel: 'Guard', isBlock: true, damage: 0 }),
      ammo: 8,
      maxAmmo: 8,
      isReloading: false,
      reloadTimer: 0,
      isHoldingBlock: true,
      blockHoldTimer: 0.05,
      isTripped: false,
    });
    assert.equal(guardPerf.ammoText, 'PERF');
    assert.equal(guardPerf.hitCountText, '[BLK]');

    const belt = resolveSkillTelemetryRow({
      slotNum: 5,
      keyBadge: 'R+',
      skill: makeSkill({
        slotIndex: 5,
        shortLabel: 'Flare',
        sourceCategory: 'belt',
        itemCount: 3,
        damage: 0,
      }),
      ammo: 8,
      maxAmmo: 8,
      isReloading: false,
      reloadTimer: 0,
      isHoldingBlock: false,
      isTripped: false,
    });
    assert.equal(belt.ammoText, 'x3');
    assert.equal(belt.hitCountText, '[USE]');

    const tripped = resolveSkillTelemetryRow({
      slotNum: 2,
      keyBadge: 'Y',
      skill: makeSkill({ slotIndex: 2, shortLabel: 'Salvo', internalCharges: 2, remainingCharges: 2, ammoCount: 5 }),
      ammo: 8,
      maxAmmo: 8,
      isReloading: false,
      reloadTimer: 0,
      isHoldingBlock: false,
      isTripped: true,
    });
    assert.equal(tripped.ammoText, '0E');
  });

  await t.test('toast and combat notification feeds cap, dedupe, mirror toastText, tick, and expire cleanly', () => {
    const state = {
      atTitleMenu: false,
      pickupToasts: [
        { id: 'pt_1', kind: 'gem', itemKey: 'gem:spinel', label: '+1 SPINEL', count: 1, accentColor: '#fca5a5', timer: 0.4, duration: 2.5 },
      ],
      systemToasts: [],
      combatFeed: [],
      toastText: '',
      toastTimer: 0,
      lastObservedToastText: null,
    };

    // Title menu skips enqueuing
    state.atTitleMenu = true;
    enqueueCombatFeed(state, 'IGNORED', '#fde047', 2.0);
    enqueueSystemToastFeed(state, 'IGNORED', '#e2e8f0', 2.0);
    assert.equal(state.combatFeed.length, 0);
    assert.equal(state.systemToasts.length, 0);
    state.atTitleMenu = false;

    // Combat feed caps at 5
    for (let i = 1; i <= 7; i++) {
      enqueueCombatFeed(state, `HIT ${i}`, '#fde047', 1.0);
    }
    assert.equal(state.combatFeed.length, 5);
    assert.equal(state.combatFeed[0].label, 'HIT 3');
    assert.equal(state.combatFeed[4].label, 'HIT 7');

    // System toast feed caps at 4 and dedupes rapid identical tail entries
    enqueueSystemToastFeed(state, 'MSG A', '#e2e8f0', 2.0);
    enqueueSystemToastFeed(state, 'MSG A', '#e2e8f0', 2.0);
    assert.equal(state.systemToasts.length, 1);
    for (let i = 1; i <= 5; i++) {
      enqueueSystemToastFeed(state, `MSG ${i}`, '#e2e8f0', 1.5);
    }
    assert.equal(state.systemToasts.length, 4);
    assert.equal(state.systemToasts[3].label, 'MSG 5');

    // tickPickupToasts mirrors new toastText once and decays all 3 feeds
    state.toastText = 'SECTOR ENTERED';
    state.toastTimer = 2.0;
    tickPickupToasts(state, 0.5);
    assert.ok(state.systemToasts.some((item) => item.label === 'SECTOR ENTERED'));
    assert.equal(state.pickupToasts.length, 0);
    const mirroredCount = state.systemToasts.filter((item) => item.label === 'SECTOR ENTERED').length;
    tickPickupToasts(state, 0.6);
    assert.equal(state.systemToasts.filter((item) => item.label === 'SECTOR ENTERED').length, mirroredCount);
    assert.equal(state.combatFeed.length, 0);

    // Expire remaining system toasts
    tickPickupToasts(state, 3.0);
    assert.equal(state.systemToasts.length, 0);

    // Motion scrolls upward (negative translateY) and fades toward 0
    const start = computeFeedMotion(2.0, 2.0, 26);
    const mid = computeFeedMotion(1.0, 2.0, 26);
    const end = computeFeedMotion(0.0, 2.0, 26);
    assert.equal(start.translateY, 0);
    assert.ok(mid.translateY < 0 && mid.translateY > end.translateY);
    assert.equal(end.translateY, -26);
    assert.equal(end.opacity, 0);
    assert.ok(mid.opacity > 0 && mid.opacity < 1);

    // Flipped motion scrolls downward (positive translateY) and fades toward 0
    const downMid = computeFeedMotion(1.0, 2.0, 26, 'down');
    const downEnd = computeFeedMotion(0.0, 2.0, 26, 'down');
    assert.ok(downMid.translateY > 0 && downMid.translateY < downEnd.translateY);
    assert.equal(downEnd.translateY, 26);
    assert.equal(downEnd.opacity, 0);
  });

  await t.test('resolveSkillWeaponHeaderGroups groups single 2H, dual shield/aux, split aux+item, and inactive 1H cleanly', () => {
    const names = {
      gladius_boltcaster: 'Gladius Boltcaster',
      great_halberd: 'Great Halberd',
      kite_shield: 'Iron Kite Shield',
      missile_pod: 'Micro-Missile Pod',
      repair_charge: 'Repair Charge',
      twin_blade: 'Twin Blade',
    };
    const resolveName = (id) => names[id] || id;

    // 1. Single 2H weapon -> 1 header containing all 5 skills
    const single2H = resolveSkillWeaponHeaderGroups({
      slot1Id: 'great_halberd',
      primaryName: 'Great Halberd',
      skillSlots: [
        makeSkill({ slotIndex: 1, cooldownKey: 'wpn:great_halberd:s0' }),
        makeSkill({ slotIndex: 2, cooldownKey: 'wpn:great_halberd:s1' }),
        makeSkill({ slotIndex: 3, cooldownKey: 'wpn:great_halberd:s2' }),
        makeSkill({ slotIndex: 4, cooldownKey: 'wpn:great_halberd:s3' }),
        makeSkill({ slotIndex: 5, cooldownKey: 'wpn:great_halberd:s4' }),
      ],
      resolveEquipmentName: resolveName,
    });
    assert.equal(single2H.length, 1);
    assert.equal(single2H[0].label, 'Great Halberd');
    assert.equal(single2H[0].slots.length, 5);

    // 2. Primary + Side Shield -> 2 headers (primary 1-3, shield 4-5)
    const withShield = resolveSkillWeaponHeaderGroups({
      slot1Id: 'gladius_boltcaster',
      primaryName: 'Gladius Boltcaster',
      skillSlots: [
        makeSkill({ slotIndex: 1, cooldownKey: 'wpn:gladius_boltcaster:s0' }),
        makeSkill({ slotIndex: 2, cooldownKey: 'wpn:gladius_boltcaster:s1' }),
        makeSkill({ slotIndex: 3, cooldownKey: 'wpn:gladius_boltcaster:s2' }),
        makeSkill({ slotIndex: 4, cooldownKey: 'wpn:kite_shield:s3', sourceSlotName: 'Side Shield: Iron Kite Shield [Skill 4]' }),
        makeSkill({ slotIndex: 5, cooldownKey: 'wpn:kite_shield:s4', sourceSlotName: 'Side Shield: Iron Kite Shield [Skill 5]' }),
      ],
      resolveEquipmentName: resolveName,
    });
    assert.equal(withShield.length, 2);
    assert.equal(withShield[0].label, 'Gladius Boltcaster');
    assert.equal(withShield[0].slots.length, 3);
    assert.equal(withShield[1].label, 'Iron Kite Shield');
    assert.equal(withShield[1].tone, 'side');
    assert.equal(withShield[1].slots.length, 2);

    // 3. Split: Back Launcher (Skill 4) + Consumable Item (Skill 5) -> 3 headers
    const splitAuxItem = resolveSkillWeaponHeaderGroups({
      slot1Id: 'gladius_boltcaster',
      primaryName: 'Gladius Boltcaster',
      skillSlots: [
        makeSkill({ slotIndex: 1, cooldownKey: 'wpn:gladius_boltcaster:s0' }),
        makeSkill({ slotIndex: 2, cooldownKey: 'wpn:gladius_boltcaster:s1' }),
        makeSkill({ slotIndex: 3, cooldownKey: 'wpn:gladius_boltcaster:s2' }),
        makeSkill({ slotIndex: 4, cooldownKey: 'wpn_aux:missile_pod:s3', sourceSlotName: 'Back Launcher: Micro-Missile Pod [Skill 4]' }),
        makeSkill({ slotIndex: 5, cooldownKey: 'item:repair_charge', sourceCategory: 'belt', itemId: 'repair_charge', sourceSlotName: 'Side Consumable: Repair Charge [Skill 5]' }),
      ],
      resolveEquipmentName: resolveName,
    });
    assert.equal(splitAuxItem.length, 3);
    assert.equal(splitAuxItem[1].label, 'Micro-Missile Pod');
    assert.equal(splitAuxItem[1].tone, 'aux');
    assert.equal(splitAuxItem[2].label, 'Repair Charge');
    assert.equal(splitAuxItem[2].tone, 'item');

    // 4. Inactive 1H Slots 4-5 -> showHeader is false on second section
    const inactive1H = resolveSkillWeaponHeaderGroups({
      slot1Id: 'twin_blade',
      primaryName: 'Twin Blade',
      skillSlots: [
        makeSkill({ slotIndex: 1, cooldownKey: 'wpn:twin_blade:s0' }),
        makeSkill({ slotIndex: 2, cooldownKey: 'wpn:twin_blade:s1' }),
        makeSkill({ slotIndex: 3, cooldownKey: 'wpn:twin_blade:s2' }),
        makeSkill({ id: 'none', slotIndex: 4, cooldownKey: 'none_ac4', available: false }),
        makeSkill({ id: 'none', slotIndex: 5, cooldownKey: 'none_ac5', available: false }),
      ],
      resolveEquipmentName: resolveName,
    });
    assert.equal(inactive1H.length, 2);
    assert.equal(inactive1H[0].showHeader, true);
    assert.equal(inactive1H[1].showHeader, false);
    assert.equal(inactive1H[1].slots.length, 2);
  });
});

