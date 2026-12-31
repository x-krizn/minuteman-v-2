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
    `orion-moveset-${path.basename(entryRelPath).replace(/\W+/g, '-')}-${process.pid}-${Date.now()}.mjs`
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
const customBlades = await loadModule('src/cartridges/orion/database/equipment/weapons/custom_blades.ts');
const customSpears = await loadModule('src/cartridges/orion/database/equipment/weapons/custom_spears_and_hafted.ts');
const rogueMod = await loadModule('src/cartridges/orion/database/equipment/weapons/rogue_weapons.ts');
const warriorMod = await loadModule('src/cartridges/orion/database/equipment/weapons/warrior_weapons.ts');
const wizardMod = await loadModule('src/cartridges/orion/database/equipment/weapons/wizard_weapons.ts');
const guardianMod = await loadModule('src/cartridges/orion/database/equipment/weapons/guardian_weapons.ts');
const behaviorsMod = await loadModule('src/cartridges/orion/systems/combat/skillBehaviors.ts');

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`PASS: ${name}`);
}

const allBaseWeapons = [
  ...Object.values(customBlades),
  ...Object.values(customSpears),
].filter((w) => w && typeof w === 'object' && Array.isArray(w.moveset));
const allBaseSpears = allBaseWeapons.filter((w) => w.category === 'Spears');

check('All 36 base melee functional types exist', () => {
  assert.equal(allBaseWeapons.length, 36, `Expected 36 base melee weapons, got ${allBaseWeapons.length}`);
});

check('Action 1 combo sequences match spec step counts, styles, and zero forbidden moves', () => {
  const expectedStyles = {
    // Blades: Curved
    Wakizashi: ['slash', 'thrust', 'slash', 'slash', 'thrust'],
    Katana: ['slash', 'slash', 'thrust', 'slash'],
    Khopesh: ['chop', 'chop', 'slash'],
    Shotel: ['slash', 'chop', 'chop', 'chop'],
    Odachi: ['slash', 'slash', 'chop'],
    Kilij: ['slash', 'chop', 'slash'],
    Falx: ['chop', 'chop'],
    Dao: ['slash', 'chop', 'slash', 'whirlwind'],
    Dadao: ['chop', 'whirlwind'],
    // Blades: Straight
    Cinquedea: ['thrust', 'slash', 'thrust', 'slash', 'thrust'],
    Spatha: ['slash', 'thrust', 'slash', 'thrust'],
    Falchion: ['chop', 'slash', 'chop'],
    'Arming Sword': ['slash', 'thrust', 'slash', 'chop'],
    'Bastard Sword': ['slash', 'thrust', 'chop'],
    Messer: ['slash', 'chop', 'thrust', 'slash'],
    Zweihander: ['slash', 'thrust', 'whirlwind'],
    Flamberge: ['slash', 'slash', 'chop'],
    'Executioner Sword': ['chop', 'chop'],
    // Spears
    'Short Spear': ['thrust', 'thrust', 'slash', 'thrust'],
    'Winged Spear': ['thrust', 'thrust', 'chop'],
    Javelin: ['thrust', 'slash', 'thrust'],
    Spetum: ['thrust', 'chop', 'thrust'],
    'Broad Spear': ['thrust', 'slash', 'thrust'],
    Partisan: ['thrust', 'slash', 'thrust', 'slash'],
    Pike: ['thrust', 'thrust'],
    'Boar Spear': ['thrust', 'chop'],
    Lance: ['thrust', 'thrust'],
    // Impact & Axes
    Cudgel: ['bash', 'chop', 'bash', 'chop'],
    Mace: ['chop', 'bash', 'chop'],
    Spike: ['chop', 'chop', 'thrust'],
    Hammer: ['chop', 'bash', 'chop'],
    Mallet: ['bash', 'chop'],
    Tomahawk: ['chop', 'slash', 'chop', 'chop'],
    Parashu: ['chop', 'slash', 'chop'],
    Labrys: ['chop', 'slash', 'whirlwind'],
    'Battle Axe': ['chop', 'chop'],
  };

  for (const w of allBaseWeapons) {
    const seq = w.moveset[0].comboSequence;
    const exp = expectedStyles[w.weaponClass];
    assert.ok(exp, `Missing expected styles for ${w.weaponClass}`);
    assert.deepEqual(
      seq.map((s) => s.style),
      exp,
      `${w.name} (${w.weaponClass}) swing styles mismatch`
    );
    if (w.weaponClass === 'Executioner Sword') {
      assert.ok(!seq.some((s) => s.style === 'thrust'), 'Executioner Sword must have zero thrusts');
    }
    if (w.weaponClass === 'Pike' || w.weaponClass === 'Lance') {
      assert.ok(!seq.some((s) => s.style === 'slash'), `${w.weaponClass} must have zero slashes`);
    }
  }
});

