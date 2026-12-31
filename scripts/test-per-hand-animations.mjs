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
    `orion-hand-${path.basename(entryRelPath).replace(/\W+/g, '-')}-${process.pid}-${Date.now()}.mjs`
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

const choreo = await loadTsModule('src/cartridges/orion/systems/combat/actionChoreography.ts');
const chainMod = await loadTsModule('src/cartridges/orion/systems/render/turbineChainRenderer.ts');

test('resolveCharacterHandMask strictly isolates main, side, twin, dorsal, guard, and utility', () => {
  // Side-hand attack must NOT swing main hand or show main windup glint
  const sideMask = choreo.resolveCharacterHandMask({
    actionHand: 'side',
    isWindingUp: true,
    isAttacking: false,
    isGuarding: false,
    mainWeaponId: 'long_sword',
    sideWeaponId: 'dagger',
  });
  assert.equal(sideMask.sideActive, true);
  assert.equal(sideMask.showSideGlint, true);
  assert.equal(sideMask.mainActive, false);
  assert.equal(sideMask.showMainGlint, false);
  assert.equal(sideMask.dorsalActive, false);

  // Main-hand attack must NOT swing side hand or show side glint
  const mainMask = choreo.resolveCharacterHandMask({
    actionHand: 'main',
    isWindingUp: false,
    isAttacking: true,
    isGuarding: false,
    mainWeaponId: 'long_sword',
    sideWeaponId: 'buckler',
  });
  assert.equal(mainMask.mainActive, true);
  assert.equal(mainMask.sideActive, false);
  assert.equal(mainMask.showSideGlint, false);
  assert.equal(mainMask.dorsalActive, false);

  // Twin-link drives both hands together
  const twinMask = choreo.resolveCharacterHandMask({
    actionHand: 'twin',
    isWindingUp: false,
    isAttacking: true,
    isGuarding: false,
    mainWeaponId: 'long_sword',
    sideWeaponId: 'short_sword',
  });
  assert.equal(twinMask.mainActive, true);
  assert.equal(twinMask.sideActive, true);

  // Main-hand with twin-link offhand timer also triggers side hand
  const twinTimerMask = choreo.resolveCharacterHandMask({
    actionHand: 'main',
    isWindingUp: false,
    isAttacking: true,
    isGuarding: false,
    mainWeaponId: 'long_sword',
    sideWeaponId: 'short_sword',
    isTwinLinkOffhandActive: true,
  });
  assert.equal(twinTimerMask.mainActive, true);
  assert.equal(twinTimerMask.sideActive, true);

  // Dorsal launcher action kicks ONLY dorsal mount (never swings held hands)
  const dorsalMask = choreo.resolveCharacterHandMask({
    actionHand: 'dorsal',
    isWindingUp: false,
    isAttacking: true,
    isGuarding: false,
    mainWeaponId: 'long_sword',
    sideWeaponId: 'buckler',
    dorsalSourceSlot: 'aux',
  });
  assert.equal(dorsalMask.dorsalActive, true);
  assert.equal(dorsalMask.mainActive, false);
  assert.equal(dorsalMask.sideActive, false);

  // Guard raises ONLY the blocking weapon/shield
  const sideGuardMask = choreo.resolveCharacterHandMask({
    actionHand: 'guard',
    isWindingUp: false,
    isAttacking: false,
    isGuarding: true,
    blockingWeaponId: 'heater_shield',
    mainWeaponId: 'long_sword',
    sideWeaponId: 'heater_shield',
  });
  assert.equal(sideGuardMask.sideGuarding, true);
  assert.equal(sideGuardMask.mainGuarding, false);
  assert.equal(sideGuardMask.mainActive, false);
  assert.equal(sideGuardMask.sideActive, false);

  const mainGuardMask = choreo.resolveCharacterHandMask({
    actionHand: 'guard',
    isWindingUp: false,
    isAttacking: false,
    isGuarding: true,
    blockingWeaponId: 'long_sword',
    mainWeaponId: 'long_sword',
    sideWeaponId: 'pistol',
  });
  assert.equal(mainGuardMask.mainGuarding, true);
  assert.equal(mainGuardMask.sideGuarding, false);

  // Non-weapon utility/belt/hardware/reactor actions never swing weapons
  const utilMask = choreo.resolveCharacterHandMask({
    actionHand: 'utility',
    isWindingUp: true,
    isAttacking: false,
    isGuarding: false,
    mainWeaponId: 'long_sword',
    sideWeaponId: 'dagger',
  });
  assert.equal(utilMask.mainActive, false);
  assert.equal(utilMask.sideActive, false);
  assert.equal(utilMask.dorsalActive, false);
  assert.equal(utilMask.showMainGlint, false);
  assert.equal(utilMask.showSideGlint, false);
});

