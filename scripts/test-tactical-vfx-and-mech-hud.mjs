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
    const tacticalVfx = await server.ssrLoadModule(
      '/src/cartridges/orion/systems/render/tacticalVfxRenderer.ts'
    );
    const retroModernVfx = await server.ssrLoadModule(
      '/src/cartridges/orion/systems/render/retroModernVfxRenderer.ts'
    );
    return { server, graphics, tacticalVfx, retroModernVfx };
  } catch (err) {
    await server.close();
    throw err;
  }
}

test('Tactical VFX preset, settings toggles, tapered beam geometry, and weapon×damage profiles', async (t) => {
  const { server, graphics, tacticalVfx, retroModernVfx } = await loadModules();
  t.after(async () => {
    await server.close();
  });

  const {
    applyOrionGraphicsPreset,
    ORION_GRAPHICS_PRESETS,
    resetOrionGraphicsSettings,
    sanitizeOrionGraphicsSettings,
    updateOrionGraphicsSettings,
  } = graphics;

  const {
    clampTacticalProjectileLightRadius,
    computeTacticalBeamGeometry,
    inferDamageTypeFromContext,
    inferVfxWeaponCategory,
    resolveTacticalVfxProfile,
  } = tacticalVfx;

  const {
    clampRetroModernProjectileLightRadius,
    computeRetroModernExplosionPhase,
    quantizeArcadeFrame,
  } = retroModernVfx;

  await t.test('legacy saved graphics settings default vfxProfile and hudStyle to classic', () => {
    const sanitized = sanitizeOrionGraphicsSettings({
      preset: 'high',
      effectsScale: 3,
      bloomIntensity: 1.15,
    });
    assert.equal(sanitized.vfxProfile, 'classic');
    assert.equal(sanitized.hudStyle, 'classic');
    assert.equal(sanitized.mechHudScale, 1.0);
    assert.equal(sanitized.mechHudOpacity, 0.9);
    assert.equal(sanitized.preset, 'high');

    const clamped = sanitizeOrionGraphicsSettings({
      mechHudScale: 9.0,
      mechHudOpacity: 0.01,
    });
    assert.equal(clamped.mechHudScale, 1.6);
    assert.equal(clamped.mechHudOpacity, 0.2);
  });

  await t.test('tactical preset enables grounded tactical VFX and mech HUD while preserving devModeEnabled', () => {
    resetOrionGraphicsSettings();
    updateOrionGraphicsSettings({ devModeEnabled: true });
    const tac = applyOrionGraphicsPreset('tactical');
    assert.equal(tac.preset, 'tactical');
    assert.equal(tac.vfxProfile, 'tactical');
    assert.equal(tac.hudStyle, 'mech');
    assert.equal(tac.devModeEnabled, true);
    assert.ok(tac.bloomIntensity < ORION_GRAPHICS_PRESETS.high.bloomIntensity);
    resetOrionGraphicsSettings();
    updateOrionGraphicsSettings({ devModeEnabled: false });
  });

  await t.test('independent vfxProfile and hudStyle switches produce custom preset cleanly', () => {
    applyOrionGraphicsPreset('high');
    const onlyVfx = updateOrionGraphicsSettings({ vfxProfile: 'tactical' });
    assert.equal(onlyVfx.preset, 'custom');
    assert.equal(onlyVfx.vfxProfile, 'tactical');
    assert.equal(onlyVfx.hudStyle, 'classic');

    const onlyHud = updateOrionGraphicsSettings({ hudStyle: 'mech' });
    assert.equal(onlyHud.preset, 'custom');
    assert.equal(onlyHud.vfxProfile, 'tactical');
    assert.equal(onlyHud.hudStyle, 'mech');
    resetOrionGraphicsSettings();
  });

  await t.test('computeTacticalBeamGeometry strictly clamps narrow tapered beam dimensions', () => {
    const normal = computeTacticalBeamGeometry({ beamLengthPx: 34, radius: 4 });
    const huge = computeTacticalBeamGeometry({ beamLengthPx: 120, radius: 24 });

    assert.ok(normal.outerHalfWidthPx >= 0.45 && normal.outerHalfWidthPx <= 0.95);
    assert.ok(normal.coreHalfWidthPx >= 0.22 && normal.coreHalfWidthPx <= 0.48);
    assert.ok(normal.coreHalfWidthPx < normal.outerHalfWidthPx);
    assert.ok(huge.outerHalfWidthPx <= 0.95);
    assert.ok(huge.coreHalfWidthPx <= 0.48);
    assert.ok(huge.tipFlareHalfPx <= 1.8);
    assert.ok(huge.lengthPx <= 54);
  });

  await t.test('clampTacticalProjectileLightRadius constrains beam and munition bloom washes', () => {
    const beamLight = clampTacticalProjectileLightRadius({
      lightRadius: 48,
      visualShape: 'beam',
      damageType: 'Beam',
    });
    const boltLight = clampTacticalProjectileLightRadius({
      lightRadius: 30,
      visualShape: 'bolt',
      damageType: 'Pierce',
    });
    const blastLight = clampTacticalProjectileLightRadius({
      lightRadius: 40,
      visualShape: 'blast_shell',
      damageType: 'Blast',
    });
    assert.ok(beamLight <= 14);
    assert.ok(boltLight <= 10);
    assert.ok(blastLight <= 22);
  });

  await t.test('resolveTacticalVfxProfile returns distinct grounded signatures across weapon×damage combinations', () => {
    const categories = [
      'blade',
      'spear',
      'axe',
      'blunt',
      'shield',
      'whip',
      'bow',
      'firearm',
      'launcher',
      'caster',
      'natural',
    ];
    const damageTypes = ['Pierce', 'Impact', 'Blast', 'Beam', 'Pulse', 'Wave'];
    const archetypes = new Set();
    const keys = new Set();

    for (const cat of categories) {
      for (const dt of damageTypes) {
        const prof = resolveTacticalVfxProfile(cat, dt);
        assert.ok(prof.lineThicknessPx <= 1.4 && prof.lineThicknessPx >= 0.5);
        assert.ok(prof.coreThicknessPx <= 0.6 && prof.coreThicknessPx >= 0.25);
        keys.add(prof.profileKey);
        archetypes.add(prof.trailArchetype);
      }
    }

    assert.equal(keys.size, categories.length * damageTypes.length);
    assert.ok(archetypes.size >= 9, `Expected >= 9 distinct trail archetypes, got ${archetypes.size}`);
  });

  await t.test('inferVfxWeaponCategory and inferDamageTypeFromContext map representative weapons and shapes', () => {
    assert.equal(inferVfxWeaponCategory({ weaponId: 'gladius_boltcaster' }), 'firearm');
    assert.equal(inferVfxWeaponCategory({ weaponId: 'iron_spear' }), 'spear');
    assert.equal(inferVfxWeaponCategory({ weaponId: 'war_hammer' }), 'blunt');
    assert.equal(inferVfxWeaponCategory({ weaponId: 'longbow' }), 'bow');
    assert.equal(inferVfxWeaponCategory({ weaponId: 'rocket_launcher' }), 'launcher');
    assert.equal(inferVfxWeaponCategory({ weaponId: 'khopesh' }), 'whip');
    assert.equal(inferVfxWeaponCategory({ weaponId: 'kite_shield' }), 'shield');
    assert.equal(inferVfxWeaponCategory({ weaponId: 'battle_axe' }), 'axe');
    assert.equal(inferVfxWeaponCategory({ weaponId: 'aether_staff' }), 'caster');
    assert.equal(inferDamageTypeFromContext({ visualShape: 'beam' }), 'Beam');
    assert.equal(inferDamageTypeFromContext({ visualShape: 'wave' }), 'Wave');
    assert.equal(inferDamageTypeFromContext({ visualShape: 'rocket' }), 'Blast');
  });

  await t.test('retro_modern preset and 3-way VFX toggle preserve HUD settings and devModeEnabled', () => {
    resetOrionGraphicsSettings();
    updateOrionGraphicsSettings({ devModeEnabled: true });
    const sanitized = sanitizeOrionGraphicsSettings({
      preset: 'retro_modern',
      vfxProfile: 'retro_modern',
    });
    assert.equal(sanitized.preset, 'retro_modern');
    assert.equal(sanitized.vfxProfile, 'retro_modern');

    const retro = applyOrionGraphicsPreset('retro_modern');
    assert.equal(retro.preset, 'retro_modern');
    assert.equal(retro.vfxProfile, 'retro_modern');
    assert.equal(retro.hudStyle, 'mech');
    assert.equal(retro.devModeEnabled, true);

    updateOrionGraphicsSettings({ mechHudScale: 1.25, mechHudOpacity: 0.75 });
    const classicVfx = updateOrionGraphicsSettings({ vfxProfile: 'classic' });
    assert.equal(classicVfx.vfxProfile, 'classic');
    assert.equal(classicVfx.hudStyle, 'mech');
    assert.equal(classicVfx.mechHudScale, 1.25);
    assert.equal(classicVfx.mechHudOpacity, 0.75);

    const tacVfx = updateOrionGraphicsSettings({ vfxProfile: 'tactical' });
    assert.equal(tacVfx.vfxProfile, 'tactical');
    assert.equal(tacVfx.hudStyle, 'mech');
    assert.equal(tacVfx.mechHudScale, 1.25);
    assert.equal(tacVfx.mechHudOpacity, 0.75);

    const backToRetro = updateOrionGraphicsSettings({ vfxProfile: 'retro_modern' });
    assert.equal(backToRetro.vfxProfile, 'retro_modern');
    assert.equal(backToRetro.hudStyle, 'mech');
    assert.equal(backToRetro.mechHudScale, 1.25);
    assert.equal(backToRetro.mechHudOpacity, 0.75);

    resetOrionGraphicsSettings();
    updateOrionGraphicsSettings({ devModeEnabled: false });
  });

  await t.test('quantizeArcadeFrame clamps strictly into [0, totalFrames - 1]', () => {
    assert.equal(quantizeArcadeFrame(-0.5, 5), 0);
    assert.equal(quantizeArcadeFrame(0, 5), 0);
    assert.equal(quantizeArcadeFrame(0.99, 5), 4);
    assert.equal(quantizeArcadeFrame(1.5, 5), 4);
    assert.equal(quantizeArcadeFrame(Number.NaN, 5), 0);
  });

  await t.test('computeRetroModernExplosionPhase traverses all 5 Metal Slug phases monotonically', () => {
    const samples = [0.02, 0.25, 0.5, 0.72, 0.92].map((p) =>
      computeRetroModernExplosionPhase(p)
    );
    assert.deepEqual(
      samples.map((s) => s.phase),
      ['flash', 'fireball', 'cauliflower', 'smoke', 'scorch']
    );
    for (let i = 1; i < samples.length; i++) {
      assert.ok(samples[i].frame > samples[i - 1].frame);
    }
    for (const s of samples) {
      assert.ok(Number.isFinite(s.radiusScale) && s.radiusScale > 0);
    }
  });

  await t.test('clampRetroModernProjectileLightRadius bounds beam and blast glow cleanly', () => {
    const beamLight = clampRetroModernProjectileLightRadius({
      lightRadius: 48,
      visualShape: 'beam',
      damageType: 'Beam',
    });
    const blastLight = clampRetroModernProjectileLightRadius({
      lightRadius: 48,
      visualShape: 'blast_shell',
      damageType: 'Blast',
    });
    assert.ok(beamLight > 0 && beamLight <= 14);
    assert.ok(blastLight > 0 && blastLight <= 26);
  });
});
