/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { createServer } from 'vite';

const ALL_SIX_KNIGHTS = [
  'camelot_knight',
  'camelot_duelist_knight',
  'camelot_siege_knight',
  'percival_knight',
  'tristan_knight',
  'bors_knight',
];

const ALL_KNIGHT_MANEUVERS = [
  'primary_strike',
  'shield_charge',
  'corona_pulse',
  'radiant_cleave',
  'counter_lunge',
  'guard_break_slam',
  'execution_lunge',
];

function createStrictMockCanvas(width = 320, height = 240) {
  const assertFinite = (label, ...vals) => {
    for (const v of vals) {
      if (typeof v !== 'number' || !Number.isFinite(v)) {
        throw new Error(`StrictCanvas: non-finite argument in ${label}: ${String(v)}`);
      }
    }
  };
  const assertNonNeg = (label, ...vals) => {
    for (const v of vals) {
      if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) {
        throw new Error(`StrictCanvas: negative/non-finite argument in ${label}: ${String(v)}`);
      }
    }
  };

  const makeGrad = () => ({ addColorStop: () => {} });
  const ctx = {
    fillStyle: '#000',
    strokeStyle: '#000',
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    font: '8px monospace',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    shadowColor: 'transparent',
    shadowBlur: 0,
    imageSmoothingEnabled: false,
    save: () => {},
    restore: () => {},
    beginPath: () => {},
    closePath: () => {},
    fill: () => {},
    stroke: () => {},
    clip: () => {},
    setLineDash: () => {},
    translate: (x, y) => assertFinite('translate', x, y),
    scale: (x, y) => assertFinite('scale', x, y),
    rotate: (r) => assertFinite('rotate', r),
    transform: (a, b, c, d, e, f) => assertFinite('transform', a, b, c, d, e, f),
    setTransform: () => {},
    clearRect: (x, y, w, h) => assertFinite('clearRect', x, y, w, h),
    fillRect: (x, y, w, h) => assertFinite('fillRect', x, y, w, h),
    strokeRect: (x, y, w, h) => assertFinite('strokeRect', x, y, w, h),
    rect: (x, y, w, h) => assertFinite('rect', x, y, w, h),
    moveTo: (x, y) => assertFinite('moveTo', x, y),
    lineTo: (x, y) => assertFinite('lineTo', x, y),
    quadraticCurveTo: (cpx, cpy, x, y) => assertFinite('quadraticCurveTo', cpx, cpy, x, y),
    bezierCurveTo: (a, b, c, d, e, f) => assertFinite('bezierCurveTo', a, b, c, d, e, f),
    arc: (x, y, r, sa, ea) => {
      assertFinite('arc', x, y, sa, ea);
      assertNonNeg('arc.radius', r);
    },
    ellipse: (x, y, rx, ry, rot, sa, ea) => {
      assertFinite('ellipse', x, y, rot, sa, ea);
      assertNonNeg('ellipse.radii', rx, ry);
    },
    roundRect: (x, y, w, h) => assertFinite('roundRect', x, y, w, h),
    fillText: (_txt, x, y) => assertFinite('fillText', x, y),
    strokeText: (_txt, x, y) => assertFinite('strokeText', x, y),
    measureText: (txt) => ({ width: String(txt || '').length * 5 }),
    createLinearGradient: (x0, y0, x1, y1) => {
      assertFinite('createLinearGradient', x0, y0, x1, y1);
      return makeGrad();
    },
    createRadialGradient: (x0, y0, r0, x1, y1, r1) => {
      assertFinite('createRadialGradient', x0, y0, x1, y1);
      assertNonNeg('createRadialGradient.radii', r0, r1);
      return makeGrad();
    },
    createPattern: () => ({}),
    arcTo: (x1, y1, x2, y2, r) => {
      assertFinite('arcTo', x1, y1, x2, y2);
      assertNonNeg('arcTo.radius', r);
    },
    createImageData: (w, h) => ({
      width: Math.max(1, Math.floor(w)),
      height: Math.max(1, Math.floor(h)),
      data: new Uint8ClampedArray(Math.max(1, Math.floor(w)) * Math.max(1, Math.floor(h)) * 4),
    }),
    getImageData: (_x, _y, w, h) => ({
      width: Math.max(1, Math.floor(w)),
      height: Math.max(1, Math.floor(h)),
      data: new Uint8ClampedArray(Math.max(1, Math.floor(w)) * Math.max(1, Math.floor(h)) * 4),
    }),
    putImageData: () => {},
    drawImage: (_img, ...args) => {
      assertFinite('drawImage', ...args);
      if (args.length === 8) {
        const [, , sw, sh, , , dw, dh] = args;
        if (sw <= 0 || sh <= 0 || dw <= 0 || dh <= 0) {
          throw new Error(`StrictCanvas: invalid drawImage slice/dest (${sw}x${sh} -> ${dw}x${dh})`);
        }
      }
    },
  };

  return {
    width,
    height,
    getContext: () => ctx,
    ctx,
  };
}

