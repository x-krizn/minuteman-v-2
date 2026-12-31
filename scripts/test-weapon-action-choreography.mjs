/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import esbuild from 'esbuild';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

async function loadModule(entryRelPath) {
  const outFile = path.join(
    os.tmpdir(),
    `orion-choreo-${path.basename(entryRelPath).replace(/\W+/g, '-')}-${process.pid}-${Date.now()}.mjs`
  );
  await esbuild.build({
    entryPoints: [path.resolve(entryRelPath)],
    bundle: true,
    platform: 'node',
    format: 'esm',
    outfile: outFile,
    logLevel: 'silent',
    external: ['react', 'react-dom'],
  });
  const mod = await import(pathToFileURL(outFile).href);
  fs.unlinkSync(outFile);
  return mod;
}

const choreo = await loadModule('src/cartridges/orion/systems/combat/actionChoreography.ts');
const comboMod = await loadModule('src/cartridges/orion/database/equipment/weapons/comboChoreography.ts');

test('every ActionEffectStyle has a valid, distinct 3-phase choreography spec and hit-feel weights', () => {
  const styles = [
    'slash',
    'chop',
    'thrust',
    'slam',
    'bash',
    'whirlwind',
    'shockwave',
    'claw_bite',
    'volley',
  ];

  for (const s of styles) {
    const spec = choreo.getActionHitFeelSpec(s);
    assert.equal(spec.style, s);
    assert.ok(spec.snapEndFrac > 0 && spec.snapEndFrac < spec.holdEndFrac);
    assert.ok(spec.holdEndFrac < 1);
    assert.ok(spec.hitstopScale > 0.5 && spec.hitstopScale <= 2.0);
    assert.ok(spec.impulseScale > 0.5 && spec.impulseScale <= 2.0);
  }

  assert.ok(
    choreo.getActionHitFeelSpec('slam').hitstopScale >
      choreo.getActionHitFeelSpec('chop').hitstopScale,
    'slam should have heavier hitstop than chop'
  );
  assert.ok(
    choreo.getActionHitFeelSpec('chop').hitstopScale >
      choreo.getActionHitFeelSpec('slash').hitstopScale,
    'chop should have heavier hitstop than slash'
  );
  assert.ok(
    choreo.getActionHitFeelSpec('bash').impulseScale >
      choreo.getActionHitFeelSpec('slash').impulseScale,
    'bash should push harder than slash'
  );
  assert.equal(choreo.getActionHitFeelSpec('slam').hasGroundImpactAccent, true);
  assert.equal(choreo.getActionHitFeelSpec('chop').hasGroundImpactAccent, true);
  assert.equal(choreo.getActionHitFeelSpec('slash').hasGroundImpactAccent, false);
});

test('computeMovePose25D yields distinct silhouettes for slash, chop, thrust, slam, bash, and whirlwind', () => {
  const slashWind = choreo.computeMovePose25D({
    style: 'slash',
    phase: 'windup',
    phasePct: 1,
    swingParity: 1,
    cardinalDir: 'S',
  });
  const chopWind = choreo.computeMovePose25D({
    style: 'chop',
    phase: 'windup',
    phasePct: 1,
    swingParity: 1,
    cardinalDir: 'S',
  });
  const slamWind = choreo.computeMovePose25D({
    style: 'slam',
    phase: 'windup',
    phasePct: 1,
    swingParity: 1,
    cardinalDir: 'S',
  });
  const thrustWind = choreo.computeMovePose25D({
    style: 'thrust',
    phase: 'windup',
    phasePct: 1,
    swingParity: 1,
    cardinalDir: 'E',
  });

  // Loft hierarchy on windup: slam > chop > slash
  assert.ok(slamWind.slamDropY < chopWind.slamDropY, 'slam winds up higher than chop');
  assert.ok(chopWind.slamDropY < slashWind.slamDropY, 'chop winds up higher than slash');
  assert.ok(thrustWind.thrustOffset < -2.5, 'thrust coils straight back on windup');

  const slashHit = choreo.computeMovePose25D({
    style: 'slash',
    phase: 'attack',
    phasePct: 0.35,
    swingParity: 1,
    cardinalDir: 'S',
  });
  const chopHit = choreo.computeMovePose25D({
    style: 'chop',
    phase: 'attack',
    phasePct: 0.35,
    swingParity: 1,
    cardinalDir: 'S',
  });
  const slamHit = choreo.computeMovePose25D({
    style: 'slam',
    phase: 'attack',
    phasePct: 0.35,
    swingParity: 1,
    cardinalDir: 'S',
  });
  const thrustHit = choreo.computeMovePose25D({
    style: 'thrust',
    phase: 'attack',
    phasePct: 0.35,
    swingParity: 1,
    cardinalDir: 'E',
  });
  const bashHit = choreo.computeMovePose25D({
    style: 'bash',
    phase: 'attack',
    phasePct: 0.35,
    swingParity: 1,
    cardinalDir: 'E',
  });
  const whirlMid = choreo.computeMovePose25D({
    style: 'whirlwind',
    phase: 'attack',
    phasePct: 0.5,
    swingParity: 1,
    cardinalDir: 'S',
  });

  assert.ok(Math.abs(slashHit.lateralSweepX) > Math.abs(chopHit.lateralSweepX), 'slash sweeps wider laterally than chop');
  assert.ok(chopHit.slamDropY > slashHit.slamDropY, 'chop drops downward more than slash');
  assert.ok(slamHit.slamDropY > chopHit.slamDropY, 'slam plunges deeper than chop');
  assert.ok(thrustHit.thrustOffset > bashHit.thrustOffset, 'thrust reaches further straight ahead than bash');
  assert.ok(Math.abs(whirlMid.swingRot) > Math.PI * 0.8, 'whirlwind rotates smoothly through full arc');
});

