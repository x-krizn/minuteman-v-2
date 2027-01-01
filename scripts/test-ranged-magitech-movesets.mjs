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

function readSrc(relPath) {
  return fs.readFileSync(path.join(rootDir, relPath), 'utf8');
}

const stubPlugin = {
  name: 'stub-vite-only',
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
    `orion-ranged-${path.basename(entryRelPath).replace(/\W+/g, '-')}-${process.pid}-${Date.now()}.mjs`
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

const builderMod = await loadModule('src/cartridges/orion/database/equipment/weapons/builder.ts');
const bowsAndShieldsMod = await loadModule(
  'src/cartridges/orion/database/equipment/weapons/custom_shields_and_bows.ts'
);
const castersAndCarriersMod = await loadModule(
  'src/cartridges/orion/database/equipment/weapons/custom_casters_and_carriers.ts'
);
const expansionMod = await loadModule(
  'src/cartridges/orion/database/equipment/weapons/magitech_ranged_expansion.ts'
);
const wizardMod = await loadModule('src/cartridges/orion/database/equipment/weapons/wizard_weapons.ts');
const clericMod = await loadModule('src/cartridges/orion/database/equipment/weapons/cleric_weapons.ts');
const warriorMod = await loadModule('src/cartridges/orion/database/equipment/weapons/warrior_weapons.ts');
const rogueMod = await loadModule('src/cartridges/orion/database/equipment/weapons/rogue_weapons.ts');
const guardianMod = await loadModule('src/cartridges/orion/database/equipment/weapons/guardian_weapons.ts');
const marauderMod = await loadModule('src/cartridges/orion/database/equipment/weapons/marauder_weapons.ts');
const comboMod = await loadModule('src/cartridges/orion/database/equipment/weapons/comboChoreography.ts');
const projMod = await loadModule('src/cartridges/orion/systems/combat/projectileSystem.ts');

function extractWeapons(mod) {
  return Object.values(mod).filter(
    (v) => v && typeof v === 'object' && Array.isArray(v.moveset) && typeof v.id === 'string'
  );
}

const baseBows = extractWeapons(bowsAndShieldsMod).filter((w) => w.category === 'Bows');
const baseCasters = extractWeapons(castersAndCarriersMod).filter((w) => w.category === 'Casters');
const baseCarriers = extractWeapons(castersAndCarriersMod).filter(
  (w) => w.category === 'Carriers & Munitions'
);
const expansionCasters = extractWeapons(expansionMod);

const allMagitechById = Object.fromEntries(
  [
    ...extractWeapons(wizardMod),
    ...extractWeapons(clericMod),
    ...extractWeapons(warriorMod),
    ...extractWeapons(rogueMod),
    ...extractWeapons(guardianMod),
    ...extractWeapons(marauderMod),
    ...expansionCasters,
  ].map((w) => [w.id, w])
);

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`PASS: ${name}`);
}

check('All 27 base ranged functional types exist (9 Bows, 9 Casters, 9 Carriers)', () => {
  assert.equal(baseBows.length, 9, `Expected 9 Bows, got ${baseBows.length}`);
  assert.equal(baseCasters.length, 9, `Expected 9 Casters, got ${baseCasters.length}`);
  assert.equal(baseCarriers.length, 9, `Expected 9 Carriers, got ${baseCarriers.length}`);
});

check('All 9 Bows use single-shot hold-to-charge, 28/31/36 base damage, and Rule P-12 no-block', () => {
  const expectedDmg = { light: 28, medium: 31, heavy: 36 };
  for (const w of baseBows) {
    assert.equal(w.shotsPerChain, 1, `${w.id} shotsPerChain should be 1`);
    assert.equal(w.canBlock, false, `${w.id} canBlock must be false (Rule P-12)`);
    assert.equal(
      w.damagePerShot,
      expectedDmg[String(w.weightClass).toLowerCase()],
      `${w.id} (${w.weightClass}) damagePerShot should be ${expectedDmg[String(w.weightClass).toLowerCase()]}, got ${w.damagePerShot}`
    );
    const a1 = w.moveset[0];
    const a4 = w.moveset[3];
    assert.equal(a1.isChargeable, true, `${w.id} Action 1 must be chargeable`);
    assert.equal(a4.isBlock, false, `${w.id} Action 4 must not block (Rule P-12)`);
    assert.ok(a1.maxChargeSec >= 0.8 && a1.maxChargeSec <= 1.6, `${w.id} draw sec out of range: ${a1.maxChargeSec}`);
  }
});

