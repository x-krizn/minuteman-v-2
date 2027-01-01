/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import assert from 'node:assert/strict';
import esbuild from 'esbuild';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const rootDir = process.cwd();

const stubPlugin = {
  name: 'stub-indirect-aim',
  setup(build) {
    build.onResolve({ filter: /weapons\/index$|\.\.\/\.\.\/database\/equipment\/weapons$/ }, () => ({
      path: 'weapons_index_stub',
      namespace: 'stub',
    }));
    build.onLoad({ filter: /^weapons_index_stub$/, namespace: 'stub' }, () => ({
      contents: `
        export * from ${JSON.stringify(path.resolve('src/cartridges/orion/database/equipment/weapons/builder.ts'))};
        export const LEGACY_WEAPON_ID_ALIASES = {};
        export const WEAPON_REGISTRY = {};
        export const WEAPON_SKILL_ACTIONS = [];
        export function getWeaponDefinition() { return undefined; }
        export function classifyWeaponCombatArchetype() { return { isRanged: true, isCaster: true }; }
        export function isAdvancedEnergyShieldEquipment() { return false; }
        export function isPhysicalShieldEquipment() { return false; }
        export function isLauncherEquipment() { return false; }
        export function isAuxiliaryEquipment() { return false; }
        export function isTrueWeaponEquipment() { return true; }
        export function isOneHandWeapon() { return false; }
        export function isTwoHandWeapon() { return false; }
        export function canBypassTwoHandRestriction() { return false; }
        export function isTwoHandOnlyWeapon() { return false; }
        export function canEquipWeaponInSlot() { return true; }
        export function isBlockingWeapon() { return false; }
      `,
      loader: 'js',
      resolveDir: rootDir,
    }));
  },
};

async function loadModule(entryRelPath) {
  const outFile = path.join(
    os.tmpdir(),
    `orion-indirect-${path.basename(entryRelPath).replace(/\W+/g, '-')}-${process.pid}-${Date.now()}.mjs`
  );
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

const helpersMod = await loadModule('src/cartridges/orion/systems/combat/combatHelpers.ts');
const projMod = await loadModule('src/cartridges/orion/systems/combat/projectileSystem.ts');
const featsMod = await loadModule('src/cartridges/orion/database/progression/canonical_feats.ts');
const graphMod = await loadModule('src/cartridges/orion/ui/satchel/featGraphModel.ts');

function makeEnemy(id, x, y, vx = 0, vy = 0) {
  return {
    id,
    type: 'raider',
    x,
    y,
    z: 0,
    vx,
    vy,
    hurt: 0,
    state: 'idle',
    shields: { current: 10, max: 10, regenDelay: 0, active: true, overloaded: false },
    armor: { durability: 40, maxDurability: 40, rating: 4, threshold: 0 },
    frame: { hp: 100, maxHp: 100, integrity: 100, maxIntegrity: 100 },
    stun: 0,
    knockbackVx: 0,
    knockbackVy: 0,
  };
}

function makeBaseState(enemies = [], equippedFeats = [], extras = {}) {
  return {
    x: 100,
    y: 100,
    z: 0,
    dir: 'E',
    faceX: 1,
    faceY: 0,
    room: '-4,0',
    enemies,
    equippedFeats,
    lockedTargetId: null,
    opticMarkTimer: 0,
    projectiles: [],
    particles: [],
    bladeTrails: [],
    activeHazardZones: [],
    delayedOrbitalStrikes: [],
    ...extras,
  };
}

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`PASS: ${name}`);
}

check('resolveIndirectTargetPoint locks onto close target without overshooting', () => {
  const closeEnemy = makeEnemy(101, 148, 100);
  const state = makeBaseState([closeEnemy], [], { lockedTargetId: 101 });
  const sol = helpersMod.resolveIndirectTargetPoint(state, { fallbackDist: 112 });
  assert.equal(sol.targetId, 101);
  assert.ok(Math.abs(sol.x - 148) < 0.01, `Expected x=148, got ${sol.x}`);
  assert.ok(Math.abs(sol.y - 100) < 0.01, `Expected y=100, got ${sol.y}`);
  assert.ok(Math.abs(sol.dist - 48) < 0.01, `Expected dist=48, got ${sol.dist}`);
});