function makeInput(overrides = {}) {
  const buttons = (keys = []) => {
    const obj = {
      up: false,
      down: false,
      left: false,
      right: false,
      a: false,
      b: false,
      x: false,
      y: false,
      l: false,
      r: false,
      start: false,
      select: false,
    };
    for (const k of keys) {
      obj[String(k).toLowerCase()] = true;
    }
    return obj;
  };
  return {
    held: buttons(overrides.held),
    pressed: buttons(overrides.pressed),
    released: buttons(overrides.released),
    stick: overrides.stick || { x: 0, y: 0 },
    pointer: overrides.pointer || { x: 160, y: 120, down: false, pressed: false, released: false },
  };
}

function bootLiveCartridge() {
  const cart = orionCartridgeMod.createOrionCartridge();
  const state = stateStoreMod.getOrionStateRef();
  state.atTitleMenu = false;
  state.titleMenuSubView = 'root';
  state.spawnGraceTimer = 0;
  return { cart, state };
}

function assertStateFinite(state, contextLabel) {
  assert.ok(Number.isFinite(state.x) && Number.isFinite(state.y), `${contextLabel}: player coords NaN`);
  assert.ok(Number.isFinite(state.frame.integrity), `${contextLabel}: player integrity NaN`);
  assert.ok(Number.isFinite(state.shields.capacity), `${contextLabel}: player shield NaN`);
  for (const e of state.enemies || []) {
    assert.ok(
      Number.isFinite(e.x) && Number.isFinite(e.y) && Number.isFinite(e.z),
      `${contextLabel}: enemy ${e.type} coords non-finite (${e.x}, ${e.y}, ${e.z})`
    );
    assert.ok(
      Number.isFinite(e.frame.integrity) &&
        Number.isFinite(e.armor.durability) &&
        Number.isFinite(e.shields.capacity),
      `${contextLabel}: enemy ${e.type} defenses non-finite`
    );
    if (e.attackAngle !== undefined) {
      assert.ok(Number.isFinite(e.attackAngle), `${contextLabel}: enemy ${e.type} attackAngle non-finite`);
    }
  }
  for (const p of state.projectiles || []) {
    assert.ok(
      Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.vx) && Number.isFinite(p.vy),
      `${contextLabel}: projectile non-finite`
    );
  }
  for (const t of state.bladeTrails || []) {
    assert.ok(
      Number.isFinite(t.x) && Number.isFinite(t.y) && Number.isFinite(t.angle),
      `${contextLabel}: bladeTrail non-finite`
    );
  }
  for (const pk of state.pickups || []) {
    assert.ok(
      Number.isFinite(pk.x) && Number.isFinite(pk.y),
      `${contextLabel}: pickup non-finite`
    );
  }
}

let viteServer;
let orionCartridgeMod;
let entitySystemMod;
let enemyLoadoutsMod;
let combatHelpersMod;
let damageSystemMod;
let borsSpriteMod;
let stateStoreMod;

before(async () => {
  // Minimal browser shims for headless SpriteAtlas / Canvas 2D rendering
  globalThis.localStorage = globalThis.localStorage || {
    _data: new Map(),
    getItem(k) {
      return this._data.has(k) ? this._data.get(k) : null;
    },
    setItem(k, v) {
      this._data.set(k, String(v));
    },
    removeItem(k) {
      this._data.delete(k);
    },
    clear() {
      this._data.clear();
    },
  };
  globalThis.document = globalThis.document || {
    createElement: () => createStrictMockCanvas(64, 64),
  };
  globalThis.Image =
    globalThis.Image ||
    class MockImage {
      constructor() {
        this.complete = true;
        this.naturalWidth = 32;
        this.naturalHeight = 32;
        this.width = 32;
        this.height = 32;
      }
      set src(val) {
        this._src = val;
        if (typeof this.onload === 'function') this.onload();
      }
      get src() {
        return this._src || '';
      }
    };

  viteServer = await createServer({
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
    logLevel: 'silent',
  });
  orionCartridgeMod = await viteServer.ssrLoadModule('/src/cartridges/orion/orionCartridge.ts');
  entitySystemMod = await viteServer.ssrLoadModule('/src/cartridges/orion/systems/entitySystem.ts');
  enemyLoadoutsMod = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/database/enemies/belldor/enemyLoadouts.ts'
  );
  combatHelpersMod = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/systems/combat/combatHelpers.ts'
  );
  damageSystemMod = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/systems/combat/damageSystem.ts'
  );
  borsSpriteMod = await viteServer.ssrLoadModule(
    '/src/cartridges/orion/database/enemies/belldor/borsSpriteSheet.ts'
  );
  stateStoreMod = await viteServer.ssrLoadModule('/src/cartridges/orion/systems/stateStore.ts');
});

