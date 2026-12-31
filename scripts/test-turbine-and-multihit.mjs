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

async function loadTsModule(entryRelPath) {
  const outFile = path.join(
    os.tmpdir(),
    `orion-tmh-${path.basename(entryRelPath).replace(/\W+/g, '-')}-${process.pid}-${Date.now()}.mjs`
  );
  const stubPlugin = {
    name: 'stub-assets',
    setup(build) {
      build.onResolve({ filter: /soundSystem$/ }, () => ({ path: 'sound-stub', namespace: 'stub' }));
      build.onLoad({ filter: /.*/, namespace: 'stub' }, (args) => {
        if (args.path === 'sound-stub') {
          return {
            contents:
              'export const soundSystem = new Proxy({}, { get: () => () => {} });',
            loader: 'js',
          };
        }
        return { contents: 'export default {};', loader: 'js' };
      });
    },
  };
  await esbuild.build({
    entryPoints: [path.resolve(entryRelPath)],
    bundle: true,
    platform: 'node',
    format: 'esm',
    outfile: outFile,
    logLevel: 'silent',
    external: ['react', 'react-dom'],
    banner: { js: 'globalThis.__globStub = () => ({});' },
    define: { 'import.meta.glob': 'globalThis.__globStub' },
    plugins: [stubPlugin],
  });
  const mod = await import(pathToFileURL(outFile).href);
  fs.unlinkSync(outFile);
  return mod;
}

const chainMod = await loadTsModule('src/cartridges/orion/systems/render/turbineChainRenderer.ts');
const skillBehaviors = await loadTsModule('src/cartridges/orion/systems/combat/skillBehaviors.ts');
const projSys = await loadTsModule('src/cartridges/orion/systems/combat/projectileSystem.ts');

function createMockCtx() {
  const calls = {
    strokes: [],
    lineWidths: [],
    quadCurves: 0,
    rects: [],
  };
  const g = {
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    strokeStyle: '',
    fillStyle: '',
    save() {},
    restore() {},
    beginPath() {},
    moveTo() {},
    lineTo() {},
    quadraticCurveTo() {
      calls.quadCurves++;
    },
    setLineDash() {},
    stroke() {
      calls.lineWidths.push(this.lineWidth);
      calls.strokes.push(this.strokeStyle);
    },
    fillRect(_x, _y, w, h) {
      calls.rects.push({ w, h });
    },
  };
  return { g, calls };
}

test('turbine chain renderer uses hairline widths and smooth curves across all 3 VFX styles', () => {
  const state = { x: 80, y: 72, z: 0, dir: 'E', faceX: 1, faceY: 0 };
  const hand = chainMod.resolvePilotWeaponHandOffset(state);
  assert.ok(hand.dx > 2, 'hand anchor should shift toward facing weapon hand');

  const proj = {
    x: 130,
    y: 58,
    z: 6,
    color: '#f97316',
    tetherCurveSign: 1,
    tetherTrailPoints: [
      { x: 84, y: 70, z: 6 },
      { x: 96, y: 52, z: 6 },
      { x: 114, y: 49, z: 6 },
      { x: 126, y: 54, z: 6 },
    ],
  };

  // Classic
  {
    const { g, calls } = createMockCtx();
    chainMod.drawThinCurvedTurbineChain(g, proj, state, 'classic', 0.7);
    assert.ok(calls.quadCurves > 0, 'classic chain should follow curved breadcrumbs');
    assert.ok(Math.max(...calls.lineWidths) <= 1.1, 'classic chain must stay thin (<= 1.1px)');
    assert.ok(calls.rects.every((r) => r.w <= 1.0 && r.h <= 1.0), 'classic links must be fine 1px ticks');
  }

  // Tactical
  {
    const { g, calls } = createMockCtx();
    chainMod.drawThinCurvedTurbineChain(g, proj, state, 'tactical', 0.7);
    assert.ok(calls.quadCurves > 0, 'tactical chain should follow curved breadcrumbs');
    assert.ok(Math.max(...calls.lineWidths) <= 1.0, 'tactical chain must stay thin (<= 1.0px)');
    assert.ok(calls.rects.every((r) => r.w < 1.0 && r.h < 1.0), 'tactical links must be micro ticks');
  }

  // Retro-Modern
  {
    const { g, calls } = createMockCtx();
    chainMod.drawThinCurvedTurbineChain(g, proj, state, 'retro_modern', 0.7);
    assert.equal(calls.lineWidths.length, 0, 'retro-modern chain should use crisp pixel steps with no thick stroke');
    assert.ok(calls.rects.length >= 6, 'retro-modern chain should plot pixels along the curved path');
    assert.ok(calls.rects.every((r) => r.w === 1 && r.h === 1), 'retro-modern links must be 1x1 pixels');
  }
});