check('resolveIndirectTargetPoint acquires enemy in forward aim cone when unlocked and widens with 5.C1', () => {
  // ~36 degrees off axis: outside baseline ~31 deg cone, inside 5.C1 ~41 deg cone
  const rad = (36 * Math.PI) / 180;
  const dist = 80;
  const angledEnemy = makeEnemy(102, 100 + Math.cos(rad) * dist, 100 + Math.sin(rad) * dist);

  const baseState = makeBaseState([angledEnemy], []);
  const baseSol = helpersMod.resolveIndirectTargetPoint(baseState, { fallbackDist: 96 });
  assert.equal(baseSol.targetId, undefined, 'Baseline cone should not capture ~36° off-axis target');

  const leadState = makeBaseState([angledEnemy], ['ballistic_lead_computer']);
  const leadSol = helpersMod.resolveIndirectTargetPoint(leadState, { fallbackDist: 96 });
  assert.equal(leadSol.targetId, 102, '5.C1 should widen cone to capture ~36° off-axis target');
});

check('getIndirectTrackingFeatProfile scales progressively across 5.C1, 5.C2, 5.C3, and opticMarkTimer', () => {
  const p0 = helpersMod.getIndirectTrackingFeatProfile(makeBaseState([]));
  const pOptic = helpersMod.getIndirectTrackingFeatProfile(makeBaseState([], [], { opticMarkTimer: 2 }));
  const p1 = helpersMod.getIndirectTrackingFeatProfile(makeBaseState([], ['ballistic_lead_computer']));
  const p2 = helpersMod.getIndirectTrackingFeatProfile(makeBaseState([], ['terminal_guidance_link']));
  const p3 = helpersMod.getIndirectTrackingFeatProfile(makeBaseState([], ['orbital_ballistics_suite']));
  const p1Optic = helpersMod.getIndirectTrackingFeatProfile(
    makeBaseState([], ['ballistic_lead_computer'], { opticMarkTimer: 2 })
  );

  assert.equal(p0.leadRatio, 0);
  assert.equal(pOptic.leadRatio, 0.35);
  assert.equal(p1.leadRatio, 0.55);
  assert.equal(p1.maxLeadPx, 42);
  assert.equal(p1.indirectSpeedMult, 1.1);
  assert.equal(p1.homingStrengthBonus, 0);
  assert.equal(p1Optic.leadRatio, 0.8);
  assert.equal(p1Optic.maxLeadPx, 64);

  assert.equal(p2.leadRatio, 0.9);
  assert.equal(p2.maxLeadPx, 68);
  assert.equal(p2.homingStrengthBonus, 2.4);
  assert.equal(p2.orbitalTrackingSpeedPx, 38);
  assert.equal(p2.stormSeekSpeedPx, 20);
  assert.equal(p2.blastRadiusMult, 1.0);

  assert.equal(p3.leadRatio, 1.0);
  assert.equal(p3.maxLeadPx, 88);
  assert.equal(p3.homingStrengthBonus, 4.2);
  assert.equal(p3.orbitalTrackingSpeedPx, 68);
  assert.equal(p3.stormSeekSpeedPx, 36);
  assert.equal(p3.blastRadiusMult, 1.12);
});

