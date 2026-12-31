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
    `orion-bonus-${path.basename(entryRelPath).replace(/\W+/g, '-')}-${process.pid}-${Date.now()}.mjs`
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

test('bonus-source visual palettes distinguish echo, twin_link, decoy, and mod', () => {
  assert.equal(choreo.getBonusSourcePalette(undefined), null);

  const echo = choreo.getBonusSourcePalette('echo');
  const twinLink = choreo.getBonusSourcePalette('twin_link');
  const decoy = choreo.getBonusSourcePalette('decoy');
  const mod = choreo.getBonusSourcePalette('mod');

  assert.ok(echo && twinLink && decoy && mod);
  assert.equal(echo.label, 'ECHO');
  assert.equal(twinLink.label, 'LINK');
  assert.equal(decoy.label, 'DECOY');
  assert.equal(mod.label, 'SPLIT');

  // Distinct primary hue signatures for echo vs twin-link vs decoy
  assert.notEqual(echo.primary, twinLink.primary);
  assert.notEqual(echo.primary, decoy.primary);
  assert.notEqual(twinLink.primary, decoy.primary);

  for (const pal of [echo, twinLink, decoy, mod]) {
    assert.ok(pal.alphaMult > 0.5 && pal.alphaMult < 1.0);
    assert.match(pal.primary, /^#[0-9a-f]{6}$/i);
    assert.match(pal.core, /^#[0-9a-f]{6}$/i);
    assert.match(pal.glow, /^#[0-9a-f]{6}$/i);
  }
});

test('angleToCardinalFacing maps decoy target angles independently of pilot facing', () => {
  assert.equal(choreo.angleToCardinalFacing(0), 'E');
  assert.equal(choreo.angleToCardinalFacing(Math.PI / 2), 'S');
  assert.equal(choreo.angleToCardinalFacing(Math.PI), 'W');
  assert.equal(choreo.angleToCardinalFacing(-Math.PI / 2), 'N');
  assert.equal(choreo.angleToCardinalFacing((3 * Math.PI) / 2), 'N');
});

test('evaluateDecoyAttackPhase traverses windup -> attack -> recovery -> idle', () => {
  const dur = 0.34;
  assert.equal(choreo.evaluateDecoyAttackPhase(0, dur).phase, 'idle');
  assert.equal(choreo.evaluateDecoyAttackPhase(undefined, dur).phase, 'idle');
  assert.equal(choreo.evaluateDecoyAttackPhase(dur * 0.9, dur).phase, 'windup');
  assert.equal(choreo.evaluateDecoyAttackPhase(dur * 0.5, dur).phase, 'attack');
  assert.equal(choreo.evaluateDecoyAttackPhase(dur * 0.1, dur).phase, 'recovery');
});

test('shouldTriggerSpectralVolley triggers strictly on every 3rd ranged/caster shot', () => {
  assert.equal(choreo.shouldTriggerSpectralVolley(0), false);
  assert.equal(choreo.shouldTriggerSpectralVolley(1), false);
  assert.equal(choreo.shouldTriggerSpectralVolley(2), false);
  assert.equal(choreo.shouldTriggerSpectralVolley(3), true);
  assert.equal(choreo.shouldTriggerSpectralVolley(4), false);
  assert.equal(choreo.shouldTriggerSpectralVolley(5), false);
  assert.equal(choreo.shouldTriggerSpectralVolley(6), true);
  assert.equal(choreo.shouldTriggerSpectralVolley(9), true);
});

test('bonus-source visual wiring covers combat systems and all three VFX renderers', () => {
  const projSrc = fs.readFileSync('src/cartridges/orion/systems/combat/projectileSystem.ts', 'utf8');
  const skillExecSrc = fs.readFileSync('src/cartridges/orion/systems/combat/skillExecution.ts', 'utf8');
  const decoySrc = fs.readFileSync('src/cartridges/orion/systems/combat/tree0MobilityRuntime.ts', 'utf8');
  const classicSrc = fs.readFileSync('src/cartridges/orion/systems/render/effectsRenderer.ts', 'utf8');
  const tacticalSrc = fs.readFileSync('src/cartridges/orion/systems/render/tacticalVfxRenderer.ts', 'utf8');
  const retroSrc = fs.readFileSync('src/cartridges/orion/systems/render/retroModernVfxRenderer.ts', 'utf8');

  assert.match(projSrc, /resolveAmbushMultiHitPlan/);
  assert.match(projSrc, /shouldTriggerSpectralVolley/);
  assert.match(projSrc, /bonusSource:\s*'twin_link'/);
  assert.match(projSrc, /bonusSource:\s*'echo'/);
  assert.match(projSrc, /isModBonusBolt\s*\?\s*'mod'\s*:\s*undefined/);

  assert.match(skillExecSrc, /radiant_barrage/);
  assert.match(skillExecSrc, /dorsalSalvoRecoilTimer/);
  assert.match(skillExecSrc, /spawnAfterimageDecoy/);

  assert.match(decoySrc, /resolveDecoyWeaponAttackProfile/);
  assert.match(decoySrc, /bonusSource:\s*'decoy'/);
  assert.match(decoySrc, /decoyProfile\.isRanged/);

  for (const [name, src] of [
    ['classic', classicSrc],
    ['tactical', tacticalSrc],
    ['retro_modern', retroSrc],
  ]) {
    assert.match(src, /getBonusSourcePalette/, `${name} renderer must read bonusSource palette`);
    assert.match(src, /linkOriginX/, `${name} renderer must draw origin tether shimmer lines`);
  }
});