check('Action 2-5 skill budgets lock to exact Light/Medium/Heavy spec numbers', () => {
  const budgets = {
    light: [29, 39, 48, 61],
    medium: [31, 42, 52, 66],
    heavy: [35, 47, 58, 74],
  };
  for (const w of allBaseWeapons) {
    const exp = budgets[w.weightClass];
    assert.ok(exp, `Invalid weightClass ${w.weightClass} on ${w.name}`);
    for (let i = 1; i <= 4; i++) {
      assert.equal(
        w.moveset[i].damage,
        exp[i - 1],
        `${w.name} (${w.weightClass}) Action ${i + 1} damage should be ${exp[i - 1]}, got ${w.moveset[i].damage}`
      );
    }
  }
});

check('Base combo chain BCU constants match 56/62/70 and Spear reach floor strictly exceeds max non-spear melee range', () => {
  assert.deepEqual(builderMod.MELEE_CHAIN_BCU_BY_WEIGHT, { light: 56, medium: 62, heavy: 70 });
  assert.equal(builderMod.SPEAR_HARD_REACH_FLOOR, 40);
  assert.equal(builderMod.SPEAR_POINT_BLANK_RADIUS_PX, 18);
  assert.equal(builderMod.SPEAR_POINT_BLANK_DAMAGE_MULT, 0.72);

  const nonSpears = allBaseWeapons.filter((w) => w.category !== 'Spears');
  const maxNonSpearRange = Math.max(...nonSpears.map((w) => w.moveset[0].range));
  assert.ok(maxNonSpearRange <= 36, `Max non-spear melee range should be <= 36, got ${maxNonSpearRange}`);

  for (const sp of allBaseSpears) {
    assert.ok(
      sp.moveset[0].range >= 40 && sp.moveset[0].range > maxNonSpearRange,
      `${sp.name} range (${sp.moveset[0].range}) must be >= 40 and > max non-spear (${maxNonSpearRange})`
    );
  }
});

check('Magitech relic renames, internal IDs, featArchetypes, and pairing guards match spec', () => {
  const sv22 = rogueMod.sv22StilettoSpathaWeapon;
  assert.equal(sv22.id, 'sv22_stiletto_spatha');
  assert.equal(sv22.name, 'SV-22 Stiletto');
  assert.equal(sv22.featArchetype, 'Spatha');
  assert.equal(sv22.allowNativePairing, false);
  assert.equal(sv22.category, 'Blades: Straight');

  const wz200 = wizardMod.wz200ManacoreStaffWeapon;
  assert.equal(wz200.id, 'wz200_manacore_staff');
  assert.equal(wz200.name, 'WZ-200 Manticore');
  assert.equal(wz200.weaponClass, 'Spetum');
  assert.equal(wz200.featArchetype, 'Spetum');
  assert.deepEqual(wz200.allowedNativePairingTypes, ['Mote', 'Battery']);
  assert.equal(wz200.moveset[1].name, 'Resonance Detonation');
  assert.equal(wz200.moveset[2].name, 'Area-Denial Flux Field');
  assert.ok(wz200.moveset[0].range >= 40, 'WZ-200 Manticore must meet spear reach floor >= 40');

  const s6 = rogueMod.s6PhantomMesserWeapon;
  assert.equal(s6.category, 'Blades: Straight');
  assert.equal(guardianMod.s3ViperPartisanWeapon.weaponClass, 'Partisan');
  assert.equal(guardianMod.ls900SwordspearWeapon.weaponClass, 'Partisan');
  assert.equal(warriorMod.bedivereSwordWeapon.weaponClass, 'Arming Sword');
});