check('resolveIndirectTargetPoint leads moving target with Branch C feats and clamps maxLeadPx', () => {
  const moving = makeEnemy(103, 160, 100, 0, 120);
  const state = makeBaseState([moving], ['terminal_guidance_link'], { lockedTargetId: 103 });
  const sol = helpersMod.resolveIndirectTargetPoint(state, { leadTimeSec: 0.5 });
  assert.equal(sol.targetId, 103);
  // 120 * 0.5 * 0.9 = 54px lead (< 68px clamp)
  assert.ok(sol.y > 145 && sol.y < 160, `Expected led y around 154, got ${sol.y}`);

  const dashing = makeEnemy(104, 160, 100, 0, 600);
  const dashState = makeBaseState([dashing], ['ballistic_lead_computer'], { lockedTargetId: 104 });
  const dashSol = helpersMod.resolveIndirectTargetPoint(dashState, { leadTimeSec: 0.5 });
  assert.ok(Math.abs(dashSol.y - 142) < 1.5, `Expected lead clamped to +42px (y~142), got ${dashSol.y}`);
});

check('solveIndirectLobFlight + updateProjectiles lands parabolic lob at z=2 and triggers onImpact', () => {
  const dist = 72;
  const lob = helpersMod.solveIndirectLobFlight(dist, 120, 10);
  assert.ok(lob.flightTimeSec > 0 && lob.flightTimeSec <= 1.2);
  assert.ok(Math.abs(lob.speedPx * lob.flightTimeSec - dist) < 0.01);

  let impactedAt = null;
  const state = makeBaseState([]);
  state.projectiles.push({
    id: 'p_lob',
    x: 100,
    y: 100,
    z: lob.lobStartZ,
    vx: lob.speedPx,
    vy: 0,
    vz: 0,
    damage: 30,
    damageType: 'Blast',
    radius: 6,
    color: '#fb923c',
    isPlayer: true,
    life: lob.flightTimeSec,
    initialLife: lob.flightTimeSec,
    isIndirectLob: true,
    lobStartZ: lob.lobStartZ,
    lobArcHeight: lob.lobArcHeight,
    onImpact: (x, y, z) => {
      impactedAt = { x, y, z };
    },
  });
  const ctx = {
    spawnParticles() {},
    addFloatingText() {},
    playHitstop() {},
    addShake() {},
  };

  const rooms = { '-4,0': Array.from({ length: 24 }, () => '.'.repeat(24)) };
  // Mid-flight step should rise above z=2
  const halfDt = lob.flightTimeSec * 0.5;
  projMod.updateProjectiles(rooms, state, ctx, halfDt);
  assert.equal(state.projectiles.length, 1);
  assert.ok(state.projectiles[0].z > lob.lobStartZ, 'Mid-flight lob should arc upward');

  // Final step should hit expiry, land at z=2, trigger onImpact near target (172, 100)
  projMod.updateProjectiles(rooms, state, ctx, halfDt + 0.02);
  assert.equal(state.projectiles.length, 0);
  assert.ok(impactedAt !== null, 'Indirect lob must trigger onImpact when life expires');
  assert.ok(Math.abs(impactedAt.x - 172) < 4, `Expected impact x near 172, got ${impactedAt.x}`);
  assert.ok(Math.abs(impactedAt.y - 100) < 1, `Expected impact y near 100, got ${impactedAt.y}`);
  assert.equal(impactedAt.z, 2, 'Indirect lob must land squarely at z=2 on expiry');
});