check('All 9 Base Casters obey Rule P-12 (no Action 4 block) and have doubled magazines (8..20)', () => {
  for (const w of baseCasters) {
    assert.equal(w.canBlock, false, `${w.id} canBlock must be false (Rule P-12)`);
    assert.equal(w.moveset[3].isBlock, false, `${w.id} Action 4 must not block (Rule P-12)`);
    assert.ok(
      w.shotsPerChain >= 8 && w.shotsPerChain <= 20,
      `${w.id} magazine ${w.shotsPerChain} outside 8..20`
    );
  }
});

check('All 9 Base Carriers have doubled magazines (8..20)', () => {
  for (const w of baseCarriers) {
    assert.ok(
      w.shotsPerChain >= 8 && w.shotsPerChain <= 20,
      `${w.id} magazine ${w.shotsPerChain} outside 8..20`
    );
  }
});

check('Realigned Magitech ranged weapons match functional types, weights, and magazines', () => {
  const checks = [
    ['arc_conductor', 'Pulse Caster', 6, 16],
    ['cl500_absolution', 'Wave Caster', 11, 12],
    ['wz800_arclight_cannon', 'Stellar Caster', 22, 8],
    ['lg950_tomahawk', 'Battery', 18, 14],
    ['n55_gladius', 'Bolt Caster', 10, 20],
    ['sv12_viper', 'Bolt Caster', 6, 20],
    ['sr440_shadowfang', 'Bolt Caster', 11, 20],
    ['b25_brushcutter', 'Bolt Caster', 18, 20],
    ['m350_mauler', 'Blast Caster', 13, 10],
    ['wz450_sparkstrike', 'Arc Caster', 10, 14],
    ['wz650_prism_lance', 'Beam Caster', 12, 12],
    ['rs450_radiant_projector', 'Beam Caster', 11, 12],
  ];
  for (const [id, expectedFt, expectedWt, expectedMag] of checks) {
    const w = allMagitechById[id];
    assert.ok(w, `Missing weapon ${id}`);
    assert.equal(
      builderMod.resolveWeaponFunctionalType(w.id, w.category, w.weaponClass, w.name),
      expectedFt,
      `${id} explicit functionalType mismatch`
    );
    assert.equal(w.explicitEquipWeight, expectedWt, `${id} weight mismatch: got ${w.explicitEquipWeight}`);
    assert.equal(w.shotsPerChain, expectedMag, `${id} shotsPerChain mismatch: got ${w.shotsPerChain}`);
  }
});

check('All 6 new Magitech Casters are registered with Rule P-12, correct mags, and shot profiles', () => {
  const expected = {
    sr910_longshot: { ft: 'Bolt Caster', wt: 16, mag: 6, flag: 'isAntiMaterielRail' },
    vx700_ghost_rail: { ft: 'Beam Caster', wt: 14, mag: 6, flag: 'isPhaseRail' },
    m520_siege_mortar: { ft: 'Meteoric Caster', wt: 20, mag: 8, flag: 'airburstSubCount' },
    cl850_tempest: { ft: 'Meteoric Caster', wt: 19, mag: 8, flag: 'spawnHazardOnImpact' },
    arc900_nova_howitzer: { ft: 'Nova Caster', wt: 21, mag: 10, flag: 'implosionPullRadiusPx' },
    arc950_starfall: { ft: 'Stellar Caster', wt: 22, mag: 8, flag: 'callOrbitalStrike' },
  };
  assert.equal(expansionCasters.length, 6, `Expected 6 new Magitech Casters, got ${expansionCasters.length}`);
  for (const [id, spec] of Object.entries(expected)) {
    const w = allMagitechById[id];
    assert.ok(w, `Missing new Magitech Caster ${id}`);
    assert.equal(w.weaponTier, 'unique', `${id} must be unique tier`);
    assert.equal(w.category, 'Casters', `${id} must be in Casters category`);
    assert.equal(w.canBlock, false, `${id} must obey Rule P-12`);
    assert.equal(w.moveset[3].isBlock, false, `${id} A4 must not block`);
    assert.equal(w.explicitEquipWeight, spec.wt, `${id} weight mismatch: got ${w.explicitEquipWeight}`);
    assert.equal(w.shotsPerChain, spec.mag, `${id} magazine mismatch: got ${w.shotsPerChain}`);
    assert.equal(
      builderMod.resolveWeaponFunctionalType(w.id, w.category, w.weaponClass, w.name),
      spec.ft,
      `${id} functional type mismatch`
    );
    const profile = comboMod.resolveRangedBasicShotProfile(w.id, w.category, spec.ft, w.weightClass);
    assert.ok(profile[spec.flag], `${id} shot profile missing ${spec.flag}`);
  }
});