test('explicit trail.style beats weapon archetype overrides across VFX modes', () => {
  assert.equal(choreo.resolveAuthoritativeTrailStyle('slash', 'needle_thrust'), 'slash');
  assert.equal(choreo.resolveAuthoritativeTrailStyle('chop', 'shock_ticks'), 'chop');
  assert.equal(choreo.resolveAuthoritativeTrailStyle('slam', 'shield_brace'), 'slam');
  assert.equal(choreo.resolveAuthoritativeTrailStyle('bash', 'muzzle_flash'), 'bash');
  assert.equal(choreo.resolveAuthoritativeTrailStyle('whirlwind', 'blast_frag'), 'whirlwind');

  // Fallback only when style is undefined
  assert.equal(choreo.resolveAuthoritativeTrailStyle(undefined, 'needle_thrust'), 'thrust');
  assert.equal(choreo.resolveAuthoritativeTrailStyle(undefined, 'shock_ticks'), 'shockwave');
  assert.equal(choreo.resolveAuthoritativeTrailStyle(undefined, 'shield_brace'), 'bash');

  // Muzzle/bow release graphic strictly gated to volley style
  assert.equal(choreo.shouldUseRangedReleaseGraphic('volley', 'muzzle_flash'), true);
  assert.equal(choreo.shouldUseRangedReleaseGraphic('volley', 'bow_release'), true);
  assert.equal(choreo.shouldUseRangedReleaseGraphic('bash', 'muzzle_flash'), false);
  assert.equal(choreo.shouldUseRangedReleaseGraphic('slam', 'bow_release'), false);
});

test('enemy maneuvers resolve to matching weapon styles', () => {
  assert.equal(choreo.resolveEnemyManeuverMoveStyle('execution_lunge'), 'thrust');
  assert.equal(choreo.resolveEnemyManeuverMoveStyle('counter_lunge'), 'thrust');
  assert.equal(choreo.resolveEnemyManeuverMoveStyle('shield_charge'), 'bash');
  assert.equal(choreo.resolveEnemyManeuverMoveStyle('guard_break_slam'), 'slam');
  assert.equal(choreo.resolveEnemyManeuverMoveStyle('avalanche_surge'), 'slam');
  assert.equal(choreo.resolveEnemyManeuverMoveStyle('radiant_cleave'), 'slash');
  assert.equal(choreo.resolveEnemyManeuverMoveStyle('mire_surge'), 'claw_bite');
  assert.equal(choreo.resolveEnemyManeuverMoveStyle('brood_call'), 'shockwave');
  assert.equal(choreo.resolveEnemyManeuverMoveStyle('suppression_burst'), 'volley');
  assert.equal(choreo.resolveEnemyManeuverMoveStyle(undefined, { isSpearOrPolearm: true }), 'thrust');
  assert.equal(choreo.resolveEnemyManeuverMoveStyle(undefined, { isImpactOrAxe: true }), 'chop');
  assert.equal(choreo.resolveEnemyManeuverMoveStyle(undefined, { isShield: true }), 'bash');
});