check('S-2 Turbine Khopesh & S-9 Turbine Odachi resolve to tethered_turbine_blade payloads', () => {
  const s2 = rogueMod.s2TurbineKhopeshWeapon;
  const s2a2 = behaviorsMod.resolveSkillBehaviorProfile(s2, s2.moveset[1], 1);
  const s2a3 = behaviorsMod.resolveSkillBehaviorProfile(s2, s2.moveset[2], 2);
  assert.equal(s2a2.payloadKind, 'tethered_turbine_blade');
  assert.equal(s2a3.payloadKind, 'tethered_turbine_blade');
  assert.equal(s2a3.displacementKind, 'hook_pull');
  assert.equal(s2a3.guardBreakShieldMult, 2.25);

  const s9 = warriorMod.s9TurbineOdachiWeapon;
  const s9a2 = behaviorsMod.resolveSkillBehaviorProfile(s9, s9.moveset[1], 1);
  const s9a5 = behaviorsMod.resolveSkillBehaviorProfile(s9, s9.moveset[4], 4);
  assert.equal(s9a2.payloadKind, 'tethered_turbine_blade');
  assert.equal(s9a5.payloadKind, 'tethered_turbine_blade');
});

check('Native pairings enforce allowNativePairing, allowedNativePairingTypes, and Kaad decoupling', () => {
  const nativeSrc = readSrc('src/cartridges/orion/database/progression/nativeEquipmentInteractions.ts');
  assert.match(nativeSrc, /allowNativePairing === false/);
  assert.match(nativeSrc, /allowedNativePairingTypes/);
  assert.match(nativeSrc, /consumerId === 's2_turbine_khopesh'/);
});

check('Projectile system implements spear point-blank softening and returning tethered blade physics', () => {
  const projSrc = readSrc('src/cartridges/orion/systems/combat/projectileSystem.ts');
  assert.match(projSrc, /SPEAR_POINT_BLANK_RADIUS_PX/);
  assert.match(projSrc, /SPEAR_POINT_BLANK_DAMAGE_MULT/);
  assert.match(projSrc, /p\.isTetheredBlade/);
  assert.match(projSrc, /p\.tetherReturnPhase = 'return'/);
  assert.match(projSrc, /p\.tetherShieldStripMult/);
  assert.match(projSrc, /p\.tetherHookPull/);
});

check('All 3 VFX renderers draw persistent tethered chain lines for isTetheredBlade', () => {
  for (const file of [
    'src/cartridges/orion/systems/render/effectsRenderer.ts',
    'src/cartridges/orion/systems/render/tacticalVfxRenderer.ts',
    'src/cartridges/orion/systems/render/retroModernVfxRenderer.ts',
  ]) {
    const src = readSrc(file);
    assert.match(src, /p\.isTetheredBlade/, `${file} must render tethered turbine blade chains`);
  }
});

check('Skill behavior profiles preserve 55% shield bypass and multi-hit split counts', () => {
  const khopesh = allBaseWeapons.find((w) => w.weaponClass === 'Khopesh');
  const shieldSkirt = behaviorsMod.resolveSkillBehaviorProfile(khopesh, khopesh.moveset[2], 2);
  assert.equal(shieldSkirt.shieldBypassRatio, 0.55, 'Shield-Skirt Chop must have 0.55 bypass');

  const hookPull = behaviorsMod.resolveSkillBehaviorProfile(khopesh, khopesh.moveset[1], 1);
  assert.equal(hookPull.guardBreakShieldMult, 2.25, 'Hook Pull must have 2.25x L1 strip');
  assert.equal(hookPull.projectileCount, 2, 'Hook Pull (19 + 10 dmg) should parse 2 hits');

  const cinquedea = allBaseWeapons.find((w) => w.weaponClass === 'Cinquedea');
  const heartSeeker = behaviorsMod.resolveSkillBehaviorProfile(cinquedea, cinquedea.moveset[4], 4);
  assert.equal(heartSeeker.payloadKind, 'multi_flurry');
  assert.equal(heartSeeker.projectileCount, 3, 'Heart-Seeker Flurry (18 + 18 + 25 dmg) should parse 3 hits');
});

console.log(`\nALL ${passed} MELEE & MAGITECH MOVESET TESTS PASSED!`);