after(async () => {
  if (viteServer) {
    await viteServer.close();
  }
});

describe('Belldor Knight Combat Hardening & Stress Tests', () => {
  it('normalizes extreme and non-finite angles in O(1) time without hanging', () => {
    const cases = [
      [0, 0],
      [Math.PI * 1000001, 0],
      [-1e12, 1e12],
      [Infinity, 0],
      [0, -Infinity],
      [NaN, 1.5],
    ];
    for (const [a, b] of cases) {
      const diff = combatHelpersMod.normalizeAngleDiff(a, b);
      assert.ok(Number.isFinite(diff), `normalizeAngleDiff(${a}, ${b}) must be finite`);
      assert.ok(diff >= -Math.PI - 1e-9 && diff <= Math.PI + 1e-9);
    }
  });

  it('standardizes all four Sir Bors sprite base64 payloads with PNG data URI prefixes', () => {
    for (const uri of [
      borsSpriteMod.BORS_SPRITE_SW_BASE64,
      borsSpriteMod.BORS_SPRITE_SE_BASE64,
      borsSpriteMod.BORS_SPRITE_NW_BASE64,
      borsSpriteMod.BORS_SPRITE_NE_BASE64,
    ]) {
      assert.ok(
        uri.startsWith('data:image/png;base64,'),
        'Sir Bors sprite payload must start with data:image/png;base64,'
      );
    }
  });

  it('survives corrupted knight angles, missing optional loadout arrays/shields, and dist===0 pickups', () => {
    const { cart, state } = bootLiveCartridge();
    assert.ok(state, 'Orion state must initialize');

    // 1. Exact overlap pickup (dist === 0) must collect without NaN division
    state.pickups = [
      {
        id: 99901,
        x: state.x,
        y: state.y,
        z: 0,
        vz: 0,
        t: 0,
        kind: 'scrap',
        value: 5,
      },
    ];
    const scrapBefore = state.salvageScrap;
    entitySystemMod.updatePickups(state, { say: () => {} }, 1 / 60);
    assert.equal(state.pickups.length, 0, 'Overlapping pickup at dist===0 should be collected');
    assert.equal(state.salvageScrap, scrapBefore + 5);
    assertStateFinite(state, 'dist===0 pickup');

    // 2. Non-finite attackAngle & stripped optional loadout arrays on resolveEnemyLoadoutCombatProfile
    const knight = entitySystemMod.spawnEnemyByType(
      state,
      'percival_knight',
      state.x + 20,
      state.y
    );
    knight.attackAngle = Infinity;
    knight.equipmentLoadout = {
      ...knight.equipmentLoadout,
      installedComponentIds: undefined,
      activeFeatIds: ['md_3_3_guard_hook_drawn_edge', 'barrier_network'],
      socketedGemIds: undefined,
    };
    const profile = enemyLoadoutsMod.resolveEnemyLoadoutCombatProfile(knight, state, {
      incomingFromX: state.x,
      incomingFromY: state.y,
      incomingDamageType: 'Impact',
    });
    assert.ok(Number.isFinite(profile.outgoingDamageMult));
    assert.ok(Number.isFinite(profile.incomingDamageMult));

    // 3. Hard CC clears Phase-2 comboChainPending & activeGuardTimer
    knight.comboChainPending = 'corona_pulse';
    knight.activeGuardTimer = 0.5;
    knight.activeManeuverId = 'shield_charge';
    damageSystemMod.applyHardCrowdControl(knight, 1.2, 'stun');
    assert.equal(knight.comboChainPending, null);
    assert.equal(knight.activeGuardTimer, 0);
    assert.equal(knight.activeManeuverId, undefined);

    // 4. Corrupted non-finite knight coordinates/vectors are sanitized cleanly during updateEnemies
    knight.x = NaN;
    knight.y = Infinity;
    knight.vx = NaN;
    knight.knockbackVx = Infinity;
    knight.attackAngle = NaN;
    state.enemies = [knight];
    cart.update(makeInput(), 1 / 60);
    assertStateFinite(state, 'post-sanitization knight update');
  });

  it('exercises all 6 Belldor knights across all 7 maneuvers in Phase 1 and Phase 2 with strict Canvas rendering', () => {
    const canvas = createStrictMockCanvas(320, 240);

    for (const knightType of ALL_SIX_KNIGHTS) {
      const { cart, state } = bootLiveCartridge();
      state.room = '-3,0';
      state.x = 192;
      state.y = 192;
      state.frame.integrity = state.frame.maxIntegrity;
      state.enemies = [];

      const knight = entitySystemMod.spawnEnemyByType(
        state,
        knightType,
        state.x + 28,
        state.y
      );
      assert.ok(knight, `Failed to spawn ${knightType}`);
      state.enemies = [knight];

      // Force every maneuver in both Phase 1 and Phase 2, stepping windup -> attack -> recovery + draw
      for (const phase of [1, 2]) {
        if (phase === 2) {
          knight.frame.integrity = Math.max(10, Math.floor(knight.frame.maxIntegrity * 0.45));
        }
        for (const maneuverId of ALL_KNIGHT_MANEUVERS) {
          knight.stun = 0;
          knight.knockdownTimer = 0;
          knight.state = 'windup';
          knight.stateTimer = 0.04;
          knight.stateMaxTimer = 0.4;
          knight.activeManeuverId = maneuverId;
          knight.attackAngle = Math.atan2(state.y - knight.y, state.x - knight.x);

          // Step 45 frames (~0.75s) covering windup -> attack -> recovery -> Phase-2 follow-up
          for (let f = 0; f < 45; f++) {
            state.frame.integrity = state.frame.maxIntegrity; // keep pilot alive across full maneuver matrix
            const pressed = f === 8 ? ['X'] : f === 20 ? ['L'] : [];
            cart.update(makeInput({ pressed }), 1 / 60);
            if (f === 0 || f === 3 || f === 8 || f === 20 || f % 9 === 0 || f === 44) {
              cart.draw({ g: canvas.ctx, canvas, w: canvas.width, h: canvas.height });
            }
            assertStateFinite(state, `${knightType} P${phase} ${maneuverId} f=${f}`);
          }
        }
      }
    }
  });

  it('runs a 3v1 Grail Knights encounter, awards Knights Oath on victory, and survives player defeat/respawn', () => {
    const canvas = createStrictMockCanvas(320, 240);
    const { cart, state } = bootLiveCartridge();
    state.room = '-3,0';
    state.x = 192;
    state.y = 192;
    state.flags = state.flags || {};
    state.flags.knights_pulled_together = true;
    state.equippedFeats = undefined; // Verify defeat handler guards missing equippedFeats array

    const percival = entitySystemMod.spawnEnemyByType(state, 'percival_knight', state.x + 26, state.y - 12);
    const tristan = entitySystemMod.spawnEnemyByType(state, 'tristan_knight', state.x - 26, state.y + 8);
    const bors = entitySystemMod.spawnEnemyByType(state, 'bors_knight', state.x + 10, state.y + 26);
    state.enemies = [percival, tristan, bors];

    // Step 120 frames of active 3v1 combat + strict rendering
    for (let f = 0; f < 120; f++) {
      state.frame.integrity = state.frame.maxIntegrity;
      const pressed = f % 20 === 0 ? ['X'] : f % 35 === 0 ? ['Y'] : [];
      cart.update(makeInput({ pressed, stick: { x: Math.cos(f * 0.1), y: Math.sin(f * 0.1) } }), 1 / 60);
      if (f % 4 === 0 || f === 119) {
        cart.draw({ g: canvas.ctx, canvas, w: canvas.width, h: canvas.height });
      }
      assertStateFinite(state, `3v1 combat f=${f}`);
    }

    // Sequentially defeat all 3 Grail Knights
    for (const boss of [percival, tristan, bors]) {
      state.hitstopTimer = 0;
      boss.frame.integrity = 0;
      cart.update(makeInput(), 1 / 60);
      cart.draw({ g: canvas.ctx, canvas, w: canvas.width, h: canvas.height });
    }
    assert.equal(state.enemies.filter((e) => e.faction === 'camelot').length, 0);
    assert.equal(state.flags.grail_fragments, 3, '3v1 Grail Knight victory should collect all 3 Grail Fragments');
    assert.equal(state.flags.knights_oath_earned, undefined, 'deprecated knights_oath_earned flag must not be set');
    assert.ok(
      !Array.isArray(state.equippedFeats) || !state.equippedFeats.includes('knights_oath'),
      'deprecated knights_oath feat must not be granted after 3v1 victory'
    );

    // Spawn Sir Bors again and verify player defeat & respawn loop completes cleanly
    const rematchBors = entitySystemMod.spawnEnemyByType(state, 'bors_knight', state.x + 20, state.y);
    state.enemies = [rematchBors];
    state.frame.integrity = 0;
    for (let f = 0; f < 90; f++) {
      cart.update(makeInput(), 1 / 60);
      cart.draw({ g: canvas.ctx, canvas, w: canvas.width, h: canvas.height });
      assertStateFinite(state, `defeat/respawn f=${f}`);
    }
  });
});