check('updateHazardZonesAndOrbitalStrikes steers seekSpeedPx storms and locks trackSpeedPx reticles at <=0.15s', () => {
  const target = makeEnemy(0, 160, 140);
  const state = makeBaseState([target]);
  state.activeHazardZones.push({
    id: 'hz_seek',
    kind: 'storm_cloud',
    x: 100,
    y: 100,
    radiusPx: 30,
    remainingSec: 2.0,
    maxDurationSec: 2.0,
    damagePerTick: 8,
    tickIntervalSec: 0.5,
    tickTimer: 0.5,
    pullStrengthPx: 0,
    slowMult: 1,
    vx: 0,
    vy: 0,
    seekSpeedPx: 36,
    color: '#818cf8',
    isPlayer: true,
    damageType: 'Pulse',
  });
  state.delayedOrbitalStrikes.push(
    {
      id: 'orb_tracking',
      x: 100,
      y: 100,
      radiusPx: 32,
      delayRemainingSec: 0.8,
      maxDelaySec: 1.0,
      damage: 25,
      damageType: 'Blast',
      color: '#fde047',
      isPlayer: true,
      kind: 'sky_bolide',
      targetEntityId: 0,
      trackSpeedPx: 68,
    },
    {
      id: 'orb_locked',
      x: 100,
      y: 100,
      radiusPx: 32,
      delayRemainingSec: 0.14,
      maxDelaySec: 1.0,
      damage: 25,
      damageType: 'Blast',
      color: '#fde047',
      isPlayer: true,
      kind: 'sky_bolide',
      targetEntityId: 0,
      trackSpeedPx: 68,
    }
  );
  const ctx = {
    spawnParticles() {},
    addFloatingText() {},
  };

  projMod.updateHazardZonesAndOrbitalStrikes(state, ctx, 0.1);
  const hz = state.activeHazardZones[0];
  assert.ok(hz.x > 100 && hz.y > 100, 'Storm cloud with seekSpeedPx should pursue nearby hostile');

  const orbTracking = state.delayedOrbitalStrikes.find((o) => o.id === 'orb_tracking');
  const orbLocked = state.delayedOrbitalStrikes.find((o) => o.id === 'orb_locked');
  assert.ok(orbTracking.x > 100 && orbTracking.y > 100, 'Orbital reticle should track target when delay > 0.15s');
  assert.equal(orbLocked.x, 100, 'Orbital reticle must stay locked in final 0.15s');
  assert.equal(orbLocked.y, 100, 'Orbital reticle must stay locked in final 0.15s');
});

check('Tree 5 Branch C feats satisfy Rule P-01 costs, prerequisites, and lane grouping', () => {
  const byId = new Map(featsMod.CANONICAL_FRAME_FEAT_CATALOG.map((s) => [s.id, s]));
  const c1 = byId.get('ballistic_lead_computer');
  const c2 = byId.get('terminal_guidance_link');
  const c3 = byId.get('orbital_ballistics_suite');

  const sumGems = (f) => f.gemSockets.reduce((acc, g) => acc + g.count, 0);

  assert.ok(c1 && c2 && c3, 'All three Branch C feats must exist');
  assert.equal(c1.nodeCode, '5.C1');
  assert.equal(c1.tier, 'II');
  assert.equal(sumGems(c1), 1);
  assert.equal(c1.prerequisiteFeatId, 'anchored_focus');

  assert.equal(c2.nodeCode, '5.C2');
  assert.equal(c2.tier, 'III');
  assert.equal(sumGems(c2), 2);
  assert.equal(c2.prerequisiteFeatId, 'ballistic_lead_computer');

  assert.equal(c3.nodeCode, '5.C3');
  assert.equal(c3.tier, 'IV');
  assert.equal(sumGems(c3), 2);
  assert.equal(c3.prerequisiteFeatId, 'terminal_guidance_link');

  const tree5Nodes = featsMod.CANONICAL_FRAME_FEAT_CATALOG.filter((s) => s.catalogGroup === 'tree_5').map((s) => ({
    feat: s,
    tier: s.tier,
  }));
  assert.equal(tree5Nodes.length, 14, 'Tree 5 should contain 14 nodes (5.0..5.V2 + 5.C1..5.C3)');

  const lanes = graphMod.groupNodesIntoLanes('tree_5', tree5Nodes);
  assert.deepEqual(
    lanes.map((l) => l.id),
    ['root', 'branch_a', 'branch_b', 'branch_c'],
    'Tree 5 must produce root, branch_a, branch_b, and branch_c lanes'
  );
  const cLane = lanes.find((l) => l.id === 'branch_c');
  assert.equal(cLane.nodesByTier.II.length, 1);
  assert.equal(cLane.nodesByTier.III.length, 1);
  assert.equal(cLane.nodesByTier.IV.length, 1);
});

console.log(`\nALL ${passed} INDIRECT AIMING & TRACKING FEAT CHECKS PASSED`);