test('all 3 VFX renderers wire drawThinCurvedTurbineChain with no legacy thick tether blocks', () => {
  for (const rel of [
    'src/cartridges/orion/systems/render/effectsRenderer.ts',
    'src/cartridges/orion/systems/render/tacticalVfxRenderer.ts',
    'src/cartridges/orion/systems/render/retroModernVfxRenderer.ts',
  ]) {
    const src = fs.readFileSync(rel, 'utf8');
    const blockMatch = src.match(/if\s*\(p\.isTetheredBlade\)\s*\{[\s\S]*?\}/);
    assert.ok(blockMatch, `${rel} must contain an isTetheredBlade render branch`);
    assert.match(blockMatch[0], /drawThinCurvedTurbineChain/, `${rel} must delegate to drawThinCurvedTurbineChain`);
    assert.doesNotMatch(blockMatch[0], /lineWidth\s*=\s*2/, `${rel} tether block must not use thick 2px+ lineWidth`);
    assert.doesNotMatch(blockMatch[0], /fillRect\(lx\s*-\s*1,\s*ly\s*-\s*1,\s*2,\s*2\)/, `${rel} tether block must not draw chunky 2x2 blocks`);
  }
});

test('multi-hit planner preserves exact split counts, styles, flips, and weight-paced pauses', () => {
  assert.ok(
    skillBehaviors.resolveMultiHitWeightDelaySec('light', false) <
      skillBehaviors.resolveMultiHitWeightDelaySec('medium', false)
  );
  assert.ok(
    skillBehaviors.resolveMultiHitWeightDelaySec('medium', false) <
      skillBehaviors.resolveMultiHitWeightDelaySec('heavy', false)
  );
  assert.ok(
    skillBehaviors.resolveMultiHitWeightDelaySec('medium', true) >
      skillBehaviors.resolveMultiHitWeightDelaySec('medium', false)
  );

  // 3-hit melee finisher: Heart-Seeker Flurry (18 + 18 + 25 dmg)
  const stiletto = {
    id: 'test_stiletto',
    name: 'Stiletto',
    category: 'Blades: Straight',
    functionalType: 'Stiletto',
    equipmentRole: 'melee',
    weightClass: 'light',
    primaryDamageType: 'Pierce',
  };
  const heartSeeker = {
    slot: 4,
    name: 'Heart-Seeker Flurry',
    description: 'Short forward blink into triple-stab (18 + 18 + 25 dmg).',
    damage: 61,
    damageType: 'Pierce',
    range: 34,
  };
  const hsProfile = skillBehaviors.resolveSkillBehaviorProfile(stiletto, heartSeeker, 4);
  const hsPlan = skillBehaviors.resolveMultiHitActionPlan(stiletto, heartSeeker, 4, 61, hsProfile);
  assert.ok(hsPlan && hsPlan.length === 3, 'Heart-Seeker Flurry must produce 3 distinct steps');
  assert.deepEqual(hsPlan.map((s) => s.damage), [18, 18, 25]);
  assert.deepEqual(hsPlan.map((s) => s.flipDir), [false, true, false]);
  assert.ok(hsPlan[1].delayFromPrevSec > 0 && hsPlan[2].delayFromPrevSec > hsPlan[1].delayFromPrevSec);

  // 2-stage transition melee skill: thrust -> slash
  const seamRip = {
    slot: 2,
    name: 'Double Seam-Rip',
    description: 'Fast 2-hit thrust -> slash (20 + 19 dmg) with +4 THR pierce.',
    damage: 39,
    damageType: 'Pierce',
    range: 34,
  };
  const srProfile = skillBehaviors.resolveSkillBehaviorProfile(stiletto, seamRip, 2);
  const srPlan = skillBehaviors.resolveMultiHitActionPlan(stiletto, seamRip, 2, 39, srProfile);
  assert.ok(srPlan && srPlan.length === 2, 'Double Seam-Rip must produce 2 distinct steps');
  assert.deepEqual(srPlan.map((s) => s.style), ['thrust', 'slash']);
  assert.deepEqual(srPlan.map((s) => s.damage), [20, 19]);

  // 2-stage heavy transition: slash -> chop
  const cleaver = { ...stiletto, id: 'test_cleaver', functionalType: 'Cleaver', weightClass: 'heavy' };
  const meatCleaver = {
    slot: 4,
    name: 'Meat-Cleaver Drop',
    description: 'Heavy two-stage slash -> chop (26 + 40 dmg) shattering poise.',
    damage: 66,
    damageType: 'Impact',
    range: 36,
  };
  const mcProfile = skillBehaviors.resolveSkillBehaviorProfile(cleaver, meatCleaver, 4);
  const mcPlan = skillBehaviors.resolveMultiHitActionPlan(cleaver, meatCleaver, 4, 66, mcProfile);
  assert.ok(mcPlan && mcPlan.length === 2, 'Meat-Cleaver Drop must produce 2 distinct steps');
  assert.deepEqual(mcPlan.map((s) => s.style), ['slash', 'chop']);
  assert.deepEqual(mcPlan.map((s) => s.damage), [26, 40]);
  assert.ok(mcPlan[1].delayFromPrevSec > srPlan[1].delayFromPrevSec, 'heavy pauses must exceed light pauses');

  // Ranged multi-hit burst/salvo
  const rack = {
    id: 'test_rack',
    name: 'Avalanche Rack',
    category: 'Ordnance',
    functionalType: 'Rack',
    equipmentRole: 'ranged',
    weightClass: 'heavy',
    primaryDamageType: 'Blast',
  };
  const rocketSalvo = {
    slot: 2,
    name: 'Rocket Saturation Salvo',
    description: '4-rocket unguided dorsal saturation salvo dealing 15 Blast damage per warhead.',
    damage: 60,
    damageType: 'Blast',
    ammoCount: 4,
  };
  const rkProfile = skillBehaviors.resolveSkillBehaviorProfile(rack, rocketSalvo, 2);
  const rkPlan = skillBehaviors.resolveMultiHitActionPlan(rack, rocketSalvo, 2, 60, rkProfile);
  assert.ok(rkPlan && rkPlan.length === 4, 'ranged 4-rocket salvo must produce 4 staggered shots');
  assert.ok(rkPlan.every((s) => s.style === 'volley'));
  assert.equal(rkPlan.reduce((sum, s) => sum + s.damage, 0), 60);

  // Tethered turbine blade & single-hit skills return null
  const khopesh = { ...stiletto, id: 's2_turbine_khopesh', functionalType: 'Khopesh' };
  const chainWhip = {
    slot: 1,
    name: 'Chain-Whip Lash',
    description: 'Launches the chained khopesh blade.',
    damage: 31,
    damageType: 'Pierce',
  };
  const cwProfile = skillBehaviors.resolveSkillBehaviorProfile(khopesh, chainWhip, 1);
  assert.equal(skillBehaviors.resolveMultiHitActionPlan(khopesh, chainWhip, 1, 31, cwProfile), null);
});