test('computePilotBodyMotion25D scales lean and recoil by hand and weapon weight', () => {
  // Weight scaling on melee lunge (facing E)
  const lightAtk = choreo.computePilotBodyMotion25D({
    actionHand: 'main',
    weightClass: 'light',
    style: 'slash',
    phase: 'attack',
    phasePct: 0.35,
    cardinalDir: 'E',
  });
  const medAtk = choreo.computePilotBodyMotion25D({
    actionHand: 'main',
    weightClass: 'medium',
    style: 'slash',
    phase: 'attack',
    phasePct: 0.35,
    cardinalDir: 'E',
  });
  const heavyAtk = choreo.computePilotBodyMotion25D({
    actionHand: 'main',
    weightClass: 'heavy',
    style: 'slash',
    phase: 'attack',
    phasePct: 0.35,
    cardinalDir: 'E',
  });
  assert.ok(lightAtk.offsetX > 0 && lightAtk.offsetX < medAtk.offsetX);
  assert.ok(medAtk.offsetX < heavyAtk.offsetX);

  // Distinct shoulder twist between main and side hand (facing S)
  const mainWindupS = choreo.computePilotBodyMotion25D({
    actionHand: 'main',
    weightClass: 'medium',
    style: 'slash',
    phase: 'windup',
    phasePct: 0.8,
    cardinalDir: 'S',
  });
  const sideWindupS = choreo.computePilotBodyMotion25D({
    actionHand: 'side',
    weightClass: 'medium',
    style: 'slash',
    phase: 'windup',
    phasePct: 0.8,
    cardinalDir: 'S',
  });
  assert.ok(mainWindupS.offsetX > 0, 'main hand windup should twist right shoulder');
  assert.ok(sideWindupS.offsetX < 0, 'side hand windup should twist left shoulder');

  // Ranged volley recoils opposite aim while melee lunges forward
  const rangedRecoil = choreo.computePilotBodyMotion25D({
    actionHand: 'main',
    weightClass: 'heavy',
    style: 'volley',
    phase: 'attack',
    phasePct: 0.1,
    cardinalDir: 'E',
  });
  assert.ok(rangedRecoil.offsetX < 0, 'ranged shot must kick backward opposite facing');

  // Dorsal kick pushes opposite aim and downward
  const dorsalKick = choreo.computePilotBodyMotion25D({
    actionHand: 'dorsal',
    weightClass: 'heavy',
    style: 'volley',
    phase: 'attack',
    phasePct: 0.15,
    cardinalDir: 'E',
    isDorsalSalvoKick: true,
  });
  assert.ok(dorsalKick.offsetX < 0 && dorsalKick.offsetY > 0);
});

test('turbine chain hand anchor mirrors to the left hand for side-hand throws', () => {
  const mainAnchor = chainMod.resolvePilotWeaponHandOffset({
    dir: 'S',
    faceX: 0,
    faceY: 1,
    activeActionHand: 'main',
  });
  const sideAnchor = chainMod.resolvePilotWeaponHandOffset({
    dir: 'S',
    faceX: 0,
    faceY: 1,
    activeActionHand: 'side',
  });
  assert.ok(mainAnchor.dx < 0 && sideAnchor.dx > 0, 'side and main perpendicular hand anchors must mirror');
});

test('action-hand state wiring covers triggers, clears, and sprite renderer', () => {
  const skillExec = fs.readFileSync('src/cartridges/orion/systems/combat/skillExecution.ts', 'utf8');
  const projSys = fs.readFileSync('src/cartridges/orion/systems/combat/projectileSystem.ts', 'utf8');
  const spriteSys = fs.readFileSync('src/cartridges/orion/systems/playerSpriteSystem.ts', 'utf8');
  const combatSys = fs.readFileSync('src/cartridges/orion/systems/combatSystem.ts', 'utf8');
  const damageSys = fs.readFileSync('src/cartridges/orion/systems/combat/damageSystem.ts', 'utf8');
  const playerSys = fs.readFileSync('src/cartridges/orion/systems/playerSystem.ts', 'utf8');

  assert.match(skillExec, /state\.activeActionHand\s*=\s*'side'/);
  assert.match(skillExec, /state\.activeActionHand\s*=\s*'dorsal'/);
  assert.match(skillExec, /state\.activeActionHand\s*=\s*'twin'/);
  assert.match(skillExec, /state\.activeActionHand\s*=\s*'guard'/);
  assert.match(skillExec, /state\.activeActionHand\s*=\s*'utility'/);
  assert.match(projSys, /state\.activeActionHand\s*=\s*isLauncherEquipment/);
  assert.match(spriteSys, /resolveCharacterHandMask/);
  assert.match(spriteSys, /computePilotBodyMotion25D/);
  assert.match(combatSys, /state\.activeActionHand\s*=\s*null/);
  assert.match(damageSys, /state\.activeActionHand\s*=\s*null/);
  assert.match(playerSys, /state\.activeActionHand\s*=\s*null/);
});