test('all weapon categories emit valid combo and ranged muzzle styles matching their archetypes', () => {
  const valid = new Set([
    'slash',
    'chop',
    'thrust',
    'slam',
    'bash',
    'whirlwind',
    'shockwave',
    'claw_bite',
    'volley',
  ]);

  const meleeSpecs = [
    ['Shields', 'buckler', 'light'],
    ['Shields', 'tower', 'heavy'],
    ['Shields', 'scutum', 'heavy'],
    ['Shields', 'heater', 'medium'],
    ['Shields', 'disc', 'light'],
    ['Spears', 'short spear', 'light'],
    ['Spears', 'winged spear', 'medium'],
    ['Spears', 'pike', 'heavy'],
    ['Spears', 'lance', 'heavy'],
    ['Impact & Axes', 'tomahawk', 'light'],
    ['Impact & Axes', 'mace', 'medium'],
    ['Impact & Axes', 'hammer', 'medium'],
    ['Impact & Axes', 'battle axe', 'medium'],
    ['Impact & Axes', 'labrys', 'heavy'],
    ['Blades: Curved', 'wakizashi', 'light'],
    ['Blades: Curved', 'khopesh', 'medium'],
    ['Blades: Curved', 'katana', 'medium'],
    ['Blades: Curved', 'odachi', 'heavy'],
    ['Blades: Straight', 'cinquedea', 'light'],
    ['Blades: Straight', 'falchion', 'medium'],
    ['Blades: Straight', 'zweihander', 'heavy'],
    ['Blades: Straight', 'arming sword', 'medium'],
  ];

  for (const [category, functionalType, weightClass] of meleeSpecs) {
    const seq = comboMod.buildWeaponUniqueComboSequence(
      `test_${functionalType.replace(/\s+/g, '_')}`,
      category,
      functionalType,
      weightClass,
      28,
      0.45,
      0.28,
      0.72
    );
    assert.ok(seq.length >= 2, `${category}/${functionalType} should have >=2 combo steps`);
    for (const step of seq) {
      assert.ok(
        valid.has(step.style),
        `${category}/${functionalType} step "${step.label}" has invalid style "${step.style}"`
      );
    }
    if (category === 'Spears') {
      assert.ok(seq.some((s) => s.style === 'thrust'), `${functionalType} must include a thrust`);
    }
    if (category === 'Shields' && (functionalType === 'tower' || functionalType === 'scutum')) {
      assert.ok(seq.some((s) => s.style === 'bash'), `${functionalType} must include a bash`);
      assert.ok(seq.some((s) => s.style === 'slam'), `${functionalType} must include a slam`);
    }
    if (category === 'Impact & Axes' && functionalType === 'battle axe') {
      assert.deepEqual(
        seq.map((s) => s.style),
        ['chop', 'chop'],
        'battle axe must use chop -> chop shield-split combo'
      );
    }
    if (category === 'Impact & Axes' && functionalType === 'labrys') {
      assert.ok(seq.some((s) => s.style === 'chop'), 'labrys must include a chop');
      assert.ok(seq.some((s) => s.style === 'whirlwind'), 'labrys must include a whirlwind');
    }
  }

  const rangedSpecs = [
    ['Bows', 'long bow', 'medium'],
    ['Bows', 'great bow', 'heavy'],
    ['Casters', 'beam caster', 'medium'],
    ['Casters', 'arc caster', 'medium'],
    ['Casters', 'wave caster', 'medium'],
    ['Casters', 'pulse caster', 'medium'],
    ['Casters', 'blast caster', 'heavy'],
    ['Carriers & Munitions', 'quiver', 'light'],
    ['Carriers & Munitions', 'rack', 'heavy'],
    ['Carriers & Munitions', 'bandolier', 'light'],
  ];

  for (const [category, functionalType, weightClass] of rangedSpecs) {
    const prof = comboMod.resolveRangedBasicShotProfile(
      `test_${functionalType.replace(/\s+/g, '_')}`,
      category,
      functionalType,
      weightClass
    );
    assert.ok(
      valid.has(prof.muzzleStyle),
      `${category}/${functionalType} has invalid muzzleStyle "${prof.muzzleStyle}"`
    );
  }
});