test('tethered turbine blade updates curved breadcrumbs and pending multi-hit steps clear on room change', () => {
  const state = {
    room: 'room_a',
    x: 60,
    y: 60,
    z: 0,
    dir: 'E',
    faceX: 1,
    faceY: 0,
    frame: { integrity: 100, maxIntegrity: 100 },
    enemies: [],
    projectiles: [
      {
        x: 68,
        y: 60,
        z: 6,
        vx: 150,
        vy: 0,
        vz: 0,
        damage: 20,
        damageType: 'Pierce',
        isPlayer: true,
        life: 2.0,
        initialLife: 2.0,
        radius: 6,
        color: '#f97316',
        isTetheredBlade: true,
        tetherReturnPhase: 'outbound',
        tetherMaxRangePx: 80,
        tetherCurveSign: 1,
        tetherAngularVel: 3.0,
        tetherTrailPoints: [{ x: 64, y: 58, z: 6 }],
        tetherLastSampleX: 68,
        tetherLastSampleY: 60,
        tetherElapsedSec: 0,
      },
    ],
    bladeTrails: [],
    particles: [],
    pendingMultiHitSteps: [
      {
        delaySec: 0.05,
        originRoom: 'room_a',
        weaponId: 'test_stiletto',
        slot: 4,
        kind: 'melee',
        stepIndex: 1,
        totalSteps: 3,
        isFinisher: false,
        damage: 18,
        damageType: 'Pierce',
        style: 'thrust',
        flipDir: true,
        angleOffsetRad: 0.2,
        reachPx: 32,
        arcSpanRad: Math.PI * 0.3,
        trailColor: '#38bdf8',
        coreColor: '#ffffff',
        stunSec: 0.4,
        knockbackDist: 6,
        extraArmorDent: 2,
      },
    ],
  };
  const ctx = {
    spawnParticles() {},
    say() {},
  };

  // Step projectile physics forward so it curves & records breadcrumbs
  projSys.updateProjectiles({ room_a: ['....................'] }, state, ctx, 0.05);
  projSys.updateProjectiles({ room_a: ['....................'] }, state, ctx, 0.05);
  const p = state.projectiles[0];
  assert.ok(p, 'tethered blade should remain active outbound');
  assert.ok(p.vy > 0, 'angular velocity must curve the blade away from straight horizontal flight');
  assert.ok(p.tetherTrailPoints.length >= 2, 'curved flight must record chain breadcrumbs');

  // Tick pending multi-hit step -> executes distinct trail and flips swing polarity
  projSys.updatePendingMultiHitSteps(state, ctx, 0.06);
  assert.equal(state.pendingMultiHitSteps.length, 0);
  assert.equal(state.bladeTrails.length, 1);
  assert.equal(state.bladeTrails[0].flipDir, true);
  assert.equal(state.activeSwingFlip, true);

  // Room change clears stale pending multi-hit steps safely
  state.pendingMultiHitSteps.push({
    delaySec: 0.1,
    originRoom: 'room_a',
    weaponId: 'test_stiletto',
    slot: 4,
    kind: 'melee',
    stepIndex: 2,
    totalSteps: 3,
    isFinisher: true,
    damage: 25,
    damageType: 'Pierce',
    style: 'thrust',
    flipDir: false,
    angleOffsetRad: 0,
    reachPx: 36,
    arcSpanRad: Math.PI * 0.3,
    trailColor: '#38bdf8',
    coreColor: '#ffffff',
    stunSec: 0.8,
    knockbackDist: 10,
    extraArmorDent: 4,
  });
  state.room = 'room_b';
  projSys.updatePendingMultiHitSteps(state, ctx, 0.12);
  assert.equal(state.pendingMultiHitSteps.length, 0);
  assert.equal(state.bladeTrails.length, 1, 'stale step from old room must not fire after room change');
});