check('All 6 new Magitech Casters appear in Belldor loot pools and weaponComponentMods', () => {
  const newIds = [
    'sr910_longshot',
    'vx700_ghost_rail',
    'm520_siege_mortar',
    'cl850_tempest',
    'arc900_nova_howitzer',
    'arc950_starfall',
  ];
  const areaSrc = readSrc('src/cartridges/orion/database/world/overworld/belldor/camelot_heartland/border_town/area.ts');
  const prisonSrc = readSrc('src/cartridges/orion/database/world/overworld/belldor/camelot_heartland/border_town/map_albion_prison.ts');
  const modsSrc = readSrc('src/cartridges/orion/database/progression/weaponComponentMods.ts');
  for (const id of newIds) {
    assert.ok(areaSrc.includes(id), `border_town/area.ts missing ${id}`);
    assert.ok(prisonSrc.includes(id), `map_albion_prison.ts missing ${id}`);
    assert.ok(modsSrc.includes(id), `weaponComponentMods.ts missing ${id}`);
  }
});

check('CL-500 Absolution resolves to Wave crest shot profile', () => {
  const abs = allMagitechById.cl500_absolution;
  const profile = comboMod.resolveRangedBasicShotProfile(abs.id, abs.category, 'Wave Caster', abs.weightClass);
  assert.equal(profile.visualShape, 'wave', `Expected CL-500 Absolution wave shot, got ${profile.visualShape}`);
});

check('updateHazardZonesAndOrbitalStrikes ticks storm drift, vortex pull, DoT, and orbital detonation', () => {
  const enemy = {
    id: 'e1',
    type: 'raider',
    x: 120,
    y: 100,
    z: 0,
    vx: 0,
    vy: 0,
    shields: { current: 20, max: 20, regenDelay: 0, active: true },
    armor: { durability: 50, maxDurability: 50, rating: 5, threshold: 0 },
    frame: { hp: 100, maxHp: 100 },
    stun: 0,
    knockbackVx: 0,
    knockbackVy: 0,
  };
  const state = {
    enemies: [enemy],
    bladeTrails: [],
    activeHazardZones: [
      {
        id: 'hz_test',
        kind: 'tempest_wall',
        x: 100,
        y: 100,
        radiusPx: 40,
        remainingSec: 1.0,
        maxDurationSec: 1.0,
        damagePerTick: 10,
        tickIntervalSec: 0.4,
        tickTimer: 0.05,
        pullStrengthPx: 60,
        slowMult: 0.7,
        vx: 10,
        vy: 0,
        color: '#818cf8',
        isPlayer: true,
        damageType: 'Pulse',
      },
    ],
    delayedOrbitalStrikes: [
      {
        id: 'orb_test',
        x: 120,
        y: 100,
        radiusPx: 36,
        delayRemainingSec: 0.1,
        maxDelaySec: 0.5,
        damage: 25,
        damageType: 'Blast',
        color: '#fde047',
        isPlayer: true,
        kind: 'sky_bolide',
        durShredMult: 1.2,
      },
    ],
  };
  const ctx = {
    spawnParticles() {},
    addFloatingText() {},
  };

  projMod.updateHazardZonesAndOrbitalStrikes(state, ctx, 0.12);
  assert.ok(state.activeHazardZones[0].x > 100, 'Hazard wall should drift along vx');
  assert.ok(enemy.x < 120, 'Enemy should be pulled inward toward vortex center');
  assert.equal(state.delayedOrbitalStrikes.length, 0, 'Orbital strike should detonate and clear');
  assert.ok(enemy.stun > 0, 'Orbital strike should stun hit enemy');
  assert.ok(state.bladeTrails.length > 0, 'Orbital detonation should emit shockwave trail');
});

console.log(`\nALL ${passed} RANGED & MAGITECH MOVESET CHECKS PASSED`);
